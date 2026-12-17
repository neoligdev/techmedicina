-- LOTE B — gerado por scripts/build-cloud-batches.mjs; não editar à mão.
-- Executar como UMA única requisição (transação implícita): qualquer erro desfaz todo o lote.
-- 045_own_hydration_preferences.sql sha256 48e9722d191423e48105a6a7788536b8d431cf7ebf2a38731cf352a528a40fe4
-- 051_hydration_goal_cap.sql sha256 74d078344e660247ebbf5f17c32b6bfeafa6b9819141114cabfc656deb75cf0d
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';
DO $pre$
BEGIN
  IF NOT (to_regclass('public.tm_hydration_preferences') IS NULL AND to_regclass('public.tm_hydration_preference_receipts') IS NULL) THEN RAISE EXCEPTION 'LOTE ABORTADO: tabelas de preferencias ja existem'; END IF;
  IF NOT (to_regprocedure('public.tm_get_own_hydration_preferences(uuid,uuid)') IS NULL AND to_regprocedure('public.tm_save_own_hydration_preferences(uuid,jsonb)') IS NULL AND to_regprocedure('public.tm_enforce_hydration_goal_cap()') IS NULL) THEN RAISE EXCEPTION 'LOTE ABORTADO: funcoes do lote B ja existem'; END IF;
  IF NOT (to_regprocedure('public.tm_require_own_hydration_patient(uuid,text)') IS NOT NULL OR EXISTS (SELECT 1 FROM pg_proc WHERE proname='tm_require_own_hydration_patient' AND pronamespace='public'::regnamespace)) THEN RAISE EXCEPTION 'LOTE ABORTADO: dependencia 041 ausente'; END IF;
  IF NOT ((SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname='tm_membership_grants_resource_check' AND conrelid='public.tm_membership_grants'::regclass) LIKE '%hydration_records%') THEN RAISE EXCEPTION 'LOTE ABORTADO: permissao de hidratacao ausente'; END IF;
