# Proposta — chaves de roteamento White Label

Data: 17/12/2026. Situação: **proposta. Nenhuma chave foi gerada, inserida ou configurada** (item 4 da autorização).

> **Atualização de 17/12/2026 (tarde)** — aprovada conceitualmente (Ed25519) e implementada **localmente**. Nenhuma chave de produção foi gerada ou cadastrada.
>
> - Migração `055_routing_key_lifecycle.sql` e lote J (055 + 056: `lote-j.sql`, `c515221f…`; sonda com 26 verificações; reversão), verificados em PG 17.5 e 18.3. Não aplicados no Cloud.
> - Cadastro (`tm_register_routing_key`) e ativação (`tm_activate_routing_key`) só pelo Super ADM, com revisão esperada, idempotência, validade de até 400 dias, no máximo 2 chaves ativas (rotação com sobreposição), auditoria somente de inclusão (gatilhos impedem UPDATE, DELETE e TRUNCATE na auditoria e nos recibos). Revogação pela 029 já existente.
> - Chaveiro no ambiente do servidor: `TM_ROUTING_SIGNING_KEYS` (segredo; JSON `{keyId: PEM PKCS8}`, até 2), `TM_ROUTING_ACTIVE_KEY_ID`, `TM_ROUTING_PROJECT_ID`. A chave só assina se estiver no chaveiro **e** cadastrada, ativa, não revogada, dentro da validade e com o mesmo resumo da pública. Divergência → 503.
> - A API recusa qualquer texto com `PRIVATE` no campo da chave pública, sem ecoar o conteúdo. Respostas e auditoria mostram só identificador e resumo.
> - Chave atual: `view=keys` lista o inventário e `describeKeyring` informa a chave ativa no servidor.
> - Recuperação controlada: perda da privada → revogar a chave (auditado), cadastrar e ativar outra; domínios pendentes pedem novo desafio de roteamento. Não existe recuperação da privada pelo sistema, de propósito.
> - **A chave só serve à ativação inicial.** Rotação, expiração ou revogação da chave não afetam domínios já ativos (056, vinculação permanente). Uma chave comprometida leva à revisão humana dos domínios ativados com ela, não à desativação automática.
> - Verificação de roteamento: verificador Node (`scripts/white-label-verifier.ts`), porque o Workers não faz a conexão fixada.

## 1. Para que serve a chave

Antes de ativar o domínio de uma clínica, a plataforma prova que o hostname aponta para a hospedagem da própria plataforma, e não para um terceiro.

1. O servidor emite um desafio de roteamento (020) para o domínio.
2. O verificador acessa `https://<hostname>/.well-known/plugpix-routing?...` (`domain-https-probe.server.ts`).
3. Quem responde precisa assinar o desafio com a **chave privada Ed25519** do projeto (`signRoutingChallenge`).
4. O verificador confere a assinatura com a **chave pública** (`verifyRoutingResponse`) e grava o recibo (020/021). A ativação (025) exige um recibo válido.

O banco guarda apenas `public_key_digest`, o SHA-256 da chave pública em DER/SPKI, com identificador, projeto e validade. **A chave privada nunca vai para o banco.** A pública não é segredo, mas fica no servidor para que ninguém a troque.

## 2. Proposta

### 2.1 Geração criptográfica

- Algoritmo Ed25519, o único aceito pelo código (`asymmetricKeyType === "ed25519"`).
- Gerada **pelo proprietário, na própria máquina**, com uma ferramenta padrão (`openssl genpkey -algorithm ed25519` ou `crypto.generateKeyPairSync("ed25519")`). Não gerar em sessão de IA, CI, navegador ou chat.
- Saída: chave privada PKCS#8 PEM e chave pública SPKI PEM. O resumo SHA-256 do SPKI em DER é o único valor que vai para o banco.

### 2.2 Armazenamento protegido

- Chave privada: **cofre de segredos do ambiente do servidor** (segredos do Lovable Cloud, lidos por `process.env` no servidor, como já ocorre com `SUPABASE_SERVICE_ROLE_KEY` e `LOVABLE_CRON_SECRET`). Nome proposto: `TM_ROUTING_SIGNING_KEY_<keyId>`.
- Nunca em `VITE_*` (isso iria para o navegador), no repositório, em migração, em tabela, em log ou em relatório.
- Alternativa avaliada, o **Supabase Vault**: deixaria a chave privada dentro do banco, ao alcance de qualquer função `SECURITY DEFINER` com acesso ao Vault e do papel `sandbox_exec`. Não recomendado; o cofre do ambiente separa melhor o segredo dos dados.
- Cópia de recuperação: gerenciador de senhas do proprietário (ou cofre físico), cifrada, fora da plataforma.

### 2.3 Identificação e finalidade

