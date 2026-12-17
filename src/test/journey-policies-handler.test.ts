import { expect, it, vi } from "vitest";
import { createJourneyPolicyHandlers } from "../lib/admin/journey-policies.server";
import { JOURNEY_POLICY_V1_0 } from "../lib/journey/journey-policy";

const superAdmin = {
  identity: {
    userId: "00000000-0000-4000-8000-000000000001",
    globalRole: "super_admin",
    links: [],
  },
};
const policy = {
  ...JOURNEY_POLICY_V1_0,
  rationale: "Matriz inicial provisória",
  clinicalStatus: "provisional",
  createdAt: "2026-12-17T00:00:00Z",
  activatedAt: null,
  retiredAt: null,
  state: "draft",
};
const post = (body: unknown) =>
  new Request("https://local.test/api/platform/journey-policies", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

it("somente Super ADM; leitura devolve versões e auditoria", async () => {
  const rpc = vi.fn(async (_c: unknown, name: string) =>
    name === "tm_list_journey_scoring_policies" ? [policy] : [],
  );
  const denied = createJourneyPolicyHandlers(
    async () => ({ identity: { ...superAdmin.identity, globalRole: undefined } }) as never,
    rpc,
  );
  expect((await denied.GET(new Request("https://local.test/x"))).status).toBe(403);
  expect(rpc).not.toHaveBeenCalled();
  const handlers = createJourneyPolicyHandlers(async () => superAdmin as never, rpc);
  const response = await handlers.GET(new Request("https://local.test/x"));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ policies: [policy], audit: [] });
  expect(rpc).toHaveBeenCalledWith(superAdmin, "tm_list_journey_policy_audit", { p_limit: 200 });
});

it("ativação sem confirmação idêntica ou sem justificativa é recusada antes do banco", async () => {
  const rpc = vi.fn();
  const handlers = createJourneyPolicyHandlers(async () => superAdmin as never, rpc);
  for (const body of [
    {
      action: "activate",
      rulesVersion: "jornada-v1.0",
      confirmRulesVersion: "jornada-v1",
      reason: "Motivo suficiente",
    },
    {
      action: "activate",
      rulesVersion: "jornada-v1.0",
      confirmRulesVersion: "jornada-v1.0",
      reason: "curto",
    },
    {
      action: "create",
      ...JOURNEY_POLICY_V1_0,
      rationale: "Motivo suficiente",
      clinicalStatus: "homologada",
    },
  ])
    expect((await handlers.POST(post(body))).status).toBe(400);
  expect(rpc).not.toHaveBeenCalled();
});

it("ativa explicitamente e confere a versão devolvida", async () => {
  const rpc = vi
    .fn()
    .mockResolvedValue({ ...policy, state: "active", activatedAt: "2026-12-17T01:00:00Z" });
  const handlers = createJourneyPolicyHandlers(async () => superAdmin as never, rpc);
  const response = await handlers.POST(
    post({
      action: "activate",
      rulesVersion: "jornada-v1.0",
      confirmRulesVersion: "jornada-v1.0",
      reason: "Homologação com clínica sintética",
    }),
  );
  expect(response.status).toBe(200);
  expect(rpc).toHaveBeenCalledWith(superAdmin, "tm_activate_journey_scoring_policy", {
    p_rules_version: "jornada-v1.0",
    p_reason: "Homologação com clínica sintética",
  });
  const wrong = createJourneyPolicyHandlers(
    async () => superAdmin as never,
    vi.fn().mockResolvedValue(policy),
  );
  expect(
    (
      await wrong.POST(
        post({
          action: "activate",
          rulesVersion: "jornada-v1.0",
          confirmRulesVersion: "jornada-v1.0",
          reason: "Homologação com clínica sintética",
        }),
      )
    ).status,
  ).toBe(503);
});
it("sem a RPC 054 no ambiente o painel lista versões e marca auditoria indisponível", async () => {
  const rpc = vi.fn(async (_c: unknown, name: string) => {
    if (name === "tm_list_journey_policy_audit") throw new Error("PGRST202");
    return [policy];
  });
  const handlers = createJourneyPolicyHandlers(async () => superAdmin as never, rpc);
  const response = await handlers.GET(new Request("https://local.test/x"));
  expect(await response.json()).toEqual({ policies: [policy], audit: null });
});
