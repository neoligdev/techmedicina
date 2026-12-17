-- LOTE A — gerado por scripts/build-cloud-batches.mjs; não editar à mão.
-- Executar como UMA única requisição (transação implícita): qualquer erro desfaz todo o lote.
-- 014_journey_shields.sql sha256 11df4f6b95cac05d3ab2eede2d361f4a314ea1b499fe1b7b7360f9144a91454c
-- 050_shield_transition_hardening.sql sha256 984641b80cb3d798dfd276839e3430ff0500cba926a9d8117ef075d1af428373
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';
DO $pre$
BEGIN
  IF NOT (to_regclass('public.tm_patient_shield_states') IS NULL) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_patient_shield_states ja existe'; END IF;
  IF NOT (to_regclass('public.tm_shield_history_events') IS NULL) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_shield_history_events ja existe'; END IF;
  IF NOT (to_regclass('public.tm_shield_transition_audit') IS NULL) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_shield_transition_audit ja existe'; END IF;
  IF NOT (to_regprocedure('public.tm_shield_rank(text)') IS NULL AND to_regprocedure('public.tm_request_role()') IS NULL) THEN RAISE EXCEPTION 'LOTE ABORTADO: funcoes do lote A ja existem'; END IF;
  IF NOT (to_regprocedure('public.tm_save_patient_shield_transition(uuid,uuid,text,text,boolean,numeric,integer,integer,integer,date,text,text,jsonb)') IS NULL AND to_regprocedure('public.tm_save_patient_shield_transition(uuid,uuid,text,text,boolean,numeric,integer,integer,integer,date,text,text,text,jsonb)') IS NULL AND to_regprocedure('public.tm_get_patient_shield_overview(uuid,uuid)') IS NULL) THEN RAISE EXCEPTION 'LOTE ABORTADO: RPCs de escudos ja existem'; END IF;
  IF NOT (md5(pg_get_functiondef('public.tm_can_read_journey_patient(uuid,uuid,text)'::regprocedure))='d8d4afa33861ec0798df2a26c7bd3415') THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_can_read_journey_patient diverge do estado auditado'; END IF;
  IF NOT ((SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname='tm_membership_grants_resource_check' AND conrelid='public.tm_membership_grants'::regclass) LIKE '%hydration_records%' AND (SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname='tm_membership_grants_resource_check' AND conrelid='public.tm_membership_grants'::regclass) LIKE '%journey_shields%') THEN RAISE EXCEPTION 'LOTE ABORTADO: restricao de recursos diverge do estado auditado'; END IF;
  IF NOT (to_regclass('public.tm_journey_goals') IS NOT NULL AND to_regclass('public.tm_hydration_records') IS NOT NULL) THEN RAISE EXCEPTION 'LOTE ABORTADO: dependencias 008/041 ausentes'; END IF;
  IF NOT (NOT EXISTS (SELECT 1 FROM public.tm_membership_grants WHERE resource='hydration_records')) THEN RAISE EXCEPTION 'LOTE ABORTADO: existem grants hydration_records; aplicar 014+050 exige outra estrategia'; END IF;
END
$pre$;
-- ===== 014_journey_shields.sql
-- VJE-5 LOCAL ONLY: Shield state persistence, immutable historical ledger and deterministic idempotent transitions.

-- 1. Ampliar a constraint de recursos para incluir 'journey_shields'
ALTER TABLE public.tm_membership_grants DROP CONSTRAINT tm_membership_grants_resource_check;
ALTER TABLE public.tm_membership_grants ADD CONSTRAINT tm_membership_grants_resource_check
  CHECK (resource IN ('cadastro_clinica','prontuario','paciente','agenda','faturamento','journey_goals','journey_events','journey_shields'));

-- 2. Função de ranking determinístico para comparação de níveis de Escudos
CREATE OR REPLACE FUNCTION public.tm_shield_rank(s text)
RETURNS integer LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT CASE s
    WHEN 'origem' THEN 1
    WHEN 'ritmo' THEN 2
    WHEN 'avanco' THEN 3
    WHEN 'equilibrio' THEN 4
    WHEN 'plenitude' THEN 5
    ELSE 0
  END;
$$;

