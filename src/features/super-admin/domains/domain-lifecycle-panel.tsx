import React, { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Circle, Loader2, RefreshCw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DomainDnsInstructions } from "./domain-dns-instructions";
import type { ReservedDomain } from "./types";

type Stage =
  "reserved" | "awaiting_dns" | "dns_verified" | "awaiting_routing" | "routing_verified" | "active";

interface LifecycleStatus {
  stage: Stage;
  nextAction: string;
  clinicActive: boolean | null;
  domain: { id: string; revision: number; status: string; hostname: string };
  dnsChallenge: { id: string; expiresAt: string } | null;
  dnsProof: { challengeId: string; verifiedAt: string; expiresAt: string } | null;
  routingChallenge: { id: string; expiresAt: string; keyId: string } | null;
  routingReceipt: { challengeId: string; recordedAt: string; expiresAt: string } | null;
  activation: { activatedAt: string; validUntil: string } | null;
  keyring: {
    projectConfigured: boolean;
    activeKeyId: string | null;
    loadedKeys: { keyId: string }[];
    activationEnabled: boolean;
  };
}

const STEPS: { stage: Stage; label: string }[] = [
  { stage: "reserved", label: "Reservado" },
  { stage: "awaiting_dns", label: "Aguardando TXT no DNS" },
  { stage: "dns_verified", label: "DNS verificado" },
  { stage: "awaiting_routing", label: "Aguardando prova de roteamento" },
  { stage: "routing_verified", label: "Roteamento verificado" },
  { stage: "active", label: "Ativo" },
];

const NEXT_LABEL: Record<string, string> = {
  issue_dns_challenge: "Emitir o desafio DNS",
  verify_dns: "Criar o registro TXT no provedor de DNS e verificar",
  issue_routing_challenge: "Emitir o desafio de roteamento",
  verify_routing: "Verificar o roteamento HTTPS",
  activate: "Ativar o domínio",
  activation_disabled: "Ativação desabilitada nesta etapa da homologação",
  activate_clinic_first: "A clínica precisa estar ativa antes da ativação do domínio",
  none: "Nenhuma ação pendente",
};

const fmt = (iso: string | undefined | null) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

interface Props {
  domain: ReservedDomain;
  token: string | null;
  fetcher?: typeof fetch;
}

