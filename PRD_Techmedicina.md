# PRD — PlugPix Techmedicina / DR IA

Versão 0.11.3 — Em construção. Base v0.10 e adendo v0.11.1 preservados; adendo v0.11.3 incorporado em 12/10/2026, America/Bahia.

Este documento reúne a base retomada do chat “Pulseira Inteligente” e as definições acrescentadas nesta conversa. Não é uma especificação final nem uma declaração de conformidade. Recomendações não representam decisões aprovadas.

## 1. Processo e estado das decisões

- DEFINIDO: requisito expresso pelo usuário nesta conversa ou retomado do histórico disponível.
- RECOMENDADO: detalhamento proposto para avaliação do usuário.
- PENDENTE: escolha, integração ou validação ainda necessária.
- A construção dos comandos para Lovable e Antigravity só começa quando o usuário declarar que as especificações estão prontas.
- O PRD deve estabelecer funções, atores, permissões, regras, dependências e critérios de aceite. Os critérios abaixo são propostos e deverão ser consolidados ao concluir as regras.

#### Histórico e regra de incorporação — 10/10/2026

- v0.10: requisitos e decisões anteriores preservados; cópia anterior em [PRD v0.10](docs/referencias/PRD_Techmedicina_v0_10_antes_adendo.md).
- v0.11.1: incorporado o [adendo original](docs/referencias/ADENDO_PRD_TECHMEDICINA_v0_11_1_URLS_WHITE_LABEL.md), incluindo a seção 9 de URLs White Label. O anexo original contém dois títulos de seção 9; o título de entrega documental e o de URLs têm finalidades distintas.
- A seção 9 principal continua sendo Loja. As regras de URLs do adendo estão abaixo da seção 2, com referência explícita a seu número no anexo. As 34 seções e seus identificadores anteriores não foram renumerados; cabeçalhos complementares mais profundos preservam referências e rastreabilidade.
- DEFINIDO descreve requisito aprovado; RECOMENDADO e PENDENTE permanecem propostas/decisões em aberto. Nenhum trecho novo constitui prova de implementação.
- Diretriz vigente: Codex implementa diretamente, sem Ask Lovable. Nesta revisão, somente documentação e análise estão autorizadas. Código, migrações, DNS, hospedagem, autenticação e produção aguardam autorização expressa. As instruções históricas sobre gerar comandos apenas ao encerrar a especificação não anulam essa delimitação atual.
- Diagnóstico, divergências e plano: [análise incremental White Label](docs/PLANO_INCREMENTAL_WHITE_LABEL_v0_11_1.md). Status temporário atual ainda representa a matriz anterior; atualizar o catálogo da aplicação depende da autorização para alterações de código.

#### Atualização v0.11.3 — 12/10/2026, somente documentação

- Fonte integral preservada em [adendo v0.11.3](docs/referencias/ADENDO_PRD_TECHMEDICINA_v0_11_3_VITALIDADE_JORNADA_ESCUDOS.md); estado anterior em [PRD v0.11.1 antes desta incorporação](docs/referencias/PRD_Techmedicina_v0_11_1_antes_adendo_v0_11_3.md).
- A seção 11 **do adendo** prevalece nos conflitos com as seções 4 e 10 **do adendo**. Não substitui a seção 4 Segurança, a seção 10 Integração ou a seção 11 Critérios do PRD principal. Os 34 capítulos e 67 subitens anteriores mantêm seus identificadores.
- Nomes vigentes: **VITALIDADE**, **JORNADA** e **ESCUDOS** (Origem, Ritmo, Avanço, Equilíbrio, Plenitude). Índice VIVA e Jornada dos Horizontes permanecem apenas em registros históricos. VITALIDADE numérica real fica indisponível até validação específica; pontos de JORNADA não são indicador clínico.
- As seções 0–9 do adendo reiteram os requisitos já incorporados na v0.11.1; preservados multi-tenant, URLs White Label, médico, PWA e contratos. As seções 10 histórica e 11 vigente foram incorporadas integralmente abaixo de 8.10, com cabeçalhos mais profundos para evitar renumeração.
- A fonte declara base v0.10; a integração foi feita sobre o PRD vigente v0.11.1, sem retroceder o projeto.
- Autorização desta etapa: documentação e inspeção em leitura. Sem mudanças de código, catálogo de /staus, banco, migrações, infraestrutura, DNS, commit/push ou deploy. Não gerar Prompt Zero. Implementação e atualização do catálogo da aplicação aguardam nova autorização.
- Inventário, divergências, dependências, riscos, testes e rollback: [plano incremental v0.11.3](docs/PLANO_INCREMENTAL_VITALIDADE_JORNADA_ESCUDOS_v0_11_3.md).

## 2. Visão e arquitetura funcional — DEFINIDO

#### Continuidade autorizada — 14/10/2026

Codex executa diretamente desenvolvimento, testes, homologação e commit/push dos lotes validados para sincronizar o preview. Antigravity fica para uso posterior. Esta autorização substitui as restrições históricas de execução local e envio ao Git, sem concluir os requisitos do PRD. O lote SQL 008–012 foi aplicado no Cloud por autorização específica e conferido; a migração 013 permanece somente local. DNS, publicação de produção, concessões clínicas e migrações adicionais mantêm revisão/autorização próprias. Não enviar prompts ao Ask Lovable. Preservar componentes, design, isolamento multi-tenant e autoria histórica.

Plataforma por assinatura (SaaS), completa e robusta, com prioridade alta em segurança de dados. Hierarquia: Super ADM → CMDs/clínicas → pacientes. Dentro do ambiente da clínica haverá um módulo Médico com acesso profissional próprio.

- Super ADM utiliza PlugPix Techmedicina; cria e administra clínicas e habilita módulos.
- Módulos habilitáveis inicialmente definidos: Telemedicina 2.0/4.0, Pulseira Inteligente e Protocolos. Os demais módulos descritos nas seções posteriores ampliam o escopo; suas regras de liberação por contrato ainda serão consolidadas.
- Clínica tem ambiente isolado e identidade própria (white label).
- Personalização: nome, domínio, logomarca, tela de abertura, ícone da aba do navegador, ícone de instalação do PWA, cores dos menus e temas claro/escuro. Aplicativo do paciente segue a identidade da clínica.
- Administração da clínica adaptada a computador e celular, com perfis e permissões por menu/função.
- Autorizações verificadas no servidor, negadas por padrão quando não concedidas.
- Registros de auditoria da operação; consulta global dos registros exclusiva do Super ADM. Isso não estabelece acesso administrativo automático ao conteúdo clínico.
- Evitar marcas, comentários e referências desnecessárias a Lovable/Antigravity no código, respeitando obrigações aplicáveis às dependências utilizadas.

#### Complemento da visão — adendo §2

Segmentos prioritários: **alta performance, qualidade de vida, longevidade, sono de qualidade e emagrecimento**. O paciente seleciona objetivos, preferências e informações pertinentes, com possibilidade de alteração e revisão profissional. Um mesmo paciente pode ter vários objetivos. Protocolos, jornadas e conteúdos variam conforme o objetivo sem criar aplicativos separados.

Segmento profissional: médicos autônomos, consultórios e clínicas que desejam oferecer acompanhamento longitudinal, diferenciar serviços e monetizar assinaturas. O módulo Médico existente deverá evoluir incrementalmente para um **painel de acompanhamento**, com tendências, adesão aos protocolos, medições contextualizadas, pacientes que precisam de revisão, filtros por risco operacional e lista de pendências. Indicadores de prioridade são apoio à triagem, não diagnósticos automatizados. O médico deve ter acesso somente a pacientes autorizados da sua clínica e conforme regras clínicas do PRD.

#### URLs e domínios White Label — adendo §9 incorporado integralmente

Os requisitos seguintes complementam esta visão. Exemplos não são domínios existentes. Preservar componentes, backend multi-tenant e funcionalidades; a implementação depende de aprovação.

#### 9. Separação obrigatória de URLs, domínios e PWA por clínica — DEFINIDO (adicionado em 09/10/2026)

##### 9.1 Correção do comportamento atual

**Situação relatada:** a implementação atual apresenta Super ADM, clínica, médico e paciente sob uma única URL, diferenciando os ambientes por um seletor no topo. Esse comportamento **não atende à experiência White Label exigida**. O seletor pode permanecer como recurso interno de navegação/inspeção do Super ADM, mas **não deve ser a forma de entrada ou troca de contexto para clínicas, médicos e pacientes**.

**Requisito:** cada clínica deve ter uma URL pública e própria para seu ambiente administrativo, inicialmente em subdomínio fornecido pela PlugPix, e possibilidade de vinculá-la posteriormente a domínio ou subdomínio personalizado, mediante validação de titularidade e configuração segura. O PWA do paciente deve ter **URL distinta** da administração da clínica, preferencialmente um subdomínio do endereço da clínica, com identidade e instalação PWA próprias. O médico poderá acessar o painel profissional no domínio administrativo da clínica, com rota e permissões próprias. O Super ADM deve possuir domínio administrativo central, independente das clínicas.

**Exemplos ilustrativos (não fixar como DNS existente):**

| Ambiente                 | Endereço inicial de exemplo            | Endereço personalizado de exemplo |
| ------------------------ | -------------------------------------- | --------------------------------- |
| Super ADM                | `admin.techmedicina.com.br`            | Marca PlugPix, sem White Label    |
| Clínica A — gestão       | `clinica-a.techmedicina.com.br`        | `gestao.clinica-a.com.br`         |
| Clínica A — PWA paciente | `app.clinica-a.techmedicina.com.br`    | `app.clinica-a.com.br`            |
| Clínica A — médico       | `clinica-a.techmedicina.com.br/medico` | `gestao.clinica-a.com.br/medico`  |
| Clínica B — gestão       | `clinica-b.techmedicina.com.br`        | `gestao.clinica-b.com.br`         |
| Clínica B — PWA paciente | `app.clinica-b.techmedicina.com.br`    | `app.clinica-b.com.br`            |

Os endereços acima são **exemplos de convenção**. Não pressupor que DNS, TLS, wildcard, roteamento, domínio próprio ou certificado estejam provisionados. Avaliar a viabilidade de subdomínios aninhados, provedores de hospedagem e certificados antes da implementação. Se necessário, usar convenção alternativa que mantenha **origens distintas** para gestão e PWA.

##### 9.2 Regras funcionais

1. Ao criar uma clínica no Super ADM, provisionar um identificador imutável de tenant e reservar slugs/subdomínios únicos para gestão e PWA; informar as URLs no cadastro da clínica. Impedir colisões, nomes reservados e tomada de domínio de outra clínica.
2. A clínica poderá configurar domínio personalizado para gestão e subdomínio/domínio próprio para PWA; validar posse via DNS ou método seguro, provisionar HTTPS/TLS e confirmar ativação antes de redirecionar tráfego.
3. Ao acessar a URL, a aplicação deve resolver o tenant **no servidor a partir de host validado e cadastrado**; nunca confiar em `tenant_id` fornecido pelo navegador, seletor visual, parâmetro de URL ou cabeçalho não confiável como fonte de autorização.
4. Autenticação e permissões permanecem associadas ao tenant e ao papel (administrador, médico, paciente). O endereço não concede acesso: validar sessão, vínculo e permissões no backend em todas as rotas e APIs.
5. O portal do paciente deve apresentar apenas a identidade visual da clínica, seu catálogo e seus dados; **não exibir seletor de ambientes, clínicas ou perfil Super ADM**.
6. O portal médico pode compartilhar o domínio da clínica, mas exige área própria, sessão autorizada e segregação de dados clínicos conforme o PRD.
7. O Super ADM mantém visão global central e poderá abrir uma visão administrativa contextualizada de clínica, sem falsificar a identidade do administrador local e sem obter automaticamente acesso clínico. Essa operação deve ser auditada.
8. A troca do domínio da clínica não altera `tenant_id`, IDs de pacientes, prontuários, contratos, assinaturas, URLs internas de API nem vínculos de dispositivos. Definir migração/redirect controlado e continuidade de sessão com segurança.
9. O PWA terá manifesto, nome, ícones, `start_url`, `scope`, service worker e configuração de instalação **coerentes com sua origem e marca**; avaliar cache isolado por origem e invalidação ao mudar a identidade visual. O domínio da gestão não deve instalar por engano o PWA do paciente.
10. A comunicação entre origens (admin, PWA, APIs) deve ter política de CORS restrita a origens cadastradas e verificadas; cookies, sessões, OAuth, callbacks, links de e-mail e webhooks precisam ser revisados para múltiplos domínios. Evitar compartilhamento inseguro de cookies entre tenants.
11. Em domínio desconhecido, desativado ou não verificado, não inferir tenant nem apresentar dados; exibir resposta segura. Registrar tentativas de host inválido sem expor dados sensíveis.
12. Configurações de marca e conteúdo são resolvidas por tenant; falhas de carregamento nunca devem mostrar marca ou informações de outra clínica.

##### 9.3 Estratégia de implementação incremental e baixo impacto — OBRIGATÓRIA

- **Não recriar o sistema, não duplicar projetos e não separar fisicamente o banco/backend por clínica** sem necessidade arquitetural demonstrada. Manter a estrutura multi-tenant, módulos, serviços e componentes existentes.
- Primeiro inventariar roteamento atual, mecanismo de seletor de ambiente, autenticação, gestão de `tenant_id`, hospedagem, deploy, domínio e suporte a múltiplos hosts.
- Propor um **resolvedor de tenant por host**, uma camada de configuração de domínios e layouts de entrada distintos (Super ADM, gestão clínica/médico, PWA paciente), reutilizando rotas e componentes internos sempre que possível.
- Preservar rotas atuais durante transição quando tecnicamente seguro; adicionar compatibilidade/redirecionamentos sem abrir acesso cruzado. Não executar alteração de DNS, domínio ou deploy de produção sem aprovação.
- Priorizar documentação, testes automatizados e plano de migração antes de mexer em código. O Codex deve apontar limitações reais do provedor de hospedagem/preview e dependências externas.
- Não permitir que o seletor de ambiente atual continue sendo mecanismo de autorização; se mantido para Super ADM, deve ser apenas um controle de contexto administrativo auditado.

##### 9.4 Critérios de aceite

1. Clínica A e Clínica B possuem URLs de gestão diferentes e URLs de PWA diferentes, resolvidas corretamente, sem troca de tenant por parâmetro ou seletor.
2. O acesso direto ao host de outra clínica não dá acesso a seus dados, mesmo com manipulação de URLs, IDs, tokens e chamadas de API.
3. O paciente abre e instala o PWA com nome, ícone, cores e URL da sua clínica, sem ver seletor global.
4. O médico acessa o painel pela URL da clínica com permissões profissionais; não ganha acesso a outros tenants.
5. O Super ADM utiliza endereço central separado e mantém gestão global auditada.
6. A associação de domínio personalizado exige validação de titularidade, HTTPS e vínculo único a um tenant.
7. Domínios não reconhecidos não expõem dados; troca de domínio não altera registros nem identidade do tenant.
8. Testes cobrem roteamento multi-host, autorização cross-tenant, CORS/cookies, PWA/manifest, URLs antigas e regressões das funções já desenvolvidas.

##### 9.5 Entrega solicitada ao Codex nesta fase

**Atualizar primeiro o PRD principal** com esta seção; produzir diagnóstico do código atual, análise de impacto, proposta incremental de roteamento multi-domínio, dependências de infraestrutura e plano de testes. **Não implementar alterações no código-fonte, DNS, hospedagem, banco ou produção sem aprovação explícita do proprietário.**

## 3. Módulo Médico — DEFINIDO

O módulo integra prontuário, dados de saúde, exames, agenda, consultas agendadas, chat, documentos e chamada de vídeo. O acesso clínico descrito é exclusivo do perfil médico identificado por seu registro no conselho profissional.

### 3.1 Identificação e autorização

- DEFINIDO: associar o profissional à sua identidade e número de conselho; as evoluções exibem nome e CRM do autor.
- RECOMENDADO: cadastro de CRM e UF, validação da identidade e situação profissional antes da liberação, conta individual e autenticação com segundo fator. O CRM identifica o profissional; não funciona como senha ou prova suficiente de identidade.
- RECOMENDADO: administradores e Super ADM não recebem permissão de leitura clínica pelo simples cargo administrativo. Acesso de suporte, se futuramente necessário, exige regra específica.
- DEFINIDO posteriormente: Super ADM pode editar/inativar médicos e atribuí-los a novas clínicas (seção 12.2). PENDENTE: validação/aprovação, permissões locais e alcance da suspensão.
- PENDENTE: distinguir médicos com CRM de outros profissionais de saúde com seus próprios conselhos, caso sejam incluídos. Não equiparar automaticamente competências nem acessos.

### 3.2 Prontuário e evoluções

- Caixa de texto onde o médico escreve orientações e conclusões e salva um novo registro.
- Histórico cronológico com data, hora, nome do médico e CRM. RECOMENDADO: registrar também UF e identidade interna imutável do autor.
- Depois de salvo, o registro não pode ser editado ou apagado por usuários. A interface e o servidor devem aplicar essa regra.
- Histórico compartilhado entre médicos cadastrados e com acesso ativo na mesma clínica do paciente, conforme seção 5. Médicos de outras clínicas não têm acesso.
- Todo texto médico deve estar criptografado e protegido no banco de dados.
- RECOMENDADO: permitir correção/complemento por nova evolução vinculada à anterior, preservando o original, a autoria e o momento de cada registro.
- RECOMENDADO: distinguir rascunho de registro definitivo, se houver rascunhos. Nunca alterar silenciosamente uma evolução definitiva.
- PENDENTE: fluxo de assinatura das evoluções, campos clínicos adicionais, anamnese e demais elementos do prontuário. O campo de texto é a experiência de escrita solicitada; não se presume que ele isoladamente cubra todos os requisitos de um prontuário eletrônico.

### 3.3 Dados de saúde e IA

Ao abrir o paciente, o médico acessa junto ao prontuário:

- Indicadores efetivamente coletados pela pulseira e sincronizados ao sistema.
- Dados inseridos pelo paciente no aplicativo.
- Estado emocional do dia e relato de como está se sentindo.
- Conversas do paciente com a IA Médica, cujo nome será definido posteriormente.
- Exames e demais documentos clínicos recebidos.

RECOMENDADO: exibir origem, data/hora da coleta e recebimento, unidade e informação de qualidade disponível; separar relatos do paciente, medições do dispositivo, conteúdo de IA e conclusões assinadas pelo médico. A IA não altera registros definitivos em nome do profissional.

PENDENTE: indicadores suportados, gráficos, frequência de sincronização, tratamento de dados ausentes/inconsistentes e alcance de acesso da IA. Não foi definida gravação ou transcrição automática de consultas.

#### Complemento — painel longitudinal médico (adendo §2)

Evoluir o módulo Médico existente com tendências, adesão, medições contextualizadas, pacientes que precisam de revisão, filtros por prioridade operacional e pendências. A prioridade apoia triagem, sem diagnóstico automático. Somente pacientes autorizados no tenant resolvido pelo domínio, com sessão e permissões próprias; domínio não substitui autorização.

### 3.4 Exames e documentos

- Paciente envia exames de sangue e de imagem pelo aplicativo.
- Médico consulta os arquivos ao lado do prontuário, no contexto do paciente.
- Médico envia arquivos de orientação ao paciente e recebe arquivos dele pelo chat.
- Médico anexa receitas, pedidos de exames e atestados emitidos em plataforma externa de emissão e assinatura ICP-Brasil.
- DEFINIDO neste momento: anexação de documentos externos. Integração automática com a plataforma emissora não foi definida.
- RECOMENDADO: preservar o arquivo originalmente assinado; registrar tipo, autor, paciente, consulta e momento do envio. Fazer checagem técnica da assinatura antes de apresentar um documento como verificado.
- PENDENTE: fornecedor de emissão/assinatura, formatos e tamanhos aceitos, apresentação ao paciente e suporte a imagens médicas DICOM ou apenas arquivos/laudos comuns.

