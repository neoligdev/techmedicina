-- LOCAL proposal 056: permanent White Label domain binding.
--
-- Rule (owner directive of 17/12/2026): once a domain is verified and activated, its binding to the
-- clinic has no expiry inside Techmedicina. The DNS challenge, the DNS proof and the routing proof
-- are temporary ADMISSION evidence: they must be current AT ACTIVATION (enforced by 017-021 and 025,
-- unchanged), but their later expiry, the rotation/expiry/revocation of the routing key, or a DNS
-- failure must not deactivate or stop resolving an active domain.
--
-- 026 and 043 required, at every lookup, current DNS challenge/proof, routing challenge, activation
-- valid_until and an active, unexpired, unrevoked key. This migration replaces both lookups so that
-- continuity depends only on: domain status 'active', the activation of the CURRENT revision, an
-- active clinic, and an immutable evidence chain that was valid at the activation instant.
--
-- Unchanged: 025 still refuses activation with an expired proof; all challenge/proof mutations still
-- require 'pending_verification', so the evidence of an active domain is frozen; hostname uniqueness,
-- per-patient membership and grant checks, and the "own clinic only" result are preserved.
-- tm_domain_activations.valid_until is kept, unchanged, as the historical expiry of the INITIAL routing proof
-- (no COMMENT is added so that the generated rollback restores the catalog exactly).
-- Suspension/unlinking are not automatic: they will be explicit, authorized and audited operations.
BEGIN;

-- Private helper: is this active domain's binding established (current revision, immutable chain
-- valid at activation)? No clock check against "now" on purpose.
CREATE FUNCTION public.tm_domain_binding_established(p_domain uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(
  SELECT 1
  FROM public.tm_clinic_domains d
  JOIN public.tm_domain_activations a ON a.domain_id=d.id AND a.activated_revision=d.revision
  JOIN public.tm_domain_routing_challenges r ON r.id=a.challenge_id AND r.domain_id=d.id AND r.domain_revision=a.source_revision
  JOIN public.tm_domain_routing_receipts saved ON saved.challenge_id=r.id
  JOIN public.tm_domain_challenges c ON c.id=r.dns_challenge_id AND c.domain_id=d.id AND c.domain_revision=a.source_revision
  JOIN public.tm_domain_dns_proofs p ON p.challenge_id=c.id AND p.domain_id=d.id AND p.domain_revision=a.source_revision
  JOIN public.tm_domain_routing_keys k ON k.project_id=r.project_id AND k.key_id=r.key_id AND k.public_key_digest=r.public_key_digest
  WHERE d.id=p_domain AND d.status='active'
    -- Same domain, hostname, environment and clinic in the signed challenge (anti-appropriation).
    AND r.challenge->>'hostname'=d.hostname AND r.challenge->>'environment'=d.environment
    AND (r.challenge->>'clinicId')::uuid=d.clinic_id
    AND p.proof_digest=r.challenge->>'dnsProofDigest'
    -- Evidence was consumed through the normal flow and never superseded before activation.
    AND r.revoked_at IS NULL AND r.consumed_at IS NOT NULL AND c.revoked_at IS NULL AND c.consumed_at IS NOT NULL
    -- Evidence was current AT THE ACTIVATION INSTANT (fixed point in the past, not "now").
    AND r.created_at<=a.activated_at AND r.expires_at>a.activated_at
    AND c.created_at<=a.activated_at AND c.expires_at>a.activated_at
    AND p.verified_at<=a.activated_at AND p.expires_at>a.activated_at
    AND k.not_before<=r.created_at AND k.not_after>=r.expires_at
 );
$$;
REVOKE ALL ON FUNCTION public.tm_domain_binding_established(uuid) FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.tm_resolve_patient_journey_host(p_hostname text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Session required' USING ERRCODE='42501'; END IF;
 IF p_hostname IS NULL OR char_length(p_hostname)>253 OR p_hostname<>lower(p_hostname)
   OR p_hostname !~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$' THEN
  RAISE EXCEPTION 'Invalid hostname' USING ERRCODE='22023';
 END IF;
 SELECT jsonb_build_object('hostname',d.hostname,'clinicId',d.clinic_id,'environment',d.environment,'status',d.status) INTO result
 FROM public.tm_clinic_domains d
 JOIN public.tm_clinics clinic ON clinic.id=d.clinic_id AND clinic.is_active
 WHERE d.hostname=p_hostname AND d.environment='patient_pwa' AND d.status='active'
   AND public.tm_domain_binding_established(d.id)
   AND (SELECT count(*) FROM public.tm_memberships m WHERE m.user_id=auth.uid() AND m.clinic_id=d.clinic_id AND m.is_active)=1
   AND EXISTS(SELECT 1 FROM public.tm_memberships m
     JOIN public.tm_patients patient ON patient.id=m.patient_id AND patient.clinic_id=m.clinic_id AND patient.user_id=m.user_id AND patient.is_active
     JOIN public.tm_membership_grants g ON g.membership_id=m.id
     WHERE m.clinic_id=d.clinic_id AND m.user_id=auth.uid() AND m.is_active AND m.role='paciente'
       AND g.resource IN ('journey_goals','journey_events','journey_shields') AND g.action='read');
 RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION public.tm_resolve_patient_journey_host(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tm_resolve_patient_journey_host(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.tm_resolve_patient_hydration_host(p_hostname text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Session required' USING ERRCODE='42501'; END IF;
 IF p_hostname IS NULL OR char_length(p_hostname)>253 OR p_hostname<>lower(p_hostname)
   OR p_hostname !~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$' THEN
  RAISE EXCEPTION 'Invalid hostname' USING ERRCODE='22023';
 END IF;
 SELECT jsonb_build_object('hostname',d.hostname,'clinicId',d.clinic_id,'environment',d.environment,'status',d.status) INTO result
 FROM public.tm_clinic_domains d
 JOIN public.tm_clinics clinic ON clinic.id=d.clinic_id AND clinic.is_active
 WHERE d.hostname=p_hostname AND d.environment='patient_pwa' AND d.status='active'
   AND public.tm_domain_binding_established(d.id)
   AND (SELECT count(*) FROM public.tm_memberships m WHERE m.user_id=auth.uid() AND m.clinic_id=d.clinic_id AND m.is_active)=1
   AND EXISTS(SELECT 1 FROM public.tm_memberships m
     JOIN public.tm_patients patient ON patient.id=m.patient_id AND patient.clinic_id=m.clinic_id AND patient.user_id=m.user_id AND patient.is_active
     JOIN public.tm_membership_grants g ON g.membership_id=m.id
     WHERE m.clinic_id=d.clinic_id AND m.user_id=auth.uid() AND m.is_active AND m.role='paciente'
       AND g.resource='hydration_records' AND g.action='read');
 RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION public.tm_resolve_patient_hydration_host(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tm_resolve_patient_hydration_host(text) TO authenticated;

COMMIT;
