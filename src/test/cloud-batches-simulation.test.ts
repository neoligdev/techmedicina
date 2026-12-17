// @vitest-environment node
// Simulação dos lotes remotos A (014+050), B (045+051) e C (052) na ordem real do Cloud em 17/12/2026,
// com os privilégios padrão do schema public observados no Cloud (anon/authenticated/service_role/sandbox_exec).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";

const CLOUD_APPLIED = [
  "001_tenant_foundation.sql",
  "002_clinic_administration.sql",
  "003_clinic_branding.sql",
  "004_clinic_texture_branding.sql",
  "005_strict_texture_validation.sql",
  "006_domain_reservations.sql",
  "007_domain_collision_code.sql",
  "008_journey_participation.sql",
  "009_journey_preferences.sql",
  "010_journey_goal_pause.sql",
  "011_journey_goal_read.sql",
  "012_journey_self_report_host_scope.sql",
  "013_journey_goal_drafts.sql",
  "034_clinic_use_contract_drafts.sql",
  "035_clinic_contract_draft_list.sql",
  "041_own_hydration_records.sql",
  "042_own_hydration_list.sql",
  "044_own_hydration_receipt.sql",
];
// Valores lidos do Cloud (somente leitura) em 17/12/2026.
const CLOUD_CAN_READ_MD5 = "d8d4afa33861ec0798df2a26c7bd3415";
const CLOUD_FUNCTION_COUNT = 26;
// md5 das 26 funções públicas (definição + ACL) lido no Cloud: a simulação reproduz o banco real.
const CLOUD_FUNCTIONS_FINGERPRINT = "29cb187eb9af5df0095b5c0309280965";

const fingerprintSql = `SELECT
  (SELECT md5(string_agg(p.proname||':'||pg_get_function_identity_arguments(p.oid)||':'||md5(pg_get_functiondef(p.oid))||':'||coalesce(p.proacl::text,''),'|' ORDER BY p.proname, pg_get_function_identity_arguments(p.oid))) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace) AS functions,
  (SELECT string_agg(c.relname||':'||coalesce(c.relacl::text,''),'|' ORDER BY c.relname) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','S')) AS relations,
  (SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname='tm_membership_grants_resource_check') AS resources,
  (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count`;

