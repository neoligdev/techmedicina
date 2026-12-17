// @vitest-environment node
import { describe, expect, it } from "vitest";
import { InMemoryShieldRepository } from "@/features/journey/shield-repository";
import { JOURNEY_POLICY_V1_0, totalPolicyWeight } from "@/lib/journey/journey-policy";
import { ADHERENCE_LABELS, summarizeAdherence } from "@/lib/journey/adherence";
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
  splitKindWeight: false,
  absenceAsNoData: false,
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
    expect(result.outcome).toBe("evaluated");
    expect(result.shield?.state.activeShield).toBe("equilibrio");
    expect(result.shield?.state.isProvisional).toBe(false);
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

  it("sem metas elegíveis os dias ficam não avaliáveis e nada é gravado (sem Origem automática)", async () => {
    const repository = new InMemoryShieldRepository();
    const result = await processJourneyShieldWindow(input({ goals: [], events: [] }), repository);
    expect(result.dailyScores.every((day) => day.status === "not_evaluable")).toBe(true);
    expect(result.dailyScores.every((day) => day.score === null)).toBe(true);
    expect(result.dailyScores.every((day) => day.unavailableReason === "no_eligible_goals")).toBe(
      true,
    );
    expect(result.outcome).toBe("insufficient_data");
    expect(result.shield).toBeNull();
    expect(await repository.getState(clinic, patient)).toBeNull();
    expect(await repository.getHistory(clinic, patient)).toEqual([]);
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

describe("JORNADA v1.0 (política provisória do proprietário)", () => {
  const ids = {
    activity: "41000000-0000-4000-8000-000000000001",
    nutrition: "41000000-0000-4000-8000-000000000002",
    nutrition2: "41000000-0000-4000-8000-000000000003",
  };
  const goal = (id: string, kind: "activity" | "nutrition" | "sleep") => ({
    id,
    clinicId: clinic,
    patientId: patient,
    kind,
    effectiveFrom: "2026-01-01T00:00:00.000Z",
  });
  const v1 = (overrides: Partial<JourneyShieldProcessorInput> = {}) =>
    input({ policy: JOURNEY_POLICY_V1_0, ...overrides });
  const everyDay = (goalId: string) =>
    journeyWindowDates("2026-12-14").map((day) => event(goalId, `${day}T15:00:00.000Z`));

  it("soma 100 e usa a matriz sono/atividade/alimentação 20, medicação 15, hidratação/emocional 10, outros 5", () => {
    expect(totalPolicyWeight(JOURNEY_POLICY_V1_0)).toBe(100);
    expect(JOURNEY_POLICY_V1_0.weights).toMatchObject({
      sleep: 20,
      activity: 20,
      nutrition: 20,
      medication: 15,
      hydration: 10,
      emotion: 10,
    });
    expect(JOURNEY_POLICY_V1_0.weights.check_in + JOURNEY_POLICY_V1_0.weights.protocol).toBe(5);
  });

  it("normaliza pelas metas aplicáveis: sem medicação prescrita, 100 continua alcançável", async () => {
    const result = await processJourneyShieldWindow(
      v1({
        goals: [goal(sleepGoal, "sleep"), goal(ids.activity, "activity")],
        events: [...everyDay(sleepGoal), ...everyDay(ids.activity)],
      }),
      new InMemoryShieldRepository(),
    );
    expect(result.rulesVersion).toBe("jornada-v1.0");
    for (const day of result.dailyScores) expect(day.score).toBe(100);
    expect(result.shield?.state.activeShield).toBe("plenitude");
  });

  it("várias metas da mesma categoria dividem o peso, sem multiplicar a categoria", async () => {
    const result = await processJourneyShieldWindow(
      v1({
        goals: [
          goal(ids.nutrition, "nutrition"),
          goal(ids.nutrition2, "nutrition"),
          goal(ids.activity, "activity"),
        ],
        // Atividade cumprida, só uma das duas metas de alimentação cumprida.
        events: [...everyDay(ids.activity), ...everyDay(ids.nutrition)],
      }),
      new InMemoryShieldRepository(),
    );
    // (20 + 10) / (20 + 20) = 75. Sem divisão seria (20 + 20) / 60 = 67.
    for (const day of result.dailyScores) expect(day.score).toBe(75);
  });

  it("dia sem nenhum registro é ausência de dados: não vira zero nem regride o escudo", async () => {
    const repository = new InMemoryShieldRepository();
    const days = journeyWindowDates("2026-12-14");
    const events = days.slice(0, 3).map((day) => event(sleepGoal, `${day}T15:00:00.000Z`));
    const result = await processJourneyShieldWindow(
      v1({ goals: [goal(sleepGoal, "sleep")], events }),
      repository,
    );
    const missing = result.dailyScores.slice(3);
    expect(missing.every((day) => day.status === "not_evaluable")).toBe(true);
    expect(missing.every((day) => day.unavailableReason === "no_records")).toBe(true);
    expect(result.shield?.state.evaluableDaysCount).toBe(3);
    expect(result.shield?.state.isProvisional).toBe(true);
    expect(result.shield?.state.consecutiveLowDays).toBe(0);
  });

  it("ausência seletiva não infla: meta aplicável sem registro conta como não cumprida no dia com registros", async () => {
    const result = await processJourneyShieldWindow(
      v1({
        goals: [goal(sleepGoal, "sleep"), goal(ids.activity, "activity")],
        events: everyDay(sleepGoal),
      }),
      new InMemoryShieldRepository(),
    );
    for (const day of result.dailyScores) expect(day.score).toBe(50);
    expect(result.shield?.state.activeShield).toBe("ritmo");
  });

  it("falha técnica de sincronização fica fora da média, sem pontuação alta ou baixa", async () => {
    const days = journeyWindowDates("2026-12-14");
    const result = await processJourneyShieldWindow(
      v1({
        goals: [goal(sleepGoal, "sleep")],
        events: everyDay(sleepGoal),
        syncFailureDates: days.slice(6),
      }),
      new InMemoryShieldRepository(),
    );
    const last = result.dailyScores.at(-1);
    expect(last?.status).toBe("not_evaluable");
    expect(last?.unavailableReason).toBe("sync_failure");
    expect(result.shield?.state.evaluableDaysCount).toBe(6);
  });

  it("sem nenhum registro na janela não cria escudo inicial", async () => {
    const repository = new InMemoryShieldRepository();
    const result = await processJourneyShieldWindow(
      v1({ goals: [goal(sleepGoal, "sleep")], events: [] }),
      repository,
    );
    expect(result.outcome).toBe("insufficient_data");
    expect(await repository.getState(clinic, patient)).toBeNull();
  });

  it("recusa versão de política com formato inválido", async () => {
    await expect(
      processJourneyShieldWindow(
        v1({ policy: { ...JOURNEY_POLICY_V1_0, rulesVersion: "Jornada V1!" } }),
        new InMemoryShieldRepository(),
      ),
    ).rejects.toThrow();
  });
});

describe("JORNADA v1.0 — protocolo e adesão declarada", () => {
  const ids = {
    checkIn: "42000000-0000-4000-8000-000000000001",
    protocol: "42000000-0000-4000-8000-000000000002",
    activity: "42000000-0000-4000-8000-000000000003",
  };
  const goal = (id: string, kind: "check_in" | "protocol" | "activity") => ({
    id,
    clinicId: clinic,
    patientId: patient,
    kind,
    effectiveFrom: "2026-01-01T00:00:00.000Z",
  });
  const days = journeyWindowDates("2026-12-14");
  const mark = (goalId: string, outcome: "done" | "not_done" = "done") =>
    days.map((day) => ({ ...event(goalId, `${day}T15:00:00.000Z`), outcome }));
  const run = (goals: ReturnType<typeof goal>[], events: ReturnType<typeof mark>) =>
    processJourneyShieldWindow(
      input({ policy: JOURNEY_POLICY_V1_0, goals, events }),
      new InMemoryShieldRepository(),
    );

  it("sem protocolo vinculado, o peso de protocolo sai do denominador e 100 continua alcançável", async () => {
    const result = await run([goal(ids.checkIn, "check_in")], mark(ids.checkIn));
    for (const day of result.dailyScores) expect(day.score).toBe(100);
    expect(result.dailyScores[0]!.breakdown.map((b) => b.kind)).toEqual(["check_in"]);
  });

  it("com protocolo vinculado e não informado, ele conta no denominador sem virar não adesão", async () => {
    const result = await run(
      [goal(ids.checkIn, "check_in"), goal(ids.protocol, "protocol")],
      mark(ids.checkIn),
    );
    for (const day of result.dailyScores) expect(day.score).toBe(50);
    const summary = summarizeAdherence(result.dailyScores);
    expect(summary.find((s) => s.goalId === ids.protocol)!.days).toMatchObject({
      unknown: 7,
      declared_not_done: 0,
    });
  });

  it("'Não realizei' é participação: o dia é avaliável, a meta não pontua e fica como não adesão declarada", async () => {
    const result = await run([goal(ids.activity, "activity")], mark(ids.activity, "not_done"));
    for (const day of result.dailyScores) {
      expect(day.status).toBe("evaluated");
      expect(day.score).toBe(0);
      expect(day.breakdown[0]!.adherence).toBe("declared_not_done");
    }
    expect(result.outcome).toBe("evaluated");
    const summary = summarizeAdherence(result.dailyScores)[0]!;
    expect(summary.days.declared_not_done).toBe(7);
    expect(ADHERENCE_LABELS.unknown).toBe("Não informado");
  });

  it("'Realizei' prevalece sobre 'Não realizei' no mesmo dia (correção do paciente)", async () => {
    const result = await run(
      [goal(ids.activity, "activity")],
      [...mark(ids.activity, "not_done"), ...mark(ids.activity, "done")],
    );
    for (const day of result.dailyScores) expect(day.score).toBe(100);
  });

  it("falha de sincronização aparece como tal no resumo, não como não informado", async () => {
    const result = await processJourneyShieldWindow(
      input({
        policy: JOURNEY_POLICY_V1_0,
        goals: [goal(ids.activity, "activity")],
        events: mark(ids.activity),
        syncFailureDates: days.slice(6),
      }),
      new InMemoryShieldRepository(),
    );
    const summary = summarizeAdherence(result.dailyScores)[0]!;
    expect(summary.days).toMatchObject({ confirmed: 6, sync_failure: 1, unknown: 0 });
  });
});