### 3.5 Agenda e pacientes

- Médico disponibiliza horários de atendimento.
- Possui lista de todos os pacientes da mesma clínica, com prontuários e dados de saúde compartilhados entre os médicos dela, conforme seção 5.
- Possui área com os pacientes agendados para ele.
- Ao abrir um agendamento, acessa o prontuário, dados de saúde, exames, botão para iniciar chamada, chat e anexos/documentos.
- PENDENTE: duração de consulta, recorrência de horários, bloqueios, quem agenda, reagendamento, cancelamento, faltas e notificações.
- RECOMENDADO: impedir sobreposição de agendamentos do mesmo médico e definir tratamento de fuso horário.

### 3.6 Chat e vídeo

- Chat escrito entre médico e paciente, com envio/recebimento de arquivos nos dois sentidos.
- Área de chamada de vídeo ao vivo por transmissão de áudio e vídeo (stream).
- RECOMENDADO: sessão restrita aos participantes autorizados, credenciais temporárias para entrada e proteção dos arquivos; tratamento claro de queda e retorno da conexão.
- PENDENTE: fornecedor da chamada, espera do paciente, disponibilidade do chat antes/depois da consulta, retenção das mensagens e limites dos anexos.
- Gravação de áudio/vídeo não faz parte do escopo definido. Caso seja solicitada, terá requisitos próprios.

## 4. Segurança — definição e recomendações

DEFINIDO: proteção de dados como prioridade, isolamento entre clínicas, autorização no servidor, prontuário criptografado e registros clínicos definitivos sem edição/exclusão.

RECOMENDADO para detalhamento técnico futuro:

- Criptografia dos textos clínicos na aplicação antes de persistir; chaves administradas separadamente do banco, sem segredos no navegador ou código-fonte. Definir rotação, cópias de segurança e recuperação de chaves.
- Criptografia dos demais dados sensíveis e arquivos armazenados, cópias de segurança protegidas e transmissão por canais seguros.
- Decifrar conteúdo somente após autorização no servidor. Criptografia não substitui controle de acesso.
- Armazenamento privado dos anexos, acesso temporário autorizado e verificação de arquivos potencialmente maliciosos.
- Auditoria de leitura, escrita, download e tentativas recusadas, com médico, paciente, clínica e data/hora, sem copiar textos clínicos para registros técnicos comuns.
- Proteção de integridade dos registros definitivos e respectivos anexos. Identificação de alterações indevidas além de bloqueios de interface.
- Regras para processamento externo por IA e fornecedores, minimização de dados e restrição do uso ao propósito autorizado.

PENDENTE: arquitetura de chaves, fornecedores, retenção legal, recuperação, exportação ao paciente, encerramento de contas/clínicas e plano operacional de segurança. A regra de não apagar registros pela interface não equivale a retenção indiscriminada de todos os dados para sempre.

#### Complemento — segurança de origens, finalidade e canais (adendo §§3 e 9)

Domínio é contexto de entrada, nunca concessão de acesso. Validar host cadastrado no servidor e cruzar seu tenant com sessão, vínculo e proprietário do recurso. Não compartilhar cookies amplos entre clínicas, segredos, memória de agentes ou dados clínicos por conveniência de navegação. CORS/callbacks limitados a origens verificadas. Super ADM não recebe acesso clínico automático. Regras detalhadas constam da visão White Label e do ciclo Dr. IA abaixo.

## 5. Compartilhamento dentro da mesma clínica — DEFINIDO

O usuário esclareceu que o compartilhamento se limita aos médicos da mesma clínica. O prontuário, seu histórico, os dados de saúde, as conversas com a IA Médica e os exames do paciente são acessíveis aos médicos cadastrados e com acesso ativo nessa clínica.

- O médico pode consultar o histórico produzido pelos demais médicos da mesma clínica, com preservação da autoria de cada registro.
- Ser médico cadastrado em outra clínica da plataforma não concede acesso aos pacientes dessa clínica.
- O servidor verifica o vínculo ativo entre médico e clínica e a associação do paciente à clínica em cada acesso clínico, inclusive aos anexos.
- Compartilhamento entre clínicas não faz parte desta regra de acesso.
- RECOMENDADO: se um médico atuar em várias clínicas, cada acesso permanece restrito ao ambiente da clínica correspondente; não haverá reunião automática de históricos entre clínicas.
- RECOMENDADO: auditar as consultas ao conteúdo clínico e formalizar os fundamentos e informações ao paciente aplicáveis à operação assistencial.

PENDENTE: condições operacionais de cadastro, aprovação e suspensão do vínculo médico; acesso administrativo ao cadastro sem leitura clínica; atendimento aos direitos do próprio paciente de obter seus dados/cópia do prontuário.

Referências consultadas para orientar a decisão, sem presumir conformidade concluída:

- LGPD, especialmente arts. 5º, 6º, 11 e 46: https://planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm
- Resolução CFM nº 2.314/2022, preservação, segurança e consentimento no contexto da telemedicina: https://www.sistemas.cfm.org.br/normas/visualizar/resolucoes/BR/2022/2314
- Resumo oficial do CFM: https://portal.cfm.org.br/noticias/apos-amplo-debate-cfm-regulamenta-pratica-da-telemedicina-no-brasil/

## 6. Dispositivo e contexto anterior

- Integração planejada: H59MAX → Bluetooth BLE → aplicativo → API → banco → IA.
- Compatibilidade H59MAX, protocolo e viabilidade da conexão no PWA ainda não confirmados. OpenH59 é referência a investigar, não prova de compatibilidade.
- Contexto anterior do Doutor IA: coleta/organização de dados para acompanhamento médico, prontuário e WhatsApp. Segunda IA para atendimento, dúvidas, cadastro e acesso a serviços. Validar a relação desse contexto com a IA Médica recém-descrita antes de fixar arquitetura ou nomes.

#### Complemento — abstração de dispositivos (adendo §1)

Pulseira, balança e anel são categorias independentes; dados mantêm tenant, paciente, dispositivo/origem, unidade, coleta, sincronização, qualidade e consentimento. Integração depende de modelo e validação BLE/API. Não afirmar homologação nem coleta contínua em segundo plano; iOS/Safari exige estudo específico. Catálogo comercial não comprova suporte técnico.

## 7. Critérios de aceite propostos para o módulo Médico

1. Usuário sem perfil médico autorizado não lê prontuários, dados clínicos ou exames, mesmo tentando acessar diretamente a API ou endereço de arquivo.
2. CRM informado sem validação de identidade/conta não libera acesso médico, conforme regra de verificação a definir.
3. Ao salvar uma evolução, o servidor registra autoria, paciente, clínica, data/hora e texto protegido; leitura direta da coluna clínica não revela o texto em claro quando a criptografia na aplicação for adotada.
4. Tentativas de alterar/apagar evolução definitiva são recusadas pelo servidor. Correção gera novo registro e mantém o anterior íntegro.
5. O médico autorizado vê o histórico, dados com suas origens e exames do paciente correto, sem mistura de pacientes ou clínicas.
6. Médicos com acesso ativo na mesma clínica consultam o histórico compartilhado. Médicos de outras clínicas têm acesso recusado pelo servidor, inclusive por API, identificadores diretos e endereços de anexos.
7. Horários disponibilizados e pacientes agendados são apresentados no contexto do médico correto; prevenção de conflitos depende da regra de agenda consolidada.
8. Médico e paciente autorizados trocam mensagens e arquivos da consulta; terceiros não entram na sessão nem acessam os anexos.
9. Documentos externos assinados mantêm os bytes originais e a associação correta ao paciente; anexar documento não o transforma automaticamente em documento com assinatura verificada.
10. Chamada de vídeo conecta apenas participantes autorizados e informa falhas de conexão; provedor e comportamento de recuperação a definir.

## 8. Aplicativo do cliente/paciente

### 8.1 Experiência e dados de saúde — DEFINIDO

Aplicativo da clínica, com a personalização descrita na seção 2. O paciente consulta todas as informações efetivamente coletadas e sincronizadas da pulseira, seus dados de saúde e gráficos, e informa seu estado emocional e como está se sentindo. Os dados ficam disponíveis aos médicos da mesma clínica conforme a seção 5.

RECOMENDADO: apresentar origem, data/hora, unidades, período e última sincronização. Um período sem dados não representa resultado zero ou normal. Métricas da pulseira dependem de compatibilidade e validação do dispositivo; não presumir medições que ele não disponibilize com qualidade suficiente.

PENDENTE: tela inicial, navegação, indicadores disponíveis, cadastro, responsáveis/dependentes, sincronização, correção dos dados inseridos e permissões de notificações.

### 8.2 Exames e histórico — DEFINIDO

- Envio de PDF ou imagem de exames pelo paciente.
- IA organiza os documentos, gera histórico, interpreta e explica os resultados em linguagem compreensível.
- Quando houver resultados alterados, recomenda consulta médica para apresentação dos resultados ao médico.
- A IA nunca recomenda ou prescreve medicamentos nem emite receitas.
- Os exames e dados correspondentes ficam acessíveis no módulo Médico da mesma clínica.

RECOMENDADO para a organização e explicação:

- Preservar o arquivo original e vincular a extração ao documento, paciente, clínica, data do exame e laboratório quando identificáveis.
- Separar o resultado original, o texto extraído, eventual confirmação/correção do paciente e a explicação gerada pela IA.
- Usar unidades e intervalos de referência do próprio exame; não inventar valores, referências ou conclusões quando o arquivo não permita leitura segura. Não comparar séries com unidades incompatíveis sem conversão validada.
- Solicitar confirmação das informações duvidosas e permitir correções auditadas da extração, sem modificar o documento original.
- Para exames de imagem, explicar o laudo fornecido. Leitura diagnóstica autônoma das imagens médicas não fica presumida pela expressão “interpretação”. Essa função exigiria definição e validação específicas.
- Explicações educativas não confirmam nem descartam doenças. Encaminhamento médico e mensagens para resultados críticos dependem de protocolo clínico aprovado; não tranquilizar o paciente apenas por ausência de alterações na extração.

PENDENTE: tipos de exame, formatos/tamanhos, leitura de arquivos protegidos ou ilegíveis, critérios clínicos de alteração/urgência, revisão humana e avaliação do enquadramento regulatório da finalidade efetiva de interpretação. Não concluir que a ausência de prescrição torna qualquer interpretação automaticamente isenta de requisitos regulatórios.

### 8.3 Hidratação — DEFINIDO

- Meta diária de água.
- Lembretes configurados pelo cliente.
- Registro do consumo e histórico diário, semanal, mensal e anual, com gráficos.
- IA acompanha e faz observações quando o paciente estiver esquecendo de beber água.

RECOMENDADO: registrar volume e horário, permitir correção dos registros e distinguir “não registrou” de “não bebeu”. Mensagens baseadas nos registros podem dizer que o consumo registrado está abaixo da meta; não afirmar consumo real desconhecido.

RECOMENDADO: meta configurável pelo paciente conforme orientação recebida, respeitando eventual restrição de líquidos documentada pelo profissional. IA não aumenta metas em conflito com essa orientação.

PENDENTE: origem/definição inicial da meta, unidades, intervalos de lembrete, horários de silêncio, fuso horário e canal de notificação.

### 8.4 Medicamentos e adesão — DEFINIDO

- Paciente anexa a prescrição médica no aplicativo.
- IA organiza os medicamentos conforme a prescrição, cria os lembretes nos horários correspondentes e explica a importância da regularidade.
- IA explica por que o medicamento foi prescrito, sem recomendar alteração de dose, cancelamento, substituição ou nova prescrição sem consulta ao médico.

RECOMENDADO para realizar essa função com fidelidade:

- Extrair medicamento, apresentação/concentração, dose, via, frequência, duração e instruções quando esses elementos estiverem legíveis no documento.
- Mostrar os dados extraídos para confirmação antes de ativar lembretes. Se dose, frequência ou instrução for ilegível/ambígua, não completar por suposição; orientar confirmação com o profissional.
- Quando o documento trouxer a indicação clínica, explicá-la. Se não trouxer, apresentar apenas usos gerais do medicamento e dizer que o motivo específico da prescrição deve ser confirmado com o médico; não inventar diagnóstico ou intenção do prescritor.
- Permitir registrar “tomei”, “não tomei” e “adiar lembrete”, mantendo histórico. Adiar uma notificação não altera a posologia prescrita. Confirmar recebimento de uma notificação não prova ingestão.
- Quando houver nova prescrição, exigir reconciliação explícita com a anterior; não duplicar tratamentos nem interromper automaticamente um medicamento por inferência da IA.
- Em caso de esquecimento ou dúvida, não recomendar dobrar, compensar ou ajustar doses por conta própria.

PENDENTE: fluxo de conferência pelo médico/paciente, horários derivados de intervalos, prescrições “se necessário”, fim de tratamento, notificações, medicamentos sem documento e coexistência de prescrições.

### 8.5 Chat da IA Médica e chat com o profissional

- DEFINIDO: área dedicada à conversa com a IA Médica, de nome ainda a definir. A expressão “chat médico para conversar com ela” foi interpretada como referência à IA; esclarecer se o usuário desejar outro sentido.
- DEFINIDO anteriormente: chat com o médico humano no contexto do atendimento, com arquivos nos dois sentidos.
- RECOMENDADO: distinguir claramente IA Médica, médico humano e agente de suporte, com identidade visível de quem responde.
- DEFINIDO: IA acompanha dados e hábitos para observações e orientações de saúde; não prescreve medicamentos/receitas e não modifica tratamentos.
- RECOMENDADO: respostas contextualizadas apenas com os dados autorizados do paciente; supervisão e encaminhamento humano conforme o assunto. Conteúdo da IA não é evolução assinada do médico.

PENDENTE: canais, disponibilidade, limites do chat médico humano, base clínica da IA, memória, retenção, consentimentos/informações e protocolo de situações urgentes.

#### 3. Dr. IA — protagonismo e atuação proativa — DEFINIDO

O Dr. IA é o **núcleo funcional da experiência do paciente**, não apenas um chat sob demanda. Deve utilizar dados autorizados de dispositivos conectados, medições manuais, exames, objetivos, sintomas relatados, adesão a medicamentos/suplementos, protocolos, hidratação, sono, histórico de interações e contexto longitudinal.

**Identidade White Label:** cada clínica configura nome, avatar, identidade visual, apresentação e tom permitido. O motor, políticas de segurança, atualização tecnológica e governança permanecem centralizados na PlugPix. A IA sempre se identifica como assistente virtual, sem se passar por médico humano.

##### 3.1 Ciclo proativo

1. **Ingestão:** receber evento/medição com `tenant_id`, `patient_id`, dispositivo/origem, valor, unidade, instante da coleta, instante de sincronização, qualidade, contexto e consentimento pertinente.
2. **Contextualização:** verificar confiabilidade, dados ausentes, atividade recente, tendências e histórico individual; não tratar ausência de dados como normalidade.
3. **Detecção:** motor determinístico de regras aprovadas e versionadas sinaliza evento elegível para ação; IA auxilia na linguagem e no contexto, sem ser única autoridade para decisões clínicas.
4. **Interação:** escolher ação permitida: registrar observação, fazer pergunta, sugerir hábito de baixo risco, lembrar compromisso, recomendar consulta ou orientar busca de atendimento imediato conforme protocolo.
5. **Memória:** registrar evento, mensagem, resposta, resumo, ação e resultado com trilha de auditoria e controles de retenção/correção.
6. **Reavaliação:** acompanhar respostas e novos dados sem mensagens excessivas, duplicadas ou fora de horário, salvo fluxos de segurança aprovados.

**Exemplo:** frequência cardíaca elevada no dispositivo deve ser interpretada considerando qualidade do sinal, esforço físico, persistência, sintomas e disponibilidade de confirmação. Não diagnosticar arritmia nem gerar alarme clínico a partir de leitura isolada de pulseira não validada. Escalonamento depende de regras clínicas aprovadas.

##### 3.2 WhatsApp e PWA

- WhatsApp será canal prioritário de check-ins, lembretes e notificações, via integração oficial/provedor autorizado, com opt-in específico, modelos aprovados quando exigidos, identificação da clínica, preferência de canal e horários de silêncio.
- PWA será ambiente autenticado para detalhes sensíveis, gráficos, prontuários, configurações e gerenciamento de consentimento.
- Mensagens no WhatsApp devem minimizar exposição de dados de saúde; preferir notificação discreta com link autenticado para informação clínica detalhada.
- Integrar histórico de conversas do Dr. IA com memória longitudinal segregada por clínica/paciente; permitir revisão, correção, retenção e direitos do titular conforme LGPD. **Não** conferir acesso indiscriminado a todo dado da clínica, nem misturar histórico entre clínicas.
- Separar claramente o agente comercial do CRM da clínica e o agente de acompanhamento de saúde; credenciais, finalidades, memórias e permissões não são intercambiáveis.
- Sincronização contínua em segundo plano **não é garantida** no PWA via Web Bluetooth; ações devem depender de medições efetivamente recebidas. iOS/Safari exige estratégia de integração distinta, sujeita a estudo.

##### 3.3 Segurança clínica e privacidade

A IA não pode emitir diagnóstico definitivo, prescrever ou ajustar medicamentos, interromper tratamentos nem determinar doses de suplementos autonomamente. Fluxos de alerta e aconselhamento devem ser revisados por responsáveis clínicos; avaliar enquadramento regulatório aplicável, incluindo software como dispositivo médico conforme finalidade efetiva. Dados de saúde são sensíveis: minimização, segregação multi-tenant, acesso por finalidade, criptografia, auditoria, retenção e bases legais apropriadas. O Super ADM não recebe automaticamente acesso ao conteúdo clínico por administrar a plataforma.

### 8.6 Vencer hábitos — DEFINIDO

- Paciente escolhe um hábito ruim que quer vencer.
- Mecânica de jogo com pontuação dia a dia e a cada ação vencida.
- Histórico do progresso e estímulo à continuidade.

RECOMENDADO: regras de pontos explícitas, metas configuráveis e retomada acolhedora após recaídas. Pontuação não mede valor pessoal nem confirma melhora clínica. Evitar premiar consumo excessivo de água, doses adicionais, restrição alimentar ou treino excessivo.

PENDENTE: hábitos aceitos, ações, frequência de registro, pontos, níveis, recompensas e limites. Hábitos envolvendo dependência/risco exigem orientação assistencial pertinente; não prometer resolução apenas pelo jogo.

### 8.7 Benefícios e atendimento — DEFINIDO

- Clube de vantagens com descontos nacionais.
- Acesso à telemedicina 24 horas.
- Agendamento em 32 áreas de atendimento, incluindo psicologia e nutrição. Esta é a quantidade solicitada para este aplicativo; não importar automaticamente quantidades de outras ofertas PlugPix.
- Acesso ao agente de suporte do serviço da clínica.
- WhatsApp de suporte da clínica.
- Acesso ao Instagram da clínica.

RECOMENDADO: contatos e links configuráveis no ADM da clínica; mostrar disponibilidade dos serviços de acordo com a contratação/liberação, sem prometer acesso a benefício não ativo.

PENDENTE: fornecedor do clube e da rede de atendimento, lista nominal das 32 áreas, elegibilidade, limites/carências/cobranças quando aplicáveis, tipo de integração e vínculo dos profissionais externos. A rede de benefícios não recebe automaticamente acesso ao prontuário da clínica por existir uma integração.

