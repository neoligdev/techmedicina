import "@tanstack/react-start/server-only";
import { isIP } from "node:net";
import { z } from "zod";
import { routingChallengeSchema, signRoutingChallenge } from "./domain-routing-proof.server";
import { isLocalOrPreviewHost, normalizeHost } from "./host-resolver";
import type { PrivateRpc } from "./private-rpc.server";
import { publicKeyDigest, type RoutingConfig } from "./routing-keyring.server";

/**
 * GET /.well-known/plugpix-routing — responde à sonda do verificador com o desafio ATUAL do domínio
 * assinado pela chave privada do cofre do servidor. Público por natureza (a sonda não tem sessão), mas:
 * - só existe enquanto o domínio está pendente e o desafio está vigente e não consumido (055);
 * - a assinatura amarra hostname, nonce, projeto, chave, revisão, prova DNS e validade;
 * - depois que o recibo é gravado o desafio é consumido e a rota passa a responder 404 (sem reaproveitamento);
 * - nenhuma informação além do próprio desafio é exposta; erros são 404/503 sem detalhes.
 */
const ingressSchema = z
  .object({
    challenge: routingChallengeSchema,
    key: z
      .object({
        projectId: z.string().uuid(),
        keyId: z.string(),
        publicKeyDigest: z.string().regex(/^[a-f0-9]{64}$/),
        isActive: z.literal(true),
        notBefore: z.string().datetime({ offset: true }),
        notAfter: z.string().datetime({ offset: true }),
      })
      .strict(),
  })
  .strict();

export function createRoutingIngressHandler(deps: {
  privateRpc: PrivateRpc;
  config: () => RoutingConfig;
  now?: () => Date;
}) {
  const headers = {
    "Cache-Control": "no-store",
    "Content-Type": "text/plain; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
  };
  const notFound = () => new Response("Not found", { status: 404, headers });
  const unavailable = () => new Response("Unavailable", { status: 503, headers });
  return async (request: Request): Promise<Response> => {
    if (request.method !== "GET")
      return new Response("Method not allowed", {
        status: 405,
        headers: { ...headers, Allow: "GET" },
      });
    const url = new URL(request.url);
    if (url.search) return notFound();
    const normalized = normalizeHost(url.hostname).host;
    if (!normalized) return notFound();
    const hostname = normalized;
    // Um cabeçalho de host encaminhado divergente indica intermediário não confiável: não assina.
    const forwarded = request.headers.get("x-forwarded-host");
    if (
      forwarded !== null &&
      forwarded.split(",")[0]!.trim().toLowerCase().replace(/:\d+$/, "") !== hostname
    )
      return notFound();
    if (!hostname || isIP(hostname) || isLocalOrPreviewHost(hostname)) return notFound();
    const config = deps.config();
    if (!config.projectId) return notFound();
    let raw: unknown;
    try {
      raw = await deps.privateRpc("tm_read_routing_ingress", { p_hostname: hostname });
    } catch {
      return unavailable();
    }
    if (raw === null) return notFound();
    const state = ingressSchema.safeParse(raw);
    if (
      !state.success ||
      state.data.challenge.hostname !== hostname ||
      state.data.challenge.projectId !== config.projectId ||
      state.data.key.projectId !== config.projectId ||
      state.data.key.keyId !== state.data.challenge.keyId
    )
      return notFound();
    const secret = config.signingKeys.get(state.data.challenge.keyId);
    if (!secret || publicKeyDigest(secret) !== state.data.key.publicKeyDigest) return unavailable();
    try {
      const signed = signRoutingChallenge(
        state.data.challenge,
        { hostname, projectId: config.projectId },
        {
          keyId: state.data.key.keyId,
          projectId: state.data.key.projectId,
          key: secret,
          isActive: true,
          notBefore: state.data.key.notBefore,
          notAfter: state.data.key.notAfter,
        },
        (deps.now ?? (() => new Date()))(),
      );
      return new Response(JSON.stringify(signed), { status: 200, headers });
    } catch {
      return notFound();
    }
  };
}
