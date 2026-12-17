# Lotes D–I — preparação e simulação local (17/12/2026)

Escopo autorizado: **somente preparação e simulação local**. Nada foi aplicado ao Cloud. A aplicação de qualquer lote exige autorização específica do proprietário, precedida da comparação das impressões digitais no Cloud (somente leitura).

## 1. Método

Igual aos lotes A/B/C:

- Banco PGlite reconstruído no estado do Cloud após o lote C (migrações base + `lote-a/b/c.sql`, papéis e privilégios padrão do Cloud). O ponto de partida simulado é idêntico a `manifest.json` → `c.cloudAfter` (funções `bfbbda4a…`, relações `ea1ddeb8…`, 43 funções).
- Cada lote é **um único pedido multi-instrução** (uma transação implícita) com guarda de pré-condição (impressão digital exata do estado anterior), corpo das migrações e guarda de pós-condição (impressão digital exata + verificações semânticas). Qualquer divergência levanta `LOTE ABORTADO` e nada persiste.
- Impressões digitais em três partes: **funções** (definição + ACL), **relações** (ACLs) e **estrutura** (colunas, restrições exceto NOT NULL do tipo `n`, índices, gatilhos e políticas).
- Guardas semânticas da pós-condição: RLS ativo em todas as tabelas novas, nenhum privilégio para `anon` nas tabelas novas, `authenticated` sem escrita direta, tabelas novas vazias, funções novas não executáveis por `anon`.
- Reversão gerada a partir do diff de catálogo e testada: volta exatamente à impressão digital anterior; reaplicar reproduz a posterior. A reversão só roda se a pós-condição do lote confere, as tabelas novas estão vazias e as colunas novas não têm valores diferentes do padrão.
- Sondas sintéticas (`sonda-lote-*.sql`) em blocos `DO` que **sempre** terminam com `RAISE EXCEPTION 'PROBE_RESULT fail=… ok=…'`: nenhum dado persiste.

Geradores: `scripts/build-cloud-probes-dh.mjs` (rodar primeiro) e `scripts/build-cloud-batches-dh.mjs`. Ambos são determinísticos (regerar produz o mesmo manifesto).

## 2. Lotes

| Lote | Migrações               | Pacote (sha256) | Reversão (sha256) | Funções | Observação                                                                        |
| ---- | ----------------------- | --------------- | ----------------- | ------- | --------------------------------------------------------------------------------- |
| D    | 017, 018, 019           | `c3893df20802…` | `dfe31abd0124…`   | 43 → 47 | Desafio e prova DNS                                                               |
| E    | 020, 021, 022, 023, 024 | `0c8ed6f0aca1…` | `f3be605fa18d…`   | 47 → 55 | Chaves de roteamento privadas e auditoria                                         |
| F    | 025, 026, 043           | `93cd39cc9635…` | `85df802bb820…`   | 55 → 58 | Ativação do domínio; descoberta do paciente pelo domínio (jornada e hidratação)   |
| G    | 027, 028, 029           | `519895f00717…` | `840adf73d9e6…`   | 58 → 61 | Histórico, metas e status do paciente                                             |
| H    | 054                     | `cfb628ed857a…` | `9da16e7f23df…`   | 61 → 62 | Leitura da auditoria de políticas JORNADA (painel Super ADM)                      |
| I    | 053                     | `bf5c7f86c03c…` | `d9697ff956be…`   | 62 → 64 | "Realizei / Não realizei" — **aplicar somente junto com a publicação da develop** |

Hashes completos, hashes de cada migração de origem e impressões digitais esperadas: `database/cloud-batches/manifest-dh.json`.

### Impressões digitais esperadas

