# Vinculação permanente dos domínios White Label — auditoria e correção (056)

Data: 17/12/2026.

Situação:

- **correção implementada e testada localmente** (migração 056, no lote J);
- **não aplicada no Cloud**;
- `main` intocada.

Este documento substitui a interpretação anterior, que tratava a ativação como uma concessão com prazo e com renovação.

## 1. Regra definitiva (diretriz do proprietário)

1. O desafio DNS e a prova de roteamento da ativação inicial podem ser temporários. Eles precisam estar vigentes **no instante da ativação**.
2. Depois de ativado, o domínio fica vinculado à clínica **por prazo indeterminado**.
3. Não desativam o domínio:
   - a expiração das provas iniciais;
   - a rotação, expiração ou revogação da chave de roteamento;
   - falhas de DNS.
4. Não há renovação periódica nem repetição periódica da configuração DNS. A clínica pode até apagar o TXT de verificação depois da ativação.
5. O monitoramento de DNS, disponibilidade e certificado é automático e **só observa**. Ele nunca muda a vinculação.
6. Suspensão por incidente de segurança: critérios objetivos, auditáveis e previamente definidos. Alteração ou desvinculação: autorização e auditoria.
7. O registro externo do domínio (no registrador) e a renovação do certificado TLS (na hospedagem) não fazem parte da vinculação.

## 2. Auditoria: o que condicionava a continuidade à validade da prova inicial

| Local                                                                 | Regra encontrada                                                                                                                                                                                                                                               | Efeito em um domínio ativo                                                                                                | Correção                                                                                                                                                                 |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `026` `tm_resolve_patient_journey_host` (aplicada no Cloud, lote F)   | A cada consulta exigia, contra o relógio atual: `a.valid_until > agora`, desafio de roteamento `expires_at > agora`, desafio DNS `expires_at > agora`, prova DNS `expires_at > agora`, chave `is_active`, não revogada e com `not_before ≤ agora < not_after`. | **Parava de resolver** cerca de 7 dias após a emissão do desafio DNS, ou na hora em que a chave era revogada ou expirava. | 056 substitui a função. Continuidade = domínio `active` + ativação da revisão atual + clínica ativa + cadeia de evidências íntegra **e válida no instante da ativação**. |
| `043` `tm_resolve_patient_hydration_host` (aplicada no Cloud, lote F) | Mesmas condições da 026.                                                                                                                                                                                                                                       | Idem.                                                                                                                     | Idem (056).                                                                                                                                                              |
| `025` `tm_activate_domain` (Cloud)                                    | Recusa prova expirada e grava `valid_until` = validade do recibo.                                                                                                                                                                                              | Nenhum depois da ativação, a não ser pelas leituras acima.                                                                | **Mantida** (regra 1). `valid_until` passa a ser só a validade histórica da prova inicial.                                                                               |
| `017`/`018`/`020`/`021` (Cloud)                                       | Emissão e gravação de desafios e provas exigem `pending_verification`.                                                                                                                                                                                         | A evidência de um domínio ativo fica congelada: nada a renova e nada a invalida.                                          | Mantidas. É isso que dispensa qualquer renovação.                                                                                                                        |
| `022`/`029` revogação de chave (Cloud)                                | Só altera a linha da chave.                                                                                                                                                                                                                                    | Pela 026/043, derrubava todos os domínios ativados com a chave.                                                           | Na 056 a resolução só confere que a chave estava cadastrada e válida no período do desafio, sem olhar a situação atual dela.                                             |
| `055` `tm_read_domain_lifecycle` (local)                              | Devolve `activation.validUntil`.                                                                                                                                                                                                                               | Só leitura.                                                                                                               | O serviço trata o campo como histórico.                                                                                                                                  |
| `055` `tm_read_routing_ingress` (local)                               | Só serve domínios pendentes.                                                                                                                                                                                                                                   | Nenhum.                                                                                                                   | —                                                                                                                                                                        |
| `domain-lifecycle.server.ts`                                          | Etapa `lease_expired` quando o relógio passava de `validUntil`; próxima ação `renewal_not_available`; comentário de "concessão".                                                                                                                               | O painel mostraria um domínio ativo como expirado.                                                                        | Removidos. Domínio `active` é sempre a etapa `active`.                                                                                                                   |
| Painel "Verificação" (Super ADM)                                      | "Ativo até" = validade da prova.                                                                                                                                                                                                                               | Informação enganosa.                                                                                                      | "Ativado em" e "Prova inicial válida até (histórico)", mais um aviso de vinculação por prazo indeterminado.                                                              |
| `clinic-host-context.server.ts`, `host-resolver.ts`                   | Usam só o `status` do domínio.                                                                                                                                                                                                                                 | Nenhum.                                                                                                                   | —                                                                                                                                                                        |
| `domain-activation.server.ts`                                         | Valida `validUntil > activatedAt` na resposta da ativação.                                                                                                                                                                                                     | Nenhum (consistência da resposta).                                                                                        | Mantido.                                                                                                                                                                 |

