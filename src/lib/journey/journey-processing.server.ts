import "@tanstack/react-start/server-only";
import { z } from "zod";
import {
  type JourneyScoreEvent,
  type JourneyScoreGoal,
  type PatientShieldState,
  type ShieldHistoryEvent,
  patientShieldStateSchema,
  shieldHistoryEventSchema,
} from "@/features/journey/contracts";
import type { ShieldRepository } from "@/features/journey/shield-repository";
import { journeyPolicyFromRecord } from "./journey-policy";
import {
  type JourneyShieldProcessorResult,
  journeyWindowDates,
  processJourneyShieldWindow,
} from "./shield-processor.server";

/**
 * Processamento real da JORNADA a partir de registros persistidos (servidor, identidade de serviço).
 *
 * - Política: somente a versão ATIVA e autorizada (052, `tm_get_active_journey_scoring_policy`).
 *   Sem versão ativa nada é calculado nem gravado ("no_active_policy"): não há pesos padrão.
 * - Escopo: toda linha lida precisa pertencer à clínica e ao paciente pedidos; caso contrário a
 *   execução inteira é recusada.
 * - Gravação: somente pela RPC da 050 (service_role), que valida transição, idempotência,
 *   máximo histórico e audita cada gravação. Reprocessar a mesma data é idempotente; dados tardios
 *   que mudariam uma conquista já registrada resultam em "conflict", nunca em reescrita.
 * - A versão da política usada fica registrada no motivo do estado e do histórico.
 * - Metas de medicação sem prescrição vinculada não são pontuáveis: ficam fora e são informadas.
 */

export type JourneyStoreTransport = {
  rpc(
    name: string,
    args: Record<string, unknown>,
  ): Promise<{ data: unknown; error: { code?: string } | null }>;
  select(
    table:
      | "tm_journey_goals"
      | "tm_journey_events"
      | "tm_journey_preferences"
      | "tm_patient_shield_states"
      | "tm_shield_history_events",
    query: {
      clinicId: string;
      patientId: string;
      occurredFrom?: string;
      occurredBefore?: string;
      limit: number;
    },
  ): Promise<{ data: unknown[] | null; error: { code?: string } | null }>;
};

export class JourneyProcessingConflict extends Error {
  constructor() {
    super("Journey reprocessing conflicts with recorded history");
    this.name = "JourneyProcessingConflict";
  }
}

const uuid = z.string().uuid();
const timestamp = z
  .string()
  .datetime({ offset: true })
  .transform((value) => new Date(value).toISOString());
const nullableNumber = z
  .union([z.number(), z.string().regex(/^\d+(\.\d+)?$/)])
  .nullable()
  .transform((value) => (value === null ? null : Number(value)));

const goalRowSchema = z
  .object({
    id: uuid,
    clinic_id: uuid,
    patient_id: uuid,
    version: z.number().int().positive(),
    policy_version_id: uuid,
    kind: z.enum([
      "hydration",
      "nutrition",
      "sleep",
      "emotion",
      "medication",
      "activity",
      "check_in",
      "protocol",
    ]),
    cadence: z.enum(["daily", "weekly"]),
    status: z.enum(["eligible", "not_applicable", "paused"]),
    effective_from: timestamp,
    expires_at: timestamp.nullable(),
  })
  .passthrough();
const eventRowSchema = z
  .object({
    id: uuid,
    clinic_id: uuid,
    patient_id: uuid,
    goal_id: uuid,
    goal_version: z.number().int().positive(),
    policy_version_id: uuid,
    source_event_id: uuid,
    source: z.literal("self_report"),
    actor_user_id: uuid,
    occurred_at: timestamp,
    received_at: timestamp,
    // Ausente antes da 053: todo evento existente equivale a "Realizei".
    outcome: z.enum(["done", "not_done"]).optional(),
  })
  .passthrough();

function assertScope(
  row: { clinic_id: string; patient_id: string },
  clinicId: string,
  patientId: string,
) {
  if (row.clinic_id !== clinicId || row.patient_id !== patientId)
    throw new Error("Persisted row outside requested clinic/patient scope");
}

function camel(row: Record<string, unknown>, drop: string[]) {
  const mapped: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    if (drop.includes(key)) continue;
    mapped[key.replace(/_([a-z])/g, (_m, letter: string) => letter.toUpperCase())] = value;
  }
  return mapped;
}

