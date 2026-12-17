// Verifica os pacotes D–I JÁ GERADOS (sem regenerar nada) em outra versão do Postgres e com linhas que
// espelham o Cloud real (contagens lidas em 17/12/2026: 1 clínica inativa, 1 domínio reservado em
// pending_verification, 1 auditoria domain_reserved, 1 operador). Dados 100% sintéticos.
// Uso: TM_PGLITE_MODULE=/caminho/para/@electric-sql/pglite/dist/index.js node scripts/verify-cloud-batches-dh.mjs [lotes]
import { readFileSync } from "node:fs";
import { cloudStateDb, FINGERPRINT_SQL } from "./build-cloud-batches-dh.mjs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const manifest = JSON.parse(read("database/cloud-batches/manifest-dh.json"));
const ids = (process.argv[2] ?? "defghi").split("");
const { PGlite } = await import(process.env.TM_PGLITE_MODULE ?? "@electric-sql/pglite");
const db = await cloudStateDb(PGlite);
const version = (await db.query("SHOW server_version")).rows[0].server_version;
const fp = async () => (await db.query(FINGERPRINT_SQL)).rows[0];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fail = (msg) => {
  console.error(`FALHA: ${msg}`);
  process.exit(1);
};

// Espelho sintético das linhas existentes no Cloud.
const op = "00000000-0000-4000-8000-00000000aa01";
const clinic = "00000000-0000-4000-8000-00000000cc01";
await db.exec(`
  INSERT INTO public.tm_platform_operators(user_id,role,is_active) VALUES('${op}','super_admin',true);
  SELECT set_config('request.jwt.claim.sub','${op}',false);
  INSERT INTO public.tm_clinics(id,name) VALUES('${clinic}','Espelho sintético');
  INSERT INTO public.tm_clinic_domains(clinic_id,hostname,environment) VALUES('${clinic}','espelho.example.test','clinic_portal');
  SELECT set_config('request.jwt.claim.sub','',false);`);
await db.exec(`INSERT INTO public.tm_domain_audit(domain_id,actor_user_id,action)
  SELECT id,'${op}','domain_reserved' FROM public.tm_clinic_domains
  WHERE NOT EXISTS (SELECT 1 FROM public.tm_domain_audit)`);
const counts = async () =>
  (
    await db.query(`SELECT (SELECT count(*) FROM public.tm_clinics)::int c,(SELECT count(*) FROM public.tm_clinic_domains)::int d,
      (SELECT count(*) FROM public.tm_domain_audit)::int a,(SELECT status FROM public.tm_clinic_domains) s`)
  ).rows[0];
const seeded = await counts();
console.log(`Postgres ${version}; espelho`, JSON.stringify(seeded));

// Lotes destacados (ex.: J sobre o estado após H): aplica os anteriores antes de começar.
if (manifest[ids[0]].builtOn)
  for (const prior of "defghi") {
    await db.exec(read(`database/cloud-batches/lote-${prior}.sql`));
    if (prior === manifest[ids[0]].builtOn) break;
  }
const first = manifest[ids[0]].expectedBefore;
if (!same(await fp(), first)) fail(`estado inicial difere do esperado antes de ${ids[0]}`);

for (const id of ids) {
  const m = manifest[id];
  await db.exec(read(`database/cloud-batches/lote-${id}.sql`));
  if (!same(await fp(), m.expectedAfter)) fail(`lote ${id}: impressão digital pós difere`);
  let probe = "";
  try {
    await db.exec(read(`database/cloud-batches/sonda-lote-${id}.sql`));
  } catch (error) {
    probe = error.message;
  }
  const r = /PROBE_RESULT fail=\{(.*)\} ok=\{(.*)\}/.exec(probe);
  if (!r) fail(`lote ${id}: sonda sem resultado (${probe})`);
  if (r[1]) fail(`lote ${id}: sonda com falhas ${r[1]}`);
  if (!same(await fp(), m.expectedAfter)) fail(`lote ${id}: sonda deixou alterações`);
  await db.exec(read(`database/cloud-batches/lote-${id}-reversao.sql`));
  if (!same(await fp(), m.expectedBefore)) fail(`lote ${id}: reversão não restaura`);
  await db.exec(read(`database/cloud-batches/lote-${id}.sql`));
  if (!same(await fp(), m.expectedAfter)) fail(`lote ${id}: reaplicação difere`);
  if (!same(await counts(), seeded)) fail(`lote ${id}: linhas existentes alteradas`);
  console.log(
    `lote ${id}: ok (sonda ${r[2].split(",").length} verificações, 0 falhas; reversão e reaplicação ok)`,
  );
}
await db.close();
