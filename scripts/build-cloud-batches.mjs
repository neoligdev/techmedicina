// Gera os pacotes de aplicação remota (lotes A, B e C) a partir das migrações SEM alterar seu conteúdo.
// Cada pacote é executado como UMA requisição de vários comandos (transação implícita única):
// pré-condições → corpo das migrações (sem os BEGIN;/COMMIT; próprios) → pós-condições.
// Qualquer falha desfaz o lote inteiro. Uso: node scripts/build-cloud-batches.mjs
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const sha = (text) => createHash("sha256").update(text).digest("hex");

function body(file) {
  const text = read(`database/migrations/${file}`);
  const lines = text.split("\n");
  const own = lines.filter((line) => /^(BEGIN|COMMIT);\s*$/.test(line.trim()));
  if (own.length !== 0 && own.length !== 2) throw new Error(`${file}: BEGIN/COMMIT inesperado`);
  return {
    file,
    sha: sha(text),
    sql: lines.filter((line) => !/^(BEGIN|COMMIT);\s*$/.test(line.trim())).join("\n"),
  };
}

const batches = {
  a: { files: ["014_journey_shields.sql", "050_shield_transition_hardening.sql"] },
  b: { files: ["045_own_hydration_preferences.sql", "051_hydration_goal_cap.sql"] },
  c: { files: ["052_journey_scoring_policies.sql"] },
};

const guard = (name, sql) => `DO $${name}$\nBEGIN\n${sql}\nEND\n$${name}$;\n`;
const must = (condition, message) =>
  `  IF NOT (${condition}) THEN RAISE EXCEPTION 'LOTE ABORTADO: ${message}'; END IF;`;
const fn = (signature) => `to_regprocedure('${signature}')`;
const exec = (role, signature) => `has_function_privilege('${role}','${signature}','EXECUTE')`;
const tablePriv = (role, table) =>
  `has_table_privilege('${role}','${table}','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')`;
const select = (role, table) => `has_table_privilege('${role}','${table}','SELECT')`;
const write = (role, table) =>
  `has_table_privilege('${role}','${table}','INSERT,UPDATE,DELETE,TRUNCATE')`;
const rls = (table) => `(SELECT relrowsecurity FROM pg_class WHERE oid='${table}'::regclass)`;
const trigger = (table, name) =>
  `EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='${table}'::regclass AND tgname='${name}')`;
const resourceCheck = `(SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname='tm_membership_grants_resource_check' AND conrelid='public.tm_membership_grants'::regclass)`;
const CAN_READ_MD5 = "d8d4afa33861ec0798df2a26c7bd3415";
const SAVE14 =
  "public.tm_save_patient_shield_transition(uuid,uuid,text,text,boolean,numeric,integer,integer,integer,date,text,text,text,jsonb)";
const SAVE13 =
  "public.tm_save_patient_shield_transition(uuid,uuid,text,text,boolean,numeric,integer,integer,integer,date,text,text,jsonb)";
const OVERVIEW = "public.tm_get_patient_shield_overview(uuid,uuid)";
const CAN_READ = "public.tm_can_read_journey_patient(uuid,uuid,text)";

