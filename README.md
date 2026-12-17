# Condo360 — Gestão Inteligente de Condomínios

Plataforma completa de gestão condominial construída com arquitetura moderna **API REST (Laravel 13)** + **Portal Web (Next.js 16 / React 19)**, controle de acesso granular por perfis (RBAC/ACL dinâmico), autenticação em duas etapas (2FA) e central de notificações em tempo real.

---

## Arquitetura & Stack Tecnológica

### 1. Backend / API (`servidor/`)
- **Linguagem & Framework:** PHP 8.3+ e Laravel 13 (`^13.17`)
- **Autenticação:** Laravel Sanctum 4 (tokens Bearer para Web/App e token dedicado `notifications:read` para polling/push em segundo plano)
- **Controle de Acesso (ACL):** Spatie Laravel Permission 8 (`spatie/laravel-permission`) — 4 perfis oficiais com permissões dinâmicas configuráveis pelo Administrador
- **Banco de Dados:** SQLite em desenvolvimento local (compatível com MySQL/PostgreSQL via Eloquent ORM e migrations)
- **Observabilidade & Dev:** Laravel Telescope 5, Laravel Pail, Laravel Tinker 3
- **Qualidade & Testes:** Pest 5, Larastan / PHPStan 3, Laravel Pint

### 2. Portal Web (`web/`)
- **Framework & UI:** Next.js 16 (App Router + Turbopack) e React 19
- **Linguagem:** TypeScript 5
- **Estilização & Ícones:** Tailwind CSS 4 (`@tailwindcss/postcss`) e Lucide React (suporte nativo a tema **Claro**, **Escuro** e **Seguir o sistema**)
- **Comunicação & Sessão:** Axios, `js-cookie` e manifesto PWA
- **Qualidade & Testes:** Vitest 5, Testing Library (`@testing-library/react`, `user-event`), `jsdom` e ESLint 9

---

## Perfis de Acesso & Segurança

- **Administrador:** perfil full exclusivo, criado exclusivamente via CLI (`php artisan condo360:create-admin`). Gerencia condomínios, usuários, perfis e permissões ACL dinâmicas. Não pode ser criado ou promovido via API/interface.
- **Administradora do Condomínio:** vinculada ao seu condomínio, com acesso exclusivo à geração e manutenção da **Matriz do Condomínio** (blocos, andares, unidades e áreas comuns), além da gestão operacional.
- **Síndico:** gestão do condomínio vinculado, incluindo cadastros de unidades, fornecedores, funcionários, veículos, pets, documentos, convivência, chamados, manutenção, convenção e auditoria.
- **Morador:** visão dedicada com acesso rápido a painel, documentos essenciais, cadastro de veículos/bicicletas e pets, convivência (comunicados, reservas, ocorrências, telefones úteis e solicitação de mudança) e chamados.
- **Autenticação:** sem auto-cadastro público. Suporta login por e-mail e senha, acesso de morador via código temporário por e-mail e **2FA** via aplicativo autenticador (TOTP RFC 6238) ou código por e-mail.

---

## Módulos da Plataforma

| Área | Módulos |
| --- | --- |
| **Visão Geral** | Painel com KPIs em tempo real, atividade recente, panorama de chamados e acesso rápido |
| **Documentos** | Central de documentos essenciais, atas e regulamentos com controle de visibilidade e download |
| **Cadastros** | Unidades, Matriz do Condomínio (Administradora/Admin), Fornecedores, Funcionários, Veículos e Bicicletas, Pets, Usuários e Perfis + ACL (Admin) |
| **Convivência** | Comunicados, Reservas de áreas comuns (com trava transacional contra conflito), Registro de ocorrência, Telefones úteis e Solicitar mudança |
| **Operação** | Central de chamados com protocolo único (`CH-YYYY-XXXX`) e quadro Kanban de manutenção (`Planejada`, `Em execução`, `Concluída`) |
| **Sistema** | Dados do Condomínio, Convenção e Regimento Interno, Segurança (foto otimizada automaticamente + 2FA) e Auditoria |
| **Notificações** | Central de notificações no topo com badge em tempo real, marcação individual/em lote e suporte a Push do navegador |

---

## Como Executar Localmente

### Pré-requisitos
- PHP 8.3+ com extensões `sqlite3`, `pdo_sqlite`, `mbstring`, `openssl`, `fileinfo`
- Composer 2
- Node.js 20+ e npm

### 1. Backend (`servidor/`)
```bash
cd servidor
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --force
php artisan storage:link
php artisan condo360:create-admin
php artisan serve --host=127.0.0.1 --port=8000
```

### 2. Portal Web (`web/`)
```bash
cd web
npm install
npm run dev
```

A aplicação ficará disponível em:
- **Portal Web:** `http://localhost:3000`
- **API REST:** `http://127.0.0.1:8000/api/v1`

---

## Testes & Qualidade

### Backend (`servidor/`)
```bash
php artisan test --compact
vendor/bin/phpstan analyse --memory-limit=512M
vendor/bin/pint --test
```

### Frontend (`web/`)
```bash
npm test
npm run typecheck
npm run lint
npm run build
```

---

## Estrutura do Repositório

```text
.
├── servidor/          # API REST Laravel 13, migrations, models, controllers e testes Pest
├── web/               # Portal Web Next.js 16 + React 19 + Tailwind CSS 4 e testes Vitest
├── .gitignore
└── README.md
```
