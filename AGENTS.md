<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

## Créditos do Lovable (diretriz do proprietário, 16/12/2026)

- Não consumir créditos do Lovable. Nenhum agente (Claude Code, Codex, Antigravity, OpenCode ou outro) deve enviar mensagens ou prompts ao agente/chat do Lovable (incluindo Ask Lovable e `send_message`), criar ou remixar projetos, nem usar habilidades de anúncios, mídia ou SEO do Lovable.
- Alterações de código são feitas diretamente neste repositório GitHub; a sincronização com o Lovable traz as mudanças ao editor sem custo de créditos.
- Publicar/deploy no Lovable somente com autorização explícita do proprietário em cada ocasião.

## Application architecture

- Extend the existing server-validated login surface for account signup and brokered Google OAuth, without provisioning tenant grants; account creation must not imply clinical authorization.
- Keep the login page as the existing session-validation owner and refresh shell account identity via Auth getUser on shell navigation; avoid competing session subscriptions.

- Keep the TanStack Start file-based router, with `/` redirecting to `/super-admin`; this preserves the standard bootstrap and requested entry point.
- Wrap content routes with the shared AppShell and DemoProvider in the root route; this keeps clinic selection explicit and consistent between areas.
- Keep demo types, data, navigation, theme identity, and context in separate browser-safe modules; this supports source-code continuation without adding dependencies.
- Use a reusable placeholder through area-specific dynamic section routes validated against navigation; this makes each menu addressable without duplicating unfinished screens.
- Keep clinic selection in temporary React context only, never as authentication or tenant isolation; this demo has no persistent clinical data or backend.
- Define all visual colors through semantic CSS variables and named clinic themes; this separates clinic identities from the administrative brand.
- Keep visual preference validation, browser storage adapter, and contrast-aware CSS variable mapping in separate browser-safe demo modules; this allows replacing persistence without coupling the form to storage.
- Persist only whitelisted visual preferences keyed by immutable clinic ID and load after hydration; clinic selection stays temporary and never supplies authorization.
- Apply the reviewed tenant SQL verbatim through Lovable Cloud managed migrations and regenerate database types through managed tooling; opaque account IDs must be verified through Auth during future provisioning, not through foreign keys to managed Auth tables.
- Use the managed Database type after migration deployment and omit optional RPC arguments on creation so PostgreSQL applies its NULL defaults; this avoids stale contract intersections without changing protected-write behavior.

## Coordenação e Desenvolvimento (Adicionado)

- Nova diretriz humana (09/10/2026, C008): Codex só coordena/testa; Antigravity implementa, OpenCode será acionado como fallback apenas quando a quota falhar. Manter apenas um executor ativo por vez. Preservar o histórico, as autorias das entregas passadas e as modificações anteriores intactas. PRD INTACTO. Nada de `git add .` ou commit manual sem a aprovação explícita e posterior da coordenação.
- Apenas uma tarefa ativa por vez nesta pasta, sem edições concorrentes.
- Segredos apenas em locais apropriados, nunca versionados ou expostos em logs.
- Não inventar integrações, custos ou decisões de negócios; solicitar ao Coordenador quando bloqueante.

## Status temporário do projeto

- Nova diretriz humana (14/10/2026, Ciclo 001): Coordenador ChatGPT, Executor Antigravity. Transferência de desenvolvimento autorizada para a tarefa VJE-3 (Motor Determinístico da JORNADA). Preservar integralmente histórico, regras de segurança, código existente e alterações não comitadas do Codex. Um único executor ativo. Não executar commit/push ou migrações Cloud sem autorização explícita.
- Diretriz humana anterior (14/10/2026): Codex executou desenvolvimento, testes, homologação e commit/push validados para preview até a entrega D68. Autorização específica Cloud 008–013 concluída; DNS e publicação produtiva não incluídos.

- Diretriz humana mais recente (12/10/2026, C030): Codex retoma controle direto da implementação, auditoria, testes e status, após alterações Antigravity. Substitui a pausa documental e a tarefa anterior atribuída ao Antigravity. Não enviar Ask Lovable; preservar autorias e apenas um executor ativo. DNS, compras e publicação exigem decisão concreta quando necessários.

- Diretriz humana de 10/10/2026: não enviar prompts ao Ask Lovable. Codex implementa diretamente; no Lovable usar somente preview, Cloud/SQL, funções e configurações. C026 aplicou o SQL revisado diretamente no SQL Editor, registrando evidência e arquivo fonte; não reaplicar migrações já executadas. Preservar arquivos gerados e validar contratos estritos de respostas até haver regeneração gerenciada disponível sem chat.

