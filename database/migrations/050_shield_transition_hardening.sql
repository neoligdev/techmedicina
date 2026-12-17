-- LOCAL PROPOSAL 050 (Claude Code, 16/12/2026). Requires 014 in the same transaction or immediately before it.
-- Fixes found in the 16/12/2026 audit:
--  1. 014 rewrites tm_membership_grants_resource_check without 'hydration_records' (041, already in Cloud).
--  2. 014 recognised the service account only through the legacy GUC request.jwt.claim.role.
--  3. 014 let verified doctors persist caller-chosen scores/shields; only the server engine may write.
-- No grants, accounts, data or remote changes are created by this file.
BEGIN;

-- 1. Full resource list (union of 008, 014 and 041).
ALTER TABLE public.tm_membership_grants DROP CONSTRAINT tm_membership_grants_resource_check;
ALTER TABLE public.tm_membership_grants ADD CONSTRAINT tm_membership_grants_resource_check
  CHECK (resource IN ('cadastro_clinica','prontuario','paciente','agenda','faturamento','journey_goals','journey_events','journey_shields','hydration_records'));

-- 2. Role of the current request, current and legacy PostgREST settings.
CREATE FUNCTION public.tm_request_role() RETURNS text LANGUAGE sql STABLE SET search_path='' AS $$
  SELECT coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role'
  );
$$;
REVOKE ALL ON FUNCTION public.tm_request_role() FROM PUBLIC,anon,authenticated;
-- No Cloud os privilégios padrão do schema public concedem EXECUTE a anon/authenticated em toda função nova;
-- tm_shield_rank (criada pela 014) só é usada dentro de funções SECURITY DEFINER.
REVOKE ALL ON FUNCTION public.tm_shield_rank(text) FROM PUBLIC,anon,authenticated;

-- 3. Append-only audit of every accepted transition (no clinical content).
CREATE TABLE public.tm_shield_transition_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  patient_id uuid NOT NULL,
  target_date date NOT NULL,
  recent_action text NOT NULL,
  active_shield text NOT NULL,
  rules_version text NOT NULL,
  history_idempotency_key text,
  request_role text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.tm_shield_transition_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tm_shield_transition_audit FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.tm_prevent_shield_history_mutation()
RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  RAISE EXCEPTION 'Historical shield events are strictly immutable' USING ERRCODE='42501';
END;
$$;
REVOKE ALL ON FUNCTION public.tm_prevent_shield_history_mutation() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER tm_shield_history_no_truncate BEFORE TRUNCATE ON public.tm_shield_history_events
  FOR EACH STATEMENT EXECUTE FUNCTION public.tm_prevent_shield_history_mutation();
CREATE TRIGGER tm_shield_audit_immutable BEFORE UPDATE OR DELETE ON public.tm_shield_transition_audit
  FOR EACH ROW EXECUTE FUNCTION public.tm_prevent_shield_history_mutation();
CREATE TRIGGER tm_shield_audit_no_truncate BEFORE TRUNCATE ON public.tm_shield_transition_audit
  FOR EACH STATEMENT EXECUTE FUNCTION public.tm_prevent_shield_history_mutation();