-- 3. Tabela de estado atual do Escudo do paciente (1 registro por paciente por clínica)
CREATE TABLE public.tm_patient_shield_states (
  clinic_id uuid NOT NULL,
  patient_id uuid NOT NULL,
  patient_user_id uuid NOT NULL,
  active_shield text NOT NULL CHECK (active_shield IN ('origem','ritmo','avanco','equilibrio','plenitude')),
  highest_shield_earned text NOT NULL CHECK (highest_shield_earned IN ('origem','ritmo','avanco','equilibrio','plenitude')),
  is_provisional boolean NOT NULL DEFAULT true,
  score_average numeric(5,2) CHECK (score_average BETWEEN 0 AND 100),
  score_average_rounded integer CHECK (score_average_rounded BETWEEN 0 AND 100),
  evaluable_days_count integer NOT NULL DEFAULT 0 CHECK (evaluable_days_count >= 0 AND evaluable_days_count <= 7),
  consecutive_low_days integer NOT NULL DEFAULT 0 CHECK (consecutive_low_days >= 0),
  last_evaluated_date date,
  evaluated_at timestamptz NOT NULL DEFAULT now(),
  rules_version text NOT NULL DEFAULT 'v0.11.3',
  recent_action text NOT NULL CHECK (recent_action IN ('initial','promotion','maintenance','regression','reacquisition')),
  reason text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (clinic_id, patient_id),
  FOREIGN KEY (patient_id, clinic_id, patient_user_id) REFERENCES public.tm_patients(id, clinic_id, user_id)
);

-- 4. Tabela de histórico permanente e imutável de conquistas, promoções e regressões
CREATE TABLE public.tm_shield_history_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  patient_id uuid NOT NULL,
  patient_user_id uuid NOT NULL,
  idempotency_key text NOT NULL,
  action text NOT NULL CHECK (action IN ('initial','promotion','maintenance','regression','reacquisition')),
  shield text NOT NULL CHECK (shield IN ('origem','ritmo','avanco','equilibrio','plenitude')),
  previous_shield text CHECK (previous_shield IS NULL OR previous_shield IN ('origem','ritmo','avanco','equilibrio','plenitude')),
  highest_shield_earned text NOT NULL CHECK (highest_shield_earned IN ('origem','ritmo','avanco','equilibrio','plenitude')),
  evaluated_date date NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  score_average numeric(5,2) CHECK (score_average BETWEEN 0 AND 100),
  evaluable_days_count integer NOT NULL CHECK (evaluable_days_count >= 0 AND evaluable_days_count <= 7),
  consecutive_low_days integer NOT NULL DEFAULT 0,
  vitality_snapshot text DEFAULT NULL,
  rules_version text NOT NULL DEFAULT 'v0.11.3',
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (clinic_id, patient_id, idempotency_key),
  FOREIGN KEY (patient_id, clinic_id, patient_user_id) REFERENCES public.tm_patients(id, clinic_id, user_id)
);

-- Trigger de imutabilidade estrita do ledger histórico
CREATE OR REPLACE FUNCTION public.tm_prevent_shield_history_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Historical shield events are strictly immutable' USING ERRCODE='42501';
END;
$$;

DROP TRIGGER IF EXISTS tm_shield_history_immutable_trg ON public.tm_shield_history_events;
CREATE TRIGGER tm_shield_history_immutable_trg
  BEFORE UPDATE OR DELETE ON public.tm_shield_history_events
  FOR EACH ROW EXECUTE FUNCTION public.tm_prevent_shield_history_mutation();

-- 5. Ativação de Row Level Security (RLS)
ALTER TABLE public.tm_patient_shield_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tm_shield_history_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.tm_patient_shield_states, public.tm_shield_history_events FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.tm_patient_shield_states, public.tm_shield_history_events TO authenticated;

