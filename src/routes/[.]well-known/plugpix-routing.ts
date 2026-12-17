import { createFileRoute } from "@tanstack/react-router";
import { routingIngressHandler } from "@/lib/white-label/domain-lifecycle-runtime.server";
// Prova de roteamento White Label: só responde a desafios vigentes de domínios pendentes (ver 055).
export const Route = createFileRoute("/.well-known/plugpix-routing")({
  server: {
    handlers: {
      GET: ({ request }) => routingIngressHandler(request),
    },
  },
});
