import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { DomainLifecyclePanel } from "../features/super-admin/domains/domain-lifecycle-panel";

const domain = {
  id: "00000000-0000-4000-8000-000000000011",
  clinic_id: "00000000-0000-4000-8000-000000000001",
  hostname: "gestao.viva.com.br",
  environment: "clinic_portal" as const,
  status: "pending_verification" as const,
  revision: 3,
  created_at: "2026-10-15T10:00:00Z",
};

const keyring = {
  projectConfigured: true,
  activeKeyId: "hml-1",
  keyringError: false,
  loadedKeys: [{ keyId: "hml-1" }],
  activationEnabled: false,
};

function state(stage: string, extra: Record<string, unknown> = {}) {
  return {
    domain: {
      id: domain.id,
      clinicId: domain.clinic_id,
      hostname: domain.hostname,
      environment: "clinic_portal",
      status: "pending_verification",
      revision: 3,
    },
    clinicActive: false,
    dnsChallenge: null,
    dnsProof: null,
    routingChallenge: null,
    routingReceipt: null,
    activation: null,
    checkedAt: "2026-12-17T10:00:00Z",
    stage,
    nextAction:
      {
        reserved: "issue_dns_challenge",
        awaiting_dns: "verify_dns",
        dns_verified: "issue_routing_challenge",
        routing_verified: "activation_disabled",
      }[stage] ?? "none",
    keyring,
    ...extra,
  };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

afterEach(cleanup);

describe("DomainLifecyclePanel", () => {
  it("consulta o estado com o token e mostra a próxima ação", async () => {
    const fetcher = vi.fn(async () => json(state("reserved")));
    render(
      <DomainLifecyclePanel
        domain={domain}
        token="tok"
        fetcher={fetcher as unknown as typeof fetch}
      />,
    );
    expect(await screen.findByText("Emitir o desafio DNS")).toBeTruthy();
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`/api/platform/domain-lifecycle?view=status&domainId=${domain.id}`);
    expect((init.headers as Record<string, string>)["Authorization"]).toBe("Bearer tok");
    expect(screen.getByRole("button", { name: "Verificar DNS" }).hasAttribute("disabled")).toBe(
      true,
    );
    expect(screen.getByRole("button", { name: "Ativar domínio" }).hasAttribute("disabled")).toBe(
      true,
    );
  });

  it("emite o desafio com a revisão atual e exibe o TXT emitido pelo servidor", async () => {
    let issued = false;
    const fetcher = vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === "POST") {
        issued = true;
        return json(
          {
            action: "issue_dns_challenge",
            result: {
              record: {
                name: `_plugpix-verification.${domain.hostname}`,
                type: "TXT",
                value: "plugpix-domain-verification=abc123",
              },
            },
          },
          201,
        );
      }
      return json(state(issued ? "awaiting_dns" : "reserved"));
    });
    render(
      <DomainLifecyclePanel
        domain={domain}
        token="tok"
        fetcher={fetcher as unknown as typeof fetch}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Emitir desafio DNS" }));
    await screen.findByText(/Desafio DNS emitido/);
    const post = fetcher.mock.calls.find(
      (c) => (c[1] as RequestInit | undefined)?.method === "POST",
    )!;
    expect(JSON.parse(String((post[1] as RequestInit).body))).toEqual({
      action: "issue_dns_challenge",
      domainId: domain.id,
      expectedRevision: 3,
    });
    await waitFor(() =>
      expect(screen.getAllByText(/plugpix-domain-verification=abc123/).length).toBeGreaterThan(0),
    );
    expect(screen.getByRole("button", { name: "Verificar DNS" }).hasAttribute("disabled")).toBe(
      false,
    );
  });

  it("emite o desafio de roteamento a partir da prova DNS", async () => {
    const proof = {
      challengeId: "00000000-0000-4000-8000-0000000000aa",
      revision: 3,
      verifiedAt: "2026-12-17T09:00:00Z",
      expiresAt: "2026-12-24T09:00:00Z",
    };
    const fetcher = vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method === "POST"
        ? json({ action: "issue_routing_challenge", result: {} }, 201)
        : json(state("dns_verified", { dnsProof: proof })),
    );
    render(
      <DomainLifecyclePanel
        domain={domain}
        token="tok"
        fetcher={fetcher as unknown as typeof fetch}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Emitir desafio de roteamento" }));
    await screen.findByText("Desafio de roteamento emitido.");
    const post = fetcher.mock.calls.find(
      (c) => (c[1] as RequestInit | undefined)?.method === "POST",
    )!;
    expect(JSON.parse(String((post[1] as RequestInit).body))).toEqual({
      action: "issue_routing_challenge",
      domainId: domain.id,
      dnsChallengeId: proof.challengeId,
    });
  });

  it("mantém a ativação bloqueada enquanto desabilitada no servidor", async () => {
    const receipt = {
      challengeId: "00000000-0000-4000-8000-0000000000bb",
      recordedAt: "2026-12-17T09:30:00Z",
      expiresAt: "2026-12-24T09:00:00Z",
      keyId: "hml-1",
    };
    const fetcher = vi.fn(async () =>
      json(state("routing_verified", { routingReceipt: receipt, clinicActive: true })),
    );
    render(
      <DomainLifecyclePanel
        domain={domain}
        token="tok"
        fetcher={fetcher as unknown as typeof fetch}
      />,
    );
    expect(await screen.findByText(/Ativação desabilitada/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ativar domínio" }).hasAttribute("disabled")).toBe(
      true,
    );
  });

  it("mostra o erro do servidor sem detalhes internos", async () => {
    const fetcher = vi.fn(async () => json({ error: "Acesso restrito ao Super ADM" }, 403));
    render(
      <DomainLifecyclePanel
        domain={domain}
        token="tok"
        fetcher={fetcher as unknown as typeof fetch}
      />,
    );
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Acesso restrito ao Super ADM",
    );
  });
});
