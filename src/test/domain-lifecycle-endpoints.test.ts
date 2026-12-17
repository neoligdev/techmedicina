// @vitest-environment node
// Endpoints White Label de ponta a ponta sobre o estado simulado do Cloud (base + A–C + D–H) com a 055 local.
// Dados 100% sintéticos. A "rede" da sonda HTTPS é simulada: o verificador busca a prova chamando o próprio
// handler de /.well-known/plugpix-routing, que assina com a chave sintética do "cofre" de teste.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthError } from "@/lib/auth/guards.server";
import type { AuthenticatedIdentity } from "@/lib/auth/core";
import { createDomainLifecycleService } from "@/lib/white-label/domain-lifecycle.server";
import { createDomainLifecycleHandlers } from "@/lib/white-label/domain-lifecycle-handlers.server";
import { createRoutingIngressHandler } from "@/lib/white-label/routing-ingress.server";
import { DatabaseError, type PrivateRpc } from "@/lib/white-label/private-rpc.server";
import { loadRoutingConfig } from "@/lib/white-label/routing-keyring.server";
import {
  CLINIC,
  OPERATOR,
  OTHER_CLINIC,
  as,
  syntheticKey,
  whiteLabelDb,
  type SyntheticKey,
} from "./white-label-harness";

type Ctx = { identity: AuthenticatedIdentity };
let db: PGlite;
let project: string;
let key: SyntheticKey;
let env: Record<string, string | undefined>;
let current: Ctx | null;
let clock: () => Date;
const zone = new Map<string, string[][]>();
const admin: Ctx = { identity: { userId: OPERATOR, globalRole: "super_admin", links: [] } };
const clinicAdmin: Ctx = {
  identity: {
    userId: randomUUID(),
    links: [{ clinicId: CLINIC, role: "admin_clinica" }],
  } as unknown as AuthenticatedIdentity,
};

const argTypes = new Map<string, string[][]>();
async function loadTypes(name: string) {
  if (!argTypes.has(name)) {
    await as(db, "owner");
    const rows = (
      await db.query<{ names: string[]; types: string[] }>(
        "SELECT proargnames AS names, (SELECT array_agg(format_type(t,NULL) ORDER BY o) FROM unnest(proargtypes) WITH ORDINALITY u(t,o)) AS types FROM pg_proc WHERE proname=$1 AND pronamespace='public'::regnamespace",
        [name],
      )
    ).rows[0]!;
    argTypes.set(
      name,
      rows.names.map((n, i) => [n, rows.types[i]!]),
    );
  }
}
async function call(name: string, args: Record<string, unknown>) {
  const types = new Map(argTypes.get(name)!.map(([n, t]) => [n!, t!]));
  const entries = Object.entries(args);
  const sql = entries.map(([n], i) => `${n} => $${i + 1}::${types.get(n)}`).join(", ");
  const params = entries.map(([, v]) =>
    v !== null && typeof v === "object" ? JSON.stringify(v) : v,
  );
  return (await db.query<{ r: unknown }>(`SELECT public.${name}(${sql}) AS r`, params)).rows[0]!.r;
}
const privateRpc: PrivateRpc = async (name, args) => {
  await loadTypes(name);
  await as(db, "service_role");
  try {
    return await call(name, args);
  } catch (error) {
    const code = (error as { code?: string }).code ?? "XX000";
    throw new DatabaseError(code, 400);
  }
};
// Mesmo mapeamento de erros do transporte com bearer (clinic-branding-runtime.query).
function bearerError(error: unknown): never {
  const code = (error as { code?: string }).code;
  if (code === "40001" || code === "23505") throw new AuthError("Conflict", 409);
  if (code === "42501") throw new AuthError("Denied", 403);
  if (code === "22023") throw new AuthError("Invalid input", 400);
  throw new Error("Unavailable");
}
const service = () =>
  createDomainLifecycleService<Ctx>({
    bearer: async (context, name, args) => {
      await loadTypes(name);
      await as(db, "authenticated", context.identity.userId);
      try {
        return await call(name, args);
      } catch (error) {
        bearerError(error);
      }
    },
    readDomain: async (context, domainId) => {
      await as(db, "authenticated", context.identity.userId);
      return (
        (
          await db.query<{ d: unknown }>(
            "SELECT jsonb_build_object('id',id,'clinic_id',clinic_id,'hostname',hostname,'environment',environment,'status',status,'revision',revision,'created_at',created_at) AS d FROM public.tm_clinic_domains WHERE id=$1",
            [domainId],
          )
        ).rows[0]?.d ?? null
      );
    },
    privateRpc,
    config: () => loadRoutingConfig(env),
    txtLookup: async (name) => zone.get(name) ?? [],
    network: {
      resolve: async () => [{ address: "93.184.216.34", family: 4 }],
      exchange: async (target) => {
        const response = await ingress(
          new Request(`https://${target.hostname}/.well-known/plugpix-routing`),
        );
        // Impressão digital do certificado: valor sintético da rede simulada.
        return {
          status: response.status,
          body: Buffer.from(await response.text()),
          certificateFingerprint: "a".repeat(64),
        };
      },
    },
    now: () => clock(),
  });