describe("Lotes remotos A/B/C — simulação na ordem do Cloud", () => {
  let db: PGlite;
  const batch = (name: string) =>
    readFile(new URL(`../../database/cloud-batches/${name}.sql`, import.meta.url), "utf8");
  const fingerprint = async () =>
    (
      await db.query<{
        functions: string;
        relations: string;
        resources: string;
        function_count: number;
      }>(fingerprintSql)
    ).rows[0]!;
  const exists = async (name: string) =>
    (await db.query<{ r: string | null }>("SELECT to_regclass($1)::text AS r", [name])).rows[0]!
      .r !== null;
  let before: Awaited<ReturnType<typeof fingerprint>>;
  const clinic = randomUUID(),
    patient = randomUUID(),
    patientUser = randomUUID(),
    member = randomUUID(),
    superAdmin = randomUUID();
  async function as(role: "authenticated" | "service_role", uid = "") {
    await db.exec("RESET ROLE");
    await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [uid]);
    await db.query("SELECT set_config('request.jwt.claims',$1,false)", [JSON.stringify({ role })]);
    await db.exec(`SET ROLE ${role}`);
  }

  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
      CREATE ROLE sandbox_exec NOLOGIN BYPASSRLS;
      CREATE SCHEMA auth;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
        SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      GRANT USAGE ON SCHEMA auth TO anon,authenticated,service_role;
      GRANT EXECUTE ON FUNCTION auth.uid() TO anon,authenticated,service_role;
      GRANT USAGE ON SCHEMA public TO anon,authenticated,service_role,sandbox_exec;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon,authenticated,service_role;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT,INSERT ON TABLES TO sandbox_exec;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE,SELECT,UPDATE ON SEQUENCES TO anon,authenticated,service_role;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT,USAGE ON SEQUENCES TO sandbox_exec;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon,authenticated,service_role;
    `);
    for (const file of CLOUD_APPLIED)
      await db.exec(
        await readFile(new URL(`../../database/migrations/${file}`, import.meta.url), "utf8"),
      );
    await db.query(
      "INSERT INTO public.tm_platform_operators(user_id,role,is_active) VALUES($1,'super_admin',true)",
      [superAdmin],
    );
    // O gatilho de auditoria de clínicas exige um operador da plataforma.
    await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [superAdmin]);
    await db.query(
      "INSERT INTO public.tm_clinics(id,name,is_active) VALUES($1,'Clinica QA',true)",
      [clinic],
    );
    await db.query(
      "INSERT INTO public.tm_patients(id,clinic_id,user_id,is_active) VALUES($1,$2,$3,true)",
      [patient, clinic, patientUser],
    );
    await db.query(
      "INSERT INTO public.tm_memberships(id,clinic_id,user_id,role,patient_id,is_active) VALUES($1,$2,$3,'paciente',$4,true)",
      [member, clinic, patientUser, patient],
    );
    await db.query("SELECT set_config('request.jwt.claim.sub','',false)");
    before = await fingerprint();
  }, 60000);
  afterAll(async () => {
    await db?.close();
  });

  it("reproduz o estado auditado do Cloud antes dos lotes", async () => {
    const md5 = await db.query<{ m: string }>(
      "SELECT md5(pg_get_functiondef('public.tm_can_read_journey_patient(uuid,uuid,text)'::regprocedure)) AS m",
    );
    expect(md5.rows[0]!.m).toBe(CLOUD_CAN_READ_MD5);
    expect(before.function_count).toBe(CLOUD_FUNCTION_COUNT);
    expect(before.functions).toBe(CLOUD_FUNCTIONS_FINGERPRINT);
    expect(before.resources).toContain("hydration_records");
  });

  it("falha no meio do lote desfaz tudo (sem janela sem permissão de hidratação)", async () => {
    const sql = (await batch("lote-a")).replace(
      "-- ===== 050_shield_transition_hardening.sql",
      "SELECT 1/0;\n-- ===== 050_shield_transition_hardening.sql",
    );
    await expect(db.exec(sql)).rejects.toThrow();
    expect(await exists("public.tm_patient_shield_states")).toBe(false);
    expect(await fingerprint()).toEqual(before);
  });

  it("lote A aborta antes de tocar no banco se já houver grants de hidratação", async () => {
    await db.exec("BEGIN");
    await db.query(
      "INSERT INTO public.tm_membership_grants(membership_id,resource,action) VALUES($1,'hydration_records','read')",
      [member],
    );
    await expect(db.exec(await batch("lote-a"))).rejects.toThrow(
      "existem grants hydration_records",
    );
    await db.exec("ROLLBACK");
    expect(await fingerprint()).toEqual(before);
  });

  const probe = async (id: string) => {
    const error = await db.exec(await batch(`sonda-lote-${id}`)).then(
      () => null,
      (e: Error) => e.message,
    );
    expect(error).toMatch(/^PROBE_RESULT fail=\{\} ok=/);
    return error;
  };

  it("aplica o lote A, passa nas pós-condições e recusa reaplicação sem mudar nada", async () => {
    await db.exec(await batch("lote-a"));
    const beforeProbe = await fingerprint();
    expect(await probe("a")).toContain("escudo_servidor_gravado");
    // A sonda não deixa nada gravado.
    expect(await fingerprint()).toEqual(beforeProbe);
    expect(
      (await db.query<{ n: number }>("SELECT count(*)::int AS n FROM public.tm_clinics")).rows[0]!
        .n,
    ).toBe(1);
    const after = await fingerprint();
    expect(after.resources).toContain("hydration_records");
    expect(after.resources).toContain("journey_shields");
    await expect(db.exec(await batch("lote-a"))).rejects.toThrow("LOTE ABORTADO");
    expect(await fingerprint()).toEqual(after);
  });

  it("lote B aplica com o teto ativo e a hidratação existente segue funcionando", async () => {
    await expect(db.exec(await batch("lote-c-reversao"))).rejects.toThrow();
    await db.exec(await batch("lote-b"));
    expect(await probe("b")).toContain("meta_acima_do_teto_negada");
    // Grants de hidratação concedidos depois do lote A continuam válidos.
    for (const action of ["read", "create", "write"])
      await db.query(
        "INSERT INTO public.tm_membership_grants(membership_id,resource,action) VALUES($1,'hydration_records',$2)",
        [member, action],
      );
    await as("authenticated", patientUser);
    const save = (goal: number) =>
      db.query("SELECT public.tm_save_own_hydration_preferences($1,$2::jsonb)", [
        clinic,
        JSON.stringify({
          sourceRequestId: randomUUID(),
          expectedRevision: 0,
          settings: {
            dailyGoalMl: goal,
            timeZone: "UTC",
            remindersEnabled: false,
            reminderTimes: [],
          },
        }),
      ]);
    await expect(save(6000)).rejects.toMatchObject({ code: "22023" });
    // Hidratação já existente continua funcionando depois dos lotes A e B.
    const record = await db.query<{ v: { record: { volumeMl: number } } }>(
      "SELECT public.tm_mutate_own_hydration_record($1,$2::jsonb) AS v",
      [
        clinic,
        JSON.stringify({
          kind: "create",
          recordId: randomUUID(),
          sourceRequestId: randomUUID(),
          expectedRevision: 0,
          document: { volumeMl: 6000, occurredAt: "2026-12-16T12:00:00Z" },
        }),
      ],
    );
    expect(record.rows[0]!.v.record.volumeMl).toBe(6000);
    await db.exec("RESET ROLE");
  });

  it("aplica o lote C; só Super ADM cria versão; nada é ativado automaticamente", async () => {
    await db.exec(await batch("lote-c"));
    expect(await probe("c")).toContain("politica_rascunho_super_adm");
    await db.exec("BEGIN");
    await as("authenticated", superAdmin);
    const created = await db.query<{ r: { state: string } }>(
      "SELECT public.tm_create_journey_scoring_policy($1,$2::jsonb,true,true,$3,'provisional') AS r",
      [
        "jornada-v1.0",
        JSON.stringify({
          sleep: 20,
          activity: 20,
          nutrition: 20,
          medication: 15,
          hydration: 10,
          emotion: 10,
          check_in: 2.5,
          protocol: 2.5,
        }),
        "Simulacao de homologacao",
      ],
    );
    expect(created.rows[0]!.r.state).toBe("draft");
    await db.exec("ROLLBACK");
    await db.exec("RESET ROLE");
  });

  it("anon não ganhou acesso a nada novo e sandbox_exec segue o padrão das tabelas existentes", async () => {
    const leaks = await db.query<{ name: string }>(`
      SELECT c.relname AS name FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','S')
        AND (has_table_privilege('anon',c.oid,'SELECT') OR has_table_privilege('anon',c.oid,'INSERT'))
      UNION ALL
      SELECT p.proname FROM pg_proc p WHERE p.pronamespace='public'::regnamespace
        AND has_function_privilege('anon',p.oid,'EXECUTE')
        AND p.proname NOT IN ('tm_valid_branding_texture','tm_valid_custom_texture_item')`);
    expect(leaks.rows).toEqual([]);
  });

  it("reversão C → B → A devolve exatamente o estado anterior", async () => {
    await expect(db.exec(await batch("lote-a-reversao"))).rejects.toThrow("LOTE ABORTADO");
    await db.exec(await batch("lote-c-reversao"));
    await db.exec(await batch("lote-b-reversao"));
    await db.exec("DELETE FROM public.tm_membership_grants");
    await db.exec(await batch("lote-a-reversao"));
    expect(await fingerprint()).toEqual(before);
  });
});
