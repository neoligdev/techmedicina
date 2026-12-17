// @vitest-environment node
// Processamento real da JORNADA sobre o banco: estado do Cloud (lotes A/B/C) + locais 027/029/053.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import {
  type JourneyStoreTransport,
  runJourneyProcessing,
} from "../lib/journey/journey-processing.server";

const MIGRATIONS = [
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
  "041_own_hydration_records.sql",
  "042_own_hydration_list.sql",
  "044_own_hydration_receipt.sql",
];
const BATCHES = ["lote-a", "lote-b", "lote-c"];
const LOCAL = [
  "027_journey_own_self_report_history.sql",
  "029_journey_own_self_report_status.sql",
  "053_journey_declared_outcome.sql",
];

describe("JORNADA — processamento real a partir de registros persistidos", () => {
  let db: PGlite;
  const superAdmin = randomUUID(),
    clinic = randomUUID(),
    otherClinic = randomUUID();
  const today = new Date().toISOString().slice(0, 10);
  const daysAgo = (n: number, hour = 12) => {
    const d = new Date(`${today}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - n);
    d.setUTCHours(hour);
    // Evento nunca no futuro (occurred_at <= received_at).
    const latest = Date.now() - 60_000;
    return new Date(Math.min(d.getTime(), latest)).toISOString();
  };

  async function asRole(role: "authenticated" | "service_role", uid = "") {
    await db.exec("RESET ROLE");
    await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [uid]);
    await db.query("SELECT set_config('request.jwt.claims',$1,false)", [JSON.stringify({ role })]);
    await db.exec(`SET ROLE ${role}`);
  }
  async function asOwner() {
    await db.exec("RESET ROLE");
    await db.query("SELECT set_config('request.jwt.claim.sub','',false)");
    await db.query("SELECT set_config('request.jwt.claims','',false)");
  }

  const pgError = (error: unknown) => ({ code: (error as { code?: string }).code ?? "XX000" });
  const transport: JourneyStoreTransport = {
    async rpc(name, args) {
      await asRole("service_role");
      const keys = Object.keys(args);
      const call = keys.map((key, index) => `${key} => $${index + 1}`).join(",");
      try {
        const result = await db.query<{ r: unknown }>(
          `SELECT to_jsonb(public.${name}(${call})) AS r`,
          keys.map((key) => {
            const value = args[key];
            return value !== null && typeof value === "object" ? JSON.stringify(value) : value;
          }),
        );
        return { data: result.rows[0]!.r, error: null };
      } catch (error) {
        return { data: null, error: pgError(error) };
      } finally {
        await asOwner();
      }
    },
    async select(table, query) {
      await asRole("service_role");
      const params: unknown[] = [query.clinicId, query.patientId];
      let where = "clinic_id=$1 AND patient_id=$2";
      if (query.occurredFrom) where += ` AND occurred_at>=$${params.push(query.occurredFrom)}`;
      if (query.occurredBefore) where += ` AND occurred_at<$${params.push(query.occurredBefore)}`;
      try {
        const result = await db.query<{ r: unknown }>(
          `SELECT to_jsonb(t) AS r FROM public.${table} t WHERE ${where} LIMIT ${query.limit}`,
          params,
        );
        return { data: result.rows.map((row) => row.r), error: null };
      } catch (error) {
        return { data: null, error: pgError(error) };
      } finally {
        await asOwner();
      }
    },
  };

  async function seedPatient(enabled: boolean, clinicId = clinic) {
    const patient = randomUUID(),
      user = randomUUID();
    await db.query(
      "INSERT INTO public.tm_patients(id,clinic_id,user_id,is_active) VALUES($1,$2,$3,true)",
      [patient, clinicId, user],
    );
    await db.query(
      "INSERT INTO public.tm_journey_preferences(clinic_id,patient_id,patient_user_id,is_enabled) VALUES($1,$2,$3,$4)",
      [clinicId, patient, user, enabled],
    );
    return { patient, user };
  }
  async function seedGoal(
    p: { patient: string; user: string },
    kind: string,
    clinicId = clinic,
  ): Promise<string> {
    const id = randomUUID();
    await db.query(
      "INSERT INTO public.tm_journey_goals(id,clinic_id,patient_id,patient_user_id,version,policy_version_id,kind,cadence,status,effective_from) VALUES($1,$2,$3,$4,1,$1,$5,'daily','eligible',$6)",
      [id, clinicId, p.patient, p.user, kind, daysAgo(20)],
    );
    return id;
  }
  async function seedEvent(
    p: { patient: string; user: string },
    goal: string,
    occurredAt: string,
    outcome: "done" | "not_done" = "done",
  ) {
    await db.query(
      "INSERT INTO public.tm_journey_events(clinic_id,patient_id,goal_id,source_event_id,source,actor_user_id,goal_version,policy_version_id,occurred_at,outcome) VALUES($1,$2,$3,$4,'self_report',$5,1,$3,$6,$7)",
      [clinic, p.patient, goal, randomUUID(), p.user, occurredAt, outcome],
    );
  }
  const run = (patientId: string) =>
    runJourneyProcessing(
      {
        clinicId: clinic,
        patientId,
        targetDate: today,
        timeZone: "UTC",
        evaluatedAt: new Date().toISOString(),
        triggeredBy: superAdmin,
      },
      transport,
    );
  const count = async (table: string, patient: string) =>
    Number(
      (
        await db.query<{ n: number }>(
          `SELECT count(*)::int AS n FROM public.${table} WHERE patient_id=$1`,
          [patient],
        )
      ).rows[0]!.n,
    );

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
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE,SELECT,UPDATE ON SEQUENCES TO anon,authenticated,service_role;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon,authenticated,service_role;
    `);
    for (const file of MIGRATIONS)
      await db.exec(
        await readFile(new URL(`../../database/migrations/${file}`, import.meta.url), "utf8"),
      );
    for (const name of BATCHES)
      await db.exec(
        await readFile(
          new URL(`../../database/cloud-batches/${name}.sql`, import.meta.url),
          "utf8",
        ),
      );
    for (const file of LOCAL)
      await db.exec(
        await readFile(new URL(`../../database/migrations/${file}`, import.meta.url), "utf8"),
      );
    await db.query(
      "INSERT INTO public.tm_platform_operators(user_id,role,is_active) VALUES($1,'super_admin',true)",
      [superAdmin],
    );
    await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [superAdmin]);
    await db.query(
      "INSERT INTO public.tm_clinics(id,name,is_active) VALUES($1,'Clinica sintetica A',true),($2,'Clinica sintetica B',true)",
      [clinic, otherClinic],
    );
    await asOwner();
  }, 60000);
  afterAll(async () => {
    await db?.close();
  });

  it("sem política ativa nada é calculado nem gravado", async () => {
    const p = await seedPatient(true);
    const goal = await seedGoal(p, "activity");
    await seedEvent(p, goal, daysAgo(1));
    await expect(run(p.patient)).resolves.toEqual({ outcome: "no_active_policy" });
    expect(await count("tm_patient_shield_states", p.patient)).toBe(0);
  });

  it("ativação explícita pelo Super ADM; paciente sem participação não é processado", async () => {
    await asRole("authenticated", superAdmin);
    await db.query(
      "SELECT public.tm_create_journey_scoring_policy('jornada-v1.0',$1::jsonb,true,true,'Matriz inicial provisória do proprietário','provisional')",
      [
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
      ],
    );
    await db.query(
      "SELECT public.tm_activate_journey_scoring_policy('jornada-v1.0','Ativação para homologação sintética')",
    );
    await asOwner();
    const p = await seedPatient(false);
    await seedGoal(p, "activity");
    await expect(run(p.patient)).resolves.toEqual({ outcome: "not_participating" });
  });

  it("calcula a partir dos eventos persistidos, grava pela RPC auditada e reprocessa sem duplicar", async () => {
    const p = await seedPatient(true);
    const activity = await seedGoal(p, "activity");
    const medication = await seedGoal(p, "medication");
    for (let day = 0; day < 7; day++) await seedEvent(p, activity, daysAgo(day, 10));
    const first = await run(p.patient);
    expect(first.outcome).toBe("evaluated");
    if (first.outcome !== "evaluated") return;
    expect(first.rulesVersion).toBe("jornada-v1.0");
    expect(first.excludedGoalIds).toEqual([medication]);
    expect(first.dailyScores.every((score) => score.score === 100)).toBe(true);
    expect(first.shield.state.activeShield).toBe("plenitude");
    const state = (
      await db.query<{ reason: string; rules_version: string; active_shield: string }>(
        "SELECT reason,rules_version,active_shield FROM public.tm_patient_shield_states WHERE patient_id=$1",
        [p.patient],
      )
    ).rows[0]!;
    expect(state.active_shield).toBe("plenitude");
    expect(state.reason).toContain("política JORNADA jornada-v1.0");
    expect(await count("tm_shield_history_events", p.patient)).toBe(1);
    expect(await count("tm_shield_transition_audit", p.patient)).toBe(1);

    const again = await run(p.patient);
    expect(again.outcome).toBe("evaluated");
    expect(await count("tm_shield_history_events", p.patient)).toBe(1);
    expect(await count("tm_shield_transition_audit", p.patient)).toBe(2);
  });

  it("'Não realizei' conta como dia avaliado com zero; ausência não gera escudo", async () => {
    const declared = await seedPatient(true);
    const goal = await seedGoal(declared, "sleep");
    await seedEvent(declared, goal, daysAgo(0, 9), "not_done");
    const result = await run(declared.patient);
    expect(result.outcome).toBe("evaluated");
    if (result.outcome === "evaluated") {
      const last = result.dailyScores.at(-1)!;
      expect(last.status).toBe("evaluated");
      expect(last.score).toBe(0);
      expect(result.dailyScores.slice(0, 6).every((day) => day.status !== "evaluated")).toBe(true);
    }

    const silent = await seedPatient(true);
    await seedGoal(silent, "sleep");
    const none = await run(silent.patient);
    expect(none.outcome).toBe("insufficient_data");
    expect(await count("tm_patient_shield_states", silent.patient)).toBe(0);
  });

  it("linha de outra clínica devolvida pela leitura aborta o processamento", async () => {
    const p = await seedPatient(true);
    await seedGoal(p, "activity");
    const leaky: JourneyStoreTransport = {
      rpc: transport.rpc,
      async select(table, query) {
        const result = await transport.select(table, query);
        if (table !== "tm_journey_goals" || !result.data?.length) return result;
        return {
          data: [{ ...(result.data[0] as object), clinic_id: otherClinic }],
          error: null,
        };
      },
    };
    await expect(
      runJourneyProcessing(
        {
          clinicId: clinic,
          patientId: p.patient,
          targetDate: today,
          timeZone: "UTC",
          evaluatedAt: new Date().toISOString(),
          triggeredBy: superAdmin,
        },
        leaky,
      ),
    ).rejects.toThrow("outside requested clinic/patient scope");
    expect(await count("tm_patient_shield_states", p.patient)).toBe(0);
  });

  it("clientes autenticados não gravam transição nem leem a política ativa", async () => {
    await asRole("authenticated", superAdmin);
    await expect(
      db.query("SELECT public.tm_get_active_journey_scoring_policy()"),
    ).rejects.toMatchObject({
      code: "42501",
    });
    await asOwner();
  });
});
