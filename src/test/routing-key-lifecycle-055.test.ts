// @vitest-environment node
// Migração local 055 sobre o estado simulado do Cloud com D–H: cadastro e ativação auditados de chaves
// públicas, evidência somente de inclusão, leitura de ingresso sem reutilização e leitura do ciclo de vida.
import type { PGlite } from "@electric-sql/pglite";
import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  issueRoutingChallenge,
  type RoutingChallenge,
} from "@/lib/white-label/domain-routing-proof.server";
import type { AuthenticatedIdentity } from "@/lib/auth/core";
import {
  OPERATOR,
  PROJECT,
  as,
  domainWithDnsProof,
  registerAndActivate,
  rpc,
  syntheticKey,
  whiteLabelDb,
} from "./white-label-harness";

let db: PGlite;
const identity: AuthenticatedIdentity = { userId: OPERATOR, globalRole: "super_admin", links: [] };
const day = 86400000;
beforeAll(async () => {
  db = await whiteLabelDb();
}, 120000);
afterAll(async () => db?.close());

async function register(
  keyId: string,
  digest: string,
  notBefore = Date.now() - 60000,
  notAfter = Date.now() + 30 * day,
  actor = OPERATOR,
) {
  await as(db, "service_role");
  return rpc<{ revision: number; isActive: boolean }>(
    db,
    "public.tm_register_routing_key($1,$2,$3,$4,$5,$6)",
    [
      actor,
      PROJECT,
      keyId,
      digest,
      new Date(notBefore).toISOString(),
      new Date(notAfter).toISOString(),
    ],
  );
}
async function activate(keyId: string, revision: number, project = PROJECT) {
  await as(db, "service_role");
  return rpc<{ revision: number; isActive: boolean; changed: boolean }>(
    db,
    "public.tm_activate_routing_key($1,$2,$3,$4)",
    [OPERATOR, project, keyId, revision],
  );
}
async function issueRouting(keyId: string, project = PROJECT) {
  const { domain, dnsChallengeId } = await domainWithDnsProof(db);
  await as(db, "authenticated", OPERATOR);
  const receipt = await rpc(db, "public.tm_read_domain_dns_proof($1,$2)", [
    domain.id,
    dnsChallengeId,
  ]);
  await as(db, "owner");
  const stored = (
    await db.query<{ d: unknown }>(
      "SELECT to_jsonb(d) AS d FROM public.tm_clinic_domains d WHERE id=$1",
      [domain.id],
    )
  ).rows[0]!.d;
  const challenge = issueRoutingChallenge(identity, stored, receipt, {
    projectId: project,
    keyId,
    expiresAt: new Date(Date.now() + 15 * 60000).toISOString(),
  });
  await as(db, "service_role");
  await rpc(db, "public.tm_issue_routing_challenge($1,$2::jsonb)", [
    OPERATOR,
    JSON.stringify(challenge),
  ]);
  return { domain, challenge };
}
async function audit(keyId: string) {
  await as(db, "owner");
  return (
    await db.query<{ action: string; previous_revision: number | null; revision: number }>(
      "SELECT action,previous_revision,revision FROM public.tm_domain_routing_key_audit WHERE key_id=$1 ORDER BY occurred_at,revision",
      [keyId],
    )
  ).rows;
}

describe("privilégios", () => {
  it.each([
    "tm_register_routing_key(uuid,uuid,text,text,timestamptz,timestamptz)",
    "tm_activate_routing_key(uuid,uuid,text,integer)",
    "tm_read_routing_ingress(text)",
    "tm_read_domain_lifecycle(uuid,uuid)",
    "tm_reject_domain_evidence_mutation()",
  ])("%s: só dono e service_role", async (signature) => {
    await as(db, "owner");
    const row = (
      await db.query<Record<string, boolean>>(
        `SELECT has_function_privilege('anon','public.${signature}','execute') AS anon,
          has_function_privilege('authenticated','public.${signature}','execute') AS authenticated,
          has_function_privilege('service_role','public.${signature}','execute') AS service_role`,
      )
    ).rows[0]!;
    expect(row["anon"]).toBe(false);
    expect(row["authenticated"]).toBe(false);
    if (!signature.startsWith("tm_reject")) expect(row["service_role"]).toBe(true);
  });
});