const ingress = (request: Request) =>
  createRoutingIngressHandler({
    privateRpc,
    config: () => loadRoutingConfig(env),
    now: () => clock(),
  })(request);
const handlers = () => createDomainLifecycleHandlers<Ctx>(async () => current, service());

async function post(
  body: unknown,
  headers: Record<string, string> = { "content-type": "application/json" },
) {
  const response = await handlers().POST(
    new Request("https://app.example.com/api/platform/domain-lifecycle", {
      method: "POST",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
  const json = (await response.json()) as Record<string, unknown> & {
    result: Record<string, unknown>;
  };
  return { status: response.status, json, text: JSON.stringify(json) };
}
async function get(query: string) {
  const response = await handlers().GET(
    new Request(`https://app.example.com/api/platform/domain-lifecycle?${query}`),
  );
  const json = (await response.json()) as Record<string, unknown>;
  return { status: response.status, json, text: JSON.stringify(json) };
}
async function reserve(
  clinic = CLINIC,
  environment: "clinic_portal" | "patient_pwa" = "clinic_portal",
) {
  await as(db, "authenticated", OPERATOR);
  return (
    await db.query<{ r: { id: string; hostname: string; revision: number } }>(
      "SELECT public.tm_reserve_domain($1,$2,$3) AS r",
      [clinic, `qa-${randomUUID().slice(0, 8)}.homologacao-plugpix.com.br`, environment],
    )
  ).rows[0]!.r;
}
async function domainRow(id: string) {
  await as(db, "owner");
  return (
    await db.query<{ status: string; revision: number }>(
      "SELECT status,revision FROM public.tm_clinic_domains WHERE id=$1",
      [id],
    )
  ).rows[0]!;
}
/** Leva um domínio sintético até o recibo de roteamento gravado. */
async function throughRouting(environment: "clinic_portal" | "patient_pwa" = "clinic_portal") {
  const domain = await reserve(CLINIC, environment);
  const issued = await post({
    action: "issue_dns_challenge",
    domainId: domain.id,
    expectedRevision: domain.revision,
  });
  const record = issued.json.result["record"] as { name: string; value: string };
  zone.set(record.name, [[record.value]]);
  const dnsChallengeId = (issued.json.result["challenge"] as { id: string }).id;
  expect((await post({ action: "verify_dns", domainId: domain.id })).status).toBe(200);
  const routing = await post({
    action: "issue_routing_challenge",
    domainId: domain.id,
    dnsChallengeId,
  });
  expect(routing.status).toBe(201);
  const verified = await post({ action: "verify_routing", domainId: domain.id });
  expect(verified.status).toBe(200);
  return {
    domain,
    dnsChallengeId,
    routingChallengeId: routing.json.result["challengeId"] as string,
  };
}

beforeAll(async () => {
  db = await whiteLabelDb();
}, 120000);
afterAll(async () => db?.close());
/** Projeto e chave sintéticos novos, cadastrados e ativados pela própria API. */
async function freshKey() {
  clock = () => new Date();
  current = admin;
  project = randomUUID();
  key = syntheticKey();
  env = {
    TM_ROUTING_PROJECT_ID: project,
    TM_ROUTING_ACTIVE_KEY_ID: key.keyId,
    TM_ROUTING_SIGNING_KEYS: JSON.stringify({ [key.keyId]: key.privatePem }),
  };
  const registered = await post({
    action: "register_key",
    keyId: key.keyId,
    publicKeyPem: key.publicPem,
    notBefore: new Date(Date.now() - 60000).toISOString(),
    notAfter: new Date(Date.now() + 30 * 86400000).toISOString(),
  });
  expect(registered.status).toBe(201);
  expect(
    (await post({ action: "activate_key", keyId: key.keyId, expectedRevision: 1 })).status,
  ).toBe(200);
}
beforeEach(freshKey);

describe("ciclo completo", () => {
  it("DNS → roteamento assinado → recibo; ativação bloqueada por padrão; prova não reaproveitável", async () => {
    const domain = await reserve();
    let status = await get(`view=status&domainId=${domain.id}`);
    expect(status.json).toMatchObject({ stage: "reserved", nextAction: "issue_dns_challenge" });
    expect(status.json["keyring"]).toMatchObject({
      projectConfigured: true,
      activeKeyId: key.keyId,
      loadedKeys: [{ keyId: key.keyId, publicKeyDigest: key.digest }],
      activationEnabled: false,
    });

    const issued = await post({
      action: "issue_dns_challenge",
      domainId: domain.id,
      expectedRevision: domain.revision,
    });
    expect(issued.status).toBe(201);
    const record = issued.json.result["record"] as { name: string; type: string; value: string };
    expect(record).toMatchObject({ name: `_plugpix-verification.${domain.hostname}`, type: "TXT" });
    expect((await get(`view=status&domainId=${domain.id}`)).json).toMatchObject({
      stage: "awaiting_dns",
      nextAction: "verify_dns",
    });
    // Revisão antiga: conflito (idempotência otimista).
    expect(
      (
        await post({
          action: "issue_dns_challenge",
          domainId: domain.id,
          expectedRevision: domain.revision,
        })
      ).status,
    ).toBe(409);

    // TXT ainda não criado: não confirma.
    expect((await post({ action: "verify_dns", domainId: domain.id })).status).toBe(409);
    zone.set(record.name, [["outro-valor"], [record.value]]);
    const dns = await post({ action: "verify_dns", domainId: domain.id });
    expect(dns.status).toBe(200);
    // A mesma prova não é gravada duas vezes (desafio consumido).
    expect((await post({ action: "verify_dns", domainId: domain.id })).status).toBe(409);
    expect((await get(`view=status&domainId=${domain.id}`)).json).toMatchObject({
      stage: "dns_verified",
    });

    const dnsChallengeId = (issued.json.result["challenge"] as { id: string }).id;
    const routing = await post({
      action: "issue_routing_challenge",
      domainId: domain.id,
      dnsChallengeId,
    });
    expect(routing.status).toBe(201);
    expect(routing.json.result).toMatchObject({
      keyId: key.keyId,
      probeUrl: `https://${domain.hostname}/.well-known/plugpix-routing`,
    });
    expect(routing.text).not.toMatch(/nonce/);
    expect((await get(`view=status&domainId=${domain.id}`)).json).toMatchObject({
      stage: "awaiting_routing",
    });

    // O ingresso responde só no próprio hostname e assina o desafio atual.
    const served = await ingress(
      new Request(`https://${domain.hostname}/.well-known/plugpix-routing`),
    );
    expect(served.status).toBe(200);
    const signed = JSON.parse(await served.text()) as {
      challenge: { id: string; hostname: string };
      signature: string;
    };
    expect(signed.challenge).toMatchObject({
      id: routing.json.result["challengeId"],
      hostname: domain.hostname,
    });

    const verified = await post({ action: "verify_routing", domainId: domain.id });
    expect(verified.status).toBe(200);
    expect(verified.json.result).toMatchObject({
      domainId: domain.id,
      keyId: key.keyId,
      publicKeyDigest: key.digest,
    });
    // Consumido: o ingresso para de servir e o recibo não é gravado de novo.
    expect(
      (await ingress(new Request(`https://${domain.hostname}/.well-known/plugpix-routing`))).status,
    ).toBe(404);
    expect((await post({ action: "verify_routing", domainId: domain.id })).status).toBe(409);

    status = await get(`view=status&domainId=${domain.id}`);
    expect(status.json).toMatchObject({
      stage: "routing_verified",
      nextAction: "activation_disabled",
    });
    const activation = await post({
      action: "activate",
      domainId: domain.id,
      expectedRevision: (status.json["domain"] as { revision: number }).revision,
      challengeId: routing.json.result["challengeId"],
    });
    expect(activation.status).toBe(423);
    expect(await domainRow(domain.id)).toMatchObject({ status: "pending_verification" });
  });

  it("com a ativação liberada explicitamente (domínio sintético local), ativa uma vez e só com o recibo", async () => {
    const { domain, routingChallengeId } = await throughRouting();
    env["TM_DOMAIN_ACTIVATION_ENABLED"] = "true";
    const { revision } = await domainRow(domain.id);
    // Clínica inativa: a ativação é recusada pelo banco e o estado indica o motivo.
    expect((await get(`view=status&domainId=${domain.id}`)).json).toMatchObject({
      clinicActive: false,
      nextAction: "activate_clinic_first",
    });
    expect(
      (
        await post({
          action: "activate",
          domainId: domain.id,
          expectedRevision: revision,
          challengeId: routingChallengeId,
        })
      ).status,
    ).toBe(409);
    await as(db, "owner");
    await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [OPERATOR]);
    await db.query("UPDATE public.tm_clinics SET is_active=true WHERE id=$1", [CLINIC]);
    expect(
      (
        await post({
          action: "activate",
          domainId: domain.id,
          expectedRevision: revision,
          challengeId: randomUUID(),
        })
      ).status,
    ).toBe(409);
    const ok = await post({
      action: "activate",
      domainId: domain.id,
      expectedRevision: revision,
      challengeId: routingChallengeId,
    });
    expect(ok.status).toBe(200);
    expect(ok.json.result).toMatchObject({ status: "active", revision: revision + 1 });
    expect(
      (
        await post({
          action: "activate",
          domainId: domain.id,
          expectedRevision: revision,
          challengeId: routingChallengeId,
        })
      ).status,
    ).toBe(409);
    const active = await get(`view=status&domainId=${domain.id}`);
    expect(active.json).toMatchObject({ stage: "active", nextAction: "none" });
    // Vinculação permanente (056): a validade da prova inicial é só histórico; passada, segue "active".
    const validUntil = Date.parse((active.json["activation"] as { validUntil: string }).validUntil);
    expect(validUntil).toBeGreaterThan(Date.now() + 6 * 86400000);
    clock = () => new Date(validUntil + 1000);
    expect((await get(`view=status&domainId=${domain.id}`)).json).toMatchObject({
      stage: "active",
      nextAction: "none",
    });
    await as(db, "owner");
    await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [OPERATOR]);
    await db.query("UPDATE public.tm_clinics SET is_active=false WHERE id=$1", [CLINIC]);
  });
});

describe("proteções", () => {
  it("exige sessão e Super ADM em todas as operações", async () => {
    const domain = await reserve();
    current = null;
    expect((await get(`view=status&domainId=${domain.id}`)).status).toBe(401);
    expect((await post({ action: "verify_dns", domainId: domain.id })).status).toBe(401);
    current = clinicAdmin;
    for (const body of [
      { action: "issue_dns_challenge", domainId: domain.id, expectedRevision: domain.revision },
      { action: "verify_dns", domainId: domain.id },
      {
        action: "register_key",
        keyId: "x",
        publicKeyPem: key.publicPem,
        notBefore: new Date().toISOString(),
        notAfter: new Date(Date.now() + 86400000).toISOString(),
      },
      { action: "revoke_key", keyId: key.keyId, expectedRevision: 2 },
    ])
      expect((await post(body)).status).toBe(403);
    expect((await get(`view=keys`)).status).toBe(403);
  });

  it("valida entradas estritamente", async () => {
    expect((await post({ action: "verify_dns", domainId: "x" })).status).toBe(400);
    expect((await post({ action: "verify_dns", domainId: randomUUID(), extra: 1 })).status).toBe(
      400,
    );
    expect((await post({ action: "desconhecida" })).status).toBe(400);
    expect((await post("{", { "content-type": "application/json" })).status).toBe(400);
    expect(
      (
        await post(
          { action: "verify_dns", domainId: randomUUID() },
          { "content-type": "text/plain" },
        )
      ).status,
    ).toBe(415);
    expect(
      (
        await post({
          action: "register_key",
          keyId: "k",
          publicKeyPem: "x".repeat(5000),
          notBefore: "a",
          notAfter: "b",
        })
      ).status,
    ).toBe(413);
    expect((await get("view=status")).status).toBe(400);
    expect((await get(`view=status&domainId=${randomUUID()}&x=1`)).status).toBe(400);
    expect((await get(`view=status&domainId=${randomUUID()}`)).status).toBe(404);
  });

  it("recusa material privado no cadastro sem ecoá-lo e não expõe segredos nas respostas", async () => {
    const other = syntheticKey();
    const refused = await post({
      action: "register_key",
      keyId: other.keyId,
      publicKeyPem: other.privatePem.slice(0, 1000),
      notBefore: new Date().toISOString(),
      notAfter: new Date(Date.now() + 86400000).toISOString(),
    });
    expect(refused.status).toBe(400);
    expect(refused.text).not.toMatch(/PRIVATE|BEGIN/);
    const keys = await get("view=keys");
    expect(keys.status).toBe(200);
    expect(keys.text).not.toMatch(/PRIVATE|BEGIN/);
    expect(keys.json["keys"]).toEqual([
      expect.objectContaining({ keyId: key.keyId, isActive: true, publicKeyDigest: key.digest }),
    ]);
    const audit = await get(`view=key-audit&keyId=${key.keyId}`);
    expect((audit.json["entries"] as { action: string }[]).map((e) => e.action)).toEqual([
      "routing_key_activated",
      "routing_key_registered",
    ]);
  });

  it("prova de outro domínio não serve (isolamento entre clínicas) e desafio DNS alheio é recusado", async () => {
    const a = await throughRouting();
    // Domínio da clínica B com desafio de roteamento vigente.
    const b = await reserve(OTHER_CLINIC);
    const issued = await post({
      action: "issue_dns_challenge",
      domainId: b.id,
      expectedRevision: b.revision,
    });
    const record = issued.json.result["record"] as { name: string; value: string };
    zone.set(record.name, [[record.value]]);
    await post({ action: "verify_dns", domainId: b.id });
    // Prova DNS do domínio A usada para o domínio B: recusada.
    expect(
      (
        await post({
          action: "issue_routing_challenge",
          domainId: b.id,
          dnsChallengeId: a.dnsChallengeId,
        })
      ).status,
    ).toBe(409);
    const bDns = (issued.json.result["challenge"] as { id: string }).id;
    expect(
      (await post({ action: "issue_routing_challenge", domainId: b.id, dnsChallengeId: bDns }))
        .status,
    ).toBe(201);
    // Resposta assinada para A apresentada no lugar de B: não confirma e não consome o desafio de B.
    const svc = createDomainLifecycleService<Ctx>({
      bearer: async () => null,
      readDomain: async () => null,
      privateRpc,
      config: () => loadRoutingConfig(env),
      txtLookup: async () => [],
      network: {
        resolve: async () => [{ address: "93.184.216.34", family: 4 }],
        exchange: async () => ({
          status: 200,
          certificateFingerprint: "a".repeat(64),
          body: Buffer.from(
            JSON.stringify({
              version: 1,
              algorithm: "Ed25519",
              challenge: { id: a.routingChallengeId },
              servedAt: new Date().toISOString(),
              signature: "A".repeat(86),
            }),
          ),
        }),
      },
    });
    await expect(svc.verifyRouting(admin, { domainId: b.id })).rejects.toMatchObject({
      status: 409,
    });
    expect(
      (await ingress(new Request(`https://${b.hostname}/.well-known/plugpix-routing`))).status,
    ).toBe(200);
  });

  it("desafio de roteamento expirado não é assinado nem aceito", async () => {
    const domain = await reserve();
    const issued = await post({
      action: "issue_dns_challenge",
      domainId: domain.id,
      expectedRevision: domain.revision,
    });
    const record = issued.json.result["record"] as { name: string; value: string };
    zone.set(record.name, [[record.value]]);
    await post({ action: "verify_dns", domainId: domain.id });
    await post({
      action: "issue_routing_challenge",
      domainId: domain.id,
      dnsChallengeId: (issued.json.result["challenge"] as { id: string }).id,
    });
    clock = () => new Date(Date.now() + 8 * 86400000);
    expect(
      (await ingress(new Request(`https://${domain.hostname}/.well-known/plugpix-routing`))).status,
    ).toBe(404);
    expect((await post({ action: "verify_routing", domainId: domain.id })).status).toBe(409);
  });

  it("chave do cofre divergente da cadastrada, chave revogada ou projeto ausente bloqueiam a emissão", async () => {
    const domain = await reserve();
    const issued = await post({
      action: "issue_dns_challenge",
      domainId: domain.id,
      expectedRevision: domain.revision,
    });
    const record = issued.json.result["record"] as { name: string; value: string };
    zone.set(record.name, [[record.value]]);
    await post({ action: "verify_dns", domainId: domain.id });
    const dnsChallengeId = (issued.json.result["challenge"] as { id: string }).id;
    const impostor = syntheticKey(key.keyId);
    env["TM_ROUTING_SIGNING_KEYS"] = JSON.stringify({ [key.keyId]: impostor.privatePem });
    expect(
      (await post({ action: "issue_routing_challenge", domainId: domain.id, dnsChallengeId }))
        .status,
    ).toBe(503);
    env["TM_ROUTING_SIGNING_KEYS"] = "{não é json";
    expect(
      (await post({ action: "issue_routing_challenge", domainId: domain.id, dnsChallengeId }))
        .status,
    ).toBe(503);
    env["TM_ROUTING_SIGNING_KEYS"] = JSON.stringify({ [key.keyId]: key.privatePem });
    const revoked = await post({ action: "revoke_key", keyId: key.keyId, expectedRevision: 2 });
    expect(revoked.status).toBe(200);
    expect(
      (await post({ action: "issue_routing_challenge", domainId: domain.id, dnsChallengeId }))
        .status,
    ).toBe(503);
    delete env["TM_ROUTING_PROJECT_ID"];
    expect(
      (await post({ action: "issue_routing_challenge", domainId: domain.id, dnsChallengeId }))
        .status,
    ).toBe(503);
  });
});

describe("ingresso /.well-known/plugpix-routing", () => {
  it("só GET, sem consulta, no próprio host, sem host encaminhado divergente e com a chave no cofre", async () => {
    const domain = await reserve();
    const issued = await post({
      action: "issue_dns_challenge",
      domainId: domain.id,
      expectedRevision: domain.revision,
    });
    const record = issued.json.result["record"] as { name: string; value: string };
    zone.set(record.name, [[record.value]]);
    await post({ action: "verify_dns", domainId: domain.id });
    await post({
      action: "issue_routing_challenge",
      domainId: domain.id,
      dnsChallengeId: (issued.json.result["challenge"] as { id: string }).id,
    });
    const url = `https://${domain.hostname}/.well-known/plugpix-routing`;
    expect((await ingress(new Request(url))).status).toBe(200);
    expect((await ingress(new Request(url, { method: "POST" }))).status).toBe(405);
    expect((await ingress(new Request(`${url}?x=1`))).status).toBe(404);
    expect(
      (
        await ingress(
          new Request("https://outro.homologacao-plugpix.com.br/.well-known/plugpix-routing"),
        )
      ).status,
    ).toBe(404);
    expect(
      (await ingress(new Request(url, { headers: { "x-forwarded-host": "atacante.example.org" } })))
        .status,
    ).toBe(404);
    expect(
      (await ingress(new Request("https://localhost/.well-known/plugpix-routing"))).status,
    ).toBe(404);
    const body = await (await ingress(new Request(url))).text();
    expect(body).not.toMatch(/PRIVATE|BEGIN|token/);
    env["TM_ROUTING_SIGNING_KEYS"] = JSON.stringify({});
    expect((await ingress(new Request(url))).status).toBe(503);
  });
});

describe("vinculação permanente do domínio ativo (056)", () => {
  const DAY = 86400000;
  async function setClinicActive(active: boolean, clinic = CLINIC) {
    await as(db, "owner");
    await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [OPERATOR]);
    await db.query("UPDATE public.tm_clinics SET is_active=$2 WHERE id=$1", [clinic, active]);
  }
  /** Domínio do PWA do paciente levado até "active" pelo fluxo normal (ativação liberada só no teste). */
  async function activePatientDomain() {
    const { domain, routingChallengeId } = await throughRouting("patient_pwa");
    env["TM_DOMAIN_ACTIVATION_ENABLED"] = "true";
    await setClinicActive(true);
    const { revision } = await domainRow(domain.id);
    const ok = await post({
      action: "activate",
      domainId: domain.id,
      expectedRevision: revision,
      challengeId: routingChallengeId,
    });
    expect(ok.status).toBe(200);
    return { domain, validUntil: Date.parse(ok.json.result["validUntil"] as string) };
  }
  /** Paciente sintético com leitura de JORNADA e hidratação na clínica. */
  async function patient(clinic = CLINIC, grants = true) {
    const uid = randomUUID(),
      pid = randomUUID(),
      mid = randomUUID();
    await as(db, "owner");
    await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [OPERATOR]);
    await db.query(
      "INSERT INTO public.tm_patients(id,clinic_id,user_id,is_active) VALUES($1,$2,$3,true)",
      [pid, clinic, uid],
    );
    await db.query(
      "INSERT INTO public.tm_memberships(id,clinic_id,user_id,role,is_active,patient_id) VALUES($1,$2,$3,'paciente',true,$4)",
      [mid, clinic, uid, pid],
    );
    if (grants)
      await db.query(
        "INSERT INTO public.tm_membership_grants(membership_id,resource,action) VALUES($1,'journey_shields','read'),($1,'hydration_records','read')",
        [mid],
      );
    return uid;
  }
  async function resolveAs(uid: string, hostname: string) {
    await as(db, "authenticated", uid);
    const row = (
      await db.query<{ journey: unknown; hydration: unknown }>(
        "SELECT public.tm_resolve_patient_journey_host($1) AS journey, public.tm_resolve_patient_hydration_host($1) AS hydration",
        [hostname],
      )
    ).rows[0]!;
    return row;
  }
  const expected = (hostname: string) => ({
    hostname,
    clinicId: CLINIC,
    environment: "patient_pwa",
    status: "active",
  });
  async function at<T>(instant: number, run: () => Promise<T>) {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(instant));
    try {
      return await run();
    } finally {
      vi.useRealTimers();
    }
  }

  it("permanece operacional após 7, 30 e 365 dias, após a expiração da prova inicial e sem o TXT no DNS", async () => {
    const start = Date.now();
    const { domain, validUntil } = await activePatientDomain();
    const uid = await patient();
    try {
      expect(await resolveAs(uid, domain.hostname)).toEqual({
        journey: expected(domain.hostname),
        hydration: expected(domain.hostname),
      });
      // A clínica não precisa manter o TXT de verificação depois da ativação.
      zone.clear();
      // A prova inicial vence por volta dos 7 dias (prazo do desafio DNS).
      expect(validUntil).toBeLessThan(start + 7 * DAY + 60000);
      for (const instant of [
        validUntil + 1000, // prova inicial (DNS e roteamento) expirada
        start + 7 * DAY,
        start + 30 * DAY,
        start + 365 * DAY,
      ]) {
        await at(instant, async () => {
          expect(await resolveAs(uid, domain.hostname)).toEqual({
            journey: expected(domain.hostname),
            hydration: expected(domain.hostname),
          });
          clock = () => new Date();
          current = admin;
          expect((await get(`view=status&domainId=${domain.id}`)).json).toMatchObject({
            stage: "active",
            nextAction: "none",
            domain: { status: "active" },
          });
        });
      }
      expect(await domainRow(domain.id)).toMatchObject({ status: "active" });
    } finally {
      await setClinicActive(false);
    }
  });

  it("permanece operacional após rotação, revogação e expiração da chave usada na ativação", async () => {
    const start = Date.now();
    const oldKey = key;
    const { domain } = await activePatientDomain();
    const uid = await patient();
    try {
      // Rotação: nova chave cadastrada e ativada; a antiga é revogada (auditado).
      const next = syntheticKey();
      expect(
        (
          await post({
            action: "register_key",
            keyId: next.keyId,
            publicKeyPem: next.publicPem,
            notBefore: new Date(Date.now() - 60000).toISOString(),
            notAfter: new Date(Date.now() + 400 * DAY - 120000).toISOString(),
          })
        ).status,
      ).toBe(201);
      expect(
        (await post({ action: "activate_key", keyId: next.keyId, expectedRevision: 1 })).status,
      ).toBe(200);
      env["TM_ROUTING_ACTIVE_KEY_ID"] = next.keyId;
      env["TM_ROUTING_SIGNING_KEYS"] = JSON.stringify({ [next.keyId]: next.privatePem });
      expect(
        (await post({ action: "revoke_key", keyId: oldKey.keyId, expectedRevision: 2 })).status,
      ).toBe(200);
      expect((await resolveAs(uid, domain.hostname)).journey).toEqual(expected(domain.hostname));

      // A nova chave segue servindo novos domínios.
      const other = await throughRouting("patient_pwa");
      expect(other.routingChallengeId).toBeTruthy();

      // Um ano depois a chave antiga, além de revogada, está fora da validade (30 dias).
      await at(start + 365 * DAY, async () => {
        expect(await resolveAs(uid, domain.hostname)).toEqual({
          journey: expected(domain.hostname),
          hydration: expected(domain.hostname),
        });
      });
    } finally {
      await setClinicActive(false);
    }
  });

  it("preserva isolamento, permissões e proteção contra apropriação do domínio", async () => {
    const { domain } = await activePatientDomain();
    const own = await patient();
    const foreign = await patient(OTHER_CLINIC);
    const noGrant = await patient(CLINIC, false);
    try {
      await at(Date.now() + 365 * DAY, async () => {
        expect((await resolveAs(own, domain.hostname)).journey).toEqual(expected(domain.hostname));
        // Paciente de outra clínica, sem permissão, operador ou anônimo: nada.
        expect(await resolveAs(foreign, domain.hostname)).toEqual({
          journey: null,
          hydration: null,
        });
        expect(await resolveAs(noGrant, domain.hostname)).toEqual({
          journey: null,
          hydration: null,
        });
        expect(await resolveAs(OPERATOR, domain.hostname)).toEqual({
          journey: null,
          hydration: null,
        });
        await as(db, "anon");
        await expect(
          db.query("SELECT public.tm_resolve_patient_journey_host($1)", [domain.hostname]),
        ).rejects.toMatchObject({ code: "42501" });
      });
      // O auxiliar de verificação da cadeia é privado.
      for (const role of ["authenticated", "anon"] as const) {
        await as(db, role, own);
        await expect(
          db.query("SELECT public.tm_domain_binding_established($1)", [domain.id]),
        ).rejects.toMatchObject({ code: "42501" });
      }
      // Outra clínica não consegue reservar o mesmo hostname.
      await as(db, "authenticated", OPERATOR);
      await expect(
        db.query("SELECT public.tm_reserve_domain($1,$2,'patient_pwa')", [
          OTHER_CLINIC,
          domain.hostname,
        ]),
      ).rejects.toBeTruthy();
      // Domínio da mesma clínica ainda não ativado não resolve.
      const pending = await throughRouting("patient_pwa");
      expect((await resolveAs(own, pending.domain.hostname)).journey).toBeNull();
      // Clínica desativada (operação explícita e auditada): para de resolver, mesmo dentro do prazo.
      await setClinicActive(false);
      expect((await resolveAs(own, domain.hostname)).journey).toBeNull();
      await setClinicActive(true);
      // Sem a evidência de ativação da revisão atual, não resolve.
      await as(db, "owner");
      await db.query("UPDATE public.tm_clinic_domains SET revision=revision+1 WHERE id=$1", [
        domain.id,
      ]);
      expect((await resolveAs(own, domain.hostname)).journey).toBeNull();
      await as(db, "owner");
      await db.query("UPDATE public.tm_clinic_domains SET revision=revision-1 WHERE id=$1", [
        domain.id,
      ]);
      expect((await resolveAs(own, domain.hostname)).journey).toEqual(expected(domain.hostname));
      await as(db, "owner");
      await db.query("DELETE FROM public.tm_domain_activations WHERE domain_id=$1", [domain.id]);
      expect((await resolveAs(own, domain.hostname)).journey).toBeNull();
    } finally {
      await setClinicActive(false);
    }
  });

  it("antes da 056 (estado anterior), o mesmo domínio deixava de resolver depois de 7 dias", async () => {
    const saved = db;
    db = await whiteLabelDb({ with056: false });
    try {
      await freshKey();
      const { domain } = await activePatientDomain();
      const uid = await patient();
      expect((await resolveAs(uid, domain.hostname)).journey).toEqual(expected(domain.hostname));
      await at(Date.now() + 8 * DAY, async () => {
        expect(await resolveAs(uid, domain.hostname)).toEqual({ journey: null, hydration: null });
      });
    } finally {
      await db.close();
      db = saved;
    }
  }, 120000);
});
