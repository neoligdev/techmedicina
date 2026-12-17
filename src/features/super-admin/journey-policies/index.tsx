import { useCallback, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_JOURNEY_WEIGHTS, type JourneyGoalKind } from "@/features/journey/contracts";
import {
  JOURNEY_POLICY_V1_0,
  journeyScoringPolicySchema,
  totalPolicyWeight,
  type JourneyScoringPolicy,
} from "@/lib/journey/journey-policy";
import {
  CLINICAL_STATUS_LABELS,
  POLICY_STATE_LABELS,
  journeyPolicyOverviewSchema,
  journeyPolicyVersionSchema,
  type JourneyPolicyCommand,
  type JourneyPolicyVersion,
} from "./contracts";
import { SIMULATION_PROFILES, simulateProfile } from "./simulate";

const KIND_LABELS: Record<JourneyGoalKind, string> = {
  sleep: "Sono",
  activity: "Atividade física",
  nutrition: "Alimentação",
  medication: "Adesão medicamentosa",
  hydration: "Hidratação",
  emotion: "Bem-estar emocional",
  check_in: "Check-in",
  protocol: "Protocolo",
};
const KINDS = Object.keys(DEFAULT_JOURNEY_WEIGHTS) as JourneyGoalKind[];
const ACTION_LABELS = { create: "Criada", activate: "Ativada", retire: "Aposentada" } as const;

import { createJourneyPolicyApi, type JourneyPolicyApi, type Overview } from "./api";
export type { JourneyPolicyApi };