describe("cadastro e ativação", () => {
  it("cadastra inativa, audita e não aceita o mesmo identificador nem a mesma chave pública", async () => {
    const k = syntheticKey();
    const saved = await register(k.keyId, k.digest);
    expect(saved).toMatchObject({ revision: 1, isActive: false });
    expect(await audit(k.keyId)).toEqual([
      { action: "routing_key_registered", previous_revision: null, revision: 1 },
    ]);
    await expect(register(k.keyId, syntheticKey().digest)).rejects.toMatchObject({ code: "23505" });
    await expect(register(`${k.keyId}-b`, k.digest)).rejects.toMatchObject({ code: "23505" });
  });

  it.each([
    ["identificador inválido", "chave com espaço", "a".repeat(64), 0, 30],
    ["resumo inválido", "qa-x", "A".repeat(64), 0, 30],
    ["fim antes do início", "qa-y", "c".repeat(64), 10, 5],
    ["validade acima de 400 dias", "qa-z", "d".repeat(64), 0, 401],
    ["já expirada", "qa-w", "e".repeat(64), -10, -1],
    ["início retroativo demais", "qa-v", "f".repeat(64), -2, 30],
  ])("recusa %s", async (_label, keyId, digest, startDays, endDays) => {
    await expect(
      register(keyId, digest, Date.now() + startDays * day, Date.now() + endDays * day),
    ).rejects.toMatchObject({
      code: "22023",
    });
  });

  it("recusa quem não é Super ADM ativo", async () => {
    await expect(
      register("qa-intruso", "9".repeat(64), Date.now(), Date.now() + day, randomUUID()),
    ).rejects.toMatchObject({
      code: "42501",
    });
  });

  it("ativa com revisão esperada, é idempotente, limita a duas ativas e não reativa revogada", async () => {
    const project = randomUUID();
    const keys = [syntheticKey(), syntheticKey(), syntheticKey()];
    await as(db, "service_role");
    for (const k of keys)
      await rpc(db, "public.tm_register_routing_key($1,$2,$3,$4,$5,$6)", [
        OPERATOR,
        project,
        k.keyId,
        k.digest,
        new Date().toISOString(),
        new Date(Date.now() + 10 * day).toISOString(),
      ]);
    await expect(activate(keys[0]!.keyId, 2, project)).rejects.toMatchObject({ code: "40001" });
    expect(await activate(keys[0]!.keyId, 1, project)).toMatchObject({
      revision: 2,
      isActive: true,
      changed: true,
    });
    expect(await activate(keys[0]!.keyId, 2, project)).toMatchObject({
      revision: 2,
      changed: false,
    });
    await activate(keys[1]!.keyId, 1, project);
    await expect(activate(keys[2]!.keyId, 1, project)).rejects.toMatchObject({ code: "22023" });
    // Rotação: revogar a antiga libera a vaga; a revogada nunca volta.
    await as(db, "service_role");
    await rpc(db, "public.tm_revoke_routing_key($1,$2,$3,$4)", [
      OPERATOR,
      project,
      keys[0]!.keyId,
      2,
    ]);
    expect(await activate(keys[2]!.keyId, 1, project)).toMatchObject({ isActive: true });
    await expect(activate(keys[0]!.keyId, 3, project)).rejects.toMatchObject({ code: "40001" });
    expect(await audit(keys[0]!.keyId)).toEqual([
      { action: "routing_key_registered", previous_revision: null, revision: 1 },
      { action: "routing_key_activated", previous_revision: 1, revision: 2 },
      { action: "routing_key_revoked", previous_revision: 2, revision: 3 },
    ]);
  });
});

describe("evidência somente de inclusão", () => {
  it.each(["tm_domain_routing_key_audit", "tm_domain_routing_audit", "tm_domain_routing_receipts"])(
    "%s recusa UPDATE, DELETE e TRUNCATE até para o dono",
    async (table) => {
      const k = syntheticKey();
      const project = randomUUID();
      await registerAndActivate(db, k, project);
      const { challenge } = await issueRouting(k.keyId, project);
      await as(db, "owner");
      if (table === "tm_domain_routing_receipts")
        // Linha sintética de recibo só para exercitar o gatilho (o fluxo real é testado nos endpoints).
        await db.query(
          "INSERT INTO public.tm_domain_routing_receipts(challenge_id,receipt,recorded_by) VALUES($1,'{}'::jsonb,$2)",
          [challenge.id, OPERATOR],
        );
      const before = (
        await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM public.${table}`)
      ).rows[0]!.n;
      expect(before).toBeGreaterThan(0);
      await expect(db.query(`DELETE FROM public.${table}`)).rejects.toMatchObject({
        code: "42501",
      });
      await expect(db.query(`TRUNCATE public.${table} CASCADE`)).rejects.toMatchObject({
        code: "42501",
      });
      const column = table === "tm_domain_routing_receipts" ? "recorded_by" : "actor_user_id";
      await expect(
        db.query(`UPDATE public.${table} SET ${column}=${column}`),
      ).rejects.toMatchObject({ code: "42501" });
      expect(
        (await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM public.${table}`)).rows[0]!
          .n,
      ).toBe(before);
    },
  );
  it("auditoria rejeita combinações incoerentes", async () => {
    const k = syntheticKey();
    await register(k.keyId, k.digest);
    await as(db, "owner");
    await expect(
      db.query(
        `INSERT INTO public.tm_domain_routing_key_audit(project_id,key_id,actor_user_id,action,previous_revision,revision,was_active,public_key_digest)
         VALUES($1,$2,$3,'routing_key_activated',NULL,1,false,$4)`,
        [PROJECT, k.keyId, OPERATOR, k.digest],
      ),
    ).rejects.toMatchObject({ code: "23514" });
  });
});

