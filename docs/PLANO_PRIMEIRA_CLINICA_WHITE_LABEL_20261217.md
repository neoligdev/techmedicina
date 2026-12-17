# Plano definitivo — primeira clínica White Label de homologação

Data: 17/12/2026. Situação: **plano. Nada desta lista foi executado.** Substitui as seções 4–8 de `PLANO_HOMOLOGACAO_WHITE_LABEL_20261217.md` no que diverge.

Dados **exclusivamente sintéticos** durante toda a homologação.

## 1. Onde estamos

| Camada           | Estado                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Banco (Cloud)    | Cadeia de domínio completa (017–026, 043), funções do paciente (027–029), auditoria de políticas (054). 053 pendente (lote I). |
| Dados            | 1 clínica inativa, 1 domínio reservado (`pending_verification`), 1 Super ADM. 0 pacientes, 0 chaves, 0 domínios ativos.        |
| Código publicado | `main` antiga. A develop tem processamento JORNADA, painel de pesos e "Realizei / Não realizei" (desligado).                   |
| Servidor         | Só a reserva de domínio tem endpoint (`/api/platform/domains`).                                                                |

## 2. O que ainda falta, exatamente

> Atualização de 17/12/2026 (tarde): C1–C6 implementados e testados localmente (commits `9370b02`, `e3f0025`, `52b3a31`). Ver [pacote de publicação](PACOTE_PUBLICACAO_COORDENADA_20261217.md). Achados que mudam o plano:
>
> 1. **Concessão sem renovação.** O domínio ativo só resolve enquanto a prova DNS e o desafio de roteamento não expiram (prazo do desafio DNS: 7 dias). A 025 grava `valid_until` = validade do recibo, e não existe caminho para renovar um domínio já ativo (`tm_lock_routing_scope` exige `pending_verification`). **Antes de qualquer ativação real é preciso uma nova migração de renovação.** O estado aparece como `lease_expired` no painel.
> 2. **A clínica precisa estar ativa** (`is_active`) para a ativação do domínio; clínicas novas começam inativas.
> 3. **Cloudflare Workers** não faz a conexão HTTPS fixada no IP com leitura do certificado. A verificação de roteamento roda pelo verificador Node (`npx tsx scripts/white-label-verifier.ts verify-routing <domainId>`), em máquina do proprietário ou de CI, com os mesmos segredos.

### 2.1 Código (develop, sem custo)

| #   | Item                                                                                                        | Situação                                                                                                                   |
| --- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| C1  | Endpoint do Super ADM para emitir o desafio DNS (017) e mostrar o registro TXT a criar                      | ✅ Feito (`issue_dns_challenge` em `/api/platform/domain-lifecycle` e painel "Verificação")                                |
| C2  | Trabalhador de observação DNS (018) com identidade de servidor                                              | ✅ Feito sob demanda (`verify_dns`, DoH em dois resolvedores). Agendamento automático ainda não existe                     |
| C3  | Assinador em `/.well-known/plugpix-routing`                                                                 | ✅ Feito (rota pública; 404 sem configuração)                                                                              |
| C4  | Emissão do desafio de roteamento, verificação HTTPS e gravação do recibo (020/021)                          | ✅ Feito (`issue_routing_challenge`/`verify_routing`). A verificação HTTPS fixada roda no verificador Node, não no Workers |
| C5  | Ativação do domínio (025) pelo Super ADM                                                                    | ✅ Feito, **bloqueado por padrão** (`TM_DOMAIN_ACTIVATION_ENABLED`)                                                        |
| C6  | Leitura da chave de roteamento do cofre (`readKey`) e cadastro auditado (055)                               | ✅ Feito localmente (055, lote J, chaveiro no ambiente do servidor)                                                        |
| C7  | Cadastro de clínica, médico, paciente, vínculo e permissões pela interface (ou script de servidor auditado) | Parcial; avaliar com o proprietário                                                                                        |
| C8  | Habilitar "Não realizei" na tela (após o lote I)                                                            | Pendente do plano da 053                                                                                                   |

### 2.2 Banco (cada item com autorização própria)

