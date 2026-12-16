import { z } from "zod";
import { DEFAULT_JOURNEY_WEIGHTS, type JourneyGoalKind } from "@/features/journey/contracts";

/**
 * Política de pontuação da JORNADA (pesos por categoria de missão e regras de ausência).
 *
 * JORNADA mede participação e evolução nos compromissos de saúde. Não é diagnóstico nem índice
 * clínico, e é independente de VITALIDADE.
 */
const kinds = Object.keys(DEFAULT_JOURNEY_WEIGHTS) as JourneyGoalKind[];

export const journeyScoringPolicySchema = z
  .object({
    rulesVersion: z
      .string()
      .trim()
      .regex(/^[a-z0-9][a-z0-9._-]{0,63}$/),
    weights: z
      .object(
        Object.fromEntries(
          kinds.map((kind) => [kind, z.number().finite().positive().max(1000)]),
        ) as {
          [K in JourneyGoalKind]: z.ZodNumber;
        },
      )
      .strict(),
    /** Divide o peso da categoria entre as metas aplicáveis da mesma categoria no dia. */
    splitKindWeight: z.boolean(),
    /** Dia com metas aplicáveis e nenhum registro é ausência de dados, não zero. */
    absenceAsNoData: z.boolean(),
  })
  .strict();
export type JourneyScoringPolicy = z.infer<typeof journeyScoringPolicySchema>;

/**
 * JORNADA v1.0 — matriz inicial do proprietário (16/12/2026), provisória e sem homologação clínica.
 * Sono 20, atividade física 20, alimentação 20, adesão medicamentosa 15, hidratação 10,
 * bem-estar emocional 10, outros compromissos de saúde 5 (total 100).
 *
 * O motor tem duas missões que compõem "outros compromissos de saúde" (check-in e protocolo); os
 * 5 pontos são repartidos igualmente entre elas para manter o total 100. Como a pontuação é
 * normalizada pelas metas aplicáveis do dia, quem tiver só uma delas ainda pode alcançar 100.
 * Essa repartição é uma decisão de implementação registrada para revisão do proprietário.
 */
export const JOURNEY_POLICY_V1_0: JourneyScoringPolicy = journeyScoringPolicySchema.parse({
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
});

export function totalPolicyWeight(policy: JourneyScoringPolicy): number {
  return Object.values(policy.weights).reduce((sum, weight) => sum + weight, 0);
}

const journeyPolicyRecordSchema = z
  .object({
    rulesVersion: z.string(),
    weights: z.record(z.number()),
    splitKindWeight: z.boolean(),
    absenceAsNoData: z.boolean(),
    rationale: z.string(),
    clinicalStatus: z.enum(["provisional", "clinically_reviewed"]),
    createdAt: z.string(),
    activatedAt: z.string().nullable(),
    retiredAt: z.string().nullable(),
    state: z.literal("active"),
  })
  .strict();

/** Converte a versão vigente lida do banco (migração 052) na política usada pelo processador. */
export function journeyPolicyFromRecord(raw: unknown): JourneyScoringPolicy {
  const record = journeyPolicyRecordSchema.parse(raw);
  return journeyScoringPolicySchema.parse({
    rulesVersion: record.rulesVersion,
    weights: record.weights,
    splitKindWeight: record.splitKindWeight,
    absenceAsNoData: record.absenceAsNoData,
  });
}