## 3. O que a 056 preserva

- **Proteção contra apropriação**:
  - hostname único, então outra clínica não reserva o mesmo nome;
  - o desafio assinado precisa conter o mesmo hostname, ambiente e clínica;
  - a prova DNS precisa ter o mesmo resumo do desafio;
  - a ativação precisa ser da **revisão atual** do domínio.
- **Isolamento**:
  - o resultado só sai para paciente ativo, com vínculo único e ativo na clínica e com a permissão de leitura do recurso;
  - anônimo recebe 42501;
  - operador sem vínculo e paciente de outra clínica recebem nulo.
- **Clínica desativada**: o domínio para de resolver. Desativar uma clínica é uma operação explícita e auditada (002), nunca automática.
- **Auxiliar privado**: `tm_domain_binding_established` não é executável por `authenticated` nem por `anon`.
- **Ativação continua exigindo provas vigentes**: a 025 não foi alterada.

## 4. Testes

Os testes ficam em `src/test/domain-lifecycle-endpoints.test.ts`, no bloco "vinculação permanente". Usam dados sintéticos e o relógio simulado.

1. Um domínio do PWA do paciente é ativado pelo fluxo completo, e a resolução de JORNADA e de hidratação é conferida nestes momentos:
   - depois de a prova inicial vencer (cerca de 7 dias);
   - aos **7, 30 e 365 dias**;
   - com o TXT de verificação já removido do DNS.

   Em todos eles a etapa no painel continua "active".

2. **Rotação**: nova chave cadastrada e ativada, chave da ativação revogada, novo domínio verificado com a chave nova. Um ano depois, com a chave antiga revogada e vencida, o domínio original ainda resolve.
3. **Segurança**, aos 365 dias:
   - nulo para paciente de outra clínica, paciente sem permissão e operador; 42501 para anônimo;
   - o auxiliar é privado;
   - a reserva do mesmo hostname por outra clínica é recusada;
   - domínio pendente não resolve;
   - clínica desativada não resolve;
   - revisão divergente não resolve;
   - sem o registro de ativação, não resolve.
4. **Comparação com o estado anterior**: no banco sem a 056, o mesmo domínio deixava de resolver aos 8 dias. O teste reproduz o defeito.

Os testes de `domain-routing-persistence.test.ts` que afirmam o comportamento antigo foram mantidos e marcados como "pre-056 state". Eles documentam o estado atual do Cloud.

O lote J (055 + 056) foi verificado em PG 17.5 e 18.3:

- arquivo `lote-j.sql`, `c515221f…`;
- sonda com 26 verificações, entre elas "resolucao_sem_prazo" e "vinculo_auxiliar_privado";
- reversão e reaplicação corretas.

## 5. Pendente de decisão do proprietário (não implementado)

1. **Critérios objetivos de suspensão** por incidente de segurança, por exemplo:
   - domínio passou a apontar para terceiro (roteamento diverge de forma persistente, confirmado por pessoa);
   - certificado emitido indevidamente;
   - pedido formal da clínica;
   - ordem legal.

   Depois da decisão: nova migração com estado `suspended` (a restrição atual só aceita `pending_verification` e `active`) e uma operação do Super ADM com motivo obrigatório de uma lista fechada, auditada e reversível.

2. **Procedimento de alteração e desvinculação**: hoje não existe nenhuma função para isso, então um domínio ativo só sai dessa condição por intervenção direta no banco. A proposta é uma operação dupla (pedido e confirmação), auditada, com motivo.
3. **Monitoramento observacional**: verificação periódica de DNS, HTTPS e validade do certificado, só com registro e alerta, sem efeito na vinculação. Pode estender o verificador Node (`scripts/white-label-verifier.ts`) com um comando `monitor`.
4. **Chave comprometida**: listar para revisão humana os domínios ativados com a chave. Não haverá desativação automática.