batches.a.pre = [
  must(
    `to_regclass('public.tm_patient_shield_states') IS NULL`,
    "tm_patient_shield_states ja existe",
  ),
  must(
    `to_regclass('public.tm_shield_history_events') IS NULL`,
    "tm_shield_history_events ja existe",
  ),
  must(
    `to_regclass('public.tm_shield_transition_audit') IS NULL`,
    "tm_shield_transition_audit ja existe",
  ),
  must(
    `${fn("public.tm_shield_rank(text)")} IS NULL AND ${fn("public.tm_request_role()")} IS NULL`,
    "funcoes do lote A ja existem",
  ),
  must(
    `${fn(SAVE13)} IS NULL AND ${fn(SAVE14)} IS NULL AND ${fn(OVERVIEW)} IS NULL`,
    "RPCs de escudos ja existem",
  ),
  must(
    `md5(pg_get_functiondef('${CAN_READ}'::regprocedure))='${CAN_READ_MD5}'`,
    "tm_can_read_journey_patient diverge do estado auditado",
  ),
  must(
    `${resourceCheck} LIKE '%hydration_records%' AND ${resourceCheck} LIKE '%journey_shields%'`,
    "restricao de recursos diverge do estado auditado",
  ),
  must(
    `to_regclass('public.tm_journey_goals') IS NOT NULL AND to_regclass('public.tm_hydration_records') IS NOT NULL`,
    "dependencias 008/041 ausentes",
  ),
  // A 014 recria a restrição sem hydration_records antes de a 050 restaurá-la: com permissões de hidratação já
  // concedidas a 014 falharia (e o lote seria desfeito). Aborta antes, com mensagem clara.
  must(
    `NOT EXISTS (SELECT 1 FROM public.tm_membership_grants WHERE resource='hydration_records')`,
    "existem grants hydration_records; aplicar 014+050 exige outra estrategia",
  ),
].join("\n");
batches.a.post = [
  must(
    `${resourceCheck} LIKE '%hydration_records%' AND ${resourceCheck} LIKE '%journey_shields%' AND ${resourceCheck} LIKE '%journey_goals%'`,
    "restricao de recursos incompleta",
  ),
  must(
    `${fn(SAVE13)} IS NULL AND ${fn(SAVE14)} IS NOT NULL`,
    "assinatura da RPC de escudos incorreta",
  ),
  must(
    `NOT ${exec("anon", SAVE14)} AND NOT ${exec("authenticated", SAVE14)} AND ${exec("service_role", SAVE14)}`,
    "EXECUTE da gravacao de escudos incorreto",
  ),
  must(
    `NOT ${exec("anon", OVERVIEW)} AND ${exec("authenticated", OVERVIEW)}`,
    "EXECUTE da leitura de escudos incorreto",
  ),
  must(
    `NOT ${exec("anon", CAN_READ)} AND ${exec("authenticated", CAN_READ)}`,
    "EXECUTE de tm_can_read_journey_patient incorreto",
  ),
  must(
    `NOT ${exec("anon", "public.tm_shield_rank(text)")} AND NOT ${exec("authenticated", "public.tm_shield_rank(text)")}`,
    "tm_shield_rank exposta",
  ),
  must(
    `NOT ${exec("anon", "public.tm_request_role()")} AND NOT ${exec("authenticated", "public.tm_request_role()")}`,
    "tm_request_role exposta",
  ),
  must(
    `NOT ${exec("anon", "public.tm_prevent_shield_history_mutation()")} AND NOT ${exec("authenticated", "public.tm_prevent_shield_history_mutation()")}`,
    "gatilho de historico exposto",
  ),
  ...[
    "public.tm_patient_shield_states",
    "public.tm_shield_history_events",
    "public.tm_shield_transition_audit",
  ].map((t) =>
    must(
      `${rls(t)} AND NOT ${tablePriv("anon", t)} AND NOT ${write("authenticated", t)}`,
      `RLS ou privilegios incorretos em ${t}`,
    ),
  ),
  must(
    `${select("authenticated", "public.tm_patient_shield_states")} AND ${select("authenticated", "public.tm_shield_history_events")} AND NOT ${select("authenticated", "public.tm_shield_transition_audit")}`,
    "leitura autenticada incorreta",
  ),
  must(
    `${trigger("public.tm_shield_history_events", "tm_shield_history_immutable_trg")} AND ${trigger("public.tm_shield_history_events", "tm_shield_history_no_truncate")}`,
    "gatilhos do historico ausentes",
  ),
  must(
    `${trigger("public.tm_shield_transition_audit", "tm_shield_audit_immutable")} AND ${trigger("public.tm_shield_transition_audit", "tm_shield_audit_no_truncate")}`,
    "gatilhos da auditoria ausentes",
  ),
  must(
    `(SELECT count(*) FROM public.tm_patient_shield_states)=0 AND (SELECT count(*) FROM public.tm_shield_history_events)=0`,
    "dados inesperados",
  ),
].join("\n");

const PREFS_GET = "public.tm_get_own_hydration_preferences(uuid,uuid)";
const PREFS_SAVE = "public.tm_save_own_hydration_preferences(uuid,jsonb)";
batches.b.pre = [
  must(
    `to_regclass('public.tm_hydration_preferences') IS NULL AND to_regclass('public.tm_hydration_preference_receipts') IS NULL`,
    "tabelas de preferencias ja existem",
  ),
  must(
    `${fn(PREFS_GET)} IS NULL AND ${fn(PREFS_SAVE)} IS NULL AND ${fn("public.tm_enforce_hydration_goal_cap()")} IS NULL`,
    "funcoes do lote B ja existem",
  ),
  must(
    `${fn("public.tm_require_own_hydration_patient(uuid,text)")} IS NOT NULL OR EXISTS (SELECT 1 FROM pg_proc WHERE proname='tm_require_own_hydration_patient' AND pronamespace='public'::regnamespace)`,
    "dependencia 041 ausente",
  ),
  must(`${resourceCheck} LIKE '%hydration_records%'`, "permissao de hidratacao ausente"),
].join("\n");
batches.b.post = [
  ...["public.tm_hydration_preferences", "public.tm_hydration_preference_receipts"].map((t) =>
    must(
      `${rls(t)} AND NOT ${tablePriv("anon", t)} AND NOT ${tablePriv("authenticated", t)}`,
      `RLS ou privilegios incorretos em ${t}`,
    ),
  ),
  must(
    `NOT ${exec("anon", PREFS_GET)} AND NOT ${exec("anon", PREFS_SAVE)} AND ${exec("authenticated", PREFS_GET)} AND ${exec("authenticated", PREFS_SAVE)}`,
    "EXECUTE das preferencias incorreto",
  ),
  must(
    `NOT ${exec("anon", "public.tm_enforce_hydration_goal_cap()")} AND NOT ${exec("authenticated", "public.tm_enforce_hydration_goal_cap()")}`,
    "gatilho do teto exposto",
  ),
  must(
    trigger("public.tm_hydration_preferences", "tm_hydration_goal_cap"),
    "gatilho do teto ausente",
  ),
  must(`${resourceCheck} LIKE '%hydration_records%'`, "permissao de hidratacao removida"),
].join("\n");

