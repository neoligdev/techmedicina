# Plano de homologação White Label: primeira clínica sintética

Data: 17/12/2026. Situação: **plano para aprovação. Nada aqui foi executado.**

Este plano atende ao item 7 da autorização de 17/12/2026: preparar a primeira clínica operacional de homologação com dados sintéticos e apresentar o plano antes de qualquer outra mudança de infraestrutura. Nenhuma migração, alteração de DNS, ativação de domínio, credencial ou publicação foi feita para este plano.

## 1. Ponto de partida (verificado)

| Item                       | Estado                                                                                             |
| -------------------------- | -------------------------------------------------------------------------------------------------- |
| Cloud: migrações aplicadas | 001–014, 017–029, 034, 035, 041–045, 050–052, 054 (D–H aplicados em 17/12/2026)                    |
| Cloud: dados               | 1 clínica, 1 operador (Super ADM), 0 pacientes, 0 vínculos, 0 domínios ativos, 0 políticas JORNADA |
| Apenas locais (na develop) | 015, 016, 030–033, 036–040, 046–049, 053                                                           |
| `main`                     | Não recebe nada deste plano sem autorização separada                                               |

## 2. Por que a cadeia de domínio é obrigatória

O paciente entra pelo domínio da clínica. As funções que descobrem "qual clínica e qual paciente" a partir do domínio (026 para JORNADA, 043 para hidratação) só aceitam domínios **ativados** pela cadeia 017–025:

```
006 reserva ─► 017 desafio DNS ─► 018 observação DNS ─► 019 leitura da prova
          ─► 020 chaves de roteamento ─► 021 leituras ─► 022 revogação ─► 023/024 auditoria e inventário
          ─► 025 ativação ─► 026 host JORNADA / 043 host hidratação
```

Sem 017–026 e 043, nenhum fluxo de paciente funciona no Cloud. Hoje os fluxos existem só nos testes locais.

## 3. Migrações propostas, em lotes atômicos

Mesmo método dos lotes A/B/C: simulação PGlite com as impressões digitais reais do Cloud, pré e pós-condições, sonda sintética desfeita, reversão testada e uma transação por lote.

| Lote | Migrações                                                                                                   | Para quê                                                         | Depende de            |
| ---- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | --------------------- |
| D    | 017, 018, 019                                                                                               | Desafio e prova DNS                                              | 006/007 (já no Cloud) |
| E    | 020, 021, 022, 023, 024                                                                                     | Chaves de roteamento privadas e auditoria                        | D                     |
| F    | 025, 026, 043                                                                                               | Ativação do domínio e descoberta do paciente pelo domínio        | E                     |
| G    | 027, 028, 029                                                                                               | Histórico, metas e status do paciente                            | F e 008–012           |
| H    | 054                                                                                                         | Leitura da auditoria de políticas JORNADA no painel do Super ADM | 052                   |
| I    | 053                                                                                                         | "Realizei / Não realizei" (só junto com a publicação da develop) | G                     |
| Fora | 015/016 (agenda), 030–033 (blog), 036–040 (contratos e dispositivos), 046–049 (lembretes e evolução médica) | Não são necessárias para a primeira homologação                  | —                     |

Cada lote será proposto com o seu pacote, hash, simulação e reversão antes da aplicação, como foi feito em A/B/C.

> Atualização (17/12/2026): a 053 saiu do lote G para um lote próprio (I). Os validadores estritos da `main` publicada recusariam o novo campo `outcome` nos eventos e no histórico; por isso a 053 só deve ser aplicada junto com a publicação do código da develop. Pacotes, hashes e resultados em `docs/CLOUD_LOTES_D_I_PREPARACAO_20261217.md`.

## 4. Domínio, DNS e TLS

1. Hostname: **um subdomínio de homologação** sob um domínio do proprietário (ex.: `homolog-clinica-a.<dominio>`). Não pode começar por `admin`, `api`, `auth`, `login`, `cloud`, `status` e outros prefixos reservados pela 006.
2. Reserva pelo Super ADM (`tm_reserve_domain`, já no Cloud).
3. Emissão do desafio (017) e criação, pelo proprietário, do registro TXT no provedor de DNS.
4. Observação DNS pelo trabalhador privado (018) e prova consumida (019).
5. Roteamento: chave privada do projeto (020), recibo de roteamento e ativação (025).
6. TLS: certificado emitido pela plataforma de hospedagem para o hostname. A emissão só ocorre depois que o CNAME/A apontar para a hospedagem.

