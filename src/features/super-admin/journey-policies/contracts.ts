import { z } from "zod";
import { journeyScoringPolicySchema } from "@/lib/journey/journey-policy";

/** Versão de política JORNADA como o banco (052) a devolve. Conteúdo imutável. */
export const journeyPolicyVersionSchema = z
  .object({
    rulesVersion: z.string(),
    weights: journeyScoringPolicySchema.shape.weights,
    splitKindWeight: z.boolean(),
    absenceAsNoData: z.boolean(),
    rationale: z.string(),
    clinicalStatus: z.enum(["provisional", "clinically_reviewed"]),
    createdAt: z.string(),
    activatedAt: z.string().nullable(),
    retiredAt: z.string().nullable(),
    state: z.enum(["draft", "active", "retired"]),
  })
  .strict();
export type JourneyPolicyVersion = z.infer<typeof journeyPolicyVersionSchema>;

export const journeyPolicyAuditEntrySchema = z
  .object({
    id: z.number().int().positive(),
    rulesVersion: z.string(),
    action: z.enum(["create", "activate", "retire"]),
    actorUserId: z.string().uuid(),
    reason: z.string(),
    occurredAt: z.string(),
  })
  .strict();
export type JourneyPolicyAuditEntry = z.infer<typeof journeyPolicyAuditEntrySchema>;

export const journeyPolicyOverviewSchema = z
  .object({
    policies: z.array(journeyPolicyVersionSchema).max(500),
    /** null enquanto a RPC de leitura da auditoria (054) não existir no ambiente. */
    audit: z.array(journeyPolicyAuditEntrySchema).max(500).nullable(),
  })
  .strict();

const justification = z.string().trim().min(10).max(2000);

export const journeyPolicyCommandSchema = z.union([
  z
    .object({
      action: z.literal("create"),
      rulesVersion: journeyScoringPolicySchema.shape.rulesVersion,
      weights: journeyScoringPolicySchema.shape.weights,
      splitKindWeight: z.boolean(),
      absenceAsNoData: z.boolean(),
      rationale: justification,
      clinicalStatus: z.enum(["provisional", "clinically_reviewed"]),
    })
    .strict(),
  z
    .object({
      action: z.literal("activate"),
      rulesVersion: z.string().min(1).max(64),
      /** Confirmação explícita: o Super ADM digita a versão que está ativando. */
      confirmRulesVersion: z.string().min(1).max(64),
      reason: justification,
    })
    .strict()
    .refine((value) => value.rulesVersion === value.confirmRulesVersion, {
      message: "Confirmation must match the version",
    }),
]);
export type JourneyPolicyCommand = z.infer<typeof journeyPolicyCommandSchema>;

export const CLINICAL_STATUS_LABELS = {
  provisional: "Provisória (sem homologação clínica)",
  clinically_reviewed: "Homologada clinicamente",
} as const;
export const POLICY_STATE_LABELS = {
  draft: "Rascunho",
  active: "Vigente",
  retired: "Aposentada",
} as const;
