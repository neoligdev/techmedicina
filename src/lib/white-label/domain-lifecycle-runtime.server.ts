import "@tanstack/react-start/server-only";
import { z } from "zod";
import {
  resolveBrandingContext as resolveRequestContext,
  query as requestDatabaseQuery,
} from "../admin/clinic-branding-runtime.server";
import { createDomainLifecycleService } from "./domain-lifecycle.server";
import { createDomainLifecycleHandlers } from "./domain-lifecycle-handlers.server";
import { createDohTxtResolver } from "./dns-over-https.server";
import { createPrivateRpc } from "./private-rpc.server";
import { createRoutingIngressHandler } from "./routing-ingress.server";
import { loadRoutingConfig } from "./routing-keyring.server";

// Leituras e o desafio DNS usam o bearer verificado da requisição (RLS e checagens do banco). As funções
// que o banco reserva ao servidor usam o transporte privado com o Super ADM autenticado como ator; o banco
// revalida o ator em cada chamada. Nenhuma chave de serviço ou de assinatura sai do servidor.
const privateRpc = createPrivateRpc();
const config = () => loadRoutingConfig();

export const domainLifecycleHandlers = createDomainLifecycleHandlers(
  resolveRequestContext,
  createDomainLifecycleService({
    bearer: (context, name, args) =>
      requestDatabaseQuery(context, `rest/v1/rpc/${name}`, {
        method: "POST",
        body: JSON.stringify(args),
      }),
    readDomain: async (context, domainId) => {
      const params = new URLSearchParams({
        id: `eq.${z.string().uuid().parse(domainId)}`,
        select: "id,clinic_id,hostname,environment,status,revision,created_at",
        limit: "2",
      });
      const rows = await requestDatabaseQuery(context, `rest/v1/tm_clinic_domains?${params}`);
      if (!Array.isArray(rows) || rows.length > 1) throw new Error("Unexpected domain rows");
      return rows[0] ?? null;
    },
    privateRpc,
    config,
    txtLookup: createDohTxtResolver(),
  }),
);

export const routingIngressHandler = createRoutingIngressHandler({ privateRpc, config });
