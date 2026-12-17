# Backup e recuperação no Lovable Cloud — investigação

Data: 17/12/2026. Método: **somente leitura de metadados** do Cloud (Postgres 17.11, projeto Lovable `75200069…`). Nenhum dado clínico foi lido, exportado ou alterado.

## 1. Quatro coisas diferentes

| Conceito                            | O que é                                                                                                                                              | Recupera dados apagados ou corrompidos?                                                                  | Situação no projeto                                                                                                                                                                                 |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Backup completo**                 | Cópia física do banco inteiro feita pela plataforma (cópia diária e, se contratada, recuperação a um ponto no tempo — PITR), guardada fora do banco. | **Sim**, se existir, estiver dentro da retenção e a restauração funcionar.                               | **Não confirmado.** Há indícios fortes (§2), mas nenhuma ferramenta disponível mostra a existência, a retenção ou um ponto de restauração. Confirmação depende da Lovable ou do painel do Supabase. |
| **Exportação lógica**               | `pg_dump` ou CSV gerados por nós: esquema e/ou dados em arquivo.                                                                                     | Sim, para o que foi exportado e no instante da exportação. Não cobre `auth`/`storage` sem cuidado extra. | Nenhuma feita. Roteiro em §3; depende de credencial de conexão direta e de decisão sobre onde guardar o arquivo com dados pessoais.                                                                 |
| **Reversão estrutural de migração** | Os scripts `lote-*-reversao.sql`: recriam as funções e restrições anteriores e removem objetos novos.                                                | **Não.** Desfazem estrutura e **recusam** rodar quando haveria perda de dados.                           | Existem e foram testados para A–J, mas valem só como desfazer estrutural logo após um lote.                                                                                                         |
| **Recuperação efetiva de dados**    | Restaurar um backup ou uma exportação em um banco e conferir que o app funciona com os dados recuperados.                                            | É a prova de que os itens acima servem.                                                                  | **Nunca testada.** Sem esse teste, nenhum backup deve ser considerado garantido.                                                                                                                    |

**Scripts de reversão não são backup.** Um `DELETE` errado, uma corrupção ou um lote aplicado sobre dados reais não se desfaz com eles.

## 2. Evidência obtida (somente leitura, 17/12/2026 12:11 UTC)

| Indicador             | Valor                    | Leitura                                                                                                                                     |
| --------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `archive_mode`        | `on`                     | O Postgres entrega cada segmento de WAL a um comando de arquivamento externo. É a base técnica de backup contínuo e PITR.                   |
| `wal_level`           | `logical`                |                                                                                                                                             |
| `archive_timeout`     | 120 s                    | Mesmo com pouco movimento, um segmento é fechado e arquivado no máximo a cada 2 min. Em tese, perde-se no máximo cerca de 2 min de escrita. |
| `pg_stat_archiver`    | 540 arquivados, 0 falhas | Arquivamento em funcionamento desde 02/10/2026, sem falhas. Último em 17/12/2026 08:32 UTC.                                                 |
| `pg_is_in_recovery()` | falso                    | Banco primário.                                                                                                                             |
| Tamanho do banco      | 13 MB                    | Exportação lógica completa é pequena e rápida.                                                                                              |

O que isso **não** prova:

- que os segmentos arquivados e as cópias de base sejam guardados, nem por quanto tempo;
- que exista um ponto de restauração utilizável;
- que o plano do projeto inclua PITR ou só cópias diárias;
- quem pode pedir a restauração, e em quanto tempo.

## 3. Como confirmar (ações do proprietário)

1. **Perguntar à Lovable (suporte)**, por escrito, sem créditos de agente:
   - o projeto tem backup automático?
   - qual frequência e retenção?
   - há PITR?
   - como se pede uma restauração, para o mesmo projeto ou para um projeto novo?
   - quanto tempo leva?
   - é possível fazer um teste de restauração em um projeto separado?
2. **Painel do Supabase**, se a Lovable der acesso ao projeto subjacente: Database → Backups mostra as cópias e o PITR.
   - O conector Supabase desta sessão **não** enxerga o projeto do Lovable Cloud, porque ele não está na organização do usuário.
3. **Exportação lógica antes de cada lote**: um `pg_dump --schema-only` e outro de dados (`--data-only`, esquemas `public` e `auth`).
   - Exige a string de conexão direta do banco, que é um segredo e deve ficar fora do chat e do Git.
   - Quem decide onde o arquivo fica guardado (criptografado) é o proprietário, porque ele contém dados pessoais e de saúde.
   - Esta sessão pode preparar o comando, mas não o executou.
4. **Teste de restauração**: restaurar a exportação, ou a cópia da plataforma, em um projeto descartável e rodar as sondas de leitura (`sonda-lote-*.sql`) e uma checagem de contagens por tabela.

## 4. Recomendação

Antes do lote I e do lote J:

- confirmar o item 1 do §3;
- ter pelo menos uma exportação lógica guardada;
- registrar o horário exato de início de cada lote, para pedir a restauração a um ponto anterior se for preciso.

Até lá, os lotes continuam cobertos só pelas guardas de reversão estrutural, que não protegem dados.
