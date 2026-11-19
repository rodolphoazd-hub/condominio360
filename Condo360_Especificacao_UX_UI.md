# Condo360 — Especificação UX/UI e PWA

**Versão:** 1.0 (protótipo de validação)  
**Data:** 18/11/2026  
**Produto:** Plataforma SaaS de gestão operacional e comunicação condominial  
**Público:** Administradoras, síndicos e moradores  
**Formato inicial:** Web responsiva / PWA  
**Status:** Conceito de interface e fluxos demonstrativos; não homologado para produção

## 1. Objetivos e limites

O Condo360 deve centralizar a comunicação, os chamados, as reservas, os documentos e a manutenção básica de condomínios. A experiência prioriza: (1) executar tarefas com poucos passos; (2) mostrar status e responsáveis; (3) preservar contexto de condomínio e unidade; (4) reduzir a dependência de conversas dispersas.

O protótipo demonstra fluxos navegáveis com persistência local, **sem servidor, APIs, autenticação segura, processamento financeiro, documentos reais ou sincronização multiusuário**. Não deve ser utilizado com dados de pessoas reais. O futuro produto seguirá modelo multi-tenant com autorização e rastreabilidade no backend.

## 2. Product UX Principles

| Princípio | Aplicação prática | Sinal de sucesso |
|---|---|---|
| Clareza de contexto | Condomínio atual visível e selecionável para administradora | Usuário entende onde está operando |
| Informação primeiro | Títulos, status e próximos passos antes de detalhes | Demanda identificável na primeira leitura |
| Autosserviço | Morador abre e acompanha chamados e faz reservas | Menos intervenções manuais |
| Controle com transparência | Síndico e administradora visualizam atividades e pendências | Menos solicitações sem responsável |
| Segurança perceptível | Ações limitadas por perfil; estados de confirmação | Usuário compreende o que pode fazer |
| Simplicidade responsiva | Mesmos fluxos em desktop e dispositivos móveis | Tarefas críticas concluídas no celular |

## 3. Arquitetura da informação

```text
Login
└─ Aplicação autenticada (demo)
   ├─ Visão geral (dashboard)
   │  ├─ Indicadores e distribuição de chamados
   │  ├─ Atividades recentes
   │  └─ Acessos rápidos
   ├─ Comunicação
   │  ├─ Lista e pesquisa
   │  └─ Criar comunicado [administradora, síndico]
   ├─ Chamados
   │  ├─ Lista por status
   │  ├─ Novo chamado [todos]
   │  └─ Gerenciar chamado [administradora, síndico]
   ├─ Reservas
   │  ├─ Catálogo de áreas
   │  ├─ Minhas / próximas reservas
   │  ├─ Agendar [todos]
   │  └─ Cancelar [proprietário da reserva, gestão]
   ├─ Documentos
   │  ├─ Lista, pesquisa e categoria
   │  ├─ Baixar resumo demonstrativo [conforme visibilidade]
   │  └─ Cadastrar metadados [administradora, síndico]
   ├─ Manutenção
   │  ├─ Quadro por status
   │  ├─ Criar ordem [administradora, síndico]
   │  └─ Atualizar status [administradora, síndico]
   └─ Meu perfil
      ├─ Contexto de acesso
      ├─ Trocar perfil
      └─ Restaurar base demonstrativa
```

**Rotas hash do protótipo:** `#/dashboard`, `#/comunicacao`, `#/chamados`, `#/reservas`, `#/documentos`, `#/manutencao`, `#/perfil`. O histórico do navegador funciona com as rotas; em produção, migrar para roteamento com URLs semânticas e guards do servidor.

## 4. Personas e autorização conceitual

| Capacidade | Administradora | Síndico | Morador |
|---|---|---|---|
| Dashboard | Consolidado ou por condomínio | Condomínio vinculado | Apenas dados relacionados ao seu escopo |
| Seleção de condomínio | Sim, todos os administrados | Fixo | Fixo |
| Comunicação | Criar / consultar / fixar | Criar / consultar / fixar | Ler comunicados dirigidos ao público |
| Chamados | Criar, consultar e atualizar | Criar, consultar e atualizar | Criar e consultar os próprios |
| Reservas | Criar e cancelar | Criar e cancelar | Criar e cancelar as próprias |
| Documentos | Gerenciar e consultar | Gerenciar e consultar | Consultar documentos públicos |
| Manutenção | Criar e atualizar | Criar e atualizar | Consultar tarefas públicas |
| Base de dados | Acesso demonstrativo amplo | Escopo do condomínio | Escopo restrito |

**Observação de segurança:** as regras de permissão do protótipo são *filtros de interface*, não enforcement de backend. Nenhuma delas substitui autorização de servidor, RBAC/ABAC, segregação de tenant, auditoria e testes de acesso cruzado.

