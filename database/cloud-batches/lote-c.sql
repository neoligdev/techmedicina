-- LOTE C — gerado por scripts/build-cloud-batches.mjs; não editar à mão.
-- Executar como UMA única requisição (transação implícita): qualquer erro desfaz todo o lote.
-- 052_journey_scoring_policies.sql sha256 3f1ac9b364b70f38ec58974b685e03db64194b7b3c4d00c43f2b3518ca1d2ef7
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';
DO $pre$
BEGIN
  IF NOT (to_regprocedure('public.tm_request_role()') IS NOT NULL) THEN RAISE EXCEPTION 'LOTE ABORTADO: lote A nao aplicado'; END IF;
  IF NOT (to_regclass('public.tm_journey_scoring_policies') IS NULL AND to_regclass('public.tm_journey_policy_audit') IS NULL) THEN RAISE EXCEPTION 'LOTE ABORTADO: tabelas do lote C ja existem'; END IF;
  IF NOT (to_regprocedure('public.tm_require_platform_super_admin()') IS NULL AND to_regprocedure('public.tm_valid_journey_weights(jsonb)') IS NULL) THEN RAISE EXCEPTION 'LOTE ABORTADO: funcoes do lote C ja existem'; END IF;
END
$pre$;
-- ===== 052_journey_scoring_policies.sql
-- 052: políticas de pontuação da JORNADA versionadas, geridas pelo Super ADM, com auditoria (local; não aplicada no Cloud).
-- Depende da 050 (tm_request_role). Nenhuma política é criada nem ativada aqui: criar e ativar é decisão do Super ADM.
-- Conteúdo de uma versão é imutável; só muda o ciclo de vida (ativação e aposentadoria), sempre auditado.
-- JORNADA mede participação nos compromissos de saúde; não é diagnóstico nem VITALIDADE.
CREATE FUNCTION public.tm_valid_journey_weights(p_weights jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path='' AS $$
  SELECT CASE WHEN p_weights IS NULL OR jsonb_typeof(p_weights)<>'object' THEN false ELSE
    (SELECT array_agg(k ORDER BY k) FROM jsonb_object_keys(p_weights) k)
      = ARRAY['activity','check_in','emotion','hydration','medication','nutrition','protocol','sleep']::text[]
    AND NOT EXISTS (
      SELECT 1 FROM jsonb_each(p_weights) e
      WHERE CASE WHEN jsonb_typeof(e.value)<>'number' THEN true
                 ELSE (e.value::text)::numeric<=0 OR (e.value::text)::numeric>1000 END)
  END
$$;
REVOKE ALL ON FUNCTION public.tm_valid_journey_weights(jsonb) FROM PUBLIC,anon,authenticated;

CREATE TABLE public.tm_journey_scoring_policies (
  rules_version text PRIMARY KEY CHECK (rules_version ~ '^[a-z0-9][a-z0-9._-]{0,63}$'),
  weights jsonb NOT NULL CHECK (public.tm_valid_journey_weights(weights)),
  split_kind_weight boolean NOT NULL,
  absence_as_no_data boolean NOT NULL,
  rationale text NOT NULL CHECK (char_length(btrim(rationale)) BETWEEN 10 AND 2000),
  -- 'provisional': sem validação clínica formal (caso da jornada-v1.0 de 16/12/2026).
  clinical_status text NOT NULL CHECK (clinical_status IN ('provisional','clinically_reviewed')),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  activated_by uuid,
  activated_at timestamptz,
  retired_by uuid,
  retired_at timestamptz,
  CHECK ((activated_at IS NULL) = (activated_by IS NULL)),
  CHECK ((retired_at IS NULL) = (retired_by IS NULL)),
  CHECK (retired_at IS NULL OR activated_at IS NOT NULL)
);
-- No máximo uma versão vigente.
CREATE UNIQUE INDEX tm_journey_scoring_policies_one_active
  ON public.tm_journey_scoring_policies ((true))
  WHERE activated_at IS NOT NULL AND retired_at IS NULL;

CREATE TABLE public.tm_journey_policy_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  rules_version text NOT NULL REFERENCES public.tm_journey_scoring_policies(rules_version),
  action text NOT NULL CHECK (action IN ('create','activate','retire')),
  actor_user_id uuid NOT NULL,
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 10 AND 2000),
  occurred_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.tm_journey_scoring_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tm_journey_policy_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tm_journey_scoring_policies, public.tm_journey_policy_audit FROM PUBLIC,anon,authenticated;
