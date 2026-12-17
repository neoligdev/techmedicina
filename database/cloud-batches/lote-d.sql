-- LOTE D — gerado por scripts/build-cloud-batches-dh.mjs; não editar à mão.
-- Executar como UMA única requisição (transação implícita): qualquer erro desfaz todo o lote.
-- 017_domain_challenges.sql sha256 6959445293fc16a7527ee1ec02e5caf780236e2a7dcb559e806f3791cc95eaa7
-- 018_domain_dns_observations.sql sha256 ce24344e6ba68ba5b2a6839158786a3b043fc0f1cf5c75fdd5b8d6e6f9fd2586
-- 019_domain_dns_proof_read.sql sha256 b2f38f00363d2bdd19587dc858c38365dda5654e05c4e98cce775b8289aa0a73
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='bfbbda4aed4ff569dab5001512e6ee33') THEN RAISE EXCEPTION 'LOTE ABORTADO: funcoes divergem do estado anterior'; END IF;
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='ea1ddeb818fbb9cca02a6b520be7ba32') THEN RAISE EXCEPTION 'LOTE ABORTADO: permissoes divergem do estado anterior'; END IF;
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='e93cbf656aa673a6fe0204e1b0cf1f2c') THEN RAISE EXCEPTION 'LOTE ABORTADO: estrutura diverge do estado anterior'; END IF;
END
$pre$;
-- ===== 017_domain_challenges.sql
-- Local proposal only: audited challenge issuance/rotation, never domain activation.
CREATE TABLE public.tm_domain_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_id uuid NOT NULL REFERENCES public.tm_clinic_domains(id),
  domain_revision integer NOT NULL CHECK (domain_revision > 0),
  token text NOT NULL UNIQUE CHECK (token ~ '^[a-f0-9]{64}$'),
  issued_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  expires_at timestamptz NOT NULL CHECK (isfinite(expires_at) AND expires_at > created_at),
  revoked_at timestamptz CHECK (revoked_at >= created_at)
);
CREATE UNIQUE INDEX tm_domain_challenge_current ON public.tm_domain_challenges(domain_id)
  WHERE revoked_at IS NULL;
ALTER TABLE public.tm_domain_challenges ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tm_domain_challenges FROM PUBLIC,anon,authenticated;
-- Tokens have no table SELECT grant, even for operators; issuance returns only the new one.
CREATE TABLE public.tm_domain_challenge_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_id uuid NOT NULL REFERENCES public.tm_clinic_domains(id),
  challenge_id uuid NOT NULL REFERENCES public.tm_domain_challenges(id),
  domain_revision integer NOT NULL CHECK (domain_revision>0),
  actor_user_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('challenge_issued','challenge_rotated')),
  occurred_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.tm_domain_challenge_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tm_domain_challenge_audit FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.tm_domain_challenge_audit TO authenticated;
CREATE POLICY tm_challenge_audit_operator_read ON public.tm_domain_challenge_audit
  FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.tm_platform_operators o
    WHERE o.user_id=(SELECT auth.uid()) AND o.is_active AND o.role='super_admin'));