### 8.8 Alimentação — DEFINIDO

- Paciente envia foto do prato/refeição.
- IA identifica e registra os alimentos, mantém histórico e mostra textos e gráficos de consumo diário, semanal e mensal.
- Exibe o que mais consome e composição, incluindo fibras, frutas, carboidratos e calorias.

RECOMENDADO: separar frequência de frutas/alimentos e estimativas de nutrientes. Confirmar alimentos, porções, preparo e ingredientes que a foto não revele; calorias e nutrientes calculados a partir de foto são estimativas, não medições exatas.

RECOMENDADO: usar tabela nutricional de referência definida e versionada; permitir correções; comparar somente os registros disponíveis. Refeição não registrada não equivale a jejum e quantidade estimada não comprova ingestão total.

PENDENTE: tabela nutricional, porções, tipos de refeição, nutrientes adicionais, exportação, objetivos e regras para orientação individualizada/nutricionista.

### 8.9 Treino de academia — DEFINIDO

- Treino do dia e da semana, podendo ser montado com ajuda da IA.
- Exercícios, séries, repetições, peso/carga e histórico de carga.
- Registro dos dias em que treinou e faltou.
- Tempo de treino e histórico.

RECOMENDADO: explicitar que “peso” nesta área é a carga do exercício; acompanhamento de peso corporal, se desejado, exige campo separado. Definir ausência por sessão planejada, não pela simples inexistência de registro.

RECOMENDADO: assistência da IA respeita experiência, objetivo e limitações declaradas; progressão e treino individualizado exigem critérios profissionais, sem aumentar carga automaticamente por pontuação. Alertas de dor/limitação orientam procurar profissional pertinente.

PENDENTE: catálogo de exercícios, divisão semanal, montagem por profissional/IA, ajustes, cronômetro, pausas, regras de progressão e supervisão.

### 8.10 Visão integrada, índices e incentivo — DEFINIDO

- Cruzar dados dos módulos, inclusive pulseira, saúde, exames, hidratação, medicamentos, estado emocional, alimentação, treino e hábitos.
- Gerar índices de saúde e qualidade de vida com pontuações (scores), jogos, dicas e recomendações de saúde.

RECOMENDADO: começar distinguindo pontuação de constância dos hábitos, adesão registrada e indicadores clínicos. Definir fórmulas, origem dos dados, pesos, períodos, mínimos de dados, explicação e versão de cada índice. Não atribuir automaticamente uma nota de saúde a partir de pontos de participação.

RECOMENDADO: dados ausentes e atrasados ficam explícitos; ausência de registro não é doença nem prova de falta de adesão. Uma pontuação boa não neutraliza resultado crítico. Correlações entre módulos não demonstram causa.

PENDENTE: modelos dos índices, interpretação, validação clínica, limites de uso, critérios de alerta e regras de recomendação. Índices com finalidade clínica não serão apresentados como validados antes da validação correspondente.

> **HISTÓRICO v0.11.1:** o trecho a seguir é preservado para rastreabilidade. Nos conflitos de nomes, significado dos pontos, personalização e regras, prevalece a seção 11 do adendo v0.11.3 incorporada abaixo.

#### 4. Pontuação e gamificação — DEFINIDO / nome PENDENTE

Criar um **sistema proprietário de score de hábitos e engajamento**, com pontuação, evolução e desafios, no app White Label. **Nome provisório recomendado: `Índice VIVA`** (Vitalidade, Inteligência, Vida Ativa); nome definitivo e disponibilidade marcária ainda pendentes de aprovação. A marca do score pode ser parametrizada pela clínica sem alterar o cálculo central versionado.

- Pontuar **ações e adesão verificáveis**: registro de hábitos, cumprimento de metas individualizadas, participação em protocolos, check-ins, regularidade de acompanhamento, metas de sono e atividade adequadas à condição individual; não premiar resultados clínicos ou estimular comportamento excessivo.
- Exibir score, critérios transparentes, histórico, conquistas e desafios opcionais; permitir desativação e ajustes de acessibilidade.
- Distinguir métricas observadas, auto-relato e metas pactuadas. Dados faltantes não equivalem a fracasso; não penalizar pacientes com deficiência, doença, limitações físicas ou menor acesso a dispositivos.
- **Score não é diagnóstico, risco cardiovascular validado, prognóstico, classificação médica nem substituto de avaliação profissional.** Evitar alegações de precisão ou efeitos terapêuticos não demonstrados.
- Cálculo reproduzível, versionado e auditável, com proteção contra duplicação/manipulação de eventos; revisão clínica e testes de viés antes de lançar.

#### Adendo v0.11.3 — identidade, participação e Escudos

**REGRA DE LEITURA:** a seção 10 a seguir é histórica, sem autorização para usar a terminologia ou os parâmetros superados. A seção 11 é a decisão vigente. Requisitos anteriores sem conflito continuam válidos; parâmetros RECOMENDADOS e PENDENTES não são decisões finais nem funcionalidades implementadas.

#### 10. Gamificação — Jornada dos Horizontes — DEFINIDO (12/10/2026)

##### 10.1 Decisão de produto e identidade

**Nome aprovado da jornada:** **Jornada dos Horizontes**. É o sistema próprio de progressão e engajamento do paciente, com estética de horizontes, amanhecer, caminhos e evolução pessoal, **sem faixas de artes marciais**. Objetivo: estimular constância em hábitos e adesão aos protocolos com regras fáceis de entender, sem competição prejudicial, complexidade excessiva ou aparência de diagnóstico.

**Nome provisório do indicador geral de bem-estar:** **Índice VIVA**. Não tratar o nome como marca registrada ou denominação final antes de pesquisa de disponibilidade. **Jornada dos Horizontes (pontos de engajamento) e Índice VIVA (indicador de bem-estar) são sistemas distintos**, embora possam aparecer juntos na página inicial.

O modelo visual proposto possui **cinco níveis**, sujeitos à aprovação final dos nomes e dos limiares:

1. **Origem** — início da jornada; ícone semente/horizonte nascente.
2. **Ritmo** — construção de consistência; ícone céu abrindo.
3. **Avanço** — continuidade; ícone caminho/montanha.
4. **Equilíbrio** — manutenção de bons hábitos; ícone horizonte ao amanhecer.
5. **Plenitude** — marco de evolução; ícone sol/horizonte amplo.

**DEFINIDO:** jornada temática e progressão simples de cinco níveis. **RECOMENDADO/PENDENTE:** nomes individuais acima, identidade gráfica final, regras de progressão, pontos mínimos e política de manutenção/rebaixamento de nível. Não inventar números de corte como decisão aprovada.

##### 10.2 Modelo de pontuação simples

A jornada deve atribuir pontos por **ações verificáveis de participação e adesão**, nunca por estar clinicamente “saudável”, ter peso baixo, frequência cardíaca menor, exame normal ou consumir bebidas alcoólicas. Eventos candidatos:

- Check-in com a IA (bem-estar, sintomas e contexto), com frequência limitada.
- Registro voluntário de hidratação, alimentação e sono; sem exigir divulgação excessiva de dados íntimos.
- Sincronização válida de pulseira, anel ou balança, sem premiar repetidas medições do mesmo período.
- Cumprimento confirmado de tarefa/etapa de protocolo e compromissos combinados com equipe assistencial.
- Registro de atividade física adequada ao plano individual; oferecer equivalentes acessíveis para quem possui limitações funcionais.
- Atualização de exame/documento solicitado, quando pertinente, sem estimular exames desnecessários.
- Registro de consumo de álcool, quando voluntário e clinicamente pertinente, **apenas como informação contextual**; não premiar consumo, abstinência declarada sem verificação ou omissão.

**RECOMENDADO:** poucos tipos de missão diária (até 3–5 visíveis por vez), valores de pontos simples, teto diário por categoria, deduplicação, validação por evento e configuração versionada no Super ADM. Os valores numéricos de exemplo apresentados em conversas anteriores eram ilustrativos e **não estão aprovados**. Não criar punição automática por falha em registro, doença, incapacidade, biometria desfavorável, interrupção de dispositivo ou tratamento. Evitar streaks punitivos e notificações insistentes; permitir pausa e desativação da gamificação.

##### 10.3 Experiência do paciente (PWA e WhatsApp)

No início do PWA White Label, adicionar de modo incremental um cartão compacto com **nível atual, pontos de evolução, progresso para próximo nível e até três missões relevantes**. Tela de detalhes apresenta os cinco níveis, histórico resumido de pontos e motivo das conquistas. A IA pode reconhecer conquistas e sugerir pequenas missões adequadas ao objetivo escolhido (performance, qualidade de vida, longevidade, sono, emagrecimento). Nunca usar linguagem de culpa ou comparar pacientes entre si por estado de saúde.

No WhatsApp, a IA pode lembrar uma missão e reconhecer um marco **somente quando houver opt-in e observância das políticas do canal**; não divulgar indicadores sensíveis na notificação. Missões devem poder ser concluídas no PWA ou por respostas autorizadas à IA, com registro idempotente no backend.

A clínica pode aplicar nome, avatar e identidade visual da sua assistente e seu tema White Label ao módulo, mas **as regras centrais de segurança e o significado dos pontos são controlados pela PlugPix**. Eventual renomeação da jornada por clínica fica **PENDENTE**, não presumida.

##### 10.4 Índice VIVA — indicador geral de bem-estar (nome provisório)

O Índice VIVA é **separado dos pontos da Jornada dos Horizontes**. Seu propósito inicial é sintetizar tendências de bem-estar e disponibilidade dos dados, com linguagem não diagnóstica. Fontes candidatas, quando confiáveis e pertinentes: sono, atividade, autorrelatos, hidratação, sinais de recuperação, histórico longitudinal e contexto clínico autorizado. Exames laboratoriais e biomarcadores não devem entrar na fórmula sem protocolo metodológico e avaliação regulatória apropriados.

**Não implementar nem apresentar um número clínico real de 0–100 antes de definir e validar:** finalidade de uso, população-alvo, variáveis, pesos, normalização, qualidade mínima dos dados, tratamento de ausências, diferenças por idade/condição, possibilidade de contestação, explicabilidade, limitações e enquadramento regulatório (incluindo avaliação de SaMD/Anvisa conforme funcionalidade). O exemplo 82/100 é apenas ilustrativo. Se a metodologia não estiver aprovada, apresentar no PWA apenas uma **prévia não numérica ou componente desativado**, sem fabricar pontuação.

Nunca transformar pontos de engajamento em suposta medida de saúde. O médico poderá consultar as tendências e fontes autorizadas, distinguindo dados brutos, relatos, métricas derivadas e pontuação de participação.

##### 10.5 Regras técnicas e proteção de dados

- Reaproveitar `tenant_id`, `patient_id`, permissões, eventos e serviços existentes; não criar nova aplicação ou backend exclusivo para gamificação.
- Motor de pontos preferencialmente **determinístico, versionado e auditável**; a IA propõe missões e escreve mensagens, mas **não credita pontos livremente**.
- Registrar evento de origem, data, tipo de missão, pontos, regra aplicada, estado (pendente/confirmado/revertido) e motivo de estorno, sem replicar informações clínicas sensíveis no ledger de pontos.
- Aplicar deduplicação/idempotência por evento, limites de frequência e controles contra manipulação. Permitir correções auditadas.
- Garantir segregação por clínica/paciente, acesso restrito e respeito às preferências de comunicação; não criar ranking público de pacientes nem divulgar condições de saúde.
- Definir retenção, exportação, revisão e exclusão dos dados conforme base legal e obrigações aplicáveis; pontos não devem ser usados para negar serviços contratados ou atendimento médico.
- Pontuação não determina prioridade clínica, diagnóstico, elegibilidade assistencial ou preço de plano. Alertas clínicos usam protocolos próprios, não níveis do jogo.

##### 10.6 Critérios de aceite propostos

1. Paciente vê somente seus próprios pontos, nível e missões, com identidade visual da clínica correta.
2. Cinco níveis configuráveis por regra central; não há faixas de artes marciais, ranking clínico ou cópia de identidade concorrente.
3. Eventos duplicados não geram pontos duplicados; regras têm versão e rastreabilidade.
4. Leituras de dispositivo ou exames alterados não retiram pontos por resultado clínico; dados ausentes não são tratados como resultados normais.
5. IA pode propor missão, mas crédito de pontos exige evento e regra autorizados no servidor.
6. Paciente pode pausar gamificação e notificações; ausência de dispositivo não impede alternativas de participação.
7. Pontos de jornada não são confundidos com Índice VIVA. Índice VIVA numérico permanece inativo até validação específica.
8. Nenhum paciente, médico ou administrador de outra clínica acessa dados de evolução indevidamente.
9. Funcionalidades já existentes (telemedicina, prontuário, pagamentos, PWA, WhatsApp, autenticação) passam nos testes de regressão.

##### 10.7 Orientação de implementação ao Codex — documentação primeiro

1. Incorporar esta seção ao `PRD_Techmedicina.md` sem remover requisitos das versões 0.10–0.11.1.
2. Mapear componentes e eventos já existentes que podem alimentar a gamificação e identificar lacunas reais.
3. Apresentar proposta mínima de tabelas/serviços/telas e migrações, preservando a arquitetura atual e URLs White Label descritas na seção 9.
4. Marcar explicitamente **DEFINIDO, RECOMENDADO e PENDENTE**, especialmente nomenclatura dos cinco níveis, limiares, valores por missão e metodologia do Índice VIVA.
5. **Não alterar código, banco, DNS ou deploy nesta etapa sem autorização explícita. Não gerar Prompt Zero.**

#### 11. VITALIDADE + JORNADA + ESCUDOS — DECISÃO APROVADA EM 12/10/2026 (SUBSTITUI SEÇÕES 4 E 10 EM CASO DE CONFLITO)

##### 11.1 Nomes e fronteiras conceituais — DEFINIDO

- **VITALIDADE** substitui integralmente o nome provisório “Índice VIVA”. É um índice multidimensional de tendências de saúde/bem-estar em escala proposta 0–100, que pode subir ou descer. **A fórmula, os pesos, limiares e a alegação de validade científica estão PENDENTES de avaliação metodológica, clínica e regulatória**. Até aprovação, não exibir nota numérica real ou afirmar que o índice é validado.
- **JORNADA** substitui “Jornada dos Horizontes” como nome exibido ao paciente. É a mecânica gamificada de **adesão às metas individualmente aplicáveis**, independente da VITALIDADE, com pontos diários 0–100 e Escudo ativo determinado pelo desempenho recente.
- **ESCUDOS** são distintivos com arte própria. Cinco níveis iniciais: **Origem, Ritmo, Avanço, Equilíbrio, Plenitude**. O Super ADM cadastra, carrega, versiona, aprova, ordena, ativa/inativa e publica as artes e metadados dos Escudos no sistema. A clínica aplica o tema White Label sem alterar a lógica central. O histórico de Escudos conquistados é permanente conforme as políticas de retenção e direitos aplicáveis.
- Pontos da JORNADA não entram diretamente no cálculo da VITALIDADE. Um paciente pode ter alta adesão e indicadores desfavoráveis, ou vice-versa. **HRV** significa variabilidade da frequência cardíaca e é apenas um sinal fisiológico opcional, não o nome do índice geral.

##### 11.2 Fontes e equidade entre planos — DEFINIDO

- O catálogo de planos/entitlements determina **quais recursos e fontes estão disponíveis**, não um teto menor de pontuação. Paciente sem dispositivo pode atingir 100 na JORNADA e alcançar Plenitude; dispositivo não concede bônus automático por posse ou sincronização.
- Fontes manuais: hidratação, alimentação, qualidade/duração do sono, estado emocional, exames enviados ou resultados estruturados, adesão à medicação **quando prescrita**, treinos, academia, esportes e frequência semanal, tabagismo, álcool, sintomas, consultas e acompanhamento de protocolos.
- Fontes automáticas **somente quando tecnicamente suportadas e confiáveis**: pulseira (atividade/passos, sono, frequência cardíaca, eventualmente HRV); balança (peso e estimativas de composição corporal); outros dispositivos futuros (p.ex. anel). Não presumir que H59MAX, balanças ou anéis oferecem APIs/BLE, HRV ou qualidade clínica sem testes.
- Todos os dados **pertinentes** podem ser candidatos à avaliação, mas **não somar diretamente cada entrada**: consolidar por domínios, evitar dupla contagem de passos+treino e peso+IMC+bioimpedância, respeitar unidades, temporalidade, proveniência, precisão, outliers e consentimentos.
- Exames e dados fisiológicos não devem ser inferidos como normais quando ausentes. Exibir **cobertura/completude** e origem (manual, dispositivo, exame, profissional). Sem dados mínimos para cálculo confiável, mostrar **“avaliação parcial”** ou **“dados insuficientes”**, sem nota enganosa. Pacientes com planos distintos não devem receber comparação pública ou classificação discriminatória.
- Dados de autorrelato são válidos para participação e acompanhamento, com rótulo de autorrelato; não devem ser tratados como equivalentes a medição clínica confirmada. Coleta de álcool/tabaco deve ser não punitiva, confidencial e sem incentivo a consumo.

##### 11.3 VITALIDADE — desenho metodológico para validação (NÃO É FÓRMULA APROVADA)

- Domínios candidatos: **cardiometabólico** (pressão, glicemia, lipídios, peso e contexto), **atividade/capacidade física**, **sono/recuperação**, **hábitos/alimentação/hidratação/tabaco/álcool** e **bem-estar emocional**. Adesão à medicação, exames realizados e check-ins são prioritariamente medidas de processo/adesão e não evidência direta de melhora clínica.
- Pesos **30% cardiometabólico, 20% atividade, 20% sono, 20% hábitos e 10% bem-estar emocional** são apenas **hipótese de pesquisa**, NÃO regra de produção, NÃO comprovação científica. Pesos devem ser definidos após revisão bibliográfica, escolha de instrumentos e avaliação de especialistas; considerar populações, comorbidades, idade, acessibilidade e objetivos.
- Referências candidatas: _Life's Essential 8_ (AHA) para saúde cardiovascular, PSQI para sono, WHO-5 para bem-estar, instrumentos alimentares validados e diretrizes de atividade física. São **referências para estudo**, não autorização para afirmar que uma nova combinação é validada, nem para reproduzir questionários protegidos sem verificar licença.
- Especificar finalidade de uso, população-alvo, interpretação, pesos, normalização, limites, missingness, confiança, sensibilidade, variabilidade biológica, diferenças por perfil, testes de confiabilidade, validade e equidade, revisão médica, versionamento e eventual enquadramento de software como dispositivo médico. Antes disso, usar interface informativa sem escore clínico numérico.
- Uma alteração crítica de sinais ou sintomas gera fluxo clínico próprio, independente do escore agregado. Nunca usar VITALIDADE para diagnosticar, prescrever, negar serviço ou classificar urgência sem protocolo clínico aprovado.

##### 11.4 JORNADA — pontuação diária e metas aplicáveis — DEFINIDO / parâmetros RECOMENDADOS

