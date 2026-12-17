import "@tanstack/react-start/server-only";
import { z } from "zod";
import { AuthError } from "../auth/guards.server";
import type { DomainLifecycleService, LifecycleContext } from "./domain-lifecycle.server";
import { databaseStatus } from "./private-rpc.server";

const uuid = z.string().uuid();
const keyId = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);
const revision = z.number().int().positive();
const timestamp = z.string().datetime({ offset: true });

export const lifecycleActionSchema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("issue_dns_challenge"),
      domainId: uuid,
      expectedRevision: revision,
    })
    .strict(),
  z.object({ action: z.literal("verify_dns"), domainId: uuid }).strict(),
  z
    .object({ action: z.literal("issue_routing_challenge"), domainId: uuid, dnsChallengeId: uuid })
    .strict(),
  z.object({ action: z.literal("verify_routing"), domainId: uuid }).strict(),
  z
    .object({
      action: z.literal("activate"),
      domainId: uuid,
      expectedRevision: revision,
      challengeId: uuid,
    })
    .strict(),
  z
    .object({
      action: z.literal("register_key"),
      keyId,
      publicKeyPem: z.string().min(40).max(1024),
      notBefore: timestamp,
      notAfter: timestamp,
    })
    .strict(),
  z.object({ action: z.literal("activate_key"), keyId, expectedRevision: revision }).strict(),
  z.object({ action: z.literal("revoke_key"), keyId, expectedRevision: revision }).strict(),
]);
export type LifecycleAction = z.infer<typeof lifecycleActionSchema>;

const MESSAGES: Record<number, string> = {
  400: "Dados inválidos",
  401: "Sessão não confirmada",
  403: "Acesso administrativo não autorizado",
  404: "Domínio não encontrado",
  409: "O estado do domínio mudou ou a prova não foi confirmada; consulte o estado e tente novamente",
  413: "Dados excedem o limite",
  415: "Envie dados JSON",
  423: "Ativação de domínios desabilitada nesta etapa",
};

async function readJson(request: Request, max = 4096): Promise<unknown> {
  if (new URL(request.url).searchParams.size) throw new AuthError("Invalid input", 400);
  if (request.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json")
    throw new AuthError("JSON required", 415);
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > max) throw new AuthError("Too large", 413);
  const reader = request.body?.getReader();
  if (!reader) throw new AuthError("Invalid input", 400);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > max) {
        await reader.cancel();
        throw new AuthError("Too large", 413);
      }
      chunks.push(chunk.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new AuthError("Invalid input", 400);
  }
}

/** GET ?view=status&domainId=… | ?view=keys[&after=…] | ?view=key-audit&keyId=…[&before=…]. POST {action,…}. */
export function createDomainLifecycleHandlers<C extends LifecycleContext>(
  resolve: () => Promise<C | null>,
  service: DomainLifecycleService<C>,
) {
  const headers = { "Cache-Control": "private, no-store" };
  async function respond(request: Request, writing: boolean) {
    try {
      const context = await resolve();
      if (!context) throw new AuthError("Unauthenticated", 401);
      if (context.identity.globalRole !== "super_admin") throw new AuthError("Denied", 403);
      if (!writing) {
        const params = new URL(request.url).searchParams;
        const single = (name: string) => {
          const values = params.getAll(name);
          if (values.length > 1) throw new AuthError("Invalid input", 400);
          return values[0];
        };
        const allowed: Record<string, string[]> = {
          status: ["view", "domainId"],
          keys: ["view", "after"],
          "key-audit": ["view", "keyId", "before"],
        };
        const view = single("view") ?? "";
        if (!allowed[view] || [...params.keys()].some((k) => !allowed[view]!.includes(k)))
          throw new AuthError("Invalid input", 400);
        if (view === "status") {
          const domainId = uuid.safeParse(single("domainId"));
          if (!domainId.success) throw new AuthError("Invalid input", 400);
          return Response.json(await service.status(context, { domainId: domainId.data }), {
            headers,
          });
        }
        if (view === "keys") {
          const after = single("after");
          if (after !== undefined && !keyId.safeParse(after).success)
            throw new AuthError("Invalid input", 400);
          return Response.json(await service.listKeys(context, { after }), { headers });
        }
        const key = keyId.safeParse(single("keyId"));
        const before = single("before");
        if (!key.success || (before !== undefined && !uuid.safeParse(before).success))
          throw new AuthError("Invalid input", 400);
        return Response.json(await service.keyAudit(context, { keyId: key.data, before }), {
          headers,
        });
      }
      const parsed = lifecycleActionSchema.safeParse(await readJson(request));
      if (!parsed.success) throw new AuthError("Invalid input", 400);
      const { action } = parsed.data;
      let result: unknown;
      switch (parsed.data.action) {
        case "issue_dns_challenge":
          result = await service.issueDnsChallenge(context, parsed.data);
          break;
        case "verify_dns":
          result = await service.verifyDns(context, parsed.data);
          break;
        case "issue_routing_challenge":
          result = await service.issueRoutingChallenge(context, parsed.data);
          break;
        case "verify_routing":
          result = await service.verifyRouting(context, parsed.data);
          break;
        case "activate":
          result = await service.activate(context, parsed.data);
          break;
        case "register_key":
          result = await service.registerKey(context, parsed.data);
          break;
        case "activate_key":
          result = await service.activateKey(context, parsed.data);
          break;
        case "revoke_key":
          result = await service.revokeKey(context, parsed.data);
          break;
      }
      return Response.json(
        { action, result },
        { status: action.startsWith("issue_") || action === "register_key" ? 201 : 200, headers },
      );
    } catch (error) {
      const status = databaseStatus(error);
      return Response.json(
        { error: MESSAGES[status] ?? "Ciclo de domínio temporariamente indisponível" },
        { status: MESSAGES[status] ? status : 503, headers },
      );
    }
  }
  return {
    GET: (request: Request) => respond(request, false),
    POST: (request: Request) => respond(request, true),
  };
}