## 5. Chaves, segredos e autenticação

- Nenhum segredo entra no repositório, nos relatórios ou nas mensagens.
- Já necessários e existentes no servidor: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (só no servidor, usado pelo processamento da JORNADA).
- Novo para a cadeia de domínio: par de chaves de roteamento do projeto (020). A chave privada fica só no ambiente do servidor; o banco guarda apenas o resumo da chave pública.
- Autenticação: contas Supabase Auth com e-mail e senha para os usuários sintéticos. Confirmação por e-mail exige caixas de teste controladas pelo proprietário.

## 6. Cadastro sintético

Todos os nomes e dados são fictícios e marcados como homologação.

| Papel                   | Quantidade                                                             | Observação                                                  |
| ----------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------- |
| Clínica A (homologação) | 1                                                                      | Domínio próprio de homologação                              |
| Clínica B (isolamento)  | 1                                                                      | Sem domínio ativo; existe só para os testes de isolamento   |
| Médico                  | 1 por clínica                                                          | Identidade médica marcada como verificada só em homologação |
| Paciente                | 2 na clínica A, 1 na clínica B                                         | Um paciente da A sem protocolo vinculado                    |
| Metas                   | Sono, atividade, hidratação, check-in; protocolo para um dos pacientes | Sem medicação (não há prescrição real)                      |

## 7. Testes de isolamento entre as duas clínicas

1. O paciente da A não lê metas, registros, escudos nem hidratação da B, nem pelo domínio da A nem por identificador direto.
2. O médico da A não lê pacientes da B.
3. A mesma conta vinculada às duas clínicas só vê, em cada domínio, os dados daquela clínica (teste 012 reproduzido no Cloud).
4. O processamento da JORNADA da A recusa linhas da B (já coberto localmente).
5. `anon` não lê nenhuma tabela nova.
6. "Não realizei" aparece para o paciente e no histórico. "Não informado" nunca é gravado.
7. Ativar a `jornada-v1.0` (decisão do Super ADM) e processar: escudos só pela RPC do servidor, com auditoria.

## 8. Ordem de execução proposta

1. Aprovar este plano e responder às decisões da seção 9.
2. Preparar e simular os lotes D–I (local, sem custo e sem efeito remoto). ✅ Concluído em 17/12/2026.
3. Pedir autorização específica para aplicar D–H no Cloud. ✅ Aplicados e verificados em 17/12/2026 ([registro](CLOUD_LOTES_D_H_APLICACAO_20261217.md)).
4. Configurar DNS (proprietário) e ativar o domínio de homologação.
5. Criar as contas e o cadastro sintético.
6. Executar a bateria de isolamento e registrar evidências.
7. Ativar a política JORNADA (Super ADM) e processar a primeira janela.

> Atualização de 17/12/2026: a sequência detalhada a partir daqui está em [PLANO_PRIMEIRA_CLINICA_WHITE_LABEL_20261217.md](PLANO_PRIMEIRA_CLINICA_WHITE_LABEL_20261217.md). Lote I: [PLANO_PUBLICACAO_COORDENADA_053_20261217.md](PLANO_PUBLICACAO_COORDENADA_053_20261217.md). Chaves: [PROPOSTA_CHAVES_ROTEAMENTO_20261217.md](PROPOSTA_CHAVES_ROTEAMENTO_20261217.md). Endpoints do ciclo de domínio, 055/lote J e publicação: [PACOTE_PUBLICACAO_COORDENADA_20261217.md](PACOTE_PUBLICACAO_COORDENADA_20261217.md). Backup: [BACKUP_RECUPERACAO_INVESTIGACAO_20261217.md](BACKUP_RECUPERACAO_INVESTIGACAO_20261217.md).

## 9. Decisões que dependem do proprietário

1. **Ambiente**: homologar no Cloud atual (produção, sem pacientes reais) ou em projeto separado. O projeto Supabase separado está inativo; reativá-lo é mudança de infraestrutura e pode ter custo.
2. **Domínio e DNS**: qual domínio usar e quem cria os registros TXT e CNAME no provedor.
3. **Publicação**: o app precisa ser publicado para responder no domínio. Publicar pela Lovable não foi feito e depende de autorização, porque pode consumir créditos.
4. **Caixas de e-mail de teste** para as contas sintéticas.
5. **Ativação da `jornada-v1.0`** (provisória) apenas para homologação.