- A JORNADA mede **cumprimento de metas personalizadas**, não gravidade da doença. **Pontuação diária normalizada de 0 a 100 = 100 × soma dos pesos de metas elegíveis cumpridas / soma dos pesos das metas elegíveis**, com tratamento explícito de metas parciais e validação de evidências; fórmula funcional **RECOMENDADA**, sujeita a testes e decisão final do Super ADM.
- Exemplos **não vinculantes** de pesos por missão: registrar água 10; alimentação 10; sono 15; check-in emocional 10; adesão a medicação prescrita 20; atividade física indicada 20; check-in Dr. IA 15. **Não publicar estes pesos como regra definitiva.** A meta é atribuída conforme plano, perfil, periodicidade e orientação profissional. Exercício 3x/semana não gera falta nos dias de descanso; ausência de prescrição elimina missão de medicação do denominador.
- Metas não aplicáveis são retiradas do denominador **por regra controlada e auditada**, nunca manipuláveis livremente pelo paciente. Se não houver metas elegíveis, registrar **dia não avaliável**, sem atribuir zero ou 100 arbitrariamente.
- Missões concluídas via PWA, WhatsApp ou dispositivo devem gerar evento idempotente; leitura automática pode comprovar uma meta elegível, **sem duplicar** registro manual. Pontos variam diariamente. Ausência de sincronização, internet ou dispositivo não significa não adesão: permitir alternativas, reconciliação e período de tolerância. Não premiar medição excessiva nem hábitos nocivos.
- Paciente pode pausar gamificação; metas e alertas devem respeitar preferência, acessibilidade, horário e situação clínica. Nenhuma pontuação restringe benefícios contratados.

##### 11.5 Escudo ativo, regressão e conquistas históricas — DEFINIDO / limiares RECOMENDADOS

- Escudo ativo calculado a partir de **média móvel dos últimos sete dias avaliáveis**, com política explícita para dias não avaliáveis, pausas e histórico insuficiente. Não preencher dias ausentes com zero; se amostra insuficiente, manter estado anterior ou exibir estado provisório, conforme regra a aprovar.
- Limiares **iniciais para teste, não definitivos**: Origem 0–29; Ritmo 30–54; Avanço 55–74; Equilíbrio 75–89; Plenitude 90–100.
- Promoção: ao alcançar o limiar do próximo Escudo segundo a média elegível, observada a regra de estabilidade aprovada. **Regressão:** após **três avaliações diárias consecutivas válidas** com média abaixo do limiar do Escudo ativo; não regredir por um único dia ruim. Regras de estabilidade, histórico mínimo e desempate são **RECOMENDADAS** para homologação.
- **Escudos já conquistados nunca desaparecem do histórico por regressão.** A pessoa pode exibir Escudo ativo inferior ao máximo histórico. Tela própria **“Meus Escudos”** no PWA apresenta arte, nome, estado atual/histórico, data e hora da conquista com fuso horário, pontos JORNADA, **VITALIDADE no instante da conquista se houver índice validado e calculável**, ou “indisponível/não calculada” — **jamais inventar valor**. Mostrar próximos Escudos bloqueados e critérios simples de progresso.
- Registrar eventos de conquista, promoção, regressão, reaquisição e correção com IDs estáveis, timestamp UTC + apresentação em fuso local, versão da regra, `tenant_id`, `patient_id`, escudo, pontuação JORNADA e referência a snapshot VITALIDADE quando existente; evitar duplicação de dados clínicos sensíveis no ledger de gamificação. Correções preservam trilha de auditoria.

##### 11.6 Cuidado adaptado e proteção contra punição injusta — DEFINIDO

- Se o paciente relata doença aguda, internação, cirurgia, acamamento, tratamento intenso ou limitação funcional, o Dr. IA deve oferecer **revisão contextual de metas**, respeitando orientações clínicas e fluxos de escalonamento quando necessário.
- Ajustar **missões elegíveis, frequência e esforço apropriado**, em vez de ocultamente diminuir o limiar do Escudo ou presumir que o paciente deixou de se cuidar. Repouso indicado, seguimento de orientações e atividades adaptadas podem ser metas válidas. Em internação, priorizar equipe assistencial e permitir pausa sem perda histórica.
- A IA não altera prescrição, intensidade de exercício clinicamente contraindicada nem parâmetros médicos de forma autônoma. Mudanças clínicas relevantes requerem protocolo autorizado ou avaliação do profissional responsável.
- Interface do paciente deve ser **simples e não estigmatizante**; não expor coeficientes matemáticos desnecessários, **mas explicar claramente que metas foram adaptadas, quais estão vigentes, o que afeta a pontuação e como contestar correções**. Não ocultar mudança material das regras.
- Pausa médica ou técnica e períodos não avaliáveis **não causam regressão automática**. Propor estado protegido/pausado com registro de motivo e controle de acesso; especificação operacional detalhada PENDENTE.

##### 11.7 Administração, White Label, telas e segurança — DEFINIDO

- Super ADM: **biblioteca central de Escudos** com upload de SVG/PNG/WebP permitido por política, verificação de tipo real, sanitização rigorosa de SVG (ou preferência por raster), limite de tamanho, armazenamento seguro, versões, pré-visualização, ordem, nome, descrição, critérios, estado de publicação, rollback e auditoria. Arte de Escudo é controlada pelo Super ADM; clínica não altera critérios nem substitui a arte oficial, apenas aplica seu tema e identidade White Label no restante da interface.
- PWA paciente, sob **URL própria por clínica** conforme seção 9: cartões separados VITALIDADE (quando validada) e JORNADA; Escudo ativo, tendência, próximas missões e Escudo seguinte; tela de histórico com conquistas e respectivas datas/horas e snapshot de VITALIDADE, inclusive após regressão.
- Painel médico da clínica: visualizar dados de origem, tendências, cobertura, contexto de adaptações e adesão, com separação inequívoca de dados clínicos e gamificação. Somente dados de pacientes autorizados. Super ADM não obtém acesso clínico irrestrito por gerenciar Escudos.
- Backend multi-tenant, RBAC, validação server-side, versionamento de regras, auditoria, idempotência, limites contra fraude e segregação de dados; reaproveitar módulos/rotas existentes. Não duplicar backend por clínica. Dados clínicos sensíveis seguem LGPD e controles de acesso do PRD principal.
- O Dr. IA pode **explicar tendências e propor missões**; o motor determinístico autoriza pontuação e alteração de Escudo. Não confundir alertas clínicos com regressão de jogo.

##### 11.8 Critérios mínimos de aceite — DEFINIDO

1. Paciente só com app, sem dispositivo ou exame, consegue participar integralmente da JORNADA, atingir 100 e alcançar Plenitude com metas aplicáveis; VITALIDADE informa cobertura parcial ou insuficiência quando necessário.
2. Planos com pulseira e/ou balança usam fontes extras sem duplicar eventos, dar vantagem automática por hardware ou presumir capacidades não homologadas.
3. Medicação só é meta se prescrita; descanso, esporte semanal e restrições médicas são respeitados.
4. VITALIDADE e JORNADA são exibidas separadamente; índice clínico numérico permanece indisponível até validação formal.
5. Média móvel de sete dias e regra de três avaliações consecutivas para regressão são testáveis; dia sem dados e pausa protegida não equivalem a fracasso.
6. Tela Meus Escudos mantém conquistas antigas mesmo após regressão e mostra data/hora, pontos da JORNADA e snapshot de VITALIDADE **somente se disponível**.
7. Super ADM cadastra/publica artes dos Escudos com segurança, versionamento e auditoria; clínicas não conseguem alterar regras globais.
8. Dr. IA adapta missões a situações de doença e tratamento sem prometer autonomia clínica; mudanças e explicações são auditáveis.
9. Sem vazamento entre clínicas, sem regressões de autenticação, telemedicina, prontuário, pagamentos, domínios próprios e PWA.

##### 11.9 Diretriz ao Codex — DOCUMENTAÇÃO APENAS

1. Ler `AGENTS.md`, PRD vigente, decisões e código existente; incorporar esta seção como **substituição lógica** das terminologias “Índice VIVA” e “Jornada dos Horizontes”, preservando histórico de versões e demais requisitos anteriores.
2. Documentar explicitamente o que já existe, parcialmente existe ou falta: cadastro de metas, fontes manuais, integrações de equipamentos, histórico, gamificação, biblioteca de artes e telas PWA.
3. Propor plano incremental de menor impacto, migrações futuras, dependências, testes, riscos e rollback, sem reconstruir o projeto e sem duplicar estruturas já existentes.
4. **Não alterar código-fonte, banco, migrações, deploy ou DNS nesta etapa sem autorização expressa. Não gerar Prompt Zero.**
5. Manter a distinção **DEFINIDO** (identidade, separação, proteção, histórico, gestão central), **RECOMENDADO** (normalização, média e limiares operacionais) e **PENDENTE** (algoritmo VITALIDADE validado, parâmetros definitivos, dispositivos homologados, condições clínicas específicas).

## 9. Loja do Super ADM e loja da clínica

### 9.1 Catálogo central — DEFINIDO

- Super ADM possui módulo Loja para cadastrar produtos e serviços.
- Define preço-base e libera itens para clínicas disponibilizarem aos seus clientes.
- Clínica pode selecionar os itens liberados e acrescentar seu lucro ao preço-base.

PENDENTE: liberação global ou por clínica, categorias, estoque, variantes, imagens, descrição, entrega, disponibilidade e permissões de edição dos itens centrais.

### 9.2 Catálogo e venda da clínica — DEFINIDO

- ADM da clínica pode disponibilizar produtos próprios.
- Pode oferecer produtos/serviços liberados pelo Super ADM.
- Pode aplicar acréscimo sobre o preço-base (markup) e/ou receber comissão, conforme modelo comercial a definir.
- Cliente acessa a loja no aplicativo da clínica.

PENDENTE: se o ganho sobre item central é a diferença entre preço-base e preço final, uma comissão configurada ou a combinação explícita dos dois. Não presumir acumulação das remunerações.

Exemplo exclusivamente ilustrativo: base R$100 e preço final R$130 geram diferença bruta de R$30. Isso é acréscimo de 30% sobre a base e margem bruta de aproximadamente 23,08% sobre a venda, antes de custos. Nenhuma taxa, valor ou fórmula comercial foi aprovada pelo usuário.

### 9.3 Operação comercial — PENDENTE

Definir quem vende e emite o documento fiscal, recebe o pagamento, entrega e atende o comprador; meios de pagamento; taxa de processamento; comissão e repasse; responsabilidade por frete, estoque e serviços; cancelamentos, devoluções, estornos e disputas; preço-base alterado e efeito em itens já publicados/pedidos; regras de desconto; devolução da comissão em venda estornada.

RECOMENDADO: separar produto central e produto próprio, preservar autoria/fornecedor, manter preço e condições contratadas no pedido e registrar pedidos, pagamentos e remunerações com trilha de auditoria. Uma clínica não consulta pedidos ou resultados comerciais de outra.

RECOMENDADO: explicações clínicas da IA não são influenciadas pela comissão ou margem dos produtos. Definir os tipos de produto permitidos; não presumir comercialização de medicamentos ou outros itens regulados.

#### 6. Regras para suplementos — DEFINIDO / IMPLEMENTAÇÃO PENDENTE

Produtos físicos podem ter marca PlugPix ou marca própria da clínica. O catálogo comercial deve separar produto, marca, fabricante responsável, composição, lote, validade, disponibilidade, preço de fornecimento, preço de venda, logística e política de devolução. Não pressupor que toda fórmula é suplemento regularizado nem que o Dr. IA pode prescrevê-la. Aplicar regras sanitárias, publicidade, contraindicações, interações e avaliação profissional quando necessária.

## 10. Integração dos módulos e notificações — RECOMENDADO

- Dados vinculados ao paciente e clínica, com origem, momento do evento e do recebimento; separar arquivo original, registro do paciente, extração da IA, interpretação e registro profissional.
- Processamento de documentos/fotos indica andamento, sucesso ou falha e evita duplicar históricos/lembretes em tentativas repetidas.
- Ao corrigir uma extração ou registro, atualizar gráficos/índices dependentes sem alterar o arquivo original ou evoluções médicas definitivas.
- Preferências de notificações por paciente e módulo, com fuso e horários de silêncio; mensagens em tela bloqueada evitam detalhes clínicos sensíveis por padrão.
- Definir canais, permissão do sistema operacional e comportamento com aplicativo fechado ou dispositivo sem conexão. Lembrete configurado, envio, recebimento e confirmação são eventos distintos; não prometer entrega garantida.
- Aplicativo paciente expõe os dados próprios autorizados, sem permitir consulta a dados de outros pacientes; administração comercial não ganha acesso clínico por gerir loja/benefícios.
- Definir o mapa de dados visíveis aos médicos, IA Médica, agente de suporte e administradores. Suporte não herda autorização médica.

## 11. Critérios de aceite propostos — aplicativo e loja

1. Paciente acessa apenas seus dados no ambiente da clínica; tentativa de acesso a outro paciente ou clínica é recusada no servidor e nos anexos.
2. Arquivo de exame original é preservado; sua extração, interpretação e histórico são rastreáveis. Falhas de leitura não geram resultados inventados.
3. Testes clínicos e de limites da IA verificam ausência de prescrição, recomendação de novos medicamentos e alteração/suspensão de tratamento. Resultado alterado segue o protocolo de encaminhamento aprovado.
4. Dados extraídos da receita precisam de confirmação conforme fluxo a definir. Instrução ambígua/ilegível impede ativação do lembrete correspondente até esclarecimento; não se cria dose ou frequência por suposição.
5. Hidratação apresenta meta, registros e gráficos nos quatro períodos solicitados; ausência de registro é tratada como desconhecida.
6. Calendário de medicamentos respeita prescrição confirmada, fuso e duração definidos; notificações e ingestão declarada ficam diferenciadas.
7. Foto de alimentação gera identificação corrigível e estimativas nutricionais identificadas como tais; diário, semana e mês refletem os registros disponíveis.
8. Treino mostra dia/semana, séries, repetições, carga, evolução de carga, sessões previstas/realizadas e duração conforme regras consolidadas.
9. Hábitos contabilizam pontos e ações pelas regras aprovadas; índices integrados revelam método e cobertura dos dados, sem prometer validação clínica inexistente.
10. Benefícios mostram a rede de 32 áreas, telemedicina 24h, clube e canais da clínica conforme a integração/contratação aprovada.
11. IA Médica, médico humano e suporte são identificados e seus dados/permissões separados.
12. Super ADM cadastra/libera item com base; clínica seleciona, configura seu ganho e publica. Venda registra condições e calcula remuneração conforme fórmula finalmente aprovada, sem duplicar comissão.
13. Produtos próprios, centrais e pedidos permanecem vinculados à clínica/fornecedor corretos; alterações futuras de preço não reescrevem pedidos existentes.
14. Reprocessamento de documento/foto, duplicidade de retorno de pagamento e estorno não duplicam registro, cobrança ou remuneração, conforme mecanismos a definir.

Referências técnicas consultadas para orientar recomendações, sem presumir validação/conformidade concluída:

- OMS, riscos de respostas falsas/incompletas e governança da IA em saúde: https://www.who.int/news/item/18-01-2024-who-releases-ai-ethics-and-governance-guidance-for-large-multi-modal-models
- Anvisa, perguntas e respostas de software como dispositivo médico, incluindo distinção entre comunicação em telemedicina e finalidade diagnóstica: https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2022/software-como-dispositivo-medico-perguntas-e-respostas/

## 12. Super ADM — gestão global e visão da clínica

### 12.1 Clínicas e acesso administrativo — DEFINIDO

- Super ADM visualiza todas as clínicas.
- Ao selecionar uma clínica, pode entrar no ambiente e ter a visão do ADM daquela clínica.
- Mantém visão global e visão individual por clínica.

RECOMENDADO: modo explícito de administração da clínica, com identificação visível da clínica selecionada e botão de retorno ao painel global. Manter a identidade real do Super ADM na sessão e auditoria; não usar a senha nem fingir ser a conta de um administrador local. Toda ação verifica no servidor a clínica alvo.

Essa visão é administrativa: não concede, por si só, acesso ao prontuário, exames ou conversas clínicas. Preserva a exclusividade do acesso profissional médico definida anteriormente. Se o Super ADM também for médico, o acesso clínico depende de perfil e vínculo médico próprios.

PENDENTE: se o modo da clínica permite todas as alterações administrativas ou somente parte delas, limites das ações e necessidade de justificativa em operações específicas.

### 12.2 Médicos, cadastro e vínculos — DEFINIDO

- Ver todos os médicos de uma clínica ou todos os médicos de todas as clínicas.
- Atribuir um médico a uma nova clínica.
- Editar o cadastro do médico.
- Inativar o médico.

RECOMENDADO: identidade profissional única com vínculos separados por clínica. Vincular a uma nova clínica não transfere prontuários nem histórico de pacientes entre clínicas.

RECOMENDADO: distinguir inativação global da conta profissional e inativação de apenas um vínculo com uma clínica. A inativação bloqueia novos acessos conforme seu alcance, preserva autoria, registros definitivos e histórico. Alterar o cadastro do profissional não reescreve os dados de autoria armazenados nas evoluções antigas.

PENDENTE: alcance padrão da inativação, permissões do ADM da clínica sobre médicos, validação do cadastro/CRM, quem aprova vínculos e tratamento de consultas futuras, disponibilidade e sessões já abertas quando ocorrer inativação.

### 12.3 Clientes, uso, agenda e pagamentos — DEFINIDO

Super ADM vê os clientes de uma clínica e uma tabela global de clientes de todas as clínicas, organizada com:

- Clínica à qual o cliente pertence.
- Médicos pelos quais já foi atendido.
- Quantidade de vezes que acessou telemedicina 24h.
- Quantidade de vezes que acessou atendimento agendado.
- Agenda atual do cliente.
- Se está online naquele momento e quando esteve online pela última vez.
- Pagamentos, histórico de pagamentos e pendências.

RECOMENDADO: distinguir acesso/abertura do serviço, pedido de atendimento, agendamento e consulta realizada. Mostrar contadores identificados; não contar uma abertura de página como consulta concluída. Guardar identificadores e origem dos eventos, evitando duplicidade de retornos de integração.

RECOMENDADO: presença online derivada de atividade/sinal recente de sessão, com janela de tempo definida. Exibir última atividade e disponibilidade da informação; não tratar ausência de sinal como prova exata de ausência do usuário.

RECOMENDADO: permitir filtros por clínica, médico, período, situação financeira e presença. Na tabela global, dados assistenciais são metadados administrativos de uso/agenda, sem revelar texto clínico. Se uma pessoa tiver vínculos com mais de uma clínica, preservar o contexto de cada vínculo.

PENDENTE: definição de “acessou”, indicadores disponíveis na integração 24h/agendada, período dos contadores, fuso/janela de presença e alcance de “histórico” além do financeiro. Não presumir acesso a diagnósticos ou conteúdo do prontuário.

### 12.4 Vidas e faturamento mensal da clínica — DEFINIDO

- Uma vida representa uma pessoa.
- Super ADM acompanha quantas vidas a clínica possui.
- Sistema identifica as vidas que estiveram ativas no período de um mês.
- Vida ativa para cobrança é a pessoa com serviço habilitado no sistema no período, independentemente de login, presença online, consulta ou uso de qualquer recurso. O usuário confirmou que o fato gerador é a habilitação.
- A partir da apuração, sistema emite a fatura para a clínica.
- Existem preços configuráveis para vida/titular e dependente.

RECOMENDADO: cada dependente é uma pessoa/vida, com vínculo ao titular e regra de preço própria. Contabilizar a pessoa uma vez na clínica por regra/período de cobrança, sem duplicar por sessões, múltiplos serviços ou troca de titular/dependente. Identificação e deduplicação precisam considerar menores e pessoas sem CPF informado.

DEFINIDO: a cobrança por vida considera a habilitação no sistema, e não a utilização. Eventos de habilitação e desabilitação devem permitir apurar os períodos ativos; ausência de uso não isenta uma vida habilitada de cobrança.