-- 6. Atualizar função de permissão de leitura para contemplar journey_shields
CREATE OR REPLACE FUNCTION public.tm_can_read_journey_patient(p_clinic_id uuid, p_patient_id uuid, p_resource text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT p_resource IN ('journey_goals','journey_events','journey_shields') AND (
    EXISTS (
      SELECT 1 FROM public.tm_memberships m
      JOIN public.tm_membership_grants g ON g.membership_id=m.id
      JOIN public.tm_clinics c ON c.id=m.clinic_id
      JOIN public.tm_patients p ON p.id=p_patient_id AND p.clinic_id=c.id
      WHERE m.user_id=auth.uid() AND m.clinic_id=p_clinic_id AND m.is_active AND c.is_active AND p.is_active
      AND g.resource=p_resource AND g.action='read'
      AND ((m.role='paciente' AND m.patient_id=p.id) OR (m.role='medico' AND m.medical_identity_verified))
    )
  );
$$;

REVOKE ALL ON FUNCTION public.tm_can_read_journey_patient(uuid,uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tm_can_read_journey_patient(uuid,uuid,text) TO authenticated;

-- Políticas de RLS para leitura
CREATE POLICY tm_patient_shield_state_read ON public.tm_patient_shield_states FOR SELECT TO authenticated
  USING (public.tm_can_read_journey_patient(clinic_id, patient_id, 'journey_shields'));

CREATE POLICY tm_shield_history_event_read ON public.tm_shield_history_events FOR SELECT TO authenticated
  USING (public.tm_can_read_journey_patient(clinic_id, patient_id, 'journey_shields'));

-- 7. RPC Segura de Transição e Gravação Atômica (SECURITY DEFINER)
-- Bloqueia categoricamente tentativas de clientes comuns forjarem escudos ou pontuações
CREATE OR REPLACE FUNCTION public.tm_save_patient_shield_transition(
  p_clinic_id uuid,
  p_patient_id uuid,
  p_active_shield text,
  p_highest_shield text,
  p_is_provisional boolean,
  p_score_average numeric,
  p_score_average_rounded integer,
  p_evaluable_days_count integer,
  p_consecutive_low_days integer,
  p_target_date date,
  p_recent_action text,
  p_reason text,
  p_history_event jsonb DEFAULT NULL
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  v_patient_user uuid;
  saved_state public.tm_patient_shield_states%ROWTYPE;
  saved_event public.tm_shield_history_events%ROWTYPE;
  event_id uuid;
  event_idempotency_key text;
  v_is_authorized boolean := false;
BEGIN
  -- 1. Bloqueio transacional determinístico por clínica e paciente para eliminar qualquer corrida concorrente
  -- Protege mesmo a primeira criação antes que a linha exista fisicamente na tabela
  PERFORM pg_advisory_xact_lock(hashtext('shield_state:' || p_clinic_id::text || ':' || p_patient_id::text));

  -- 2. Validação estrita de autorização de escrita para escudos
  -- Clientes comuns (role = 'paciente') NUNCA podem chamar esta função diretamente ou gravar cálculos manuais
  IF auth.uid() IS NOT NULL THEN
    -- Cargo global não concede acesso clínico. Exige vínculo médico específico.
    PERFORM 1 FROM public.tm_memberships m
      JOIN public.tm_membership_grants g ON g.membership_id=m.id
      WHERE m.user_id=auth.uid() AND m.clinic_id=p_clinic_id AND m.is_active
      AND m.role='medico' AND m.medical_identity_verified
      AND g.resource='journey_shields' AND g.action IN ('create','write','manage')
      FOR SHARE OF m,g;
    IF FOUND THEN
      v_is_authorized := true;
    END IF;
  ELSIF current_setting('request.jwt.claim.role', true) = 'service_role' THEN
    v_is_authorized := true;
  END IF;

  IF NOT v_is_authorized THEN
    RAISE EXCEPTION 'Shield transition write denied: patients and unauthorized roles cannot mutate shield calculations or history directly' USING ERRCODE='42501';
  END IF;

  -- 3. Validação de integridade da clínica e do paciente
  SELECT p.user_id INTO v_patient_user FROM public.tm_patients p
    JOIN public.tm_clinics c ON c.id=p.clinic_id
    WHERE p.id=p_patient_id AND p.clinic_id=p_clinic_id AND p.is_active AND c.is_active FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Shield transition denied: patient not found in clinic' USING ERRCODE='42501';
  END IF;

  -- 4. Upsert do estado consolidado com garantia de não-regressão do maior escudo histórico
  INSERT INTO public.tm_patient_shield_states(
    clinic_id, patient_id, patient_user_id, active_shield, highest_shield_earned,
    is_provisional, score_average, score_average_rounded, evaluable_days_count,
    consecutive_low_days, last_evaluated_date, evaluated_at, rules_version,
    recent_action, reason, updated_at
  )
  VALUES (
    p_clinic_id, p_patient_id, v_patient_user, p_active_shield, p_highest_shield,
    p_is_provisional, p_score_average, p_score_average_rounded, p_evaluable_days_count,
    p_consecutive_low_days, p_target_date, now(), 'v0.11.3',
    p_recent_action, p_reason, now()
  )
  ON CONFLICT (clinic_id, patient_id) DO UPDATE SET
    active_shield = EXCLUDED.active_shield,
    highest_shield_earned = CASE
      WHEN public.tm_shield_rank(EXCLUDED.highest_shield_earned) > public.tm_shield_rank(public.tm_patient_shield_states.highest_shield_earned)
      THEN EXCLUDED.highest_shield_earned
      ELSE public.tm_patient_shield_states.highest_shield_earned
    END,
    is_provisional = EXCLUDED.is_provisional,
    score_average = EXCLUDED.score_average,
    score_average_rounded = EXCLUDED.score_average_rounded,
    evaluable_days_count = EXCLUDED.evaluable_days_count,
    consecutive_low_days = EXCLUDED.consecutive_low_days,
    last_evaluated_date = EXCLUDED.last_evaluated_date,
    evaluated_at = now(),
    recent_action = EXCLUDED.recent_action,
    reason = EXCLUDED.reason,
    updated_at = now()
  RETURNING * INTO saved_state;

  -- 5. Inserção idempotente do evento histórico no ledger imutável se fornecido
  IF p_history_event IS NOT NULL AND (p_history_event->>'idempotencyKey') IS NOT NULL THEN
    event_idempotency_key := p_history_event->>'idempotencyKey';
    event_id := (p_history_event->>'id')::uuid;

    INSERT INTO public.tm_shield_history_events(
      id, clinic_id, patient_id, patient_user_id, idempotency_key, action, shield,
      previous_shield, highest_shield_earned, evaluated_date, occurred_at,
      score_average, evaluable_days_count, consecutive_low_days, vitality_snapshot,
      rules_version, reason
    )
    VALUES (
      event_id, p_clinic_id, p_patient_id, v_patient_user, event_idempotency_key,
      p_history_event->>'action', p_history_event->>'shield',
      NULLIF(p_history_event->>'previousShield', ''),
      p_history_event->>'highestShieldEarned',
      (p_history_event->>'evaluatedDate')::date,
      now(),
      (p_history_event->>'scoreAverage')::numeric,
      (p_history_event->>'evaluableDaysCount')::integer,
      COALESCE((p_history_event->>'consecutiveLowDays')::integer, 0),
      NULL, 'v0.11.3', p_history_event->>'reason'
    )
    ON CONFLICT (clinic_id, patient_id, idempotency_key) DO NOTHING
    RETURNING * INTO saved_event;

    -- Se já existia pela chave de idempotência, recupera para retorno consistente
    IF saved_event.id IS NULL THEN
      SELECT * INTO saved_event FROM public.tm_shield_history_events
        WHERE clinic_id=p_clinic_id AND patient_id=p_patient_id AND idempotency_key=event_idempotency_key;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'state', to_jsonb(saved_state),
    'event', CASE WHEN saved_event.id IS NOT NULL THEN to_jsonb(saved_event) ELSE NULL END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.tm_save_patient_shield_transition(uuid,uuid,text,text,boolean,numeric,integer,integer,integer,date,text,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tm_save_patient_shield_transition(uuid,uuid,text,text,boolean,numeric,integer,integer,integer,date,text,text,jsonb) TO authenticated;

-- 8. RPC Segura de Leitura Consolidada para o PWA (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.tm_get_patient_shield_overview(p_clinic_id uuid, p_patient_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE
  v_state jsonb;
  v_history jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Access denied' USING ERRCODE='42501';
  END IF;

  IF NOT public.tm_can_read_journey_patient(p_clinic_id, p_patient_id, 'journey_shields') THEN
    RAISE EXCEPTION 'Access denied' USING ERRCODE='42501';
  END IF;

  SELECT to_jsonb(s) INTO v_state FROM public.tm_patient_shield_states s
    WHERE s.clinic_id=p_clinic_id AND s.patient_id=p_patient_id;

  SELECT jsonb_agg(to_jsonb(h) ORDER BY h.occurred_at DESC) INTO v_history
    FROM public.tm_shield_history_events h
    WHERE h.clinic_id=p_clinic_id AND h.patient_id=p_patient_id;

  RETURN jsonb_build_object(
    'state', v_state,
    'history', COALESCE(v_history, '[]'::jsonb)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.tm_get_patient_shield_overview(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tm_get_patient_shield_overview(uuid,uuid) TO authenticated;


-- ===== 050_shield_transition_hardening.sql
-- LOCAL PROPOSAL 050 (Claude Code, 16/12/2026). Requires 014 in the same transaction or immediately before it.
-- Fixes found in the 16/12/2026 audit:
--  1. 014 rewrites tm_membership_grants_resource_check without 'hydration_records' (041, already in Cloud).
--  2. 014 recognised the service account only through the legacy GUC request.jwt.claim.role.
--  3. 014 let verified doctors persist caller-chosen scores/shields; only the server engine may write.
-- No grants, accounts, data or remote changes are created by this file.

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


DO $post$
BEGIN
  IF NOT ((SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname='tm_membership_grants_resource_check' AND conrelid='public.tm_membership_grants'::regclass) LIKE '%hydration_records%' AND (SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname='tm_membership_grants_resource_check' AND conrelid='public.tm_membership_grants'::regclass) LIKE '%journey_shields%' AND (SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname='tm_membership_grants_resource_check' AND conrelid='public.tm_membership_grants'::regclass) LIKE '%journey_goals%') THEN RAISE EXCEPTION 'LOTE ABORTADO: restricao de recursos incompleta'; END IF;
  IF NOT (to_regprocedure('public.tm_save_patient_shield_transition(uuid,uuid,text,text,boolean,numeric,integer,integer,integer,date,text,text,jsonb)') IS NULL AND to_regprocedure('public.tm_save_patient_shield_transition(uuid,uuid,text,text,boolean,numeric,integer,integer,integer,date,text,text,text,jsonb)') IS NOT NULL) THEN RAISE EXCEPTION 'LOTE ABORTADO: assinatura da RPC de escudos incorreta'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_save_patient_shield_transition(uuid,uuid,text,text,boolean,numeric,integer,integer,integer,date,text,text,text,jsonb)','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_save_patient_shield_transition(uuid,uuid,text,text,boolean,numeric,integer,integer,integer,date,text,text,text,jsonb)','EXECUTE') AND has_function_privilege('service_role','public.tm_save_patient_shield_transition(uuid,uuid,text,text,boolean,numeric,integer,integer,integer,date,text,text,text,jsonb)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: EXECUTE da gravacao de escudos incorreto'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_get_patient_shield_overview(uuid,uuid)','EXECUTE') AND has_function_privilege('authenticated','public.tm_get_patient_shield_overview(uuid,uuid)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: EXECUTE da leitura de escudos incorreto'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_can_read_journey_patient(uuid,uuid,text)','EXECUTE') AND has_function_privilege('authenticated','public.tm_can_read_journey_patient(uuid,uuid,text)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: EXECUTE de tm_can_read_journey_patient incorreto'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_shield_rank(text)','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_shield_rank(text)','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_shield_rank exposta'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_request_role()','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_request_role()','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_request_role exposta'; END IF;
  IF NOT (NOT has_function_privilege('anon','public.tm_prevent_shield_history_mutation()','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_prevent_shield_history_mutation()','EXECUTE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: gatilho de historico exposto'; END IF;
  IF NOT ((SELECT relrowsecurity FROM pg_class WHERE oid='public.tm_patient_shield_states'::regclass) AND NOT has_table_privilege('anon','public.tm_patient_shield_states','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.tm_patient_shield_states','INSERT,UPDATE,DELETE,TRUNCATE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: RLS ou privilegios incorretos em public.tm_patient_shield_states'; END IF;
  IF NOT ((SELECT relrowsecurity FROM pg_class WHERE oid='public.tm_shield_history_events'::regclass) AND NOT has_table_privilege('anon','public.tm_shield_history_events','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.tm_shield_history_events','INSERT,UPDATE,DELETE,TRUNCATE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: RLS ou privilegios incorretos em public.tm_shield_history_events'; END IF;
  IF NOT ((SELECT relrowsecurity FROM pg_class WHERE oid='public.tm_shield_transition_audit'::regclass) AND NOT has_table_privilege('anon','public.tm_shield_transition_audit','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.tm_shield_transition_audit','INSERT,UPDATE,DELETE,TRUNCATE')) THEN RAISE EXCEPTION 'LOTE ABORTADO: RLS ou privilegios incorretos em public.tm_shield_transition_audit'; END IF;
  IF NOT (has_table_privilege('authenticated','public.tm_patient_shield_states','SELECT') AND has_table_privilege('authenticated','public.tm_shield_history_events','SELECT') AND NOT has_table_privilege('authenticated','public.tm_shield_transition_audit','SELECT')) THEN RAISE EXCEPTION 'LOTE ABORTADO: leitura autenticada incorreta'; END IF;
  IF NOT (EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.tm_shield_history_events'::regclass AND tgname='tm_shield_history_immutable_trg') AND EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.tm_shield_history_events'::regclass AND tgname='tm_shield_history_no_truncate')) THEN RAISE EXCEPTION 'LOTE ABORTADO: gatilhos do historico ausentes'; END IF;
  IF NOT (EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.tm_shield_transition_audit'::regclass AND tgname='tm_shield_audit_immutable') AND EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.tm_shield_transition_audit'::regclass AND tgname='tm_shield_audit_no_truncate')) THEN RAISE EXCEPTION 'LOTE ABORTADO: gatilhos da auditoria ausentes'; END IF;
  IF NOT ((SELECT count(*) FROM public.tm_patient_shield_states)=0 AND (SELECT count(*) FROM public.tm_shield_history_events)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: dados inesperados'; END IF;
END
$post$;