| Após | Funções    | Relações   | Estrutura  |
| ---- | ---------- | ---------- | ---------- |
| C    | `bfbbda4a` | `ea1ddeb8` | `e93cbf65` |
| D    | `9e61df38` | `9c515514` | `8b041d20` |
| E    | `f6c77ca8` | `7405bbcc` | `eb2c57d4` |
| F    | `33e0060a` | `55696c45` | `d9356604` |
| G    | `867fb3a4` | `55696c45` | `a137bf47` |
| H    | `b0b3daa0` | `55696c45` | `a137bf47` |
| I    | `263c213c` | `55696c45` | `00ff5cf6` |

## 3. Resultados

| Verificação                                                                  | Resultado                                      |
| ---------------------------------------------------------------------------- | ---------------------------------------------- |
| Sondas cumulativas D→I (`fail` / `ok`)                                       | D 0/10, E 0/17, F 0/24, G 0/30, H 0/35, I 0/44 |
| Ordem errada, falha no meio do lote e reaplicação                            | Abortam sem alterar nada                       |
| Sondas não deixam linhas; superfície `anon` inalterada                       | OK                                             |
| Reversão do lote I com linha `not_done` / com linha `done`                   | Aborta / passa                                 |
| Reversão completa I→D                                                        | Restaura o estado pós-C                        |
| Cadeia de domínio (`domain-routing-persistence`) no modo Cloud (pós-C + D–I) | 48/48                                          |
| `cloud-batches-dh-simulation` + modo Cloud + simulação A–C                   | 60/60                                          |
| Suíte completa                                                               | 197 arquivos, 1649 testes                      |
| `tsc` / `eslint`                                                             | OK / 0 erros (7 avisos já existentes)          |

O que as sondas cobrem:

- **D:** emissão de desafio pelo operador; negação para outros papéis e para outra clínica.
- **E:** funções privadas de roteamento executáveis somente por `service_role`.
- **F:** ativação negada sem prova; domínio não ativo não resolve para os hosts de jornada e hidratação; `anon` negado.
- **G:** autorrelato legado; status, histórico e metas próprios; negações entre clínicas.
- **H:** leitura da auditoria de políticas.
- **I:** `not_done`, idempotência, troca de resultado recusada (`unique_violation`), resultado inválido recusado, linha legada contada como `done`.

## 4. Achados

1. **A 053 passou para um lote próprio (I).** Os validadores Zod estritos da `main` publicada (`persisted-event.ts` e `self-report-history.ts`) recusariam o campo novo `outcome`. Aplicar a 053 antes de publicar a develop quebraria a leitura de eventos e do histórico na `main`. A 053 só deve ir ao Cloud junto com a publicação do código da develop.
2. **Exposição.** Nenhum objeto de D–I é acessível a `anon`. As funções privadas do worker de domínio são executáveis somente por `service_role` (privilégios padrão do Cloud), que é a identidade de servidor prevista. `sandbox_exec` recebe SELECT/INSERT nas tabelas novas, a mesma postura de plataforma das tabelas existentes.
3. **025 apenas amplia restrições:** `status` ganha `active`; `action` ganha `domain_activated`. É segura com dados existentes.
4. **Chaves de roteamento** são provisionadas por INSERT direto do proprietário em `tm_domain_routing_keys` (não há função). É um passo de infraestrutura separado, que exige decisão e autorização.
5. **Pendência antes de aplicar:** a impressão digital de **estrutura** nunca foi comparada com o Cloud real (PG 17.11 no Cloud, PG 18.3 na simulação). A NOT NULL do tipo `n` já é excluída, mas a comparação das três partes no Cloud, somente leitura, é obrigatória antes do lote D.

## 5. Próximos passos (dependem do proprietário)

1. Autorizar a comparação somente leitura das três impressões digitais no Cloud.
2. Autorizar especificamente a aplicação de D–H, um lote por vez, interrompendo ao primeiro desvio.
3. Lote I: somente junto com a publicação da develop (decisão de publicação e créditos Lovable).
4. Decisões da seção 9 do plano de homologação (ambiente, domínio/DNS, publicação, caixas de e-mail de teste, ativação da jornada v1.0, provisionamento das chaves de roteamento).