PENDENTE: cobrança integral de quem teve qualquer dia ativo no mês ou proporcional por dias; mês civil ou ciclo contratual; data de corte; vida recém-ativada, reativada, cancelada ou transferida; quantidade contratada/mínima e faixas de volume; regra para dependentes; inadimplência; múltiplos planos/módulos; mesma pessoa em clínicas diferentes.

RECOMENDADO: conservar eventos de ativação/inativação e emitir demonstrativo por competência com pessoas consideradas, categoria, períodos ativos, preços aplicados e totais. Fechamento usa regras e preços vigentes daquele período, sem recalcular faturas antigas por alteração posterior do plano.

RECOMENDADO: emissão repetida da mesma competência não gera duplicidade; ajustes posteriores têm registro próprio. Regras de emissão fiscal e cobrança permanecem pendentes.

## 13. Planos comerciais e configuração dos serviços

### 13.1 Contrato de uso da clínica com a PlugPix — DEFINIDO

Super ADM cria o plano de uso da clínica, configurando:

- Valor do setup de implementação.
- Se existe mensalidade e seu valor.
- Se há cobrança por volume de vidas.
- Quantidade de vidas.
- Preço de cada vida/titular e de cada dependente.

PENDENTE: modelos exclusivos ou acumuláveis (mensalidade mais vidas, por exemplo), franquia/mínimo, faixas de preço, prazo e parcelamento do setup, vencimento, vigência de alterações, fidelidade do contrato da clínica, tributos/taxas e consequências de atraso.

RECOMENDADO: distinguir valores únicos e recorrentes. Cada contrato guarda a versão das condições aceitas; mudança no catálogo não altera silenciosamente contratos existentes.

### 13.2 Catálogo-base de telemedicina e venda pela clínica — DEFINIDO

- Super ADM cria planos-base de telemedicina 24h e agendada.
- Clínica aplica seu preço e vende os planos aos clientes.
- No escopo descrito pelo usuário como Telemedicina 2.0, planos podem habilitar/desabilitar:
  - Atendimento 24h/clínico geral.
  - Conjunto das 32 especialidades/áreas médicas.
  - Nutrição.
  - Psicologia.
  - Educador físico.
  - Atendimento presencial com concierge.
- Configurar valor de coparticipação, carência e fidelidade para todos os itens.

RECOMENDADO: representar serviços separadamente, com preço-base, disponibilidade, coparticipação, carência e fidelidade por item; permitir padrões no plano com exceções explícitas por serviço. Benefícios e acesso no aplicativo refletem a contratação efetiva do cliente, além da liberação para a clínica.

PENDENTE: composição exata e lista das 32 áreas. Nutrição/psicologia já foram descritas como incluídas entre as 32 e agora como opções separadas; definir agrupamento e contagem sem cobrar ou contar o mesmo serviço duas vezes. Educador físico possui acesso profissional a especificar, sem equivalência automática ao perfil Médico.

PENDENTE: distinguir “atendimento 24h” e “clínico geral” se forem opções independentes. Não publicar uma combinação que prometa 24h sem serviço correspondente.

PENDENTE: preço-base e regra de remuneração por serviço/plano; limites de consultas, dependentes, recorrência de pagamento, fornecedor do presencial/concierge, utilização da coparticipação, início da carência, unidade dos prazos, eventos de fidelidade/cancelamento e coparticipação variável por item.

PENDENTE: nomenclatura comercial entre 2.0/4.0 para os itens presenciais. Preservar o escopo solicitado para 2.0 nesta conversa sem substituir silenciosamente pelo catálogo histórico de outra oferta.

### 13.3 Pulseira inteligente — plano-base — DEFINIDO

Super ADM configura planos-base com:

- Preço-base de ativação.
- Preço-base de mensalidade.
- Com ou sem médico.
- Com ou sem IA.
- Com ou sem fidelidade.

RECOMENDADO: explicar, no plano, quais funções ficam disponíveis em cada combinação. Sem IA pode manter os recursos de registro/visualização contratados, mas não prometer interpretação ou assistência automática. Sem médico não prometer acompanhamento médico incluído. Isso não decide automaticamente o acesso a outros serviços de telemedicina contratados separadamente.

PENDENTE: o que a ativação inclui (serviço, dispositivo físico, pareamento ou outro), aquisição/entrega/reposição da pulseira, quantidade e modalidade de atendimentos no plano com médico, recursos do plano sem IA, prazo de fidelidade, preço final aplicado pela clínica e tratamento de dependentes.

### 13.4 Três camadas comerciais — RECOMENDADO

1. Contrato da clínica com a PlugPix: setup, mensalidade e cobrança por vidas.
2. Catálogo-base: produtos/serviços/planos disponibilizados pelo Super ADM à clínica.
3. Oferta ao paciente: seleção de serviços pela clínica e preço final vendido ao cliente.

Não presumir que cobrança de vidas para a clínica seja o mesmo valor ou fato gerador da cobrança ao paciente. O modelo de comissão/acréscimo da loja continua pendente; não estender automaticamente essa fórmula a todo plano sem definição.

RECOMENDADO: autorização do recurso depende tanto da habilitação na clínica quanto da contratação do paciente e condições do serviço. A IA respeita a disponibilidade comercial sem alterar decisões clínicas em razão da margem.

#### Complemento — catálogo central e condições comerciais (adendo §1)

#### 1. Catálogo central de componentes comercializáveis — DEFINIDO

O Super ADM gerencia um **catálogo de itens-base independentes**, denominados componentes/ingredientes comerciais, com preço de fornecimento e regras próprias. Cada clínica autorizada poderá comercializá-los isoladamente (quando permitido) ou combiná-los em pacotes e planos de sua marca, com nome, preço final, descrição e condições comerciais próprias, respeitando benefícios e restrições centrais. **Não limitar a clínica a três planos**: os três níveis de oferta ao consumidor são estratégia inicial da PlugPix, não limite estrutural para o número de planos das clínicas.

##### 1.1 Componentes iniciais

| Código comercial | Componente e escopo                                                                                                                       | Regra / observação                                                                                                                                                                                                                                                               |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TM-2             | **Telemedicina 2.0:** pronto atendimento online 24h com clínico geral ou pediatra                                                         | Distinguir atendimento 24h de consultas agendadas; especificar elegibilidade, canais, limites e dependentes no contrato                                                                                                                                                          |
| TM-3             | **Telemedicina 3.0:** pronto atendimento 24h **mais** consultas agendadas em até 32 especialidades/áreas previstas no catálogo contratado | Relação exata das 32 especialidades, limites e condições ainda requer validação; não presumir consultas ilimitadas                                                                                                                                                               |
| TM-4             | **Telemedicina 4.0:** concierge para agendamento de atendimento presencial                                                                | **Carência de 90 dias e fidelidade de 12 meses** como parâmetros comerciais iniciais; quantidade anual de consultas mencionada como “3, 4 ou 4” pelo proprietário: **PENDENTE de confirmação**, sem corrigir por suposição; esclarecer se TM-4 é complemento ou inclui TM-2/TM-3 |
| HW-PULSE         | Pulseira inteligente                                                                                                                      | Venda/cessão do hardware, ativação, reposição, suporte e vínculo com paciente definidos separadamente                                                                                                                                                                            |
| HW-SCALE         | Balança de bioimpedância                                                                                                                  | Integração técnica e métricas dependem do modelo e da validação BLE/API                                                                                                                                                                                                          |
| HW-RING          | Anel inteligente                                                                                                                          | Integração técnica e métricas dependem do modelo e da validação BLE/API                                                                                                                                                                                                          |
| AI-CARE          | Assistente de saúde IA proativa                                                                                                           | Motor central PlugPix; identidade White Label por clínica; acesso condicionado a autorização, contrato e consentimento                                                                                                                                                           |
| PROTOCOL         | Protocolos de acompanhamento médico                                                                                                       | Catálogo de protocolos por nicho, com profissionais, etapas, exames, acompanhamento e regras próprias                                                                                                                                                                            |
| SUPPLEMENT       | Suplementos                                                                                                                               | Marca PlugPix ou marca própria da clínica, com SKU, composição, lote, validade, estoque/logística, preço e regras de rotulagem e publicidade aplicáveis                                                                                                                          |

**Combinações comerciais exemplificadas pelo proprietário:** Pulseira + IA + TM-2/TM-3/TM-4; Balança + IA + TM-2/TM-3/TM-4; Anel + IA + TM-2/TM-3/TM-4. O catálogo deve permitir combinações sem exigir a criação de um módulo de software diferente para cada pacote. Cada item terá condições próprias de habilitação, quantidade, recorrência, carência, fidelidade, coparticipação, prazo e elegibilidade, quando aplicáveis.

##### 1.2 Modelagem comercial recomendada

- Catálogo-base com identificador estável, categoria, descrição, custo/preço-base, moeda, vigência, tipo (serviço recorrente, consulta, dispositivo, produto físico, protocolo), módulos exigidos e estado ativo/inativo.
- Tabela de disponibilidade do componente por clínica, versionamento de condições e preço de fornecimento; Super ADM define elegibilidade e restrições.
- Construtor de produtos e planos da clínica com composição N:N, quantidade, periodicidade, preço de venda, custo previsto, margem estimada, vigência e versão publicada.
- Distinguir **contrato PlugPix↔clínica**, **catálogo PlugPix**, **oferta clínica↔consumidor**, **assinatura do paciente** e **dispositivo físico**; não misturar a cobrança por vida habilitada já definida no PRD com venda de hardware, consulta avulsa ou suplemento.
- Ao vender, congelar versão e condições da oferta; alterações futuras não modificarão retroativamente contratos, faturas e benefícios adquiridos.
- Entitlements/autorização do paciente são calculados pela interseção entre módulo liberado à clínica, item contratado, elegibilidade, carência e estado do serviço; validação no servidor.
- Os três planos de referência ao consumidor podem ser templates opcionais, editáveis pela clínica; não fixar preços ou composições até decisão comercial.

#### Divergência comercial preservada

O vocabulário anterior 2.0/4.0 não será renomeado automaticamente. O adendo distingue TM-2, TM-3 e TM-4; confirmar correspondência antes de codificar. TM-4 usa carência inicial de 90 dias e fidelidade de 12 meses, mas quantidade anual "3, 4 ou 4" e inclusão de TM-2/TM-3 seguem pendentes. Não presumir ilimitados nem inventar as 32 especialidades.

## 14. Critérios de aceite propostos — Super ADM e planos

1. Super ADM lista clínicas e seleciona uma visão administrativa; identidade do operador e clínica alvo permanecem explícitas e auditáveis.
2. Visão administrativa não libera leitura de prontuário/exames; controles de acesso continuam aplicados pelo servidor.
3. Listas global/por clínica de médicos e pacientes respeitam filtros e mostram vínculos corretos; ADM local não obtém alcance global.
4. Atribuir médico a nova clínica não copia prontuários ou permite acesso cruzado. Inativação aplica seu alcance e mantém registros históricos, conforme regra consolidada.
5. Tabela de clientes apresenta clínica, médicos que atenderam, contadores identificados de uso 24h/agendado, agenda, presença recente e financeiro. Ausência de evento de integração não é apresentada como certeza de zero uso.
6. Contagem de vidas representa pessoas habilitadas por clínica/período, independentemente de utilização; titular/dependente têm preços e classificação rastreáveis. Uma vida habilitada sem login ou consulta continua incluída na apuração; acessos repetidos não geram vidas adicionais.
7. Fatura da clínica é explicável por demonstrativo e versão do contrato; não duplica em repetição de emissão e mantém preços históricos.
8. Setup, mensalidade e cobrança por vidas são calculados conforme combinações aprovadas, sem somar componentes por suposição.
9. Plano-base permite configurar os serviços e coparticipação/carência/fidelidade por item; interface e servidor respeitam as condições no acesso do cliente.
10. Agendamento/benefício não é liberado por simples visibilidade do botão quando o serviço estiver indisponível no contrato.
11. Combinações de pulseira com/sem médico, IA e fidelidade respeitam os recursos incluídos e os valores configurados.
12. Alteração de preço/plano não muda retrospectivamente faturas, vendas ou condições contratuais sem fluxo definido de alteração.

## 15. Blog central e blog no aplicativo — DEFINIDO

- Super ADM possui módulo Blog e disponibiliza conteúdos neutros, reutilizáveis por clínicas com marca própria.
- Conteúdo pode conter imagem e texto, vídeo ou áudio de podcast.
- Clínica escolhe os conteúdos que deseja disponibilizar aos clientes.
- Aplicativo do cliente possui módulo Blog para consumir os conteúdos publicados pela clínica.

RECOMENDADO: separar disponibilização central de publicação pela clínica; item no catálogo central não aparece automaticamente em todo aplicativo. Conteúdo neutro não inclui marca da clínica de origem nem dados de pacientes. Manter autoria, referências e licenças quando exigidas.

RECOMENDADO: título, resumo, capa, categoria, tipo de mídia, conteúdo, estado editorial, data e versão. Exibir os estados de rascunho, publicado e retirado; validar mídia e acessibilidade. Atualização de conteúdo central deve ter regra explícita para publicações já selecionadas.

PENDENTE: definição de neutralidade, revisão editorial/clínica, hospedagem e formatos/tamanhos das mídias, publicação agendada, busca/categorias, métricas de consumo, efeitos de retirada central e possibilidade de conteúdo próprio/adaptação pela clínica. Não foi solicitado acesso do paciente à Academy.

## 16. Academy para clínicas — DEFINIDO

- Super ADM possui módulo Academy para disponibilizar vídeos e treinamentos.
- Finalidade: ensinar a clínica a utilizar a plataforma e vender seus produtos/serviços.

RECOMENDADO: organizar cursos, aulas, materiais e progresso do usuário, com diferenciação entre capacitação operacional e comercial.

PENDENTE: perfis da clínica com acesso (ADM, equipe comercial, profissionais), estrutura de cursos, acompanhamento de conclusão, materiais adicionais e eventual certificação. Academy não entra automaticamente no aplicativo do paciente.

## 17. Indique e Ganhe

### 17.1 Configuração da clínica — DEFINIDO

Clínica pode ativar/desativar o programa para todos os clientes ou somente clientes selecionados e definir:

- Valor pago pela indicação.
- Quantidade de indicações permitidas.
- Prazo de validade.
- Forma de recompensa: dinheiro ou desconto na mensalidade.

PENDENTE: quantidade por cliente/período/campanha ou global; validade da campanha, link, indicação ou crédito; planos/produtos elegíveis; valor por indicação ou outra base; condição de qualificação; quando crédito é liberado; mudança das regras e clientes já participantes.

### 17.2 Aplicativo do cliente — DEFINIDO

- Quando ativado e autorizado para o cliente, o módulo aparece no aplicativo.
- Mostra quanto já ganhou, saldo, histórico e lista de indicados.
- Desativação/inelegibilidade bloqueia o programa no servidor, não somente oculta o menu.

RECOMENDADO: distinguir saldo em análise, disponível, usado/pago e estornado. Gerar link/código individual de indicação, registrar origem e vincular a regra vigente na conversão. Mostrar ao indicador apenas identificação mínima e status da indicação; não expor dados clínicos ou situação financeira detalhada do indicado.

RECOMENDADO: autorreferência, cadastros duplicados e reprocessamentos não geram recompensa múltipla. Definir restrições para indicação de dependentes/pessoas já cadastradas.

RECOMENDADO: crédito condicionado ao evento aprovado (por exemplo, primeiro pagamento confirmado), sem presumir esta condição como decisão do usuário. Estorno/cancelamento trata o crédito por regras explícitas.

PENDENTE: fluxo e dados para pagamento em dinheiro, solicitação/aprovação de saque, valor mínimo, prazo, descontos parciais ou saldo excedente, impacto da desativação sobre créditos já adquiridos e validade do crédito. Pagamento automático em dinheiro não foi definido.

## 18. Dependentes e plano familiar — DEFINIDO

- Aplicativo tem módulo Dependentes.
- Titular agrega e cadastra dependentes que recebem os benefícios do seu plano dentro do mesmo pagamento.
- Cliente possui um plano ativo por vez, podendo ampliar benefícios por upgrade.

RECOMENDADO: dependentes têm identificação própria, vínculo ao titular e habilitação individual. Um pagamento familiar pode reunir várias vidas; cada pessoa habilitada é contada segundo a regra de faturamento da clínica, inclusive quando não utiliza os serviços.

RECOMENDADO: relação financeira com o titular não concede automaticamente leitura dos dados clínicos de um dependente adulto. Definir acesso próprio e representação legal de menores/incapazes. Não misturar históricos individuais.

PENDENTE: número de dependentes por plano, critérios de vínculo/idade, documentação, preços adicionais/inclusos, login próprio, direitos do responsável, alteração de titular, remoção e efeito de suspensão/cancelamento/upgrade sobre os dependentes.

## 19. Financeiro do cliente, inadimplência e plano ativo

### 19.1 Financeiro no aplicativo — DEFINIDO

- Cliente consulta fatura do mês e histórico de cobranças.
- Pagamento familiar reúne o titular e dependentes conforme o plano.
- Cliente inadimplente, ao entrar, acessa apenas o módulo Financeiro.
- Demais módulos ficam automaticamente desabilitados até que o pagamento seja realizado.

RECOMENDADO: financeiro mostra cobranças, vencimentos, estados, itens, valores, pagamentos/créditos e meios disponíveis de regularização. Aplicar bloqueio no servidor e em sessões já existentes quando a condição mudar; não limitar a proteção a esconder menus.

RECOMENDADO: estados distintos para regular, vencido, suspenso, pagamento em processamento e regularizado. Pagamento confirmado pelo servidor integra a regra de desbloqueio; comprovante enviado, clique em “paguei” ou retorno do navegador não são confirmação suficiente.

RECOMENDADO: bloqueio preserva registros e prontuários; não apaga dados nem faz a IA recomendar suspensão de tratamento. Definir fluxo próprio para direitos de acesso/cópia dos dados, ainda que os módulos comerciais estejam bloqueados.

PENDENTE: vencimento versus prazo de tolerância, quantidade/valor de parcelas em aberto que bloqueia, pagamento parcial, crédito de indicação, alcance sobre dependentes, estorno posterior e funcionamento quando a integração de cobrança estiver indisponível.

PENDENTE: relação entre bloqueio comercial do paciente e desabilitação da vida para faturamento da clínica. Não considerar que inadimplência, por si só, encerra automaticamente o período de vida habilitada sem regra aprovada.

### 19.2 Um plano ativo e upgrade — DEFINIDO

- Cada cliente possui somente um plano ativo por vez.
- Pode fazer upgrade para outro plano com mais benefícios.
- Acesso aos módulos/benefícios depende dos itens efetivamente contratados nesse plano.

RECOMENDADO: plano novo só substitui o anterior após as condições aprovadas da mudança; transição atômica evita dois planos ativos e preserva o histórico. Compra isolada de produto da loja não cria automaticamente segundo plano.

PENDENTE: vigência imediata ou próxima competência, cobrança de diferença/proporcionalidade, carências/fidelidade preservadas ou novas, saldo/créditos, tratamento de dependentes, plano inadimplente e downgrade, que não foi solicitado neste bloco.

## 20. Planos & Produtos do ADM da clínica — DEFINIDO

- Clínica monta seus próprios planos selecionando itens-base disponibilizados pelo Super ADM para ela.
- Pode criar diversos planos e configurar seu preço final.
- Sistema libera ao cliente somente os recursos/benefícios incluídos no plano contratado e com condições válidas.
- ADM cria produtos/planos e atribui a oferta aos vendedores que selecionar.

RECOMENDADO: catálogo da clínica conserva vínculo/versionamento dos itens-base e seus limites; não permite adicionar benefício central que não foi liberado. Produtos próprios seguem o fluxo da loja já definido. Definir disponibilidade por plano, contrato, clínica e usuário no servidor.

