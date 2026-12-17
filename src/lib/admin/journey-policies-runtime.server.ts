import "@tanstack/react-start/server-only";
import {
  resolveBrandingContext as resolveRequestContext,
  query as requestDatabaseQuery,
} from "./clinic-branding-runtime.server";
import { createJourneyPolicyHandlers } from "./journey-policies.server";

// Mesmo bearer verificado da requisição (nunca service_role): as RPCs exigem Super ADM ativo.
export const journeyPolicyHandlers = createJourneyPolicyHandlers(
  resolveRequestContext,
  (context, name, args) =>
    requestDatabaseQuery(context, `rest/v1/rpc/${name}`, {
      method: "POST",
      body: JSON.stringify(args),
    }),
);