## 5. Layout e responsividade

### Desktop (>= 901 px)

- Sidebar fixa à esquerda com 252 px (213 px em largura intermediária); marca, navegação, bloco informativo e identidade do usuário.
- Topbar de 76 px com breadcrumb contextual, seleção de condomínio para administradora e ação de avisos.
- Área principal com largura elástica, padding 30–34 px, grid de quatro KPIs e painéis complementares.
- Quadros e listas: tabelas densas onde fizer sentido; cartões para decisões e ações.

### Tablet (651–900 px)

- Sidebar ocultada em um drawer de navegação acionado pelo menu.
- KPIs em duas colunas; seções principais em uma coluna quando necessário.
- Área útil com padding reduzido e controles adaptativos.

### Mobile (<= 650 px)

- Drawer lateral, cabeçalho compacto, painéis empilhados e formulários em coluna única.
- Cartões de áreas comuns em configuração horizontal.
- Listas com título, status, metadados relevantes e ação principal visíveis.
- Diálogos como bottom sheets com altura máxima e rolagem interna.
- Busca ocupa largura total; ações primárias podem expandir conforme espaço.

**Menor viewport-alvo para revisão manual:** 320 px de largura. Priorizar ausência de rolagem horizontal e alvos de toque com dimensão adequada.

## 6. Design system

### 6.1 Tokens principais

| Token | Valor | Uso |
|---|---|---|
| `--nav` | `#102D45` | Sidebar e identidade institucional |
| `--ink` | `#142D42` | Texto principal |
| `--ink2` | `#486072` | Texto auxiliar |
| `--muted` | `#748597` | Metadados e descrições |
| `--bg` | `#F4F7FB` | Fundo de aplicação |
| `--paper` | `#FFFFFF` | Superfícies e cartões |
| `--accent` | `#0B8988` | Ação principal e destaques |
| `--accent-soft` | `#E1F6F3` | Elementos informativos |
| `--line` | `#E1E9EF` | Divisores e bordas |
| `--red` | `#C64754` | Atenção, cancelamento e prioridade alta |
| `--amber` | `#D28A17` | Acompanhamento / alerta |
| `--green` | `#138963` | Concluído / resolvido |

### 6.2 Tipografia e grid

- Fonte: `Inter`, quando instalada no sistema; fallback para `-apple-system`, `Segoe UI`, sans-serif; nenhum arquivo de fonte embutido.
- Escala: título de página 25–29 px; seções 20 px; item 13–16 px; metadados 10–12 px.
- Espaçamento-base: 4 / 8 / 12 / 16 / 24 / 32 px.
- Raio de borda: 10–18 px conforme elemento.
- Cartões com contorno discreto e sombra de baixa intensidade.
- Ícones de linha SVG internos (sem CDN), com rótulos de texto complementares.

### 6.3 Componentes

| Componente | Estados essenciais |
|---|---|
| Botão primário | Normal, hover, focus, disabled, loading (produção) |
| Botão secundário | Normal, hover, focus, disabled |
| Campos | Vazio, preenchido, obrigatório, inválido, disabled |
| Seletor | Selecionado, aberto, inválido |
| Tag de status | Aberto, em atendimento, resolvido, encerrado, planejada, em execução, concluída |
| Cartão de KPI | Título, valor, ajuda contextual, ícone |
| Item de lista | Título, metadados, status, ação contextual |
| Modal | Título, conteúdo, botão cancelar, ação primária, fechamento via Escape |
| Toast | Sucesso ou erro, região com anúncio acessível |
| Empty state | Ícone, mensagem e orientação para próxima ação |
| Offline banner | Leitura permitida; alterações desabilitadas |

**Acessibilidade-alvo para produto:** WCAG 2.2 nível AA. O código demonstra fundamentos sem certificação formal. Validar contraste final, foco, semântica, zoom a 200%, navegação por teclado, leitores de tela e tamanho mínimo de alvos.

## 7. Telas e comportamentos

### 7.1 Login

**Objetivo:** acessar o sistema e testar a visão por perfil.

- Campos: e-mail, senha.
- Validação: HTML5 + comparação com contas fictícias.
- Ação: Entrar; atalhos para Administradora, Síndico e Morador.
- Feedback: toast para login e erro de credenciais.
- Estados: inicial, inválido, autenticado.
- **Protótipo:** a senha está no frontend e nunca deve ser usada em produção. Autenticação real exigirá um provedor de identidade.

### 7.2 Dashboard

**Objetivo:** permitir entendimento rápido do estado da operação.