PENDENTE: campos editáveis pela clínica, preços mínimos/limites de alteração, atribuição direta a diretores/coordenadores, mudanças nos planos já vendidos e reflexos em carência, fidelidade, coparticipação, comissões e dependentes.

#### Complemento — composição das ofertas (adendo §1)

DEFINIDO: permitir número livre de planos por clínica, cada um com nome, descrição, preço final e condições próprias, respeitando restrições centrais. Três níveis ao consumidor são estratégia inicial, não limite estrutural. RECOMENDADO: composição N:N versionada, moeda/vigência, custos e margem estimada; congelar condições na venda e validar interseção de módulo liberado, contratação, elegibilidade, carência e estado do serviço no servidor. Contrato PlugPix–clínica, catálogo, oferta, assinatura do paciente e hardware permanecem entidades distintas.

## 21. CRM de vendas e agente de IA

### 21.1 Funis e leads — DEFINIDO

- ADM da clínica possui CRM de vendas com quadro de etapas (Kanban).
- Pode criar funis de venda.
- Tem agente de IA integrado ao WhatsApp da clínica para vendas e gestão de contatos comerciais (leads).
- Agente usa integração OpenAI específica por clínica.

RECOMENDADO: contatos, origem, responsável, funil/etapa, histórico de interação e relação com eventual venda/cliente. Separar lead, comprador e paciente; registrar a conversão sem duplicar identidades. Agente pode qualificar e auxiliar a venda conforme regras, produtos, preços e permissões vigentes.

RECOMENDADO: passagem clara para atendimento humano e identificação de quem responde. Agente comercial não recebe autorização clínica da IA Médica nem consulta prontuários automaticamente.

PENDENTE: etapas, campos, distribuição de leads, ações automáticas permitidas, mensagens iniciadas pela clínica, horários, consentimentos/informações, transferência ao humano e integração da atribuição de leads com a atribuição de comissões. Encaminhar planos/produtos não autoriza alterar preço ou promessa clínica por inferência.

## 22. Integrações por clínica — DEFINIDO

- Cada clínica possui módulo Integrações.
- Integrações iniciais: Asaas, OpenAI e API de WhatsApp.
- Estrutura permite outras integrações a especificar.
- A chave/token OpenAI utilizada pelo agente é específica da clínica.

RECOMENDADO: credenciais separadas por clínica, armazenadas com proteção no servidor, sem exposição no aplicativo, código-fonte ou registros comuns. Tela permite configurar, testar estado, substituir/revogar e ver falhas sem revelar a chave completa.

RECOMENDADO: uso, custos/limites e erros atribuídos à clínica correta. Em caso de falha, não usar silenciosamente a chave de outra clínica. Permissões de alteração e ação do Super ADM são auditadas.

RECOMENDADO para Asaas: eventos de pagamento autenticados, persistidos e processados sem duplicação. Distinguir pagamento confirmado de saldo recebido, pois esses eventos representam momentos diferentes. Identificar inequivocamente clínica e cobrança; impedir reaproveitamento de evento em outro ambiente.

PENDENTE: conta Asaas própria por clínica ou outra estrutura de contas, fornecedor/modalidade do WhatsApp, titularidade das contas/chaves, emissão de cobranças/assinaturas, meios aceitos, ambientes de teste/produção, evento exato de desbloqueio, transferência/repasse automático e integrações adicionais.

PENDENTE: separar integração financeira da clínica que cobra pacientes da eventual integração PlugPix que cobra as clínicas. Uma conta configurada para um propósito não é usada no outro automaticamente.

#### Complemento — WhatsApp de saúde e integrações (adendo §3.2)

WhatsApp prioritário para check-ins, lembretes e notificações mediante integração oficial/provedor autorizado, opt-in específico e regras de envio. Detalhes sensíveis ficam no PWA autenticado. Separar agente comercial do agente de saúde: credenciais, memórias, finalidades e permissões não são intercambiáveis. Titularidade, custos e APIs continuam pendentes; nenhum serviço fica autorizado a conectar por este adendo.

## 23. Equipe de vendas, hierarquia e comissões

### 23.1 Estrutura — DEFINIDO

- Três níveis: Diretor → Coordenador → Vendedor.
- Diretor pode ter vários coordenadores abaixo dele.
- Coordenador pode ter várias equipes de vendedores.
- Equipe permanece vinculada à clínica.
- Cada diretor, coordenador e vendedor possui acesso próprio e link rastreável de vendas.
- Comissões são definidas em percentual ou valor fixo em reais e associadas a plano/produto.

RECOMENDADO: cadastrar pessoas, equipes, vínculos hierárquicos, datas de vigência e ofertas autorizadas. Não permitir ciclos de hierarquia ou vínculos entre clínicas. Uma venda preserva a cadeia de participantes existente na data da atribuição; troca de equipe não reescreve comissão antiga.

PENDENTE: quem cadastra/edita cada nível, participação em várias equipes/coordenadores, substituição de diretor, inativação e consequências para leads, links, clientes e comissões existentes.

### 23.2 Links, ofertas e atribuição — DEFINIDO

- Cada participante possui link pessoal rastreável de cada produto/plano disponível para ele.
- ADM da clínica cria a oferta e pode atribuí-la aos vendedores selecionados.
- Compra por link registra automaticamente as comissões dos participantes da cadeia comercial correspondente.

RECOMENDADO: link identifica clínica, oferta e participante, sem permitir adulterar valor ou destinatário da comissão. Na venda por vendedor, registrar vendedor, coordenador e diretor de sua cadeia válida. Não remunerar todos os membros da clínica: somente participantes elegíveis daquela venda.

RECOMENDADO: compra por diretor/coordenador usa a cadeia pertinente à origem da venda; não inventa vendedor subordinado. A política exata para essas vendas diretas permanece pendente.

PENDENTE: duração do rastreamento; primeiro/último link; troca de dispositivo; compra posterior pelo WhatsApp; venda manual; disputa de atribuição; link inativo; herança de ofertas para chefias; regras para link de indicação e link comercial usados na mesma compra.

### 23.3 Cálculo e estados da comissão

DEFINIDO: comissões em percentual ou reais, relacionadas ao produto/plano; registro automático quando a compra pelo link ocorre. Participantes consultam valores, histórico e se a comissão foi paga.

RECOMENDADO: distinguir comissão registrada/prevista, em análise, liberada, paga e estornada. Registro na compra não significa liberação imediata de dinheiro. Definir critério de liberação, preferencialmente vinculado à confirmação financeira segundo a regra escolhida.

RECOMENDADO: salvar base de cálculo, regra/versão, valor, beneficiário, venda e pagamento correspondente. Cálculo repetido por retorno duplicado não cria nova comissão. Estorno, cancelamento, inadimplência e upgrade seguem regras explícitas.

PENDENTE: comissão por pessoa, nível ou equipe; base bruta/líquida; incidência em implantação, primeira mensalidade, recorrência, dependentes, upgrades e coparticipações; arredondamento; valores máximos; coexistência de percentual/valor fixo; elegibilidade de chefias; prazo e modo de pagamento; retenções; efeitos de reembolso total/parcial e contestação. Pagamento automático/split não foi definido.

PENDENTE: acúmulo de comissão comercial, prêmio de Indique e Ganhe e ganho da loja na mesma transação. Não excluir nem somar remunerações sem política aprovada.

### 23.4 Painéis e alcance — DEFINIDO

- Diretor vê vendas próprias e as dos coordenadores/vendedores abaixo dele.
- Coordenador vê vendas próprias e as de seus vendedores.
- Vendedor vê suas próprias vendas.
- Cada participante vê clientes relacionados às vendas dentro desse alcance, contatos básicos, planos contratados, status de pagamento dos clientes, suas comissões, histórico e indicação de comissão paga/não paga.
- Cada participante vê seus links pessoais por plano/produto autorizado.

RECOMENDADO: acesso aplicado no servidor também a buscas, detalhes e exportações. “Todos veem” refere-se a participantes vendo os clientes do seu alcance comercial, não a uma lista irrestrita de pacientes da clínica ou plataforma.

RECOMENDADO: separar contatos/dados comerciais de prontuários, exames, métricas de saúde e conversas clínicas; perfil comercial não concede acesso clínico.

PENDENTE: diretor/coordenador podem consultar valores de comissão dos subordinados ou somente totais e próprias comissões; acesso após transferência de equipe; edição de dados do cliente; relatórios, exportação e informações financeiras que ficam visíveis.

## 24. Critérios de aceite propostos — conteúdo, indicações e operação comercial

1. Super ADM disponibiliza mídia/texto no blog; clínica seleciona/publica e somente o conteúdo publicado no contexto correto aparece no aplicativo.
2. Academy apresenta treinamentos aos perfis autorizados da clínica; não concede automaticamente acesso a pacientes.
3. Indique e Ganhe pode ser ativado globalmente na clínica ou para clientes selecionados; cliente elegível consulta saldo, histórico, ganhos e indicados com privacidade.
4. Limite, validade, qualificação e remuneração de indicação seguem a versão da campanha aprovada; repetição de evento não duplica crédito.
5. Dependentes recebem os benefícios permitidos pelo plano familiar, com identidades e históricos separados. Todas as pessoas habilitadas entram na apuração de vidas conforme contrato.
6. Existe no máximo um plano ativo por cliente no contexto contratual definido. Upgrade mantém histórico e aplica preço/benefícios/carência conforme política aprovada.
7. Inadimplência aplica acesso somente ao financeiro na interface e servidor, segundo critérios aprovados; pagamento confirmado regulariza de forma consistente, preservando registros.
8. Suspensão comercial não é tratada automaticamente como desabilitação faturável da vida até aprovação dessa relação.
9. Clínica só compõe planos a partir de itens-base liberados e produtos próprios permitidos; acesso do cliente respeita a oferta vigente contratada.
10. CRM/funis/contatos e agente WhatsApp são exclusivos da clínica; IA comercial respeita catálogo, atribuição e permissões sem acesso clínico automático.
11. Credenciais Asaas/OpenAI/WhatsApp não são expostas nem reutilizadas entre clínicas. Retorno autenticado e duplicado não duplica cobrança, desbloqueio, crédito ou comissão.
12. Link de venda registra oferta, clínica, participante e cadeia corretos; usuário não autorizado não acessa oferta restrita nem altera destinatários pelo endereço.
13. Comissões são calculadas pela regra aprovada e preservam a cadeia histórica. Compra, pagamento, liberação e repasse são estados distintos.
14. Diretor/coordenador/vendedor veem apenas seus respectivos alcances comerciais, inclusive por chamadas diretas ao servidor; nenhuma chefia ganha acesso clínico.
15. Mudança/inativação de equipe ou regra não modifica retroativamente comissões já registradas; efeitos futuros obedecem à política definida.
16. Estorno/reembolso e coexistência de recompensas obedecem às decisões comerciais, com demonstrativo e trilha de auditoria.

Referências técnicas consultadas:

- Asaas, autenticação e repetição de eventos: https://docs.asaas.com/docs/sobre-os-webhooks
- Asaas, estados de pagamento confirmado/recebido: https://docs.asaas.com/docs/webhook-para-cobrancas
- OpenAI, proteção de chave de API no servidor: https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety

## 25. Pulseira Inteligente — gestão central no Super ADM

### 25.1 Cadastro, estoque e expedição — DEFINIDO

- Super ADM possui módulo Pulseira Inteligente para gerenciar o ciclo operacional dos dispositivos.
- Cadastra pulseiras novas e gerencia o estoque.
- Gerencia envio para a clínica e status de expedição.
- Mantém lista/informações de firmware associadas às pulseiras cadastradas.
- Apenas pulseiras cadastradas e liberadas pelo Super ADM podem acessar a plataforma.

RECOMENDADO: cadastro por unidade física com modelo, fabricante, lote quando disponível, identificador individual, versão de firmware, condição, localização e situação. Registrar entradas, reservas, saídas, expedições e recebimentos, sem confundir quantidade física com quantidade de vidas contratadas.

RECOMENDADO: expedição possui unidades enviadas, clínica destinatária, data, responsável, transportadora/código de rastreio quando disponível e histórico de status. Exemplos de estados a aprovar: disponível, reservado, expedido, recebido, atribuído ao paciente, devolvido/manutenção e retirado de uso.

PENDENTE: campos definitivos, importação em lote, conferência de recebimento, integração com transportadora, venda/cessão/aluguel, estoque em poder da clínica, devoluções, garantias e reposições. Estados de exemplo não foram aprovados como lista final.

### 25.2 Firmware, identificação e autorização

DEFINIDO: liberação central pelo Super ADM, com cadastro/informações do firmware de cada pulseira. Pulseira não liberada não participa da integração do sistema.

RECOMENDADO: separar versão do programa interno (firmware) e identificador da unidade. Versão de firmware identifica uma revisão de software e pode se repetir em várias unidades; não é, por si só, identificação individual nem prova de autenticidade.

RECOMENDADO: cadastro de modelos/versões homologados mais autorização de cada unidade física e vinculação válida ao paciente/clínica. A autenticação técnica do dispositivo deve ser validada com o fabricante/protocolo; número de série, etiqueta ou código de ativação, isoladamente, não comprovam que um equipamento não foi clonado.

PENDENTE: identificar qual dado o usuário chama de “firmware” e quais identificadores estáveis a H59MAX realmente expõe; obter documentação ou validar uma unidade real. Se o termo estiver sendo usado para um código individual de fábrica, mapear o campo à sua função real sem eliminar o requisito de cadastro da versão.

RECOMENDADO: pareamento/vínculo exigem autorização de servidor para unidade, usuário, clínica e contratação correspondente. Bloquear nova ativação e aceitação de novos dados de dispositivo não cadastrado, não liberado ou revogado. Nome Bluetooth, versão, endereço informado pelo aplicativo ou identificador local do navegador não constituem, isoladamente, autenticação suficiente.

PENDENTE: mecanismo de autenticação e garantia contra falsificação, segredo/certificado do fabricante se suportado, código de ativação e transferência/repareamento. Não prometer autenticação forte de hardware se o dispositivo não oferecer capacidade suficiente.

Não foi solicitado desenvolvimento, instalação ou atualização remota de firmware; cadastro e lista de versões não incluem automaticamente essas operações.

### 25.3 Monitoramento e vínculo — DEFINIDO

Super ADM visualiza:

- Pulseiras ativas no momento.
- Status/nível da bateria de cada pulseira.
- Cliente que usa cada unidade.
- Clínica vinculada ao cliente/unidade.

RECOMENDADO: separar os estados de autorização (liberada/inativada), vínculo (sem paciente/atribuída) e conectividade (conectada ao aplicativo, sincronização recente ou sem sinal recente). “Ativa” no cadastro não significa conectada neste instante.

RECOMENDADO: mostrar bateria com valor e data/hora da última leitura, último recebimento/sincronização e origem do dado. Campo sem leitura disponível deve mostrar desconhecido, não zero. Um valor antigo não é apresentado como bateria atual confirmada.

RECOMENDADO: visão global com filtros por clínica, cliente, unidade, modelo/firmware, estoque, autorização, conectividade e bateria. Metadados de equipamento não concedem acesso administrativo ao prontuário.

PENDENTE: quais dados de bateria/conexão a H59MAX realmente oferece, frequência, janela de presença, alertas de bateria, funcionamento com aplicativo fechado e suporte a segundo plano. No fluxo BLE → aplicativo → servidor, observabilidade depende do aplicativo transmitir os dados; não pressupor comunicação direta permanente da pulseira com a nuvem.

RECOMENDADO: manter um paciente ativo por unidade em cada momento. Histórico de atribuições permite troca/reposição e evita misturar medições de pacientes. Dados antigos são atribuídos pelo vínculo no momento de coleta; troca de dono não reassocia o histórico.

DEFINIDO posteriormente: ADM da clínica pode ativar unidades liberadas para ela e acompanhar seus clientes, conforme seção 25.5. PENDENTE: uso de várias pulseiras por paciente, unidade de dependente, transferência/reutilização, limpeza de dados e tratamento de medições armazenadas no dispositivo antes da atribuição.

### 25.4 Inativação e cancelamento — DEFINIDO

- Super ADM pode inativar uma pulseira em caso de cancelamento do plano.
- A inativação impede o uso autorizado da integração dessa unidade na plataforma.

RECOMENDADO: registrar data/hora, operador, motivo e vínculo afetado, bloquear pareamento/reativação não autorizados e novas sincronizações segundo a política definida. Preservar histórico já recebido; inativação não apaga prontuários nem transfere dados.

PENDENTE: cancelamento gera inativação automática ou ação manual; início da efetividade; tratamento de dados coletados antes e enviados depois; retorno ao plano, reativação, devolução/reposição e efeito em plano familiar ou outro serviço ativo.

RECOMENDADO: revogação aplicada no servidor e aplicativo, não somente na tela do Super ADM. Definir comportamento sem conexão e prazo de revalidação; não garantir bloqueio instantâneo de ações locais em um aplicativo desconectado.

Limite técnico registrado: inativar o acesso à plataforma não significa desligar ou inutilizar fisicamente a pulseira nem impedir seu uso em aplicações de terceiros. Controle físico/remoto só poderá entrar no escopo após comprovação de suporte do fabricante.

### 25.5 Pulseiras e estoque no ADM da clínica — DEFINIDO

- ADM da clínica possui visão operacional das pulseiras liberadas para sua clínica pelo Super ADM.
- Pode ativar essas unidades para seus clientes, respeitando a liberação central e as condições do serviço contratado.
- Acompanha, por cliente, status da pulseira ativada, bateria e uso.
- Possui controle de estoque baseado nas unidades individualmente liberadas para a clínica pelo Super ADM.
- A clínica não cadastra por conta própria uma unidade externa como autorizada nem acessa o estoque/pulseiras de outra clínica.

RECOMENDADO: apresentar identificador da unidade, modelo/firmware, cliente vinculado, estado de autorização/ativação, última conexão/sincronização e bateria com data/hora da leitura. A ausência de dados recentes não comprova bateria zero, equipamento desligado ou falta de uso.

RECOMENDADO: separar unidade liberada, expedida, recebida e atribuída ao cliente. O estoque local tem as mesmas unidades e movimentações do cadastro central, com visão limitada à clínica; não manter inventários independentes que possam divergir. Ativação de uma unidade é atômica para evitar atribuição simultânea a dois clientes.

RECOMENDADO: tela mostra totais de unidades liberadas, em trânsito, disponíveis para ativação, atribuídas e inativas/devolvidas, conforme estados operacionais a aprovar. Inativação não significa automaticamente retorno físico ao estoque disponível.

RECOMENDADO: “uso” administrativo inicialmente representa atividade de integração, conexões/sincronizações e vínculo. Leitura de indicadores clínicos individuais, exames e prontuário permanece no perfil Médico conforme definido; acompanhamento de equipamento não concede essas permissões ao ADM.

PENDENTE: definição precisa de uso (sincronização, frequência, tempo de utilização se o dispositivo fornecer), confirmação de recebimento necessária para ativar, campos e filtros, permissões da equipe local, transferência entre clientes, reposição e se o ADM local também pode inativar/reativar. A inativação pelo Super ADM continua definida.

## 26. Critérios de aceite propostos — ciclo da pulseira

