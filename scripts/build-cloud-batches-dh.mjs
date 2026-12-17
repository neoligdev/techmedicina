// Gera os pacotes remotos D–H a partir das migrações SEM alterar seu conteúdo, numa simulação PGlite com os
// privilégios padrão observados no Cloud e o estado verificado após os lotes A/B/C (17/12/2026).
//
// Cada lote é UMA requisição (transação implícita única):
//   pré-condição  → impressões digitais exatas do esquema = estado esperado antes do lote
//   corpo         → migrações sem os BEGIN;/COMMIT; próprios
//   pós-condição  → impressões digitais exatas = estado simulado depois do lote + checagens semânticas
// A reversão de cada lote é gerada a partir da diferença real do catálogo e testada aqui: aplicar e reverter
// precisa devolver exatamente as impressões digitais anteriores. Qualquer divergência interrompe a geração.
// Uso: node scripts/build-cloud-batches-dh.mjs
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const sha = (text) => createHash("sha256").update(text).digest("hex");
const migrationFiles = readdirSync(new URL("database/migrations/", root));
const fileFor = (number) => {
  const found = migrationFiles.filter((file) => file.startsWith(`${number}_`));
  if (found.length !== 1) throw new Error(`migração ${number} ambígua ou ausente`);
  return found[0];
};
function body(file) {
  const text = read(`database/migrations/${file}`);
  const lines = text.split("\n");
  const own = lines.filter((line) => /^(BEGIN|COMMIT);\s*$/.test(line.trim()));
  if (own.length !== 0 && own.length !== 2) throw new Error(`${file}: BEGIN/COMMIT inesperado`);
  return {
    file,
    sha: sha(text),
    sql: lines.filter((line) => !/^(BEGIN|COMMIT);\s*$/.test(line.trim())).join("\n"),
  };
}

export const BATCHES = {
  d: ["017", "018", "019"],
  e: ["020", "021", "022", "023", "024"],
  f: ["025", "026", "043"],
  g: ["027", "028", "029"],
  h: ["054"],
  // A 053 acrescenta "outcome" às respostas; a main valida de forma estrita e quebraria.
  // Só aplicar junto com a publicação do código da develop.
  i: ["053"],
};

// Lotes construídos sobre outro estado que não o do lote anterior: J (055) parte do Cloud atual (após H),
// independente de I. Se I for aplicado antes de J, J precisa ser regenerado (a guarda prévia aborta).
export const DETACHED_BATCHES = {
  j: { after: "h", numbers: ["055", "056"], privateFunctions: true },
};

// A simulação roda Postgres 18 (PGlite) e o Cloud roda 17.11: restrições NOT NULL do catálogo (contype 'n',
// novidade do 18) ficam fora; a obrigatoriedade das colunas já entra por attnotnull.
// Três impressões digitais: funções (definição + ACL), ACL das relações e estrutura (colunas, restrições,
// índices, gatilhos e políticas RLS). As duas primeiras são as mesmas usadas nos lotes A–C.
export const FINGERPRINT_SQL = `SELECT
 (SELECT md5(string_agg(p.proname||':'||pg_get_function_identity_arguments(p.oid)||':'||md5(pg_get_functiondef(p.oid))||':'||coalesce(p.proacl::text,''),'|' ORDER BY p.proname, pg_get_function_identity_arguments(p.oid))) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace) AS functions,
 (SELECT md5(string_agg(c.relname||':'||coalesce(c.relacl::text,''),'|' ORDER BY c.relname)) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','S')) AS relations,
 md5(concat_ws('#',
  (SELECT string_agg(c.relname||'.'||a.attname||':'||format_type(a.atttypid,a.atttypmod)||':'||a.attnotnull||':'||coalesce(pg_get_expr(d.adbin,d.adrelid),''),'|' ORDER BY c.relname,a.attname)
     FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
    WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped),
  (SELECT string_agg(conrelid::regclass::text||'.'||conname||':'||pg_get_constraintdef(oid),'|' ORDER BY conrelid::regclass::text,conname)
     FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype<>'n'),
  (SELECT string_agg(indexrelid::regclass::text||':'||pg_get_indexdef(indexrelid),'|' ORDER BY indexrelid::regclass::text)
     FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='public'::regnamespace),
  (SELECT string_agg(tgrelid::regclass::text||'.'||tgname||':'||pg_get_triggerdef(t.oid),'|' ORDER BY tgrelid::regclass::text,tgname)
     FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace AND NOT t.tgisinternal),
  (SELECT string_agg(tablename||'.'||policyname||':'||cmd||':'||array_to_string(roles,',')||':'||coalesce(qual,'')||':'||coalesce(with_check,''),'|' ORDER BY tablename,policyname)
     FROM pg_policies WHERE schemaname='public'))) AS structure,
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count`;

