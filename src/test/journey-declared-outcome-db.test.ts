// @vitest-environment node
// 053: registro declarado "Realizei" / "Não realizei" (local, não aplicado no Cloud).
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { beforeAll, afterAll, it, expect } from "vitest";
let db: PGlite;
const clinic = "00000000-0000-4000-8000-000000000001",
  patient = "00000000-0000-4000-8000-000000000002",
  user = "00000000-0000-4000-8000-000000000003",
  goal = "00000000-0000-4000-8000-000000000004",
  event = "00000000-0000-4000-8000-000000000005",
  doctor = "00000000-0000-4000-8000-000000000006",
  other = "00000000-0000-4000-8000-000000000007";
let occurred: string;
async function as(uid: string) {
  await db.exec("RESET ROLE");
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [uid]);
  await db.exec("SET ROLE authenticated");
}
beforeAll(async () => {
  db = new PGlite();
  await db.exec(
    "CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE SCHEMA auth; CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; GRANT USAGE ON SCHEMA auth TO anon,authenticated; GRANT EXECUTE ON FUNCTION auth.uid() TO anon,authenticated;",
  );
  for (const file of [
    "001_tenant_foundation.sql",
    "008_journey_participation.sql",
    "009_journey_preferences.sql",
    "010_journey_goal_pause.sql",
    "011_journey_goal_read.sql",
    "012_journey_self_report_host_scope.sql",
    "027_journey_own_self_report_history.sql",
    "029_journey_own_self_report_status.sql",
    "053_journey_declared_outcome.sql",
  ])
    await db.exec(
      await readFile(new URL(`../../database/migrations/${file}`, import.meta.url), "utf8"),
    );
  await db.query("INSERT INTO public.tm_clinics(id,name,is_active) VALUES($1,'QA',true)", [clinic]);
  await db.query(
    "INSERT INTO public.tm_patients(id,clinic_id,user_id,is_active) VALUES($1,$2,$3,true)",
    [patient, clinic, user],
  );
  await db.query(
    "INSERT INTO public.tm_memberships(id,clinic_id,user_id,role,is_active,patient_id) VALUES($1,$2,$3,'paciente',true,$4)",
    [user, clinic, user, patient],
  );
  await db.query(
    "INSERT INTO public.tm_memberships(id,clinic_id,user_id,role,is_active,medical_identity_verified) VALUES($1,$2,$1,'medico',true,true)",
    [doctor, clinic],
  );
  await db.query(
    "INSERT INTO public.tm_membership_grants VALUES($1,'journey_events','create'),($1,'journey_events','read'),($1,'journey_goals','read'),($2,'journey_events','read'),($2,'journey_goals','read')",
    [user, doctor],
  );
  await db.query(
    "INSERT INTO public.tm_journey_goals(id,clinic_id,patient_id,patient_user_id,version,policy_version_id,kind,cadence,status,effective_from) VALUES($1,$2,$3,$4,1,$1,'hydration','daily','eligible',now()-interval '1 day')",
    [goal, clinic, patient, user],
  );
  await db.query(
    "INSERT INTO public.tm_journey_preferences(clinic_id,patient_id,patient_user_id,is_enabled) VALUES($1,$2,$3,true)",
    [clinic, patient, user],
  );
  occurred = (
    await db.query<{ at: string }>(
      "SELECT to_char(now()-interval '1 minute','YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"') AS at",
    )
  ).rows[0]!.at;
}, 30000);
afterAll(async () => {
  await db?.close();
});

const e2 = "00000000-0000-4000-8000-000000000008",
  e3 = "00000000-0000-4000-8000-000000000009";
const submit = (sid: string, outcome: string | null, clinicId = clinic) =>
  db.query<{ event: { outcome: string; id: string } }>(
    "SELECT public.tm_submit_journey_self_report_outcome_for_clinic($1,$2,$3,$4,$5) AS event",
    [clinicId, goal, sid, occurred, outcome],
  );

it("linhas antigas e o RPC 012 continuam como 'Realizei'", async () => {
  await as(user);
  const legacy = await db.query<{ event: { outcome: string } }>(
    "SELECT public.tm_submit_journey_self_report_for_clinic($1,$2,$3,$4) AS event",
    [clinic, goal, event, occurred],
  );
  expect(legacy.rows[0]!.event.outcome).toBe("done");
});

it("grava 'Não realizei' com idempotência e rejeita troca de desfecho na mesma chave", async () => {
  await as(user);
  const first = await submit(e2, "not_done");
  expect(first.rows[0]!.event.outcome).toBe("not_done");
  const replay = await submit(e2, "not_done");
  expect(replay.rows[0]!.event.id).toBe(first.rows[0]!.event.id);
  await expect(submit(e2, "done")).rejects.toMatchObject({ code: "23505" });
  await expect(submit(e3, "unknown")).rejects.toMatchObject({ code: "22023" });
  await expect(submit(e3, null)).rejects.toMatchObject({ code: "22023" });
  await expect(submit(e3, "done", doctor)).rejects.toMatchObject({ code: "42501" });
  const status = await db.query<{ r: { event: { outcome: string } } }>(
    "SELECT public.tm_get_own_journey_self_report($1,$2) AS r",
    [clinic, e2],
  );
  expect(status.rows[0]!.r.event.outcome).toBe("not_done");
  const history = await db.query<{ r: { events: { outcome: string }[] } }>(
    "SELECT public.tm_get_own_journey_self_reports($1,NULL,25) AS r",
    [clinic],
  );
  expect(history.rows[0]!.r.events.map((item) => item.outcome).sort()).toEqual([
    "done",
    "not_done",
  ]);
});

it("função interna sem escopo não é executável por clientes", async () => {
  await as(user);
  await expect(
    db.query("SELECT public.tm_submit_journey_self_report_outcome($1,$2,$3,'done')", [
      goal,
      e3,
      occurred,
    ]),
  ).rejects.toMatchObject({ code: "42501" });
  await db.exec("RESET ROLE");
  await db.exec("SET ROLE anon");
  await expect(
    db.query("SELECT public.tm_submit_journey_self_report_outcome_for_clinic($1,$2,$3,$4,'done')", [
      clinic,
      goal,
      e3,
      occurred,
    ]),
  ).rejects.toMatchObject({ code: "42501" });
  await db.exec("RESET ROLE");
  await expect(
    db.query(
      "INSERT INTO public.tm_journey_events(clinic_id,patient_id,goal_id,source_event_id,source,actor_user_id,goal_version,policy_version_id,occurred_at,outcome) VALUES($1,$2,$3,$4,'self_report',$5,1,$3,now(),'skipped')",
      [clinic, patient, goal, e3, user],
    ),
  ).rejects.toMatchObject({ code: "23514" });
});