const C_FUNCS = [
  "public.tm_create_journey_scoring_policy(text,jsonb,boolean,boolean,text,text)",
  "public.tm_activate_journey_scoring_policy(text,text)",
  "public.tm_list_journey_scoring_policies()",
];
const C_PRIVATE = [
  "public.tm_valid_journey_weights(jsonb)",
  "public.tm_guard_journey_policy_change()",
  "public.tm_guard_journey_policy_audit()",
  "public.tm_require_platform_super_admin()",
  "public.tm_get_active_journey_scoring_policy()",
];
batches.c.pre = [
  must(`${fn("public.tm_request_role()")} IS NOT NULL`, "lote A nao aplicado"),
  must(
    `to_regclass('public.tm_journey_scoring_policies') IS NULL AND to_regclass('public.tm_journey_policy_audit') IS NULL`,
    "tabelas do lote C ja existem",
  ),
  must(
    `${fn("public.tm_require_platform_super_admin()")} IS NULL AND ${fn("public.tm_valid_journey_weights(jsonb)")} IS NULL`,
    "funcoes do lote C ja existem",
  ),
].join("\n");
batches.c.post = [
  ...["public.tm_journey_scoring_policies", "public.tm_journey_policy_audit"].map((t) =>
    must(
      `${rls(t)} AND NOT ${tablePriv("anon", t)} AND NOT ${tablePriv("authenticated", t)}`,
      `RLS ou privilegios incorretos em ${t}`,
    ),
  ),
  must(
    `NOT has_sequence_privilege('anon','public.tm_journey_policy_audit_id_seq','USAGE,SELECT,UPDATE') AND NOT has_sequence_privilege('authenticated','public.tm_journey_policy_audit_id_seq','USAGE,SELECT,UPDATE')`,
    "sequencia da auditoria exposta",
  ),
  ...C_FUNCS.map((f) =>
    must(`NOT ${exec("anon", f)} AND ${exec("authenticated", f)}`, `EXECUTE incorreto em ${f}`),
  ),
  ...C_PRIVATE.map((f) =>
    must(
      `NOT ${exec("anon", f)} AND NOT ${exec("authenticated", f)}`,
      `funcao privada exposta ${f}`,
    ),
  ),
  must(
    exec("service_role", "public.tm_get_active_journey_scoring_policy()"),
    "servidor sem leitura da politica",
  ),
  must(
    `(SELECT count(*) FROM public.tm_journey_scoring_policies)=0`,
    "politica criada automaticamente",
  ),
].join("\n");