export const CLOUD_ROLES_SQL = `
  CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
  CREATE ROLE sandbox_exec NOLOGIN BYPASSRLS; CREATE SCHEMA auth;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  GRANT USAGE ON SCHEMA auth TO anon,authenticated,service_role; GRANT EXECUTE ON FUNCTION auth.uid() TO anon,authenticated,service_role;
  GRANT USAGE ON SCHEMA public TO anon,authenticated,service_role,sandbox_exec;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon,authenticated,service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT,INSERT ON TABLES TO sandbox_exec;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE,SELECT,UPDATE ON SEQUENCES TO anon,authenticated,service_role;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT,USAGE ON SEQUENCES TO sandbox_exec;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon,authenticated,service_role;`;
export const CLOUD_BASE = [
  "001",
  "002",
  "003",
  "004",
  "005",
  "006",
  "007",
  "008",
  "009",
  "010",
  "011",
  "012",
  "013",
  "034",
  "035",
  "041",
  "042",
  "044",
];

/** Banco simulado no estado atual do Cloud (base + lotes A/B/C). */
export async function cloudStateDb(Engine = PGlite) {
  const db = new Engine();
  await db.exec(CLOUD_ROLES_SQL);
  for (const number of CLOUD_BASE) await db.exec(read(`database/migrations/${fileFor(number)}`));
  for (const id of ["a", "b", "c"]) await db.exec(read(`database/cloud-batches/lote-${id}.sql`));
  return db;
}

const fingerprint = async (db) => (await db.query(FINGERPRINT_SQL)).rows[0];

// Catálogo detalhado para gerar a reversão a partir da diferença real.
async function catalog(db) {
  const q = async (sql) => (await db.query(sql)).rows;
  return {
    functions:
      await q(`SELECT p.oid::int AS oid, p.proname AS name, pg_get_function_identity_arguments(p.oid) AS args, oidvectortypes(p.proargtypes) AS types,
      pg_get_functiondef(p.oid) AS def, coalesce(p.proacl::text,'') AS acl, p.prokind AS kind
      FROM pg_proc p WHERE p.pronamespace='public'::regnamespace`),
    tables: await q(`SELECT c.oid::int AS oid, c.relname AS name FROM pg_class c
      WHERE c.relnamespace='public'::regnamespace AND c.relkind='r'`),
    columns:
      await q(`SELECT c.relname AS tbl, a.attname AS col, pg_get_expr(d.adbin,d.adrelid) AS def, a.attnotnull AS notnull
      FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
      WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped`),
    constraints:
      await q(`SELECT conrelid::regclass::text AS tbl, conname AS name, pg_get_constraintdef(oid) AS def, contype AS type
      FROM pg_constraint WHERE connamespace='public'::regnamespace AND conrelid<>0 AND contype<>'n'`),
    indexes:
      await q(`SELECT i.indexrelid::regclass::text AS name, c.relname AS tbl, i.indisprimary OR i.indisunique AND EXISTS
      (SELECT 1 FROM pg_constraint k WHERE k.conindid=i.indexrelid) AS owned
      FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='public'::regnamespace`),
    triggers:
      await q(`SELECT c.relname AS tbl, t.tgname AS name FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid
      WHERE c.relnamespace='public'::regnamespace AND NOT t.tgisinternal`),
    policies: await q(
      `SELECT tablename AS tbl, policyname AS name FROM pg_policies WHERE schemaname='public'`,
    ),
  };
}