-- 4. Replace the 014 writer: service account only, validated and versioned.
DROP FUNCTION public.tm_save_patient_shield_transition(uuid,uuid,text,text,boolean,numeric,integer,integer,integer,date,text,text,jsonb);
CREATE FUNCTION public.tm_save_patient_shield_transition(
  p_clinic_id uuid, p_patient_id uuid, p_active_shield text, p_highest_shield text,
  p_is_provisional boolean, p_score_average numeric, p_score_average_rounded integer,
  p_evaluable_days_count integer, p_consecutive_low_days integer, p_target_date date,
  p_recent_action text, p_reason text, p_rules_version text, p_history_event jsonb DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  v_role text := public.tm_request_role();
  v_patient_user uuid;
  current_item public.tm_patient_shield_states%ROWTYPE;
  saved_state public.tm_patient_shield_states%ROWTYPE;
  saved_event public.tm_shield_history_events%ROWTYPE;
  v_key text;
BEGIN
  -- Only the trusted server identity running the official engine may write.
  IF v_role IS DISTINCT FROM 'service_role' OR auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION 'Shield transition write denied' USING ERRCODE='42501';
  END IF;
  IF p_clinic_id IS NULL OR p_patient_id IS NULL OR p_target_date IS NULL OR p_reason IS NULL
     OR p_is_provisional IS NULL OR p_evaluable_days_count IS NULL OR p_consecutive_low_days IS NULL
     OR p_rules_version IS NULL OR length(p_rules_version) NOT BETWEEN 1 AND 64
     OR length(p_reason) NOT BETWEEN 1 AND 1000
     OR p_recent_action IS NULL OR p_recent_action NOT IN ('initial','promotion','maintenance','regression','reacquisition')
     OR public.tm_shield_rank(p_active_shield)=0 OR public.tm_shield_rank(p_highest_shield)=0
     OR public.tm_shield_rank(p_highest_shield) < public.tm_shield_rank(p_active_shield)
     OR p_evaluable_days_count NOT BETWEEN 0 AND 7 OR p_consecutive_low_days NOT BETWEEN 0 AND 7
     OR (p_evaluable_days_count=0) <> (p_score_average IS NULL)
     OR (p_score_average IS NULL) <> (p_score_average_rounded IS NULL)
     OR (p_score_average IS NOT NULL AND p_score_average_rounded <> round(p_score_average))
     OR (p_evaluable_days_count < 7) <> p_is_provisional
     OR p_target_date > current_date + 1 THEN
    RAISE EXCEPTION 'Invalid shield transition' USING ERRCODE='22023';
  END IF;

  SELECT p.user_id INTO v_patient_user FROM public.tm_patients p
    JOIN public.tm_clinics c ON c.id=p.clinic_id AND c.is_active
    WHERE p.id=p_patient_id AND p.clinic_id=p_clinic_id AND p.is_active FOR SHARE OF p, c;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Shield transition denied: patient not found in clinic' USING ERRCODE='42501';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('shield_state:'||p_clinic_id::text||':'||p_patient_id::text,0));
  SELECT * INTO current_item FROM public.tm_patient_shield_states WHERE clinic_id=p_clinic_id AND patient_id=p_patient_id FOR UPDATE;
  IF NOT FOUND THEN
    -- Never assign a first shield (e.g. Origem) without at least one valid evaluation.
    IF p_evaluable_days_count=0 THEN
      RAISE EXCEPTION 'Initial shield requires a valid evaluation' USING ERRCODE='22023';
    END IF;
  ELSE
    IF p_target_date < current_item.last_evaluated_date THEN
      RAISE EXCEPTION 'Stale shield evaluation' USING ERRCODE='40001';
    END IF;
    -- The historical maximum never decreases.
    IF public.tm_shield_rank(p_highest_shield) < public.tm_shield_rank(current_item.highest_shield_earned) THEN
      RAISE EXCEPTION 'Highest shield cannot decrease' USING ERRCODE='22023';
    END IF;
  END IF;

  IF p_history_event IS NOT NULL THEN
    v_key := p_history_event->>'idempotencyKey';
    IF jsonb_typeof(p_history_event)<>'object' OR v_key IS NULL OR length(v_key) NOT BETWEEN 1 AND 200
       OR (p_history_event->>'id') IS NULL
       OR p_recent_action='maintenance'
       OR p_history_event->>'action' IS DISTINCT FROM p_recent_action
       OR p_history_event->>'shield' IS DISTINCT FROM p_active_shield
       OR p_history_event->>'highestShieldEarned' IS DISTINCT FROM p_highest_shield
       OR (p_history_event->>'evaluatedDate')::date IS DISTINCT FROM p_target_date
       OR p_evaluable_days_count=0 THEN
      RAISE EXCEPTION 'History event does not match transition' USING ERRCODE='22023';
    END IF;
  END IF;

  INSERT INTO public.tm_patient_shield_states(
    clinic_id, patient_id, patient_user_id, active_shield, highest_shield_earned, is_provisional,
    score_average, score_average_rounded, evaluable_days_count, consecutive_low_days,
    last_evaluated_date, evaluated_at, rules_version, recent_action, reason, updated_at)
  VALUES (p_clinic_id, p_patient_id, v_patient_user, p_active_shield, p_highest_shield, p_is_provisional,
    p_score_average, p_score_average_rounded, p_evaluable_days_count, p_consecutive_low_days,
    p_target_date, clock_timestamp(), p_rules_version, p_recent_action, p_reason, clock_timestamp())
  ON CONFLICT (clinic_id, patient_id) DO UPDATE SET
    active_shield=EXCLUDED.active_shield, highest_shield_earned=EXCLUDED.highest_shield_earned,
    is_provisional=EXCLUDED.is_provisional, score_average=EXCLUDED.score_average,
    score_average_rounded=EXCLUDED.score_average_rounded, evaluable_days_count=EXCLUDED.evaluable_days_count,
    consecutive_low_days=EXCLUDED.consecutive_low_days, last_evaluated_date=EXCLUDED.last_evaluated_date,
    evaluated_at=EXCLUDED.evaluated_at, rules_version=EXCLUDED.rules_version,
    recent_action=EXCLUDED.recent_action, reason=EXCLUDED.reason, updated_at=EXCLUDED.updated_at
  RETURNING * INTO saved_state;

  IF p_history_event IS NOT NULL THEN
    INSERT INTO public.tm_shield_history_events(
      id, clinic_id, patient_id, patient_user_id, idempotency_key, action, shield, previous_shield,
      highest_shield_earned, evaluated_date, occurred_at, score_average, evaluable_days_count,
      consecutive_low_days, vitality_snapshot, rules_version, reason)
    VALUES ((p_history_event->>'id')::uuid, p_clinic_id, p_patient_id, v_patient_user, v_key,
      p_recent_action, p_active_shield, nullif(p_history_event->>'previousShield',''), p_highest_shield,
      p_target_date, clock_timestamp(), p_score_average, p_evaluable_days_count, p_consecutive_low_days,
      NULL, p_rules_version, p_reason)
    ON CONFLICT (clinic_id, patient_id, idempotency_key) DO NOTHING
    RETURNING * INTO saved_event;
    IF saved_event.id IS NULL THEN
      SELECT * INTO saved_event FROM public.tm_shield_history_events
        WHERE clinic_id=p_clinic_id AND patient_id=p_patient_id AND idempotency_key=v_key;
      -- Same key must describe the same achievement; never overwrite or reinterpret it.
      IF saved_event.action IS DISTINCT FROM p_recent_action OR saved_event.shield IS DISTINCT FROM p_active_shield
         OR saved_event.evaluated_date IS DISTINCT FROM p_target_date THEN
        RAISE EXCEPTION 'History idempotency conflict' USING ERRCODE='40001';
      END IF;
    END IF;
  END IF;

  INSERT INTO public.tm_shield_transition_audit(clinic_id, patient_id, target_date, recent_action, active_shield, rules_version, history_idempotency_key, request_role)
  VALUES (p_clinic_id, p_patient_id, p_target_date, p_recent_action, p_active_shield, p_rules_version, v_key, v_role);

  RETURN jsonb_build_object('state', to_jsonb(saved_state),
    'event', CASE WHEN saved_event.id IS NOT NULL THEN to_jsonb(saved_event) ELSE NULL END);
END;
$$;
REVOKE ALL ON FUNCTION public.tm_save_patient_shield_transition(uuid,uuid,text,text,boolean,numeric,integer,integer,integer,date,text,text,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tm_save_patient_shield_transition(uuid,uuid,text,text,boolean,numeric,integer,integer,integer,date,text,text,text,jsonb) TO service_role;

COMMIT;