- Quatro KPIs: chamados abertos, chamados prioritários, reservas futuras, manutenção pendente.
- Atividade recente: comunicados e ocorrências.
- Panorama: distribuição de chamados por status.
- Acesso rápido: Comunicação, Chamados, Reservas.
- Filtro de condomínio para administradora; síndico e morador enxergam apenas seu escopo simulado.
- Estado vazio quando não houver registros relevantes.

### 7.3 Comunicação

**Objetivo:** garantir acesso organizado a comunicados.

- Lista ordenada por fixação e data.
- Busca textual em título e mensagem; filtro de itens fixados.
- Publicação por gestão com título, condomínio, público, corpo e opção de destaque.
- Morador consulta apenas comunicados para todos; gestão consulta também comunicados internos.
- Estado de publicação deve refletir imediatamente na lista.

### 7.4 Chamados

**Objetivo:** registrar, rastrear e tratar solicitações.

- Novo chamado: condomínio, assunto, categoria, prioridade, unidade quando aplicável, descrição.
- Criação: protocolo gerado e status Aberto.
- Gestão: atualizar status e responsável.
- Lista: título, descrição, protocolo, prioridade, status, unidade, condomínio e data.
- Busca: título, protocolo, unidade e descrição; filtro por status.
- Morador visualiza apenas chamados de sua autoria.
- **Para produção:** acrescentar histórico imutável, comentários, anexos, SLA, notificações e autorização de escopo no backend.

### 7.5 Reservas

**Objetivo:** tornar o agendamento de espaços fácil e auditável.

- Catálogo: salão, churrasqueira, espaço gourmet, capacidade e faixa de funcionamento.
- Modal: condomínio, espaço, data e horário.
- Regras demonstradas: data entre hoje e +90 dias e bloqueio de mesmo condomínio + espaço + data + horário.
- Lista de reservas futuras com opção de cancelar quando autorizada.
- **Para produção:** duração real, bloqueios, regras de condomínio, concorrência transacional, aprovação e taxas.

### 7.6 Documentos

**Objetivo:** facilitar o acesso a documentos autorizados.

- Lista com título, categoria, condomínio, visibilidade e data.
- Busca textual e filtro por categoria.
- Administração cadastra metadados; morador vê somente documentos públicos.
- Download gera arquivo de texto demonstrativo. Não existe upload real.
- **Para produção:** object storage privado, versões, pré-visualização, antivírus, URLs temporárias e política de retenção.

### 7.7 Manutenção

**Objetivo:** organizar ordens de serviço.

- Quadro com estados Planejada, Em execução e Concluída.
- Cartões: tipo, título, descrição, responsável, prazo, condomínio.
- Gestão cria tarefa e altera status; morador consulta apenas tarefas públicas.
- **Para produção:** equipamentos, evidências fotográficas, comentários, checklist, SLA e fornecedor.

### 7.8 Perfil

**Objetivo:** mostrar o papel ativo e permitir troca de persona na demonstração.

- Nome, e-mail, papel, condomínio e unidade quando aplicável.
- Ação: trocar perfil.
- Ação de reset da massa local, com confirmação explícita.

## 8. Fluxos críticos e critérios de UX

### FL-01 — Morador abre chamado

1. Entrar como Morador.
2. Navegar para **Chamados**.
3. Acionar **Novo chamado**.
4. Preencher título, categoria, prioridade e descrição.
5. Salvar.
6. Ver protocolo e status Aberto na própria lista.

**Critério:** a ação deve ser concluída em uma única tela modal e o resultado deve aparecer sem recarga completa.

### FL-02 — Gestão publica aviso

1. Entrar como Síndico ou Administradora.
2. Navegar para **Comunicação**.
3. Clicar em **Novo comunicado**.
4. Definir público, título e mensagem.
5. Publicar e verificar a lista.
6. Entrar como Morador e validar a segmentação.

**Critério:** comunicados internos não aparecem no perfil Morador.

### FL-03 — Morador reserva área

1. Entrar como Morador.
2. Navegar para **Reservas**.
3. Selecionar espaço, data e horário.
4. Salvar e encontrar a reserva na lista.
5. Repetir a operação no mesmo horário.
6. Receber aviso de conflito.

**Critério:** um horário já confirmado não poderá ser duplicado no mesmo espaço e condomínio.

### FL-04 — Síndico acompanha manutenção

1. Entrar como Síndico.
2. Ir para **Manutenção**.
3. Criar uma ordem de serviço.
4. Encontrá-la na coluna Planejada.
5. Atualizar status para Em execução.
6. Ver a tarefa na coluna correspondente.

**Critério:** a organização por status deve responder imediatamente à alteração.

## 9. Comportamentos de sistema

### 9.1 Filtros e busca

Busca local sem limite de caracteres e sem dependência de rede; valores escapados antes de montar HTML. Filtragem combina texto e estado/categoria, sem paginação por se tratar de conjunto demonstrativo reduzido.