const key = (...parts) => parts.join("\u0000");
function rollbackFrom(before, after) {
  const has = (list, ...fields) => new Set(list.map((item) => key(...fields.map((f) => item[f]))));
  const oldTables = new Set(before.tables.map((t) => t.name));
  const newTables = after.tables
    .filter((t) => !oldTables.has(t.name))
    .sort((a, b) => b.oid - a.oid);
  const oldFns = new Map(before.functions.map((f) => [key(f.name, f.args), f]));
  const newFns = after.functions
    .filter((f) => !oldFns.has(key(f.name, f.args)))
    .sort((a, b) => b.oid - a.oid);
  const changedFns = after.functions.filter((f) => {
    const old = oldFns.get(key(f.name, f.args));
    return old && (old.def !== f.def || old.acl !== f.acl);
  });
  // Funções existentes substituídas (CREATE OR REPLACE): a reversão recria a definição anterior exata.
  // Mudança de ACL não é suportada aqui.
  const aclChanged = changedFns.filter((f) => oldFns.get(key(f.name, f.args)).acl !== f.acl);
  if (aclChanged.length)
    throw new Error(`ACL de funções existentes alterada: ${aclChanged.map((f) => f.name)}`);
  const restoredFns = changedFns.map((f) => oldFns.get(key(f.name, f.args)));
  const oldCols = has(before.columns, "tbl", "col");
  const newCols = after.columns.filter(
    (c) => oldTables.has(c.tbl) && !oldCols.has(key(c.tbl, c.col)),
  );
  // Colunas existentes que mudaram de obrigatoriedade (ALTER COLUMN ... DROP/SET NOT NULL).
  const oldColMap = new Map(before.columns.map((c) => [key(c.tbl, c.col), c]));
  const nullChanged = after.columns.filter((c) => {
    const old = oldColMap.get(key(c.tbl, c.col));
    return old && old.notnull !== c.notnull;
  });
  const beforeCons = new Map(before.constraints.map((c) => [key(c.tbl, c.name), c]));
  const afterCons = new Map(after.constraints.map((c) => [key(c.tbl, c.name), c]));
  const onOld = (tbl) => oldTables.has(tbl.replace(/^public\./, ""));
  const droppedCons = before.constraints.filter(
    (c) => onOld(c.tbl) && afterCons.get(key(c.tbl, c.name))?.def !== c.def,
  );
  const addedCons = after.constraints.filter(
    (c) => onOld(c.tbl) && beforeCons.get(key(c.tbl, c.name))?.def !== c.def,
  );
  const oldIdx = new Set(before.indexes.map((i) => i.name));
  const newIdx = after.indexes.filter(
    (i) => oldTables.has(i.tbl) && !oldIdx.has(i.name) && !i.owned,
  );
  const oldTrg = has(before.triggers, "tbl", "name");
  const newTrg = after.triggers.filter(
    (t) => oldTables.has(t.tbl) && !oldTrg.has(key(t.tbl, t.name)),
  );
  const oldPol = has(before.policies, "tbl", "name");
  const newPol = after.policies.filter(
    (p) => oldTables.has(p.tbl) && !oldPol.has(key(p.tbl, p.name)),
  );
  const removed = before.tables.filter((t) => !after.tables.some((n) => n.name === t.name));
  if (removed.length) throw new Error(`tabelas removidas: ${removed.map((t) => t.name)}`);

  const sql = [];
  for (const p of newPol) sql.push(`DROP POLICY ${p.name} ON public.${p.tbl};`);
  for (const t of newTrg) sql.push(`DROP TRIGGER ${t.name} ON public.${t.tbl};`);
  for (const i of newIdx) sql.push(`DROP INDEX ${i.name};`);
  // Tabelas antes das funções: gatilhos e restrições das tabelas novas dependem delas.
  for (const t of newTables) sql.push(`DROP TABLE public.${t.name};`);
  for (const f of newFns) sql.push(`DROP FUNCTION public.${f.name}(${f.types});`);
  for (const f of restoredFns) sql.push(`${f.def};`);
  for (const c of addedCons) sql.push(`ALTER TABLE ${c.tbl} DROP CONSTRAINT ${c.name};`);
  for (const c of newCols) sql.push(`ALTER TABLE public.${c.tbl} DROP COLUMN ${c.col};`);
  for (const c of nullChanged)
    sql.push(
      `ALTER TABLE public.${c.tbl} ALTER COLUMN ${c.col} ${c.notnull ? "DROP" : "SET"} NOT NULL;`,
    );
  for (const c of droppedCons) sql.push(`ALTER TABLE ${c.tbl} ADD CONSTRAINT ${c.name} ${c.def};`);
  return {
    sql: sql.join("\n"),
    newTables: newTables.map((t) => t.name),
    newFns,
    newCols,
    nullChanged,
  };
}