END
$pre$;
-- ===== 045_own_hydration_preferences.sql
-- LOCAL proposal 045. Patient preferences only; does not send reminders or prescribe a goal.
CREATE TABLE public.tm_hydration_preferences(
 clinic_id uuid NOT NULL,patient_id uuid NOT NULL,patient_user_id uuid NOT NULL,
 revision integer NOT NULL CHECK(revision>0),settings jsonb NOT NULL,
 PRIMARY KEY(clinic_id,patient_id),
 FOREIGN KEY(patient_id,clinic_id,patient_user_id) REFERENCES public.tm_patients(id,clinic_id,user_id)
);
CREATE TABLE public.tm_hydration_preference_receipts(
 clinic_id uuid NOT NULL,patient_id uuid NOT NULL,source_request_id uuid NOT NULL,
 command jsonb NOT NULL,snapshot jsonb NOT NULL,
 PRIMARY KEY(clinic_id,patient_id,source_request_id),
 FOREIGN KEY(clinic_id,patient_id) REFERENCES public.tm_hydration_preferences(clinic_id,patient_id)
);
ALTER TABLE public.tm_hydration_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tm_hydration_preference_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tm_hydration_preferences,public.tm_hydration_preference_receipts FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.tm_get_own_hydration_preferences(p_clinic_id uuid,p_source_request_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE own_patient uuid; current_value jsonb; receipt_value jsonb;
BEGIN
 own_patient:=public.tm_require_own_hydration_patient(p_clinic_id,'read');
 SELECT jsonb_build_object('clinicId',p.clinic_id,'patientId',p.patient_id,'revision',p.revision,'settings',p.settings),
 CASE WHEN r.source_request_id IS NULL THEN NULL ELSE jsonb_build_object('command',r.command,'snapshot',r.snapshot) END
 INTO current_value,receipt_value FROM public.tm_hydration_preferences p LEFT JOIN public.tm_hydration_preference_receipts r
 ON r.clinic_id=p.clinic_id AND r.patient_id=p.patient_id AND r.source_request_id=p_source_request_id
 WHERE p.clinic_id=p_clinic_id AND p.patient_id=own_patient AND p.patient_user_id=auth.uid();
 RETURN jsonb_build_object('clinicId',p_clinic_id,'patientId',own_patient,'preferences',current_value,'receipt',receipt_value);
END; $$;
CREATE FUNCTION public.tm_save_own_hydration_preferences(p_clinic_id uuid,p_command jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE own_patient uuid; request_id uuid; expected integer; doc jsonb; current_item public.tm_hydration_preferences%ROWTYPE;
 accepted public.tm_hydration_preference_receipts%ROWTYPE; current_value jsonb; original jsonb;
BEGIN
 IF p_command IS NULL OR jsonb_typeof(p_command)<>'object' OR NOT(p_command ?& ARRAY['sourceRequestId','expectedRevision','settings']) OR (p_command-ARRAY['sourceRequestId','expectedRevision','settings'])<>'{}'::jsonb
 THEN RAISE EXCEPTION 'Invalid command' USING ERRCODE='22023'; END IF;
 IF jsonb_typeof(p_command->'sourceRequestId')<>'string' OR jsonb_typeof(p_command->'expectedRevision')<>'number' OR (p_command->>'expectedRevision')!~'^[0-9]+$' OR (p_command->>'expectedRevision')::numeric>2147483646 THEN RAISE EXCEPTION 'Invalid revision' USING ERRCODE='22023'; END IF;
 request_id:=(p_command->>'sourceRequestId')::uuid;expected:=(p_command->>'expectedRevision')::integer;doc:=p_command->'settings';
 IF jsonb_typeof(doc)<>'object' OR NOT(doc ?& ARRAY['dailyGoalMl','timeZone','remindersEnabled','reminderTimes']) OR (doc-ARRAY['dailyGoalMl','timeZone','remindersEnabled','reminderTimes'])<>'{}'::jsonb THEN RAISE EXCEPTION 'Invalid settings' USING ERRCODE='22023'; END IF;
 IF jsonb_typeof(doc->'dailyGoalMl')<>'null' AND (jsonb_typeof(doc->'dailyGoalMl')<>'number' OR (doc->>'dailyGoalMl')!~'^[1-9][0-9]*$' OR (doc->>'dailyGoalMl')::numeric>9007199254740991) THEN RAISE EXCEPTION 'Invalid goal' USING ERRCODE='22023'; END IF;
 IF jsonb_typeof(doc->'timeZone')<>'string' OR doc->>'timeZone' NOT IN ('America/Bahia','America/Sao_Paulo','UTC') OR jsonb_typeof(doc->'remindersEnabled')<>'boolean' OR jsonb_typeof(doc->'reminderTimes')<>'array' THEN RAISE EXCEPTION 'Invalid reminders' USING ERRCODE='22023'; END IF;
 IF jsonb_array_length(doc->'reminderTimes')>24 OR ((doc->>'remindersEnabled')::boolean AND jsonb_array_length(doc->'reminderTimes')=0) THEN RAISE EXCEPTION 'Invalid schedule' USING ERRCODE='22023'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(doc->'reminderTimes') t WHERE jsonb_typeof(t)<>'string' OR (t#>>'{}')!~'^([01][0-9]|2[0-3]):[0-5][0-9]$') OR (SELECT count(*)<>count(DISTINCT t) FROM jsonb_array_elements(doc->'reminderTimes') t) THEN RAISE EXCEPTION 'Invalid time' USING ERRCODE='22023'; END IF;
 own_patient:=public.tm_require_own_hydration_patient(p_clinic_id,'write');
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('hydration_preferences:'||p_clinic_id::text||':'||own_patient::text,0));
 SELECT * INTO current_item FROM public.tm_hydration_preferences WHERE clinic_id=p_clinic_id AND patient_id=own_patient FOR UPDATE;
 SELECT * INTO accepted FROM public.tm_hydration_preference_receipts WHERE clinic_id=p_clinic_id AND patient_id=own_patient AND source_request_id=request_id;
 IF FOUND THEN
  IF accepted.command<>p_command THEN RAISE EXCEPTION 'Request conflict' USING ERRCODE='40001'; END IF;
 ELSE
  IF coalesce(current_item.revision,0)<>expected THEN RAISE EXCEPTION 'Revision conflict' USING ERRCODE='40001'; END IF;
  INSERT INTO public.tm_hydration_preferences(clinic_id,patient_id,patient_user_id,revision,settings) VALUES(p_clinic_id,own_patient,auth.uid(),expected+1,doc)
  ON CONFLICT(clinic_id,patient_id) DO UPDATE SET revision=excluded.revision,settings=excluded.settings RETURNING * INTO current_item;
  original:=jsonb_build_object('clinicId',p_clinic_id,'patientId',own_patient,'revision',current_item.revision,'settings',current_item.settings);
  INSERT INTO public.tm_hydration_preference_receipts VALUES(p_clinic_id,own_patient,request_id,p_command,original);
 END IF;
 RETURN public.tm_get_own_hydration_preferences(p_clinic_id,request_id);
END; $$;
REVOKE ALL ON FUNCTION public.tm_get_own_hydration_preferences(uuid,uuid),public.tm_save_own_hydration_preferences(uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tm_get_own_hydration_preferences(uuid,uuid),public.tm_save_own_hydration_preferences(uuid,jsonb) TO authenticated;

-- ===== 051_hydration_goal_cap.sql
-- 051: teto técnico provisório de 5.000 mL para a META diária de hidratação (diretriz do proprietário, 16/12/2026).
-- Não é recomendação médica: a meta continua individual e informada pelo paciente/equipe.
-- Escopo: somente a meta. Registros de consumo (tm_hydration_records) não são truncados nem limitados aqui.
-- Exceções autorizadas por profissional ainda não existem: dependem de regra clínica aprovada (pendente).
-- Histórico preservado: a 045 não é editada; linhas e recibos já gravados não são alterados.
-- A trava vale para novas gravações (INSERT ou UPDATE que defina meta acima do teto).
CREATE FUNCTION public.tm_enforce_hydration_goal_cap()
RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  IF jsonb_typeof(NEW.settings->'dailyGoalMl')='number'
     AND (NEW.settings->>'dailyGoalMl')::numeric>5000 THEN
    RAISE EXCEPTION 'Invalid goal' USING ERRCODE='22023';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.tm_enforce_hydration_goal_cap() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER tm_hydration_goal_cap
BEFORE INSERT OR UPDATE OF settings ON public.tm_hydration_preferences
FOR EACH ROW EXECUTE FUNCTION public.tm_enforce_hydration_goal_cap();

DO $post$
BEGIN
  IF NOT ((SELECT relrowsecurity FROM pg_class WHERE oid='public.tm_hydration_preferences'::regclass) AND NOT has_table_privilege('anon','public.tm_hydration_preferences','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.tm_hydration_preferences','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')) THEN RAISE EXCEPTION 'LOTE ABORTADO: RLS ou privilegios incorretos em public.tm_hydration_preferences'; END IF;
  IF NOT ((SELECT relrowsecurity FROM pg_class WHERE oid='public.tm_hydration_preference_receipts'::regclass) AND NOT has_table_privilege('anon','public.tm_hydration_preference_receipts','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.tm_hydration_preference_receipts','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')) THEN RAISE EXCEPTION 'LOTE ABORTADO: RLS ou privilegios incorretos em public.tm_hydration_preference_receipts'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_get_own_hydration_preferences(uuid,uuid)','EXECUTE') AND NOT has_function_privilege('anon','public.tm_save_own_hydration_preferences(uuid,jsonb)','EXECUTE') AND has_function_privilege('authenticated','public.tm_get_own_hydration_preferences(uuid,uuid)','EXECUTE') AND has_function_privilege('authenticated','public.tm_save_own_hydration_preferences(uuid,jsonb)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: EXECUTE das preferencias incorreto'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_enforce_hydration_goal_cap()','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_enforce_hydration_goal_cap()','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: gatilho do teto exposto'; END IF;
  IF NOT (EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.tm_hydration_preferences'::regclass AND tgname='tm_hydration_goal_cap')) THEN RAISE EXCEPTION 'LOTE ABORTADO: gatilho do teto ausente'; END IF;
  IF NOT ((SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname='tm_membership_grants_resource_check' AND conrelid='public.tm_membership_grants'::regclass) LIKE '%hydration_records%') THEN RAISE EXCEPTION 'LOTE ABORTADO: permissao de hidratacao removida'; END IF;
END
$post$;