### 9.2 Feedback

- Sucesso: toast no canto inferior do desktop; largura adaptada no celular.
- Erro de negócio: toast com explicação específica e formulário preservado.
- Cancelamento: confirmação antes de remover.
- Dados vazios: orientação objetiva, sem falsa indicação de falha.

### 9.3 PWA e offline

- Manifest com nome, `start_url`, `scope`, modo `standalone`, cores e ícones 192×192 / 512×512.
- Service Worker com cache de arquivos estáticos; não intercepta requisições de escrita.
- Offline: conteúdo de demonstração recuperado do navegador após cache; alterações bloqueadas pela UI.
- Sem Push Notifications, Background Sync ou atualização multiusuário neste artefato.
- Instalação exige contexto seguro (HTTPS) ou localhost para browsers compatíveis. `file://` pode permitir visualização, **não** valida instalação nem Service Worker.

## 10. Rastreabilidade com o plano de produto

| Tela / Fluxo | Histórias relacionadas | Requisitos de origem |
|---|---|---|
| Login e acesso | US-003, US-004 | RF-005, RF-006 |
| Navegação contextual | US-001, US-002 | RF-001 a RF-004 |
| Comunicação | US-005, US-006 | RF-007 a RF-009 |
| Chamados | US-007, US-008 | RF-010 a RF-012 |
| Reservas | US-010, US-011 | RF-014 a RF-016 |
| Documentos | US-012 | RF-017 |
| Manutenção | US-013 | RF-018 |
| Dashboard | US-014 | RF-019, RF-020 |
| PWA | US-016 | RF-022 |

**Fora do demonstrador:** US-009 (SLA completo), US-015 (auditoria persistente), notificações push, integração bancária, importação CSV, upload real, servidores e relatórios avançados. São requisitos de implementação do produto, não da prova visual.

## 11. Testes de aceitação da UX e do protótipo

| ID | Cenário | Resultado esperado |
|---|---|---|
| UX-01 | Credenciais do perfil de demo | Entrada no dashboard |
| UX-02 | Alternar persona | Menu e permissões alterados |
| UX-03 | Administradora escolhe condomínio | Indicadores e listagens filtrados |
| UX-04 | Criar comunicado público | Entrada aparece na lista e para o morador do condomínio |
| UX-05 | Criar comunicado de gestão | Entrada invisível para morador |
| UX-06 | Morador abre chamado | Protocolo e status Aberto |
| UX-07 | Gestão atualiza chamado | Novo status e responsável refletidos |
| UX-08 | Repetir reserva para mesmo slot | Bloqueio e mensagem de erro |
| UX-09 | Cancelar reserva própria | Reserva removida da agenda |
| UX-10 | Cadastrar metadados de documento | Novo item no catálogo |
| UX-11 | Solicitar download | Geração de arquivo demonstrativo `.txt` |
| UX-12 | Criar OS e atualizar status | Cartão migra para coluna correta |
| UX-13 | Atualizar página | Base de demonstração permanece via localStorage |
| UX-14 | Modo offline após primeiro carregamento | App lê shell do cache e bloqueia mutações |
| UX-15 | Abrir menu em mobile | Navegação por drawer e retorno à tela |
| UX-16 | Navegação por teclado | Foco visível e modal fechável com Escape |

**Revisão antes da implementação real:** validação assistiva, testes de contraste, de zoom e em navegadores móveis. A aplicação demonstrativa não é evidência de conformidade completa.

## 12. Handoff para desenvolvimento

1. Consolidar regras por condomínio (quem pode publicar, reservar, cancelar e editar).
2. Validar nomenclaturas e estados com síndicos, administradoras e moradores.
3. Converter layout em componentes React/Next.js e tokens de tema.
4. Formalizar OpenAPI e modelos de domínio com IDs por tenant/condomínio.
5. Implementar OIDC, sessões, controle de permissões no backend e auditoria.
6. Criar integrações de documentos reais e notificações.
7. Validar PWA, segurança, performance e acessibilidade no ambiente de homologação.
8. Piloto com métricas de adoção, sucesso de tarefas e principais dificuldades de navegação.

## 13. Referências técnicas

- W3C — WCAG 2.2: https://www.w3.org/TR/WCAG22/
- MDN — Progressive Web Apps: https://developer.mozilla.org/pt-BR/docs/Web/Progressive_web_apps
- MDN — Making PWAs installable: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable

---

**Observação de escopo:** este documento é uma especificação UX/UI de protótipo funcional. Os resultados visuais e as regras demonstrativas orientam refinamento, mas não substituem análise jurídica, modelagem de dados, especificação de backend ou homologação para produção.