const guard = (name, sql) => `DO $${name}$\nBEGIN\n${sql}\nEND\n$${name}$;\n`;
const must = (condition, message) =>
  `  IF NOT (${condition}) THEN RAISE EXCEPTION 'LOTE ABORTADO: ${message}'; END IF;`;
const fpCheck = (fp, label) => [
  must(
    `(SELECT functions FROM (${FINGERPRINT_SQL}) f)='${fp.functions}'`,
    `funcoes divergem do estado ${label}`,
  ),
  must(
    `(SELECT relations FROM (${FINGERPRINT_SQL}) f)='${fp.relations}'`,
    `permissoes divergem do estado ${label}`,
  ),
  must(
    `(SELECT structure FROM (${FINGERPRINT_SQL}) f)='${fp.structure}'`,
    `estrutura diverge do estado ${label}`,
  ),
];

async function build() {
  const manifestABC = JSON.parse(read("database/cloud-batches/manifest.json"));
  const db = await cloudStateDb();
  const start = await fingerprint(db);
  // A simulação precisa reproduzir o Cloud verificado após o lote C.
  if (
    start.functions !== manifestABC.c.cloudAfter.functions ||
    start.relations !== manifestABC.c.cloudAfter.relations
  )
    throw new Error("simulação não reproduz o Cloud após o lote C");
  const manifest = { base: { cloudAfterC: manifestABC.c.cloudAfter, structure: start.structure } };
  for (const [id, numbers] of Object.entries(BATCHES)) await buildOne(db, id, numbers, manifest);
  await db.close();
  for (const [id, { after, numbers, privateFunctions }] of Object.entries(DETACHED_BATCHES)) {
    const detached = await cloudStateDb();
    for (const prior of Object.keys(BATCHES)) {
      await detached.exec(read(`database/cloud-batches/lote-${prior}.sql`));
      if (prior === after) break;
    }
    if (
      JSON.stringify(await fingerprint(detached)) !== JSON.stringify(manifest[after].expectedAfter)
    )
      throw new Error(`base do lote ${id} não reproduz o estado após ${after}`);
    await buildOne(detached, id, numbers, manifest, { privateFunctions });
    manifest[id].builtOn = after;
    await detached.close();
  }
  return manifest;
}

