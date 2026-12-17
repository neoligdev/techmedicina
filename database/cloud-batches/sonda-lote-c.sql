-- SONDA PÓS-LOTE C — dados sintéticos; termina com erro proposital e nada é gravado.
DO $probe$
DECLARE
  op uuid := gen_random_uuid(); ca uuid := gen_random_uuid(); cb uuid := gen_random_uuid();
  pa uuid := gen_random_uuid(); ua uuid := gen_random_uuid(); ma uuid := gen_random_uuid();
  pb uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); mb uuid := gen_random_uuid();
  r jsonb; n integer; ok text[] := '{}'; fail text[] := '{}';
BEGIN
  INSERT INTO public.tm_platform_operators(user_id,role,is_active) VALUES (op,'super_admin',true);
  PERFORM set_config('request.jwt.claim.sub', op::text, true);
  INSERT INTO public.tm_clinics(id,name,is_active) VALUES (ca,'Sonda Clinica A',true),(cb,'Sonda Clinica B',true);
  INSERT INTO public.tm_patients(id,clinic_id,user_id,is_active) VALUES (pa,ca,ua,true),(pb,cb,ub,true);
  INSERT INTO public.tm_memberships(id,clinic_id,user_id,role,patient_id,is_active)
    VALUES (ma,ca,ua,'paciente',pa,true),(mb,cb,ub,'paciente',pb,true);
  INSERT INTO public.tm_membership_grants(membership_id,resource,action)
    SELECT m, 'hydration_records', a FROM unnest(ARRAY[ma,mb]) m, unnest(ARRAY['read','create','write']) a;
  -- Paciente A (authenticated)
  PERFORM set_config('request.jwt.claim.sub', ua::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('role','authenticated','sub',ua)::text, true);
  PERFORM set_config('role', 'authenticated', true);
  r := public.tm_mutate_own_hydration_record(ca, jsonb_build_object('kind','create','recordId',gen_random_uuid(),
    'sourceRequestId',gen_random_uuid(),'expectedRevision',0,'document',jsonb_build_object('volumeMl',6000,'occurredAt','2026-12-16T12:00:00Z')));
  IF (r->'record'->>'volumeMl')::int = 6000 THEN ok := array_append(ok, 'hidratacao_registro_sem_truncar'); ELSE fail := array_append(fail, 'hidratacao_registro'); END IF;
  r := public.tm_list_own_hydration_records(ca, '2026-12-01T00:00:00Z', '2026-12-31T00:00:00Z');
  IF jsonb_array_length(r->'records') = 1 THEN ok := array_append(ok, 'hidratacao_lista'); ELSE fail := array_append(fail, 'hidratacao_lista'); END IF;
  BEGIN
    PERFORM public.tm_list_own_hydration_records(cb, '2026-12-01T00:00:00Z', '2026-12-31T00:00:00Z');
    fail := array_append(fail, 'hidratacao_outra_clinica_permitida');
  EXCEPTION WHEN OTHERS THEN ok := array_append(ok, 'hidratacao_outra_clinica_negada'); END;
  BEGIN
    PERFORM public.tm_save_patient_shield_transition(ca,pa,'ritmo','ritmo',true,40,40,3,0,current_date,'initial','Sonda','jornada-v1.0',NULL);
    fail := array_append(fail, 'escudo_gravado_por_paciente');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'escudo_paciente_negado'); END;
  BEGIN
    INSERT INTO public.tm_patient_shield_states(clinic_id,patient_id,patient_user_id,active_shield,highest_shield_earned,recent_action,reason)
      VALUES (ca,pa,ua,'plenitude','plenitude','initial','forjado');
    fail := array_append(fail, 'escudo_insert_direto');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'escudo_insert_direto_negado'); END;
  -- Servidor (service_role, sem usuário)
  PERFORM set_config('role', 'service_role', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  BEGIN
    PERFORM public.tm_save_patient_shield_transition(cb,pb,'origem','origem',true,NULL,NULL,0,0,current_date,'initial','Sonda','jornada-v1.0',NULL);
    fail := array_append(fail, 'origem_sem_avaliacao');
  EXCEPTION WHEN invalid_parameter_value THEN ok := array_append(ok, 'origem_sem_avaliacao_negada'); END;
  r := public.tm_save_patient_shield_transition(ca,pa,'ritmo','ritmo',true,40,40,3,0,current_date,'initial','Sonda','jornada-v1.0',
    jsonb_build_object('id',gen_random_uuid(),'idempotencyKey','sonda-1','action','initial','shield','ritmo','highestShieldEarned','ritmo','evaluatedDate',current_date));
  IF r->'state'->>'active_shield' = 'ritmo' AND r->'state'->>'rules_version' = 'jornada-v1.0' THEN ok := array_append(ok, 'escudo_servidor_gravado'); ELSE fail := array_append(fail, 'escudo_servidor'); END IF;
  SELECT count(*) INTO n FROM public.tm_shield_transition_audit WHERE clinic_id = ca;
  IF n = 1 THEN ok := array_append(ok, 'auditoria_transicao'); ELSE fail := array_append(fail, 'auditoria_transicao'); END IF;
  BEGIN
    PERFORM public.tm_save_patient_shield_transition(ca,pb,'ritmo','ritmo',true,40,40,3,0,current_date,'initial','Sonda','jornada-v1.0',NULL);
    fail := array_append(fail, 'escudo_paciente_de_outra_clinica');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'escudo_paciente_de_outra_clinica_negado'); END;
  -- Leitura: paciente B não vê o paciente A; paciente A sem grant de escudos também não.
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config('request.jwt.claim.sub', ub::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('role','authenticated','sub',ub)::text, true);
  SELECT count(*) INTO n FROM public.tm_patient_shield_states;
  IF n = 0 THEN ok := array_append(ok, 'rls_escudos_isolado'); ELSE fail := array_append(fail, 'rls_escudos_vazou'); END IF;
  BEGIN
    PERFORM public.tm_get_patient_shield_overview(ca,pa);
    fail := array_append(fail, 'overview_outra_clinica');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'overview_outra_clinica_negado'); END;
  -- Anônimo
  PERFORM set_config('role', 'anon', true);
  BEGIN
    SELECT count(*) INTO n FROM public.tm_patient_shield_states;
    fail := array_append(fail, 'anon_le_escudos');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'anon_negado'); END;
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config('request.jwt.claim.sub', ua::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('role','authenticated','sub',ua)::text, true);
  r := public.tm_save_own_hydration_preferences(ca, jsonb_build_object('sourceRequestId',gen_random_uuid(),'expectedRevision',0,
    'settings',jsonb_build_object('dailyGoalMl',5000,'timeZone','UTC','remindersEnabled',false,'reminderTimes','[]'::jsonb)));
  IF (r->'preferences'->'settings'->>'dailyGoalMl')::int = 5000 THEN ok := array_append(ok, 'meta_5000_aceita'); ELSE fail := array_append(fail, 'meta_5000'); END IF;
  BEGIN
    PERFORM public.tm_save_own_hydration_preferences(ca, jsonb_build_object('sourceRequestId',gen_random_uuid(),'expectedRevision',1,
      'settings',jsonb_build_object('dailyGoalMl',5001,'timeZone','UTC','remindersEnabled',false,'reminderTimes','[]'::jsonb)));
    fail := array_append(fail, 'meta_acima_do_teto');
  EXCEPTION WHEN invalid_parameter_value THEN ok := array_append(ok, 'meta_acima_do_teto_negada'); END;
  PERFORM set_config('request.jwt.claim.sub', ub::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('role','authenticated','sub',ub)::text, true);
  r := public.tm_get_own_hydration_preferences(cb);
  IF r->'preferences' = 'null'::jsonb THEN ok := array_append(ok, 'preferencias_isoladas'); ELSE fail := array_append(fail, 'preferencias_vazaram'); END IF;
  BEGIN
    PERFORM public.tm_get_own_hydration_preferences(ca);
    fail := array_append(fail, 'preferencias_outra_clinica');
  EXCEPTION WHEN OTHERS THEN ok := array_append(ok, 'preferencias_outra_clinica_negada'); END;
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config('request.jwt.claim.sub', ua::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('role','authenticated','sub',ua)::text, true);
  BEGIN
    PERFORM public.tm_list_journey_scoring_policies();
    fail := array_append(fail, 'politica_lida_por_paciente');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'politica_paciente_negado'); END;
  PERFORM set_config('request.jwt.claim.sub', op::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('role','authenticated','sub',op)::text, true);
  r := public.tm_create_journey_scoring_policy('sonda-v0', '{"sleep":20,"activity":20,"nutrition":20,"medication":15,"hydration":10,"emotion":10,"check_in":2.5,"protocol":2.5}'::jsonb,
    true, true, 'Sonda de homologacao desfeita', 'provisional');
  IF r->>'state' = 'draft' THEN ok := array_append(ok, 'politica_rascunho_super_adm'); ELSE fail := array_append(fail, 'politica_criacao'); END IF;
  PERFORM set_config('role', 'service_role', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  IF public.tm_get_active_journey_scoring_policy() IS NULL THEN ok := array_append(ok, 'nenhuma_politica_ativa'); ELSE fail := array_append(fail, 'politica_ativa_inesperada'); END IF;
  PERFORM set_config('role', 'authenticated', true);
  RAISE EXCEPTION 'PROBE_RESULT fail=% ok=%', fail, ok;
END
$probe$;
