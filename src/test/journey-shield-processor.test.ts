// @vitest-environment node
import { describe, expect, it } from "vitest";
import { InMemoryShieldRepository } from "@/features/journey/shield-repository";
import {
  JourneyScopeError,
  journeyWindowDates,
  processJourneyShieldWindow,
  type JourneyShieldProcessorInput,
} from "@/lib/journey/shield-processor.server";

const clinic = "10000000-0000-4000-8000-000000000001";
const otherClinic = "10000000-0000-4000-8000-000000000002";
const patient = "20000000-0000-4000-8000-000000000001";
const worker = "30000000-0000-4000-8000-0000000000aa";
const hydrationGoal = "40000000-0000-4000-8000-000000000001";
const sleepGoal = "40000000-0000-4000-8000-000000000002";
// Pesos fictícios de teste: não representam política aprovada.
const policy = {
  rulesVersion: "test-policy-1",
  weights: {
    hydration: 1,
    nutrition: 1,
    sleep: 3,
    emotion: 1,
    medication: 1,
    activity: 1,
    check_in: 1,
    protocol: 1,
  },
};
const goals = [
  {
    id: hydrationGoal,
    clinicId: clinic,
    patientId: patient,
    kind: "hydration" as const,
    effectiveFrom: "2026-01-01T00:00:00.000Z",
  },
  {
    id: sleepGoal,
    clinicId: clinic,
    patientId: patient,
    kind: "sleep" as const,
    effectiveFrom: "2026-01-01T00:00:00.000Z",
  },
];
let sequence = 0;
function event(goalId: string, occurredAt: string, clinicId = clinic) {
  sequence += 1;
  return {
    clinicId,
    patientId: patient,
    goalId,
    sourceEventId: `50000000-0000-4000-8000-${String(sequence).padStart(12, "0")}`,
    source: "self_report" as const,
    occurredAt,
  };
}
function input(overrides: Partial<JourneyShieldProcessorInput> = {}): JourneyShieldProcessorInput {
  return {
    clinicId: clinic,
    patientId: patient,
    targetDate: "2026-12-14",
    timeZone: "America/Sao_Paulo",
    evaluatedAt: "2026-12-15T03:30:00.000Z",
    goals,
    events: [],
    policy,
    requesterUserId: worker,
    ...overrides,
  };
}

describe("Processador JORNADA → ESCUDOS (local)", () => {
  it("monta a janela de sete datas civis terminando na data alvo, inclusive na virada do ano", () => {
    expect(journeyWindowDates("2027-01-02")).toEqual([
      "2026-12-27",
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
    expect(() => journeyWindowDates("2026-02-30")).toThrow();
  });

  it("usa somente os pesos da política explícita e associa a versão das regras", async () => {
    const events = journeyWindowDates("2026-12-14").map((day) =>
      // 12h em São Paulo: mesmo dia civil local.
      event(sleepGoal, `${day}T15:00:00.000Z`),
    );
    const result = await processJourneyShieldWindow(
      input({ events }),
      new InMemoryShieldRepository(),
    );
    expect(result.rulesVersion).toBe("test-policy-1");
    expect(result.dailyScores).toHaveLength(7);
    // Sono (peso 3) cumprido, hidratação (peso 1) não: 3/4 = 75, nunca os pesos padrão (15/25 = 60).
    for (const day of result.dailyScores) expect(day.score).toBe(75);
    expect(result.shield.state.activeShield).toBe("equilibrio");
    expect(result.shield.state.isProvisional).toBe(false);
  });

  it("atribui eventos ao dia civil do fuso informado, não ao dia UTC", async () => {
    // 01:30 UTC de 15/12 ainda é 14/12 em São Paulo.
    const result = await processJourneyShieldWindow(
      input({ events: [event(hydrationGoal, "2026-12-15T01:30:00.000Z")] }),
      new InMemoryShieldRepository(),
    );
    const last = result.dailyScores.at(-1);
    expect(last?.evaluatedDate).toBe("2026-12-14");
    expect(last?.score).toBe(25);
  });

  it("sem metas elegíveis os dias ficam não avaliáveis, sem virar zero", async () => {
    const result = await processJourneyShieldWindow(
      input({ goals: [], events: [] }),
      new InMemoryShieldRepository(),
    );
    expect(result.dailyScores.every((day) => day.status === "not_evaluable")).toBe(true);
    expect(result.dailyScores.every((day) => day.score === null)).toBe(true);
    expect(result.shield.state.evaluableDaysCount).toBe(0);
    expect(result.shield.state.scoreAverage ?? null).toBeNull();
  });

  it("recusa política incompleta em vez de completar com pesos padrão", async () => {
    const partial = { rulesVersion: "x", weights: { hydration: 1, sleep: 1 } };
    await expect(
      processJourneyShieldWindow(
        input({ policy: partial as unknown as JourneyShieldProcessorInput["policy"] }),
        new InMemoryShieldRepository(),
      ),
    ).rejects.toThrow();
  });

  it("recusa por inteiro entrada de outra clínica sem gravar nada", async () => {
    const repository = new InMemoryShieldRepository();
    await expect(
      processJourneyShieldWindow(
        input({ events: [event(hydrationGoal, "2026-12-14T15:00:00.000Z", otherClinic)] }),
        repository,
      ),
    ).rejects.toBeInstanceOf(JourneyScopeError);
    expect(await repository.getState(clinic, patient)).toBeNull();
    expect(await repository.getHistory(clinic, patient)).toEqual([]);
  });

  it("recusa evento de meta desconhecida, fuso inválido e data inexistente", async () => {
    const repository = new InMemoryShieldRepository();
    const unknownGoal = "40000000-0000-4000-8000-000000000099";
    await expect(
      processJourneyShieldWindow(
        input({ events: [event(unknownGoal, "2026-12-14T15:00:00.000Z")] }),
        repository,
      ),
    ).rejects.toThrow("Event references a goal");
    await expect(
      processJourneyShieldWindow(input({ timeZone: "Mars/Olympus" }), repository),
    ).rejects.toThrow();
    await expect(
      processJourneyShieldWindow(input({ targetDate: "2026-13-01" }), repository),
    ).rejects.toThrow();
    expect(await repository.getState(clinic, patient)).toBeNull();
  });

  it("reprocessar a mesma janela é idempotente no histórico", async () => {
    const repository = new InMemoryShieldRepository();
    const events = journeyWindowDates("2026-12-14").map((day) =>
      event(sleepGoal, `${day}T15:00:00.000Z`),
    );
    await processJourneyShieldWindow(input({ events }), repository);
    const first = await repository.getHistory(clinic, patient);
    await processJourneyShieldWindow(input({ events }), repository);
    expect(await repository.getHistory(clinic, patient)).toEqual(first);
  });
});
