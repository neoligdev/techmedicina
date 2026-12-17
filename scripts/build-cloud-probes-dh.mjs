// Sondas funcionais pós-lote D–H. Criam duas clínicas SINTÉTICAS dentro da transação, exercitam as funções
// com os papéis reais (anon, authenticated, service_role) e terminam SEMPRE com o erro proposital
// "PROBE_RESULT fail={...} ok={...}" que desfaz tudo: nenhum dado permanece no banco.
// Uso: node scripts/build-cloud-probes-dh.mjs (antes de scripts/build-cloud-batches-dh.mjs).
import { writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);

const as = (role, uid) =>
  role === "service_role"
    ? `  PERFORM set_config('role','service_role',true); PERFORM set_config('request.jwt.claim.sub','',true);
  PERFORM set_config('request.jwt.claims','{"role":"service_role"}',true);\n`
    : role === "anon"
      ? `  PERFORM set_config('role','anon',true); PERFORM set_config('request.jwt.claim.sub','',true);
  PERFORM set_config('request.jwt.claims','{"role":"anon"}',true);\n`
      : `  PERFORM set_config('role','authenticated',true); PERFORM set_config('request.jwt.claim.sub',${uid}::text,true);
  PERFORM set_config('request.jwt.claims',json_build_object('role','authenticated','sub',${uid})::text,true);\n`;
// Executa um comando que DEVE ser negado com o SQLSTATE indicado.
const denied = (label, sql, state = "insufficient_privilege") =>
  `  BEGIN\n    ${sql};\n    fail := array_append(fail, '${label}_permitido');\n  EXCEPTION WHEN ${state} THEN ok := array_append(ok, '${label}_negado'); END;\n`;
const expect = (label, condition) =>
  `  IF ${condition} THEN ok := array_append(ok, '${label}'); ELSE fail := array_append(fail, '${label}'); END IF;\n`;
const reset = `  PERFORM set_config('role','none',true);\n`;

const setup = `DO $probe$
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
${as("authenticated", "op")}  dom := public.tm_reserve_domain(ca, host, 'patient_pwa');
`;

const probeD =
  expect("dominio_reservado_pendente", `dom->>'status' = 'pending_verification'`) +
  `  r := public.tm_issue_domain_challenge((dom->>'id')::uuid, (dom->>'revision')::int, repeat('a',64), now() + interval '1 hour');\n` +
  expect(
    "desafio_dns_emitido",
    `r->>'token' = repeat('a',64) AND (r->>'revision')::int = (dom->>'revision')::int + 1`,
  ) +
  `  r := public.tm_read_domain_challenge((dom->>'id')::uuid);\n` +
  expect("desafio_lido_super_adm", `r->'challenge'->>'token' = repeat('a',64)`) +
  denied(
    "prova_dns_por_navegador",
    `PERFORM public.tm_record_domain_dns_proof(op,(dom->>'id')::uuid,gen_random_uuid(),2,now(),repeat('b',64))`,
  ) +
  denied("tabela_desafios_direta", `SELECT count(*) INTO n FROM public.tm_domain_challenges`) +
  as("authenticated", "ua") +
  denied("desafio_por_paciente", `PERFORM public.tm_read_domain_challenge((dom->>'id')::uuid)`) +
  denied(
    "emissao_por_paciente",
    `PERFORM public.tm_issue_domain_challenge((dom->>'id')::uuid, 2, repeat('c',64), now() + interval '1 hour')`,
  ) +
  as("anon") +
  denied("desafio_anon", `PERFORM public.tm_read_domain_challenge((dom->>'id')::uuid)`) +
  denied("prova_dns_anon", `SELECT count(*) INTO n FROM public.tm_domain_dns_proofs`) +
  as("service_role") +
  expect(
    "servidor_grava_prova_dns",
    `has_function_privilege('service_role','public.tm_record_domain_dns_proof(uuid,uuid,uuid,integer,timestamptz,text)','EXECUTE')`,
  );

