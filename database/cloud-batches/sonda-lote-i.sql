-- SONDA PÓS-LOTE I — dados sintéticos; termina com erro proposital e nada é gravado.
DO $probe$
DECLARE
  op uuid := gen_random_uuid(); ca uuid := gen_random_uuid(); cb uuid := gen_random_uuid();
  pa uuid := gen_random_uuid(); ua uuid := gen_random_uuid(); ma uuid := gen_random_uuid();
  pb uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); mb uuid := gen_random_uuid();
  goal uuid := gen_random_uuid(); sid uuid := gen_random_uuid();
  host text := 'sonda-' || substr(md5(random()::text),1,10) || '.homologacao-plugpix.com.br';
  dom jsonb; r jsonb; n integer; ok text[] := '{}'; fail text[] := '{}';
BEGIN
  INSERT INTO public.tm_platform_operators(user_id,role,is_active) VALUES (op,'super_admin',true);
  PERFORM set_config('request.jwt.claim.sub', op::text, true);
  INSERT INTO public.tm_clinics(id,name,is_active) VALUES (ca,'Sonda Clinica A',true),(cb,'Sonda Clinica B',true);
  INSERT INTO public.tm_patients(id,clinic_id,user_id,is_active) VALUES (pa,ca,ua,true),(pb,cb,ub,true);
  INSERT INTO public.tm_memberships(id,clinic_id,user_id,role,patient_id,is_active)
    VALUES (ma,ca,ua,'paciente',pa,true),(mb,cb,ub,'paciente',pb,true);
  INSERT INTO public.tm_membership_grants(membership_id,resource,action)
    SELECT m, x.resource, x.action FROM unnest(ARRAY[ma,mb]) m,
      (VALUES ('journey_events','create'),('journey_events','read'),('journey_goals','read')) x(resource,action);
  PERFORM set_config('role','authenticated',true); PERFORM set_config('request.jwt.claim.sub',op::text,true);
  PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',op)::text,true);
  dom := public.tm_reserve_domain(ca, host, 'patient_pwa');
  IF dom->>'status' = 'pending_verification' THEN ok := array_append(ok, 'dominio_reservado_pendente'); ELSE fail := array_append(fail, 'dominio_reservado_pendente'); END IF;
  r := public.tm_issue_domain_challenge((dom->>'id')::uuid, (dom->>'revision')::int, repeat('a',64), now() + interval '1 hour');
  IF r->>'token' = repeat('a',64) AND (r->>'revision')::int = (dom->>'revision')::int + 1 THEN ok := array_append(ok, 'desafio_dns_emitido'); ELSE fail := array_append(fail, 'desafio_dns_emitido'); END IF;
  r := public.tm_read_domain_challenge((dom->>'id')::uuid);
  IF r->'challenge'->>'token' = repeat('a',64) THEN ok := array_append(ok, 'desafio_lido_super_adm'); ELSE fail := array_append(fail, 'desafio_lido_super_adm'); END IF;
  BEGIN
    PERFORM public.tm_record_domain_dns_proof(op,(dom->>'id')::uuid,gen_random_uuid(),2,now(),repeat('b',64));
    fail := array_append(fail, 'prova_dns_por_navegador_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'prova_dns_por_navegador_negado'); END;
  BEGIN
    SELECT count(*) INTO n FROM public.tm_domain_challenges;
    fail := array_append(fail, 'tabela_desafios_direta_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'tabela_desafios_direta_negado'); END;
  PERFORM set_config('role','authenticated',true); PERFORM set_config('request.jwt.claim.sub',ua::text,true);
  PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',ua)::text,true);
  BEGIN
    PERFORM public.tm_read_domain_challenge((dom->>'id')::uuid);
    fail := array_append(fail, 'desafio_por_paciente_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'desafio_por_paciente_negado'); END;
  BEGIN
    PERFORM public.tm_issue_domain_challenge((dom->>'id')::uuid, 2, repeat('c',64), now() + interval '1 hour');
    fail := array_append(fail, 'emissao_por_paciente_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'emissao_por_paciente_negado'); END;
  PERFORM set_config('role','anon',true); PERFORM set_config('request.jwt.claim.sub','',true);
  PERFORM set_config('request.jwt.claims','{"role":"anon"}',true);
  BEGIN
    PERFORM public.tm_read_domain_challenge((dom->>'id')::uuid);
    fail := array_append(fail, 'desafio_anon_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'desafio_anon_negado'); END;
  BEGIN
    SELECT count(*) INTO n FROM public.tm_domain_dns_proofs;
    fail := array_append(fail, 'prova_dns_anon_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'prova_dns_anon_negado'); END;
  PERFORM set_config('role','service_role',true); PERFORM set_config('request.jwt.claim.sub','',true);
  PERFORM set_config('request.jwt.claims','{"role":"service_role"}',true);
  IF has_function_privilege('service_role','public.tm_record_domain_dns_proof(uuid,uuid,uuid,integer,timestamptz,text)','EXECUTE') THEN ok := array_append(ok, 'servidor_grava_prova_dns'); ELSE fail := array_append(fail, 'servidor_grava_prova_dns'); END IF;
  PERFORM set_config('role','authenticated',true); PERFORM set_config('request.jwt.claim.sub',op::text,true);
  PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',op)::text,true);
  BEGIN
    PERFORM public.tm_issue_routing_challenge(op,'{}'::jsonb);
    fail := array_append(fail, 'emissao_roteamento_navegador_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'emissao_roteamento_navegador_negado'); END;
  BEGIN
    PERFORM public.tm_list_routing_keys(op,gen_random_uuid(),NULL,10);
    fail := array_append(fail, 'inventario_chaves_navegador_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'inventario_chaves_navegador_negado'); END;
  BEGIN
    SELECT count(*) INTO n FROM public.tm_domain_routing_keys;
    fail := array_append(fail, 'tabela_chaves_direta_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'tabela_chaves_direta_negado'); END;
  PERFORM set_config('role','anon',true); PERFORM set_config('request.jwt.claim.sub','',true);
  PERFORM set_config('request.jwt.claims','{"role":"anon"}',true);
  BEGIN
    SELECT count(*) INTO n FROM public.tm_domain_routing_receipts;
    fail := array_append(fail, 'recibos_anon_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'recibos_anon_negado'); END;
  PERFORM set_config('role','service_role',true); PERFORM set_config('request.jwt.claim.sub','',true);
  PERFORM set_config('request.jwt.claims','{"role":"service_role"}',true);
  IF has_function_privilege('service_role','public.tm_lock_routing_scope(uuid,uuid,integer,uuid,text,uuid,text,text)','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_lock_routing_scope(uuid,uuid,integer,uuid,text,uuid,text,text)','EXECUTE') AND NOT has_function_privilege('anon','public.tm_lock_routing_scope(uuid,uuid,integer,uuid,text,uuid,text,text)','EXECUTE')
    AND has_function_privilege('service_role','public.tm_issue_routing_challenge(uuid,jsonb)','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_issue_routing_challenge(uuid,jsonb)','EXECUTE') AND NOT has_function_privilege('anon','public.tm_issue_routing_challenge(uuid,jsonb)','EXECUTE')
    AND has_function_privilege('service_role','public.tm_record_routing_receipt(uuid,jsonb)','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_record_routing_receipt(uuid,jsonb)','EXECUTE') AND NOT has_function_privilege('anon','public.tm_record_routing_receipt(uuid,jsonb)','EXECUTE')
    AND has_function_privilege('service_role','public.tm_read_routing_challenge(uuid,uuid)','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_read_routing_challenge(uuid,uuid)','EXECUTE') AND NOT has_function_privilege('anon','public.tm_read_routing_challenge(uuid,uuid)','EXECUTE')
    AND has_function_privilege('service_role','public.tm_read_routing_receipt(uuid,uuid,uuid)','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_read_routing_receipt(uuid,uuid,uuid)','EXECUTE') AND NOT has_function_privilege('anon','public.tm_read_routing_receipt(uuid,uuid,uuid)','EXECUTE')
    AND has_function_privilege('service_role','public.tm_revoke_routing_key(uuid,uuid,text,integer)','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_revoke_routing_key(uuid,uuid,text,integer)','EXECUTE') AND NOT has_function_privilege('anon','public.tm_revoke_routing_key(uuid,uuid,text,integer)','EXECUTE')
    AND has_function_privilege('service_role','public.tm_read_routing_key_audit(uuid,uuid,text,uuid,integer)','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_read_routing_key_audit(uuid,uuid,text,uuid,integer)','EXECUTE') AND NOT has_function_privilege('anon','public.tm_read_routing_key_audit(uuid,uuid,text,uuid,integer)','EXECUTE')
    AND has_function_privilege('service_role','public.tm_list_routing_keys(uuid,uuid,text,integer)','EXECUTE') AND NOT has_function_privilege('authenticated','public.tm_list_routing_keys(uuid,uuid,text,integer)','EXECUTE') AND NOT has_function_privilege('anon','public.tm_list_routing_keys(uuid,uuid,text,integer)','EXECUTE') THEN ok := array_append(ok, 'funcoes_privadas_so_servidor'); ELSE fail := array_append(fail, 'funcoes_privadas_so_servidor'); END IF;
  r := public.tm_list_routing_keys(op, gen_random_uuid(), NULL, 10);
  IF r IS NOT NULL THEN ok := array_append(ok, 'inventario_vazio_pelo_servidor'); ELSE fail := array_append(fail, 'inventario_vazio_pelo_servidor'); END IF;
  BEGIN
    PERFORM public.tm_list_routing_keys(gen_random_uuid(), gen_random_uuid(), NULL, 10);
    fail := array_append(fail, 'inventario_ator_desconhecido_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'inventario_ator_desconhecido_negado'); END;
  PERFORM set_config('role','authenticated',true); PERFORM set_config('request.jwt.claim.sub',op::text,true);
  PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',op)::text,true);
  BEGIN
    PERFORM public.tm_activate_domain(op,(dom->>'id')::uuid,2,gen_random_uuid(),gen_random_uuid());
    fail := array_append(fail, 'ativacao_navegador_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'ativacao_navegador_negado'); END;
  PERFORM set_config('role','service_role',true); PERFORM set_config('request.jwt.claim.sub','',true);
  PERFORM set_config('request.jwt.claims','{"role":"service_role"}',true);
  BEGIN
    PERFORM public.tm_activate_domain(op,(dom->>'id')::uuid,(dom->>'revision')::int,gen_random_uuid(),gen_random_uuid());
    fail := array_append(fail, 'ativacao_sem_prova_permitido');
  EXCEPTION WHEN OTHERS THEN ok := array_append(ok, 'ativacao_sem_prova_negado'); END;
  PERFORM set_config('role','authenticated',true); PERFORM set_config('request.jwt.claim.sub',ua::text,true);
  PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',ua)::text,true);
  r := public.tm_resolve_patient_journey_host(host);
  IF r IS NULL THEN ok := array_append(ok, 'dominio_nao_ativo_nao_resolve_jornada'); ELSE fail := array_append(fail, 'dominio_nao_ativo_nao_resolve_jornada'); END IF;
  r := public.tm_resolve_patient_hydration_host(host);
  IF r IS NULL THEN ok := array_append(ok, 'dominio_nao_ativo_nao_resolve_hidratacao'); ELSE fail := array_append(fail, 'dominio_nao_ativo_nao_resolve_hidratacao'); END IF;
  BEGIN
    PERFORM public.tm_resolve_patient_journey_host('Invalido..com');
    fail := array_append(fail, 'hostname_invalido_permitido');
  EXCEPTION WHEN invalid_parameter_value THEN ok := array_append(ok, 'hostname_invalido_negado'); END;
  PERFORM set_config('role','anon',true); PERFORM set_config('request.jwt.claim.sub','',true);
  PERFORM set_config('request.jwt.claims','{"role":"anon"}',true);
  BEGIN
    PERFORM public.tm_resolve_patient_journey_host(host);
    fail := array_append(fail, 'resolucao_anon_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'resolucao_anon_negado'); END;
  PERFORM set_config('role','none',true);
  IF (SELECT status FROM public.tm_clinic_domains WHERE id=(dom->>'id')::uuid) = 'pending_verification' THEN ok := array_append(ok, 'dominio_continua_pendente'); ELSE fail := array_append(fail, 'dominio_continua_pendente'); END IF;
  PERFORM set_config('role','none',true);
  INSERT INTO public.tm_journey_preferences(clinic_id,patient_id,patient_user_id,is_enabled) VALUES (ca,pa,ua,true);
  INSERT INTO public.tm_journey_goals(id,clinic_id,patient_id,patient_user_id,version,policy_version_id,kind,cadence,status,effective_from)
    VALUES (goal,ca,pa,ua,1,goal,'sleep','daily','eligible',now() - interval '1 day');
  PERFORM set_config('role','authenticated',true); PERFORM set_config('request.jwt.claim.sub',ua::text,true);
  PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',ua)::text,true);
  r := public.tm_submit_journey_self_report_for_clinic(ca, goal, sid, now() - interval '1 minute');
  r := public.tm_get_own_journey_self_report(ca, sid);
  IF r->'event'->>'sourceEventId' = sid::text THEN ok := array_append(ok, 'status_exato_do_registro'); ELSE fail := array_append(fail, 'status_exato_do_registro'); END IF;
  r := public.tm_get_own_journey_self_reports(ca, NULL, 25);
  IF jsonb_array_length(r->'events') = 1 THEN ok := array_append(ok, 'historico_proprio'); ELSE fail := array_append(fail, 'historico_proprio'); END IF;
  r := public.tm_get_own_journey_goals(ca, NULL, 25);
  IF jsonb_array_length(r->'goals') = 1 THEN ok := array_append(ok, 'metas_proprias'); ELSE fail := array_append(fail, 'metas_proprias'); END IF;
  PERFORM set_config('role','authenticated',true); PERFORM set_config('request.jwt.claim.sub',ub::text,true);
  PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',ub)::text,true);
  BEGIN
    PERFORM public.tm_get_own_journey_self_reports(ca, NULL, 25);
    fail := array_append(fail, 'historico_de_outra_clinica_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'historico_de_outra_clinica_negado'); END;
  BEGIN
    PERFORM public.tm_get_own_journey_goals(ca, NULL, 25);
    fail := array_append(fail, 'metas_de_outra_clinica_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'metas_de_outra_clinica_negado'); END;
  PERFORM set_config('role','anon',true); PERFORM set_config('request.jwt.claim.sub','',true);
  PERFORM set_config('request.jwt.claims','{"role":"anon"}',true);
  BEGIN
    PERFORM public.tm_get_own_journey_self_reports(ca, NULL, 25);
    fail := array_append(fail, 'historico_anon_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'historico_anon_negado'); END;
  PERFORM set_config('role','authenticated',true); PERFORM set_config('request.jwt.claim.sub',op::text,true);
  PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',op)::text,true);
  r := public.tm_create_journey_scoring_policy('sonda-h', '{"sleep":20,"activity":20,"nutrition":20,"medication":15,"hydration":10,"emotion":10,"check_in":2.5,"protocol":2.5}'::jsonb,
    true, true, 'Sonda de homologacao desfeita', 'provisional');
  r := public.tm_list_journey_policy_audit(50);
  IF r->0->>'action' = 'create' AND r->0->>'rulesVersion' = 'sonda-h' THEN ok := array_append(ok, 'auditoria_lida_super_adm'); ELSE fail := array_append(fail, 'auditoria_lida_super_adm'); END IF;
  BEGIN
    PERFORM public.tm_list_journey_policy_audit(0);
    fail := array_append(fail, 'limite_invalido_permitido');
  EXCEPTION WHEN invalid_parameter_value THEN ok := array_append(ok, 'limite_invalido_negado'); END;
  PERFORM set_config('role','authenticated',true); PERFORM set_config('request.jwt.claim.sub',ua::text,true);
  PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',ua)::text,true);
  BEGIN
    PERFORM public.tm_list_journey_policy_audit(10);
    fail := array_append(fail, 'auditoria_paciente_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'auditoria_paciente_negado'); END;
  PERFORM set_config('role','service_role',true); PERFORM set_config('request.jwt.claim.sub','',true);
  PERFORM set_config('request.jwt.claims','{"role":"service_role"}',true);
  BEGIN
    PERFORM public.tm_list_journey_policy_audit(10);
    fail := array_append(fail, 'auditoria_servidor_sem_usuario_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'auditoria_servidor_sem_usuario_negado'); END;
  PERFORM set_config('role','anon',true); PERFORM set_config('request.jwt.claim.sub','',true);
  PERFORM set_config('request.jwt.claims','{"role":"anon"}',true);
  BEGIN
    PERFORM public.tm_list_journey_policy_audit(10);
    fail := array_append(fail, 'auditoria_anon_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'auditoria_anon_negado'); END;
  PERFORM set_config('role','authenticated',true); PERFORM set_config('request.jwt.claim.sub',ua::text,true);
  PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',ua)::text,true);
  r := public.tm_submit_journey_self_report_outcome_for_clinic(ca, goal, gen_random_uuid(), now() - interval '1 minute', 'not_done');
  IF r->>'outcome' = 'not_done' THEN ok := array_append(ok, 'nao_realizei_gravado'); ELSE fail := array_append(fail, 'nao_realizei_gravado'); END IF;
  dom := public.tm_submit_journey_self_report_outcome_for_clinic(ca, goal, (r->>'source_event_id')::uuid, (r->>'occurred_at')::timestamptz, 'not_done');
  IF dom->>'id' = r->>'id' THEN ok := array_append(ok, 'nao_realizei_idempotente'); ELSE fail := array_append(fail, 'nao_realizei_idempotente'); END IF;
  BEGIN
    PERFORM public.tm_submit_journey_self_report_outcome_for_clinic(ca, goal, (r->>'source_event_id')::uuid, (r->>'occurred_at')::timestamptz, 'done');
    fail := array_append(fail, 'troca_de_desfecho_permitido');
  EXCEPTION WHEN unique_violation THEN ok := array_append(ok, 'troca_de_desfecho_negado'); END;
  BEGIN
    PERFORM public.tm_submit_journey_self_report_outcome_for_clinic(ca, goal, gen_random_uuid(), now() - interval '1 minute', 'nao_informado');
    fail := array_append(fail, 'desfecho_invalido_permitido');
  EXCEPTION WHEN invalid_parameter_value THEN ok := array_append(ok, 'desfecho_invalido_negado'); END;
  r := public.tm_get_own_journey_self_report(ca, sid);
  IF r->'event'->>'outcome' = 'done' THEN ok := array_append(ok, 'registro_anterior_vale_realizei'); ELSE fail := array_append(fail, 'registro_anterior_vale_realizei'); END IF;
  r := public.tm_get_own_journey_self_reports(ca, NULL, 25);
  IF jsonb_array_length(r->'events') = 2 THEN ok := array_append(ok, 'historico_mostra_desfechos'); ELSE fail := array_append(fail, 'historico_mostra_desfechos'); END IF;
  PERFORM set_config('role','authenticated',true); PERFORM set_config('request.jwt.claim.sub',ub::text,true);
  PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',ub)::text,true);
  BEGIN
    PERFORM public.tm_submit_journey_self_report_outcome_for_clinic(ca, goal, gen_random_uuid(), now() - interval '1 minute', 'done');
    fail := array_append(fail, 'registro_em_meta_de_outra_clinica_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'registro_em_meta_de_outra_clinica_negado'); END;
  PERFORM set_config('role','authenticated',true); PERFORM set_config('request.jwt.claim.sub',ua::text,true);
  PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',ua)::text,true);
  BEGIN
    PERFORM public.tm_submit_journey_self_report_outcome(goal, gen_random_uuid(), now() - interval '1 minute', 'done');
    fail := array_append(fail, 'funcao_interna_sem_escopo_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'funcao_interna_sem_escopo_negado'); END;
  PERFORM set_config('role','anon',true); PERFORM set_config('request.jwt.claim.sub','',true);
  PERFORM set_config('request.jwt.claims','{"role":"anon"}',true);
  BEGIN
    PERFORM public.tm_submit_journey_self_report_outcome_for_clinic(ca, goal, gen_random_uuid(), now(), 'done');
    fail := array_append(fail, 'registro_anon_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok, 'registro_anon_negado'); END;
  PERFORM set_config('role','none',true);
  RAISE EXCEPTION 'PROBE_RESULT fail=% ok=%', fail, ok;
END
$probe$;
