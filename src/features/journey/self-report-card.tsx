import { useEffect, useRef, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { journeySelfReportInputSchema } from "./contracts";
import { journeySelfReportReceiptSchema, JourneySelfReportConflict } from "./self-report-client";
type Input = {
  goalId: string;
  sourceEventId: string;
  occurredAt: string;
  outcome?: "done" | "not_done" | undefined;
};
type Outcome = "done" | "not_done";
type Props = {
  clinicId: string;
  patientId: string;
  title: string;
  input: Input;
  canReport?: boolean;
  /** Mostra "Realizei / Não realizei". Exige a migração 053 no ambiente; desligado por padrão. */
  allowNotDone?: boolean;
  send: (input: Input) => Promise<unknown>;
};
/** Parent supplies a stable event ID/time for this report and an authorized goal.
 * Unmounted local UI; browser permission is not server authorization.
 */
export function JourneySelfReportCard(props: Props) {
  return (
    <SelfReportCard
      key={`${props.clinicId}:${props.patientId}:${props.input.goalId}:${props.input.sourceEventId}:${props.input.occurredAt}`}
      {...props}
    />
  );
}
function SelfReportCard({
  clinicId,
  patientId,
  title,
  input,
  canReport = false,
  allowNotDone = false,
  send,
}: Props) {
  // Uma vez escolhido, o desfecho fica preso ao mesmo sourceEventId (reenvio idempotente).
  const [chosen, setChosen] = useState<Outcome | null>(null);
  const [state, setState] = useState<"ready" | "sending" | "uncertain" | "conflict" | "confirmed">(
    "ready",
  );
  const active = useRef(true),
    pending = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  async function submit(outcome: Outcome) {
    if (!canReport || pending.current || state === "confirmed" || state === "conflict") return;
    if (chosen && chosen !== outcome) return;
    pending.current = true;
    setChosen(outcome);
    setState("sending");
    try {
      const event = journeySelfReportInputSchema.parse(
        outcome === "not_done" ? { ...input, outcome } : input,
      );
      const receipt = journeySelfReportReceiptSchema.parse(await send(event));
      if (!active.current) return;
      if (
        receipt.clinicId !== clinicId ||
        receipt.patientId !== patientId ||
        receipt.goalId !== event.goalId ||
        receipt.sourceEventId !== event.sourceEventId ||
        Date.parse(receipt.occurredAt) !== Date.parse(event.occurredAt) ||
        (receipt.outcome ?? "done") !== outcome
      )
        throw new Error("Unexpected receipt");
      setState("confirmed");
    } catch (error) {
      if (active.current)
        setState(error instanceof JourneySelfReportConflict ? "conflict" : "uncertain");
    } finally {
      pending.current = false;
    }
  }
  return (
    <Card aria-busy={state === "sending"}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p role="status" aria-live="polite">
          {state === "confirmed"
            ? allowNotDone
              ? `Registro confirmado: ${chosen === "not_done" ? "não realizei" : "realizei"}.`
              : "Registro confirmado."
            : state === "conflict"
              ? "Há um conflito neste registro. Consulte seu acompanhamento antes de criar outro."
              : state === "uncertain"
                ? "Não foi possível confirmar. Você pode reenviar o mesmo registro."
                : state === "sending"
                  ? "Confirmando registro…"
                  : allowNotDone
                    ? "Você realizou esta atividade? Se preferir não responder, ela fica como não informada."
                    : "Informe apenas uma atividade que você realizou."}
        </p>
        {canReport && allowNotDone ? (
          state === "uncertain" && chosen ? (
            <Button variant="outline" onClick={() => submit(chosen)}>
              Reenviar mesmo registro
            </Button>
          ) : (
            <div className="flex gap-2">
              {(["done", "not_done"] as const).map((option) => (
                <Button
                  key={option}
                  variant={chosen === option ? "default" : "outline"}
                  aria-pressed={chosen === option}
                  onClick={() => submit(option)}
                  disabled={state !== "ready"}
                >
                  {option === "done" ? "Realizei" : "Não realizei"}
                </Button>
              ))}
            </div>
          )
        ) : canReport ? (
          <Button
            variant="outline"
            onClick={() => submit("done")}
            disabled={state === "sending" || state === "confirmed" || state === "conflict"}
          >
            {state === "uncertain" ? "Reenviar mesmo registro" : "Registrar atividade realizada"}
          </Button>
        ) : (
          <p>Registro indisponível neste contexto.</p>
        )}
      </CardContent>
    </Card>
  );
}
