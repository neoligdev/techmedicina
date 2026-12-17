# Aplicação Cloud — lotes A (014+050), B (045+051) e C (052)

Executor: Claude Code, 17/12/2026. Autorização do proprietário: "AUTORIZAÇÃO DE CONTINUIDADE E
HOMOLOGAÇÃO CONTROLADA", item 4 (lotes A, B e C, condicionados às verificações de segurança).
Projeto Lovable Cloud `75200069-2ce5-40c9-a874-f12db50531be`. Nada além desses lotes foi aplicado:
sem outras migrações, sem publicação da main, DNS, domínios, credenciais ou grants clínicos.

## Antes da aplicação

| Condição | Resultado |
| --- | --- |
| 1. Estado real do Cloud | Reconfirmado por catálogo (somente leitura): 001–013, 034, 035, 041, 042, 044 aplicadas; nenhum objeto dos lotes presente; 0 pacientes, vínculos e grants. |
| 2. Dependências transitivas | 014 → 008/041 (tabelas, `tm_can_read_journey_patient`); 045 → 041 (`tm_require_own_hydration_patient`); 051 → 045; 052 → 050 (`tm_request_role`) e 001 (`tm_platform_operators`). Todas presentes ou no mesmo lote/lote anterior. |
| 3. Migrações intermediárias ausentes | Nenhum dos lotes referencia objetos de 015–033, 036–040, 043, 046–049. |
| 4. Simulação na ordem real | `src/test/cloud-batches-simulation.test.ts`: PGlite com as migrações na ordem do Cloud e os privilégios padrão do schema `public` lidos no Cloud. A impressão digital das 26 funções (definição + permissões) é **idêntica** à do Cloud (`29cb187e…`). |
| 5. Ambiente isolado | Não há ambiente de homologação separado para o Lovable Cloud. O projeto Supabase listado na conta (`ntzgzikjthxomiyluaqk`) está pausado e não é cópia deste banco; reativá-lo seria mudança de infraestrutura não autorizada. Substituído pela simulação fiel acima. |
| 6. Backup recuperável | O backup da plataforma **não é verificável** pelas ferramentas disponíveis. Backup lógico de tudo o que os lotes tocam em `database/cloud-batches/estado-pre-20261217.json`; os lotes não alteram nenhuma linha existente. |
| 7. Procedimento de recuperação | `lote-{c,b,a}-reversao.sql`, testados: devolvem exatamente o estado anterior (mesma impressão digital). Só funcionam enquanto as tabelas novas estiverem vazias, para nunca apagar histórico. |
| 8. RLS, permissões, RPCs, gatilhos | Pré e pós-condições embutidas em cada lote (abortam e desfazem em caso de divergência). |
| 9. Compatibilidade com o código publicado | `main` chama `tm_get_patient_shield_overview` e as RPCs de preferências da 045, com as mesmas assinaturas. A meta acima de 5.000 mL passa a ser recusada com 22023 (o contrato da main ainda aceita mais; resulta em mensagem de erro genérica). Os fluxos do paciente seguem bloqueados pela ausência da cadeia de domínio (043), como antes. |

Achado da simulação: a 014 recria a restrição de recursos sem `hydration_records`; com qualquer grant de
hidratação existente ela falharia. Como há 0 grants, o lote A seguiu; o lote aborta com mensagem clara se
isso mudar.

## Atomicidade

Uma sondagem com tabela temporária mostrou que todos os comandos de uma chamada compartilham o mesmo
`txid`: cada lote rodou como uma única transação. As migrações foram concatenadas sem os seus
`BEGIN/COMMIT` próprios (o `COMMIT` da 014 encerraria a transação antes da 050). Não houve janela com
a permissão de hidratação removida. Falha simulada no meio do lote: nada fica aplicado (testado).

## Aplicação e verificação

| Lote | SHA-256 do pacote | Funções públicas | Impressão digital de funções / relações | Sonda |
| --- | --- | --- | --- | --- |
| Antes | — | 26 | `29cb187e…` / `ff808b2f…` | — |
| A | `266580cd…` | 31 | `a663eef9…` / `064541b3…` | 12 verificações, 0 falhas |
| B | `1f9c01ed…` | 34 | `d461ef3c…` / `12fadccc…` | 16 verificações, 0 falhas |
| C | `fb98af31…` | 43 | `bfbbda4a…` / `ea1ddeb8…` | 19 verificações, 0 falhas |

Impressões digitais idênticas às calculadas na simulação (lote C: a primeira comparação de relações
divergiu porque a simulação não incluía o privilégio padrão de sequências do papel interno
`sandbox_exec`; corrigida a simulação, o valor coincide). Hashes completos em
`database/cloud-batches/manifest.json`.

As sondas (`sonda-lote-*.sql`) criam duas clínicas sintéticas dentro da transação, exercitam as RPCs com
os papéis reais e terminam sempre com erro proposital; nada permanece. Verificado:

- Hidratação existente: registro de 6.000 mL gravado sem truncar, listagem própria, outra clínica negada.
- Escudos: paciente não grava (sem EXECUTE), INSERT direto negado, servidor grava com a versão da
  política e auditoria, Origem sem avaliação recusada, paciente de outra clínica recusado, RLS isola a
  leitura, leitura de outra clínica negada, anônimo negado.
- Preferências: meta 5.000 aceita, 5.001 recusada, isolamento entre pacientes e clínicas.
- Políticas: paciente negado, Super ADM cria rascunho, nenhuma política ativa.

Estado final: 0 pacientes/grants/escudos/preferências/políticas (nada criado), todas as tabelas com RLS,
`anon` sem acesso a tabelas e só aos dois validadores puros que já existiam
(`tm_valid_branding_texture`, `tm_valid_custom_texture_item`).

## Observações

- **Migrações Drizzle do Lovable:** a ferramenta avisou que mudanças de esquema feitas por SQL direto
  não ficam registradas em `drizzle/migrations`. É o mesmo caminho usado para 003–044 (SQL Editor).
  Não adicionar estes lotes em `drizzle/migrations` (o Lovable os reexecutaria). Se uma migração futura
  do Lovable falhar por objeto já existente, é preciso acionar o suporte do Lovable.
- **Papel `sandbox_exec`** (plataforma Lovable, ignora RLS) recebe por padrão SELECT/INSERT em toda
  tabela nova, como já ocorre em todas as tabelas existentes. Não foi alterado; recomenda-se revisão.
- Nenhuma versão de política foi criada ou ativada; `jornada-v1.0` depende de ato explícito do Super ADM.
