-- LOTE E — gerado por scripts/build-cloud-batches-dh.mjs; não editar à mão.
-- Executar como UMA única requisição (transação implícita): qualquer erro desfaz todo o lote.
-- 020_domain_routing_persistence.sql sha256 c7872a252927d766fe069553c07edd07fe3e78b54462813dbd348f36e7d739fa
-- 021_domain_routing_reads.sql sha256 7c137342c69bd84b604c0cc15c67e437441c143326722fe1ed1faa5336319ac4
-- 022_domain_routing_key_revocation.sql sha256 a3c803cf05db593a44e98c9b2a7b8eb39284d066d55074ca969aab3bba43b4e1
-- 023_domain_routing_key_audit_read.sql sha256 c77a5094e3519c391156d865582fced4c19f2246299ec4c2905525fcad8e1adb
-- 024_domain_routing_key_inventory.sql sha256 e252c2891b988b654ed5fed1d763b16c8d8a9afe95954ecbc0650046e028bbb4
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='9e61df38c91180310feb19d6b71150a8') THEN RAISE EXCEPTION 'LOTE ABORTADO: funcoes divergem do estado anterior'; END IF;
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='9c515514dc9675684f963b3bf7936ff4') THEN RAISE EXCEPTION 'LOTE ABORTADO: permissoes divergem do estado anterior'; END IF;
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='8b041d201946b5dd33712cef288da227') THEN RAISE EXCEPTION 'LOTE ABORTADO: estrutura diverge do estado anterior'; END IF;
END
$pre$;
-- ===== 020_domain_routing_persistence.sql
-- RESERVED 020 by Codex, 22/10/2026; backend-local proposal, NOT applied to Cloud.
-- Private worker boundary. No key provisioning, public writer or domain activation.
CREATE TABLE public.tm_domain_routing_keys (
  project_id uuid NOT NULL, key_id text NOT NULL CHECK(key_id ~ '^[a-zA-Z0-9_-]{1,64}$'),
  public_key_digest text NOT NULL CHECK(public_key_digest ~ '^[a-f0-9]{64}$'),
  is_active boolean NOT NULL DEFAULT false,
  not_before timestamptz NOT NULL CHECK(isfinite(not_before)),
  not_after timestamptz NOT NULL CHECK(isfinite(not_after) AND not_after>not_before),
  PRIMARY KEY(project_id,key_id)
);
CREATE TABLE public.tm_domain_routing_challenges (
  id uuid PRIMARY KEY, domain_id uuid NOT NULL REFERENCES public.tm_clinic_domains(id),
  domain_revision integer NOT NULL CHECK(domain_revision>0),
  project_id uuid NOT NULL, key_id text NOT NULL,
  public_key_digest text NOT NULL CHECK(public_key_digest ~ '^[a-f0-9]{64}$'),
  dns_challenge_id uuid NOT NULL REFERENCES public.tm_domain_dns_proofs(challenge_id),
  challenge jsonb NOT NULL CHECK(jsonb_typeof(challenge)='object'),
  issued_by uuid NOT NULL, created_at timestamptz NOT NULL CHECK(isfinite(created_at)),
  expires_at timestamptz NOT NULL CHECK(isfinite(expires_at) AND expires_at>created_at),
  revoked_at timestamptz CHECK(revoked_at>=created_at),
  consumed_at timestamptz CHECK(consumed_at>=created_at AND consumed_at<expires_at),
  FOREIGN KEY(project_id,key_id) REFERENCES public.tm_domain_routing_keys(project_id,key_id)
);
CREATE UNIQUE INDEX tm_domain_routing_current ON public.tm_domain_routing_challenges(domain_id)
  WHERE revoked_at IS NULL;