-- Token and expiry must originate in reviewed server policy. No public HTTP handler is added.
CREATE FUNCTION public.tm_issue_domain_challenge(
  p_domain_id uuid,p_expected_revision integer,p_token text,p_expires_at timestamptz
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  domain_row public.tm_clinic_domains%ROWTYPE;
  saved public.tm_domain_challenges%ROWTYPE;
  had_previous boolean;
  issued_at timestamptz;
BEGIN
  -- Lock authorization before domain: revocation cannot race a protected write.
  PERFORM 1 FROM public.tm_platform_operators o
    WHERE o.user_id=auth.uid() AND o.is_active AND o.role='super_admin' FOR SHARE;
  IF auth.uid() IS NULL OR NOT FOUND THEN
    RAISE EXCEPTION 'Administrative access denied' USING ERRCODE='42501';
  END IF;
  IF p_domain_id IS NULL OR p_expected_revision IS NULL OR p_expected_revision<1
    OR p_token IS NULL OR p_token !~ '^[a-f0-9]{64}$' OR p_expires_at IS NULL
    OR NOT isfinite(p_expires_at) THEN
    RAISE EXCEPTION 'Invalid challenge input' USING ERRCODE='22023';
  END IF;
  SELECT * INTO domain_row FROM public.tm_clinic_domains WHERE id=p_domain_id FOR UPDATE;
  IF NOT FOUND OR domain_row.revision<>p_expected_revision
    OR domain_row.status<>'pending_verification' THEN
    RAISE EXCEPTION 'Domain challenge changed' USING ERRCODE='40001';
  END IF;
  -- DNS TXT prefix must fit. Reject IP literals, local and known preview suffixes.
  IF char_length('_plugpix-verification.'||domain_row.hostname)>253
    OR domain_row.hostname ~ '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$'
    OR domain_row.hostname ~ '(^|\.)(localhost|local|test|invalid|example)$'
    OR domain_row.hostname ~ '(^|\.)(lovable\.app|lovableproject\.com)$' THEN
    RAISE EXCEPTION 'Invalid verification hostname' USING ERRCODE='22023';
  END IF;
  issued_at := clock_timestamp();
  IF p_expires_at<=issued_at THEN
    RAISE EXCEPTION 'Challenge expiry must be future' USING ERRCODE='22023';
  END IF;
  UPDATE public.tm_domain_challenges SET revoked_at=issued_at
    WHERE domain_id=domain_row.id AND revoked_at IS NULL;
  had_previous := FOUND;
  UPDATE public.tm_clinic_domains SET revision=revision+1 WHERE id=domain_row.id
    RETURNING * INTO domain_row;
  INSERT INTO public.tm_domain_challenges(domain_id,domain_revision,token,issued_by,created_at,expires_at)
    VALUES(domain_row.id,domain_row.revision,p_token,auth.uid(),issued_at,p_expires_at)
    RETURNING * INTO saved;
  INSERT INTO public.tm_domain_challenge_audit(domain_id,actor_user_id,action,challenge_id,domain_revision)
    VALUES(domain_row.id,auth.uid(),CASE WHEN had_previous THEN 'challenge_rotated' ELSE 'challenge_issued' END,
      saved.id,domain_row.revision);
  RETURN jsonb_build_object('id',saved.id,'domainId',domain_row.id,'clinicId',domain_row.clinic_id,
    'hostname',domain_row.hostname,'environment',domain_row.environment,'revision',domain_row.revision,
    'token',saved.token,'createdAt',saved.created_at,'expiresAt',saved.expires_at);
END;
$$;
REVOKE ALL ON FUNCTION public.tm_issue_domain_challenge(uuid,integer,text,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tm_issue_domain_challenge(uuid,integer,text,timestamptz) TO authenticated;

-- ===== 018_domain_dns_observations.sql
-- Local proposal: read current challenges; only a trusted database owner may persist DNS observations.
ALTER TABLE public.tm_domain_challenges ADD COLUMN consumed_at timestamptz
  CHECK (consumed_at>=created_at AND consumed_at<expires_at);
CREATE TABLE public.tm_domain_dns_proofs (
  challenge_id uuid PRIMARY KEY REFERENCES public.tm_domain_challenges(id),
  domain_id uuid NOT NULL REFERENCES public.tm_clinic_domains(id),
  domain_revision integer NOT NULL CHECK (domain_revision>0),
  verified_at timestamptz NOT NULL CHECK (isfinite(verified_at)),
  expires_at timestamptz NOT NULL CHECK (isfinite(expires_at) AND expires_at>verified_at),
  proof_digest text NOT NULL CHECK (proof_digest ~ '^[a-f0-9]{64}$'),
  actor_user_id uuid NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.tm_domain_dns_proofs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tm_domain_dns_proofs FROM PUBLIC,anon,authenticated;
-- No browser-writable proof flags and no new service account or grants.
CREATE FUNCTION public.tm_read_domain_challenge(p_domain_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE d public.tm_clinic_domains%ROWTYPE; c public.tm_domain_challenges%ROWTYPE;
BEGIN
  PERFORM 1 FROM public.tm_platform_operators o
    WHERE o.user_id=auth.uid() AND o.is_active AND o.role='super_admin' FOR SHARE;
  IF auth.uid() IS NULL OR NOT FOUND THEN
    RAISE EXCEPTION 'Administrative access denied' USING ERRCODE='42501';
  END IF;
  SELECT * INTO d FROM public.tm_clinic_domains WHERE id=p_domain_id FOR SHARE;
  IF NOT FOUND OR d.status<>'pending_verification' THEN RETURN NULL; END IF;
  SELECT * INTO c FROM public.tm_domain_challenges
    WHERE domain_id=d.id AND domain_revision=d.revision AND revoked_at IS NULL
      AND consumed_at IS NULL AND created_at<=clock_timestamp() AND expires_at>clock_timestamp();
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object('domain',jsonb_build_object('id',d.id,'clinic_id',d.clinic_id,'hostname',d.hostname,
    'environment',d.environment,'status',d.status,'revision',d.revision,'created_at',d.created_at),'challenge',jsonb_build_object(
    'id',c.id,'domainId',d.id,'clinicId',d.clinic_id,'hostname',d.hostname,
    'environment',d.environment,'revision',d.revision,'token',c.token,
    'createdAt',c.created_at,'expiresAt',c.expires_at));
END;
$$;
REVOKE ALL ON FUNCTION public.tm_read_domain_challenge(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tm_read_domain_challenge(uuid) TO authenticated;

-- Private persistence boundary: worker identity/deployment must be reviewed before any grant.
CREATE FUNCTION public.tm_record_domain_dns_proof(
  p_actor_user_id uuid,p_domain_id uuid,p_challenge_id uuid,p_expected_revision integer,
  p_verified_at timestamptz,p_proof_digest text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE d public.tm_clinic_domains%ROWTYPE; c public.tm_domain_challenges%ROWTYPE; checked_at timestamptz;
BEGIN
  PERFORM 1 FROM public.tm_platform_operators o
    WHERE o.user_id=p_actor_user_id AND o.is_active AND o.role='super_admin' FOR SHARE;
  IF p_actor_user_id IS NULL OR NOT FOUND THEN
    RAISE EXCEPTION 'Administrative access denied' USING ERRCODE='42501';
  END IF;
  IF p_domain_id IS NULL OR p_challenge_id IS NULL OR p_expected_revision IS NULL
    OR p_verified_at IS NULL OR NOT isfinite(p_verified_at)
    OR p_proof_digest IS NULL OR p_proof_digest !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'Invalid observation' USING ERRCODE='22023';
  END IF;
  SELECT * INTO d FROM public.tm_clinic_domains WHERE id=p_domain_id FOR UPDATE;
  IF NOT FOUND OR d.status<>'pending_verification' OR d.revision<>p_expected_revision THEN
    RAISE EXCEPTION 'Domain challenge changed' USING ERRCODE='40001';
  END IF;
  SELECT * INTO c FROM public.tm_domain_challenges
    WHERE id=p_challenge_id AND domain_id=d.id AND domain_revision=d.revision FOR UPDATE;
  checked_at:=clock_timestamp();
  IF NOT FOUND OR c.revoked_at IS NOT NULL OR c.consumed_at IS NOT NULL
    OR c.created_at>checked_at OR c.expires_at<=checked_at
    OR p_verified_at<c.created_at OR p_verified_at>=c.expires_at OR p_verified_at>checked_at THEN
    RAISE EXCEPTION 'Domain challenge changed' USING ERRCODE='40001';
  END IF;
  INSERT INTO public.tm_domain_dns_proofs(challenge_id,domain_id,domain_revision,verified_at,expires_at,proof_digest,actor_user_id)
    VALUES(c.id,d.id,d.revision,p_verified_at,c.expires_at,p_proof_digest,p_actor_user_id);
  UPDATE public.tm_domain_challenges SET consumed_at=checked_at WHERE id=c.id;
  RETURN jsonb_build_object('challengeId',c.id,'domainId',d.id,'clinicId',d.clinic_id,
    'hostname',d.hostname,'environment',d.environment,'revision',d.revision,
    'dnsVerifiedAt',p_verified_at,'expiresAt',c.expires_at,'proofDigest',p_proof_digest);
END;
$$;
REVOKE ALL ON FUNCTION public.tm_record_domain_dns_proof(uuid,uuid,uuid,integer,timestamptz,text)
  FROM PUBLIC,anon,authenticated;

-- ===== 019_domain_dns_proof_read.sql
-- Local proposal: inspect an already-consumed DNS proof without replaying it.
CREATE FUNCTION public.tm_read_domain_dns_proof(p_domain_id uuid,p_challenge_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE d public.tm_clinic_domains%ROWTYPE; c public.tm_domain_challenges%ROWTYPE; p public.tm_domain_dns_proofs%ROWTYPE;
  current_proof boolean;
BEGIN
  PERFORM 1 FROM public.tm_platform_operators o
    WHERE o.user_id=auth.uid() AND o.is_active AND o.role='super_admin' FOR SHARE;
  IF auth.uid() IS NULL OR NOT FOUND THEN
    RAISE EXCEPTION 'Administrative access denied' USING ERRCODE='42501';
  END IF;
  SELECT * INTO d FROM public.tm_clinic_domains WHERE id=p_domain_id FOR SHARE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT * INTO c FROM public.tm_domain_challenges WHERE id=p_challenge_id AND domain_id=d.id FOR SHARE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT * INTO p FROM public.tm_domain_dns_proofs WHERE challenge_id=c.id AND domain_id=d.id;
  IF NOT FOUND THEN RETURN NULL; END IF;
  current_proof:=d.revision=p.domain_revision AND c.revoked_at IS NULL AND c.consumed_at IS NOT NULL;
  RETURN jsonb_build_object('proof',jsonb_build_object('challengeId',c.id,'domainId',d.id,
    'clinicId',d.clinic_id,'hostname',d.hostname,'environment',d.environment,
    'revision',p.domain_revision,'dnsVerifiedAt',p.verified_at,'expiresAt',p.expires_at,'proofDigest',p.proof_digest),
    'recordedAt',p.recorded_at,'recordedBy',p.actor_user_id,'isCurrent',current_proof,
    'isValid',current_proof AND p.verified_at<=clock_timestamp() AND p.expires_at>clock_timestamp());
END;
$$;
REVOKE ALL ON FUNCTION public.tm_read_domain_dns_proof(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tm_read_domain_dns_proof(uuid,uuid) TO authenticated;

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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='9e61df38c91180310feb19d6b71150a8') THEN RAISE EXCEPTION 'LOTE ABORTADO: funcoes divergem do estado esperado'; END IF;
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='9c515514dc9675684f963b3bf7936ff4') THEN RAISE EXCEPTION 'LOTE ABORTADO: permissoes divergem do estado esperado'; END IF;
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='8b041d201946b5dd33712cef288da227') THEN RAISE EXCEPTION 'LOTE ABORTADO: estrutura diverge do estado esperado'; END IF;
  IF NOT ((SELECT relrowsecurity FROM pg_class WHERE oid='public.tm_domain_dns_proofs'::regclass) AND NOT has_table_privilege('anon','public.tm_domain_dns_proofs','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.tm_domain_dns_proofs','INSERT,UPDATE,DELETE,TRUNCATE') AND (SELECT count(*) FROM public.tm_domain_dns_proofs)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: RLS, privilegios ou dados inesperados em tm_domain_dns_proofs'; END IF;
  IF NOT ((SELECT relrowsecurity FROM pg_class WHERE oid='public.tm_domain_challenge_audit'::regclass) AND NOT has_table_privilege('anon','public.tm_domain_challenge_audit','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.tm_domain_challenge_audit','INSERT,UPDATE,DELETE,TRUNCATE') AND (SELECT count(*) FROM public.tm_domain_challenge_audit)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: RLS, privilegios ou dados inesperados em tm_domain_challenge_audit'; END IF;
  IF NOT ((SELECT relrowsecurity FROM pg_class WHERE oid='public.tm_domain_challenges'::regclass) AND NOT has_table_privilege('anon','public.tm_domain_challenges','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.tm_domain_challenges','INSERT,UPDATE,DELETE,TRUNCATE') AND (SELECT count(*) FROM public.tm_domain_challenges)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: RLS, privilegios ou dados inesperados em tm_domain_challenges'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_read_domain_dns_proof(uuid, uuid)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_read_domain_dns_proof executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_record_domain_dns_proof(uuid, uuid, uuid, integer, timestamp with time zone, text)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_record_domain_dns_proof executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_read_domain_challenge(uuid)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_read_domain_challenge executavel por anon'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_issue_domain_challenge(uuid, integer, text, timestamp with time zone)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_issue_domain_challenge executavel por anon'; END IF;
END
$post$;
