# Pacote de publicação coordenada — develop → main

Data: 17/12/2026 (atualizado com a 056: vinculação permanente do domínio ativo). Situação: **preparado. Nada foi publicado. A `main` segue intocada.** Aguarda autorização específica do proprietário para cada etapa.

Este pacote substitui a etapa 2 do [plano coordenado da 053](PLANO_PUBLICACAO_COORDENADA_053_20261217.md) e acrescenta o que entrou na develop depois dele.

## 1. Conteúdo do pacote

Na data, a develop está 22 commits à frente da `origin/main` (136 arquivos alterados).

| Bloco                        | Commits principais                                    | Efeito no app publicado                                                                                                            | Depende do banco                                                          |
| ---------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| JORNADA v1.0                 | `1355708`, `e78c2cf`, `151858d`, `f1fda9a`, `97caf1c` | Motor JORNADA → ESCUDOS e processamento no servidor. Autorrelato Realizei / Não informado; "Não realizei" segue desligado na tela. | Funciona com e sem 053 (ver plano da 053, §2).                            |
| Painel de pesos JORNADA      | `98f325b`, `7517ce1`                                  | Super ADM: versões, simulação, ativação explícita e auditoria. Nenhuma política foi ativada.                                       | 052 e 054 já estão no Cloud.                                              |
| Hidratação                   | `e015af7`                                             | Teto de 5.000 mL na meta diária.                                                                                                   | 051 já está no Cloud.                                                     |
| Endpoints White Label        | `e3f0025`                                             | `POST/GET /api/platform/domain-lifecycle` (somente Super ADM) e `GET /.well-known/plugpix-routing`.                                | Ver §3. Sem 055 e sem configuração, respondem 404/503 e não alteram nada. |
| Painel do ciclo de domínio   | `52b3a31`, `873ea36`                                  | Botão "Verificação" na página de domínios do Super ADM.                                                                            | Mesmo caso dos endpoints.                                                 |
| Migrações 055 e 056 e lote J | `9370b02` e vinculação permanente                     | Nenhum efeito no app; são só arquivos SQL locais.                                                                                  | Não aplicados.                                                            |
| Pulseira H59                 | `f90677d`, `03c0843`                                  | Nenhum efeito no app; ferramenta separada em `tools/h59-diagnostico`.                                                              | Nenhuma.                                                                  |
| Documentos e lotes A–I       | demais                                                | Nenhum efeito no app.                                                                                                              | —                                                                         |

## 2. Compatibilidade verificada localmente (develop `873ea36`)

| Verificação                                                | Resultado                                                                                                                                                        |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Suíte completa, `tsc --noEmit`, `eslint`                   | Aprovados (§7).                                                                                                                                                  |
| `vite build` (Nitro → Cloudflare Workers)                  | Aprovado.                                                                                                                                                        |
| Carga do worker em `workerd` (`wrangler dev`, banco falso) | Carrega. `/.well-known/plugpix-routing` → 503 (banco inalcançável); `/api/platform/domain-lifecycle` e `/api/platform/domains` → 401 sem sessão.                 |
| develop + Cloud atual (A–H, sem 053, sem 055)              | JORNADA compatível (plano da 053). Endpoints White Label: rotas de chave e ciclo respondem erro controlado; o ingresso responde 404 sem `TM_ROUTING_PROJECT_ID`. |
| develop + Cloud com 053 (lote I)                           | Simulado em PG 17 e 18.                                                                                                                                          |
| develop + Cloud com 055 e 056 (lote J)                     | Simulado em PG 17 e 18; 13 testes ponta a ponta dos endpoints sobre 055 e 056, inclusive a vinculação permanente.                                                |

Conclusão: **o código continua indo antes do banco**. A develop funciona com o banco atual, com I, com J e com os dois.

## 3. O que os endpoints White Label precisam para funcionar de verdade

Nenhum destes itens existe hoje, e criar qualquer um deles exige autorização específica:

1. **Lote J (055 + 056) aplicado no Cloud.**
2. **Segredos do servidor**, cadastrados no ambiente protegido da publicação e nunca no GitHub, no frontend ou nos logs:

   | Variável                       | Natureza     | Observação                                                                                                  |
   | ------------------------------ | ------------ | ----------------------------------------------------------------------------------------------------------- |
   | `SUPABASE_SERVICE_ROLE_KEY`    | **segredo**  | Usada só no transporte privado, limitado a uma lista fixa de 13 funções.                                    |
   | `TM_ROUTING_SIGNING_KEYS`      | **segredo**  | JSON `{ "<keyId>": "<PEM PKCS8 Ed25519>" }`, no máximo 2 chaves.                                            |
   | `TM_ROUTING_PROJECT_ID`        | configuração | UUID do projeto de roteamento.                                                                              |
   | `TM_ROUTING_ACTIVE_KEY_ID`     | configuração | Identificador da chave que assina.                                                                          |
   | `TM_DOMAIN_ACTIVATION_ENABLED` | configuração | **Manter ausente** nesta etapa. Só o valor exato `true` libera a ativação; sem ele a ativação responde 423. |

