import "@tanstack/react-start/server-only";
import { createHash, createPrivateKey, createPublicKey, KeyObject } from "node:crypto";
import { z } from "zod";
import { AuthError } from "../auth/guards.server";

/**
 * Configuração do roteamento White Label, lida SOMENTE do ambiente do servidor (cofre de segredos).
 *
 * - TM_ROUTING_PROJECT_ID: UUID do projeto (homologação ≠ produção). Não é segredo.
 * - TM_ROUTING_ACTIVE_KEY_ID: chave usada para emitir novos desafios. Não é segredo.
 * - TM_ROUTING_SIGNING_KEYS: SEGREDO. JSON {"<keyId>": "<PEM PKCS#8 Ed25519>"} com no máximo 2 chaves
 *   (atual e próxima, para a rotação). Nunca em VITE_*, repositório, banco, log ou resposta.
 * - TM_DOMAIN_ACTIVATION_ENABLED: "true" libera a ativação de domínios; qualquer outro valor bloqueia.
 *
 * Erros são genéricos: nenhuma mensagem inclui o conteúdo da chave.
 */
const keyIdSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);
export type RoutingConfig = {
  projectId: string | null;
  activeKeyId: string | null;
  signingKeys: ReadonlyMap<string, KeyObject>;
  keyringError: boolean;
  activationEnabled: boolean;
};

export function publicKeyDigest(key: KeyObject): string {
  const publicKey = key.type === "private" ? createPublicKey(key) : key;
  return createHash("sha256")
    .update(publicKey.export({ format: "der", type: "spki" }))
    .digest("hex");
}

function parseKeyring(raw: string | undefined): { keys: Map<string, KeyObject>; error: boolean } {
  const keys = new Map<string, KeyObject>();
  if (!raw) return { keys, error: false };
  try {
    const parsed = z.record(z.string(), z.string().max(4096)).parse(JSON.parse(raw));
    const entries = Object.entries(parsed);
    if (entries.length > 2) return { keys: new Map(), error: true };
    for (const [keyId, pem] of entries) {
      if (!keyIdSchema.safeParse(keyId).success) return { keys: new Map(), error: true };
      const key = createPrivateKey({ key: pem, format: "pem" });
      if (key.asymmetricKeyType !== "ed25519") return { keys: new Map(), error: true };
      keys.set(keyId, key);
    }
    return { keys, error: false };
  } catch {
    return { keys: new Map(), error: true };
  }
}

export function loadRoutingConfig(
  env: Record<string, string | undefined> = process.env,
): RoutingConfig {
  const project = z.string().uuid().safeParse(env["TM_ROUTING_PROJECT_ID"]);
  const active = keyIdSchema.safeParse(env["TM_ROUTING_ACTIVE_KEY_ID"]);
  const { keys, error } = parseKeyring(env["TM_ROUTING_SIGNING_KEYS"]);
  return {
    projectId: project.success ? project.data : null,
    activeKeyId: active.success ? active.data : null,
    signingKeys: keys,
    keyringError: error,
    activationEnabled: env["TM_DOMAIN_ACTIVATION_ENABLED"] === "true",
  };
}

export function requireProject(config: RoutingConfig): string {
  if (!config.projectId) throw new AuthError("Routing project not configured", 503);
  return config.projectId;
}

/** Converte uma chave PÚBLICA (SPKI PEM) no resumo cadastrado; recusa qualquer material privado. */
export function publicKeyPemDigest(pem: string): string {
  if (/PRIVATE/i.test(pem)) throw new AuthError("Private key material refused", 400);
  let key: KeyObject;
  try {
    key = createPublicKey({ key: pem, format: "pem" });
  } catch {
    throw new AuthError("Invalid public key", 400);
  }
  if (key.type !== "public" || key.asymmetricKeyType !== "ed25519")
    throw new AuthError("Invalid public key", 400);
  return publicKeyDigest(key);
}

/** Estado do chaveiro sem expor material: só identificadores e resumos das chaves públicas. */
export function describeKeyring(config: RoutingConfig) {
  return {
    projectConfigured: config.projectId !== null,
    activeKeyId: config.activeKeyId,
    keyringError: config.keyringError,
    loadedKeys: [...config.signingKeys.entries()].map(([keyId, key]) => ({
      keyId,
      publicKeyDigest: publicKeyDigest(key),
    })),
    activationEnabled: config.activationEnabled,
  };
}