-- Privilégios padrão do Cloud concedem uso de sequências novas a anon/authenticated; a identidade da auditoria é só do servidor.
REVOKE ALL ON SEQUENCE public.tm_journey_policy_audit_id_seq FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.tm_guard_journey_policy_change()
RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  IF TG_OP IN ('DELETE','TRUNCATE') THEN
    RAISE EXCEPTION 'Journey policies are immutable' USING ERRCODE='42501';
  END IF;
  IF NEW.rules_version IS DISTINCT FROM OLD.rules_version OR NEW.weights IS DISTINCT FROM OLD.weights
     OR NEW.split_kind_weight IS DISTINCT FROM OLD.split_kind_weight
     OR NEW.absence_as_no_data IS DISTINCT FROM OLD.absence_as_no_data
     OR NEW.rationale IS DISTINCT FROM OLD.rationale OR NEW.clinical_status IS DISTINCT FROM OLD.clinical_status
     OR NEW.created_by IS DISTINCT FROM OLD.created_by OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR (OLD.activated_at IS NOT NULL AND (NEW.activated_at IS DISTINCT FROM OLD.activated_at
         OR NEW.activated_by IS DISTINCT FROM OLD.activated_by))
     OR (OLD.retired_at IS NOT NULL AND (NEW.retired_at IS DISTINCT FROM OLD.retired_at
         OR NEW.retired_by IS DISTINCT FROM OLD.retired_by))
     OR (OLD.retired_at IS NULL AND NEW.retired_at IS NOT NULL AND OLD.activated_at IS NULL) THEN
    RAISE EXCEPTION 'Journey policy content is immutable' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END $$;
CREATE FUNCTION public.tm_guard_journey_policy_audit()
RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  RAISE EXCEPTION 'Journey policy audit is append-only' USING ERRCODE='42501';
END $$;
REVOKE ALL ON FUNCTION public.tm_guard_journey_policy_change(), public.tm_guard_journey_policy_audit()
  FROM PUBLIC,anon,authenticated;
CREATE TRIGGER tm_journey_policy_immutable BEFORE UPDATE OR DELETE ON public.tm_journey_scoring_policies
  FOR EACH ROW EXECUTE FUNCTION public.tm_guard_journey_policy_change();
CREATE TRIGGER tm_journey_policy_no_truncate BEFORE TRUNCATE ON public.tm_journey_scoring_policies
  FOR EACH STATEMENT EXECUTE FUNCTION public.tm_guard_journey_policy_change();
CREATE TRIGGER tm_journey_policy_audit_immutable BEFORE UPDATE OR DELETE ON public.tm_journey_policy_audit
  FOR EACH ROW EXECUTE FUNCTION public.tm_guard_journey_policy_audit();
CREATE TRIGGER tm_journey_policy_audit_no_truncate BEFORE TRUNCATE ON public.tm_journey_policy_audit
  FOR EACH STATEMENT EXECUTE FUNCTION public.tm_guard_journey_policy_audit();

CREATE FUNCTION public.tm_require_platform_super_admin()
RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid := auth.uid();
BEGIN
  IF actor IS NULL OR NOT EXISTS (SELECT 1 FROM public.tm_platform_operators o
     WHERE o.user_id=actor AND o.role='super_admin' AND o.is_active) THEN
    RAISE EXCEPTION 'Super admin required' USING ERRCODE='42501';
  END IF;
  RETURN actor;
END $$;
REVOKE ALL ON FUNCTION public.tm_require_platform_super_admin() FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.tm_journey_policy_json(p public.tm_journey_scoring_policies)
RETURNS jsonb LANGUAGE sql STABLE SET search_path='' AS $$
  SELECT jsonb_build_object('rulesVersion',p.rules_version,'weights',p.weights,
    'splitKindWeight',p.split_kind_weight,'absenceAsNoData',p.absence_as_no_data,
    'rationale',p.rationale,'clinicalStatus',p.clinical_status,'createdAt',p.created_at,
    'activatedAt',p.activated_at,'retiredAt',p.retired_at,
    'state',CASE WHEN p.retired_at IS NOT NULL THEN 'retired'
                 WHEN p.activated_at IS NOT NULL THEN 'active' ELSE 'draft' END)
