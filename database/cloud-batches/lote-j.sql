-- LOTE J — gerado por scripts/build-cloud-batches-dh.mjs; não editar à mão.
-- Executar como UMA única requisição (transação implícita): qualquer erro desfaz todo o lote.
-- 055_routing_key_lifecycle.sql sha256 6ccfdf05fc64c1225c0cf3f42c930aed80db63a5ab3cf2cfdfc2657ce86a3df4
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='b0b3daa0a8a383ec0de46ba8ce472d17') THEN RAISE EXCEPTION 'LOTE ABORTADO: funcoes divergem do estado anterior'; END IF;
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='55696c454b2692ad771c321d1a2ecda5') THEN RAISE EXCEPTION 'LOTE ABORTADO: permissoes divergem do estado anterior'; END IF;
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='a137bf472de38c914c02cde1c0f2e6b8') THEN RAISE EXCEPTION 'LOTE ABORTADO: estrutura diverge do estado anterior'; END IF;
END
$pre$;
-- ===== 055_routing_key_lifecycle.sql
-- LOCAL proposal 055 (17/12/2026), NOT applied to Cloud. Requires specific authorization.
-- Routing key lifecycle: audited registration and activation of PUBLIC key digests (never private keys),
-- append-only evidence, a service-role ingress read for /.well-known/plugpix-routing and an operational
-- lifecycle read. All functions are private: executable only by the database owner and service_role.

-- 1. Key audit accepts registration and activation, besides revocation (022).
ALTER TABLE public.tm_domain_routing_key_audit
  ALTER COLUMN previous_revision DROP NOT NULL,
  DROP CONSTRAINT tm_domain_routing_key_audit_action_check,
  DROP CONSTRAINT tm_domain_routing_key_audit_check,
  ADD CONSTRAINT tm_domain_routing_key_audit_action_check
    CHECK(action IN ('routing_key_registered','routing_key_activated','routing_key_revoked')),
  ADD CONSTRAINT tm_domain_routing_key_audit_revision_check CHECK(
    (action='routing_key_registered' AND previous_revision IS NULL AND revision=1 AND NOT was_active) OR
    (action IN ('routing_key_activated','routing_key_revoked') AND previous_revision IS NOT NULL
      AND revision=previous_revision+1));

-- 2. A public key is registered once, under one identifier: recovery always uses a NEW key pair.
CREATE UNIQUE INDEX tm_domain_routing_keys_digest_unique ON public.tm_domain_routing_keys(public_key_digest);

-- 3. Append-only evidence: no UPDATE, DELETE or TRUNCATE through any role, including service_role.
CREATE FUNCTION public.tm_reject_domain_evidence_mutation()
RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  RAISE EXCEPTION 'Domain evidence is append-only' USING ERRCODE='42501';
END;
$$;
REVOKE ALL ON FUNCTION public.tm_reject_domain_evidence_mutation() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER tm_routing_key_audit_immutable BEFORE UPDATE OR DELETE ON public.tm_domain_routing_key_audit
  FOR EACH ROW EXECUTE FUNCTION public.tm_reject_domain_evidence_mutation();
CREATE TRIGGER tm_routing_key_audit_no_truncate BEFORE TRUNCATE ON public.tm_domain_routing_key_audit
  FOR EACH STATEMENT EXECUTE FUNCTION public.tm_reject_domain_evidence_mutation();
CREATE TRIGGER tm_routing_audit_immutable BEFORE UPDATE OR DELETE ON public.tm_domain_routing_audit
  FOR EACH ROW EXECUTE FUNCTION public.tm_reject_domain_evidence_mutation();
CREATE TRIGGER tm_routing_audit_no_truncate BEFORE TRUNCATE ON public.tm_domain_routing_audit
  FOR EACH STATEMENT EXECUTE FUNCTION public.tm_reject_domain_evidence_mutation();
CREATE TRIGGER tm_routing_receipts_immutable BEFORE UPDATE OR DELETE ON public.tm_domain_routing_receipts
  FOR EACH ROW EXECUTE FUNCTION public.tm_reject_domain_evidence_mutation();
CREATE TRIGGER tm_routing_receipts_no_truncate BEFORE TRUNCATE ON public.tm_domain_routing_receipts
  FOR EACH STATEMENT EXECUTE FUNCTION public.tm_reject_domain_evidence_mutation();

