// @vitest-environment node
import { generateKeyPairSync } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { createDohTxtResolver, parseTxtData } from "@/lib/white-label/dns-over-https.server";
import {
  createPrivateRpc,
  databaseStatus,
  DatabaseError,
} from "@/lib/white-label/private-rpc.server";
import {
  describeKeyring,
  loadRoutingConfig,
  publicKeyDigest,
  publicKeyPemDigest,
} from "@/lib/white-label/routing-keyring.server";
import { lifecycleStage } from "@/lib/white-label/domain-lifecycle.server";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("DNS sobre HTTPS", () => {
  it("interpreta pedaços com aspas e escapes", () => {
    expect(parseTxtData('"plugpix-domain-verification=abc"')).toEqual([
      "plugpix-domain-verification=abc",
    ]);
    expect(parseTxtData('"parte1" "parte2"')).toEqual(["parte1", "parte2"]);
    expect(parseTxtData('"a\\"b" "c\\\\d" "\\065"')).toEqual(['a"b', "c\\d", "A"]);
    expect(parseTxtData("semaspas")).toEqual(["semaspas"]);
    expect(parseTxtData('"aberto')).toBeNull();
  });
  it("só aceita registros que todos os resolvedores retornaram, do nome pedido e do tipo TXT", async () => {
    const name = "_plugpix-verification.clinica.com.br";
    const fetcher = vi.fn(async (input: URL | RequestInfo) => {
      const url = new URL(String(input));
      expect(url.searchParams.get("name")).toBe(name);
      expect(url.searchParams.get("type")).toBe("TXT");
      if (url.host === "a.example")
        return json({
          Status: 0,
          Answer: [
            { name: `${name}.`, type: 16, data: '"comum"' },
            { name: `${name}.`, type: 16, data: '"so-em-a"' },
            { name: "outro.com.br.", type: 16, data: '"comum"' },
            { name: `${name}.`, type: 5, data: "alvo.com.br." },
          ],
        });
      return json({ Status: 0, Answer: [{ name, type: 16, data: '"com" "um"' }] });
    });
    const resolve = createDohTxtResolver(
      ["https://a.example/dns-query", "https://b.example/resolve"],
      fetcher as typeof fetch,
    );
    expect(await resolve(name)).toEqual([["comum"]]);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("NXDOMAIN vira lista vazia; falha de qualquer resolvedor vira erro", async () => {
    const nx = createDohTxtResolver(["https://a.example/q"], (async () =>
      json({ Status: 3 })) as typeof fetch);
    expect(await nx("x.com.br")).toEqual([]);
    const servfail = createDohTxtResolver(["https://a.example/q"], (async () =>
      json({ Status: 2 })) as typeof fetch);
    await expect(servfail("x.com.br")).rejects.toThrow();
    const down = createDohTxtResolver(["https://a.example/q"], (async () =>
      json({}, 500)) as typeof fetch);
    await expect(down("x.com.br")).rejects.toThrow();
  });
});

describe("chaveiro de roteamento", () => {
  const pair = () => generateKeyPairSync("ed25519");
  const pem = (k: ReturnType<typeof pair>) =>
    k.privateKey.export({ format: "pem", type: "pkcs8" }).toString();
  it("carrega até duas chaves Ed25519 e descreve só identificadores e resumos públicos", () => {
    const a = pair();
    const config = loadRoutingConfig({
      TM_ROUTING_PROJECT_ID: "33333333-3333-4333-8333-333333333333",
      TM_ROUTING_ACTIVE_KEY_ID: "rk-homolog-1",
      TM_ROUTING_SIGNING_KEYS: JSON.stringify({ "rk-homolog-1": pem(a) }),
    });
    const described = describeKeyring(config);
    expect(described).toEqual({
      projectConfigured: true,
      activeKeyId: "rk-homolog-1",
      keyringError: false,
      loadedKeys: [{ keyId: "rk-homolog-1", publicKeyDigest: publicKeyDigest(a.publicKey) }],
      activationEnabled: false,
    });
    expect(JSON.stringify(described)).not.toMatch(/PRIVATE|BEGIN/);
  });
  it.each([
    ["três chaves", () => JSON.stringify({ a: pem(pair()), b: pem(pair()), c: pem(pair()) })],
    ["identificador inválido", () => JSON.stringify({ "a b": pem(pair()) })],
    [
      "chave não Ed25519",
      () =>
        JSON.stringify({
          a: generateKeyPairSync("ec", { namedCurve: "P-256" })
            .privateKey.export({ format: "pem", type: "pkcs8" })
            .toString(),
        }),
    ],
    ["JSON inválido", () => "{"],
  ])("recusa %s sem carregar nada", (_label, raw) => {
    const config = loadRoutingConfig({ TM_ROUTING_SIGNING_KEYS: raw() });
    expect(config.signingKeys.size).toBe(0);
    expect(config.keyringError).toBe(true);
  });
  it("ativação só com o valor exato 'true'", () => {
    expect(loadRoutingConfig({ TM_DOMAIN_ACTIVATION_ENABLED: "1" }).activationEnabled).toBe(false);
    expect(loadRoutingConfig({ TM_DOMAIN_ACTIVATION_ENABLED: "true" }).activationEnabled).toBe(
      true,
    );
  });
  it("cadastro aceita só a chave pública e recusa material privado com erro genérico", () => {
    const a = pair();
    expect(publicKeyPemDigest(a.publicKey.export({ format: "pem", type: "spki" }).toString())).toBe(
      publicKeyDigest(a.publicKey),
    );
    try {
      publicKeyPemDigest(pem(a));
      throw new Error("deveria recusar");
    } catch (error) {
      expect(String((error as Error).message)).not.toMatch(/BEGIN|MC4C/);
      expect((error as { status: number }).status).toBe(400);
    }
    expect(() => publicKeyPemDigest("lixo")).toThrow();
  });
});

describe("transporte privado", () => {
  it("só chama funções da lista, usa a chave apenas em cabeçalhos e traduz erros", async () => {
    const fetcher = vi.fn(async (_url: URL | RequestInfo, init?: RequestInit) => {
      const headers = init!.headers as Record<string, string>;
      expect(headers["apikey"]).toBe("chave-servico-sintetica");
      expect(headers["Authorization"]).toBe("Bearer chave-servico-sintetica");
      expect(String(init!.body)).not.toContain("chave-servico-sintetica");
      return json({ code: "40001", message: "x" }, 400);
    });
    const rpc = createPrivateRpc(
      {
        SUPABASE_URL: "https://db.example.com",
        SUPABASE_SERVICE_ROLE_KEY: "chave-servico-sintetica",
      },
      fetcher as typeof fetch,
    );
    await expect(rpc("tm_read_domain_lifecycle", { p_actor: "a" })).rejects.toBeInstanceOf(
      DatabaseError,
    );
    expect(String(fetcher.mock.calls[0]![0])).toBe(
      "https://db.example.com/rest/v1/rpc/tm_read_domain_lifecycle",
    );
    await expect(rpc("tm_reserve_domain" as never, {})).rejects.toMatchObject({ status: 403 });
    const newKey = createPrivateRpc(
      { SUPABASE_URL: "https://db.example.com", SUPABASE_SERVICE_ROLE_KEY: "sb_secret_sintetica" },
      (async (_u: unknown, init?: RequestInit) => {
        expect((init!.headers as Record<string, string>)["Authorization"]).toBeUndefined();
        return new Response("null", { status: 200 });
      }) as typeof fetch,
    );
    expect(await newKey("tm_read_routing_ingress", { p_hostname: "x" })).toBeNull();
    await expect(
      createPrivateRpc({}, fetcher as typeof fetch)("tm_read_routing_ingress", {}),
    ).rejects.toMatchObject({ status: 503 });
    expect([
      databaseStatus(new DatabaseError("40001", 400)),
      databaseStatus(new DatabaseError("42501", 403)),
      databaseStatus(new DatabaseError("22023", 400)),
      databaseStatus(new Error("x")),
    ]).toEqual([409, 403, 400, 503]);
  });
});

describe("etapa operacional", () => {
  const base = {
    domain: {
      id: "d",
      clinicId: "c",
      hostname: "h",
      environment: "clinic_portal",
      status: "pending_verification" as const,
      revision: 3,
    },
    clinicActive: true,
    dnsChallenge: null,
    dnsProof: null,
    routingChallenge: null,
    routingReceipt: null,
    activation: null,
    checkedAt: "2026-12-17T00:00:00Z",
  };
  const now = new Date("2026-12-17T12:00:00Z");
  it("desafio DNS de revisão antiga não conta", () => {
    const dnsChallenge = {
      id: "x",
      revision: 2,
      createdAt: "2026-12-17T00:00:00Z",
      expiresAt: "2026-12-20T00:00:00Z",
      consumedAt: null,
      revokedAt: null,
    };
    expect(lifecycleStage({ ...base, dnsChallenge }, now)).toBe("reserved");
    expect(lifecycleStage({ ...base, dnsChallenge: { ...dnsChallenge, revision: 3 } }, now)).toBe(
      "awaiting_dns",
    );
  });
});
