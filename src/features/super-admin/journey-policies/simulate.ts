import type {
  JourneyGoalKind,
  JourneyScoreEvent,
  JourneyScoreGoal,
} from "@/features/journey/contracts";
import type { JourneyScoringPolicy } from "@/lib/journey/journey-policy";
import { calculateDailyJourneyScore } from "@/lib/journey/score-engine";

/**
 * Simulação de perfis sintéticos para o Super ADM comparar pesos antes de criar uma versão.
 * Não usa dados de pacientes e não grava nada.
 */
type Answer = "done" | "not_done" | "unknown";
export type SimulationProfile = {
  id: string;
  label: string;
  missions: Partial<Record<JourneyGoalKind, Answer>>;
};

const ALL_DONE: SimulationProfile["missions"] = {
  sleep: "done",
  activity: "done",
  nutrition: "done",
  medication: "done",
  hydration: "done",
  emotion: "done",
  check_in: "done",
  protocol: "done",
};

export const SIMULATION_PROFILES: SimulationProfile[] = [
  { id: "all", label: "Todas as missões, todas realizadas", missions: ALL_DONE },
  {
    id: "no-protocol",
    label: "Sem protocolo vinculado, demais realizadas",
    missions: Object.fromEntries(Object.entries(ALL_DONE).filter(([kind]) => kind !== "protocol")),
  },
  {
    id: "mixed",
    label: "Sono e atividade realizados, alimentação não realizada, demais não informadas",
    missions: {
      sleep: "done",
      activity: "done",
      nutrition: "not_done",
      medication: "unknown",
      hydration: "unknown",
      emotion: "unknown",
    },
  },
  {
    id: "medication-hydration",
    label: "Só medicação e hidratação: medicação realizada, hidratação não realizada",
    missions: { medication: "done", hydration: "not_done" },
  },
  {
    id: "silent",
    label: "Metas vinculadas e nenhum registro no dia",
    missions: { sleep: "unknown", activity: "unknown", hydration: "unknown" },
  },
];

const CLINIC = "00000000-0000-4000-8000-00000000c11c";
const PATIENT = "00000000-0000-4000-8000-00000000fa71";
const DATE = "2026-12-01";
const id = (index: number) => `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`;

export function simulateProfile(policy: JourneyScoringPolicy, profile: SimulationProfile) {
  const goals: JourneyScoreGoal[] = [];
  const events: JourneyScoreEvent[] = [];
  Object.entries(profile.missions).forEach(([kind, answer], index) => {
    const goalId = id(index + 1);
    goals.push({
      id: goalId,
      clinicId: CLINIC,
      patientId: PATIENT,
      version: 1,
      kind: kind as JourneyGoalKind,
      cadence: "daily",
      status: "eligible",
      prescriptionId: kind === "medication" ? id(900 + index) : null,
      effectiveFrom: "2026-01-01T00:00:00.000Z",
    });
    if (answer !== "unknown")
      events.push({
        clinicId: CLINIC,
        patientId: PATIENT,
        goalId,
        goalVersion: 1,
        sourceEventId: id(100 + index),
        source: "self_report",
        occurredAt: `${DATE}T12:00:00.000Z`,
        outcome: answer,
      });
  });
  return calculateDailyJourneyScore({
    clinicId: CLINIC,
    patientId: PATIENT,
    evaluatedDate: DATE,
    goals,
    events,
    entitlements: { hasSmartband: true },
    options: {
      customWeights: policy.weights,
      splitKindWeight: policy.splitKindWeight,
      absenceAsNoData: policy.absenceAsNoData,
      timeZone: "UTC",
      evaluatedAt: `${DATE}T23:00:00.000Z`,
    },
  });
}
