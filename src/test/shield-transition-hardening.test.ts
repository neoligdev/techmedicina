// @vitest-environment node
import { beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";

const clinicA = "10000000-0000-4000-8000-000000000001";
const clinicB = "10000000-0000-4000-8000-000000000002";
const patientA = "20000000-0000-4000-8000-000000000001";
const patientB = "20000000-0000-4000-8000-000000000002";
const userPatientA = "30000000-0000-4000-8000-000000000001";
const userPatientB = "30000000-0000-4000-8000-000000000002";
const userDoctorA = "30000000-0000-4000-8000-000000000010";
const signature =
  "public.tm_save_patient_shield_transition($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)";

type Args = {
  clinic?: string;
  patient?: string;
  active?: string;
  highest?: string;
  provisional?: boolean;
  average?: number | null;
  rounded?: number | null;
  days?: number;
  low?: number;
  date?: string;
  action?: string;
  rules?: string;
  event?: Record<string, unknown> | null;
};
function params(a: Args = {}) {
  const days = a.days ?? 7;
  return [
    a.clinic ?? clinicA,
    a.patient ?? patientA,
    a.active ?? "equilibrio",
    a.highest ?? a.active ?? "equilibrio",
    a.provisional ?? days < 7,
    a.average === undefined ? 80 : a.average,
    a.rounded === undefined ? 80 : a.rounded,
    days,
    a.low ?? 0,
    a.date ?? "2026-12-10",
    a.action ?? "initial",
    "Motor oficial",
    a.rules ?? "jornada-v1.0",
    a.event === undefined ? null : a.event === null ? null : JSON.stringify(a.event),
  ];
}

describe("Migração 050 — gravação de escudos endurecida", () => {
  let db: PGlite;
  async function as(role: "service" | "user", uid?: string) {
    await db.exec("RESET ROLE");
    await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [uid ?? ""]);
    await db.query("SELECT set_config('request.jwt.claim.role','',false)");
    await db.query("SELECT set_config('request.jwt.claims',$1,false)", [
      JSON.stringify(role === "service" ? { role: "service_role" } : { role: "authenticated" }),
    ]);
    await db.exec(role === "service" ? "SET ROLE service_role" : "SET ROLE authenticated");
  }
  const save = (a: Args = {}) => db.query(`SELECT ${signature} AS r`, params(a));

  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
      CREATE SCHEMA auth;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
        SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      GRANT USAGE ON SCHEMA auth TO anon,authenticated,service_role;
      GRANT EXECUTE ON FUNCTION auth.uid() TO anon,authenticated,service_role;
      GRANT USAGE ON SCHEMA public TO anon,authenticated,service_role;
    `);
    // Ordem do Cloud em 16/12/2026: 001–013 e 041 aplicadas; 014 e 050 juntas depois.
    for (const file of [
      "001_tenant_foundation.sql",
      "008_journey_participation.sql",
      "009_journey_preferences.sql",
      "041_own_hydration_records.sql",
      "014_journey_shields.sql",
      "050_shield_transition_hardening.sql",
    ])
      await db.exec(
        await readFile(new URL(`../../database/migrations/${file}`, import.meta.url), "utf8"),
      );
    await db.exec(`
      INSERT INTO public.tm_clinics(id,name,is_active) VALUES('${clinicA}','Clinica A',true),('${clinicB}','Clinica B',true);
      INSERT INTO public.tm_patients(id,clinic_id,user_id,is_active) VALUES
        ('${patientA}','${clinicA}','${userPatientA}',true),('${patientB}','${clinicB}','${userPatientB}',true);
      INSERT INTO public.tm_memberships(id,clinic_id,user_id,role,is_active,patient_id) VALUES
        ('50000000-0000-4000-8000-000000000001','${clinicA}','${userPatientA}','paciente',true,'${patientA}');
      INSERT INTO public.tm_memberships(id,clinic_id,user_id,role,is_active,medical_identity_verified) VALUES
        ('50000000-0000-4000-8000-000000000010','${clinicA}','${userDoctorA}','medico',true,true);
      INSERT INTO public.tm_membership_grants VALUES
        ('50000000-0000-4000-8000-000000000001','journey_shields','read'),
        ('50000000-0000-4000-8000-000000000001','hydration_records','read'),
        ('50000000-0000-4000-8000-000000000010','journey_shields','read'),
        ('50000000-0000-4000-8000-000000000010','journey_shields','write');
      GRANT SELECT ON public.tm_patient_shield_states, public.tm_shield_history_events TO service_role;
    `);
  }, 60000);

  it("restaura hydration_records na lista de recursos que a 014 removia", async () => {
    await db.exec("RESET ROLE");
    const def = await db.query<{ d: string }>(
      "SELECT pg_get_constraintdef(oid) AS d FROM pg_constraint WHERE conname='tm_membership_grants_resource_check'",
    );
    expect(def.rows[0]?.d).toContain("hydration_records");
    expect(def.rows[0]?.d).toContain("journey_shields");
  });

  it("médico verificado com grant de escrita e paciente não conseguem atribuir escudos", async () => {
    for (const uid of [userDoctorA, userPatientA]) {
      await as("user", uid);
      await expect(save({ active: "plenitude", average: 99, rounded: 99 })).rejects.toThrow();
    }
    await db.exec("RESET ROLE");
    expect(
      (await db.query("SELECT count(*)::int AS n FROM public.tm_patient_shield_states")).rows[0],
    ).toEqual({ n: 0 });
  });

  it("execução é negada a authenticated e anon pelo catálogo", async () => {
    await db.exec("RESET ROLE");
    const acl = await db.query<{ a: boolean; n: boolean; s: boolean }>(
      `SELECT has_function_privilege('authenticated',p.oid,'EXECUTE') a, has_function_privilege('anon',p.oid,'EXECUTE') n,
       has_function_privilege('service_role',p.oid,'EXECUTE') s FROM pg_proc p WHERE proname='tm_save_patient_shield_transition'`,
    );
    expect(acl.rows).toEqual([{ a: false, n: false, s: true }]);
  });

  it("conta de serviço reconhecida por request.jwt.claims (PostgREST atual)", async () => {
    await as("service");
    const event = {
      id: "60000000-0000-4000-8000-000000000001",
      idempotencyKey: "k-initial",
      action: "initial",
      shield: "equilibrio",
      highestShieldEarned: "equilibrio",
      evaluatedDate: "2026-12-10",
    };
    const result = await save({ event });
    const saved = (result.rows[0] as { r: { state: { rules_version: string } } }).r;
    expect(saved.state.rules_version).toBe("jornada-v1.0");
    // Repetir com a mesma chave é idempotente.
    await save({ event });
    await db.exec("RESET ROLE");
    expect(
      (await db.query("SELECT count(*)::int AS n FROM public.tm_shield_history_events")).rows[0],
    ).toEqual({ n: 1 });
    expect(
      (await db.query("SELECT count(*)::int AS n FROM public.tm_shield_transition_audit")).rows[0],
    ).toEqual({ n: 2 });
  });

  it("não atribui escudo inicial sem avaliação válida", async () => {
    await as("service");
    await expect(
      save({
        patient: patientB,
        clinic: clinicB,
        active: "origem",
        average: null,
        rounded: null,
        days: 0,
      }),
    ).rejects.toThrow("Initial shield requires a valid evaluation");
  });

  it.each([
    ["arredondamento incoerente", { rounded: 70 }],
    ["provisório incoerente com 7 dias", { provisional: true }],
    [
      "maior escudo abaixo do ativo",
      { active: "plenitude", highest: "ritmo", average: 95, rounded: 95 },
    ],
    ["data futura", { date: "2999-01-01" }],
    ["versão de regra vazia", { rules: "" }],
  ] as [string, Args][])("recusa transição inválida: %s", async (_name, args) => {
    await as("service");
    await expect(
      save({ date: "2026-12-11", action: "maintenance", ...args }),
    ).rejects.toMatchObject({
      code: "22023",
    });
  });

  it("recusa paciente de outra clínica, avaliação antiga e redução do maior escudo", async () => {
    await as("service");
    await expect(save({ clinic: clinicA, patient: patientB })).rejects.toThrow(
      "patient not found in clinic",
    );
    await expect(save({ date: "2026-12-01", action: "maintenance" })).rejects.toMatchObject({
      code: "40001",
    });
    await expect(
      save({
        date: "2026-12-12",
        action: "regression",
        active: "ritmo",
        highest: "ritmo",
        average: 40,
        rounded: 40,
      }),
    ).rejects.toThrow("Highest shield cannot decrease");
  });

  it("evento de histórico precisa corresponder à transição e a chave não pode ser reutilizada", async () => {
    await as("service");
    await expect(
      save({
        date: "2026-12-13",
        action: "promotion",
        active: "plenitude",
        highest: "plenitude",
        average: 95,
        rounded: 95,
        event: {
          id: "60000000-0000-4000-8000-000000000002",
          idempotencyKey: "k-p",
          action: "promotion",
          shield: "ritmo",
          highestShieldEarned: "plenitude",
          evaluatedDate: "2026-12-13",
        },
      }),
    ).rejects.toThrow("History event does not match");
    await expect(
      save({
        date: "2026-12-13",
        action: "promotion",
        active: "plenitude",
        highest: "plenitude",
        average: 95,
        rounded: 95,
        event: {
          id: "60000000-0000-4000-8000-000000000003",
          idempotencyKey: "k-initial",
          action: "promotion",
          shield: "plenitude",
          highestShieldEarned: "plenitude",
          evaluatedDate: "2026-12-13",
        },
      }),
    ).rejects.toThrow("History idempotency conflict");
  });

  it("histórico e auditoria não podem ser alterados, apagados ou truncados", async () => {
    await db.exec("RESET ROLE");
    for (const sql of [
      "UPDATE public.tm_shield_history_events SET reason='x'",
      "DELETE FROM public.tm_shield_history_events",
      "TRUNCATE public.tm_shield_history_events",
      "UPDATE public.tm_shield_transition_audit SET rules_version='x'",
      "TRUNCATE public.tm_shield_transition_audit",
    ])
      await expect(db.query(sql)).rejects.toThrow("immutable");
  });

  it("leitura continua restrita à mesma clínica", async () => {
    await as("user", userPatientB);
    await expect(
      db.query("SELECT public.tm_get_patient_shield_overview($1,$2)", [clinicA, patientA]),
    ).rejects.toThrow("Access denied");
    await as("user", userDoctorA);
    const own = await db.query("SELECT public.tm_get_patient_shield_overview($1,$2) AS o", [
      clinicA,
      patientA,
    ]);
    expect((own.rows[0] as { o: { state: unknown } }).o.state).not.toBeNull();
  });
});
