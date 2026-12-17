# Aplicação Cloud — lotes D, E, F, G e H (17/12/2026)

Executor: Claude Code. Autorização: "TECHMEDICINA — AUTORIZAÇÃO CONTROLADA DOS LOTES D–H", itens 1 e 2.
Projeto Lovable Cloud `75200069-2ce5-40c9-a874-f12db50531be`. **Lote I (053) não aplicado** (item 3).
Nenhuma chave de roteamento criada (item 4), nenhum domínio ativado, sem DNS, sem publicação da `main`.

## 1. Auditoria antes da aplicação (somente leitura)

| Verificação                           | Resultado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versão do Cloud                       | PostgreSQL 17.11                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Estado real e integridade de A–C      | As três impressões digitais do Cloud (funções `bfbbda4a…`, relações `ea1ddeb8…`, estrutura `e93cbf65…`, 43 funções) são **idênticas** ao estado pós-C da simulação. A estrutura (colunas, restrições, índices, gatilhos e políticas) nunca tinha sido comparada; coincidiu sem ajuste.                                                                                                                                                                                                                              |
| Dados existentes                      | Somente contagens: 1 clínica (inativa), 1 operador, 1 domínio reservado (`pending_verification`), 1 auditoria de domínio (`domain_reserved`), 1 identidade visual, 3 auditorias administrativas. Todas as demais tabelas vazias.                                                                                                                                                                                                                                                                                    |
| Dependências                          | 017–019 dependem de 006/007 (no Cloud); 020 de 018; 022–024 de 020; 025 de 020–021 e 006; 026/043 de 025, 008 e 041; 027–029 de 008–012; 054 de 052. Cada lote verifica o estado exato anterior antes de executar.                                                                                                                                                                                                                                                                                                  |
| Compatibilidade das linhas existentes | A 025 troca duas restrições: `status` passa a aceitar `pending_verification` e `active`; `action` passa a aceitar `domain_reserved` e `domain_activated`. As linhas existentes (`pending_verification`, `domain_reserved`) continuam válidas.                                                                                                                                                                                                                                                                       |
| PostgreSQL 17 × 18                    | A simulação passou a rodar também em **PostgreSQL 17.5** (PGlite 0.3.16), além do 18.3, com linhas que espelham os dados reais (`scripts/verify-cloud-batches-dh.mjs`). Os mesmos pacotes, sem regenerar, passaram nas duas versões: impressões digitais, sondas, reversão e reaplicação. Única diferença conhecida: o 18 registra NOT NULL como restrição `n`, que fica fora da impressão digital (a obrigatoriedade da coluna continua coberta por `attnotnull`). Nenhuma verificação de segurança foi afrouxada. |
| Código publicado na `main`            | 017–043 são idênticas na `main` e na develop. O código da `main` que usa essas funções é o mesmo da develop, exceto 1 linha (nome da função da 053) e o campo opcional `outcome` (só existe com a 053). A `main` não chama a 054.                                                                                                                                                                                                                                                                                   |
| Backup e recuperação                  | O backup da plataforma Lovable/Supabase **não é verificável** pelas ferramentas disponíveis (igual a A–C). Registro lógico do que os lotes tocam: `database/cloud-batches/estado-pre-dh-20261217.json`. Os lotes não alteram nenhuma linha existente. Recuperação: `lote-{h,g,f,e,d}-reversao.sql`, testados em PG 17 e 18; só funcionam com as tabelas novas vazias, para nunca apagar dados.                                                                                                                      |

## 2. Aplicação e verificação

Cada lote foi enviado como **uma única requisição** (uma transação). A guarda de pré-condição confirma o estado exato anterior. A guarda de pós-condição confirma o estado exato posterior, além de RLS, ausência de privilégios de `anon`, ausência de escrita direta de `authenticated` e tabelas novas vazias. Qualquer divergência desfaria o lote inteiro.

| Lote | Migrações     | Pacote (sha256) | Impressão digital pós (funções / relações / estrutura) | Funções | Sonda                     |
| ---- | ------------- | --------------- | ------------------------------------------------------ | ------- | ------------------------- |
| D    | 017–019       | `c3893df2…`     | `9e61df38` / `9c515514` / `8b041d20`                   | 47      | 10 verificações, 0 falhas |
| E    | 020–024       | `0c8ed6f0…`     | `f6c77ca8` / `7405bbcc` / `eb2c57d4`                   | 55      | 17 verificações, 0 falhas |
| F    | 025, 026, 043 | `93cd39cc…`     | `33e0060a` / `55696c45` / `d9356604`                   | 58      | 24 verificações, 0 falhas |
| G    | 027–029       | `519895f0…`     | `867fb3a4` / `55696c45` / `a137bf47`                   | 61      | 30 verificações, 0 falhas |
| H    | 054           | `cfb628ed…`     | `b0b3daa0` / `55696c45` / `a137bf47`                   | 62      | 35 verificações, 0 falhas |

Depois de cada lote, uma consulta independente conferiu: impressões digitais iguais às esperadas; linhas existentes inalteradas; todas as tabelas com RLS; `anon` sem acesso a nenhuma tabela e só aos dois validadores puros que já existiam (`tm_valid_branding_texture`, `tm_valid_custom_texture_item`).

**Regressão de A–C** depois do H (`sonda-lote-c.sql`): 19 verificações, 0 falhas (hidratação, escudos, preferências e políticas).

As sondas criam duas clínicas sintéticas dentro da transação, exercitam as funções com os papéis reais (Super ADM, paciente de cada clínica, servidor, anônimo) e terminam sempre com erro proposital; nada permanece. O que confirmaram:

- **Isolamento entre clínicas:** paciente da clínica B não lê histórico nem metas da clínica A; desafio DNS negado a paciente e anônimo.
- **Funções privadas:** as 8 funções de roteamento só são executáveis pelo servidor (`service_role`); navegador e anônimo negados; tabelas de chaves e recibos sem leitura direta.
- **Ativação:** negada pelo navegador e negada sem prova; um domínio não ativo não resolve para JORNADA nem para hidratação; o domínio continua `pending_verification`.
- **Paciente (G):** status exato do registro, histórico e metas próprios.
- **Auditoria de políticas (H):** lida pelo Super ADM; negada a paciente, servidor sem usuário e anônimo; limite inválido recusado.

## 3. Estado final do Cloud

- Aplicadas: 001–014, 017–029, 034, 035, 041–045, 050–052, 054.
- 62 funções públicas, 35 tabelas, todas com RLS.
- 053 ausente (`tm_submit_journey_self_report_outcome_for_clinic` não existe).
- 0 chaves de roteamento, 0 domínios ativos, 0 políticas JORNADA ativas.
- Dados existentes intactos.

Evidências linha a linha: `database/cloud-batches/evidencias-dh-20261217.md`.

## 4. Observações

- **Migrações Drizzle do Lovable:** a cada lote a ferramenta repetiu o aviso de que mudanças feitas por SQL direto não ficam em `drizzle/migrations`. É o mesmo caminho de 003–052. **Não** adicionar estes lotes em `drizzle/migrations`, porque o Lovable os reexecutaria. Se uma migração futura do Lovable falhar por objeto já existente, é preciso acionar o suporte do Lovable.
- **`sandbox_exec`** (papel interno da plataforma, ignora RLS) recebe SELECT/INSERT nas tabelas novas, como em todas as existentes. Não foi alterado; recomenda-se revisão com o suporte.
- Nenhum dado clínico foi consultado; as consultas de dados existentes leram só contagens e estados técnicos.