function mapState(value: unknown, clinicId: string, patientId: string): PatientShieldState {
  const row = z.record(z.unknown()).parse(value);
  assertScope(row as { clinic_id: string; patient_id: string }, clinicId, patientId);
  const mapped = camel(row, ["patient_user_id", "updated_at", "created_at"]);
  return patientShieldStateSchema.parse({
    ...mapped,
    scoreAverage: nullableNumber.parse(mapped["scoreAverage"] ?? null),
    evaluatedAt: timestamp.parse(mapped["evaluatedAt"]),
    lastEvaluatedDate:
      mapped["lastEvaluatedDate"] == null ? null : String(mapped["lastEvaluatedDate"]).slice(0, 10),
  });
}

function mapHistory(value: unknown, clinicId: string, patientId: string): ShieldHistoryEvent {
  const row = z.record(z.unknown()).parse(value);
  assertScope(row as { clinic_id: string; patient_id: string }, clinicId, patientId);
  const mapped = camel(row, ["patient_user_id", "updated_at", "created_at"]);
  return shieldHistoryEventSchema.parse({
    ...mapped,
    scoreAverage: nullableNumber.parse(mapped["scoreAverage"] ?? null),
    occurredAt: timestamp.parse(mapped["occurredAt"]),
    evaluatedDate: String(mapped["evaluatedDate"]).slice(0, 10),
  });
}

async function unwrap<T>(result: Promise<{ data: T; error: { code?: string } | null }>) {
  const { data, error } = await result;
  if (error) {
    if (error.code === "40001") throw new JourneyProcessingConflict();
    throw new Error(`Journey store unavailable (${error.code ?? "unknown"})`);
  }
  return data;
}

/** Repositório de escudos com identidade de serviço; grava apenas pela RPC auditada da 050. */
export function createServiceShieldRepository(
  transport: JourneyStoreTransport,
  policyVersion: string,
): ShieldRepository {
  return {
    async getState(clinicId, patientId) {
      const rows =
        (await unwrap(
          transport.select("tm_patient_shield_states", { clinicId, patientId, limit: 2 }),
        )) ?? [];
      if (rows.length > 1) throw new Error("Duplicate shield state");
      return rows[0] ? mapState(rows[0], clinicId, patientId) : null;
    },
    async getHistory(clinicId, patientId) {
      const rows =
        (await unwrap(
          transport.select("tm_shield_history_events", { clinicId, patientId, limit: 1000 }),
        )) ?? [];
      return rows
        .map((row) => mapHistory(row, clinicId, patientId))
        .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
    },
    async saveTransition({ clinicId, patientId, state, event }) {
      const reason = `${state.reason} · política JORNADA ${policyVersion}`.slice(0, 1000);
      const saved = z
        .object({ state: z.unknown(), event: z.unknown().nullable() })
        .strict()
        .parse(
          await unwrap(
            transport.rpc("tm_save_patient_shield_transition", {
              p_clinic_id: clinicId,
              p_patient_id: patientId,
              p_active_shield: state.activeShield,
              p_highest_shield: state.highestShieldEarned,
              p_is_provisional: state.isProvisional,
              p_score_average: state.scoreAverage,
              p_score_average_rounded: state.scoreAverageRounded,
              p_evaluable_days_count: state.evaluableDaysCount,
              p_consecutive_low_days: state.consecutiveLowDays,
              p_target_date: state.lastEvaluatedDate,
              p_recent_action: state.recentAction,
              p_reason: reason,
              p_rules_version: state.rulesVersion,
              p_history_event: event
                ? {
                    id: event.id,
                    idempotencyKey: event.idempotencyKey,
                    action: event.action,
                    shield: event.shield,
                    previousShield: event.previousShield,
                    highestShieldEarned: event.highestShieldEarned,
                    evaluatedDate: event.evaluatedDate,
                  }
                : null,
            }),
          ),
        );
      return {
        state: mapState(saved.state, clinicId, patientId),
        event: saved.event ? mapHistory(saved.event, clinicId, patientId) : null,
      };
    },
  };
}

const runInputSchema = z
  .object({
    clinicId: uuid,
    patientId: uuid,
    targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    timeZone: z.string().min(1),
    evaluatedAt: z.string().datetime(),
    /** Identidade (operador ou job) que disparou o processamento, para auditoria. */
    triggeredBy: uuid,
    syncFailureDates: z
      .array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
      .max(7)
      .default([]),
  })
  .strict();

export type JourneyProcessingResult =
  | { outcome: "no_active_policy" }
  | { outcome: "not_participating" }
  | { outcome: "conflict"; rulesVersion: string }
  | (JourneyShieldProcessorResult & { excludedGoalIds: string[] });