$$;
REVOKE ALL ON FUNCTION public.tm_journey_policy_json(public.tm_journey_scoring_policies) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.tm_create_journey_scoring_policy(
  p_rules_version text, p_weights jsonb, p_split_kind_weight boolean, p_absence_as_no_data boolean,
  p_rationale text, p_clinical_status text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid := public.tm_require_platform_super_admin(); created public.tm_journey_scoring_policies;
BEGIN
  IF p_rules_version IS NULL OR p_rules_version !~ '^[a-z0-9][a-z0-9._-]{0,63}$'
     OR NOT public.tm_valid_journey_weights(p_weights)
     OR p_split_kind_weight IS NULL OR p_absence_as_no_data IS NULL
     OR p_rationale IS NULL OR char_length(btrim(p_rationale)) NOT BETWEEN 10 AND 2000
     OR p_clinical_status IS NULL OR p_clinical_status NOT IN ('provisional','clinically_reviewed') THEN
    RAISE EXCEPTION 'Invalid journey policy' USING ERRCODE='22023';
  END IF;
  IF EXISTS (SELECT 1 FROM public.tm_journey_scoring_policies p WHERE p.rules_version=p_rules_version) THEN
    RAISE EXCEPTION 'Journey policy version already exists' USING ERRCODE='23505';
  END IF;
  INSERT INTO public.tm_journey_scoring_policies(rules_version,weights,split_kind_weight,absence_as_no_data,
    rationale,clinical_status,created_by)
  VALUES (p_rules_version,p_weights,p_split_kind_weight,p_absence_as_no_data,btrim(p_rationale),p_clinical_status,actor)
  RETURNING * INTO created;
  INSERT INTO public.tm_journey_policy_audit(rules_version,action,actor_user_id,reason)
  VALUES (p_rules_version,'create',actor,btrim(p_rationale));
  RETURN public.tm_journey_policy_json(created);
END $$;

-- Ativa uma versão em rascunho e aposenta a vigente, de forma atômica.
CREATE FUNCTION public.tm_activate_journey_scoring_policy(p_rules_version text, p_reason text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid := public.tm_require_platform_super_admin(); target public.tm_journey_scoring_policies;
  previous text;
BEGIN
  IF p_reason IS NULL OR char_length(btrim(p_reason)) NOT BETWEEN 10 AND 2000 THEN
    RAISE EXCEPTION 'Reason required' USING ERRCODE='22023';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('tm_journey_scoring_policies'));
  SELECT * INTO target FROM public.tm_journey_scoring_policies p WHERE p.rules_version=p_rules_version FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Journey policy not found' USING ERRCODE='P0002'; END IF;
  IF target.activated_at IS NOT NULL THEN
    RAISE EXCEPTION 'Only draft policies can be activated' USING ERRCODE='22023';
  END IF;
  UPDATE public.tm_journey_scoring_policies p SET retired_at=now(), retired_by=actor
   WHERE p.activated_at IS NOT NULL AND p.retired_at IS NULL RETURNING p.rules_version INTO previous;
  IF previous IS NOT NULL THEN
    INSERT INTO public.tm_journey_policy_audit(rules_version,action,actor_user_id,reason)
    VALUES (previous,'retire',actor,btrim(p_reason));
  END IF;
  UPDATE public.tm_journey_scoring_policies p SET activated_at=now(), activated_by=actor
   WHERE p.rules_version=p_rules_version RETURNING * INTO target;
  INSERT INTO public.tm_journey_policy_audit(rules_version,action,actor_user_id,reason)
  VALUES (p_rules_version,'activate',actor,btrim(p_reason));
  RETURN public.tm_journey_policy_json(target);
END $$;

CREATE FUNCTION public.tm_list_journey_scoring_policies()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
  PERFORM public.tm_require_platform_super_admin();
  RETURN coalesce((SELECT jsonb_agg(public.tm_journey_policy_json(p) ORDER BY p.created_at, p.rules_version)
    FROM public.tm_journey_scoring_policies p), '[]'::jsonb);
END $$;

-- Leitura da versão vigente pelo processador de servidor (service_role, sem usuário).
CREATE FUNCTION public.tm_get_active_journey_scoring_policy()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF auth.uid() IS NOT NULL OR public.tm_request_role() IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'Service role required' USING ERRCODE='42501';
  END IF;
  RETURN (SELECT public.tm_journey_policy_json(p) FROM public.tm_journey_scoring_policies p
          WHERE p.activated_at IS NOT NULL AND p.retired_at IS NULL);
END $$;

REVOKE ALL ON FUNCTION
  public.tm_create_journey_scoring_policy(text,jsonb,boolean,boolean,text,text),
  public.tm_activate_journey_scoring_policy(text,text),
  public.tm_list_journey_scoring_policies(),
  public.tm_get_active_journey_scoring_policy()
FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION
  public.tm_create_journey_scoring_policy(text,jsonb,boolean,boolean,text,text),
  public.tm_activate_journey_scoring_policy(text,text),
  public.tm_list_journey_scoring_policies()
TO authenticated;
GRANT EXECUTE ON FUNCTION public.tm_get_active_journey_scoring_policy() TO service_role;

DO $post$
BEGIN
  IF NOT ((SELECT relrowsecurity FROM pg_class WHERE oid='public.tm_journey_scoring_policies'::regclass) AND NOT has_table_privilege('anon','public.tm_journey_scoring_policies','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.tm_journey_scoring_policies','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')) THEN RAISE EXCEPTION 'LOTE ABORTADO: RLS ou privilegios incorretos em public.tm_journey_scoring_policies'; END IF;
  IF NOT ((SELECT relrowsecurity FROM pg_class WHERE oid='public.tm_journey_policy_audit'::regclass) AND NOT has_table_privilege('anon','public.tm_journey_policy_audit','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.tm_journey_policy_audit','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')) THEN RAISE EXCEPTION 'LOTE ABORTADO: RLS ou privilegios incorretos em public.tm_journey_policy_audit'; END IF;
  IF NOT (NOT has_sequence_privilege('anon','public.tm_journey_policy_audit_id_seq','USAGE,SELECT,UPDATE') AND NOT has_sequence_privilege('authenticated','public.tm_journey_policy_audit_id_seq','USAGE,SELECT,UPDATE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: sequencia da auditoria exposta'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_create_journey_scoring_policy(text,jsonb,boolean,boolean,text,text)','EXECUTE') AND has_function_privilege('authenticated','public.tm_create_journey_scoring_policy(text,jsonb,boolean,boolean,text,text)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: EXECUTE incorreto em public.tm_create_journey_scoring_policy(text,jsonb,boolean,boolean,text,text)'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_activate_journey_scoring_policy(text,text)','EXECUTE') AND has_function_privilege('authenticated','public.tm_activate_journey_scoring_policy(text,text)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: EXECUTE incorreto em public.tm_activate_journey_scoring_policy(text,text)'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_list_journey_scoring_policies()','EXECUTE') AND has_function_privilege('authenticated','public.tm_list_journey_scoring_policies()','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: EXECUTE incorreto em public.tm_list_journey_scoring_policies()'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_valid_journey_weights(jsonb)','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_valid_journey_weights(jsonb)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: funcao privada exposta public.tm_valid_journey_weights(jsonb)'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_guard_journey_policy_change()','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_guard_journey_policy_change()','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: funcao privada exposta public.tm_guard_journey_policy_change()'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_guard_journey_policy_audit()','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_guard_journey_policy_audit()','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: funcao privada exposta public.tm_guard_journey_policy_audit()'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_require_platform_super_admin()','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_require_platform_super_admin()','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: funcao privada exposta public.tm_require_platform_super_admin()'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_get_active_journey_scoring_policy()','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_get_active_journey_scoring_policy()','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: funcao privada exposta public.tm_get_active_journey_scoring_policy()'; END IF;
  IF NOT (has_function_privilege('service_role','public.tm_get_active_journey_scoring_policy()','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: servidor sem leitura da politica'; END IF;
  IF NOT ((SELECT count(*) FROM public.tm_journey_scoring_policies)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: politica criada automaticamente'; END IF;
END
$post$;
