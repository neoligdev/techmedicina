// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { JOURNEY_POLICY_V1_0, journeyPolicyFromRecord } from "@/lib/journey/journey-policy";

const superAdmin = "30000000-0000-4000-8000-0000000000a1";
const inactiveAdmin = "30000000-0000-4000-8000-0000000000a2";
const doctor = "30000000-0000-4000-8000-0000000000d1";
const reason = "Matriz inicial do proprietário, provisória";
const create = (version: string, weights: unknown = JOURNEY_POLICY_V1_0.weights) => [
  version,
  JSON.stringify(weights),
  true,
  true,
  reason,
  "provisional",
];
const createSql = "SELECT public.tm_create_journey_scoring_policy($1,$2::jsonb,$3,$4,$5,$6) AS r";

describe("Migração 052 — políticas da JORNADA versionadas pelo Super ADM", () => {
  let db: PGlite;
  async function as(role: "service" | "user", uid?: string) {
    await db.exec("RESET ROLE");
    await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [uid ?? ""]);
    await db.query("SELECT set_config('request.jwt.claim.role','',false)");
    await db.query("SELECT set_config('request.jwt.claims',$1,false)", [
      JSON.stringify({ role: role === "service" ? "service_role" : "authenticated" }),
    ]);
    await db.exec(role === "service" ? "SET ROLE service_role" : "SET ROLE authenticated");
  }
  const code = (promise: Promise<unknown>) =>
    promise.then(
      () => "ok",
      (error: { code?: string }) => error.code,
    );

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
    for (const file of [
      "001_tenant_foundation.sql",
      "008_journey_participation.sql",
      "009_journey_preferences.sql",
      "041_own_hydration_records.sql",
      "014_journey_shields.sql",
      "050_shield_transition_hardening.sql",
      "052_journey_scoring_policies.sql",
      "054_journey_policy_audit_read.sql",
    ])
      await db.exec(
        await readFile(new URL(`../../database/migrations/${file}`, import.meta.url), "utf8"),
      );
    await db.query(
      "INSERT INTO public.tm_platform_operators(user_id,role,is_active) VALUES ($1,'super_admin',true),($2,'super_admin',false)",
      [superAdmin, inactiveAdmin],
    );
  }, 30000);
  afterAll(async () => {
    await db?.close();
  });

  it("somente Super ADM ativo cria versões; médico, inativo e anônimo são recusados", async () => {
    await as("user", doctor);
    expect(await code(db.query(createSql, create("x-doctor")))).toBe("42501");
    await as("user", inactiveAdmin);
    expect(await code(db.query(createSql, create("x-inactive")))).toBe("42501");
    await as("user", superAdmin);
    const created = await db.query<{ r: Record<string, unknown> }>(
      createSql,
      create("jornada-v1.0"),
    );
    expect(created.rows[0]!.r).toMatchObject({ rulesVersion: "jornada-v1.0", state: "draft" });
    expect(await code(db.query(createSql, create("jornada-v1.0")))).toBe("23505");
  });

  it("recusa pesos incompletos, extras, não numéricos, zero ou acima de 1000", async () => {
    await as("user", superAdmin);
    const w = JOURNEY_POLICY_V1_0.weights;
    const { sleep: _omit, ...partial } = w;
    for (const bad of [
      partial,
      { ...w, vitality: 10 },
      { ...w, sleep: "20" },
      { ...w, sleep: 0 },
      { ...w, sleep: 1001 },
      [],
    ])
      expect(await code(db.query(createSql, create("x-bad", bad)))).toBe("22023");
    expect(
      await code(
        db.query(createSql, ["Jornada V2", JSON.stringify(w), true, true, reason, "provisional"]),
      ),
    ).toBe("22023");
    expect(
      await code(
        db.query(createSql, ["x-short", JSON.stringify(w), true, true, "curto", "provisional"]),
      ),
    ).toBe("22023");
  });

  it("ativa com motivo, aposenta a anterior de forma atômica e audita cada passo", async () => {
    await as("user", superAdmin);
    expect(
      await code(
        db.query("SELECT public.tm_activate_journey_scoring_policy($1,$2)", ["jornada-v1.0", "x"]),
      ),
    ).toBe("22023");
    await db.query("SELECT public.tm_activate_journey_scoring_policy($1,$2)", [
      "jornada-v1.0",
      reason,
    ]);
    await db.query(createSql, create("jornada-v1.1"));
    await db.query("SELECT public.tm_activate_journey_scoring_policy($1,$2)", [
      "jornada-v1.1",
      reason,
    ]);
    const list = (
      await db.query<{ r: { rulesVersion: string; state: string }[] }>(
        "SELECT public.tm_list_journey_scoring_policies() AS r",
      )
    ).rows[0]!.r;
    expect(list.map((p) => [p.rulesVersion, p.state])).toEqual([
      ["jornada-v1.0", "retired"],
      ["jornada-v1.1", "active"],
    ]);
    // Versão aposentada não volta: exige nova versão.
    expect(
      await code(
        db.query("SELECT public.tm_activate_journey_scoring_policy($1,$2)", [
          "jornada-v1.0",
          reason,
        ]),
      ),
    ).toBe("22023");
    await db.exec("RESET ROLE");
    const audit = await db.query<{ rules_version: string; action: string }>(
      "SELECT rules_version, action FROM public.tm_journey_policy_audit ORDER BY id",
    );
    expect(audit.rows.map((r) => `${r.rules_version}:${r.action}`)).toEqual([
      "jornada-v1.0:create",
      "jornada-v1.0:activate",
      "jornada-v1.1:create",
      "jornada-v1.0:retire",
      "jornada-v1.1:activate",
    ]);
  });

  it("conteúdo e auditoria são imutáveis, inclusive para o dono das tabelas", async () => {
    await db.exec("RESET ROLE");
    for (const sql of [
      "UPDATE public.tm_journey_scoring_policies SET weights = weights || '{\"sleep\":99}'",
      "UPDATE public.tm_journey_scoring_policies SET retired_at = NULL, retired_by = NULL",
      "DELETE FROM public.tm_journey_scoring_policies",
      "TRUNCATE public.tm_journey_scoring_policies CASCADE",
      "UPDATE public.tm_journey_policy_audit SET reason = 'alterado depois'",
      "DELETE FROM public.tm_journey_policy_audit",
      "TRUNCATE public.tm_journey_policy_audit",
    ])
      expect(await code(db.query(sql))).toBe("42501");
  });

  it("navegador não lê tabelas nem a versão vigente; o servidor lê e o contrato valida", async () => {
    await as("user", superAdmin);
    expect(await code(db.query("SELECT * FROM public.tm_journey_scoring_policies"))).toBe("42501");
    expect(await code(db.query("SELECT public.tm_get_active_journey_scoring_policy()"))).toBe(
      "42501",
    );
    await as("user", doctor);
    expect(await code(db.query("SELECT public.tm_list_journey_scoring_policies()"))).toBe("42501");
    await as("service");
    const active = (
      await db.query<{ r: unknown }>("SELECT public.tm_get_active_journey_scoring_policy() AS r")
    ).rows[0]!.r;
    const policy = journeyPolicyFromRecord(active);
    expect(policy).toEqual({ ...JOURNEY_POLICY_V1_0, rulesVersion: "jornada-v1.1" });
    expect(() => journeyPolicyFromRecord({ ...(active as object), state: "retired" })).toThrow();
  });
  it("054: trilha de auditoria legível só pelo Super ADM, mais recente primeiro", async () => {
    await as("user", superAdmin);
    const audit = (
      await db.query<{ r: { action: string; rulesVersion: string; reason: string }[] }>(
        "SELECT public.tm_list_journey_policy_audit(50) AS r",
      )
    ).rows[0]!.r;
    expect(audit.length).toBeGreaterThan(0);
    expect(audit[0]!.action).toBe("activate");
    expect(audit.every((item) => item.reason.length >= 10)).toBe(true);
    expect(await code(db.query("SELECT public.tm_list_journey_policy_audit(0)"))).toBe("22023");
    await as("user", doctor);
    expect(await code(db.query("SELECT public.tm_list_journey_policy_audit(10)"))).toBe("42501");
    await as("service");
    expect(await code(db.query("SELECT public.tm_list_journey_policy_audit(10)"))).toBe("42501");
  });
});
