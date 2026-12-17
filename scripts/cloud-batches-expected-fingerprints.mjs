// Calcula, numa simulação PGlite com os privilégios padrão do Cloud, as impressões digitais esperadas antes e depois de cada lote.
// Uso: node scripts/cloud-batches-expected-fingerprints.mjs "$PWD"
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
const repo = process.argv[2];
const db = new PGlite();
await db.exec(`
  CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
  CREATE ROLE sandbox_exec NOLOGIN BYPASSRLS; CREATE SCHEMA auth;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  GRANT USAGE ON SCHEMA auth TO anon,authenticated,service_role; GRANT EXECUTE ON FUNCTION auth.uid() TO anon,authenticated,service_role;
  GRANT USAGE ON SCHEMA public TO anon,authenticated,service_role,sandbox_exec;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon,authenticated,service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT,INSERT ON TABLES TO sandbox_exec;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE,SELECT,UPDATE ON SEQUENCES TO anon,authenticated,service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT,USAGE ON SEQUENCES TO sandbox_exec;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon,authenticated,service_role;`);
const files = readdirSync(`${repo}/database/migrations`)
  .filter((f) => /^(00[1-9]|01[0-3]|034|035|041|042|044)_/.test(f))
  .sort();
for (const f of files) await db.exec(readFileSync(`${repo}/database/migrations/${f}`, "utf8"));
const fp = `SELECT (SELECT md5(string_agg(p.proname||':'||pg_get_function_identity_arguments(p.oid)||':'||md5(pg_get_functiondef(p.oid))||':'||coalesce(p.proacl::text,''),'|' ORDER BY p.proname, pg_get_function_identity_arguments(p.oid))) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace) AS functions,
 (SELECT md5(string_agg(c.relname||':'||coalesce(c.relacl::text,''),'|' ORDER BY c.relname)) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','S')) AS relations,
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS nfunc`;
console.log("pre", JSON.stringify((await db.query(fp)).rows[0]));
for (const l of ["a", "b", "c"]) {
  await db.exec(readFileSync(`${repo}/database/cloud-batches/lote-${l}.sql`, "utf8"));
  console.log(l, JSON.stringify((await db.query(fp)).rows[0]));
}
