-- SONDA PÓS-LOTE J (055 + 056) — dados sintéticos; termina com erro proposital e nada é gravado.
DO $probe$
DECLARE
  op uuid := gen_random_uuid(); intruso uuid := gen_random_uuid(); ca uuid := gen_random_uuid();
  proj uuid := gen_random_uuid(); proj2 uuid := gen_random_uuid(); rc uuid := gen_random_uuid();
  host text := 'sonda-' || substr(md5(random()::text),1,10) || '.homologacao-plugpix.com.br';
  kid text := 'sonda-' || substr(md5(random()::text),1,8);
  dig text := md5(random()::text) || md5(random()::text);
  dom jsonb; dns jsonb; r jsonb; ch jsonb; n integer; ok text[] := '{}'; fail text[] := '{}';
BEGIN
  INSERT INTO public.tm_platform_operators(user_id,role,is_active) VALUES (op,'super_admin',true);
  PERFORM set_config('request.jwt.claim.sub', op::text, true);
  INSERT INTO public.tm_clinics(id,name,is_active) VALUES (ca,'Sonda Clinica J',true);
  PERFORM set_config('role','authenticated',true);
  PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',op)::text,true);
  dom := public.tm_reserve_domain(ca, host, 'clinic_portal');
  dns := public.tm_issue_domain_challenge((dom->>'id')::uuid,(dom->>'revision')::int,repeat('a',64),clock_timestamp()+interval '1 hour');
  -- Navegador (authenticated) e anônimo não alcançam as funções novas.
  BEGIN
    PERFORM public.tm_register_routing_key(op,proj,kid,dig,clock_timestamp(),clock_timestamp()+interval '30 days');
    fail := array_append(fail,'cadastro_por_navegador_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok,'cadastro_por_navegador_negado'); END;
  BEGIN
    PERFORM public.tm_read_domain_lifecycle(op,(dom->>'id')::uuid);
    fail := array_append(fail,'ciclo_por_navegador_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok,'ciclo_por_navegador_negado'); END;
  PERFORM set_config('role','anon',true);
  BEGIN
    PERFORM public.tm_read_routing_ingress(host);
    fail := array_append(fail,'ingresso_anon_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok,'ingresso_anon_negado'); END;
  -- Servidor (service_role).
  PERFORM set_config('role','service_role',true);
  PERFORM public.tm_record_domain_dns_proof(op,(dom->>'id')::uuid,(dns->>'id')::uuid,(dns->>'revision')::int,clock_timestamp(),repeat('b',64));
  BEGIN
    PERFORM public.tm_register_routing_key(intruso,proj,kid,dig,clock_timestamp(),clock_timestamp()+interval '30 days');
    fail := array_append(fail,'cadastro_sem_super_adm_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok,'cadastro_sem_super_adm_negado'); END;
  r := public.tm_register_routing_key(op,proj,kid,dig,clock_timestamp()-interval '30 minutes',clock_timestamp()+interval '30 days');
  IF (r->>'isActive')::boolean = false AND (r->>'revision')::int = 1 THEN ok := array_append(ok,'cadastro_inativo'); ELSE fail := array_append(fail,'cadastro_inativo'); END IF;
  BEGIN
    PERFORM public.tm_register_routing_key(op,proj,kid||'b',dig,clock_timestamp(),clock_timestamp()+interval '30 days');
    fail := array_append(fail,'chave_publica_repetida_permitida');
  EXCEPTION WHEN unique_violation THEN ok := array_append(ok,'chave_publica_repetida_negada'); END;
  BEGIN
    PERFORM public.tm_register_routing_key(op,proj,kid||'c',repeat('c',64),clock_timestamp(),clock_timestamp()+interval '401 days');
    fail := array_append(fail,'validade_longa_permitida');
  EXCEPTION WHEN invalid_parameter_value THEN ok := array_append(ok,'validade_longa_negada'); END;
  BEGIN
    PERFORM public.tm_activate_routing_key(op,proj,kid,7);
    fail := array_append(fail,'ativacao_revisao_errada_permitida');
  EXCEPTION WHEN serialization_failure THEN ok := array_append(ok,'ativacao_revisao_errada_negada'); END;
  r := public.tm_activate_routing_key(op,proj,kid,1);
  IF (r->>'isActive')::boolean AND (r->>'revision')::int = 2 AND (r->>'changed')::boolean THEN ok := array_append(ok,'ativacao'); ELSE fail := array_append(fail,'ativacao'); END IF;
  r := public.tm_activate_routing_key(op,proj,kid,2);
  IF NOT (r->>'changed')::boolean THEN ok := array_append(ok,'ativacao_idempotente'); ELSE fail := array_append(fail,'ativacao_idempotente'); END IF;
  SELECT count(*) INTO n FROM public.tm_domain_routing_key_audit WHERE project_id=proj AND key_id=kid;
  IF n = 2 THEN ok := array_append(ok,'auditoria_cadastro_ativacao'); ELSE fail := array_append(fail,'auditoria_cadastro_ativacao'); END IF;
  -- Desafio de roteamento e leitura de ingresso.
  ch := jsonb_build_object('id',rc,'nonce',md5(random()::text)||md5(random()::text),'projectId',proj,'keyId',kid,
    'domainId',dom->>'id','clinicId',ca,'hostname',host,'environment','clinic_portal','revision',(dns->>'revision')::int,
    'dnsChallengeId',dns->>'id','dnsProofDigest',repeat('b',64),
    'createdAt',to_char((clock_timestamp()-interval '1 second') AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'expiresAt',to_char((clock_timestamp()+interval '10 minutes') AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
  PERFORM public.tm_issue_routing_challenge(op,ch);
  r := public.tm_read_routing_ingress(host);
  IF r->'challenge'->>'id' = rc::text AND r->'key'->>'publicKeyDigest' = dig THEN ok := array_append(ok,'ingresso_desafio_atual'); ELSE fail := array_append(fail,'ingresso_desafio_atual'); END IF;
  IF public.tm_read_routing_ingress(upper(host)) IS NULL AND public.tm_read_routing_ingress('nada.example.com') IS NULL THEN ok := array_append(ok,'ingresso_outro_host_nulo'); ELSE fail := array_append(fail,'ingresso_outro_host_nulo'); END IF;
  r := public.tm_read_domain_lifecycle(op,(dom->>'id')::uuid);
  IF r->'routingChallenge'->>'id' = rc::text AND r->'dnsProof'->>'challengeId' = dns->>'id' AND r::text NOT LIKE '%nonce%' AND r::text NOT LIKE '%token%' THEN ok := array_append(ok,'ciclo_de_vida_sem_segredos'); ELSE fail := array_append(fail,'ciclo_de_vida_sem_segredos'); END IF;
  BEGIN
    PERFORM public.tm_read_domain_lifecycle(intruso,(dom->>'id')::uuid);
    fail := array_append(fail,'ciclo_sem_super_adm_permitido');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok,'ciclo_sem_super_adm_negado'); END;
  -- Evidência somente de inclusão, inclusive para o dono.
  PERFORM set_config('role','none',true);
  BEGIN
    UPDATE public.tm_domain_routing_key_audit SET was_active=true WHERE project_id=proj;
    fail := array_append(fail,'auditoria_chave_alteravel');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok,'auditoria_chave_imutavel'); END;
  BEGIN
    DELETE FROM public.tm_domain_routing_audit WHERE challenge_id=rc;
    fail := array_append(fail,'auditoria_roteamento_apagavel');
  EXCEPTION WHEN insufficient_privilege THEN ok := array_append(ok,'auditoria_roteamento_imutavel'); END;
  -- Revogação (022) continua funcionando e encerra o ingresso.
  PERFORM set_config('role','service_role',true);
  PERFORM public.tm_revoke_routing_key(op,proj,kid,2);
  IF public.tm_read_routing_ingress(host) IS NULL THEN ok := array_append(ok,'ingresso_encerrado_apos_revogacao'); ELSE fail := array_append(fail,'ingresso_encerrado_apos_revogacao'); END IF;
  BEGIN
    PERFORM public.tm_activate_routing_key(op,proj,kid,3);
    fail := array_append(fail,'revogada_reativada');
  EXCEPTION WHEN serialization_failure THEN ok := array_append(ok,'revogada_nao_reativa'); END;
  SELECT count(*) INTO n FROM public.tm_domain_routing_key_audit WHERE project_id=proj AND key_id=kid AND action='routing_key_revoked';
  IF n = 1 THEN ok := array_append(ok,'auditoria_revogacao'); ELSE fail := array_append(fail,'auditoria_revogacao'); END IF;
  -- No máximo duas ativas por projeto.
  PERFORM public.tm_register_routing_key(op,proj2,'k1',md5(random()::text)||md5(random()::text),clock_timestamp(),clock_timestamp()+interval '10 days');
  PERFORM public.tm_register_routing_key(op,proj2,'k2',md5(random()::text)||md5(random()::text),clock_timestamp(),clock_timestamp()+interval '10 days');
  PERFORM public.tm_register_routing_key(op,proj2,'k3',md5(random()::text)||md5(random()::text),clock_timestamp(),clock_timestamp()+interval '10 days');
  PERFORM public.tm_activate_routing_key(op,proj2,'k1',1);
  PERFORM public.tm_activate_routing_key(op,proj2,'k2',1);
  BEGIN
    PERFORM public.tm_activate_routing_key(op,proj2,'k3',1);
    fail := array_append(fail,'terceira_ativa_permitida');
  EXCEPTION WHEN invalid_parameter_value THEN ok := array_append(ok,'terceira_ativa_negada'); END;
  -- Nada foi ativado no domínio.
  IF (SELECT status FROM public.tm_clinic_domains WHERE id=(dom->>'id')::uuid) = 'pending_verification' THEN ok := array_append(ok,'dominio_continua_pendente'); ELSE fail := array_append(fail,'dominio_continua_pendente'); END IF;
  -- 056: vinculação permanente. Auxiliar privado; resoluções sem condição de validade contra o relógio.
  PERFORM set_config('role','none',true);
  IF NOT has_function_privilege('authenticated','public.tm_domain_binding_established(uuid)','EXECUTE')
    AND NOT has_function_privilege('anon','public.tm_domain_binding_established(uuid)','EXECUTE')
  THEN ok := array_append(ok,'vinculo_auxiliar_privado'); ELSE fail := array_append(fail,'vinculo_auxiliar_privado'); END IF;
  IF has_function_privilege('authenticated','public.tm_resolve_patient_journey_host(text)','EXECUTE')
    AND has_function_privilege('authenticated','public.tm_resolve_patient_hydration_host(text)','EXECUTE')
    AND NOT has_function_privilege('anon','public.tm_resolve_patient_journey_host(text)','EXECUTE')
    AND NOT has_function_privilege('anon','public.tm_resolve_patient_hydration_host(text)','EXECUTE')
  THEN ok := array_append(ok,'resolucoes_permissoes_preservadas'); ELSE fail := array_append(fail,'resolucoes_permissoes_preservadas'); END IF;
  IF pg_get_functiondef('public.tm_resolve_patient_journey_host(text)'::regprocedure) !~ '(valid_until|expires_at|not_after)'
    AND pg_get_functiondef('public.tm_resolve_patient_hydration_host(text)'::regprocedure) !~ '(valid_until|expires_at|not_after)'
    AND pg_get_functiondef('public.tm_domain_binding_established(uuid)'::regprocedure) !~ '(clock_timestamp|now\(\))'
  THEN ok := array_append(ok,'resolucao_sem_prazo'); ELSE fail := array_append(fail,'resolucao_sem_prazo'); END IF;
  IF NOT public.tm_domain_binding_established((dom->>'id')::uuid)
  THEN ok := array_append(ok,'pendente_sem_vinculo'); ELSE fail := array_append(fail,'pendente_sem_vinculo'); END IF;
  PERFORM set_config('role','none',true);
  RAISE EXCEPTION 'PROBE_RESULT fail=% ok=%', fail, ok;
END
$probe$;
