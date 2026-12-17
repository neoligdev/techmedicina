# Auditoria do Cloud em modo leitura — 16/12/2026

Executor: Claude Code. Autorização: diretriz do proprietário de 16/12/2026, item 4 (somente leitura).

Método: consultas `SELECT` sobre `pg_catalog`, `information_schema` e contagens agregadas, pela ferramenta de consulta SQL do projeto Lovable (sem uso do agente do Lovable). Nenhuma escrita, DDL, migração ou chamada de RPC do projeto. Nenhum conteúdo clínico, identificador pessoal, credencial ou chave foi lido ou registrado; apenas metadados e contagens.

## Objetos existentes no Cloud

**Tabelas (19, todas com RLS ativa):** `tm_admin_audit`, `tm_clinic_branding`, `tm_clinic_contract_draft_versions`, `tm_clinic_contract_drafts`, `tm_clinic_domains`, `tm_clinics`, `tm_domain_audit`, `tm_hydration_receipts`, `tm_hydration_records`, `tm_journey_events`, `tm_journey_goal_audit`, `tm_journey_goal_drafts`, `tm_journey_goals`, `tm_journey_preference_audit`, `tm_journey_preferences`, `tm_membership_grants`, `tm_memberships`, `tm_patients`, `tm_platform_operators`.

- `anon` não lê nenhuma tabela. `authenticated` não escreve diretamente em nenhuma; lê 15 tabelas sob uma política `SELECT` cada. As tabelas de contratos e hidratação não têm política e só são acessíveis por RPC.
- Um único trigger: `tm_clinic_audit` em `tm_clinics`.

**Funções (26 no schema `public`):** todas com `search_path` vazio; as que escrevem são `SECURITY DEFINER` e negadas a `anon`. Exceções de baixo risco: `tm_valid_branding_texture` e `tm_valid_custom_texture_item` (validadores puros, sem acesso a tabelas) são executáveis por `anon`.

**Extensões:** pgcrypto, uuid-ossp, supabase_vault, pg_stat_statements, plpgsql.

**Registro de migrações gerenciadas:** `drizzle.__drizzle_migrations` com 2 entradas. As demais migrações foram aplicadas pelo SQL Editor e não aparecem nesse registro: o estado real precisa ser inferido pelos objetos.

## Migrações: repositório × Cloud (pelos objetos presentes)

| Migração | Cloud | Evidência |
| --- | --- | --- |
| 001–005 | Aplicadas | Tabelas de tenant, marca, auditoria; `tm_save_branding`, `tm_valid_*` |
| 006–007 | Aplicadas | `tm_clinic_domains`, `tm_domain_audit`, `tm_reserve_domain` |
| 008–013 | Aplicadas | Metas, eventos, preferências, auditoria, rascunhos; `tm_submit_journey_self_report_for_clinic` |
| 014 | Ausente | Sem `tm_patient_shield_states`, `tm_save_patient_shield_transition` |
| 015 | Ausente | Sem tabela de disponibilidade médica |
| 016 | Ausente | `tm_clinics` sem `time_zone`; `tm_save_clinic` com 4 argumentos |
| 017–029 | Ausentes | Sem tabelas de desafio/DNS/roteamento/ativação; sem `tm_resolve_patient_journey_host` e leituras próprias |
| 030–033 | Ausentes | Sem tabelas do blog |
| 034–035 | Aplicadas | `tm_clinic_contract_drafts`, versões, `tm_list_clinic_contract_drafts` |
| 036 | Ausente | Sem função de histórico de contrato |
| 037–040 | Ausentes | Sem tabelas de dispositivos |
| 041, 042, 044 | Aplicadas | Tabelas e RPCs de hidratação; constraint de recursos inclui `hydration_records` e `journey_shields` |
| 043 | Ausente | Sem `tm_resolve_patient_hydration_host` |
| 045–049 | Ausentes | Sem preferências/lembretes de hidratação nem prontuário |

Resultado: confere com os registros do projeto usados na auditoria de retomada.

## Dados operacionais (somente contagens)

| Item | Quantidade |
| --- | --- |
| Clínicas | 1 (0 ativas) |
| Operadores da plataforma | 1 |
| Contas no Auth | 4 |
| Pacientes, vínculos, permissões | 0, 0, 0 |
| Metas, eventos da JORNADA, registros de hidratação | 0, 0, 0 |
| Rascunhos de contrato | 0 |
| Domínios | 1 (`clinic_portal`, `pending_verification`) |

Não há nenhum vínculo clínico; nenhum fluxo de paciente ou médico pode operar hoje. Nenhum domínio verificado ou ativo.

## Divergências e riscos encontrados

1. **014 redefine a lista de recursos sem `hydration_records`.** A 014 foi escrita antes da 041 e faz `DROP/ADD` da constraint `tm_membership_grants_resource_check` com uma lista que não inclui `hydration_records`. Aplicada hoje, removeria do banco o recurso usado pela hidratação já em produção. A 050 restaura a lista completa; **014 e 050 devem ser aplicadas juntas, na mesma transação**.
2. **014: autorização da conta de serviço** baseada em `request.jwt.claim.role` (configuração antiga). Corrigida na 050.
3. **016 ausente:** o código atual da administração já trata a falta de `time_zone` (D115); confirmar antes de aplicar 015/016.
4. **Registro de migrações incompleto:** só 2 entradas gerenciadas. Recomenda-se, quando houver autorização de escrita, registrar as migrações aplicadas para rastreabilidade.
5. **Constraint de papéis** aceita apenas `admin`, `medico`, `paciente`: não há papel para outros profissionais de saúde nem equipe administrativa; mudanças futuras exigem nova migração.

## Limites

Metadados não comprovam comportamento: não houve teste de sessão real, JWT, gateway ou isolamento entre clínicas. A presença de um objeto não garante que seu corpo seja idêntico ao arquivo do repositório; comparar `pg_get_functiondef` com os arquivos exigiria uma rodada adicional de leitura.

## Atualização 17/12/2026

Aplicadas com autorização específica: 014 + 050 (lote A), 045 + 051 (lote B) e 052 (lote C). Detalhes,
verificações e impressões digitais em `docs/CLOUD_LOTES_A_B_C_APLICACAO_20261217.md`. Continuam ausentes:
015–033, 036–040, 043 e 046–049.
