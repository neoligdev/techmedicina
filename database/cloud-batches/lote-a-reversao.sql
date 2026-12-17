-- REVERSÃO DO LOTE A — só funciona enquanto as tabelas novas estiverem vazias.
SET LOCAL lock_timeout = '5s';
DO $pre$
BEGIN
  IF NOT (to_regclass('public.tm_journey_scoring_policies') IS NULL) THEN RAISE EXCEPTION 'LOTE ABORTADO: reverter o lote C antes'; END IF;
  IF NOT ((SELECT count(*) FROM public.tm_patient_shield_states)=0 AND (SELECT count(*) FROM public.tm_shield_history_events)=0 AND (SELECT count(*) FROM public.tm_shield_transition_audit)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: ha escudos gravados; reversao exigiria perda de historico'; END IF;
END
$pre$;

DROP FUNCTION public.tm_save_patient_shield_transition(uuid,uuid,text,text,boolean,numeric,integer,integer,integer,date,text,text,text,jsonb);
DROP FUNCTION public.tm_get_patient_shield_overview(uuid,uuid);
DROP TABLE public.tm_shield_transition_audit;
DROP TABLE public.tm_shield_history_events;
DROP TABLE public.tm_patient_shield_states;
DROP FUNCTION public.tm_prevent_shield_history_mutation();
DROP FUNCTION public.tm_request_role();
DROP FUNCTION public.tm_shield_rank(text);
-- Definição anterior idêntica à 008 (md5 d8d4afa33861ec0798df2a26c7bd3415 conferido no Cloud em 17/12/2026).
CREATE OR REPLACE FUNCTION public.tm_can_read_journey_patient(p_clinic_id uuid,p_patient_id uuid,p_resource text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT p_resource IN ('journey_goals','journey_events') AND EXISTS (
 SELECT 1 FROM public.tm_memberships m JOIN public.tm_membership_grants g ON g.membership_id=m.id
 JOIN public.tm_clinics c ON c.id=m.clinic_id JOIN public.tm_patients p ON p.id=p_patient_id AND p.clinic_id=c.id
 WHERE m.user_id=auth.uid() AND m.clinic_id=p_clinic_id AND m.is_active AND c.is_active AND p.is_active
 AND g.resource=p_resource AND g.action='read'
 AND ((m.role='paciente' AND m.patient_id=p.id) OR (m.role='medico' AND m.medical_identity_verified)))
$$;
DO $post$
BEGIN
  IF NOT (md5(pg_get_functiondef('public.tm_can_read_journey_patient(uuid,uuid,text)'::regprocedure))='d8d4afa33861ec0798df2a26c7bd3415') THEN RAISE EXCEPTION 'LOTE ABORTADO: restauracao de tm_can_read_journey_patient divergente'; END IF;
  IF NOT ((SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname='tm_membership_grants_resource_check' AND conrelid='public.tm_membership_grants'::regclass) LIKE '%hydration_records%') THEN RAISE EXCEPTION 'LOTE ABORTADO: permissao de hidratacao ausente'; END IF;
END
$post$;