const rollback = {
  c: `${guard(
    "pre",
    [
      must(
        `(SELECT count(*) FROM public.tm_journey_scoring_policies)=0 AND (SELECT count(*) FROM public.tm_journey_policy_audit)=0`,
        "ha politicas gravadas; reversao exigiria perda de historico",
      ),
    ].join("\n"),
  )}
DROP FUNCTION public.tm_get_active_journey_scoring_policy();
DROP FUNCTION public.tm_list_journey_scoring_policies();
DROP FUNCTION public.tm_activate_journey_scoring_policy(text,text);
DROP FUNCTION public.tm_create_journey_scoring_policy(text,jsonb,boolean,boolean,text,text);
DROP FUNCTION public.tm_journey_policy_json(public.tm_journey_scoring_policies);
DROP FUNCTION public.tm_require_platform_super_admin();
DROP TABLE public.tm_journey_policy_audit;
DROP TABLE public.tm_journey_scoring_policies;
DROP FUNCTION public.tm_guard_journey_policy_change();
DROP FUNCTION public.tm_guard_journey_policy_audit();
DROP FUNCTION public.tm_valid_journey_weights(jsonb);
`,
  b: `${guard(
    "pre",
    [
      must(
        `(SELECT count(*) FROM public.tm_hydration_preferences)=0 AND (SELECT count(*) FROM public.tm_hydration_preference_receipts)=0`,
        "ha preferencias gravadas; reversao exigiria perda de dados",
      ),
    ].join("\n"),
  )}
DROP TRIGGER tm_hydration_goal_cap ON public.tm_hydration_preferences;
DROP FUNCTION public.tm_enforce_hydration_goal_cap();
DROP FUNCTION public.tm_save_own_hydration_preferences(uuid,jsonb);
DROP FUNCTION public.tm_get_own_hydration_preferences(uuid,uuid);
DROP TABLE public.tm_hydration_preference_receipts;
DROP TABLE public.tm_hydration_preferences;
`,
  a: `${guard(
    "pre",
    [
      must(`to_regclass('public.tm_journey_scoring_policies') IS NULL`, "reverter o lote C antes"),
      must(
        `(SELECT count(*) FROM public.tm_patient_shield_states)=0 AND (SELECT count(*) FROM public.tm_shield_history_events)=0 AND (SELECT count(*) FROM public.tm_shield_transition_audit)=0`,
        "ha escudos gravados; reversao exigiria perda de historico",
      ),
    ].join("\n"),
  )}
DROP FUNCTION public.${SAVE14.slice(7)};
DROP FUNCTION public.${OVERVIEW.slice(7)};
DROP TABLE public.tm_shield_transition_audit;
DROP TABLE public.tm_shield_history_events;
DROP TABLE public.tm_patient_shield_states;
DROP FUNCTION public.tm_prevent_shield_history_mutation();
DROP FUNCTION public.tm_request_role();
DROP FUNCTION public.tm_shield_rank(text);
-- Definição anterior idêntica à 008 (md5 ${CAN_READ_MD5} conferido no Cloud em 17/12/2026).
CREATE OR REPLACE FUNCTION public.tm_can_read_journey_patient(p_clinic_id uuid,p_patient_id uuid,p_resource text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT p_resource IN ('journey_goals','journey_events') AND EXISTS (
 SELECT 1 FROM public.tm_memberships m JOIN public.tm_membership_grants g ON g.membership_id=m.id
 JOIN public.tm_clinics c ON c.id=m.clinic_id JOIN public.tm_patients p ON p.id=p_patient_id AND p.clinic_id=c.id
 WHERE m.user_id=auth.uid() AND m.clinic_id=p_clinic_id AND m.is_active AND c.is_active AND p.is_active
 AND g.resource=p_resource AND g.action='read'
 AND ((m.role='paciente' AND m.patient_id=p.id) OR (m.role='medico' AND m.medical_identity_verified)))
$$;
${guard(
  "post",
  [
    must(
      `md5(pg_get_functiondef('${CAN_READ}'::regprocedure))='${CAN_READ_MD5}'`,
      "restauracao de tm_can_read_journey_patient divergente",
    ),
    must(`${resourceCheck} LIKE '%hydration_records%'`, "permissao de hidratacao ausente"),
  ].join("\n"),
)}`,
};

const manifest = {};
for (const [id, batch] of Object.entries(batches)) {
  const parts = batch.files.map(body);
  const header = `-- LOTE ${id.toUpperCase()} — gerado por scripts/build-cloud-batches.mjs; não editar à mão.
-- Executar como UMA única requisição (transação implícita): qualquer erro desfaz todo o lote.
${parts.map((p) => `-- ${p.file} sha256 ${p.sha}`).join("\n")}
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';
`;
  const sql = `${header}${guard("pre", batch.pre)}${parts.map((p) => `-- ===== ${p.file}\n${p.sql}\n`).join("")}${guard("post", batch.post)}`;
  writeFileSync(new URL(`database/cloud-batches/lote-${id}.sql`, root), sql);
  const back = `-- REVERSÃO DO LOTE ${id.toUpperCase()} — só funciona enquanto as tabelas novas estiverem vazias.\nSET LOCAL lock_timeout = '5s';\n${rollback[id]}`;
  writeFileSync(new URL(`database/cloud-batches/lote-${id}-reversao.sql`, root), back);
  manifest[id] = {
    sources: Object.fromEntries(parts.map((p) => [p.file, p.sha])),
    apply: sha(sql),
    rollback: sha(back),
  };
}
writeFileSync(
  new URL("database/cloud-batches/manifest.json", root),
  JSON.stringify(manifest, null, 2) + "\n",
);
console.log(JSON.stringify(manifest, null, 2));
