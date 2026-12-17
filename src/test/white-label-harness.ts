// Ambiente de teste White Label: estado simulado do Cloud (base + lotes A/B/C) com os lotes D–H aplicados
// exatamente como foram enviados e as migrações locais 055 e 056. Somente dados sintéticos.
import type { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import {
  createHash,
  generateKeyPairSync,
  randomBytes,
  randomUUID,
  type KeyObject,
} from "node:crypto";

export const OPERATOR = "11111111-1111-4111-8111-111111111111";
export const CLINIC = "22222222-2222-4222-8222-222222222222";
export const OTHER_CLINIC = "44444444-4444-4444-8444-444444444444";
export const PROJECT = "33333333-3333-4333-8333-333333333333";

export async function whiteLabelDb(options: { with055?: boolean; with056?: boolean } = {}) {
  // @ts-expect-error módulo .mjs de script, sem tipos
  const { cloudStateDb } = await import("../../scripts/build-cloud-batches-dh.mjs");
  const db = (await cloudStateDb()) as PGlite;
  for (const id of ["d", "e", "f", "g", "h"])
    await db.exec(
      await readFile(
        new URL(`../../database/cloud-batches/lote-${id}.sql`, import.meta.url),
        "utf8",
      ),
    );
  if (options.with055 !== false)
    await db.exec(
      await readFile(
        new URL("../../database/migrations/055_routing_key_lifecycle.sql", import.meta.url),
        "utf8",
      ),
    );
  // 056: vinculação permanente do domínio ativo (independe da validade da prova inicial e da chave).
  if (options.with055 !== false && options.with056 !== false)
    await db.exec(
      await readFile(
        new URL("../../database/migrations/056_permanent_domain_binding.sql", import.meta.url),
        "utf8",
      ),
    );
  await db.query(
    "INSERT INTO public.tm_platform_operators(user_id,role,is_active) VALUES($1,'super_admin',true)",
    [OPERATOR],
  );
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [OPERATOR]);
  await db.query(
    "INSERT INTO public.tm_clinics(id,name) VALUES($1,'Clínica sintética A'),($2,'Clínica sintética B')",
    [CLINIC, OTHER_CLINIC],
  );
  await db.query("SELECT set_config('request.jwt.claim.sub','',false)");
  return db;
}

/** Executa como um papel do Supabase; "owner" volta ao dono do banco. */
export async function as(
  db: PGlite,
  role: "owner" | "service_role" | "authenticated" | "anon",
  sub = "",
) {
  await db.exec("RESET ROLE");
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [sub]);
  if (role !== "owner") await db.exec(`SET ROLE ${role}`);
}

export async function rpc<T = unknown>(db: PGlite, sql: string, params: unknown[] = []) {
  return (await db.query<{ r: T }>(`SELECT ${sql} AS r`, params)).rows[0]!.r;
}

export type SyntheticKey = {
  keyId: string;
  privateKey: KeyObject;
  publicKey: KeyObject;
  digest: string;
  privatePem: string;
  publicPem: string;
};
export function syntheticKey(keyId = `qa-${randomUUID().slice(0, 8)}`): SyntheticKey {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  return {
    keyId,
    privateKey,
    publicKey,
    digest: createHash("sha256")
      .update(publicKey.export({ format: "der", type: "spki" }))
      .digest("hex"),
    privatePem: privateKey.export({ format: "pem", type: "pkcs8" }).toString(),
    publicPem: publicKey.export({ format: "pem", type: "spki" }).toString(),
  };
}

export async function registerAndActivate(db: PGlite, key: SyntheticKey, project = PROJECT) {
  await as(db, "service_role");
  const now = Date.now();
  const saved = await rpc<{ revision: number }>(
    db,
    "public.tm_register_routing_key($1,$2,$3,$4,$5,$6)",
    [
      OPERATOR,
      project,
      key.keyId,
      key.digest,
      new Date(now - 60000).toISOString(),
      new Date(now + 30 * 86400000).toISOString(),
    ],
  );
  return rpc(db, "public.tm_activate_routing_key($1,$2,$3,$4)", [
    OPERATOR,
    project,
    key.keyId,
    saved.revision,
  ]);
}

/** Reserva um domínio sintético, emite o desafio DNS e grava a prova DNS (como faria o verificador). */
export async function domainWithDnsProof(db: PGlite, clinic = CLINIC) {
  await as(db, "authenticated", OPERATOR);
  const domain = await rpc<{
    id: string;
    clinic_id: string;
    hostname: string;
    environment: string;
    revision: number;
  }>(db, "public.tm_reserve_domain($1,$2,$3)", [
    clinic,
    `qa-${randomUUID().slice(0, 8)}.example.com`,
    "clinic_portal",
  ]);
  const dns = await rpc<{ id: string; revision: number; token: string }>(
    db,
    "public.tm_issue_domain_challenge($1,$2,$3,$4)",
    [
      domain.id,
      domain.revision,
      randomBytes(32).toString("hex"),
      new Date(Date.now() + 3600000).toISOString(),
    ],
  );
  domain.revision = dns.revision;
  await as(db, "service_role");
  const proof = await rpc<{ challengeId: string; proofDigest: string }>(
    db,
    "public.tm_record_domain_dns_proof($1,$2,$3,$4,$5,$6)",
    [OPERATOR, domain.id, dns.id, domain.revision, new Date().toISOString(), "b".repeat(64)],
  );
  return { domain, dnsChallengeId: dns.id, proof };
}
