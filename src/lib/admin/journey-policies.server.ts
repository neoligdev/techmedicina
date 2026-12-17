import "@tanstack/react-start/server-only";
import {
  journeyPolicyAuditEntrySchema,
  journeyPolicyCommandSchema,
  journeyPolicyVersionSchema,
} from "@/features/super-admin/journey-policies/contracts";
import { z } from "zod";
import type { AuthenticatedIdentity } from "../auth/core";
import { AuthError } from "../auth/guards.server";
import { readBoundedJson } from "../http/json-input.server";

type Rpc<C> = (context: C, name: string, args: Record<string, unknown>) => Promise<unknown>;

/**
 * Painel JORNADA do Super ADM. A guarda de papel aqui é só antecipação: as RPCs da 052/054
 * revalidam o Super ADM ativo no banco com o mesmo bearer da requisição.
 * Ativação nunca é automática: exige comando explícito, confirmação da versão e justificativa.
 */
export function createJourneyPolicyHandlers<C extends { identity: AuthenticatedIdentity }>(
  resolve: () => Promise<C | null>,
  rpc: Rpc<C>,
) {
  const headers = { "Cache-Control": "private, no-store" };
  async function respond(request: Request, writing: boolean) {
    try {
      const context = await resolve();
      if (!context) throw new AuthError("Unauthenticated", 401);
      if (context.identity.globalRole !== "super_admin") throw new AuthError("Denied", 403);
      if (new URL(request.url).searchParams.size) throw new AuthError("Invalid input", 400);
      if (!writing) {
        const policies = z
          .array(journeyPolicyVersionSchema)
          .max(500)
          .parse(await rpc(context, "tm_list_journey_scoring_policies", {}));
        // A trilha (054) é opcional: sem ela o painel continua listando versões.
        const audit = await rpc(context, "tm_list_journey_policy_audit", { p_limit: 200 }).then(
          (value) => z.array(journeyPolicyAuditEntrySchema).max(500).parse(value),
          (error: unknown) => {
            if (error instanceof AuthError && error.status !== 400) throw error;
            return null;
          },
        );
        return Response.json({ policies, audit }, { headers });
      }
      const command = journeyPolicyCommandSchema.safeParse(await readBoundedJson(request, 8192));
      if (!command.success) throw new AuthError("Invalid input", 400);
      const value = command.data;
      const saved = journeyPolicyVersionSchema.parse(
        value.action === "create"
          ? await rpc(context, "tm_create_journey_scoring_policy", {
              p_rules_version: value.rulesVersion,
              p_weights: value.weights,
              p_split_kind_weight: value.splitKindWeight,
              p_absence_as_no_data: value.absenceAsNoData,
              p_rationale: value.rationale,
              p_clinical_status: value.clinicalStatus,
            })
          : await rpc(context, "tm_activate_journey_scoring_policy", {
              p_rules_version: value.rulesVersion,
              p_reason: value.reason,
            }),
      );
      if (saved.rulesVersion !== value.rulesVersion) throw new Error("Policy mismatch");
      if (value.action === "activate" && saved.state !== "active") throw new Error("Not activated");
      return Response.json(
        { policy: saved },
        { status: value.action === "create" ? 201 : 200, headers },
      );
    } catch (error) {
      const status = error instanceof AuthError ? error.status : 503;
      const messages: Record<number, string> = {
        400: "Dados da política inválidos",
        401: "Sessão não confirmada",
        403: "Acesso administrativo não autorizado",
        409: "Versão já existe ou foi alterada por outra pessoa",
        413: "Dados excedem o limite",
        415: "Envie dados JSON",
      };
      return Response.json(
        { error: messages[status] ?? "Políticas da JORNADA temporariamente indisponíveis" },
        { status, headers },
      );
    }
  }
  return {
    GET: (request: Request) => respond(request, false),
    POST: (request: Request) => respond(request, true),
  };
}
