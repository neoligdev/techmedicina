-- LOCAL ONLY (053). Registro declarado "Realizei" / "Não realizei" na JORNADA.
-- "Não informado" é a AUSÊNCIA de evento: nunca é gravado nem tratado como descumprimento.
-- Depende de 008, 012, 027 e 029. Não aplicada no Cloud (fora da autorização de 17/12/2026).
BEGIN;
-- Linhas existentes e o RPC 012 continuam valendo como "Realizei" (default 'done').
ALTER TABLE public.tm_journey_events ADD COLUMN outcome text NOT NULL DEFAULT 'done'
 CONSTRAINT tm_journey_events_outcome_check CHECK (outcome IN ('done','not_done'));

CREATE FUNCTION public.tm_submit_journey_self_report_outcome(p_goal_id uuid,p_source_event_id uuid,p_occurred_at timestamptz,p_outcome text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE goal public.tm_journey_goals%ROWTYPE; saved public.tm_journey_events%ROWTYPE;
BEGIN
 SELECT * INTO goal FROM public.tm_journey_goals WHERE id=p_goal_id FOR SHARE;
 IF auth.uid() IS NULL OR goal.id IS NULL OR goal.patient_user_id<>auth.uid() THEN
  RAISE EXCEPTION 'Participation denied' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM public.tm_memberships m JOIN public.tm_membership_grants g ON g.membership_id=m.id
  JOIN public.tm_clinics c ON c.id=m.clinic_id JOIN public.tm_patients p ON p.id=goal.patient_id AND p.clinic_id=c.id
  JOIN public.tm_journey_preferences pref ON pref.patient_id=p.id AND pref.clinic_id=c.id
  WHERE m.user_id=auth.uid() AND m.patient_id=p.id AND m.clinic_id=c.id AND m.role='paciente' AND m.is_active
  AND c.is_active AND p.is_active AND pref.is_enabled AND pref.patient_user_id=auth.uid()
  AND g.resource='journey_events' AND g.action='create' FOR SHARE OF m,g,c,p,pref;
 IF NOT FOUND THEN RAISE EXCEPTION 'Participation denied' USING ERRCODE='42501'; END IF;
 IF goal.status<>'eligible' OR goal.kind IN ('medication','protocol') THEN
  RAISE EXCEPTION 'Goal requires a supported eligibility flow' USING ERRCODE='42501'; END IF;
 IF p_source_event_id IS NULL OR p_occurred_at IS NULL OR p_occurred_at<goal.effective_from OR p_occurred_at>now()
 OR (goal.expires_at IS NOT NULL AND p_occurred_at>=goal.expires_at)
 OR p_outcome IS NULL OR p_outcome NOT IN ('done','not_done') THEN
  RAISE EXCEPTION 'Invalid event input' USING ERRCODE='22023'; END IF;
 INSERT INTO public.tm_journey_events(clinic_id,patient_id,goal_id,source_event_id,source,actor_user_id,goal_version,policy_version_id,occurred_at,outcome)
 VALUES(goal.clinic_id,goal.patient_id,goal.id,p_source_event_id,'self_report',auth.uid(),goal.version,goal.policy_version_id,p_occurred_at,p_outcome)
 ON CONFLICT(clinic_id,patient_id,source,source_event_id) DO NOTHING RETURNING * INTO saved;
 IF saved.id IS NULL THEN
  SELECT * INTO saved FROM public.tm_journey_events WHERE clinic_id=goal.clinic_id AND patient_id=goal.patient_id AND source='self_report' AND source_event_id=p_source_event_id;
  IF saved.id IS NULL OR saved.goal_id<>goal.id OR saved.occurred_at<>p_occurred_at OR saved.outcome<>p_outcome THEN RAISE EXCEPTION 'Event key conflict' USING ERRCODE='23505'; END IF;
 END IF;
 RETURN to_jsonb(saved);
END;
$$;
REVOKE ALL ON FUNCTION public.tm_submit_journey_self_report_outcome(uuid,uuid,timestamptz,text) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.tm_submit_journey_self_report_outcome_for_clinic(
 p_clinic_id uuid,p_goal_id uuid,p_source_event_id uuid,p_occurred_at timestamptz,p_outcome text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF auth.uid() IS NULL OR p_clinic_id IS NULL THEN
  RAISE EXCEPTION 'Participation denied' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM public.tm_journey_goals
 WHERE id=p_goal_id AND clinic_id=p_clinic_id AND patient_user_id=auth.uid() FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Participation denied' USING ERRCODE='42501'; END IF;
 RETURN public.tm_submit_journey_self_report_outcome(p_goal_id,p_source_event_id,p_occurred_at,p_outcome);
END;
$$;
REVOKE ALL ON FUNCTION public.tm_submit_journey_self_report_outcome_for_clinic(uuid,uuid,uuid,timestamptz,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tm_submit_journey_self_report_outcome_for_clinic(uuid,uuid,uuid,timestamptz,text) TO authenticated;

-- Histórico e consulta exata passam a devolver o desfecho declarado (assinaturas e ACL inalteradas).
CREATE OR REPLACE FUNCTION public.tm_get_own_journey_self_reports(p_clinic_id uuid,p_before uuid DEFAULT NULL,p_limit integer DEFAULT 25)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE own_patient uuid; boundary public.tm_journey_events%ROWTYPE; item public.tm_journey_events%ROWTYPE;
 result jsonb:='[]'::jsonb; seen integer:=0; last_id uuid; next_cursor uuid;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 IF p_clinic_id IS NULL OR p_limit IS NULL OR p_limit<1 OR p_limit>100 THEN
  RAISE EXCEPTION 'Invalid history request' USING ERRCODE='22023'; END IF;
 IF (SELECT count(*) FROM public.tm_memberships WHERE clinic_id=p_clinic_id AND user_id=auth.uid() AND is_active)<>1 THEN
  RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 SELECT m.patient_id INTO own_patient FROM public.tm_memberships m
 JOIN public.tm_membership_grants g ON g.membership_id=m.id AND g.resource='journey_events' AND g.action='read'
 JOIN public.tm_clinics c ON c.id=m.clinic_id AND c.is_active
 JOIN public.tm_patients p ON p.id=m.patient_id AND p.clinic_id=m.clinic_id AND p.user_id=m.user_id AND p.is_active
 WHERE m.clinic_id=p_clinic_id AND m.user_id=auth.uid() AND m.is_active AND m.role='paciente'
 FOR SHARE OF m,g,c,p;
 IF NOT FOUND THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 IF p_before IS NOT NULL THEN
  SELECT * INTO boundary FROM public.tm_journey_events WHERE id=p_before AND clinic_id=p_clinic_id
   AND patient_id=own_patient AND actor_user_id=auth.uid() AND source='self_report';
  IF NOT FOUND THEN RAISE EXCEPTION 'Invalid history cursor' USING ERRCODE='22023'; END IF;
 END IF;
 FOR item IN SELECT * FROM public.tm_journey_events WHERE clinic_id=p_clinic_id AND patient_id=own_patient
   AND actor_user_id=auth.uid() AND source='self_report'
   AND (p_before IS NULL OR (received_at,id)<(boundary.received_at,boundary.id))
   ORDER BY received_at DESC,id DESC LIMIT p_limit+1 LOOP
  seen:=seen+1;IF seen>p_limit THEN next_cursor:=last_id;EXIT;END IF;
  result:=result||jsonb_build_array(jsonb_build_object('id',item.id,'goalId',item.goal_id,
   'sourceEventId',item.source_event_id,'occurredAt',item.occurred_at,'receivedAt',item.received_at,'outcome',item.outcome));
  last_id:=item.id;
 END LOOP;
 RETURN jsonb_build_object('clinicId',p_clinic_id,'patientId',own_patient,'events',result,'nextCursor',next_cursor);
END;
$$;

CREATE OR REPLACE FUNCTION public.tm_get_own_journey_self_report(p_clinic_id uuid,p_source_event_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE own_patient uuid; item public.tm_journey_events%ROWTYPE; result jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 IF p_clinic_id IS NULL OR p_source_event_id IS NULL THEN RAISE EXCEPTION 'Invalid lookup' USING ERRCODE='22023'; END IF;
 IF (SELECT count(*) FROM public.tm_memberships WHERE clinic_id=p_clinic_id AND user_id=auth.uid() AND is_active)<>1 THEN
  RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;
 SELECT m.patient_id INTO own_patient FROM public.tm_memberships m
 JOIN public.tm_membership_grants g ON g.membership_id=m.id AND g.resource='journey_events' AND g.action='read'
 JOIN public.tm_clinics c ON c.id=m.clinic_id AND c.is_active
 JOIN public.tm_patients p ON p.id=m.patient_id AND p.clinic_id=m.clinic_id AND p.user_id=m.user_id AND p.is_active
 WHERE m.clinic_id=p_clinic_id AND m.user_id=auth.uid() AND m.is_active AND m.role='paciente'
 FOR SHARE OF m,g,c,p;
 IF NOT FOUND THEN RAISE EXCEPTION 'Access denied' USING ERRCODE='42501'; END IF;

 SELECT * INTO item FROM public.tm_journey_events WHERE clinic_id=p_clinic_id AND patient_id=own_patient
 AND actor_user_id=auth.uid() AND source='self_report' AND source_event_id=p_source_event_id;
 IF FOUND THEN result:=jsonb_build_object('id',item.id,'goalId',item.goal_id,'sourceEventId',item.source_event_id,'occurredAt',item.occurred_at,'receivedAt',item.received_at,'outcome',item.outcome); END IF;
 RETURN jsonb_build_object('clinicId',p_clinic_id,'patientId',own_patient,'event',result);
END;
$$;
COMMIT;