const ROUTING_PRIVATE = [
  "public.tm_lock_routing_scope(uuid,uuid,integer,uuid,text,uuid,text,text)",
  "public.tm_issue_routing_challenge(uuid,jsonb)",
  "public.tm_record_routing_receipt(uuid,jsonb)",
  "public.tm_read_routing_challenge(uuid,uuid)",
  "public.tm_read_routing_receipt(uuid,uuid,uuid)",
  "public.tm_revoke_routing_key(uuid,uuid,text,integer)",
  "public.tm_read_routing_key_audit(uuid,uuid,text,uuid,integer)",
  "public.tm_list_routing_keys(uuid,uuid,text,integer)",
];
const probeE =
  as("authenticated", "op") +
  denied(
    "emissao_roteamento_navegador",
    `PERFORM public.tm_issue_routing_challenge(op,'{}'::jsonb)`,
  ) +
  denied(
    "inventario_chaves_navegador",
    `PERFORM public.tm_list_routing_keys(op,gen_random_uuid(),NULL,10)`,
  ) +
  denied("tabela_chaves_direta", `SELECT count(*) INTO n FROM public.tm_domain_routing_keys`) +
  as("anon") +
  denied("recibos_anon", `SELECT count(*) INTO n FROM public.tm_domain_routing_receipts`) +
  as("service_role") +
  expect(
    "funcoes_privadas_so_servidor",
    ROUTING_PRIVATE.map(
      (f) =>
        `has_function_privilege('service_role','${f}','EXECUTE') AND NOT has_function_privilege('authenticated','${f}','EXECUTE') AND NOT has_function_privilege('anon','${f}','EXECUTE')`,
    ).join("\n    AND "),
  ) +
  `  r := public.tm_list_routing_keys(op, gen_random_uuid(), NULL, 10);\n` +
  expect("inventario_vazio_pelo_servidor", `r IS NOT NULL`) +
  denied(
    "inventario_ator_desconhecido",
    `PERFORM public.tm_list_routing_keys(gen_random_uuid(), gen_random_uuid(), NULL, 10)`,
  );

const probeF =
  as("authenticated", "op") +
  denied(
    "ativacao_navegador",
    `PERFORM public.tm_activate_domain(op,(dom->>'id')::uuid,2,gen_random_uuid(),gen_random_uuid())`,
  ) +
  as("service_role") +
  denied(
    "ativacao_sem_prova",
    `PERFORM public.tm_activate_domain(op,(dom->>'id')::uuid,(dom->>'revision')::int,gen_random_uuid(),gen_random_uuid())`,
    "OTHERS",
  ) +
  as("authenticated", "ua") +
  `  r := public.tm_resolve_patient_journey_host(host);\n` +
  expect("dominio_nao_ativo_nao_resolve_jornada", `r IS NULL`) +
  `  r := public.tm_resolve_patient_hydration_host(host);\n` +
  expect("dominio_nao_ativo_nao_resolve_hidratacao", `r IS NULL`) +
  denied(
    "hostname_invalido",
    `PERFORM public.tm_resolve_patient_journey_host('Invalido..com')`,
    "invalid_parameter_value",
  ) +
  as("anon") +
  denied("resolucao_anon", `PERFORM public.tm_resolve_patient_journey_host(host)`) +
  reset +
  expect(
    "dominio_continua_pendente",
    `(SELECT status FROM public.tm_clinic_domains WHERE id=(dom->>'id')::uuid) = 'pending_verification'`,
  );

const probeG =
  reset +
  `  INSERT INTO public.tm_journey_preferences(clinic_id,patient_id,patient_user_id,is_enabled) VALUES (ca,pa,ua,true);
  INSERT INTO public.tm_journey_goals(id,clinic_id,patient_id,patient_user_id,version,policy_version_id,kind,cadence,status,effective_from)
    VALUES (goal,ca,pa,ua,1,goal,'sleep','daily','eligible',now() - interval '1 day');\n` +
  as("authenticated", "ua") +
  `  r := public.tm_submit_journey_self_report_for_clinic(ca, goal, sid, now() - interval '1 minute');\n` +
  `  r := public.tm_get_own_journey_self_report(ca, sid);\n` +
  expect("status_exato_do_registro", `r->'event'->>'sourceEventId' = sid::text`) +
  `  r := public.tm_get_own_journey_self_reports(ca, NULL, 25);\n` +
  expect("historico_proprio", `jsonb_array_length(r->'events') = 1`) +
  `  r := public.tm_get_own_journey_goals(ca, NULL, 25);\n` +
  expect("metas_proprias", `jsonb_array_length(r->'goals') = 1`) +
  as("authenticated", "ub") +
  denied(
    "historico_de_outra_clinica",
    `PERFORM public.tm_get_own_journey_self_reports(ca, NULL, 25)`,
  ) +
  denied("metas_de_outra_clinica", `PERFORM public.tm_get_own_journey_goals(ca, NULL, 25)`) +
  as("anon") +
  denied("historico_anon", `PERFORM public.tm_get_own_journey_self_reports(ca, NULL, 25)`);

