import type { JourneyGoalKind, JourneyScoreResult } from "@/features/journey/contracts";

/**
 * Resumo de adesão por meta para acompanhamento médico.
 *
 * Distingue adesão confirmada, parcial, não adesão declarada pelo paciente, adesão desconhecida
 * (sem informação), meta não aplicável e falha técnica de sincronização. "Desconhecida" nunca é
 * apresentada como descumprimento: ela só reduz a suficiência dos dados.
 */
export type AdherenceState =
  "confirmed" | "partial" | "declared_not_done" | "unknown" | "not_applicable" | "sync_failure";

export interface GoalAdherenceSummary {
  goalId: string;
  kind: JourneyGoalKind;
  days: Record<AdherenceState, number>;
}

const empty = (): Record<AdherenceState, number> => ({
  confirmed: 0,
  partial: 0,
  declared_not_done: 0,
  unknown: 0,
  not_applicable: 0,
  sync_failure: 0,
});

export function dayAdherence(
  day: JourneyScoreResult,
  item: JourneyScoreResult["breakdown"][number],
): AdherenceState {
  if (item.status !== "eligible") return "not_applicable";
  if (day.unavailableReason === "sync_failure") return "sync_failure";
  return item.adherence ?? (item.evidenceCount > 0 ? "confirmed" : "unknown");
}

export function summarizeAdherence(days: JourneyScoreResult[]): GoalAdherenceSummary[] {
  const byGoal = new Map<string, GoalAdherenceSummary>();
  for (const day of days)
    for (const item of day.breakdown) {
      if (item.status === "rejected_cross_tenant") continue;
      const entry = byGoal.get(item.goalId) ?? {
        goalId: item.goalId,
        kind: item.kind,
        days: empty(),
      };
      entry.days[dayAdherence(day, item)] += 1;
      byGoal.set(item.goalId, entry);
    }
  return [...byGoal.values()];
}

/** Rótulos para a interface clínica; "unknown" é "Não informado", nunca "Não realizou". */
export const ADHERENCE_LABELS: Record<AdherenceState, string> = {
  confirmed: "Realizou (informado)",
  partial: "Realizou parcialmente",
  declared_not_done: "Informou que não realizou",
  unknown: "Não informado",
  not_applicable: "Não aplicável",
  sync_failure: "Falha de sincronização",
};