-- 4. Registration: digest of the SPKI DER public key only. The key starts INACTIVE.
CREATE FUNCTION public.tm_register_routing_key(p_actor uuid,p_project uuid,p_key text,
  p_public_key_digest text,p_not_before timestamptz,p_not_after timestamptz)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE instant timestamptz; k public.tm_domain_routing_keys%ROWTYPE;
BEGIN
  PERFORM 1 FROM public.tm_platform_operators o WHERE o.user_id=p_actor AND o.is_active
    AND o.role='super_admin' FOR SHARE;
  IF p_actor IS NULL OR NOT FOUND THEN
    RAISE EXCEPTION 'Administrative access denied' USING ERRCODE='42501';
  END IF;
  instant:=clock_timestamp();
  IF p_project IS NULL OR p_key IS NULL OR p_key !~ '^[a-zA-Z0-9_-]{1,64}$'
    OR p_public_key_digest IS NULL OR p_public_key_digest !~ '^[a-f0-9]{64}$'
    OR p_not_before IS NULL OR p_not_after IS NULL OR NOT isfinite(p_not_before) OR NOT isfinite(p_not_after)
    OR p_not_after<=p_not_before OR p_not_after-p_not_before>interval '400 days'
    OR p_not_after<=instant OR p_not_before<instant-interval '1 hour' THEN
    RAISE EXCEPTION 'Invalid routing key' USING ERRCODE='22023';
  END IF;
  -- Serializes key changes per project (registration/activation); revocation keeps its row lock (022).
  PERFORM pg_advisory_xact_lock(hashtextextended('tm_routing_keys:'||p_project::text,0));
  INSERT INTO public.tm_domain_routing_keys(project_id,key_id,public_key_digest,is_active,not_before,not_after)
    VALUES(p_project,p_key,p_public_key_digest,false,p_not_before,p_not_after) RETURNING * INTO k;
  INSERT INTO public.tm_domain_routing_key_audit(project_id,key_id,actor_user_id,action,
    previous_revision,revision,was_active,public_key_digest)
    VALUES(p_project,p_key,p_actor,'routing_key_registered',NULL,1,false,p_public_key_digest);
  RETURN jsonb_build_object('projectId',k.project_id,'keyId',k.key_id,'revision',k.revision,
    'publicKeyDigest',k.public_key_digest,'isActive',k.is_active,'notBefore',k.not_before,
    'notAfter',k.not_after,'revokedAt',k.revoked_at,'revokedBy',k.revoked_by);
END;
$$;
REVOKE ALL ON FUNCTION public.tm_register_routing_key(uuid,uuid,text,text,timestamptz,timestamptz)
  FROM PUBLIC,anon,authenticated;

-- 5. Activation: optimistic revision, never a revoked/expired key, at most two active keys per project
-- (current + next) so rotation has overlap without an open-ended key ring. Idempotent when already active.
CREATE FUNCTION public.tm_activate_routing_key(p_actor uuid,p_project uuid,p_key text,p_expected_revision integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE k public.tm_domain_routing_keys%ROWTYPE; instant timestamptz; prior integer; changed boolean:=false;
BEGIN
  PERFORM 1 FROM public.tm_platform_operators o WHERE o.user_id=p_actor AND o.is_active
    AND o.role='super_admin' FOR SHARE;
  IF p_actor IS NULL OR NOT FOUND THEN
    RAISE EXCEPTION 'Administrative access denied' USING ERRCODE='42501';
  END IF;
  IF p_project IS NULL OR p_key IS NULL OR p_key !~ '^[a-zA-Z0-9_-]{1,64}$'
    OR p_expected_revision IS NULL OR p_expected_revision<1 THEN
    RAISE EXCEPTION 'Invalid key revision' USING ERRCODE='22023';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('tm_routing_keys:'||p_project::text,0));
  SELECT * INTO k FROM public.tm_domain_routing_keys WHERE project_id=p_project AND key_id=p_key FOR UPDATE;
  IF NOT FOUND OR k.revision<>p_expected_revision OR k.revoked_at IS NOT NULL THEN
    RAISE EXCEPTION 'Routing key changed' USING ERRCODE='40001';
  END IF;
  instant:=clock_timestamp();
  IF NOT k.is_active THEN
    IF k.not_after<=instant THEN
      RAISE EXCEPTION 'Routing key expired' USING ERRCODE='22023';
    END IF;
    IF (SELECT count(*) FROM public.tm_domain_routing_keys x WHERE x.project_id=p_project
        AND x.is_active AND x.key_id<>p_key)>=2 THEN
      RAISE EXCEPTION 'Too many active routing keys' USING ERRCODE='22023';
    END IF;
    prior:=k.revision;
    UPDATE public.tm_domain_routing_keys SET is_active=true,revision=revision+1
      WHERE project_id=p_project AND key_id=p_key RETURNING * INTO k;
    INSERT INTO public.tm_domain_routing_key_audit(project_id,key_id,actor_user_id,action,
      previous_revision,revision,was_active,public_key_digest)
      VALUES(p_project,p_key,p_actor,'routing_key_activated',prior,k.revision,false,k.public_key_digest);
    changed:=true;
  END IF;
  RETURN jsonb_build_object('projectId',k.project_id,'keyId',k.key_id,'revision',k.revision,
    'publicKeyDigest',k.public_key_digest,'isActive',k.is_active,'notBefore',k.not_before,
    'notAfter',k.not_after,'revokedAt',k.revoked_at,'revokedBy',k.revoked_by,'changed',changed);