describe("leitura de ingresso", () => {
  it("serve só o desafio atual do domínio pendente, sem segredo, e nunca depois de consumido", async () => {
    const k = syntheticKey();
    const project = randomUUID();
    await registerAndActivate(db, k, project);
    const { domain, challenge } = await issueRouting(k.keyId, project);
    await as(db, "service_role");
    const served = await rpc<{ challenge: RoutingChallenge; key: Record<string, unknown> }>(
      db,
      "public.tm_read_routing_ingress($1)",
      [domain.hostname],
    );
    expect(served.challenge).toEqual(challenge);
    expect(served.key).toMatchObject({ keyId: k.keyId, publicKeyDigest: k.digest, isActive: true });
    expect(JSON.stringify(served)).not.toContain("PRIVATE");
    expect(
      await rpc(db, "public.tm_read_routing_ingress($1)", [domain.hostname.toUpperCase()]),
    ).toBeNull();
    expect(
      await rpc(db, "public.tm_read_routing_ingress($1)", ["inexistente.example.com"]),
    ).toBeNull();
    // Consumido (recibo gravado) => não serve mais.
    await as(db, "owner");
    await db.query(
      "UPDATE public.tm_domain_routing_challenges SET consumed_at=clock_timestamp() WHERE id=$1",
      [challenge.id],
    );
    await as(db, "service_role");
    expect(await rpc(db, "public.tm_read_routing_ingress($1)", [domain.hostname])).toBeNull();
  });

  it("não serve com chave revogada nem com desafio expirado", async () => {
    const k = syntheticKey();
    const project = randomUUID();
    const active = (await registerAndActivate(db, k, project)) as { revision: number };
    const first = await issueRouting(k.keyId, project);
    await as(db, "service_role");
    await rpc(db, "public.tm_revoke_routing_key($1,$2,$3,$4)", [
      OPERATOR,
      project,
      k.keyId,
      active.revision,
    ]);
    expect(await rpc(db, "public.tm_read_routing_ingress($1)", [first.domain.hostname])).toBeNull();
    const k2 = syntheticKey();
    await registerAndActivate(db, k2, project);
    const second = await issueRouting(k2.keyId, project);
    await as(db, "owner");
    await db.query(
      "UPDATE public.tm_domain_routing_challenges SET created_at=created_at-interval '1 hour',expires_at=clock_timestamp()-interval '1 second' WHERE id=$1",
      [second.challenge.id],
    );
    await as(db, "service_role");
    expect(
      await rpc(db, "public.tm_read_routing_ingress($1)", [second.domain.hostname]),
    ).toBeNull();
  });
});

describe("ciclo de vida", () => {
  it("mostra cada etapa sem tokens, nonces ou assinaturas e exige Super ADM", async () => {
    const k = syntheticKey();
    const project = randomUUID();
    await registerAndActivate(db, k, project);
    const { domain, challenge } = await issueRouting(k.keyId, project);
    await as(db, "service_role");
    const state = await rpc<Record<string, unknown>>(db, "public.tm_read_domain_lifecycle($1,$2)", [
      OPERATOR,
      domain.id,
    ]);
    expect(state).toMatchObject({
      domain: { id: domain.id, status: "pending_verification" },
      clinicActive: false,
      dnsChallenge: { id: challenge.dnsChallengeId },
      dnsProof: { challengeId: challenge.dnsChallengeId },
      routingChallenge: { id: challenge.id, keyId: k.keyId, consumedAt: null },
      routingReceipt: null,
      activation: null,
    });
    const text = JSON.stringify(state);
    expect(text).not.toContain(challenge.nonce);
    expect(text).not.toMatch(/token|nonce|signature/i);
    await expect(
      rpc(db, "public.tm_read_domain_lifecycle($1,$2)", [randomUUID(), domain.id]),
    ).rejects.toMatchObject({ code: "42501" });
    expect(
      await rpc(db, "public.tm_read_domain_lifecycle($1,$2)", [OPERATOR, randomUUID()]),
    ).toBeNull();
    void randomBytes;
  });
});