- `key_id` no formato `rk-<ambiente>-<AAAAMMDD>-<n>` (ex.: `rk-homolog-20261220-1`), dentro do padrão `^[a-zA-Z0-9_-]{1,64}$` aceito pela 020.
- `project_id`: UUID fixo por ambiente (homologação ≠ produção), definido em configuração do servidor.
- Uma chave assina **apenas** desafios de roteamento; a mensagem assinada leva o rótulo `PlugPix/Techmedicina/routing/v1`, o que impede reaproveitar a assinatura em outro contexto.

### 2.4 Cadastro no banco sem INSERT manual

Hoje a única forma de cadastrar uma chave seria um INSERT direto em `tm_domain_routing_keys`, sem auditoria. Proposta de **migração 055** (local, para aprovação):

- `tm_register_routing_key(p_actor, p_project, p_key_id, p_public_key_digest, p_not_before, p_not_after)`.
  - Executável só por `service_role`; o ator precisa ser Super ADM ativo.
  - Grava a chave **inativa** e audita em `tm_domain_routing_key_audit`, com a ação nova `routing_key_registered`.
- `tm_activate_routing_key(p_actor, p_project, p_key_id, p_expected_revision)`, auditada. No máximo duas chaves ativas por projeto (atual e próxima), para permitir a rotação sem janela.
- Endpoint do Super ADM que recebe só a **chave pública**, calcula o resumo no servidor e chama as funções acima. A chave privada nunca passa pelo endpoint.

### 2.5 Rotação

- Validade sugerida: 90 dias (`not_after`). Rotação a cada 60 dias, com sobreposição de 30.
- Passos:
  1. Gerar a nova chave.
  2. Cadastrar a pública (inativa).
  3. Configurar a privada no cofre.
  4. Ativar a nova.
  5. Desafios novos passam a usar a nova chave.
  6. Revogar a antiga depois que os desafios emitidos com ela expirarem.
- O código já recusa chave fora da validade, inativa ou com resumo divergente (`keyValid`, `tm_lock_routing_scope`).

### 2.6 Revogação

- `tm_revoke_routing_key` (022, já no Cloud): torna a chave inativa, incrementa a revisão e audita. Um domínio já ativo **deixa de resolver** quando a chave do seu recibo é revogada (026/043 exigem `k.is_active AND k.revoked_at IS NULL`), e o domínio precisa de nova prova. Isso é intencional, mas exige rotação planejada para não derrubar clínicas.
- Em caso de vazamento: revogar imediatamente, remover o segredo do cofre, gerar uma nova chave e refazer o roteamento dos domínios afetados.

### 2.7 Auditoria

- Cadastro, ativação e revogação geram linha em `tm_domain_routing_key_audit`, com ator, revisão e resumo, sem o segredo. A leitura é pelo inventário (024) e pela auditoria (023), só para o servidor.
- O painel do Super ADM mostra `key_id`, validade, estado e resumo truncado.

### 2.8 Recuperação

- Perda da chave privada: não há como recuperá-la pela plataforma, e isso é desejável. Revogar, gerar outra e refazer o roteamento.
- Perda do cofre do ambiente: restaurar a partir da cópia do proprietário e conferir que o resumo da pública bate com `public_key_digest`.

### 2.9 Proteção contra exposição

- Logs: o assinador registra só `keyId`, `challengeId` e resultado; nunca o PEM. Erros de leitura da chave devem ser genéricos.
- Frontend: nenhuma variável `VITE_*`. Um teste de build pode procurar `BEGIN PRIVATE KEY` e o nome do segredo nos arquivos estáticos gerados.
- GitHub: `.gitignore` para `*.pem` e `*.key`, além de varredura de segredos no CI, a avaliar (ex.: gitleaks).
- Relatórios e chat: somente `key_id` e resumo truncado.

## 3. O que ainda falta no código (antes da primeira chave)

| Item                                        | Situação                                                                      |
| ------------------------------------------- | ----------------------------------------------------------------------------- |
| Assinador em `/.well-known/plugpix-routing` | Biblioteca pronta (`signRoutingChallenge`); **rota não existe**.              |
| Verificador e gravação do recibo            | Biblioteca pronta (`domain-routing-persistence.server.ts`); **sem endpoint**. |
| Leitura da chave do cofre (`readKey`)       | **Não implementada**. Hoje é um parâmetro injetado nos testes.                |
| Cadastro auditado (055)                     | **Proposto** acima.                                                           |

## 4. Decisões do proprietário

1. Aprovar o cofre do ambiente (segredos do Lovable Cloud) como local da chave privada.
2. Aprovar a migração 055 e o endpoint de cadastro da chave pública.
3. Validade e período de rotação.
4. Quem gera e guarda a cópia de recuperação.