END;
$$;
REVOKE ALL ON FUNCTION public.tm_activate_routing_key(uuid,uuid,text,integer) FROM PUBLIC,anon,authenticated;

-- 6. Ingress read for GET /.well-known/plugpix-routing. Returns only the current, unconsumed, unexpired
-- challenge of a PENDING domain whose key is still active; after the receipt is recorded the challenge is
-- consumed and nothing is served again (no replay). The challenge carries no secret.
CREATE FUNCTION public.tm_read_routing_ingress(p_hostname text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE d public.tm_clinic_domains%ROWTYPE; c public.tm_domain_routing_challenges%ROWTYPE;
  k public.tm_domain_routing_keys%ROWTYPE; instant timestamptz;
BEGIN
  IF p_hostname IS NULL OR char_length(p_hostname)>253 OR p_hostname<>lower(p_hostname) THEN RETURN NULL; END IF;
  SELECT * INTO d FROM public.tm_clinic_domains WHERE hostname=p_hostname;
  IF NOT FOUND OR d.status<>'pending_verification' THEN RETURN NULL; END IF;
  instant:=clock_timestamp();
  SELECT * INTO c FROM public.tm_domain_routing_challenges WHERE domain_id=d.id AND revoked_at IS NULL;
  IF NOT FOUND OR c.consumed_at IS NOT NULL OR c.domain_revision<>d.revision
    OR c.created_at>instant OR c.expires_at<=instant OR c.challenge->>'hostname'<>d.hostname THEN
    RETURN NULL;
  END IF;
  SELECT * INTO k FROM public.tm_domain_routing_keys WHERE project_id=c.project_id AND key_id=c.key_id;
  IF NOT FOUND OR NOT k.is_active OR k.revoked_at IS NOT NULL OR instant<k.not_before OR instant>=k.not_after
    OR k.public_key_digest<>c.public_key_digest THEN
    RETURN NULL;
  END IF;
  RETURN jsonb_build_object('challenge',c.challenge,'key',jsonb_build_object('projectId',k.project_id,
    'keyId',k.key_id,'publicKeyDigest',k.public_key_digest,'isActive',k.is_active,
    'notBefore',k.not_before,'notAfter',k.not_after));
END;
$$;
REVOKE ALL ON FUNCTION public.tm_read_routing_ingress(text) FROM PUBLIC,anon,authenticated;

-- 7. Operational lifecycle read (Super ADM through the server): latest state of each step, no tokens,
-- nonces or signatures.
CREATE FUNCTION public.tm_read_domain_lifecycle(p_actor uuid,p_domain uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE d public.tm_clinic_domains%ROWTYPE; result jsonb;
BEGIN
  PERFORM 1 FROM public.tm_platform_operators o WHERE o.user_id=p_actor AND o.is_active AND o.role='super_admin';
  IF p_actor IS NULL OR NOT FOUND THEN
    RAISE EXCEPTION 'Administrative access denied' USING ERRCODE='42501';
  END IF;
  IF p_domain IS NULL THEN RAISE EXCEPTION 'Invalid domain' USING ERRCODE='22023'; END IF;
  SELECT * INTO d FROM public.tm_clinic_domains WHERE id=p_domain;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT jsonb_build_object(
    'domain',jsonb_build_object('id',d.id,'clinicId',d.clinic_id,'hostname',d.hostname,
      'environment',d.environment,'status',d.status,'revision',d.revision),
    'clinicActive',(SELECT c.is_active FROM public.tm_clinics c WHERE c.id=d.clinic_id),
    'dnsChallenge',(SELECT jsonb_build_object('id',x.id,'revision',x.domain_revision,'createdAt',x.created_at,
        'expiresAt',x.expires_at,'consumedAt',x.consumed_at,'revokedAt',x.revoked_at)
      FROM public.tm_domain_challenges x WHERE x.domain_id=d.id ORDER BY x.created_at DESC,x.id DESC LIMIT 1),
    'dnsProof',(SELECT jsonb_build_object('challengeId',p.challenge_id,'revision',p.domain_revision,
        'verifiedAt',p.verified_at,'expiresAt',p.expires_at)
      FROM public.tm_domain_dns_proofs p WHERE p.domain_id=d.id ORDER BY p.verified_at DESC,p.challenge_id DESC LIMIT 1),
    'routingChallenge',(SELECT jsonb_build_object('id',r.id,'revision',r.domain_revision,'projectId',r.project_id,
        'keyId',r.key_id,'dnsChallengeId',r.dns_challenge_id,'createdAt',r.created_at,'expiresAt',r.expires_at,
        'consumedAt',r.consumed_at,'revokedAt',r.revoked_at)
      FROM public.tm_domain_routing_challenges r WHERE r.domain_id=d.id ORDER BY r.created_at DESC,r.id DESC LIMIT 1),
    'routingReceipt',(SELECT jsonb_build_object('challengeId',rr.challenge_id,'recordedAt',rr.recorded_at,
        'expiresAt',rr.receipt->>'expiresAt','keyId',rr.receipt->>'keyId')
      FROM public.tm_domain_routing_receipts rr JOIN public.tm_domain_routing_challenges r ON r.id=rr.challenge_id
      WHERE r.domain_id=d.id ORDER BY rr.recorded_at DESC,rr.challenge_id DESC LIMIT 1),
    'activation',(SELECT jsonb_build_object('challengeId',a.challenge_id,'activatedAt',a.activated_at,
        'validUntil',a.valid_until,'activatedRevision',a.activated_revision)
      FROM public.tm_domain_activations a WHERE a.domain_id=d.id ORDER BY a.activated_at DESC LIMIT 1),
    'checkedAt',clock_timestamp()) INTO result;
  RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION public.tm_read_domain_lifecycle(uuid,uuid) FROM PUBLIC,anon,authenticated;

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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='106fe4faa1a8eb3bf5a8ca640b5b5028') THEN RAISE EXCEPTION 'LOTE ABORTADO: funcoes divergem do estado esperado'; END IF;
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='e7c6e552e70439ae8e60eaa8c433ad21') THEN RAISE EXCEPTION 'LOTE ABORTADO: estrutura diverge do estado esperado'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_read_domain_lifecycle(uuid, uuid)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_read_domain_lifecycle executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_read_routing_ingress(text)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_read_routing_ingress executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_activate_routing_key(uuid, uuid, text, integer)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_activate_routing_key executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_register_routing_key(uuid, uuid, text, text, timestamp with time zone, timestamp with time zone)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_register_routing_key executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_reject_domain_evidence_mutation()','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_reject_domain_evidence_mutation executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('authenticated','public.tm_read_domain_lifecycle(uuid, uuid)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_read_domain_lifecycle executavel por authenticated'; END IF;
  IF NOT (NOT has_function_privilege('authenticated','public.tm_read_routing_ingress(text)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_read_routing_ingress executavel por authenticated'; END IF;
  IF NOT (NOT has_function_privilege('authenticated','public.tm_activate_routing_key(uuid, uuid, text, integer)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_activate_routing_key executavel por authenticated'; END IF;
  IF NOT (NOT has_function_privilege('authenticated','public.tm_register_routing_key(uuid, uuid, text, text, timestamp with time zone, timestamp with time zone)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_register_routing_key executavel por authenticated'; END IF;
  IF NOT (NOT has_function_privilege('authenticated','public.tm_reject_domain_evidence_mutation()','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_reject_domain_evidence_mutation executavel por authenticated'; END IF;
END
$post$;
