import "@tanstack/react-start/server-only";
import { KeyObject, createPublicKey } from "node:crypto";
import { z } from "zod";
import type { AuthenticatedIdentity } from "../auth/core";
import { AuthError } from "../auth/guards.server";
import { reservedDomainSchema } from "@/features/auth/domain-reservations";
import {
  challengeSchema,
  domainChallengeRecord,
  issueDomainChallenge,
} from "./domain-possession.server";
import { createPersistedDnsVerifier } from "./domain-dns-persistence.server";
import { domainDnsReceiptSchema } from "./domain-dns-receipt.server";
import {
  issueRoutingChallenge,
  routingChallengeSchema,
  type RoutingKey,
} from "./domain-routing-proof.server";
import { createPersistedRoutingVerifier } from "./domain-routing-persistence.server";
import { createDomainActivator } from "./domain-activation.server";
import { createRoutingKeyInventoryReader } from "./domain-routing-key-inventory.server";
import { createRoutingKeyAuditReader } from "./domain-routing-key-audit.server";
import { createRoutingKeyRevoker } from "./domain-routing-key-revocation.server";
import { ROUTING_PROBE_PATH, type probeDomainHttps } from "./domain-https-probe.server";
import type { PrivateRpc } from "./private-rpc.server";
import {
  describeKeyring,
  publicKeyDigest,
  publicKeyPemDigest,
  requireProject,
  type RoutingConfig,
} from "./routing-keyring.server";

/** Políticas revisadas no servidor; nunca vêm do navegador. */
// Regra definitiva (17/12/2026): o desafio DNS e a prova de roteamento são evidências TEMPORÁRIAS de admissão,
// exigidas vigentes no instante da ativação. Depois de ativado, o domínio fica vinculado à clínica sem prazo:
// a expiração dessas provas, a rotação/expiração/revogação da chave de roteamento ou falhas de DNS não o
// desativam (migração 056). Suspensão e desvinculação só por operação explícita, autorizada e auditada.
export const LIFECYCLE_POLICY = {
  dnsChallengeTtlMs: 7 * 86400_000, // prazo para criar o TXT e concluir a ativação; não limita o domínio ativo
  dnsTimeoutMs: 8000,
  routingTimeoutMs: 8000,
  routingMaxBytes: 16384,
} as const;

type BearerRpc =
  "tm_issue_domain_challenge" | "tm_read_domain_challenge" | "tm_read_domain_dns_proof";
export type LifecycleContext = { identity: AuthenticatedIdentity };
export type LifecycleDeps<C extends LifecycleContext> = {
  /** RPC com o bearer verificado da requisição (RLS e checagens do banco preservadas). */
  bearer: (context: C, name: BearerRpc, args: Record<string, unknown>) => Promise<unknown>;
  /** Linha atual do domínio pelo bearer verificado (nunca enviada pelo navegador). */
  readDomain: (context: C, domainId: string) => Promise<unknown>;
  privateRpc: PrivateRpc;
  config: () => RoutingConfig;
  txtLookup: (name: string) => Promise<string[][]>;
  /** Rede da sonda HTTPS; padrão: conexão Node com IP fixado e certificado verificado. */
  network?: Parameters<typeof probeDomainHttps>[3];
  now?: () => Date;
};

const uuid = z.string().uuid();
const keyIdSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);
const timestamp = z.string().datetime({ offset: true });
const nullableTs = timestamp.nullable();