- Diretriz humana vigente (10/10/2026): Codex implementa diretamente, testa, atualiza status e faz commit/push autorizados. Substitui a divisão coordenador/Antigravity de 09/10; manter Antigravity e OpenCode parados durante estas alterações. Preservar autorias históricas e registrar a transferência de execução.
- Diretriz humana vigente (12/10/2026): O proprietário direcionou a implementação do novo visual resumido do paciente ao Antigravity. Codex e OpenCode permanecem parados durante esta tarefa. Preservar autorias históricas, PRD intacto e regras de integridade.

- Em cada implementação, atualizar `src/features/project-status/catalog.json`, a data em `catalog.ts` e os registros de progresso no mesmo commit. Registrar executor real (Codex, Lovable ou Antigravity), entrega validada e próximo passo; não atribuir autoria ao coordenador quando outro agente executou.
- A rota `/staus` e o botão temporário do Super ADM são relatório manual. Verde é entrega concluída no escopo descrito; azul é requisito iniciado/parcial; amarelo é não implementado. Dados demo ou uma prévia não concluem requisitos de produção.
- Manter cobertura das 34 seções e todos os subitens do PRD; o teste de cobertura deve continuar passando quando o PRD mudar.
- Ao concluir todo o projeto, remover rota `staus.tsx`, botão/ajuste de breadcrumb em AppShell, pasta `features/project-status`, teste `project-status.test.ts` e estilos `project-status-*`; regenerar rotas, validar e registrar a remoção.

- Regenerar `docs/STATUS_PROJETO_TEMPORARIO.md` a partir do catálogo a cada atualização; removê-lo ao concluir o projeto, junto às variáveis CSS `--project-done`, `--project-progress`, `--project-pending` e seletores temporários `[data-status]`.

- Diretriz humana atual de 14/10/2026: Codex reassume execução direta após D74; preservar design e entregas anteriores. Envios restritos a checkpoint/d69-d74, sem alterar main. bun.lock oficial; package-lock.json local não incluído. Cloud 014 ainda pendente de autorização específica.

- Diretriz humana de 20/10/2026: Codex reassume execução integral após Antigravity D112. Preservar autoria, design e histórico. Implementar/testar continuamente pelo PRD v0.11.3 e adendos; commits/push ordinários no checkpoint existente autorizados. Não enviar Ask Lovable, não alterar main automaticamente nem ativar agenda, DNS, grants clínicos ou produção sem revisão/autorização específica. D112 consolidada por Codex após revisão; implementação permanece atribuída ao Antigravity.

- Diretriz humana vigente de 26/10/2026: Codex reassume desenvolvimento integral e centralizado após frontend Antigravity D124. Commits, merges seguros e pushes de dev/codex-backend/develop autorizados após validação e conferência remota; main, Publish, SQL remoto, DNS, credenciais, infraestrutura e grants exigem autorização própria. Preservar histórico e autoria; usar docs/COORDENACAO_AGENTES.md para a consolidação. Prioridade seguinte D125 operacional Jornada/hábitos, distinta da correção histórica D125-AUTH. Não usar Ask Lovable.
- Diretriz humana de 26/10/2026: Encerramento do desenvolvimento paralelo entre Antigravity e Codex. Codex reassume a governança técnica e desenvolvimento integral do projeto (frontend, backend, banco de dados, APIs e testes) a partir de develop consolidada na D124. Antigravity concluiu suas entregas e realizou handoff formal em docs/HANDOFF_ANTIGRAVITY_PARA_CODEX.md. Worktrees e históricos preservados.

- Diretriz humana vigente de 16/12/2026: Claude Code assume o desenvolvimento integral (frontend, backend, banco, segurança, APIs, White Label, Super ADM, módulos médicos, PWA e integrações), conforme PRD consolidado v0.12. Autorizados desenvolvimento, testes, documentação, commits, merges e pushes seguros em develop e branches de desenvolvimento. main, Cloud de produção, SQL/migrações remotas, DNS, credenciais e grants clínicos exigem autorização específica. Preservar histórico e autoria de Codex, Antigravity, OpenCode e Lovable. Não consumir créditos do Lovable. Auditoria de retomada em docs/AUDITORIA_CLAUDE_CODE_20261216.md.
