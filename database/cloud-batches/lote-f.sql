-- LOTE F — gerado por scripts/build-cloud-batches-dh.mjs; não editar à mão.
-- Executar como UMA única requisição (transação implícita): qualquer erro desfaz todo o lote.
-- 025_domain_activation.sql sha256 66d74522b5b57a0d430cb080b65e6136b76b1daa8bf835947d7bd9df4f88ded4
-- 026_patient_journey_host_lookup.sql sha256 38a4693651fda126f68f9111ca8213d8d46b19a2753e68898055f8cf9c9edd74
-- 043_patient_hydration_host_lookup.sql sha256 5dc14093ec53244a3392edff9b808682bfa66e15f0bd3a5eeed2bd54c36b5ae1
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';
DO $pre$
BEGIN
  IF NOT ((SELECT functions FROM (SELECT
 (SELECT md5(string_agg(p.proname||':'||pg_get_function_identity_arguments(p.oid)||':'||md5(pg_get_functiondef(p.oid))||':'||coalesce(p.proacl::text,''),'|' ORDER BY p.proname, pg_get_function_identity_arguments(p.oid))) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace) AS functions,
 (SELECT md5(string_agg(c.relname||':'||coalesce(c.relacl::text,''),'|' ORDER BY c.relname)) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','S')) AS relations,
 md5(concat_ws('#',
  (SELECT string_agg(c.relname||'.'||a.attname||':'||format_type(a.atttypid,a.atttypmod)||':'||a.attnotnull||':'||coalesce(pg_get_expr(d.adbin,d.adrelid),''),'|' ORDER BY c.relname,a.attname)
     FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
    WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped),
  (SELECT string_agg(conrelid::regclass::text||'.'||conname||':'||pg_get_constraintdef(oid),'|' ORDER BY conrelid::regclass::text,conname)
     FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype<>'n'),
  (SELECT string_agg(indexrelid::regclass::text||':'||pg_get_indexdef(indexrelid),'|' ORDER BY indexrelid::regclass::text)
     FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='public'::regnamespace),
  (SELECT string_agg(tgrelid::regclass::text||'.'||tgname||':'||pg_get_triggerdef(t.oid),'|' ORDER BY tgrelid::regclass::text,tgname)
     FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace AND NOT t.tgisinternal),
  (SELECT string_agg(tablename||'.'||policyname||':'||cmd||':'||array_to_string(roles,',')||':'||coalesce(qual,'')||':'||coalesce(with_check,''),'|' ORDER BY tablename,policyname)
     FROM pg_policies WHERE schemaname='public'))) AS structure,
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='f6c77ca88bbf17635ba0dfd65e865b09') THEN RAISE EXCEPTION 'LOTE ABORTADO: funcoes divergem do estado anterior'; END IF;
  IF NOT ((SELECT relations FROM (SELECT
 (SELECT md5(string_agg(p.proname||':'||pg_get_function_identity_arguments(p.oid)||':'||md5(pg_get_functiondef(p.oid))||':'||coalesce(p.proacl::text,''),'|' ORDER BY p.proname, pg_get_function_identity_arguments(p.oid))) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace) AS functions,
 (SELECT md5(string_agg(c.relname||':'||coalesce(c.relacl::text,''),'|' ORDER BY c.relname)) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','S')) AS relations,
 md5(concat_ws('#',
  (SELECT string_agg(c.relname||'.'||a.attname||':'||format_type(a.atttypid,a.atttypmod)||':'||a.attnotnull||':'||coalesce(pg_get_expr(d.adbin,d.adrelid),''),'|' ORDER BY c.relname,a.attname)
     FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
    WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped),
  (SELECT string_agg(conrelid::regclass::text||'.'||conname||':'||pg_get_constraintdef(oid),'|' ORDER BY conrelid::regclass::text,conname)
     FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype<>'n'),
  (SELECT string_agg(indexrelid::regclass::text||':'||pg_get_indexdef(indexrelid),'|' ORDER BY indexrelid::regclass::text)
     FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='public'::regnamespace),
  (SELECT string_agg(tgrelid::regclass::text||'.'||tgname||':'||pg_get_triggerdef(t.oid),'|' ORDER BY tgrelid::regclass::text,tgname)
     FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace AND NOT t.tgisinternal),
  (SELECT string_agg(tablename||'.'||policyname||':'||cmd||':'||array_to_string(roles,',')||':'||coalesce(qual,'')||':'||coalesce(with_check,''),'|' ORDER BY tablename,policyname)
     FROM pg_policies WHERE schemaname='public'))) AS structure,
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='7405bbcc30ffd839d5ee58c89414b1eb') THEN RAISE EXCEPTION 'LOTE ABORTADO: permissoes divergem do estado anterior'; END IF;
  IF NOT ((SELECT structure FROM (SELECT
 (SELECT md5(string_agg(p.proname||':'||pg_get_function_identity_arguments(p.oid)||':'||md5(pg_get_functiondef(p.oid))||':'||coalesce(p.proacl::text,''),'|' ORDER BY p.proname, pg_get_function_identity_arguments(p.oid))) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace) AS functions,
 (SELECT md5(string_agg(c.relname||':'||coalesce(c.relacl::text,''),'|' ORDER BY c.relname)) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','S')) AS relations,
 md5(concat_ws('#',
  (SELECT string_agg(c.relname||'.'||a.attname||':'||format_type(a.atttypid,a.atttypmod)||':'||a.attnotnull||':'||coalesce(pg_get_expr(d.adbin,d.adrelid),''),'|' ORDER BY c.relname,a.attname)
     FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
    WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped),
  (SELECT string_agg(conrelid::regclass::text||'.'||conname||':'||pg_get_constraintdef(oid),'|' ORDER BY conrelid::regclass::text,conname)
     FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype<>'n'),
  (SELECT string_agg(indexrelid::regclass::text||':'||pg_get_indexdef(indexrelid),'|' ORDER BY indexrelid::regclass::text)
     FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='public'::regnamespace),
  (SELECT string_agg(tgrelid::regclass::text||'.'||tgname||':'||pg_get_triggerdef(t.oid),'|' ORDER BY tgrelid::regclass::text,tgname)
     FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace AND NOT t.tgisinternal),
  (SELECT string_agg(tablename||'.'||policyname||':'||cmd||':'||array_to_string(roles,',')||':'||coalesce(qual,'')||':'||coalesce(with_check,''),'|' ORDER BY tablename,policyname)
     FROM pg_policies WHERE schemaname='public'))) AS structure,
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='eb2c57d44d35adbb43ec193ebd508174') THEN RAISE EXCEPTION 'LOTE ABORTADO: estrutura diverge do estado anterior'; END IF;
END
$pre$;
-- ===== 025_domain_activation.sql
-- LOCAL proposal 025: private activation with persisted, current proofs. No endpoint or grants.
ALTER TABLE public.tm_clinic_domains DROP CONSTRAINT tm_clinic_domains_status_check;
ALTER TABLE public.tm_clinic_domains ADD CONSTRAINT tm_clinic_domains_status_check CHECK(status IN ('pending_verification','active'));
ALTER TABLE public.tm_domain_audit DROP CONSTRAINT tm_domain_audit_action_check;
ALTER TABLE public.tm_domain_audit ADD CONSTRAINT tm_domain_audit_action_check CHECK(action IN ('domain_reserved','domain_activated'));
CREATE TABLE public.tm_domain_activations(
 domain_id uuid PRIMARY KEY REFERENCES public.tm_clinic_domains(id),
 challenge_id uuid NOT NULL UNIQUE REFERENCES public.tm_domain_routing_receipts(challenge_id),
 source_revision integer NOT NULL CHECK(source_revision>0),
 activated_revision integer NOT NULL CHECK(activated_revision=source_revision+1),
 actor_user_id uuid NOT NULL,activated_at timestamptz NOT NULL CHECK(isfinite(activated_at)),
 valid_until timestamptz NOT NULL CHECK(isfinite(valid_until) AND valid_until>activated_at)
);
ALTER TABLE public.tm_domain_activations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tm_domain_activations FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.tm_activate_domain(p_actor uuid,p_domain uuid,p_revision integer,p_project uuid,p_challenge uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r public.tm_domain_routing_challenges%ROWTYPE; state jsonb; proof jsonb; d jsonb;
 instant timestamptz; valid_until timestamptz;
BEGIN
 -- Scope helper locks operator -> domain -> DNS -> key; do not invert this order.
 PERFORM 1 FROM public.tm_platform_operators WHERE user_id=p_actor AND is_active AND role='super_admin' FOR SHARE;
 IF p_actor IS NULL OR NOT FOUND THEN RAISE EXCEPTION 'Administrative access denied' USING ERRCODE='42501'; END IF;
 IF p_domain IS NULL OR p_revision IS NULL OR p_revision<1 OR p_project IS NULL OR p_challenge IS NULL THEN
  RAISE EXCEPTION 'Invalid activation request' USING ERRCODE='22023';
 END IF;
 SELECT * INTO r FROM public.tm_domain_routing_challenges WHERE id=p_challenge AND domain_id=p_domain AND project_id=p_project;
 IF NOT FOUND THEN RAISE EXCEPTION 'Routing proof changed' USING ERRCODE='40001'; END IF;
 state:=public.tm_lock_routing_scope(p_actor,p_domain,p_revision,r.dns_challenge_id,
   r.challenge->>'dnsProofDigest',p_project,r.key_id,r.public_key_digest);
 d:=state->'domain';
 -- Clinic lock is acquired after domain scope; this function never writes clinic state.
 PERFORM 1 FROM public.tm_clinics WHERE id=(d->>'clinic_id')::uuid AND is_active FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Clinic unavailable' USING ERRCODE='40001'; END IF;
 proof:=public.tm_read_routing_receipt(p_actor,p_domain,p_challenge);
 IF proof IS NULL OR NOT coalesce((proof->>'isValid')::boolean,false) THEN
  RAISE EXCEPTION 'Routing proof unavailable' USING ERRCODE='40001';
 END IF;
 instant:=clock_timestamp();valid_until:=(proof->'receipt'->>'expiresAt')::timestamptz;
 IF valid_until<=instant THEN RAISE EXCEPTION 'Routing proof expired' USING ERRCODE='40001'; END IF;
 INSERT INTO public.tm_domain_activations(domain_id,challenge_id,source_revision,activated_revision,actor_user_id,activated_at,valid_until)
  VALUES(p_domain,p_challenge,p_revision,p_revision+1,p_actor,instant,valid_until);
 UPDATE public.tm_clinic_domains SET status='active',revision=revision+1 WHERE id=p_domain;
 INSERT INTO public.tm_domain_audit(domain_id,actor_user_id,action) VALUES(p_domain,p_actor,'domain_activated');
 RETURN jsonb_build_object('domainId',p_domain,'clinicId',d->>'clinic_id','hostname',d->>'hostname',
  'environment',d->>'environment','projectId',p_project,'challengeId',p_challenge,
  'status','active','revision',p_revision+1,'activatedAt',instant,'validUntil',valid_until);
END;
$$;
REVOKE ALL ON FUNCTION public.tm_activate_domain(uuid,uuid,integer,uuid,uuid) FROM PUBLIC,anon,authenticated;

-- ===== 026_patient_journey_host_lookup.sql
-- LOCAL proposal 026: minimal own-patient host lookup; no DML or public registry access.
CREATE FUNCTION public.tm_resolve_patient_journey_host(p_hostname text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE instant timestamptz:=clock_timestamp(); result jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Session required' USING ERRCODE='42501'; END IF;
 IF p_hostname IS NULL OR char_length(p_hostname)>253 OR p_hostname<>lower(p_hostname)
   OR p_hostname !~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$' THEN
  RAISE EXCEPTION 'Invalid hostname' USING ERRCODE='22023';
 END IF;
 SELECT jsonb_build_object('hostname',d.hostname,'clinicId',d.clinic_id,'environment',d.environment,'status',d.status) INTO result
 FROM public.tm_clinic_domains d
 JOIN public.tm_clinics clinic ON clinic.id=d.clinic_id AND clinic.is_active
 JOIN public.tm_domain_activations a ON a.domain_id=d.id AND a.activated_revision=d.revision
 JOIN public.tm_domain_routing_challenges r ON r.id=a.challenge_id AND r.domain_id=d.id AND r.domain_revision=a.source_revision
 JOIN public.tm_domain_routing_receipts saved ON saved.challenge_id=r.id
 JOIN public.tm_domain_challenges c ON c.id=r.dns_challenge_id AND c.domain_id=d.id AND c.domain_revision=a.source_revision
 JOIN public.tm_domain_dns_proofs p ON p.challenge_id=c.id AND p.domain_id=d.id AND p.domain_revision=a.source_revision
 JOIN public.tm_domain_routing_keys k ON k.project_id=r.project_id AND k.key_id=r.key_id AND k.public_key_digest=r.public_key_digest
 WHERE d.hostname=p_hostname AND d.environment='patient_pwa' AND d.status='active'
   AND a.activated_at<=instant AND a.valid_until>instant
   AND r.revoked_at IS NULL AND r.consumed_at IS NOT NULL AND r.created_at<=instant AND r.expires_at>instant
   AND r.challenge->>'hostname'=d.hostname AND r.challenge->>'environment'=d.environment
   AND (r.challenge->>'clinicId')::uuid=d.clinic_id
   AND c.revoked_at IS NULL AND c.consumed_at IS NOT NULL AND c.expires_at>instant
   AND p.verified_at<=instant AND p.expires_at>instant AND p.proof_digest=r.challenge->>'dnsProofDigest'
   AND k.is_active AND k.revoked_at IS NULL AND k.not_before<=r.created_at AND k.not_after>=r.expires_at
   AND k.not_before<=instant AND k.not_after>instant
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

-- ===== 043_patient_hydration_host_lookup.sql
-- LOCAL proposal 043: hydration-specific own patient host lookup; no DML or provisioning.
CREATE FUNCTION public.tm_resolve_patient_hydration_host(p_hostname text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE instant timestamptz:=clock_timestamp(); result jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Session required' USING ERRCODE='42501'; END IF;
 IF p_hostname IS NULL OR char_length(p_hostname)>253 OR p_hostname<>lower(p_hostname)
   OR p_hostname !~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$' THEN
  RAISE EXCEPTION 'Invalid hostname' USING ERRCODE='22023';
 END IF;
 SELECT jsonb_build_object('hostname',d.hostname,'clinicId',d.clinic_id,'environment',d.environment,'status',d.status) INTO result
 FROM public.tm_clinic_domains d
 JOIN public.tm_clinics clinic ON clinic.id=d.clinic_id AND clinic.is_active
 JOIN public.tm_domain_activations a ON a.domain_id=d.id AND a.activated_revision=d.revision
 JOIN public.tm_domain_routing_challenges r ON r.id=a.challenge_id AND r.domain_id=d.id AND r.domain_revision=a.source_revision
 JOIN public.tm_domain_routing_receipts saved ON saved.challenge_id=r.id
 JOIN public.tm_domain_challenges c ON c.id=r.dns_challenge_id AND c.domain_id=d.id AND c.domain_revision=a.source_revision
 JOIN public.tm_domain_dns_proofs p ON p.challenge_id=c.id AND p.domain_id=d.id AND p.domain_revision=a.source_revision
 JOIN public.tm_domain_routing_keys k ON k.project_id=r.project_id AND k.key_id=r.key_id AND k.public_key_digest=r.public_key_digest
 WHERE d.hostname=p_hostname AND d.environment='patient_pwa' AND d.status='active'
   AND a.activated_at<=instant AND a.valid_until>instant
   AND r.revoked_at IS NULL AND r.consumed_at IS NOT NULL AND r.created_at<=instant AND r.expires_at>instant
   AND r.challenge->>'hostname'=d.hostname AND r.challenge->>'environment'=d.environment
   AND (r.challenge->>'clinicId')::uuid=d.clinic_id
   AND c.revoked_at IS NULL AND c.consumed_at IS NOT NULL AND c.expires_at>instant
   AND p.verified_at<=instant AND p.expires_at>instant AND p.proof_digest=r.challenge->>'dnsProofDigest'
   AND k.is_active AND k.revoked_at IS NULL AND k.not_before<=r.created_at AND k.not_after>=r.expires_at
   AND k.not_before<=instant AND k.not_after>instant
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

DO $post$
BEGIN
  IF NOT ((SELECT functions FROM (SELECT
 (SELECT md5(string_agg(p.proname||':'||pg_get_function_identity_arguments(p.oid)||':'||md5(pg_get_functiondef(p.oid))||':'||coalesce(p.proacl::text,''),'|' ORDER BY p.proname, pg_get_function_identity_arguments(p.oid))) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace) AS functions,
 (SELECT md5(string_agg(c.relname||':'||coalesce(c.relacl::text,''),'|' ORDER BY c.relname)) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','S')) AS relations,
 md5(concat_ws('#',
  (SELECT string_agg(c.relname||'.'||a.attname||':'||format_type(a.atttypid,a.atttypmod)||':'||a.attnotnull||':'||coalesce(pg_get_expr(d.adbin,d.adrelid),''),'|' ORDER BY c.relname,a.attname)
     FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
    WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped),
  (SELECT string_agg(conrelid::regclass::text||'.'||conname||':'||pg_get_constraintdef(oid),'|' ORDER BY conrelid::regclass::text,conname)
     FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype<>'n'),
  (SELECT string_agg(indexrelid::regclass::text||':'||pg_get_indexdef(indexrelid),'|' ORDER BY indexrelid::regclass::text)
     FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='public'::regnamespace),
  (SELECT string_agg(tgrelid::regclass::text||'.'||tgname||':'||pg_get_triggerdef(t.oid),'|' ORDER BY tgrelid::regclass::text,tgname)
     FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace AND NOT t.tgisinternal),
  (SELECT string_agg(tablename||'.'||policyname||':'||cmd||':'||array_to_string(roles,',')||':'||coalesce(qual,'')||':'||coalesce(with_check,''),'|' ORDER BY tablename,policyname)
     FROM pg_policies WHERE schemaname='public'))) AS structure,
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='33e0060aba4bcd36549116a7b5355f52') THEN RAISE EXCEPTION 'LOTE ABORTADO: funcoes divergem do estado esperado'; END IF;
  IF NOT ((SELECT relations FROM (SELECT
 (SELECT md5(string_agg(p.proname||':'||pg_get_function_identity_arguments(p.oid)||':'||md5(pg_get_functiondef(p.oid))||':'||coalesce(p.proacl::text,''),'|' ORDER BY p.proname, pg_get_function_identity_arguments(p.oid))) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace) AS functions,
 (SELECT md5(string_agg(c.relname||':'||coalesce(c.relacl::text,''),'|' ORDER BY c.relname)) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','S')) AS relations,
 md5(concat_ws('#',
  (SELECT string_agg(c.relname||'.'||a.attname||':'||format_type(a.atttypid,a.atttypmod)||':'||a.attnotnull||':'||coalesce(pg_get_expr(d.adbin,d.adrelid),''),'|' ORDER BY c.relname,a.attname)
     FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
    WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped),
  (SELECT string_agg(conrelid::regclass::text||'.'||conname||':'||pg_get_constraintdef(oid),'|' ORDER BY conrelid::regclass::text,conname)
     FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype<>'n'),
  (SELECT string_agg(indexrelid::regclass::text||':'||pg_get_indexdef(indexrelid),'|' ORDER BY indexrelid::regclass::text)
     FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='public'::regnamespace),
  (SELECT string_agg(tgrelid::regclass::text||'.'||tgname||':'||pg_get_triggerdef(t.oid),'|' ORDER BY tgrelid::regclass::text,tgname)
     FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace AND NOT t.tgisinternal),
  (SELECT string_agg(tablename||'.'||policyname||':'||cmd||':'||array_to_string(roles,',')||':'||coalesce(qual,'')||':'||coalesce(with_check,''),'|' ORDER BY tablename,policyname)
     FROM pg_policies WHERE schemaname='public'))) AS structure,
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='55696c454b2692ad771c321d1a2ecda5') THEN RAISE EXCEPTION 'LOTE ABORTADO: permissoes divergem do estado esperado'; END IF;
  IF NOT ((SELECT structure FROM (SELECT
 (SELECT md5(string_agg(p.proname||':'||pg_get_function_identity_arguments(p.oid)||':'||md5(pg_get_functiondef(p.oid))||':'||coalesce(p.proacl::text,''),'|' ORDER BY p.proname, pg_get_function_identity_arguments(p.oid))) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace) AS functions,
 (SELECT md5(string_agg(c.relname||':'||coalesce(c.relacl::text,''),'|' ORDER BY c.relname)) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','S')) AS relations,
 md5(concat_ws('#',
  (SELECT string_agg(c.relname||'.'||a.attname||':'||format_type(a.atttypid,a.atttypmod)||':'||a.attnotnull||':'||coalesce(pg_get_expr(d.adbin,d.adrelid),''),'|' ORDER BY c.relname,a.attname)
     FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
    WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped),
  (SELECT string_agg(conrelid::regclass::text||'.'||conname||':'||pg_get_constraintdef(oid),'|' ORDER BY conrelid::regclass::text,conname)
     FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype<>'n'),
  (SELECT string_agg(indexrelid::regclass::text||':'||pg_get_indexdef(indexrelid),'|' ORDER BY indexrelid::regclass::text)
     FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='public'::regnamespace),
  (SELECT string_agg(tgrelid::regclass::text||'.'||tgname||':'||pg_get_triggerdef(t.oid),'|' ORDER BY tgrelid::regclass::text,tgname)
     FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace AND NOT t.tgisinternal),
  (SELECT string_agg(tablename||'.'||policyname||':'||cmd||':'||array_to_string(roles,',')||':'||coalesce(qual,'')||':'||coalesce(with_check,''),'|' ORDER BY tablename,policyname)
     FROM pg_policies WHERE schemaname='public'))) AS structure,
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='d9356604f5fe8b024f2f7ea5ea2de894') THEN RAISE EXCEPTION 'LOTE ABORTADO: estrutura diverge do estado esperado'; END IF;
  IF NOT ((SELECT relrowsecurity FROM pg_class WHERE oid='public.tm_domain_activations'::regclass) AND NOT has_table_privilege('anon','public.tm_domain_activations','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.tm_domain_activations','INSERT,UPDATE,DELETE,TRUNCATE') AND (SELECT count(*) FROM public.tm_domain_activations)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: RLS, privilegios ou dados inesperados em tm_domain_activations'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_resolve_patient_hydration_host(text)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_resolve_patient_hydration_host executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_resolve_patient_journey_host(text)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_resolve_patient_journey_host executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_activate_domain(uuid, uuid, integer, uuid, uuid)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_activate_domain executavel por anon'; END IF;
END
$post$;
