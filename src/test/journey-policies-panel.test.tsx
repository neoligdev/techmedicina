import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  JourneyPoliciesPage,
  type JourneyPolicyApi,
} from "../features/super-admin/journey-policies";
import { JOURNEY_POLICY_V1_0 } from "../lib/journey/journey-policy";
import {
  SIMULATION_PROFILES,
  simulateProfile,
} from "../features/super-admin/journey-policies/simulate";
afterEach(cleanup);

const draft = {
  ...JOURNEY_POLICY_V1_0,
  rationale: "Matriz inicial provisória do proprietário",
  clinicalStatus: "provisional" as const,
  createdAt: "2026-12-17T00:00:00Z",
  activatedAt: null,
  retiredAt: null,
  state: "draft" as const,
};
function api(policies = [draft]): JourneyPolicyApi & { send: ReturnType<typeof vi.fn> } {
  return {
    load: vi.fn().mockResolvedValue({
      policies,
      audit: [
        {
          id: 1,
          rulesVersion: "jornada-v1.0",
          action: "create",
          actorUserId: "00000000-0000-4000-8000-000000000001",
          reason: "Matriz inicial provisória do proprietário",
          occurredAt: "2026-12-17T00:00:00Z",
        },
      ],
    }),
    send: vi.fn().mockResolvedValue({ ...draft, rulesVersion: "jornada-v1.1" }),
  };
}

it("v1.0 não é ativada sozinha; sem versão ativa o painel avisa que nada é calculado", async () => {
  const fake = api();
  await act(async () => {
    render(<JourneyPoliciesPage api={fake} />);
  });
  expect(screen.getByText(/Nenhuma versão ativa/)).toBeTruthy();
  expect(screen.getAllByText("Provisória (sem homologação clínica)").length).toBeGreaterThan(0);
  expect(screen.getByText(/Total 100/)).toBeTruthy();
  expect(screen.getByText("Criada")).toBeTruthy();
  expect(fake.send).not.toHaveBeenCalled();
});

it("ativação exige digitar a versão e justificar", async () => {
  const fake = api();
  await act(async () => {
    render(<JourneyPoliciesPage api={fake} />);
  });
  const button = screen.getByRole("button", { name: "Ativar jornada-v1.0" });
  expect(button).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Para ativar, digite jornada-v1.0"), {
    target: { value: "jornada-v1.0" },
  });
  expect(button).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Justificativa da ativação"), {
    target: { value: "Homologação com clínica sintética" },
  });
  await act(async () => {
    fireEvent.click(button);
  });
  expect(fake.send).toHaveBeenCalledWith({
    action: "activate",
    rulesVersion: "jornada-v1.0",
    confirmRulesVersion: "jornada-v1.0",
    reason: "Homologação com clínica sintética",
  });
});

it("nova versão: mostra total, bloqueia soma diferente de 100 e simula perfis", async () => {
  const fake = api();
  await act(async () => {
    render(<JourneyPoliciesPage api={fake} />);
  });
  const create = screen.getByRole("button", { name: "Criar versão (rascunho, não ativa)" });
  fireEvent.change(screen.getByLabelText("Identificador da versão"), {
    target: { value: "jornada-v1.1" },
  });
  fireEvent.change(screen.getByLabelText("Justificativa (mínimo 10 caracteres)"), {
    target: { value: "Ajuste proposto para homologação" },
  });
  expect(create).toBeEnabled();
  fireEvent.change(screen.getByLabelText("Sono"), { target: { value: "25" } });
  expect(screen.getByText(/a soma precisa ser 100/)).toBeTruthy();
  expect(create).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Atividade física"), { target: { value: "15" } });
  expect(create).toBeEnabled();
  expect(screen.getByText(/Sem protocolo vinculado/).textContent).toContain("100/100");
  await act(async () => {
    fireEvent.click(create);
  });
  expect(fake.send).toHaveBeenCalledWith(
    expect.objectContaining({
      action: "create",
      rulesVersion: "jornada-v1.1",
      clinicalStatus: "provisional",
      weights: expect.objectContaining({ sleep: 25, activity: 15 }),
    }),
  );
});

it("perfis sintéticos: qualquer paciente completo alcança 100; ausência total não vira zero", () => {
  const results = Object.fromEntries(
    SIMULATION_PROFILES.map((profile) => [
      profile.id,
      simulateProfile(JOURNEY_POLICY_V1_0, profile),
    ]),
  );
  expect(results["all"]!.score).toBe(100);
  expect(results["no-protocol"]!.score).toBe(100);
  expect(results["medication-hydration"]!.score).toBe(60);
  expect(results["silent"]!.status).toBe("not_evaluable");
  expect(results["silent"]!.score).toBeNull();
});