export function DomainLifecyclePanel({ domain, token, fetcher = fetch }: Props) {
  const [status, setStatus] = useState<LifecycleStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // O valor do TXT só existe em memória, logo após a emissão: não é gravado no navegador.
  const [challengeToken, setChallengeToken] = useState<string | undefined>();
  const mounted = useRef(true);

  const headers = useCallback(
    (json: boolean): Record<string, string> => ({
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(json ? { "Content-Type": "application/json" } : {}),
    }),
    [token],
  );

  const load = useCallback(async () => {
    setError("");
    try {
      const params = new URLSearchParams({ view: "status", domainId: domain.id });
      const response = await fetcher(`/api/platform/domain-lifecycle?${params}`, {
        headers: headers(false),
        cache: "no-store",
      });
      const body = (await response.json()) as LifecycleStatus & { error?: string };
      if (!mounted.current) return;
      if (!response.ok) {
        setError(body.error ?? "Estado indisponível");
        return;
      }
      setStatus(body);
    } catch {
      if (mounted.current) setError("Estado indisponível");
    }
  }, [domain.id, fetcher, headers]);

  useEffect(() => {
    mounted.current = true;
    void load();
    return () => {
      mounted.current = false;
    };
  }, [load]);

  const run = async (body: Record<string, unknown>, success: string) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetcher("/api/platform/domain-lifecycle", {
        method: "POST",
        headers: headers(true),
        body: JSON.stringify(body),
      });
      const json = (await response.json()) as {
        error?: string;
        result?: { record?: { value?: string } };
      };
      if (!response.ok) {
        setError(json.error ?? "Operação indisponível");
        return;
      }
      const value = json.result?.record?.value;
      if (value?.startsWith("plugpix-domain-verification="))
        setChallengeToken(value.slice("plugpix-domain-verification=".length));
      setNotice(success);
      await load();
    } catch {
      setError("Operação indisponível");
    } finally {
      if (mounted.current) setBusy(false);
    }
  };

  const stage = status?.stage;
  const current = STEPS.findIndex((s) => s.stage === stage);
  const canActivate =
    stage === "routing_verified" &&
    status?.keyring.activationEnabled &&
    status.clinicActive === true;

  return (
    <Card className="border-border/60 bg-card/60 shadow-sm" data-testid="domain-lifecycle-panel">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <CardTitle className="text-base font-semibold">
              Ciclo de verificação do domínio
            </CardTitle>
            <CardDescription className="text-xs">{domain.hostname}</CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1"
            disabled={busy}
            onClick={() => void load()}
          >
            <RefreshCw size={12} /> Atualizar estado
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-2 text-xs text-destructive"
          >
            <ShieldAlert size={14} className="mt-0.5 shrink-0" /> {error}
          </div>
        )}
        {notice && (
          <p className="text-xs text-emerald-700" role="status">
            {notice}
          </p>
        )}
        {!status && !error && (
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Loader2 size={12} className="animate-spin" /> Carregando estado…
          </p>
        )}
        {status && (
          <>
            <ol className="grid gap-1.5" aria-label="Etapas do domínio">
              {STEPS.map((step, i) => (
                <li
                  key={step.stage}
                  className="flex items-center gap-2 text-xs"
                  aria-current={i === current ? "step" : undefined}
                >
                  {i < current || stage === "active" ? (
                    <CheckCircle2 size={14} className="text-emerald-600" />
                  ) : (
                    <Circle
                      size={14}
                      className={i === current ? "text-primary" : "text-muted-foreground/50"}
                    />
                  )}
                  <span className={i === current ? "font-semibold" : "text-muted-foreground"}>
                    {step.label}
                  </span>
                </li>
              ))}
            </ol>
            {stage === "active" && (
              <p className="text-xs text-emerald-700">
                Domínio vinculado à clínica por prazo indeterminado. A expiração das provas iniciais
                e a rotação de chaves não o desativam.
              </p>
            )}
            <p className="text-xs">
              <strong>Próxima ação:</strong> {NEXT_LABEL[status.nextAction] ?? status.nextAction}
            </p>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
              <dt>Desafio DNS expira</dt>
              <dd>{fmt(status.dnsChallenge?.expiresAt)}</dd>
              <dt>Prova DNS válida até</dt>
              <dd>{fmt(status.dnsProof?.expiresAt)}</dd>
              <dt>Recibo de roteamento</dt>
              <dd>{fmt(status.routingReceipt?.recordedAt)}</dd>
              <dt>Ativado em</dt>
              <dd>{fmt(status.activation?.activatedAt)}</dd>
              <dt>Prova inicial válida até (histórico)</dt>
              <dd>{fmt(status.activation?.validUntil)}</dd>
              <dt>Chave de roteamento</dt>
              <dd>
                {status.keyring.projectConfigured && status.keyring.activeKeyId
                  ? status.keyring.activeKeyId
                  : "não configurada"}
              </dd>
              <dt>Clínica</dt>
              <dd>{status.clinicActive ? "ativa" : "inativa"}</dd>
            </dl>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                className="h-8 text-xs"
                disabled={busy || !(stage === "reserved" || stage === "awaiting_dns")}
                onClick={() =>
                  void run(
                    {
                      action: "issue_dns_challenge",
                      domainId: domain.id,
                      expectedRevision: status.domain.revision,
                    },
                    "Desafio DNS emitido. Crie o registro TXT abaixo no provedor de DNS.",
                  )
                }
              >
                {stage === "awaiting_dns" ? "Reemitir desafio DNS" : "Emitir desafio DNS"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 text-xs"
                disabled={busy || stage !== "awaiting_dns"}
                onClick={() =>
                  void run({ action: "verify_dns", domainId: domain.id }, "DNS verificado.")
                }
              >
                Verificar DNS
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 text-xs"
                disabled={busy || stage !== "dns_verified" || !status.dnsProof}
                onClick={() =>
                  void run(
                    {
                      action: "issue_routing_challenge",
                      domainId: domain.id,
                      dnsChallengeId: status.dnsProof?.challengeId,
                    },
                    "Desafio de roteamento emitido.",
                  )
                }
              >
                Emitir desafio de roteamento
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 text-xs"
                disabled={busy || stage !== "awaiting_routing"}
                onClick={() =>
                  void run(
                    { action: "verify_routing", domainId: domain.id },
                    "Roteamento verificado.",
                  )
                }
              >
                Verificar roteamento
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                className="h-8 text-xs"
                disabled={busy || !canActivate || !status.routingReceipt}
                title={canActivate ? "Ativa o domínio" : NEXT_LABEL[status.nextAction]}
                onClick={() => {
                  if (!status.routingReceipt) return;
                  if (
                    typeof window !== "undefined" &&
                    !window.confirm(`Ativar ${domain.hostname}?`)
                  )
                    return;
                  void run(
                    {
                      action: "activate",
                      domainId: domain.id,
                      expectedRevision: status.domain.revision,
                      challengeId: status.routingReceipt.challengeId,
                    },
                    "Domínio ativado.",
                  );
                }}
              >
                Ativar domínio
              </Button>
            </div>
            {stage === "awaiting_routing" && (
              <p className="text-[11px] text-muted-foreground">
                A verificação de roteamento abre uma conexão HTTPS fixada no IP do domínio. Se o
                servidor publicado responder indisponível, rode o verificador Node:{" "}
                <code>npx tsx scripts/white-label-verifier.ts verify-routing {domain.id}</code>.
              </p>
            )}
            {(stage === "awaiting_dns" || challengeToken) && (
              <DomainDnsInstructions
                domain={domain}
                {...(challengeToken ? { challengeToken } : {})}
              />
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
