// Verificador automatizado do roteamento White Label (Node).
//
// Por que existe: o app publicado roda no Cloudflare Workers, onde não há conexão HTTPS com IP fixado nem
// leitura do certificado. A verificação de roteamento (sonda HTTPS pinada) precisa rodar em Node: na máquina
// do operador ou em um job agendado (ex.: GitHub Actions) com os segredos do ambiente de homologação.
//
// Uso:
//   npx tsx scripts/white-label-verifier.ts status <domainId>
//   npx tsx scripts/white-label-verifier.ts verify-routing <domainId>
//
// Ambiente (nunca no repositório): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, TM_ROUTING_PROJECT_ID,
// TM_ROUTING_SIGNING_KEYS (mesmo chaveiro do servidor, usado só para derivar a chave PÚBLICA de verificação),
// TM_VERIFIER_ACTOR_ID (Super ADM responsável; o banco revalida e audita esse ator).
// Não ativa domínios. A saída nunca contém chaves.
import { z } from "zod";
import { createDomainLifecycleService } from "../src/lib/white-label/domain-lifecycle.server";
import { createPrivateRpc } from "../src/lib/white-label/private-rpc.server";
import { loadRoutingConfig } from "../src/lib/white-label/routing-keyring.server";

const [command, domainId] = process.argv.slice(2);
const actor = z.string().uuid().safeParse(process.env["TM_VERIFIER_ACTOR_ID"]);
if (
  !["status", "verify-routing"].includes(command ?? "") ||
  !z.string().uuid().safeParse(domainId).success ||
  !actor.success
) {
  console.error(
    "uso: npx tsx scripts/white-label-verifier.ts <status|verify-routing> <domainId>  (TM_VERIFIER_ACTOR_ID obrigatório)",
  );
  process.exit(2);
}
const context = { identity: { userId: actor.data, globalRole: "super_admin" as const, links: [] } };
const unavailable = async () => {
  throw new Error("Operação exige a sessão do Super ADM pelo endpoint do app");
};
const service = createDomainLifecycleService({
  bearer: unavailable,
  readDomain: unavailable,
  privateRpc: createPrivateRpc(),
  config: () => loadRoutingConfig(),
  txtLookup: unavailable,
});
try {
  const result =
    command === "status"
      ? await service.status(context, { domainId: domainId! })
      : await service.verifyRouting(context, { domainId: domainId! });
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  const status = error && typeof error === "object" && "status" in error ? error.status : null;
  console.error(
    `falha${status ? ` (${String(status)})` : ""}: ${error instanceof Error ? error.message : "erro"}`,
  );
  process.exit(1);
}