const lifecycleSchema = z
  .object({
    domain: z
      .object({
        id: uuid,
        clinicId: uuid,
        hostname: z.string(),
        environment: z.string(),
        status: z.enum(["pending_verification", "active"]),
        revision: z.number().int().positive(),
      })
      .strict(),
    clinicActive: z.boolean().nullable(),
    dnsChallenge: z
      .object({
        id: uuid,
        revision: z.number().int(),
        createdAt: timestamp,
        expiresAt: timestamp,
        consumedAt: nullableTs,
        revokedAt: nullableTs,
      })
      .strict()
      .nullable(),
    dnsProof: z
      .object({
        challengeId: uuid,
        revision: z.number().int(),
        verifiedAt: timestamp,
        expiresAt: timestamp,
      })
      .strict()
      .nullable(),
    routingChallenge: z
      .object({
        id: uuid,
        revision: z.number().int(),
        projectId: uuid,
        keyId: keyIdSchema,
        dnsChallengeId: uuid,
        createdAt: timestamp,
        expiresAt: timestamp,
        consumedAt: nullableTs,
        revokedAt: nullableTs,
      })
      .strict()
      .nullable(),
    routingReceipt: z
      .object({
        challengeId: uuid,
        recordedAt: timestamp,
        expiresAt: timestamp,
        keyId: keyIdSchema,
      })
      .strict()
      .nullable(),
    activation: z
      .object({
        challengeId: uuid,
        activatedAt: timestamp,
        validUntil: timestamp,
        activatedRevision: z.number().int(),
      })
      .strict()
      .nullable(),
    checkedAt: timestamp,
  })
  .strict();
export type DomainLifecycle = z.infer<typeof lifecycleSchema>;

export type LifecycleStage =
  "reserved" | "awaiting_dns" | "dns_verified" | "awaiting_routing" | "routing_verified" | "active";

/** Etapa operacional calculada no servidor a partir do estado persistido e do relógio. */
export function lifecycleStage(state: DomainLifecycle, now: Date): LifecycleStage {
  const t = now.getTime();
  const live = (from: string, until: string) => t >= Date.parse(from) && t < Date.parse(until);
  // Vinculação permanente (056): depois de ativado, o domínio segue ativo sem prazo. A validade da prova
  // inicial (activation.validUntil) é só histórico e nunca rebaixa a etapa.
  if (state.domain.status === "active") return "active";
  const rev = state.domain.revision;
  const receipt = state.routingReceipt;
  const routing = state.routingChallenge;
  if (
    receipt &&
    routing &&
    receipt.challengeId === routing.id &&
    routing.revision === rev &&
    t < Date.parse(receipt.expiresAt)
  )
    return "routing_verified";
  if (
    routing &&
    routing.revision === rev &&
    !routing.revokedAt &&
    !routing.consumedAt &&
    live(routing.createdAt, routing.expiresAt)
  )
    return "awaiting_routing";
  if (
    state.dnsProof &&
    state.dnsProof.revision === rev &&
    live(state.dnsProof.verifiedAt, state.dnsProof.expiresAt)
  )
    return "dns_verified";
  const dns = state.dnsChallenge;
  if (
    dns &&
    dns.revision === rev &&
    !dns.revokedAt &&
    !dns.consumedAt &&
    live(dns.createdAt, dns.expiresAt)
  )
    return "awaiting_dns";
  return "reserved";
}

const NEXT_ACTION: Record<LifecycleStage, string> = {
  reserved: "issue_dns_challenge",
  awaiting_dns: "verify_dns",
  dns_verified: "issue_routing_challenge",
  awaiting_routing: "verify_routing",
  routing_verified: "activate",
  active: "none",
};