const probeH =
  as("authenticated", "op") +
  `  r := public.tm_create_journey_scoring_policy('sonda-h', '{"sleep":20,"activity":20,"nutrition":20,"medication":15,"hydration":10,"emotion":10,"check_in":2.5,"protocol":2.5}'::jsonb,
    true, true, 'Sonda de homologacao desfeita', 'provisional');\n` +
  `  r := public.tm_list_journey_policy_audit(50);\n` +
  expect(
    "auditoria_lida_super_adm",
    `r->0->>'action' = 'create' AND r->0->>'rulesVersion' = 'sonda-h'`,
  ) +
  denied(
    "limite_invalido",
    `PERFORM public.tm_list_journey_policy_audit(0)`,
    "invalid_parameter_value",
  ) +
  as("authenticated", "ua") +
  denied("auditoria_paciente", `PERFORM public.tm_list_journey_policy_audit(10)`) +
  as("service_role") +
  denied("auditoria_servidor_sem_usuario", `PERFORM public.tm_list_journey_policy_audit(10)`) +
  as("anon") +
  denied("auditoria_anon", `PERFORM public.tm_list_journey_policy_audit(10)`);

const probeI =
  as("authenticated", "ua") +
  `  r := public.tm_submit_journey_self_report_outcome_for_clinic(ca, goal, gen_random_uuid(), now() - interval '1 minute', 'not_done');\n` +
  expect("nao_realizei_gravado", `r->>'outcome' = 'not_done'`) +
  `  dom := public.tm_submit_journey_self_report_outcome_for_clinic(ca, goal, (r->>'source_event_id')::uuid, (r->>'occurred_at')::timestamptz, 'not_done');\n` +
  expect("nao_realizei_idempotente", `dom->>'id' = r->>'id'`) +
  denied(
    "troca_de_desfecho",
    `PERFORM public.tm_submit_journey_self_report_outcome_for_clinic(ca, goal, (r->>'source_event_id')::uuid, (r->>'occurred_at')::timestamptz, 'done')`,
    "unique_violation",
  ) +
  denied(
    "desfecho_invalido",
    `PERFORM public.tm_submit_journey_self_report_outcome_for_clinic(ca, goal, gen_random_uuid(), now() - interval '1 minute', 'nao_informado')`,
    "invalid_parameter_value",
  ) +
  `  r := public.tm_get_own_journey_self_report(ca, sid);\n` +
  expect("registro_anterior_vale_realizei", `r->'event'->>'outcome' = 'done'`) +
  `  r := public.tm_get_own_journey_self_reports(ca, NULL, 25);\n` +
  expect("historico_mostra_desfechos", `jsonb_array_length(r->'events') = 2`) +
  as("authenticated", "ub") +
  denied(
    "registro_em_meta_de_outra_clinica",
    `PERFORM public.tm_submit_journey_self_report_outcome_for_clinic(ca, goal, gen_random_uuid(), now() - interval '1 minute', 'done')`,
  ) +
  as("authenticated", "ua") +
  denied(
    "funcao_interna_sem_escopo",
    `PERFORM public.tm_submit_journey_self_report_outcome(goal, gen_random_uuid(), now() - interval '1 minute', 'done')`,
  ) +
  as("anon") +
  denied(
    "registro_anon",
    `PERFORM public.tm_submit_journey_self_report_outcome_for_clinic(ca, goal, gen_random_uuid(), now(), 'done')`,
  );

const end = `${reset}  RAISE EXCEPTION 'PROBE_RESULT fail=% ok=%', fail, ok;\nEND\n$probe$;\n`;
// Cada sonda inclui as dos lotes anteriores (o estado é cumulativo).
const parts = { d: probeD, e: probeE, f: probeF, g: probeG, h: probeH, i: probeI };
let body = "";
for (const [id, part] of Object.entries(parts)) {
  body += part;
  const text = `-- SONDA PÓS-LOTE ${id.toUpperCase()} — dados sintéticos; termina com erro proposital e nada é gravado.\n${setup}${body}${end}`;
  writeFileSync(new URL(`database/cloud-batches/sonda-lote-${id}.sql`, root), text);
}