async function buildOne(db, id, numbers, manifest, options = {}) {
  const parts = numbers.map((n) => body(fileFor(n)));
  const pre = await fingerprint(db);
  const before = await catalog(db);
  await db.exec(`BEGIN;\n${parts.map((p) => p.sql).join("\n")}\nCOMMIT;`);
  const post = await fingerprint(db);
  const after = await catalog(db);
  const diff = rollbackFrom(before, after);

  // Checagens semânticas além das impressões digitais.
  const semantic = [
    ...diff.newTables.map((t) =>
      must(
        `(SELECT relrowsecurity FROM pg_class WHERE oid='public.${t}'::regclass) AND NOT has_table_privilege('anon','public.${t}','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AND NOT has_table_privilege('authenticated','public.${t}','INSERT,UPDATE,DELETE,TRUNCATE') AND (SELECT count(*) FROM public.${t})=0`,
        `RLS, privilegios ou dados inesperados em ${t}`,
      ),
    ),
    ...diff.newFns.map((f) =>
      must(
        `NOT has_function_privilege('anon','public.${f.name}(${f.types})','EXECUTE')`,
        `${f.name} executavel por anon`,
      ),
    ),
    ...(options.privateFunctions
      ? diff.newFns.map((f) =>
          must(
            `NOT has_function_privilege('authenticated','public.${f.name}(${f.types})','EXECUTE')`,
            `${f.name} executavel por authenticated`,
          ),
        )
      : []),
  ].join("\n");
  const header = `-- LOTE ${id.toUpperCase()} — gerado por scripts/build-cloud-batches-dh.mjs; não editar à mão.
-- Executar como UMA única requisição (transação implícita): qualquer erro desfaz todo o lote.
${parts.map((p) => `-- ${p.file} sha256 ${p.sha}`).join("\n")}
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';
`;
  const sql = `${header}${guard("pre", fpCheck(pre, "anterior").join("\n"))}${parts
    .map((p) => `-- ===== ${p.file}\n${p.sql}\n`)
    .join("")}${guard("post", [...fpCheck(post, "esperado"), semantic].join("\n"))}`;
  const back = `-- REVERSÃO DO LOTE ${id.toUpperCase()} — gerada da diferença do catálogo; só funciona com as tabelas novas vazias.
SET LOCAL lock_timeout = '5s';
${guard(
  "pre",
  [
    ...fpCheck(post, "do lote aplicado"),
    ...diff.newTables.map((t) =>
      must(
        `(SELECT count(*) FROM public.${t})=0`,
        `${t} tem dados; reversao exigiria perda de dados`,
      ),
    ),
    // Coluna nova com padrão: só bloqueia se houver valor diferente do padrão (dado que se perderia).
    ...diff.newCols.map((c) =>
      must(
        c.def
          ? `NOT EXISTS (SELECT 1 FROM public.${c.tbl} WHERE ${c.col} IS DISTINCT FROM ${c.def})`
          : `NOT EXISTS (SELECT 1 FROM public.${c.tbl} LIMIT 1)`,
        `${c.tbl}.${c.col} tem valores proprios; reversao perderia dados`,
      ),
    ),
  ].join("\n"),
)}${diff.sql}
${guard("post", fpCheck(pre, "anterior").join("\n"))}`;

  // A reversão precisa devolver o estado anterior exato; depois o lote é reaplicado (atomicamente).
  try {
    await db.exec(back);
  } catch (error) {
    console.error("ROLLBACK SQL\n" + diff.sql);
    throw new Error(`reversão ${id}: ${error.message}`);
  }
  const restored = await fingerprint(db);
  if (JSON.stringify(restored) !== JSON.stringify(pre))
    throw new Error(`reversão do lote ${id} não restaura o estado anterior`);
  await db.exec(sql);
  if (JSON.stringify(await fingerprint(db)) !== JSON.stringify(post))
    throw new Error(`lote ${id} não reproduz o estado esperado`);

  writeFileSync(new URL(`database/cloud-batches/lote-${id}.sql`, root), sql);
  writeFileSync(new URL(`database/cloud-batches/lote-${id}-reversao.sql`, root), back);
  manifest[id] = {
    sources: Object.fromEntries(parts.map((p) => [p.file, p.sha])),
    apply: sha(sql),
    rollback: sha(back),
    expectedBefore: pre,
    expectedAfter: post,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const manifest = await build();
  for (const id of [...Object.keys(BATCHES), ...Object.keys(DETACHED_BATCHES)]) {
    const probe = read(`database/cloud-batches/sonda-lote-${id}.sql`);
    manifest[id].probe = sha(probe);
  }
  writeFileSync(
    new URL("database/cloud-batches/manifest-dh.json", root),
    JSON.stringify(manifest, null, 2) + "\n",
  );
  console.log(
    JSON.stringify(
      Object.fromEntries(Object.entries(manifest).map(([k, v]) => [k, v.apply ?? "-"])),
      null,
      2,
    ),
  );
}
