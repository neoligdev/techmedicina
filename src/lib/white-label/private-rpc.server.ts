import "@tanstack/react-start/server-only";
import { AuthError } from "../auth/guards.server";

/**
 * Transporte PRIVADO para as funções do ciclo de domínio que o banco reserva ao service_role (018, 020–025,
 * 055). Só servidor: a chave de serviço nunca vai ao navegador, a log nem a respostas. Lista fechada de
 * funções; o ator (Super ADM) já autenticado é repassado e o banco revalida que ele é Super ADM ativo.
 */
export const PRIVATE_DOMAIN_RPCS = [
  "tm_record_domain_dns_proof",
  "tm_issue_routing_challenge",
  "tm_read_routing_challenge",
  "tm_record_routing_receipt",
  "tm_read_routing_receipt",
  "tm_activate_domain",
  "tm_list_routing_keys",
  "tm_read_routing_key_audit",
  "tm_revoke_routing_key",
  "tm_register_routing_key",
  "tm_activate_routing_key",
  "tm_read_routing_ingress",
  "tm_read_domain_lifecycle",
] as const;
export type PrivateDomainRpc = (typeof PRIVATE_DOMAIN_RPCS)[number];
export type PrivateRpc = (
  name: PrivateDomainRpc,
  args: Record<string, unknown>,
) => Promise<unknown>;

/** Erro com o código SQLSTATE do PostgREST, para as bibliotecas que tratam 40001/23505/42501. */
export class DatabaseError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(`Database error ${code}`);
  }
}

const isNewApiKey = (value: string) =>
  value.startsWith("sb_secret_") || value.startsWith("sb_publishable_");

export function createPrivateRpc(
  env: Record<string, string | undefined> = process.env,
  fetcher: typeof fetch = fetch,
): PrivateRpc {
  return async (name, args) => {
    if (!PRIVATE_DOMAIN_RPCS.includes(name)) throw new AuthError("Denied", 403);
    const base = env["SUPABASE_URL"];
    const key = env["SUPABASE_SERVICE_ROLE_KEY"];
    if (!base || !key) throw new AuthError("Private database access unavailable", 503);
    const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json" };
    // Chaves novas (sb_secret_) não são JWT: vão só em apikey, como no cliente gerado.
    if (!isNewApiKey(key)) headers["Authorization"] = `Bearer ${key}`;
    let response: Response;
    try {
      response = await fetcher(new URL(`rest/v1/rpc/${name}`, `${base.replace(/\/$/, "")}/`), {
        method: "POST",
        cache: "no-store",
        redirect: "error",
        headers,
        body: JSON.stringify(args),
      });
    } catch {
      throw new AuthError("Private database access unavailable", 503);
    }
    if (!response.ok) {
      const raw: unknown = await response.json().catch(() => null);
      const code = raw && typeof raw === "object" && "code" in raw ? String(raw.code) : "";
      throw new DatabaseError(code || `HTTP${response.status}`, response.status);
    }
    const text = await response.text();
    return text === "" ? null : (JSON.parse(text) as unknown);
  };
}

/** Converte erros do banco nas respostas HTTP padronizadas (sem detalhes internos). */
export function databaseStatus(error: unknown): number {
  if (error instanceof AuthError) return error.status;
  const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
  if (code === "42501") return 403;
  if (code === "40001" || code === "23505") return 409;
  if (code === "22023" || code === "22P02" || code === "23514") return 400;
  if (code === "P0002") return 404;
  return 503;
}