3. **Chave de roteamento de produção**: gerada no ambiente protegido. Só a parte pública é cadastrada e ativada pelo Super ADM, com auditoria.
4. **Verificação de roteamento pelo verificador Node** (`scripts/white-label-verifier.ts`). O Workers não oferece a conexão HTTPS fixada no IP com leitura do certificado que a verificação exige. No Workers, `verify_routing` deve responder indisponível.

## 4. Sequência revisada (com a 053)

Cada etapa só começa se a anterior passou, e cada uma exige autorização própria.

1. Congelar a develop no commit a publicar e repetir §7.
2. Promover develop → `main` (merge sem squash, preservando a autoria).
3. Publicar pela Lovable (decisão do proprietário; pode consumir créditos). Conferir:
   - as telas do paciente e do Super ADM abrem;
   - o painel de pesos lê a auditoria;
   - `/.well-known/plugpix-routing` responde 404;
   - `/api/platform/domain-lifecycle?view=keys` responde 401 sem sessão.
4. Janela de observação: plano da 053, §3.4.
5. **Lote I (053)**, como no plano da 053.
6. **Lote J (055 + 056)**: a guarda compara a impressão digital do esquema inteiro, então I e J não comutam.
   - Hoje J está gerado sobre "Cloud após H".
   - Se I for aplicado antes, J **precisa ser regenerado** sobre "após I" (`node scripts/build-cloud-batches-dh.mjs`, com `j.after = "i"`) e verificado de novo em PG 17 e 18 antes de ir ao Cloud.
   - A guarda recusaria o J atual nesse cenário, sem alterar nada.
   - Ordem recomendada: I primeiro (já autorizado conceitualmente no plano da 053), depois J regenerado.
7. Segredos do §3, depois chave pública de homologação, depois ciclo com um domínio de homologação sintético, ainda com a ativação desligada.
8. Habilitar "Não realizei" na tela: mudança separada (plano da 053, §3.6).

## 5. Reversão por etapa

| Etapa | Reversão                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2–3   | Republicar a versão anterior pela Lovable (histórico de versões) e reverter o merge na `main` com um commit de reversão, sem reescrever o histórico. O banco não muda.                                                                                                                                                                                                                                                                              |
| 5     | `lote-i-reversao.sql`: só enquanto não houver registro `not_done` (plano da 053, §4).                                                                                                                                                                                                                                                                                                                                                               |
| 6     | `lote-j-reversao.sql`. Remove as 5 funções, os gatilhos e o índice e restaura as restrições de auditoria anteriores. Só funciona enquanto não houver cadastro ou ativação de chave auditados: as restrições originais (`previous_revision NOT NULL` e ação só `routing_key_revoked`) não aceitam essas linhas. Nesse caso a transação inteira falha e nada muda. A partir daí, a saída é seguir em frente com uma migração corretiva, não reverter. |
| 7     | Remover os segredos e revogar a chave pela própria API (revogação auditada). Domínios de homologação ficam em `pending_verification`; nenhum é ativado.                                                                                                                                                                                                                                                                                             |

**Scripts de reversão não são backup.** Eles desfazem estrutura e recusam rodar quando haveria perda de dados. Recuperar dados exige um backup restaurável: ver a [investigação de backup](BACKUP_RECUPERACAO_INVESTIGACAO_20261217.md).

## 6. Verificações de recuperação antes da etapa 5

1. Confirmar com a Lovable (ou no painel do Supabase, se houver acesso) que existe backup restaurável e qual a retenção.
2. Gerar a exportação lógica somente leitura descrita na investigação, antes de cada lote.
3. Registrar as impressões digitais antes e depois (`estado-pre-*.json`).

## 7. Verificação final desta data

Rodada de 17/12/2026 sobre a develop (painel `873ea36` + documentos):

- `npx vitest run`: **202 arquivos, 1.712 testes aprovados**.
- `npx tsc --noEmit -p .`: sem erros.
- `npx eslint .`: 0 erros, 7 avisos anteriores.
- `npx vite build` e carga em `workerd`: aprovados no commit `e3f0025`; o painel posterior só acrescenta interface.

## 8. Pendente de decisão do proprietário

1. Promover develop → `main`.
2. Publicar pela Lovable.
3. Aplicar o lote I.
4. Regenerar e aplicar o lote J.
5. Gerar a chave de produção e cadastrar os segredos.
6. Escolher um domínio de homologação (DNS real).
7. Habilitar a ativação de domínios (`TM_DOMAIN_ACTIVATION_ENABLED`), depois do lote J (a 056 torna a vinculação permanente; ver a [regra de vinculação permanente](REGRA_VINCULACAO_PERMANENTE_DOMINIOS_20261217.md)) e da definição dos critérios de suspensão e do procedimento de desvinculação.
