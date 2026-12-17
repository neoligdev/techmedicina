# Plano de publicação coordenada — lote I (053) + código da develop

Data: 17/12/2026. Situação: **plano. Lote I bloqueado; nada foi publicado nem aplicado.**

## 1. Problema

A 053 acrescenta "Realizei / Não realizei" ao autorrelato da JORNADA (coluna `outcome` e a função `tm_submit_journey_self_report_outcome_for_clinic`). O código publicado na `main` valida as respostas de forma estrita (`persisted-event.ts`, `self-report-history.ts`) e recusaria o campo novo. A ordem errada deixa o paciente sem histórico ou sem confirmação do registro.

## 2. Compatibilidade verificada

| Combinação                          | Resultado                                                                                                                                                                                                             |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main` atual + Cloud sem 053 (hoje) | Funciona.                                                                                                                                                                                                             |
| `main` atual + Cloud com 053        | **Quebra**: o validador estrito recusa `outcome`. Proibido.                                                                                                                                                           |
| develop + Cloud sem 053             | Funciona. `outcome` é opcional e vale "done" quando ausente. Nenhuma tela habilita "Não realizei" (`allowNotDone` é falso por padrão). Uma chamada direta à API com `not_done` recebe erro genérico, sem gravar nada. |
| develop + Cloud com 053             | Funciona (testes `journey-declared-outcome-db`, `cloud-batches-dh-simulation`).                                                                                                                                       |

Conclusão: **o código vai antes do banco**. A develop é compatível com os dois estados do banco; a `main` atual só com o banco sem 053.

## 3. Sequência proposta

Cada etapa só começa se a anterior passou. Cada uma exige autorização específica do proprietário.

1. **Congelar a develop** no commit a publicar; rodar suíte completa, `tsc`, `eslint` e build.
2. **Promover develop → main** (autorização própria). A `main` hoje está atrás da develop; o merge leva também o painel de pesos, o processamento da JORNADA e as correções de 050–052, todos já compatíveis com o Cloud atual.
3. **Publicar pela Lovable** (autorização própria; pode consumir créditos). Verificar a versão publicada: páginas do paciente e do Super ADM abrem; o painel de pesos lê a auditoria (054 já está no Cloud).
4. **Janela de observação** (sugestão: 24 h, ou menor em homologação sem pacientes reais). Conferir os registros de erro da publicação.
5. **Aplicar o lote I** com o mesmo método de D–H: auditoria somente leitura, comparação das impressões digitais com `manifest-dh.json` (`i.expectedBefore`), pacote `lote-i.sql` (`bf5c7f86…`), sonda `sonda-lote-i.sql` (44 verificações) e consulta independente.
6. **Habilitar "Não realizei" na tela**: mudança de código separada (passar `allowNotDone` no ponto de uso). Vai para a develop, é testada e só depois é publicada.

## 4. Reversão

| Etapa | Como desfazer                                                                                                                                                                                                                                                                                  |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2–3   | Republicar a versão anterior pela Lovable (histórico de versões). O banco não muda nessas etapas.                                                                                                                                                                                              |
| 5     | `lote-i-reversao.sql` (`d9697ff9…`). Restaura as funções anteriores e remove `outcome`. **Só roda enquanto não houver nenhum registro `not_done`**; depois disso, reverter apagaria uma informação declarada pelo paciente, e a guarda recusa. Antes da etapa 6, a reversão é sempre possível. |
| 6     | Desligar `allowNotDone` e republicar. Os registros já gravados ficam.                                                                                                                                                                                                                          |

## 5. Riscos e controles

- **Publicar a `main` sem a develop e aplicar a 053**: impedido pela ordem acima. A guarda do lote I não detecta qual código está publicado; o controle é a sequência e a autorização por etapa.
- **Créditos Lovable**: a publicação é uma decisão do proprietário.
- **Cache do PWA no aparelho do paciente**: um aparelho com a versão antiga em cache poderia ler o histórico com o validador estrito. A janela da etapa 4 reduz esse risco; em homologação sem pacientes reais o risco é nulo.

## 6. O que fica pendente de decisão

1. Autorização para promover develop → main.
2. Autorização para publicar pela Lovable.
3. Duração da janela de observação.
4. Autorização para aplicar o lote I.
5. Quando habilitar "Não realizei" para os pacientes.