export function createDomainLifecycleService<C extends LifecycleContext>(deps: LifecycleDeps<C>) {
  const now = deps.now ?? (() => new Date());
  const actor = (context: C) => {
    if (context.identity.globalRole !== "super_admin")
      throw new AuthError("Administrative access denied", 403);
    return context.identity.userId;
  };
  const storedDomain = async (context: C, domainId: string) => {
    const raw = await deps.readDomain(context, domainId);
    if (raw === null || raw === undefined) throw new AuthError("Domain not found", 404);
    const parsed = reservedDomainSchema.safeParse(raw);
    if (!parsed.success) throw new AuthError("Domain is not pending verification", 409);
    if (parsed.data.id !== domainId) throw new AuthError("Invalid stored domain", 503);
    return parsed.data;
  };
  const inventory = createRoutingKeyInventoryReader((identity, input) =>
    deps.privateRpc("tm_list_routing_keys", {
      p_actor: identity.userId,
      p_project: input.projectId,
      p_after: input.after ?? null,
      p_limit: input.limit,
    }),
  );
  /** Metadados da chave no banco (validade, estado, resumo). Percorre o inventário paginado. */
  async function keyMetadata(context: C, projectId: string, keyId: string) {
    let after: string | undefined;
    for (let page = 0; page < 20; page++) {
      const result = await inventory(context.identity, {
        projectId,
        limit: 100,
        ...(after ? { after } : {}),
      });
      const found = result.keys.find((k) => k.keyId === keyId);
      if (found) return found;
      if (result.keys.length < 100) return null;
      after = result.keys.at(-1)!.keyId;
    }
    return null;
  }
  /** Chave pronta para uso: carregada no cofre do servidor E cadastrada, ativa e com o mesmo resumo. */
  async function usableKey(
    context: C,
    keyId: string,
    type: "private" | "public",
  ): Promise<RoutingKey> {
    const config = deps.config();
    const projectId = requireProject(config);
    const secret = config.signingKeys.get(keyId);
    if (!secret) throw new AuthError("Routing signing key unavailable", 503);
    const meta = await keyMetadata(context, projectId, keyId);
    if (
      !meta ||
      !meta.isActive ||
      meta.revokedAt !== null ||
      meta.publicKeyDigest !== publicKeyDigest(secret)
    )
      throw new AuthError("Routing signing key unavailable", 503);
    const key: KeyObject = type === "private" ? secret : createPublicKey(secret);
    return {
      keyId,
      projectId,
      key,
      isActive: true,
      notBefore: meta.notBefore,
      notAfter: meta.notAfter,
    };
  }

  return {
    /** 1. Emite o desafio DNS (TXT) para o domínio reservado. Gira o desafio anterior, se houver. */
    async issueDnsChallenge(context: C, input: { domainId: string; expectedRevision: number }) {
      actor(context);
      const domain = await storedDomain(context, input.domainId);
      if (domain.revision !== input.expectedRevision) throw new AuthError("Domain changed", 409);
      const instant = now();
      const draft = issueDomainChallenge(
        context.identity,
        domain,
        new Date(instant.getTime() + LIFECYCLE_POLICY.dnsChallengeTtlMs).toISOString(),
        instant,
      );
      const saved = challengeSchema.safeParse(
        await deps.bearer(context, "tm_issue_domain_challenge", {
          p_domain_id: domain.id,
          p_expected_revision: input.expectedRevision,
          p_token: draft.token,
          p_expires_at: draft.expiresAt,
        }),
      );
      if (!saved.success || saved.data.domainId !== domain.id || saved.data.token !== draft.token)
        throw new AuthError("Invalid saved domain challenge", 503);
      return {
        challenge: {
          id: saved.data.id,
          domainId: saved.data.domainId,
          revision: saved.data.revision,
          createdAt: saved.data.createdAt,
          expiresAt: saved.data.expiresAt,
        },
        record: domainChallengeRecord(saved.data),
      };
    },

    /** 2. Verifica o TXT (DNS sobre HTTPS, resolvedores independentes) e grava a prova uma única vez. */
    async verifyDns(context: C, input: { domainId: string }) {
      const actorId = actor(context);
      const verify = createPersistedDnsVerifier(
        {
          read: (_identity, domainId) =>
            deps.bearer(context, "tm_read_domain_challenge", { p_domain_id: domainId }),
          record: (_identity, proof) =>
            deps.privateRpc("tm_record_domain_dns_proof", {
              p_actor_user_id: actorId,
              p_domain_id: proof.domainId,
              p_challenge_id: proof.challengeId,
              p_expected_revision: proof.revision,
              p_verified_at: proof.dnsVerifiedAt,
              p_proof_digest: proof.proofDigest,
            }),
        },
        { timeoutMs: LIFECYCLE_POLICY.dnsTimeoutMs, now },
        deps.txtLookup,
      );
      return verify(context.identity, input.domainId);
    },

    /** 3. Emite o desafio de roteamento (curto, assinado só pela chave ativa do cofre do servidor). */
    async issueRoutingChallenge(context: C, input: { domainId: string; dnsChallengeId: string }) {
      const actorId = actor(context);
      const config = deps.config();
      const projectId = requireProject(config);
      if (!config.activeKeyId) throw new AuthError("Routing signing key unavailable", 503);
      const key = await usableKey(context, config.activeKeyId, "private");
      const domain = await storedDomain(context, input.domainId);
      const receipt = domainDnsReceiptSchema.safeParse(
        await deps.bearer(context, "tm_read_domain_dns_proof", {
          p_domain_id: domain.id,
          p_challenge_id: input.dnsChallengeId,
        }),
      );
      if (!receipt.success) throw new AuthError("Current DNS proof required", 409);
      const instant = now();
      // Vale até o fim da prova DNS (concessão); o ingresso para de servir assim que o recibo é gravado.
      const expiresAt = Math.min(
        Date.parse(receipt.data.proof.expiresAt),
        Date.parse(key.notAfter),
      );
      if (expiresAt <= instant.getTime()) throw new AuthError("Current DNS proof required", 409);
      const challenge = issueRoutingChallenge(
        context.identity,
        domain,
        receipt.data,
        { projectId, keyId: key.keyId, expiresAt: new Date(expiresAt).toISOString() },
        instant,
      );
      const saved = routingChallengeSchema.safeParse(
        await deps.privateRpc("tm_issue_routing_challenge", {
          p_actor: actorId,
          p_challenge: challenge,
        }),
      );
      if (!saved.success || saved.data.id !== challenge.id || saved.data.nonce !== challenge.nonce)
        throw new AuthError("Invalid saved routing challenge", 503);
      return {
        challengeId: saved.data.id,
        keyId: saved.data.keyId,
        expiresAt: saved.data.expiresAt,
        probeUrl: `https://${saved.data.hostname}${ROUTING_PROBE_PATH}`,
      };
    },

    /** 4. Busca a prova assinada no próprio domínio (HTTPS) e grava o recibo uma única vez. */
    async verifyRouting(context: C, input: { domainId: string }) {
      const actorId = actor(context);
      const verify = createPersistedRoutingVerifier(
        {
          read: (_identity, domainId) =>
            deps.privateRpc("tm_read_routing_challenge", { p_actor: actorId, p_domain: domainId }),
          record: (_identity, receipt) =>
            deps.privateRpc("tm_record_routing_receipt", { p_actor: actorId, p_receipt: receipt }),
          readKey: (keyId) => usableKey(context, keyId, "public"),
        },
        {
          timeoutMs: LIFECYCLE_POLICY.routingTimeoutMs,
          maxBytes: LIFECYCLE_POLICY.routingMaxBytes,
          now,
        },
        deps.network,
      );
      return verify(context.identity, input.domainId);
    },

    /** 5. Ativação: bloqueada por padrão (TM_DOMAIN_ACTIVATION_ENABLED). Exige recibo válido no banco. */
    async activate(
      context: C,
      input: { domainId: string; expectedRevision: number; challengeId: string },
    ) {
      const actorId = actor(context);
      const config = deps.config();
      if (!config.activationEnabled) throw new AuthError("Domain activation disabled", 423);
      const projectId = requireProject(config);
      return createDomainActivator((_identity, value) =>
        deps.privateRpc("tm_activate_domain", {
          p_actor: actorId,
          p_domain: value.domainId,
          p_revision: value.expectedRevision,
          p_project: value.projectId,
          p_challenge: value.challengeId,
        }),
      )(context.identity, {
        domainId: input.domainId,
        expectedRevision: input.expectedRevision,
        challengeId: input.challengeId,
        projectId,
      });
    },

    /** 6. Estado operacional: etapa atual, próxima ação e situação do chaveiro (sem segredos). */
    async status(context: C, input: { domainId: string }) {
      const actorId = actor(context);
      const raw = await deps.privateRpc("tm_read_domain_lifecycle", {
        p_actor: actorId,
        p_domain: input.domainId,
      });
      if (raw === null) throw new AuthError("Domain not found", 404);
      const state = lifecycleSchema.safeParse(raw);
      if (!state.success || state.data.domain.id !== input.domainId)
        throw new AuthError("Invalid domain lifecycle", 503);
      const stage = lifecycleStage(state.data, now());
      const config = deps.config();
      return {
        ...state.data,
        stage,
        nextAction:
          stage === "routing_verified" && !config.activationEnabled
            ? "activation_disabled"
            : stage === "routing_verified" && state.data.clinicActive !== true
              ? "activate_clinic_first"
              : NEXT_ACTION[stage],
        keyring: describeKeyring(config),
      };
    },

    // Chaves de roteamento (Super ADM). Só a chave PÚBLICA trafega; a privada fica no cofre do servidor.
    async registerKey(
      context: C,
      input: { keyId: string; publicKeyPem: string; notBefore: string; notAfter: string },
    ) {
      const actorId = actor(context);
      const projectId = requireProject(deps.config());
      const digest = publicKeyPemDigest(input.publicKeyPem);
      return deps.privateRpc("tm_register_routing_key", {
        p_actor: actorId,
        p_project: projectId,
        p_key: input.keyId,
        p_public_key_digest: digest,
        p_not_before: input.notBefore,
        p_not_after: input.notAfter,
      });
    },
    async activateKey(context: C, input: { keyId: string; expectedRevision: number }) {
      const actorId = actor(context);
      const projectId = requireProject(deps.config());
      return deps.privateRpc("tm_activate_routing_key", {
        p_actor: actorId,
        p_project: projectId,
        p_key: input.keyId,
        p_expected_revision: input.expectedRevision,
      });
    },
    async revokeKey(context: C, input: { keyId: string; expectedRevision: number }) {
      const actorId = actor(context);
      const projectId = requireProject(deps.config());
      return createRoutingKeyRevoker((_identity, value) =>
        deps.privateRpc("tm_revoke_routing_key", {
          p_actor: actorId,
          p_project: value.projectId,
          p_key: value.keyId,
          p_expected_revision: value.expectedRevision,
        }),
      )(context.identity, {
        projectId,
        keyId: input.keyId,
        expectedRevision: input.expectedRevision,
      });
    },
    async listKeys(context: C, input: { after?: string | undefined }) {
      actor(context);
      const projectId = requireProject(deps.config());
      const page = await inventory(context.identity, {
        projectId,
        limit: 100,
        ...(input.after ? { after: input.after } : {}),
      });
      return { ...page, keyring: describeKeyring(deps.config()) };
    },
    async keyAudit(context: C, input: { keyId: string; before?: string | undefined }) {
      const actorId = actor(context);
      const projectId = requireProject(deps.config());
      return createRoutingKeyAuditReader((_identity, value) =>
        deps.privateRpc("tm_read_routing_key_audit", {
          p_actor: actorId,
          p_project: value.projectId,
          p_key: value.keyId,
          p_before: value.before ?? null,
          p_limit: value.limit,
        }),
      )(context.identity, {
        projectId,
        keyId: input.keyId,
        ...(input.before ? { before: input.before } : {}),
      });
    },
  };
}
export type DomainLifecycleService<C extends LifecycleContext> = ReturnType<
  typeof createDomainLifecycleService<C>
>;
