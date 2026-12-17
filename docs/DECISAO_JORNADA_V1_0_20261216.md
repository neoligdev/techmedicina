# JORNADA v1.0, ausência de dados e hidratação — decisão do proprietário e implementação local

Data: 16/12/2026. Executor: Claude Code. Fonte: diretrizes do proprietário de 16/12/2026.
Situação: implementação **local** (develop). Nada foi aplicado ao Cloud.

## 1. O que o proprietário decidiu

- Matriz JORNADA v1.0, **provisória e sem validação clínica formal**: Sono 20, Atividade física 20,
  Alimentação 20, Adesão medicamentosa 15, Hidratação 10, Bem-estar emocional 10,
  Outros compromissos de saúde 5 (total 100).
- Pesos versionados e configuráveis pelo Super ADM, com autorização e auditoria.
- Normalização proporcional pelos critérios aplicáveis (100 sempre alcançável); não penalizar ausência
  de dispositivo, prescrição, meta não aplicável, doença ou limitação.
- Dias sem registro não são zero; ausência seletiva não pode inflar a pontuação.
- Cinco escudos e faixas mantidos (Origem 0–29, Ritmo 30–54, Avanço 55–74, Equilíbrio 75–89,
  Plenitude 90–100); Origem não é atribuída sem avaliação válida.
- Teto técnico provisório de 5.000 mL para a meta diária de hidratação.
- JORNADA mede participação; não é diagnóstico e continua separada de VITALIDADE.

## 2. Confronto com PRD, contratos e motores

| Ponto | Situação anterior | Incompatibilidade | Tratamento |
| --- | --- | --- | --- |
| Pesos | PRD §11.4 dá pesos de exemplo **não vinculantes**; motor tem `DEFAULT_JOURNEY_WEIGHTS` (v0.11.3) | Valores diferentes da matriz v1.0 | v1.0 criada como política **separada e opcional** (`jornada-v1.0`); v0.11.3 preservada, nada substituído em silêncio |
| Categorias | Motor tem 8 missões; matriz tem 7 categorias | "Outros compromissos de saúde" não existe no motor | 5 pontos repartidos em check-in 2,5 e protocolo 2,5. **Aprovado pelo proprietário em 17/12/2026**. Sem protocolo vinculado, o peso sai do denominador e o paciente ainda alcança 100 (teste) |
| Várias metas da mesma categoria | Motor somava o peso da categoria por meta | Duas metas de alimentação valiam 40 | Opção `splitKindWeight`: peso da categoria dividido entre as metas aplicáveis do dia |
| Dia sem registros | Meta aplicável sem registro contava 0 | Dia sem dados virava zero e podia regredir escudo | Opção `absenceAsNoData`: dia com metas aplicáveis e nenhum registro = não avaliável (`no_records`) |
| Ausência seletiva | — | Registrar só o que foi cumprido elevaria a nota | Em dia **com** algum registro, meta aplicável sem registro conta como não cumprida |
| Falha de sincronização | Não representada | Seria lida como zero | `syncFailureDates` → não avaliável (`sync_failure`), fora da média |
| Escudo inicial | Motor atribuía Origem provisória com 0 dias avaliáveis | Contraria "não atribuir Origem sem avaliação válida" | Processador não grava nada (`insufficient_data`); 050 também recusa no banco |
| Versão gravada | Motor e estado do escudo gravam literal `v0.11.3` (versão do algoritmo) | Não identifica a política de pesos | Processador devolve `rulesVersion` da política; a 050 grava a versão recebida. Unificar o contrato do estado é próximo passo |

## 3. Estados do dia e o que está representado