function formatWeight(value: number) {
  return value.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

export function JourneyPoliciesPage({ api: injected }: { api?: JourneyPolicyApi }) {
  const api = useMemo(() => injected ?? createJourneyPolicyApi(), [injected]);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setOverview(await api.load());
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Falha ao carregar");
    }
  }, [api]);
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const active = overview?.policies.find((policy) => policy.state === "active") ?? null;

  async function run(command: JourneyPolicyCommand, success: string) {
    setBusy(true);
    setNotice(null);
    try {
      await api.send(command);
      setNotice(success);
      setError(null);
      await refresh();
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Falha ao salvar");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Pesos da JORNADA</h1>
        <p className="text-sm text-muted-foreground">
          JORNADA mede participação nos compromissos de saúde; não é diagnóstico. Cada versão é
          imutável: para mudar pesos, crie uma nova versão. A ativação é sempre explícita e
          auditada.
        </p>
      </header>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}

      <Card>
        <CardHeader>
          <CardTitle>Versão vigente</CardTitle>
        </CardHeader>
        <CardContent>
          {!overview ? (
            <p>Carregando…</p>
          ) : active ? (
            <PolicySummary policy={active} />
          ) : (
            <p>
              Nenhuma versão ativa. Sem versão ativa o servidor não calcula pontuações nem escudos.
            </p>
          )}
        </CardContent>
      </Card>

      <CreateVersionCard
        base={active ?? null}
        busy={busy}
        onCreate={(command) => run(command, `Versão ${command.rulesVersion} criada como rascunho.`)}
      />

      <Card>
        <CardHeader>
          <CardTitle>Versões</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {overview?.policies.length === 0 && <p>Nenhuma versão cadastrada.</p>}
          {[...(overview?.policies ?? [])].reverse().map((policy) => (
            <div key={policy.rulesVersion} className="rounded-xl border p-4 space-y-3">
              <PolicySummary policy={policy} />
              {policy.state === "draft" && (
                <ActivateForm
                  policy={policy}
                  busy={busy}
                  onActivate={(command) => run(command, `Versão ${command.rulesVersion} ativada.`)}
                />
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Auditoria</CardTitle>
        </CardHeader>
        <CardContent>
          {overview && overview.audit === null ? (
            <p>Trilha de auditoria indisponível neste ambiente (requer a migração 054).</p>
          ) : overview?.audit?.length ? (
            <ul className="space-y-2">
              {overview.audit.map((entry) => (
                <li key={entry.id} className="text-sm">
                  <strong>{ACTION_LABELS[entry.action]}</strong> · {entry.rulesVersion} ·{" "}
                  <time dateTime={entry.occurredAt}>
                    {new Date(entry.occurredAt).toLocaleString("pt-BR")}
                  </time>
                  <br />
                  <span className="text-muted-foreground">{entry.reason}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>Nenhum registro de auditoria.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function PolicySummary({ policy }: { policy: JourneyPolicyVersion }) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <strong>{policy.rulesVersion}</strong>
        <Badge variant={policy.state === "active" ? "default" : "outline"}>
          {POLICY_STATE_LABELS[policy.state]}
        </Badge>
        <Badge variant={policy.clinicalStatus === "provisional" ? "secondary" : "default"}>
          {CLINICAL_STATUS_LABELS[policy.clinicalStatus]}
        </Badge>
      </div>
      <p className="text-sm">
        {KINDS.map((kind) => `${KIND_LABELS[kind]} ${formatWeight(policy.weights[kind])}`).join(
          " · ",
        )}{" "}
        · <strong>Total {formatWeight(totalPolicyWeight(policy))}</strong>
      </p>
      <p className="text-sm text-muted-foreground">{policy.rationale}</p>
    </div>
  );
}

function CreateVersionCard({
  base,
  busy,
  onCreate,
}: {
  base: JourneyPolicyVersion | null;
  busy: boolean;
  onCreate: (command: Extract<JourneyPolicyCommand, { action: "create" }>) => Promise<boolean>;
}) {
  const [rulesVersion, setRulesVersion] = useState("");
  const [weights, setWeights] = useState<Record<JourneyGoalKind, string>>(
    () =>
      Object.fromEntries(
        KINDS.map((kind) => [kind, String((base ?? JOURNEY_POLICY_V1_0).weights[kind])]),
      ) as Record<JourneyGoalKind, string>,
  );
  const [rationale, setRationale] = useState("");
  const [clinicalStatus, setClinicalStatus] = useState<"provisional" | "clinically_reviewed">(
    "provisional",
  );

  const parsed = journeyScoringPolicySchema.safeParse({
    rulesVersion: rulesVersion || "simulacao",
    weights: Object.fromEntries(KINDS.map((kind) => [kind, Number(weights[kind])])),
    splitKindWeight: true,
    absenceAsNoData: true,
  });
  const policy: JourneyScoringPolicy | null = parsed.success ? parsed.data : null;
  const total = policy ? totalPolicyWeight(policy) : null;
  const totalOk = total !== null && Math.abs(total - 100) < 1e-9;
  const canCreate =
    !!policy &&
    totalOk &&
    /^[a-z0-9][a-z0-9._-]{0,63}$/.test(rulesVersion) &&
    rationale.trim().length >= 10;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Nova versão</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {KINDS.map((kind) => (
            <div key={kind} className="space-y-1">
              <Label htmlFor={`weight-${kind}`}>{KIND_LABELS[kind]}</Label>
              <Input
                id={`weight-${kind}`}
                inputMode="decimal"
                value={weights[kind]}
                onChange={(event) => setWeights({ ...weights, [kind]: event.target.value })}
              />
            </div>
          ))}
        </div>
        <p role="status" aria-live="polite">
          Total dos pesos: <strong>{total === null ? "inválido" : formatWeight(total)}</strong>
          {total !== null && !totalOk && " — a soma precisa ser 100."}
        </p>

        <div>
          <h3 className="font-semibold mb-2">Simulação de perfis (dados sintéticos)</h3>
          {policy ? (
            <ul className="space-y-1 text-sm">
              {SIMULATION_PROFILES.map((profile) => {
                const result = simulateProfile(policy, profile);
                return (
                  <li key={profile.id}>
                    {profile.label}:{" "}
                    <strong>
                      {result.status === "evaluated" ? `${result.score}/100` : "dia não avaliável"}
                    </strong>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm">Corrija os pesos para simular.</p>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="policy-version">Identificador da versão</Label>
            <Input
              id="policy-version"
              placeholder="jornada-v1.1"
              value={rulesVersion}
              onChange={(event) => setRulesVersion(event.target.value.trim())}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="policy-status">Situação clínica</Label>
            <select
              id="policy-status"
              className="h-10 w-full rounded-md border bg-background px-3"
              value={clinicalStatus}
              onChange={(event) =>
                setClinicalStatus(event.target.value as "provisional" | "clinically_reviewed")
              }
            >
              <option value="provisional">{CLINICAL_STATUS_LABELS.provisional}</option>
              <option value="clinically_reviewed">
                {CLINICAL_STATUS_LABELS.clinically_reviewed}
              </option>
            </select>
          </div>
        </div>
        <div className="space-y-1">
          <Label htmlFor="policy-rationale">Justificativa (mínimo 10 caracteres)</Label>
          <Textarea
            id="policy-rationale"
            value={rationale}
            onChange={(event) => setRationale(event.target.value)}
          />
        </div>
        <Button
          disabled={!canCreate || busy}
          onClick={async () => {
            if (!policy || !canCreate) return;
            const created = await onCreate({
              action: "create",
              rulesVersion,
              weights: policy.weights,
              splitKindWeight: true,
              absenceAsNoData: true,
              rationale: rationale.trim(),
              clinicalStatus,
            });
            if (created) {
              setRulesVersion("");
              setRationale("");
            }
          }}
        >
          Criar versão (rascunho, não ativa)
        </Button>
      </CardContent>
    </Card>
  );
}

function ActivateForm({
  policy,
  busy,
  onActivate,
}: {
  policy: JourneyPolicyVersion;
  busy: boolean;
  onActivate: (command: Extract<JourneyPolicyCommand, { action: "activate" }>) => Promise<boolean>;
}) {
  const [confirm, setConfirm] = useState("");
  const [reason, setReason] = useState("");
  const ready = confirm === policy.rulesVersion && reason.trim().length >= 10;
  return (
    <div className="space-y-2 border-t pt-3">
      {policy.clinicalStatus === "provisional" && (
        <p className="text-sm">Atenção: esta versão é provisória e não tem homologação clínica.</p>
      )}
      <Label htmlFor={`confirm-${policy.rulesVersion}`}>
        Para ativar, digite {policy.rulesVersion}
      </Label>
      <Input
        id={`confirm-${policy.rulesVersion}`}
        value={confirm}
        onChange={(event) => setConfirm(event.target.value)}
      />
      <Label htmlFor={`reason-${policy.rulesVersion}`}>Justificativa da ativação</Label>
      <Textarea
        id={`reason-${policy.rulesVersion}`}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      <Button
        variant="outline"
        disabled={!ready || busy}
        onClick={() =>
          void onActivate({
            action: "activate",
            rulesVersion: policy.rulesVersion,
            confirmRulesVersion: confirm,
            reason: reason.trim(),
          })
        }
      >
        Ativar {policy.rulesVersion}
      </Button>
    </div>
  );
}