export async function runJourneyProcessing(
  rawInput: z.input<typeof runInputSchema>,
  transport: JourneyStoreTransport,
): Promise<JourneyProcessingResult> {
  const input = runInputSchema.parse(rawInput);
  const { clinicId, patientId } = input;

  const policyRecord = await unwrap(transport.rpc("tm_get_active_journey_scoring_policy", {}));
  if (policyRecord === null || policyRecord === undefined) return { outcome: "no_active_policy" };
  const policy = journeyPolicyFromRecord(policyRecord);

  const preferences =
    (await unwrap(transport.select("tm_journey_preferences", { clinicId, patientId, limit: 2 }))) ??
    [];
  const preference = z
    .array(z.object({ clinic_id: uuid, patient_id: uuid, is_enabled: z.boolean() }).passthrough())
    .max(1)
    .parse(preferences)[0];
  if (preference) assertScope(preference, clinicId, patientId);
  if (!preference?.is_enabled) return { outcome: "not_participating" };

  const goalRows = z
    .array(goalRowSchema)
    .max(200)
    .parse(
      (await unwrap(transport.select("tm_journey_goals", { clinicId, patientId, limit: 201 }))) ??
        [],
    );
  const excludedGoalIds: string[] = [];
  const goals: JourneyScoreGoal[] = [];
  for (const row of goalRows) {
    assertScope(row, clinicId, patientId);
    if (row.kind === "medication") {
      excludedGoalIds.push(row.id);
      continue;
    }
    goals.push({
      id: row.id,
      clinicId,
      patientId,
      version: row.version,
      policyVersionId: row.policy_version_id,
      kind: row.kind,
      cadence: row.cadence,
      status: row.status,
      prescriptionId: null,
      effectiveFrom: row.effective_from,
      expiresAt: row.expires_at,
    });
  }

  // Janela de 7 dias civis com folga de fuso; o motor filtra pelo dia local exato.
  const dates = journeyWindowDates(input.targetDate);
  const from = new Date(`${dates[0]}T00:00:00Z`);
  from.setUTCDate(from.getUTCDate() - 1);
  const before = new Date(`${dates[6]}T00:00:00Z`);
  before.setUTCDate(before.getUTCDate() + 2);
  const eventRows = z
    .array(eventRowSchema)
    .max(5000)
    .parse(
      (await unwrap(
        transport.select("tm_journey_events", {
          clinicId,
          patientId,
          occurredFrom: from.toISOString(),
          occurredBefore: before.toISOString(),
          limit: 5001,
        }),
      )) ?? [],
    );
  const scorable = new Set(goals.map((goal) => goal.id));
  const events: JourneyScoreEvent[] = [];
  for (const row of eventRows) {
    assertScope(row, clinicId, patientId);
    if (!scorable.has(row.goal_id)) continue;
    events.push({
      id: row.id,
      clinicId,
      patientId,
      goalId: row.goal_id,
      goalVersion: row.goal_version,
      policyVersionId: row.policy_version_id,
      sourceEventId: row.source_event_id,
      source: row.source,
      actorUserId: row.actor_user_id,
      occurredAt: row.occurred_at,
      receivedAt: row.received_at,
      outcome: row.outcome ?? "done",
    });
  }

  try {
    const result = await processJourneyShieldWindow(
      {
        clinicId,
        patientId,
        targetDate: input.targetDate,
        timeZone: input.timeZone,
        evaluatedAt: input.evaluatedAt,
        goals,
        events,
        policy,
        syncFailureDates: input.syncFailureDates,
        requesterUserId: input.triggeredBy,
      },
      createServiceShieldRepository(transport, policy.rulesVersion),
    );
    return { ...result, excludedGoalIds };
  } catch (error) {
    if (error instanceof JourneyProcessingConflict)
      return { outcome: "conflict", rulesVersion: policy.rulesVersion };
    throw error;
  }
}

/** Adaptador para o cliente supabase-js com chave de serviço (somente servidor). */
export function supabaseJourneyStoreTransport(client: {
  rpc: (
    name: string,
    args: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: { code?: string } | null }>;
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: string) => unknown;
    };
  };
}): JourneyStoreTransport {
  return {
    rpc: (name, args) => Promise.resolve(client.rpc(name, args)),
    select: (table, query) => {
      // Encadeamento do PostgREST: filtros por clínica/paciente sempre aplicados no servidor.
      type Chain = PromiseLike<{ data: unknown[] | null; error: { code?: string } | null }> & {
        eq(column: string, value: string): Chain;
        gte(column: string, value: string): Chain;
        lt(column: string, value: string): Chain;
        limit(count: number): Chain;
      };
      let chain = client.from(table).select("*").eq("clinic_id", query.clinicId) as Chain;
      chain = chain.eq("patient_id", query.patientId);
      if (query.occurredFrom) chain = chain.gte("occurred_at", query.occurredFrom);
      if (query.occurredBefore) chain = chain.lt("occurred_at", query.occurredBefore);
      return Promise.resolve(chain.limit(query.limit));
    },
  };
}