| Estado pedido | Representação atual |
| --- | --- |
| Meta cumprida | `completionRatio` 1 |
| Parcialmente cumprida | `completionRatio` entre 0 e 1 (metas com alvo numérico) |
| Não adesão declarada | "Não realizei" (`outcome: not_done`, migração local 053): dia avaliado, meta com 0, `adherence: declared_not_done`. Não é descumprimento comprovado |
| Adesão confirmada | "Realizei" (`outcome: done`, padrão): `adherence: confirmed` |
| Adesão desconhecida | "Não informado" = ausência de evento; nunca gravado. `adherence: unknown`, com o texto "não equivale a descumprimento". Em dia com outros registros, pesa no denominador para não inflar a nota |
| Não aplicável | meta `not_applicable`/pausada, fora do denominador |
| Ausência de dados | dia `not_evaluable` com `unavailableReason: "no_records"` |
| Dados insuficientes | janela com 1–6 dias avaliáveis = provisório; 0 dias = `insufficient_data` (contrato D124) |
| Falha técnica de sincronização | `unavailableReason: "sync_failure"` |

A janela de 7 dias e a regra de regressão (3 avaliações baixas consecutivas, maior escudo preservado)
não mudaram; dias não avaliáveis não contam como baixos.

## 4. Hidratação (045 → 051)

- A 045 (não aplicada no Cloud) aceitava meta até `9007199254740991` mL. Não foi editada.
- Nova migração **051**: gatilho recusa meta acima de 5.000 mL (22023) em novas gravações; linhas e
  recibos existentes não são alterados.
- Contrato e tela limitados a 5.000 mL, com aviso de que não é recomendação médica e de seguir a
  equipe em caso de restrição de líquidos.
- Consumo registrado **não** é limitado nem truncado (teste com 6.000 mL).
- Sem bônus acima da meta: o motor limita a razão de cumprimento a 1.
- Exceções autorizadas por profissional e restrições clínicas: **pendentes** de regra clínica aprovada.

## 5. Política gerida pelo Super ADM (052)

- `tm_journey_scoring_policies`: versão imutável (pesos das 8 missões, opções, justificativa,
  situação clínica `provisional`/`clinically_reviewed`); só o ciclo de vida muda.
- Criar, ativar (aposentando a vigente de forma atômica) e listar: somente Super ADM ativo, com motivo.
- Auditoria append-only (`tm_journey_policy_audit`), sem UPDATE/DELETE/TRUNCATE.
- Leitura da versão vigente só pelo servidor (`service_role`), validada por `journeyPolicyFromRecord`.
- Nenhuma versão é criada ou ativada pela migração: ativar a `jornada-v1.0` é ato do Super ADM.
- Depende da 050 (`tm_request_role`).

## 6. Pendências que exigem decisão ou autorização

1. Confirmar a repartição de "Outros compromissos de saúde" (check-in 2,5 / protocolo 2,5).
2. Registro de "não cumprido comprovado" no autorrelato.
3. Exceções profissionais ao teto de hidratação e restrição de líquidos.
4. Validação clínica da matriz v1.0.
5. Aplicação remota, em ordem: 014 + 050 juntas (a 014 sozinha remove `hydration_records` da restrição
   e quebra a 041 já aplicada), 045 + 051, 052 — cada uma com autorização específica.
6. Tela do Super ADM para criar/ativar versões (contrato de banco pronto).

## 7. Atualização de 17/12/2026 (autorização de continuidade)

- Repartição check-in 2,5 / protocolo 2,5 aprovada; a matriz v1.0 segue **provisória**, versionada e
  pendente de homologação clínica.
- "Realizei / Não realizei / Não informado": motor, contrato, RPC local 053, servidor, card do paciente
  (opção só com `allowNotDone`, desligada até a 053 estar no ambiente) e histórico. Estados de adesão
  em `src/lib/journey/adherence.ts`: confirmada, parcial, não adesão declarada, desconhecida, não
  aplicável e falha técnica de sincronização.
- Hidratação: teto provisório de 5.000 mL mantido; registros acima continuam gravados sem pontuação
  extra; exceções clínicas **não ativadas** (dependem de definição e validação clínica, profissional
  autorizado, justificativa e auditoria).
- Processamento real no servidor (`journey-processing.server.ts`): só com política ativa; a versão da
  política fica no motivo do estado e do histórico.
- Painel do Super ADM "Pesos da JORNADA": versões, total, simulação, justificativa, ativação explícita e
  auditoria (RPC local 054). A `jornada-v1.0` **não** foi ativada.