| #   | Item                                                                 |
| --- | -------------------------------------------------------------------- |
| B1  | Migração 055 (cadastro auditado de chaves), se aprovada              |
| B2  | Lote I (053), conforme `PLANO_PUBLICACAO_COORDENADA_053_20261217.md` |

### 2.3 Configurações e segredos

| #   | Item                                                                                                    | Quem                                                         |
| --- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| S1  | Chave de roteamento Ed25519 de homologação: privada no cofre do servidor, pública cadastrada            | Proprietário gera; Claude cadastra a pública com autorização |
| S2  | `project_id` de homologação e política de validade dos desafios (configuração de servidor, não segredo) | Claude propõe; proprietário aprova                           |
| S3  | Já existentes: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (só servidor)    | —                                                            |

### 2.4 Domínio, DNS e certificado

| #   | Item                                                                                                                  | Quem                                  |
| --- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| D1  | Escolher o hostname de homologação (subdomínio de um domínio do proprietário; prefixos reservados proibidos pela 006) | Proprietário                          |
| D2  | Decidir se o domínio já reservado no Cloud será usado ou substituído                                                  | Proprietário                          |
| D3  | Criar o TXT `_plugpix-verification.<hostname>` com o token do desafio                                                 | Proprietário, no provedor de DNS      |
| D4  | Criar o CNAME/A apontando para a hospedagem Lovable e ligar o domínio personalizado no Lovable                        | Proprietário (pode exigir plano pago) |
| D5  | Certificado TLS emitido pela hospedagem depois do D4                                                                  | Automático; conferir                  |

### 2.5 Permissões

- Super ADM: o atual.
- Médico da clínica A: vínculo `medico` com permissões de leitura de JORNADA dos próprios pacientes.
- Pacientes: vínculo `paciente` com permissões `journey_events` (create/read), `journey_goals` (read), `journey_shields` (read) e `hydration_records` (read/create/write).
- Clínica B: mesmas permissões, sem domínio ativo; existe só para os testes de isolamento.

### 2.6 Contas de teste (Supabase Auth)

| Conta         | Clínica | Observação                                                  |
| ------------- | ------- | ----------------------------------------------------------- |
| `medico.a`    | A       | Identidade médica marcada como verificada só em homologação |
| `paciente.a1` | A       | Com protocolo                                               |
| `paciente.a2` | A       | Sem protocolo (testa a exclusão do protocolo na JORNADA)    |
| `medico.b`    | B       | —                                                           |
| `paciente.b1` | B       | —                                                           |
| `paciente.ab` | A e B   | Mesma conta nas duas clínicas (teste 012)                   |

São 6 caixas de e-mail controladas pelo proprietário (podem ser aliases `+` de uma mesma caixa, se o provedor permitir). Nomes, datas e medidas são fictícios e marcados como homologação.

## 3. Sequência

1. Proprietário: D1, D2 e decisões da seção 4.
2. Claude, na develop: C1–C7 com testes; proposta da 055.
3. Autorização: promover develop → main e publicar (plano da 053, etapas 1–4).
4. Autorização: 055 (se aprovada) e lote I.
5. Proprietário: gerar a chave (S1). Claude cadastra a pública.
6. Super ADM: emitir o desafio. Proprietário: TXT (D3). Trabalhador: prova DNS.
7. Proprietário: CNAME/A e domínio personalizado (D4/D5).
8. Servidor: desafio de roteamento, verificação HTTPS, recibo e ativação (025).
9. Criar as contas e o cadastro sintético.
10. Bateria de isolamento (seção 7 do plano anterior) com evidências.
11. Super ADM: ativar a `jornada-v1.0` só para homologação e processar a primeira janela.

## 4. Decisões do proprietário

1. Ambiente: Cloud atual (sem pacientes reais) ou projeto separado.
2. Hostname e reaproveitamento do domínio já reservado.
3. Domínio personalizado no Lovable (pode exigir plano pago) e publicação (créditos).
4. Caixas de e-mail de teste.
5. Cofre e política da chave de roteamento; migração 055.
6. Ativação da `jornada-v1.0` (provisória) para homologação.