1. Cadastro individual relaciona unidade, modelo/firmware, estoque e autorização; versão repetida de firmware não impede distinguir unidades.
2. Movimentação/expedição identifica as unidades e clínica destinatária, mantém histórico e não duplica baixa de estoque em repetição da operação.
3. Apenas unidades autorizadas podem ser vinculadas/sincronizadas, com verificações no servidor e mecanismo de identificação/autenticação validado para o hardware escolhido.
4. Aplicativo e servidor não aceitam autorização baseada somente em versão de firmware; tentativas de identidade adulterada são tratadas conforme a capacidade técnica validada.
5. Visão global mostra cliente/clínica corretos por unidade, bateria com data da leitura e conectividade/presença conforme definições aprovadas.
6. Pulseira sem telemetria recente não é apresentada como seguramente conectada nem com bateria atual conhecida.
7. Inativação revoga a integração conforme o fluxo aprovado, preserva o histórico e impede reativação não autorizada; limites de operação local/desconectada ficam documentados.
8. Transferência/reposição não mistura pacientes, não reatribui históricos e aplica regra para medições anteriores armazenadas na pulseira.
9. Médico/ADM da clínica não acessa unidades/pacientes de outra clínica por manipular identificadores; Super ADM mantém alcance operacional global auditado.
10. Cancelamento, dependentes e reativação seguem vínculo e condições comerciais aprovados, sem desativar outros beneficiários/serviços por suposição.
11. ADM da clínica lista e ativa somente unidades liberadas pelo Super ADM para ela; tentativa de ativar unidade externa, revogada ou de outra clínica é recusada no servidor.
12. Estoque local e central refletem as mesmas unidades/movimentações. Ativação concorrente não atribui uma unidade a dois clientes; inativação não a torna disponível fisicamente por suposição.
13. ADM acompanha bateria, status e uso das unidades de seus clientes com identificação de atualização e sem acesso clínico automático. Permissões e isolamento continuam aplicados em API, buscas e exportações.

Referências técnicas consultadas, sem comprovar implementação pela H59MAX:

- Bluetooth SIG, Device Information Service: distingue número de série da unidade e versão de firmware: https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/DIS_v1.2/out/en/index-en.html
- Bluetooth SIG, Battery Service: descreve leitura/notificação do nível de bateria: https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/BAS_v1.1/out/en/index-en.html

## 27. Bioimpedância — balança integrada

### 27.1 Escopo e aplicativo do paciente — DEFINIDO

- Incluir módulo Bioimpedância com integração a balança.
- Aplicativo apresenta todas as informações efetivamente coletadas e disponibilizadas pela integração da balança para aquele paciente.
- Dados compõem o histórico de saúde individual, com consulta e evolução.
- Integração não tem modelo/fabricante escolhido nesta conversa; nenhuma compatibilidade está garantida.

RECOMENDADO: exibir cada medição com unidade, data/hora da coleta e do recebimento, origem, identificador da balança e condições/dados de perfil necessários ao cálculo quando disponíveis. Não inventar métricas para preencher campos ausentes.

RECOMENDADO: separar grandezas medidas, como peso, de estimativas calculadas pelo equipamento/algoritmo. Exemplos condicionais, não lista garantida: percentual/massa de gordura, massa magra/muscular e água corporal. Exibir somente métricas que o modelo e a interface realmente entreguem, com descrição das limitações.

RECOMENDADO: histórico e gráficos de evolução, sem transformar estimativa de composição corporal em diagnóstico; distinguir entrada manual, cálculo do sistema e dado recebido do dispositivo. Mudança de modelo, perfil ou algoritmo é identificada para comparações.

PENDENTE: modelo(s), métricas/unidades, períodos dos gráficos, requisitos do perfil, qualidade/validação, orientações e restrições do fabricante, limites de interpretação pela IA e exportação.

### 27.2 Histórico clínico, IA e visibilidade administrativa

DEFINIDO: dados da balança ficam no histórico de saúde do paciente no acesso Médico da mesma clínica, junto dos demais indicadores; interpretação contextual de “acesso pedido da clínica” conforme os módulos previamente descritos.

DEFINIDO: Super ADM e ADM da clínica possuem gestão operacional dos equipamentos, com alcance global e local respectivamente, conforme seções 27.3 e 27.4.

SOLICITADO, A ESCLARECER: usuário disse que as informações “aparecem para o Super ADM também”. Registrar a intenção sem decidir se isso significa metadados de gestão ou valores individuais de saúde. Acesso aos valores clínicos pelo perfil administrativo precisa ser conciliado com a exclusividade de acesso profissional Médico definida anteriormente; nenhuma permissão clínica nova é concedida implicitamente.

RECOMENDADO: dados da balança podem participar da visão integrada de saúde e dos índices/observações da IA já previstos, mantendo as regras de autorização, confiabilidade, origem, finalidade e ausência de prescrição. Coleta de uma nova métrica não valida automaticamente uma pontuação clínica.

PENDENTE: confirmar alcance clínico solicitado ao Super ADM e, se houver nova regra, dados específicos, finalidade, perfis e controles. Não presumir que ADM da clínica também recebe acesso clínico pelo controle do equipamento.

### 27.3 Gestão central no Super ADM — DEFINIDO

Aplicar à balança a gestão operacional equivalente à das pulseiras:

- Cadastro individual, modelo, informações de firmware quando disponíveis e autorização/liberação central.
- Gestão de estoque e unidades.
- Expedição/envio para clínicas e status do envio.
- Clínica responsável, vínculo de uso e paciente(s) conforme modelo individual/compartilhado a definir.
- Status de uso em tempo real.
- Bateria, se o equipamento expuser essa informação, com horário da última leitura.
- Inativação/revogação da integração conforme regras de cancelamento e utilização.

RECOMENDADO: reutilizar um cadastro operacional de dispositivos com tipos “pulseira” e “balança”, sem impor à balança o vínculo exclusivo de um paciente por unidade antes de definir seu uso.

RECOMENDADO: identificação individual e versões homologadas são campos diferentes. Aplicar autorização de unidade e validação no servidor; versão de firmware ou leitura enviada pelo aplicativo não comprovam, isoladamente, autenticidade.

PENDENTE: identificadores/autenticação oferecidos pelo modelo; significado de status de uso; operação doméstica/compartilhada; regras de inativação, reposição, devolução, manutenção e atualização de firmware, não solicitada automaticamente.

### 27.4 Gestão no ADM da clínica — DEFINIDO

- Clínica acompanha apenas balanças liberadas para ela pelo Super ADM.
- Possui estoque local vinculado ao cadastro central.
- Consulta envio/expedição, status e uso dos equipamentos no seu ambiente.
- Pode ativar/vincular unidades autorizadas para utilização pelos seus clientes, conforme modelo operacional a definir.
- Consulta bateria quando disponível, atualização e sincronização.
- Não vê nem ativa equipamento liberado somente a outra clínica.

RECOMENDADO: distinguir unidade liberada, enviada, recebida, disponível, atribuída/em uso e inativa/devolvida. Inativação não implica devolução física. Ativação local respeita liberação central e benefícios contratados.

PENDENTE: quem confirma recebimento, atribuição/remoção de usuários, equipes locais com permissão e se clínica pode inativar/reativar a unidade.

### 27.5 Uso individual ou compartilhado e identificação do paciente

PENDENTE PRIORITÁRIO: definir se balança é pessoal, compartilhada pela família, utilizada na clínica ou suporta mais de um desses modos.

RECOMENDADO: cada medição tem paciente/clinica inequivocamente identificados por sessão/perfil autorizado. Peso semelhante não é identificação suficiente. Dado sem paciente confirmado fica em fluxo restrito de atribuição, não entra automaticamente em prontuário/histórico/IA.

RECOMENDADO: uso compartilhado tem sessões/perfis separados e não expõe resultados de outro paciente. Troca de usuário ou unidade preserva históricos e não associa leituras antigas ao usuário novo. Definir tratamento de medições armazenadas no dispositivo e enviadas posteriormente.

RECOMENDADO: em unidade compartilhada, cancelamento de um paciente revoga o acesso dele conforme sua contratação, sem bloquear os demais usuários por suposição. Revogação da unidade inteira e revogação de um vínculo são operações distintas.

PENDENTE: número de usuários, dependentes, modo de identificação, representação de menores, convivência de vários planos e eventual uso do equipamento por mais de uma clínica. Não permitir compartilhamento entre clínicas até definição explícita.

### 27.6 Integração e status em tempo real

DEFINIDO: objetivo de mostrar status de uso em tempo real na gestão global/local.

RECOMENDADO: especificar separadamente autorizado, conectado, medição em andamento, leitura concluída e última sincronização. Disponibilidade desses eventos depende do protocolo. “Sem evento recente” não significa equipamento certamente desligado.

PENDENTE: interface oficial de programação (API), biblioteca do fabricante (SDK) ou protocolo Bluetooth validado, acesso aos dados brutos versus calculados, licença/condições da integração, conexão direta ou por nuvem, compatibilidade com PWA e comportamento com aplicativo fechado.

RECOMENDADO: medir atraso da informação e definir meta de atualização. Via Bluetooth e aplicativo, a gestão recebe eventos transmitidos por esse aplicativo; via nuvem, recebe eventos/consultas suportados pelo fornecedor. Uma balança que transmite somente ao concluir a pesagem não oferece necessariamente presença contínua.

RECOMENDADO: registrar coleta/recebimento, normalizar unidades e evitar duplicidade em reenvios. Interface mostra atualização, sem conexão, aguardando sincronização ou desconhecido conforme o dado efetivamente disponível. Não apresentar valores antigos como acompanhamento contínuo em tempo real.

PENDENTE: validação de unidade real, frequência/latência, bateria, perda de conexão, modo offline, segurança do transporte, limitação de chamadas e custo do fornecedor.

### 27.7 Plano, habilitação e cobrança — PENDENTE

Definir em quais planos a bioimpedância entra, se há ativação/mensalidade específica, preço-base, preço final da clínica, entrega/cessão da balança e cobrança por unidade/uso. O número de balanças não representa quantidade de vidas; cada pessoa habilitada continua sendo uma vida conforme regra contratual definida.

Cancelamento/inadimplência aplica a política consolidada de benefícios e vínculos; não apagar histórico nem presumir desativação física remota.

## 28. Critérios de aceite propostos — bioimpedância

1. Paciente consulta apenas suas medições da balança, métricas efetivamente disponibilizadas e histórico, com origem, unidades e datas.
2. Médico autorizado da mesma clínica vê esses dados no histórico de saúde; novas permissões administrativas clínicas dependem de decisão explícita.
3. Super ADM vê gestão global e clínica vê somente suas unidades autorizadas, com estoque/expedição e status coerentes.
4. Cadastro/ativação não aceita unidade não liberada; identificadores de outra clínica não permitem acesso direto ou sincronização indevida.
5. Uma pesagem é atribuída ao paciente confirmado; uso compartilhado não mistura históricos nem se apoia somente no peso para identificação.
6. Reenvio de leitura não duplica medição, gráfico ou resultado de índice; unidades/valores são normalizados sem fabricar dados ausentes.
7. Estimativas de composição corporal são identificadas como tais; suporte a uma métrica é comprovado na integração validada.
8. Status em tempo real cumpre a latência e eventos definidos para o modelo escolhido; ausência de conectividade e dados antigos ficam explícitos.
9. Bateria é mostrada somente quando disponível, com data da leitura; ausência não é convertida em zero.
10. Revogação de unidade/vínculo e reatribuição preservam históricos e não bloqueiam outros usuários autorizados por suposição.
11. Operação doméstica/compartilhada, plano e cancelamento obedecem às decisões comerciais e assistenciais aprovadas.

Referências consultadas exclusivamente para orientar a especificação; não representam escolha de Withings nem prova de integração dos modelos pesquisados em outro chat:

- Fabricante Withings, bioimpedância e estimativas de composição: https://support.withings.com/hc/en-us/articles/218970957-Body-How-does-the-scale-measure-my-body-composition
- Documentação de API Withings, medidas e disponibilidade após sincronização: https://developer.withings.com/api-reference/

## 29. Inovações aprovadas — Super ADM

Todas as recomendações apresentadas na resposta anterior foram aprovadas pelo usuário para inclusão no PRD. As funções abaixo passam a ser requisitos definidos; fórmulas, telas e políticas operacionais ainda precisam ser especificadas. A aprovação não resolve pendências anteriores nem comprova conformidade, compatibilidade ou validação clínica.

### 29.1 Simulador de rentabilidade — DEFINIDO

Antes de liberar/ofertar um plano, simular vidas, dependentes, preços, custos médicos, IA, dispositivos e comissões. Mostrar resultados em diferentes cenários para identificar ofertas de baixo resultado financeiro.

RECOMENDADO: cenários conservador/base/expansão, entradas rastreáveis, custos únicos versus recorrentes, receita bruta/líquida, resultado de contribuição e ponto de equilíbrio. Não rotular diferença entre preço-base e venda como lucro líquido sem considerar demais custos.

PENDENTE: fórmulas, custos reais por fornecedor/serviço, impostos/taxas, amortização de dispositivos, tratamento de uso variável, número de cenários e persistência/exportação. Projeção é estimativa baseada em premissas, não garantia de resultado.

### 29.2 Central de funcionamento da plataforma — DEFINIDO

Painel global com clínicas afetadas por integração interrompida, pagamento sem conciliação, mensagens não entregues, dispositivos sem sincronizar e falhas da IA. Finalidade: ajudar a identificar e resolver problemas antes de reclamações.

Metadados operacionais não dão acesso automático aos resultados individuais de saúde; alcance clínico do Super ADM permanece pendente na seção 27.2.

PENDENTE: estados de incidente, prioridades, responsáveis, limiares, notificações, ações de recuperação e tempos de atendimento. Falha operacional é diferente de alerta clínico.

### 29.3 Implantação guiada de clínicas — DEFINIDO

Modelos de configuração por tipo de operação, com etapas de domínio, marca, planos, integrações, equipe e testes, para reduzir trabalho manual e padronizar implantação.

RECOMENDADO: progresso por etapa e verificação de configurações; copiar somente configuração permitida, nunca credenciais, pacientes ou dados de outra clínica. Aplicar processo de forma repetível sem duplicar planos/vínculos.

PENDENTE: modelos iniciais, campos obrigatórios, verificações automáticas/manuais, quem acompanha e critério de conclusão. Conclusão do roteiro não declara conformidade legal completa.

### 29.4 Laboratório de qualidade da IA — DEFINIDO

Testar versões/modelos/configurações antes de sua liberação, com casos sintéticos de receita ilegível, pedido de medicamento, exame ambíguo, dúvidas comerciais e tentativa de acesso a outra clínica. Evitar introdução silenciosa de falhas.

RECOMENDADO: conjuntos de casos e critérios de aprovação versionados, registro de resultados, comparação entre versões e retorno à anterior quando necessário. Dados reais identificáveis não são usados no laboratório por padrão.

PENDENTE: avaliadores, métricas de qualidade/segurança, revisão clínica, critérios mínimos, modelos/provedores e política de liberação por clínica.

## 30. Inovações aprovadas — clínica e equipe

### 30.1 Jornadas configuráveis — DEFINIDO

Clínica monta sequência de entrada, avaliação inicial, consulta, registros periódicos e retorno, com responsável, prazo e condição de conclusão por etapa. Vincular essas jornadas ao módulo Protocolos da seção 32, evitando criação de dois mecanismos desconectados.

### 30.2 Fila de próximos passos — DEFINIDO

Exibir pendências como primeira consulta não agendada, retorno vencido, receita aguardando conferência e entrada no serviço não concluída. Pendências clínicas ficam com o profissional autorizado; administrativas com equipe permitida.

RECOMENDADO: responsável, prazo, motivo, status e vínculo ao próximo passo. Ausência de registro/sincronização não comprova abandono nem urgência médica.

PENDENTE: critérios de inclusão, prioridade, redistribuição e encerramento; alcance de visualização. Título/resumo da tarefa administrativa não revela conteúdo clínico.

### 30.3 Resumo preparatório da consulta — DEFINIDO

No acesso Médico, reunir mudanças recentes, exames novos, relatos e registros de adesão, com origem e link ao dado/documento original, reduzindo procura manual.

RECOMENDADO: distinguir fatos registrados, relatos e interpretação da IA; profissional verifica o resumo. Não incluir diagnóstico inventado, substituir o prontuário ou inserir automaticamente texto na evolução definitiva.

DEFINIDO como direção de estudo: considerar interoperabilidade com padrões de resumo de paciente, como HL7 FHIR/International Patient Summary. PENDENTE: decidir adoção técnica, campos e integração; não presumir conformidade ao padrão.

### 30.4 Retenção orientada por relacionamento — DEFINIDO

Identificar sinais comerciais de afastamento, como falta de utilização, atendimento de suporte sem solução, consultas canceladas e reclamações, sugerindo ação ao responsável.

RECOMENDADO: sugestões explicáveis com eventos e período, sem usar diagnósticos/dados clínicos privados para influenciar vendas. Separar comunicação assistencial de oferta comercial.

PENDENTE: regras/modelo, prioridades, janela de análise, canais e avaliação das ações. Sinal comercial não é certeza de cancelamento.

## 31. Inovações aprovadas — aplicativo do cliente

### 31.1 Meu dia — DEFINIDO

Tela reúne próximos lembretes, consulta, treino previsto e ações do acompanhamento em sequência simples, reduzindo navegação entre módulos. Exibe somente recursos/ações autorizados pelo plano e estado de acesso, respeitando bloqueio financeiro e protocolo ainda não liberado.

PENDENTE: posição na navegação, ordenação/prioridades, personalização e interação com notificações.

### 31.2 Preparação para a consulta — DEFINIDO

Antes do atendimento, perguntar o que mudou, quais dúvidas o paciente quer levar e quais documentos deseja apresentar; informações ficam disponíveis ao profissional autorizado.

PENDENTE: momento do convite, perguntas, prazo, edição e vínculo à consulta. Não criar evolução definitiva em nome do médico.

### 31.3 Linha do tempo contextual — DEFINIDO

Sobrepor registros de alimentação, treino, estado emocional, peso e eventos do acompanhamento para ajudar a compreender a evolução. Apresentar padrões observados sem afirmar causalidade.

RECOMENDADO: sinalizar períodos incompletos, mudanças de dispositivo/algoritmo e origem dos dados; acesso apenas ao próprio paciente/representante autorizado e equipe clínica autorizada.

PENDENTE: métricas, períodos, filtros, visualização e regras da análise.

### 31.4 Metas pequenas e adaptáveis — DEFINIDO

Propor poucos compromissos por vez, dentro das orientações profissionais, com frequência/horários ajustados às preferências do cliente.

Pontuação valoriza constância, aprendizado e execução das ações, com retomada acolhedora após interrupções. Peso perdido, volume de água e intensidade de treino não são critérios isolados para premiação.

PENDENTE: número de metas, algoritmos de adaptação, aprovação profissional quando pertinente e convivência com as metas de protocolos. Adaptação de rotina não autoriza mudança de medicamento, dose ou conduta clínica.

### 31.5 Central de privacidade — DEFINIDO

Paciente vê quem acessou seus dados, consulta autorizações e solicita/exporta informações próprias.

RECOMENDADO: trilha com ator, data/hora e categoria de acesso, sem expor segredos de segurança ou dados de outras pessoas; compartilhamento explícito e rastreável. A inclusão não cria compartilhamento automático entre clínicas.

PENDENTE: granularidade, identificação dos acessos de sistema/IA, formatos, atendimento de solicitações, representação de dependentes e fluxo acessível durante bloqueio comercial, conforme direitos aplicáveis.

## 32. Protocolos de acompanhamento da clínica

### 32.1 Criação e composição — DEFINIDO

- ADM da clínica possui módulo Protocolos de acompanhamento.
- Cria cada protocolo e sua composição.
- Primeira etapa é consulta agendada com médico de avaliação.
- Médico avalia se o paciente está apto ou não para aquele protocolo.
- Se apto, sistema libera no aplicativo o módulo Protocolo de acompanhamento correspondente.
- Se não apto, paciente é encaminhado a outro plano mais simples de acompanhamento.

