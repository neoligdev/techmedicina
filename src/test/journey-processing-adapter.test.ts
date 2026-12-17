import { expect, it, vi } from "vitest";
import {
  runJourneyProcessing,
  supabaseJourneyStoreTransport,
  type JourneyStoreTransport,
} from "../lib/journey/journey-processing.server";

const clinic = "00000000-0000-4000-8000-000000000001",
  patient = "00000000-0000-4000-8000-000000000002",
  goal = "00000000-0000-4000-8000-000000000003",
  user = "00000000-0000-4000-8000-000000000004";

it("adaptador supabase-js sempre filtra clínica e paciente no servidor", async () => {
  const calls: unknown[][] = [];
  const chain: Record<string, unknown> = {};
  for (const method of ["eq", "gte", "lt"])
    chain[method] = (...args: unknown[]) => {
      calls.push([method, ...args]);
      return chain;
    };
  chain["limit"] = (n: number) => {
    calls.push(["limit", n]);
    return Promise.resolve({ data: [], error: null });
  };
  const client = {
    rpc: vi.fn().mockResolvedValue({ data: null, error: null }),
    from: vi.fn(() => ({ select: () => chain as never })),
  };
  const transport = supabaseJourneyStoreTransport(client as never);
  await transport.select("tm_journey_events", {
    clinicId: clinic,
    patientId: patient,
    occurredFrom: "2026-12-01T00:00:00.000Z",
    occurredBefore: "2026-12-10T00:00:00.000Z",
    limit: 10,
  });
  expect(calls).toEqual([
    ["eq", "clinic_id", clinic],
    ["eq", "patient_id", patient],
    ["gte", "occurred_at", "2026-12-01T00:00:00.000Z"],
    ["lt", "occurred_at", "2026-12-10T00:00:00.000Z"],
    ["limit", 10],
  ]);
  expect(client.from).toHaveBeenCalledWith("tm_journey_events");
});

it("conflito de idempotência na gravação vira 'conflict' sem reescrever histórico", async () => {
  const today = new Date().toISOString().slice(0, 10);
  const policy = {
    rulesVersion: "jornada-v1.0",
    weights: {
      sleep: 20,
      activity: 20,
      nutrition: 20,
      medication: 15,
      hydration: 10,
      emotion: 10,
      check_in: 2.5,
      protocol: 2.5,
    },
    splitKindWeight: true,
    absenceAsNoData: true,
    rationale: "Matriz inicial provisória",
    clinicalStatus: "provisional",
    createdAt: "2026-12-17T00:00:00Z",
    activatedAt: "2026-12-17T00:00:00Z",
    retiredAt: null,
    state: "active",
  };
  const rows: Record<string, unknown[]> = {
    tm_journey_preferences: [{ clinic_id: clinic, patient_id: patient, is_enabled: true }],
    tm_journey_goals: [
      {
        id: goal,
        clinic_id: clinic,
        patient_id: patient,
        version: 1,
        policy_version_id: goal,
        kind: "activity",
        cadence: "daily",
        status: "eligible",
        effective_from: "2026-01-01T00:00:00+00:00",
        expires_at: null,
      },
    ],
    tm_journey_events: [
      {
        id: user,
        clinic_id: clinic,
        patient_id: patient,
        goal_id: goal,
        goal_version: 1,
        policy_version_id: goal,
        source_event_id: user,
        source: "self_report",
        actor_user_id: user,
        occurred_at: new Date(Date.now() - 60_000).toISOString(),
        received_at: new Date().toISOString(),
      },
    ],
    tm_patient_shield_states: [],
    tm_shield_history_events: [],
  };
  const transport: JourneyStoreTransport = {
    rpc: async (name) =>
      name === "tm_get_active_journey_scoring_policy"
        ? { data: policy, error: null }
        : { data: null, error: { code: "40001" } },
    select: async (table) => ({ data: rows[table] ?? [], error: null }),
  };
  await expect(
    runJourneyProcessing(
      {
        clinicId: clinic,
        patientId: patient,
        targetDate: today,
        timeZone: "UTC",
        evaluatedAt: new Date().toISOString(),
        triggeredBy: user,
      },
      transport,
    ),
  ).resolves.toEqual({ outcome: "conflict", rulesVersion: "jornada-v1.0" });
});
