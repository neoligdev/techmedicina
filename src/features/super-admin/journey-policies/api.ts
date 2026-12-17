import { z } from "zod";
import {
  journeyPolicyOverviewSchema,
  journeyPolicyVersionSchema,
  type JourneyPolicyCommand,
  type JourneyPolicyVersion,
} from "./contracts";

export type Overview = z.infer<typeof journeyPolicyOverviewSchema>;
export type JourneyPolicyApi = {
  load: () => Promise<Overview>;
  send: (command: JourneyPolicyCommand) => Promise<JourneyPolicyVersion>;
};

export function createJourneyPolicyApi(fetcher: typeof fetch = fetch): JourneyPolicyApi {
  async function call(init?: RequestInit) {
    const response = await fetcher("/api/platform/journey-policies", {
      ...init,
      cache: "no-store",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const message = z.object({ error: z.string() }).safeParse(body);
      throw new Error(message.success ? message.data.error : "Falha ao falar com o servidor");
    }
    return body;
  }
  return {
    load: async () => journeyPolicyOverviewSchema.parse(await call()),
    send: async (command) =>
      z
        .object({ policy: journeyPolicyVersionSchema })
        .parse(await call({ method: "POST", body: JSON.stringify(command) })).policy,
  };
}
