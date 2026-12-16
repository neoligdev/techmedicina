import "@tanstack/react-start/server-only";
import { z } from "zod";
import {
  DEFAULT_JOURNEY_WEIGHTS,
  type JourneyGoalKind,
  type JourneyScoreResult,
  type ShieldCalculationResult,
  journeyScoreEventSchema,
  journeyScoreGoalSchema,
} from "@/features/journey/contracts";
import { ShieldService } from "@/features/journey/shield-service";
import type { ShieldRepository } from "@/features/journey/shield-repository";
import { calculateDailyJourneyScore } from "./score-engine";

/**
 * Processamento JORNADA → ESCUDOS (local, server-only, sem ativação).
 *
 * Reúne metas e eventos já persistidos, calcula as sete pontuações diárias com o motor
 * determinístico existente e entrega a janela ao ShieldService. Não define regra nova:
 * - Os pesos de missão precisam vir de uma política explícita. O PRD §11.4 trata os pesos
 *   atuais como exemplos não vinculantes; por isso este módulo nunca usa os padrões.
 * - Entrada de outra clínica/paciente indica falha de quem chamou e é recusada por inteiro,
 *   em vez de ser descartada silenciosamente.
 * - Não autoriza ninguém: o chamador precisa ser uma identidade de servidor confiável e o
 *   repositório precisa aplicar as próprias guardas de banco.
 */
const kinds = Object.keys(DEFAULT_JOURNEY_WEIGHTS) as JourneyGoalKind[];

export const journeyScoringPolicySchema = z
  .object({
    rulesVersion: z.string().trim().min(1).max(64),
    weights: z
      .object(
        Object.fromEntries(
          kinds.map((kind) => [kind, z.number().finite().positive().max(1000)]),
        ) as {
          [K in JourneyGoalKind]: z.ZodNumber;
        },
      )
      .strict(),
  })
  .strict();
export type JourneyScoringPolicy = z.infer<typeof journeyScoringPolicySchema>;

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Invalid calendar date");

const processorInputSchema = z
  .object({
    clinicId: z.string().uuid(),
    patientId: z.string().uuid(),
    targetDate: isoDate,
    timeZone: z.string().refine((zone) => {
      try {
        new Intl.DateTimeFormat("en-US", { timeZone: zone });
        return true;
      } catch {
        return false;
      }
    }, "Invalid time zone"),
    evaluatedAt: z.string().datetime(),
    goals: z.array(journeyScoreGoalSchema).max(200),
    events: z.array(journeyScoreEventSchema).max(5000),
    policy: journeyScoringPolicySchema,
    requesterUserId: z.string().uuid(),
  })
  .strict();
export type JourneyShieldProcessorInput = z.input<typeof processorInputSchema>;

export class JourneyScopeError extends Error {
  constructor() {
    super("Journey input outside requested clinic/patient scope");
    this.name = "JourneyScopeError";
  }
}

/** Seven civil dates ending at targetDate, oldest first. */
export function journeyWindowDates(targetDate: string): string[] {
  const end = new Date(`${isoDate.parse(targetDate)}T12:00:00Z`);
  return Array.from({ length: 7 }, (_unused, index) => {
    const day = new Date(end);
    day.setUTCDate(end.getUTCDate() - (6 - index));
    return day.toISOString().slice(0, 10);
  });
}

export interface JourneyShieldProcessorResult {
  rulesVersion: string;
  dailyScores: JourneyScoreResult[];
  shield: ShieldCalculationResult;
}

export async function processJourneyShieldWindow(
  rawInput: JourneyShieldProcessorInput,
  repository: ShieldRepository,
): Promise<JourneyShieldProcessorResult> {
  const input = processorInputSchema.parse(rawInput);
  const outOfScope = (item: { clinicId: string; patientId: string }) =>
    item.clinicId !== input.clinicId || item.patientId !== input.patientId;
  if (input.goals.some(outOfScope) || input.events.some(outOfScope)) throw new JourneyScopeError();
  const goalIds = new Set(input.goals.map((goal) => goal.id));
  if (goalIds.size !== input.goals.length) throw new Error("Duplicate goal identifier");
  // An event for an unknown goal cannot be scored; refuse instead of ignoring it.
  if (input.events.some((event) => !goalIds.has(event.goalId)))
    throw new Error("Event references a goal outside the provided set");

  const dailyScores = journeyWindowDates(input.targetDate).map((evaluatedDate) =>
    calculateDailyJourneyScore({
      clinicId: input.clinicId,
      patientId: input.patientId,
      evaluatedDate,
      goals: input.goals,
      events: input.events,
      // Every kind is present in the policy, so engine defaults and per-goal weights never apply.
      options: {
        customWeights: input.policy.weights,
        timeZone: input.timeZone,
        evaluatedAt: input.evaluatedAt,
      },
    }),
  );

  const shield = await new ShieldService(repository).evaluateAndPersistShield({
    clinicId: input.clinicId,
    patientId: input.patientId,
    targetDate: input.targetDate,
    evaluations: dailyScores,
    options: {
      timeZone: input.timeZone,
      evaluatedAt: input.evaluatedAt,
      requester: { userId: input.requesterUserId, role: "system", clinicId: input.clinicId },
    },
  });
  return { rulesVersion: input.policy.rulesVersion, dailyScores, shield };
}