RECOMENDADO: composição organiza objetivo, público/condições, duração, consultas/retornos, profissionais, tarefas, metas, registros, dispositivos e benefícios a partir dos itens disponíveis à clínica. Esses são campos propostos, não composição clínica prescrita para um protocolo específico.

RECOMENDADO: usar o mecanismo de jornadas com etapas, responsáveis, prazos e condições de conclusão. ADM configura a oferta/estrutura; avaliação e decisão de aptidão são do médico autorizado.

PENDENTE: campos obrigatórios, protocolos iniciais, responsável técnico, aprovação de critérios clínicos/composição e diferença entre protocolo padrão e adaptações individuais. A edição administrativa não inclui emitir prescrição nem determinar aptidão.

### 32.2 Avaliação e decisão médica — DEFINIDO

- Agendar consulta de avaliação inicial antes da liberação do acompanhamento.
- Médico acessa o histórico/dados disponíveis do paciente no ambiente clínico autorizado.
- Registra decisão de aptidão específica para o protocolo e orientações correspondentes, identificadas por médico, CRM, paciente, clínica e data/hora.
- A liberação depende de decisão médica registrada, não de avaliação automática da IA ou escolha do ADM/paciente.

RECOMENDADO: relacionar a avaliação ao protocolo/versão e consulta; preservar registro definitivo e autoria conforme regras do prontuário. Correção/reavaliação gera novo registro sem sobrescrever decisão anterior.

PENDENTE: campos da avaliação, requisitos/documentos/exames, assinatura, se existe decisão pendente por falta de informação, validade da aptidão e reavaliação. Falta à consulta ou pendência não equivale automaticamente a “não apto”.

### 32.3 Apto — liberação do acompanhamento — DEFINIDO

Após decisão “apto”, liberar o módulo correspondente no aplicativo. Mostrar acompanhamento, etapas, próximas ações, metas e retornos conforme composição/jornada contratada.

RECOMENDADO: estado clínico de aptidão separado de contratação, vigência e situação financeira. Aprovação clínica não regulariza inadimplência nem concede benefícios não contratados. A decisão é preservada mesmo quando acesso comercial estiver temporariamente bloqueado.

RECOMENDADO: paciente vê linguagem clara sobre aprovação e próximos passos; tarefas/resumos usam as permissões dos módulos associados. Aptidão não é garantia de resultado.

PENDENTE: quando o paciente adere/paga, data de início, aceite/consentimento, responsáveis, frequência, acompanhamento médico incluído, conclusão/pausa/reavaliação, encerramento e fluxo de segurança clínica.

### 32.4 Não apto — encaminhamento — DEFINIDO

Se não apto, encaminhar o paciente para outro plano mais simples de acompanhamento, sem liberar o protocolo recusado.

RECOMENDADO: médico registra a orientação clínica/encaminhamento; equipe comercial organiza adesão ao plano indicado dentro das suas permissões. Não atribuir o motivo clínico aos vendedores nem deixar a IA selecionar tratamento por margem de venda.

PENDENTE: quem escolhe o plano alternativo, opções elegíveis, se encaminhamento depende de avaliação adicional, comunicação ao paciente, cobrança da avaliação, valores já pagos e cancelamento/reembolso. Encaminhamento não significa contratação automática ou alteração de cobrança sem fluxo definido.

### 32.5 Estados, plano ativo e evolução

RECOMENDADO: acompanhar estados “aguardando agendamento”, “avaliação agendada”, “avaliação pendente”, “apto”, “não apto/encaminhado”, “acompanhamento liberado”, “em acompanhamento” e “concluído/pausado/cancelado”, distinguindo estado clínico e comercial. Lista final de estados ainda será aprovada.

PENDENTE PRIORITÁRIO: protocolo é composição do único plano ativo, benefício dentro de um plano ou contratação complementar? Consolidar modelo sem violar a regra de um plano ativo por cliente e sem presumir segundo plano ativo. Encaminhamento ao plano simples e upgrade preservam histórico.

RECOMENDADO: mudanças na composição são versionadas e não reescrevem jornadas/condições já contratadas. Mudanças clínicas individuais precisam do profissional competente; IA auxilia registros/organização dentro dos limites existentes.

RECOMENDADO: ADM acompanha inscrição, agenda, etapas e pendências administrativas. Médico acompanha aptidão e conteúdo clínico. Super ADM acompanha operação/qualidade com permissões definidas, sem resolver implicitamente o acesso clínico pendente.

### 32.6 Critérios de aceite propostos — protocolos

1. ADM cria protocolo com composição e etapa inicial de avaliação agendada; itens indisponíveis à clínica não são concedidos por essa configuração.
2. Sem decisão médica de aptidão para o protocolo, cliente não acessa seu acompanhamento, inclusive por endereço/API direto. A consulta inicial permanece acessível por fluxo definido fora do acompanhamento bloqueado.
3. Somente médico autorizado registra aptidão; ADM, paciente, IA e equipe de vendas não conseguem liberar por alteração direta do estado.
4. Registro de decisão preserva identidade, protocolo/versão, data/hora e histórico. Reavaliação não apaga a anterior.
5. Decisão apto libera somente o protocolo/benefícios correspondentes, observadas as condições comerciais aprovadas.
6. Não apto não libera o protocolo original e cria o encaminhamento conforme regra aprovada, sem contratação ou cobrança automática presumida.
7. Jornada possui etapas, responsáveis e prazos; tarefas administrativas/clínicas respeitam seus perfis.
8. Paciente em um protocolo continua com no máximo um plano ativo conforme modelo final; encaminhamento, upgrade e alteração de composição não duplicam contrato/benefícios/cobranças.
9. Falta, documento incompleto e bloqueio financeiro não são gravados como inaptidão clínica por suposição.
10. Aplicativo e histórico preservam dados entre avaliação, acompanhamento e encaminhamento, sem acesso entre clínicas.

## 33. Critérios de aceite propostos — inovações aprovadas

1. Simulador mostra premissas e cenários; repetir cálculo com mesmas entradas/versão produz resultado consistente e custos/receitas não são contados duas vezes.
2. Central operacional mostra incidentes e atualização por clínica/integração sem expor conteúdo clínico indevidamente.
3. Implantação guiada copia configuração autorizada, nunca dados ou segredos de outra clínica, e registra progresso/verificações.
4. Laboratório de IA registra versões/resultados e aplica os critérios de liberação aprovados, com casos sintéticos cobrindo limites e isolamento.
5. Fila de próximos passos atribui pendências ao perfil certo e não revela informação clínica em tarefa comercial.
6. Resumo da consulta tem origem/documentos verificáveis e não altera automaticamente evolução médica definitiva.
7. Retenção apresenta sinais explicáveis de relacionamento sem uso clínico indevido para venda.
8. Meu dia respeita plano, jornada, permissões, estado de protocolo e bloqueio financeiro.
9. Preparação da consulta, linha do tempo e metas mantêm o paciente correto, dados incompletos explícitos e ausência de causalidade/prescrição indevida.
10. Central de privacidade mostra acessos/autorizações e permite solicitações/exportação conforme fluxo aprovado, sem liberar dados de terceiros.

#### Critérios de aceite adicionais — adendo §8

1. Super ADM cadastra itens-base separadamente com preço, disponibilidade e condições, sem sobrescrever ofertas já contratadas.
2. Clínica habilitada monta plano com múltiplos itens-base e preço próprio; não adiciona componente indisponível ou excede condições permitidas.
3. Uma assinatura concede somente os benefícios efetivamente contratados e vigentes; backend valida tenant, perfil, contrato, carência e restrições.
4. Paciente e médico visualizam dados com origem, instante e qualidade; nenhuma leitura sintética aparece como real.
5. IA usa somente dados autorizados e disponíveis; eventos são auditados, não duplicados e não dependem de coleta em segundo plano inexistente.
6. Notificações WhatsApp respeitam consentimento, política de envio, horário e privacidade; respostas são vinculadas ao paciente correto após validação de identidade.
7. Score é explicável e versionado, com ausência de dados tratada adequadamente, sem alegações diagnósticas.
8. Identidade da IA é personalizável por clínica sem alterar políticas centrais; isolamento de memória e dados é testado.
9. Painel Médico mostra tendências e prioridades operacionais somente dos pacientes autorizados.
10. Nenhum novo requisito autoriza alterar prontuário definitivo, remover controles de segurança ou reestruturar módulos existentes.

## 34. Prioridade recomendada e decisões pendentes

As 13 inovações foram aprovadas para o escopo. Prioridade sugerida na resposta anterior, sem cronograma fechado: Meu dia; jornadas configuráveis/protocolos; resumo preparatório da consulta; central de funcionamento; simulador de rentabilidade. Demais funções permanecem incluídas, com sequência de implementação a definir.

Novas prioridades de decisão: composição/validação dos protocolos, avaliação e registros, cobrança/adesão, alternativa para não apto, protocolo versus único plano ativo, critérios de aptidão/reavaliação e etapas do acompanhamento.

Permanecem pendentes os detalhes de cada módulo e as decisões anteriores: balança/modelo/uso compartilhado/acesso clínico do Super ADM; dispositivos/estoque/telemetria; indicação/dependentes; inadimplência/cobrança por vidas; upgrade; integrações; vendas/comissões; 32 áreas; loja; IA/índices e segurança.

PRD permanece em construção. Comandos Lovable/Antigravity só serão gerados quando o usuário declarar as especificações prontas.

#### 5. Mercado corporativo — FUTURO / PREPARAÇÃO ARQUITETURAL

Permitir que clínicas futuramente ofertem programas de saúde a empresas. Não desenvolver agora portal corporativo completo sem priorização. Preparar separação de contratos e eventual vínculo de organização empregadora. Relatórios corporativos deverão ser **agregados e com proteção contra reidentificação**, sem acesso do empregador a prontuário, conversas, métricas individuais ou dados sensíveis por padrão. Avaliar base legal, finalidade, transparência, consentimento quando aplicável e risco de coerção em relações de trabalho.

#### Decisões adicionais e ordem de execução — adendo §§7 e 9

> **Registro histórico v0.11.1:** a pendência de nome do score abaixo foi superada pela seção 11 do adendo v0.11.3. VITALIDADE/JORNADA/ESCUDOS são os nomes vigentes; fórmulas, pesos e critérios operacionais ainda requerem validação conforme a distinção DEFINIDO/RECOMENDADO/PENDENTE. As decisões comerciais restantes continuam abertas.

Confirmar nomenclatura TM-3, quantidade anual do concierge, composição TM-4, lista/franquias das 32 especialidades, templates comerciais, limites de autonomia da clínica, APIs/WhatsApp/custos, entrega de hardware, regras de suplementos, nome do score e convenção de domínios. Índice VIVA é nome recomendado e provisório; não aprovado.

Etapa documental atual: PRD, diagnóstico, mapa de requisitos e plano incremental. Etapas de código e infraestrutura somente após autorização expressa, preservando backend/rotas, sem novo Prompt Zero nem reconstrução. Aprovação para DNS/produção será distinta da aprovação para código local. Mercado corporativo permanece futuro, sem portal completo nesta priorização.

#### Prioridade documental v0.11.3

Aplicar o plano incremental de VITALIDADE/JORNADA/ESCUDOS somente após autorização, preservando design e arquitetura. A primeira etapa autorizada é esta incorporação documental. Não ativar VITALIDADE numérica ou publicar parâmetros candidatos como definitivos. O catálogo /staus não foi alterado nesta etapa e continua precisando refletir estes requisitos após autorização para código.

#### Autorização posterior — VJE-1 local, 12/10/2026

Após a revisão documental, o proprietário autorizou somente contratos de metas/eventos, permissões e testes de isolamento locais. Cloud, DNS, infraestrutura, commit/push/deploy e cálculo numérico da VITALIDADE continuam excluídos. A autorização não aprova pesos, limiares ou fórmula nem libera VJE-2. Catálogo local de status atualizado, sem envio ao preview remoto.

#### Decisão do proprietário — JORNADA v1.0, ausência de dados e hidratação, 16/12/2026

Matriz JORNADA v1.0 **provisória, sem validação clínica**: Sono 20, Atividade física 20, Alimentação 20, Adesão medicamentosa 15, Hidratação 10, Bem-estar emocional 10, Outros compromissos de saúde 5. Pesos versionados e geridos pelo Super ADM com auditoria; normalização pelos critérios aplicáveis; dias sem registro não são zero nem regressão; ausência seletiva não infla; falha de sincronização fica fora da média; Origem não é atribuída sem avaliação válida; faixas dos cinco escudos mantidas. Meta diária de hidratação com teto técnico provisório de 5.000 mL (não é recomendação médica; consumo não truncado; sem bônus acima da meta). As regras v0.11.3 permanecem preservadas; a v1.0 é política versionada separada. Incompatibilidades, decisões de implementação e pendências em [DECISAO_JORNADA_V1_0_20261216.md](docs/DECISAO_JORNADA_V1_0_20261216.md). Implementação local nas migrações 050–052, sem aplicação ao Cloud.

#### Autorização de continuidade e homologação controlada — 17/12/2026

- "Outros compromissos de saúde" (5) repartido em check-in 2,5 e protocolo 2,5 (**aprovado**). Sem protocolo vinculado, o peso é excluído e redistribuído proporcionalmente; qualquer paciente pode alcançar 100. A matriz v1.0 continua provisória, versionada e pendente de homologação clínica.
- Registro de metas: "Realizei / Não realizei / Não informado". "Não informado" é ausência de registro: nunca é gravado nem apresentado ao médico como não adesão; pode reduzir a suficiência de dados e impedir nota inflada. Estados distintos: adesão confirmada, não adesão declarada, adesão desconhecida, meta não aplicável e falha técnica de sincronização. Interface mínima.
- Hidratação: teto provisório de 5.000 mL mantido; não é recomendação de consumo; registros acima do teto mantidos sem pontuação adicional. Exceções clínicas exigem profissional autorizado, justificativa e auditoria e **não estão ativadas** até definição e validação clínica.
- Cloud: lotes A (014+050), B (045+051) e C (052) aplicados atomicamente e verificados ([registro](docs/CLOUD_LOTES_A_B_C_APLICACAO_20261217.md)). Nenhuma política JORNADA criada ou ativada.
- Super ADM: painel "Pesos da JORNADA" com versões imutáveis, total, simulação de perfis, justificativa, situação provisória/homologada, ativação explícita e auditoria. A versão usada em cada avaliação fica registrada.
- Processamento da JORNADA no servidor a partir de registros persistidos, somente com política ativa autorizada, isolamento por clínica/paciente, idempotência e auditoria das transições de escudo. O frontend consome o resultado oficial do servidor.
- Homologação White Label: [plano para aprovação](docs/PLANO_HOMOLOGACAO_WHITE_LABEL_20261217.md). Nenhuma mudança de infraestrutura adicional antes da aprovação.
- Cloud: lotes D (017–019), E (020–024), F (025, 026, 043), G (027–029) e H (054) aplicados um a um, atomicamente, com impressões digitais, sondas sintéticas, RLS, isolamento e regressão de A–C verificados ([registro](docs/CLOUD_LOTES_D_H_APLICACAO_20261217.md)). Nenhuma chave de roteamento, domínio ativo ou política JORNADA criados.
- Migração 053 ("Não realizei"): **bloqueada**; só com a publicação coordenada da develop ([plano](docs/PLANO_PUBLICACAO_COORDENADA_053_20261217.md)), porque a `main` atual não lê o novo estado.
- Chaves de roteamento: [proposta](docs/PROPOSTA_CHAVES_ROTEAMENTO_20261217.md) (Ed25519 gerada pelo proprietário, privada só no cofre do servidor, banco guarda apenas o resumo da pública, cadastro auditado pela futura 055). Nenhuma chave criada.
- Primeira clínica de homologação: [plano definitivo](docs/PLANO_PRIMEIRA_CLINICA_WHITE_LABEL_20261217.md) com endpoints, segredos, DNS, TLS, permissões e contas sintéticas ainda necessários.
- Pulseira H59: [auditoria e roteiro BLE](docs/PLANO_PULSEIRA_H59_BLE_20261217.md) e ferramenta local de diagnóstico somente leitura (`tools/h59-diagnostico`), apenas com serviços padrão do Bluetooth SIG. Compatibilidade continua não confirmada até o teste físico.

#### Homologação White Label e integração H59 — 17/12/2026

- Endpoints do ciclo de domínio (somente Super ADM, `/api/platform/domain-lifecycle`): emissão e verificação do desafio DNS (DNS sobre HTTPS, dois resolvedores concordando), desafio de roteamento, verificação com recibo, ativação, estado operacional e chaves. Rota pública `/.well-known/plugpix-routing` assinada com Ed25519. Reaproveitam as bibliotecas existentes; isolamento por domínio, proteção contra reaproveitamento de provas, expiração, idempotência e auditoria cobertos por testes ponta a ponta. **Ativação de domínio desligada por padrão**; nenhum domínio real ativado.
- Migração 055 (chaves de roteamento: cadastro e ativação auditados, rotação com até 2 chaves, auditoria imutável) implementada e verificada **localmente** (lote J); não aplicada no Cloud. Nenhuma chave de produção criada.
- ~~Lacuna: renovação da concessão de domínio ativo~~ — substituída pela regra definitiva abaixo (vinculação permanente, 056). A verificação HTTPS fixada roda pelo verificador Node; o Cloudflare Workers não a suporta.
- [Pacote de publicação coordenada](docs/PACOTE_PUBLICACAO_COORDENADA_20261217.md): conteúdo da develop, ordem com a 053 (I antes de J regenerado), segredos, reversão. Aguardando autorização; `main` intocada.
- [Backup e recuperação](docs/BACKUP_RECUPERACAO_INVESTIGACAO_20261217.md): arquivamento contínuo de WAL ativo e sem falhas no Cloud, mas backup restaurável **não confirmado**; scripts de reversão não são backup.
- Pulseira H59: [roteiro da primeira sessão física](docs/H59_SESSAO_TESTE_FISICO_1.md), somente leitura e sem o aplicativo do fabricante. Nenhuma métrica é presumida antes do teste.

#### Regra definitiva: vinculação permanente do domínio White Label — 17/12/2026

Substitui a interpretação anterior sobre renovação periódica.

1. O desafio de titularidade DNS e a prova de roteamento da ativação inicial podem ter validade temporária; precisam estar vigentes **no momento da ativação**.
2. Depois de verificado e ativado, o domínio permanece vinculado à clínica **por prazo indeterminado**. Não há renovação periódica da vinculação, nem repetição periódica da configuração DNS pela clínica.
3. A expiração do desafio ou da prova inicial, a rotação, expiração ou revogação das chaves de roteamento e falhas temporárias de DNS **não desativam nem desvinculam** um domínio homologado.
4. Monitoramento de DNS, disponibilidade e certificados é automático, apenas observacional e não altera a vinculação.
5. Suspensão por incidente de segurança segue critérios objetivos, auditáveis e previamente definidos (a definir pelo proprietário). Alteração ou desvinculação exige autorização e auditoria.
6. Registro externo do domínio e renovação do certificado TLS são responsabilidades distintas da vinculação dentro da Techmedicina.

Implementação local: migração 056 (no lote J), testes de permanência após 7, 30 e 365 dias, após a expiração da prova inicial e após a rotação de chaves, com isolamento e anti-apropriação preservados. [Documento técnico](docs/REGRA_VINCULACAO_PERMANENTE_DOMINIOS_20261217.md). Não aplicada no Cloud.