CREATE UNIQUE INDEX tm_domain_routing_nonce ON public.tm_domain_routing_challenges((challenge->>'nonce'));
CREATE TABLE public.tm_domain_routing_receipts (
  challenge_id uuid PRIMARY KEY REFERENCES public.tm_domain_routing_challenges(id),
  receipt jsonb NOT NULL CHECK(jsonb_typeof(receipt)='object'),
  recorded_by uuid NOT NULL, recorded_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE public.tm_domain_routing_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_id uuid NOT NULL REFERENCES public.tm_clinic_domains(id),
  challenge_id uuid NOT NULL REFERENCES public.tm_domain_routing_challenges(id),
  actor_user_id uuid NOT NULL,
  action text NOT NULL CHECK(action IN('routing_issued','routing_rotated','routing_recorded')),
  occurred_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.tm_domain_routing_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tm_domain_routing_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tm_domain_routing_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tm_domain_routing_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tm_domain_routing_keys,public.tm_domain_routing_challenges,
  public.tm_domain_routing_receipts,public.tm_domain_routing_audit FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.tm_domain_routing_audit TO authenticated;
CREATE POLICY tm_routing_audit_operator_read ON public.tm_domain_routing_audit FOR SELECT TO authenticated
  USING(EXISTS(SELECT 1 FROM public.tm_platform_operators o WHERE o.user_id=(SELECT auth.uid())
    AND o.role='super_admin' AND o.is_active));

-- Lock ordering: operator -> domain -> DNS challenge -> DNS proof -> key -> routing challenge.
-- Only private functions call this helper; digest NULL is allowed exclusively at issuance.
CREATE FUNCTION public.tm_lock_routing_scope(p_actor uuid,p_domain uuid,p_revision integer,
  p_dns uuid,p_dns_digest text,p_project uuid,p_key text,p_key_digest text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE d public.tm_clinic_domains%ROWTYPE; c public.tm_domain_challenges%ROWTYPE;
  p public.tm_domain_dns_proofs%ROWTYPE; k public.tm_domain_routing_keys%ROWTYPE; instant timestamptz;
BEGIN
  PERFORM 1 FROM public.tm_platform_operators o WHERE o.user_id=p_actor AND o.is_active
    AND o.role='super_admin' FOR SHARE;
  IF p_actor IS NULL OR NOT FOUND THEN
    RAISE EXCEPTION 'Administrative access denied' USING ERRCODE='42501';
  END IF;
  SELECT * INTO d FROM public.tm_clinic_domains WHERE id=p_domain FOR UPDATE;
  IF NOT FOUND OR d.status<>'pending_verification' OR p_revision IS NULL OR d.revision<>p_revision THEN
    RAISE EXCEPTION 'Routing scope changed' USING ERRCODE='40001';
  END IF;
  SELECT * INTO c FROM public.tm_domain_challenges WHERE id=p_dns AND domain_id=d.id FOR SHARE;
  IF NOT FOUND OR c.domain_revision<>d.revision OR c.revoked_at IS NOT NULL OR c.consumed_at IS NULL THEN
    RAISE EXCEPTION 'DNS proof changed' USING ERRCODE='40001';
  END IF;
  SELECT * INTO p FROM public.tm_domain_dns_proofs WHERE challenge_id=c.id AND domain_id=d.id FOR SHARE;
  IF NOT FOUND OR p.domain_revision<>d.revision OR p.proof_digest IS DISTINCT FROM p_dns_digest THEN
    RAISE EXCEPTION 'DNS proof changed' USING ERRCODE='40001';
  END IF;
  SELECT * INTO k FROM public.tm_domain_routing_keys WHERE project_id=p_project AND key_id=p_key FOR SHARE;
  instant:=clock_timestamp();
  IF NOT FOUND OR NOT k.is_active OR instant<k.not_before OR instant>=k.not_after
    OR (p_key_digest IS NOT NULL AND k.public_key_digest IS DISTINCT FROM p_key_digest) THEN
    RAISE EXCEPTION 'Routing key unavailable' USING ERRCODE='40001';
  END IF;
  IF p.verified_at>instant OR p.expires_at<=instant OR c.expires_at<=instant THEN
    RAISE EXCEPTION 'DNS proof expired' USING ERRCODE='40001';
  END IF;
  RETURN jsonb_build_object('domain',to_jsonb(d),'dnsExpiresAt',p.expires_at,
    'keyNotBefore',k.not_before,'keyNotAfter',k.not_after,'publicKeyDigest',k.public_key_digest);
END;
$$;
REVOKE ALL ON FUNCTION public.tm_lock_routing_scope(uuid,uuid,integer,uuid,text,uuid,text,text)
  FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.tm_issue_routing_challenge(p_actor uuid,p_challenge jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE state jsonb; d jsonb; instant timestamptz; start_at timestamptz; end_at timestamptz;
  changed boolean; challenge_id uuid; domain_id uuid; project_id uuid; dns_id uuid; revision integer;
BEGIN
  IF p_challenge IS NULL OR jsonb_typeof(p_challenge)<>'object' THEN
    RAISE EXCEPTION 'Invalid routing challenge' USING ERRCODE='22023';
  END IF;
  IF (SELECT count(*) FROM jsonb_object_keys(p_challenge))<>13
    OR NOT p_challenge ?& ARRAY['id','nonce','projectId','keyId','domainId','clinicId','hostname',
      'environment','revision','dnsChallengeId','dnsProofDigest','createdAt','expiresAt']
    OR EXISTS(SELECT 1 FROM jsonb_each(p_challenge) e WHERE
      (e.key='revision' AND jsonb_typeof(e.value)<>'number') OR
      (e.key<>'revision' AND jsonb_typeof(e.value)<>'string'))
    OR p_challenge->>'nonce' !~ '^[a-f0-9]{64}$'
    OR p_challenge->>'dnsProofDigest' !~ '^[a-f0-9]{64}$'
    OR p_challenge->>'keyId' !~ '^[a-zA-Z0-9_-]{1,64}$' THEN
    RAISE EXCEPTION 'Invalid routing challenge' USING ERRCODE='22023';
  END IF;
  challenge_id:=(p_challenge->>'id')::uuid; domain_id:=(p_challenge->>'domainId')::uuid;
  project_id:=(p_challenge->>'projectId')::uuid; dns_id:=(p_challenge->>'dnsChallengeId')::uuid;
  revision:=(p_challenge->>'revision')::integer;
  start_at:=(p_challenge->>'createdAt')::timestamptz; end_at:=(p_challenge->>'expiresAt')::timestamptz;
  state:=public.tm_lock_routing_scope(p_actor,domain_id,revision,dns_id,
    p_challenge->>'dnsProofDigest',project_id,p_challenge->>'keyId',NULL);
  d:=state->'domain'; instant:=clock_timestamp();
  IF (p_challenge->>'clinicId')::uuid<>(d->>'clinic_id')::uuid
    OR p_challenge->>'hostname'<>d->>'hostname' OR p_challenge->>'environment'<>d->>'environment'
    OR NOT isfinite(start_at) OR NOT isfinite(end_at) OR start_at>instant OR end_at<=instant
    OR end_at<=start_at OR end_at>(state->>'dnsExpiresAt')::timestamptz
    OR start_at<(state->>'keyNotBefore')::timestamptz OR end_at>(state->>'keyNotAfter')::timestamptz THEN
    RAISE EXCEPTION 'Routing scope changed' USING ERRCODE='40001';
  END IF;
  UPDATE public.tm_domain_routing_challenges SET revoked_at=instant WHERE tm_domain_routing_challenges.domain_id=(p_challenge->>'domainId')::uuid AND revoked_at IS NULL;
  changed:=FOUND;
  INSERT INTO public.tm_domain_routing_challenges(id,domain_id,domain_revision,project_id,key_id,
    public_key_digest,dns_challenge_id,challenge,issued_by,created_at,expires_at)
    VALUES(challenge_id,(p_challenge->>'domainId')::uuid,revision,project_id,p_challenge->>'keyId',
      state->>'publicKeyDigest',dns_id,p_challenge,p_actor,start_at,end_at);
  INSERT INTO public.tm_domain_routing_audit(domain_id,challenge_id,actor_user_id,action)
    VALUES((p_challenge->>'domainId')::uuid,challenge_id,p_actor,
      CASE WHEN changed THEN 'routing_rotated' ELSE 'routing_issued' END);
  RETURN p_challenge;
END;
$$;
REVOKE ALL ON FUNCTION public.tm_issue_routing_challenge(uuid,jsonb) FROM PUBLIC,anon,authenticated;

-- Only the reviewed private verifier supplies candidates. SQL does not verify signatures itself.
CREATE FUNCTION public.tm_record_routing_receipt(p_actor uuid,p_receipt jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE state jsonb; d jsonb; c public.tm_domain_routing_challenges%ROWTYPE;
  instant timestamptz; verified_at timestamptz;
BEGIN
  IF p_receipt IS NULL OR jsonb_typeof(p_receipt)<>'object'
    OR NOT p_receipt ?& ARRAY['challengeId','domainId','clinicId','hostname','environment','revision',
      'projectId','keyId','dnsChallengeId','dnsProofDigest','routingVerifiedAt','expiresAt',
      'signatureDigest','publicKeyDigest','certificateFingerprint'] THEN
    RAISE EXCEPTION 'Invalid routing receipt' USING ERRCODE='22023';
  END IF;
  IF (SELECT count(*) FROM jsonb_object_keys(p_receipt))<>15
    OR EXISTS(SELECT 1 FROM jsonb_each(p_receipt) e WHERE
      (e.key='revision' AND jsonb_typeof(e.value)<>'number') OR
      (e.key<>'revision' AND jsonb_typeof(e.value)<>'string'))
    OR p_receipt->>'signatureDigest' !~ '^[a-f0-9]{64}$'
    OR p_receipt->>'publicKeyDigest' !~ '^[a-f0-9]{64}$'
    OR p_receipt->>'certificateFingerprint' !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'Invalid routing receipt' USING ERRCODE='22023';
  END IF;
  state:=public.tm_lock_routing_scope(p_actor,(p_receipt->>'domainId')::uuid,
    (p_receipt->>'revision')::integer,(p_receipt->>'dnsChallengeId')::uuid,
    p_receipt->>'dnsProofDigest',(p_receipt->>'projectId')::uuid,p_receipt->>'keyId',p_receipt->>'publicKeyDigest');
  d:=state->'domain';
  SELECT * INTO c FROM public.tm_domain_routing_challenges
    WHERE id=(p_receipt->>'challengeId')::uuid AND domain_id=(p_receipt->>'domainId')::uuid FOR UPDATE;
  instant:=clock_timestamp(); verified_at:=(p_receipt->>'routingVerifiedAt')::timestamptz;
  IF NOT FOUND OR c.revoked_at IS NOT NULL OR c.consumed_at IS NOT NULL
    OR c.domain_revision<>(p_receipt->>'revision')::integer
    OR c.project_id<>(p_receipt->>'projectId')::uuid OR c.key_id<>p_receipt->>'keyId'
    OR c.created_at<(state->>'keyNotBefore')::timestamptz
    OR c.expires_at>(state->>'keyNotAfter')::timestamptz
    OR c.public_key_digest<>p_receipt->>'publicKeyDigest'
    OR c.dns_challenge_id<>(p_receipt->>'dnsChallengeId')::uuid
    OR c.challenge->>'dnsProofDigest'<>p_receipt->>'dnsProofDigest'
    OR p_receipt->>'hostname'<>d->>'hostname' OR p_receipt->>'environment'<>d->>'environment'
    OR (p_receipt->>'clinicId')::uuid<>(d->>'clinic_id')::uuid
    OR NOT isfinite(verified_at) OR verified_at<c.created_at OR verified_at>instant
    OR c.expires_at<=instant OR verified_at>=c.expires_at
    OR (p_receipt->>'expiresAt')::timestamptz<>c.expires_at THEN
    RAISE EXCEPTION 'Routing challenge changed' USING ERRCODE='40001';
  END IF;
  INSERT INTO public.tm_domain_routing_receipts(challenge_id,receipt,recorded_by)
    VALUES(c.id,p_receipt,p_actor);
  UPDATE public.tm_domain_routing_challenges SET consumed_at=instant WHERE id=c.id;
  INSERT INTO public.tm_domain_routing_audit(domain_id,challenge_id,actor_user_id,action)
    VALUES(c.domain_id,c.id,p_actor,'routing_recorded');
  RETURN p_receipt;
END;
$$;
REVOKE ALL ON FUNCTION public.tm_record_routing_receipt(uuid,jsonb) FROM PUBLIC,anon,authenticated;

-- ===== 021_domain_routing_reads.sql
-- RESERVED 021 by Codex, 22/10/2026. LOCAL proposal, not applied to Cloud.
-- Private worker reads only: no browser grants, proof writes, consumption or activation.
CREATE FUNCTION public.tm_read_routing_challenge(p_actor uuid,p_domain uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE d public.tm_clinic_domains%ROWTYPE; result jsonb;
BEGIN
  PERFORM 1 FROM public.tm_platform_operators o WHERE o.user_id=p_actor AND o.is_active
    AND o.role='super_admin' FOR SHARE;
  IF p_actor IS NULL OR NOT FOUND THEN
    RAISE EXCEPTION 'Administrative access denied' USING ERRCODE='42501';
  END IF;
  IF p_domain IS NULL THEN RAISE EXCEPTION 'Invalid domain' USING ERRCODE='22023'; END IF;
  SELECT * INTO d FROM public.tm_clinic_domains WHERE id=p_domain FOR SHARE;
  IF NOT FOUND OR d.status<>'pending_verification' THEN RETURN NULL; END IF;
  SELECT jsonb_build_object('domain',to_jsonb(d),'challenge',r.challenge) INTO result
    FROM public.tm_domain_routing_challenges r
    JOIN public.tm_domain_challenges c ON c.id=r.dns_challenge_id AND c.domain_id=d.id
    JOIN public.tm_domain_dns_proofs p ON p.challenge_id=c.id AND p.domain_id=d.id
    JOIN public.tm_domain_routing_keys k ON k.project_id=r.project_id AND k.key_id=r.key_id
    WHERE r.domain_id=d.id AND r.domain_revision=d.revision
      AND r.challenge->>'hostname'=d.hostname AND r.challenge->>'environment'=d.environment
      AND (r.challenge->>'clinicId')::uuid=d.clinic_id
      AND r.revoked_at IS NULL AND r.consumed_at IS NULL
      AND r.created_at<=clock_timestamp() AND r.expires_at>clock_timestamp()
      AND c.domain_revision=d.revision AND c.revoked_at IS NULL AND c.consumed_at IS NOT NULL
      AND c.expires_at>clock_timestamp() AND p.domain_revision=d.revision
      AND p.verified_at<=clock_timestamp() AND p.expires_at>clock_timestamp()
      AND p.proof_digest=r.challenge->>'dnsProofDigest' AND r.expires_at<=p.expires_at
      AND k.is_active AND k.public_key_digest=r.public_key_digest
      AND k.not_before<=r.created_at AND k.not_after>=r.expires_at
      AND k.not_before<=clock_timestamp() AND k.not_after>clock_timestamp()
    FOR SHARE OF r,c,p,k;
  RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION public.tm_read_routing_challenge(uuid,uuid) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.tm_read_routing_receipt(p_actor uuid,p_domain uuid,p_challenge uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE d public.tm_clinic_domains%ROWTYPE; r public.tm_domain_routing_challenges%ROWTYPE;
  saved public.tm_domain_routing_receipts%ROWTYPE; c public.tm_domain_challenges%ROWTYPE;
  p public.tm_domain_dns_proofs%ROWTYPE; k public.tm_domain_routing_keys%ROWTYPE;
  current_proof boolean; valid_proof boolean; instant timestamptz;
BEGIN
  PERFORM 1 FROM public.tm_platform_operators o WHERE o.user_id=p_actor AND o.is_active
    AND o.role='super_admin' FOR SHARE;
  IF p_actor IS NULL OR NOT FOUND THEN
    RAISE EXCEPTION 'Administrative access denied' USING ERRCODE='42501';
  END IF;
  IF p_domain IS NULL OR p_challenge IS NULL THEN
    RAISE EXCEPTION 'Invalid receipt request' USING ERRCODE='22023';
  END IF;
  SELECT * INTO d FROM public.tm_clinic_domains WHERE id=p_domain FOR SHARE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  -- Same order as writers after the domain lock: DNS, key, routing challenge.
  SELECT * INTO r FROM public.tm_domain_routing_challenges WHERE id=p_challenge AND domain_id=d.id;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT * INTO c FROM public.tm_domain_challenges WHERE id=r.dns_challenge_id AND domain_id=d.id FOR SHARE;
  SELECT * INTO p FROM public.tm_domain_dns_proofs WHERE challenge_id=r.dns_challenge_id AND domain_id=d.id FOR SHARE;
  SELECT * INTO k FROM public.tm_domain_routing_keys WHERE project_id=r.project_id AND key_id=r.key_id FOR SHARE;
  SELECT * INTO r FROM public.tm_domain_routing_challenges WHERE id=p_challenge AND domain_id=d.id FOR SHARE;
  SELECT * INTO saved FROM public.tm_domain_routing_receipts WHERE challenge_id=r.id FOR SHARE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  instant:=clock_timestamp();
  current_proof:=coalesce(d.status='pending_verification' AND r.domain_revision=d.revision
    AND r.challenge->>'hostname'=d.hostname AND r.challenge->>'environment'=d.environment
    AND (r.challenge->>'clinicId')::uuid=d.clinic_id
    AND r.revoked_at IS NULL AND r.consumed_at IS NOT NULL
    AND c.revoked_at IS NULL AND c.consumed_at IS NOT NULL AND c.domain_revision=d.revision
    AND p.domain_revision=d.revision AND p.proof_digest=r.challenge->>'dnsProofDigest'
    AND k.public_key_digest=r.public_key_digest,false);
  valid_proof:=coalesce(current_proof AND k.is_active AND r.created_at>=k.not_before
    AND r.expires_at<=k.not_after AND k.not_before<=instant AND k.not_after>instant
    AND r.expires_at>instant AND c.expires_at>instant AND p.expires_at>instant
    AND p.verified_at<=instant AND (saved.receipt->>'routingVerifiedAt')::timestamptz<=instant,false);
  RETURN jsonb_build_object('receipt',saved.receipt,'recordedAt',saved.recorded_at,
    'recordedBy',saved.recorded_by,'isCurrent',current_proof,'isValid',valid_proof);
END;
$$;
REVOKE ALL ON FUNCTION public.tm_read_routing_receipt(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated;

-- ===== 022_domain_routing_key_revocation.sql
-- LOCAL proposal 022: private, audited key revocation; no provisioning/grants/activation.
ALTER TABLE public.tm_domain_routing_keys
  ADD COLUMN revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
  ADD COLUMN revoked_at timestamptz CHECK(isfinite(revoked_at)),
  ADD COLUMN revoked_by uuid,
  ADD CONSTRAINT tm_routing_key_revocation_state CHECK(
    (revoked_at IS NULL AND revoked_by IS NULL) OR
    (NOT is_active AND revoked_at IS NOT NULL AND revoked_by IS NOT NULL));
CREATE TABLE public.tm_domain_routing_key_audit(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,key_id text NOT NULL,
  actor_user_id uuid NOT NULL,action text NOT NULL CHECK(action='routing_key_revoked'),
  previous_revision integer NOT NULL CHECK(previous_revision>0),
  revision integer NOT NULL CHECK(revision=previous_revision+1),
  was_active boolean NOT NULL,public_key_digest text NOT NULL CHECK(public_key_digest ~ '^[a-f0-9]{64}$'),
  occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  FOREIGN KEY(project_id,key_id) REFERENCES public.tm_domain_routing_keys(project_id,key_id)
);
ALTER TABLE public.tm_domain_routing_key_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tm_domain_routing_key_audit FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.tm_revoke_routing_key(p_actor uuid,p_project uuid,p_key text,p_expected_revision integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE k public.tm_domain_routing_keys%ROWTYPE; prior_revision integer; prior_active boolean; changed boolean:=false;
BEGIN
  -- Never acquire domain/DNS locks after the key lock: existing proof writer order is preserved.
  PERFORM 1 FROM public.tm_platform_operators o WHERE o.user_id=p_actor AND o.is_active AND o.role='super_admin' FOR SHARE;
  IF p_actor IS NULL OR NOT FOUND THEN
    RAISE EXCEPTION 'Administrative access denied' USING ERRCODE='42501';
  END IF;
  IF p_project IS NULL OR p_key IS NULL OR p_key !~ '^[a-zA-Z0-9_-]{1,64}$'
    OR p_expected_revision IS NULL OR p_expected_revision<1 THEN
    RAISE EXCEPTION 'Invalid key revision' USING ERRCODE='22023';
  END IF;
  SELECT * INTO k FROM public.tm_domain_routing_keys WHERE project_id=p_project AND key_id=p_key FOR UPDATE;
  IF NOT FOUND OR k.revision<>p_expected_revision THEN
    RAISE EXCEPTION 'Routing key changed' USING ERRCODE='40001';
  END IF;
  IF k.revoked_at IS NULL THEN
    prior_revision:=k.revision;prior_active:=k.is_active;
    UPDATE public.tm_domain_routing_keys SET is_active=false,revision=revision+1,
      revoked_at=clock_timestamp(),revoked_by=p_actor
      WHERE project_id=p_project AND key_id=p_key RETURNING * INTO k;
    INSERT INTO public.tm_domain_routing_key_audit(project_id,key_id,actor_user_id,action,
      previous_revision,revision,was_active,public_key_digest)
      VALUES(p_project,p_key,p_actor,'routing_key_revoked',prior_revision,k.revision,prior_active,k.public_key_digest);
    changed:=true;
  END IF;
  RETURN jsonb_build_object('projectId',k.project_id,'keyId',k.key_id,'revision',k.revision,
    'isActive',k.is_active,'revokedAt',k.revoked_at,'revokedBy',k.revoked_by,'changed',changed);
END;
$$;
REVOKE ALL ON FUNCTION public.tm_revoke_routing_key(uuid,uuid,text,integer) FROM PUBLIC,anon,authenticated;

-- ===== 023_domain_routing_key_audit_read.sql
-- LOCAL proposal 023: private key audit reader. No browser grants or remote application.
CREATE FUNCTION public.tm_read_routing_key_audit(p_actor uuid,p_project uuid,p_key text,p_before uuid DEFAULT NULL,p_limit integer DEFAULT 25)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE boundary public.tm_domain_routing_key_audit%ROWTYPE; result jsonb;
BEGIN
  PERFORM 1 FROM public.tm_platform_operators WHERE user_id=p_actor AND is_active AND role='super_admin';
  IF p_actor IS NULL OR NOT FOUND THEN
    RAISE EXCEPTION 'Administrative access denied' USING ERRCODE='42501';
  END IF;
  IF p_project IS NULL OR p_key IS NULL OR p_key !~ '^[a-zA-Z0-9_-]{1,64}$'
    OR p_limit IS NULL OR p_limit<1 OR p_limit>100 THEN
    RAISE EXCEPTION 'Invalid audit request' USING ERRCODE='22023';
  END IF;
  IF p_before IS NOT NULL THEN
    SELECT * INTO boundary FROM public.tm_domain_routing_key_audit
      WHERE id=p_before AND project_id=p_project AND key_id=p_key;
    IF NOT FOUND THEN RAISE EXCEPTION 'Invalid audit cursor' USING ERRCODE='22023'; END IF;
  END IF;
  SELECT coalesce(jsonb_agg(entry ORDER BY occurred_at DESC,id DESC),'[]'::jsonb) INTO result FROM (
    SELECT a.id,a.occurred_at,jsonb_build_object(
      'id',a.id,'actorUserId',a.actor_user_id,'action',a.action,
      'previousRevision',a.previous_revision,'revision',a.revision,
      'wasActive',a.was_active,'publicKeyDigest',a.public_key_digest,'occurredAt',a.occurred_at) AS entry
    FROM public.tm_domain_routing_key_audit a
    WHERE a.project_id=p_project AND a.key_id=p_key
      AND (p_before IS NULL OR (a.occurred_at,a.id)<(boundary.occurred_at,boundary.id))
    ORDER BY a.occurred_at DESC,a.id DESC LIMIT p_limit
  ) page;
  RETURN jsonb_build_object('projectId',p_project,'keyId',p_key,'entries',result);
END;
$$;
REVOKE ALL ON FUNCTION public.tm_read_routing_key_audit(uuid,uuid,text,uuid,integer) FROM PUBLIC,anon,authenticated;

-- ===== 024_domain_routing_key_inventory.sql
-- LOCAL proposal 024: private project-scoped key metadata inventory. No provisioning.
CREATE INDEX tm_routing_key_audit_page ON public.tm_domain_routing_key_audit(project_id,key_id,occurred_at DESC,id DESC);
CREATE FUNCTION public.tm_list_routing_keys(p_actor uuid,p_project uuid,p_after text DEFAULT NULL,p_limit integer DEFAULT 25)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
  PERFORM 1 FROM public.tm_platform_operators WHERE user_id=p_actor AND is_active AND role='super_admin';
  IF p_actor IS NULL OR NOT FOUND THEN RAISE EXCEPTION 'Administrative access denied' USING ERRCODE='42501'; END IF;
  IF p_project IS NULL OR p_limit IS NULL OR p_limit<1 OR p_limit>100 OR
    (p_after IS NOT NULL AND p_after !~ '^[a-zA-Z0-9_-]{1,64}$') THEN
    RAISE EXCEPTION 'Invalid key inventory request' USING ERRCODE='22023';
  END IF;
  SELECT coalesce(jsonb_agg(entry ORDER BY key_id COLLATE "C"),'[]'::jsonb) INTO result FROM (
    SELECT k.key_id,jsonb_build_object('keyId',k.key_id,'revision',k.revision,
      'publicKeyDigest',k.public_key_digest,'isActive',k.is_active,
      'notBefore',k.not_before,'notAfter',k.not_after,'revokedAt',k.revoked_at,'revokedBy',k.revoked_by) AS entry
    FROM public.tm_domain_routing_keys k WHERE k.project_id=p_project
      AND (p_after IS NULL OR k.key_id COLLATE "C">p_after COLLATE "C")
    ORDER BY k.key_id COLLATE "C" LIMIT p_limit
  ) page;
  RETURN jsonb_build_object('projectId',p_project,'keys',result);
END;
$$;
REVOKE ALL ON FUNCTION public.tm_list_routing_keys(uuid,uuid,text,integer) FROM PUBLIC,anon,authenticated;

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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='f6c77ca88bbf17635ba0dfd65e865b09') THEN RAISE EXCEPTION 'LOTE ABORTADO: funcoes divergem do estado esperado'; END IF;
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='7405bbcc30ffd839d5ee58c89414b1eb') THEN RAISE EXCEPTION 'LOTE ABORTADO: permissoes divergem do estado esperado'; END IF;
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='eb2c57d44d35adbb43ec193ebd508174') THEN RAISE EXCEPTION 'LOTE ABORTADO: estrutura diverge do estado esperado'; END IF;
  IF NOT ((SELECT relrowsecurity FROM pg_class WHERE oid='public.tm_domain_routing_key_audit'::regclass) AND NOT has_table_privilege('anon','public.tm_domain_routing_key_audit','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.tm_domain_routing_key_audit','INSERT,UPDATE,DELETE,TRUNCATE') AND (SELECT count(*) FROM public.tm_domain_routing_key_audit)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: RLS, privilegios ou dados inesperados em tm_domain_routing_key_audit'; END IF;
  IF NOT ((SELECT relrowsecurity FROM pg_class WHERE oid='public.tm_domain_routing_audit'::regclass) AND NOT has_table_privilege('anon','public.tm_domain_routing_audit','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.tm_domain_routing_audit','INSERT,UPDATE,DELETE,TRUNCATE') AND (SELECT count(*) FROM public.tm_domain_routing_audit)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: RLS, privilegios ou dados inesperados em tm_domain_routing_audit'; END IF;
  IF NOT ((SELECT relrowsecurity FROM pg_class WHERE oid='public.tm_domain_routing_receipts'::regclass) AND NOT has_table_privilege('anon','public.tm_domain_routing_receipts','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.tm_domain_routing_receipts','INSERT,UPDATE,DELETE,TRUNCATE') AND (SELECT count(*) FROM public.tm_domain_routing_receipts)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: RLS, privilegios ou dados inesperados em tm_domain_routing_receipts'; END IF;
  IF NOT ((SELECT relrowsecurity FROM pg_class WHERE oid='public.tm_domain_routing_challenges'::regclass) AND NOT has_table_privilege('anon','public.tm_domain_routing_challenges','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.tm_domain_routing_challenges','INSERT,UPDATE,DELETE,TRUNCATE') AND (SELECT count(*) FROM public.tm_domain_routing_challenges)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: RLS, privilegios ou dados inesperados em tm_domain_routing_challenges'; END IF;
  IF NOT ((SELECT relrowsecurity FROM pg_class WHERE oid='public.tm_domain_routing_keys'::regclass) AND NOT has_table_privilege('anon','public.tm_domain_routing_keys','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.tm_domain_routing_keys','INSERT,UPDATE,DELETE,TRUNCATE') AND (SELECT count(*) FROM public.tm_domain_routing_keys)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: RLS, privilegios ou dados inesperados em tm_domain_routing_keys'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_list_routing_keys(uuid, uuid, text, integer)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_list_routing_keys executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_read_routing_key_audit(uuid, uuid, text, uuid, integer)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_read_routing_key_audit executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_revoke_routing_key(uuid, uuid, text, integer)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_revoke_routing_key executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_read_routing_receipt(uuid, uuid, uuid)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_read_routing_receipt executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_read_routing_challenge(uuid, uuid)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_read_routing_challenge executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_record_routing_receipt(uuid, jsonb)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_record_routing_receipt executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_issue_routing_challenge(uuid, jsonb)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_issue_routing_challenge executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_lock_routing_scope(uuid, uuid, integer, uuid, text, uuid, text, text)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_lock_routing_scope executavel por anon'; END IF;
END
$post$;
