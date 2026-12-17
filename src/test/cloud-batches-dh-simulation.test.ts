// @vitest-environment node
// Simulação dos lotes remotos D–H sobre o estado do Cloud verificado após A/B/C (17/12/2026).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
// @ts-expect-error módulo .mjs de script, sem tipos
import { BATCHES, FINGERPRINT_SQL, cloudStateDb } from "../../scripts/build-cloud-batches-dh.mjs";

type Fingerprint = {
  functions: string;
  relations: string;
  structure: string;
  function_count: number;
};
const IDS = ["d", "e", "f", "g", "h", "i"] as const;
const file = (name: string) =>
  readFile(new URL(`../../database/cloud-batches/${name}`, import.meta.url), "utf8");
const sha = (text: string) => createHash("sha256").update(text).digest("hex");

describe("Lotes remotos D–H — simulação sobre o estado do Cloud", () => {
  let db: PGlite;
  let manifest: Record<
    string,
    {
      apply: string;
      rollback: string;
      probe: string;
      sources: Record<string, string>;
      expectedBefore: Fingerprint;
      expectedAfter: Fingerprint;
    }
  > & {
    base: { cloudAfterC: { functions: string; relations: string }; structure: string };
  };
  const fingerprint = async () => (await db.query<Fingerprint>(FINGERPRINT_SQL)).rows[0]!;
  const anonSurface = async () =>
    (
      await db.query<{ n: string }>(`SELECT 'fn:'||p.oid::regprocedure::text AS n FROM pg_proc p
        WHERE p.pronamespace='public'::regnamespace AND has_function_privilege('anon',p.oid,'EXECUTE')
        UNION ALL SELECT 'rel:'||c.relname FROM pg_class c WHERE c.relnamespace='public'::regnamespace
        AND c.relkind IN ('r','S','v') AND (has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE')) ORDER BY 1`)
    ).rows.map((row) => row.n);
  const probe = async (id: string) => {
    const error = await db.exec(await file(`sonda-lote-${id}.sql`)).then(
      () => null,
      (e: Error) => e.message,
    );
    const match = /PROBE_RESULT fail=\{(.*)\} ok=\{(.*)\}/.exec(error ?? "");
    if (!match) throw new Error(`sonda ${id} sem resultado: ${error}`);
    return { fail: match[1] ? match[1].split(",") : [], ok: match[2]!.split(",") };
  };

  beforeAll(async () => {
    manifest = JSON.parse(await file("manifest-dh.json"));
    db = (await cloudStateDb()) as PGlite;
    // Forma dos dados do Cloud: 1 operador e 1 clínica, nenhum paciente.
    const operator = randomUUID();
    await db.query(
      "INSERT INTO public.tm_platform_operators(user_id,role,is_active) VALUES($1,'super_admin',true)",
      [operator],
    );
    await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [operator]);
    await db.query(
      "INSERT INTO public.tm_clinics(id,name,is_active) VALUES($1,'Clinica existente',true)",
      [randomUUID()],
    );
    await db.query("SELECT set_config('request.jwt.claim.sub','',false)");
  }, 120000);
  afterAll(async () => {
    await db?.close();
  });

  it("parte do estado verificado no Cloud após o lote C e dos arquivos empacotados", async () => {
    const start = await fingerprint();
    expect(start.functions).toBe(manifest.base.cloudAfterC.functions);
    expect(start.relations).toBe(manifest.base.cloudAfterC.relations);
    expect(start.structure).toBe(manifest.base.structure);
    expect(start).toEqual(manifest["d"]!.expectedBefore);
    for (const id of IDS) {
      expect(sha(await file(`lote-${id}.sql`))).toBe(manifest[id]!.apply);
      expect(sha(await file(`lote-${id}-reversao.sql`))).toBe(manifest[id]!.rollback);
      expect(sha(await file(`sonda-lote-${id}.sql`))).toBe(manifest[id]!.probe);
      // Migrações não mudaram depois do empacotamento.
      for (const [name, digest] of Object.entries(manifest[id]!.sources))
        expect(
          sha(
            await readFile(new URL(`../../database/migrations/${name}`, import.meta.url), "utf8"),
          ),
        ).toBe(digest);
      expect(Object.keys(manifest[id]!.sources).map((name) => name.slice(0, 3))).toEqual(
        (BATCHES as Record<string, string[]>)[id],
      );
    }
  });

  it("ordem errada, falha no meio e reaplicação abortam sem deixar nada", async () => {
    const before = await fingerprint();
    await expect(db.exec(await file("lote-e.sql"))).rejects.toThrow(/LOTE ABORTADO/);
    const broken = (await file("lote-d.sql")).replace(
      "-- ===== 018_domain_dns_observations.sql",
      "SELECT 1/0;\n-- ===== 018_domain_dns_observations.sql",
    );
    await expect(db.exec(broken)).rejects.toThrow();
    expect(await fingerprint()).toEqual(before);
    expect(
      (
        await db.query<{ r: string | null }>(
          "SELECT to_regclass('public.tm_domain_challenges')::text AS r",
        )
      ).rows[0]!.r,
    ).toBeNull();
  });

  it("aplica D→H, cada sonda passa e nada fica gravado; anon não ganha acesso", async () => {
    const anonBefore = await anonSurface();
    for (const id of IDS) {
      await db.exec(await file(`lote-${id}.sql`));
      const after = await fingerprint();
      expect(after).toEqual(manifest[id]!.expectedAfter);
      const result = await probe(id);
      expect(result.fail, `sonda ${id}`).toEqual([]);
      expect(result.ok.length).toBeGreaterThan(5);
      expect(await fingerprint()).toEqual(after);
      // Reaplicar o mesmo lote aborta na pré-condição.
      await expect(db.exec(await file(`lote-${id}.sql`))).rejects.toThrow(/LOTE ABORTADO/);
    }
    expect(await anonSurface()).toEqual(anonBefore);
    const rows = await db.query<{ n: number }>(
      `SELECT (SELECT count(*) FROM public.tm_clinic_domains)+(SELECT count(*) FROM public.tm_domain_challenges)
        +(SELECT count(*) FROM public.tm_journey_events)+(SELECT count(*) FROM public.tm_patients)
        +(SELECT count(*) FROM public.tm_journey_scoring_policies) AS n`,
    );
    expect(Number(rows.rows[0]!.n)).toBe(0);
  });

  it("reversão H→D devolve exatamente o estado do Cloud após o lote C", async () => {
    // Um "Não realizei" gravado impede reverter o I (seria perda de dado); "Realizei" não impede.
    const clinic = (await db.query<{ id: string }>("SELECT id FROM public.tm_clinics LIMIT 1"))
      .rows[0]!.id;
    const [patient, user, goal] = [randomUUID(), randomUUID(), randomUUID()];
    const seed = async (outcome: string) => {
      await db.exec("BEGIN");
      await db.query(
        "INSERT INTO public.tm_patients(id,clinic_id,user_id,is_active) VALUES($1,$2,$3,true)",
        [patient, clinic, user],
      );
      await db.query(
        "INSERT INTO public.tm_journey_goals(id,clinic_id,patient_id,patient_user_id,version,policy_version_id,kind,cadence,status,effective_from) VALUES($1,$2,$3,$4,1,$1,'sleep','daily','eligible',now()-interval '1 day')",
        [goal, clinic, patient, user],
      );
      await db.query(
        "INSERT INTO public.tm_journey_events(clinic_id,patient_id,goal_id,source_event_id,source,actor_user_id,goal_version,policy_version_id,occurred_at,outcome) VALUES($1,$2,$3,$4,'self_report',$5,1,$3,now()-interval '1 minute',$6)",
        [clinic, patient, goal, randomUUID(), user, outcome],
      );
    };
    await seed("not_done");
    await expect(db.exec(await file("lote-i-reversao.sql"))).rejects.toThrow(/LOTE ABORTADO/);
    await db.exec("ROLLBACK");
    await seed("done");
    await db.exec(await file("lote-i-reversao.sql"));
    await db.exec("ROLLBACK");

    for (const id of [...IDS].reverse()) {
      await db.exec(await file(`lote-${id}-reversao.sql`));
      expect(await fingerprint()).toEqual(manifest[id]!.expectedBefore);
    }
    const end = await fingerprint();
    expect(end.functions).toBe(manifest.base.cloudAfterC.functions);
    expect(end.relations).toBe(manifest.base.cloudAfterC.relations);
  });
});
