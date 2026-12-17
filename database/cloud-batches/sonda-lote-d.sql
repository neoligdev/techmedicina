-- SONDA PÓS-LOTE D — dados sintéticos; termina com erro proposital e nada é gravado.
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
  PERFORM set_config('role','none',true);
  RAISE EXCEPTION 'PROBE_RESULT fail=% ok=%', fail, ok;
END
$probe$;
