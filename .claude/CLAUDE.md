# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## 🏢 Project Overview: Barão Hub

**Barão Hub** is a multi-tenant business management system for the Barão Group (Furniture & Lumber divisions). It uses **Synkra AIOS** (AI-Orchestrated System for Full Stack Development) for orchestrating development workflows through AI agents.

This is a **monorepo** with a **3-layer architecture**:
1. **Frontend** (`src/`) — React + TypeScript + Vite + TailwindCSS + Shadcn/UI
2. **Backend** (`backend/`) — NestJS + Prisma + PostgreSQL
3. **Supabase** — Multi-tenant secure backend with RLS policies

---

## 🗂️ Project Structure (Normalized - March 2026)

```
baron-uni-nexus/
├── src/                              # Frontend (React)
│   ├── core/                        # Portable utilities (NO module deps)
│   │   ├── registry/               # ModuleRegistry, type definitions
│   │   ├── ui/                     # Design system, form components
│   │   ├── hooks/                  # Custom hooks (useCompanyScope, etc)
│   │   └── lib/                    # Security, integrations, observability
│   ├── modules/                     # Business logic (system/area/niche structure)
│   │   ├── comercial/              # Sales, CRM, Marketing, Post-sales
│   │   │   ├── home/               # Commercial home/dashboard
│   │   │   ├── crm/nicho/madereira/        # Leads, contacts, negotiations
│   │   │   ├── vendas/nicho/madereira/     # Quotations, proposals
│   │   │   ├── marketing/nicho/madereira/  # Campaigns, copywriting, AI
│   │   │   └── [other areas]/
│   │   ├── operacional/            # Catalog, Stock, Logistics, Production
│   │   │   ├── catalogo/nicho/madereira/   # Product catalog, variations
│   │   │   ├── estoque/nicho/madereira/    # Stock management by level
│   │   │   ├── logistica/nicho/madereira/  # Delivery management
│   │   │   └── [other areas]/
│   │   ├── financeiro/             # Accounts, Cash flow, Pricing
│   │   │   ├── contas/             # A/R, A/P, cash flow (was financeiro/financeiro)
│   │   │   ├── contas/nicho/madereira/
│   │   │   └── precificacao/nicho/madereira/ # Pricing tables, markup
│   │   ├── gestao/                 # Management, Planning, RH, Partnerships
│   │   │   ├── direcionamento/     # Strategic planning (was gestao/gestao)
│   │   │   ├── direcionamento/nicho/madereira/
│   │   │   ├── rh/nicho/madereira/          # Human resources
│   │   │   ├── parceiros/nicho/madereira/   # Partnerships
│   │   │   └── indicadores/nicho/madereira/ # Indicators/metrics
│   │   ├── plataforma/             # Platform-wide: Live chat, Settings, Home, Integrations
│   │   │   ├── atendimento/        # Customer service, WhatsApp live
│   │   │   ├── home/               # Dashboard/main page
│   │   │   ├── configuracoes/      # User settings, integrations
│   │   │   └── sistema/            # Health, logs, system info
│   │   └── automations/            # Automation workflows (n8n, Zapier)
│   └── integrations/                # External APIs (Evolution, Chatwoot, etc)
│
├── backend/                          # NestJS Backend (Feature-based)
│   ├── src/
│   │   ├── [modules]/              # Feature modules (customers, sales, stock, etc)
│   │   ├── filters/                # Exception filters
│   │   ├── guards/                 # JWT, RLS guards
│   │   └── main.ts                 # App bootstrap
│   ├── prisma/
│   │   ├── schema.prisma           # Data model
│   │   └── migrations/             # Auto-generated migrations
│   └── package.json                # NestJS configuration
│
├── supabase/                         # Postgres backend
│   ├── migrations/                 # RLS policies, views, functions
│   └── functions/                  # Edge functions
│
└── docs/
    ├── stories/                    # Development stories (1.1, 1.2, etc)
    ├── architecture/               # Architecture decisions & patterns
    ├── refactoring/                # Refactoring documentation
    ├── WORKFLOW_E_ESTRUTURA.md     # Project structure guide
    ├── AI_CONTEXT.md               # AI-specific context
    └── [other documentation]/
```

**Note:** This structure was normalized in March 2026 via comprehensive refactoring:
- `comercial/comercial` → `comercial/home`
- `crm/nicho/madereira/comercial/` → `crm/nicho/madereira/` (flat)
- `financeiro/financeiro` → `financeiro/contas`
- `gestao/gestao` → `gestao/direcionamento`

See: `docs/refactoring/REFACTORING-EXECUTION-COMPLETE.md`

---

## 🎯 Architecture Principles

### 1. **Three-Layer Architecture**
- **Core Layer** (`src/core/`) — Portable utilities with ZERO dependencies on modules
  - Design tokens, form components, hooks, utilities
  - Never import from `modules/` or `integrations/`
- **Modules Layer** (`src/modules/`) — Business logic organized as `system/area/niche`
  - Frontend: DDD pattern by business domain (comercial, operacional, financeiro, gestao, plataforma)
  - Backend: Feature-based pattern (customers, sales, stock, products, finance, rh, etc)
  - Can import from `core/` and other modules
  - Each module can register itself in `ModuleRegistry`
  - ✅ 100% normalized as of March 2026 (see refactoring docs)
- **Integration Layer** (`src/integrations/`) — External API connectors
  - Isolated from business logic

### 2. **Module Dependencies (March 2026 Normalized)**
Most modules depend ONLY on Core layer (auth, common, prisma). However, **3 legitimate cross-module dependencies** exist:

| Dependency | Reason | Details |
|-----------|--------|---------|
| **RH → Auth** | Employee user creation | `CreateEmployeeUserService` needed for user onboarding |
| **Products → Stock** | Catalog validation | `CatalogValidationService` validates material existence |
| **Evolution → Chatwoot** | WhatsApp forwarding | `ChatwootService` routes incoming messages |

These are **ACCEPTED** and documented in: `docs/architecture/ACCEPTED-ARCHITECTURAL-DEPENDENCIES.md`

### 3. **Everything is a View**
The database uses an "abstraction layer" pattern:
- Frontend **never** accesses physical tables directly
- All CRUD operations point to **Updateable Views** (e.g., `vw_mod_crm_leads`)
- Views provide security (`security_invoker`), flexibility, and version control
- **Realtime** uses physical tables for WAL performance

### 4. **Multi-Tenancy**
Every table MUST include:
```sql
hub_company_id UUID REFERENCES core_hub_companies(id)
scope_set_id UUID REFERENCES core_hub_scope_sets(id)
is_global BOOLEAN DEFAULT false
effective_scope VARCHAR(50) DEFAULT 'per_company'
```

Filter queries with `useCompanyScope()` hook and apply **RLS policies** to all tables.

### 4. **Design Tokens (CSS Variables)**
ALWAYS use design tokens, never hardcode colors:
```tsx
❌ className="bg-blue-500"
✅ className="bg-[--color-primary]"

❌ style={{ color: '#10b981' }}
✅ const color = useSemanticColor('success')
```

---

## 📋 Naming Conventions

| Type | Convention | Example |
|------|-----------|---------|
| React Components | PascalCase | `ProductWizard.tsx`, `UserCard.tsx` |
| Custom Hooks | camelCase + `use` prefix | `useCompanyScope.ts`, `useAuth.ts` |
| Folders | kebab-case | `user-management/`, `product-catalog/` |
| Module Folders | lowercase, descriptive | `home`, `contas`, `direcionamento` (NOT repeated names) |
| SQL Tables/Views | snake_case + prefix | `core_users`, `mod_crm_leads`, `vw_mod_crm_leads` |
| Fields | snake_case everywhere | `first_name`, `product_id`, `created_at` |
| Constants | SCREAMING_SNAKE_CASE | `DEFAULT_PAGE_SIZE`, `MAX_UPLOAD_MB` |

---

## 📁 Frontend Module Organization (Normalized - March 2026)

### The Standard (Official)

Every module MUST follow this exact structure:

```
src/modules/[SYSTEM]/[AREA]/
├── nicho/
│   ├── madereira/                          ← Niche-specific implementation
│   │   ├── components/         (REQUIRED)  ← React components
│   │   ├── config/             (REQUIRED)  ← Menu & module config
│   │   ├── hooks/              (REQUIRED)  ← Custom React hooks
│   │   ├── pages/              (REQUIRED)  ← Page components
│   │   ├── types/              (REQUIRED)  ← TypeScript types
│   │   ├── utils/              (REQUIRED)  ← Helper functions
│   │   ├── [AreaName]Module.tsx (REQUIRED)  ← Entry point
│   │   └── index.ts            (REQUIRED)  ← Barrel export
│   │
│   └── corretora/                         ← Another niche (same structure)
│
├── _base/                      (OPTIONAL)  ← Shared between niches
│   ├── components/
│   ├── hooks/
│   └── types/
│
└── index.tsx                   (REQUIRED)  ← System/area entry point
```

### Optional Folders (Add Only If Needed)

Add these ONLY when your module actually needs them:

```
├── database/      ← DB queries/operations
├── repositories/  ← Repository pattern
├── schemas/       ← Validation (Zod, etc)
├── constants/     ← Module-specific constants
├── lib/          ← Internal library code
├── context/      ← React Context for state
├── settings/     ← Settings UI
└── docs/         ← Module documentation
```

### Rules (STRICT)

#### ✅ MUST DO

1. **Every module has ALL 8 required folders**
   - `components/`, `config/`, `hooks/`, `pages/`, `types/`, `utils/`
   - `[AreaName]Module.tsx`, `index.ts`

2. **Use _base for code shared between niches**
   ```
   comercial/crm/_base/        ← Shared between madereira & corretora
   ├── components/ContactForm.tsx
   └── hooks/useContactData.ts
   ```

3. **No Duplicate Names** — Area MUST NOT repeat system name
   - ❌ `comercial/comercial/` → ✅ `comercial/home/`
   - ❌ `financeiro/financeiro/` → ✅ `financeiro/contas/`
   - ❌ `gestao/gestao/` → ✅ `gestao/direcionamento/`

4. **Flat Niche Structure** — NO subfolders between area and niche
   - ❌ `crm/nicho/madereira/comercial/components/`
   - ✅ `crm/nicho/madereira/components/`

#### ❌ MUST NOT DO

- ❌ Use `shared/` folder (use `_base/` instead)
- ❌ Create `services/` folder (use `hooks/` for logic)
- ❌ Create `store/` folder (use `context/` if needed)
- ❌ Skip any required folder
- ❌ Duplicate folder structures across modules

### Module-to-Module Mapping (Frontend → Backend)

```
Frontend                          Backend
╔═══════════════════════════════════════════════════════════════╗
comercial/crm/                   ← → backend/src/customers/
comercial/vendas/                ← → backend/src/sales/
comercial/marketing/             ← → backend/src/marketing/
operacional/catalogo/            ← → backend/src/products/
operacional/estoque/             ← → backend/src/stock/
financeiro/contas/               ← → backend/src/finance/
gestao/direcionamento/           ← → backend/src/internal-management/
gestao/rh/                       ← → backend/src/rh/
gestao/parceiros/                ← → backend/src/partners/
plataforma/atendimento/          ← → backend/src/chatwoot/evolution/messaging/
╚═══════════════════════════════════════════════════════════════╝
```

**See:** `docs/architecture/MODULE-STRUCTURE-STANDARD.md` (complete guide)

---

## 🚀 Development Commands

### Frontend

```bash
# Development
npm run dev                          # Start Vite dev server (port 5173)
npm run build                        # Production build
npm run build:dev                    # Development build with source maps

# Quality
npm run lint                         # Check code style (ESLint)
npm run typecheck                    # Type checking (TypeScript)

# Testing (when available)
npm test                             # Run unit tests
npm run test:watch                   # Watch mode
```

### Backend

```bash
# Development
cd backend
npm run start:dev                    # NestJS watch mode

# Quality & Testing
npm run lint                         # ESLint check + fix
npm run format                       # Prettier format
npm run test                         # Jest tests
npm run test:watch                   # Watch mode
npm run test:cov                     # Coverage report
npm run test:e2e                     # E2E tests

# Production
npm run build                        # Compile NestJS
npm run start:prod                   # Start compiled server
```

### Database

```bash
# Prisma (from backend/)
npx prisma migrate dev               # Create and apply migrations
npx prisma migrate deploy            # Apply migrations to prod
npx prisma generate                  # Generate Prisma client
npx prisma studio                    # Visual DB browser

# Supabase (if using local dev)
supabase start                       # Start local Supabase
supabase stop                        # Stop local Supabase
```

---

## ✅ Pre-Implementation Checklist

Before starting any story, verify:

1. **Story Status** — Is it marked `Ready` by @po (Product Owner)?
2. **Dependencies** — Are all prerequisite stories completed?
3. **Acceptance Criteria** — Are they clear and testable?
4. **Scope** — Are IN/OUT sections well-defined?
5. **File List** — Is it updated from previous work?

---

## 🎨 Design System & Styling

### Using Design Tokens

```tsx
// ❌ BAD: Hardcoded colors
<button className="bg-blue-500 text-white">Click</button>

// ✅ GOOD: Design tokens
<button className="bg-[--color-primary] text-[--color-text-inverse]">
  Click
</button>
```

### Component Examples

- **Core Components** — `src/core/ui/components/` (reusable across modules)
- **Design Tokens** — `src/core/ui/design-tokens/`
- **Forms** — `src/core/ui/forms/components/`
- **Module-Specific** — `src/modules/[system]/[area]/[module]/components/`

---

## 🔐 Multi-Tenancy & Security

### Company Scope Hook

```tsx
const { companyId, scopeSetId } = useCompanyScope();

// Always filter queries
const data = await supabase
  .from('vw_mod_crm_leads')
  .select('*')
  .eq('hub_company_id', companyId);
```

### RLS Policies

ALL tables must have RLS policies that check `hub_company_id` against the current user's company.

```sql
CREATE POLICY "users_can_access_own_company" ON core_users
FOR SELECT USING (hub_company_id = auth.jwt() -> 'company_id'::text::uuid);
```

---

## 📝 Architecture & Code Rules

Key rules that Claude Code must follow:

1. **Imports** — Always use `@/` alias (never `../../../`)
   - All 108 backend imports standardized (March 2026)
   - Pre-commit hooks validate this automatically

2. **Naming** — PascalCase (components), camelCase (hooks), kebab-case (folders), snake_case (SQL)
   - Module folders must be descriptive and NOT repeat parent system name
   - See: Naming Conventions section above

3. **Design** — Always use design tokens, NEVER hardcode colors
   - `bg-[--color-primary]` instead of `bg-blue-500`

4. **Multi-Tenancy** — Always include company_id/scope_set_id in SQL tables
   - Apply RLS policies to all tables
   - Filter with `useCompanyScope()` hook

5. **Module Structure** — Follow DDD pattern for frontend, feature-based for backend
   - Frontend: `system/area/nicho/[implementation]`
   - Backend: `backend/src/[feature]/[module]/`
   - See: Frontend Module Organization section above

6. **Documentation** — Add JSDoc to components, create README.md for new modules
   - Document module public APIs in `index.ts` barrel exports

7. **Language** — Respond in Portuguese (PT-BR) when appropriate

---

## 🏗️ Architecture Validation

The system includes automated validation to maintain architecture standards:

```bash
# Run architecture validation manually
bash scripts/validate-architecture.sh

# Pre-commit hook runs this automatically
# Prevents commits that violate:
# ✓ No relative imports in backend
# ✓ No circular dependencies
# ✓ All modules have index.ts barrel exports
# ✓ Core layer has no module dependencies
```

**Status:** ✅ 100% compliant as of March 2026
- **Build:** PASSING
- **Imports:** 108/108 standardized
- **Modules:** 19/19 have barrel exports
- **Circular deps:** 0 detected

See: `docs/architecture/PHASE-3-CI-CD.md`

---

## ⚡ NEVER / ALWAYS Rules

### NEVER

- Implement without showing options first (always use 1, 2, 3 format)
- Delete/remove content without asking first
- Delete anything created in the last 7 days without explicit approval
- Change something that was already working
- Pretend work is done when it isn't
- Process batch without validating one first
- Add features that weren't requested
- Use mock data when real data exists in database
- Explain/justify when receiving criticism (just fix it)
- Trust AI/subagent output without verification
- Create from scratch when similar exists in squads/

### ALWAYS

- Present options as "**1.** X, **2.** Y, **3.** Z" format
- Use `AskUserQuestion` tool for clarifications
- Check `squads/` and existing components before creating new
- Read COMPLETE schema before proposing database changes
- Investigate root cause when error persists (don't just retry)
- Commit before moving to next task
- Create handoff in `docs/sessions/YYYY-MM/` at end of session

---

## 🤖 Synkra AIOS Development Rules for Claude Code

You are working with Synkra AIOS, an AI-Orchestrated System for Full Stack Development.

<!-- AIOS-MANAGED-START: core-framework -->
## Core Framework Understanding

Synkra AIOS is a meta-framework that orchestrates AI agents to handle complex development workflows. Always recognize and work within this architecture.
<!-- AIOS-MANAGED-END: core-framework -->

<!-- AIOS-MANAGED-START: agent-system -->
## Agent System

### Agent Activation
- Agents are activated with @agent-name syntax: @dev, @qa, @architect, @pm, @po, @sm, @analyst
- The master agent is activated with @aios-master
- Agent commands use the * prefix: *help, *create-story, *task, *exit

### Agent Context
When an agent is active:
- Follow that agent's specific persona and expertise
- Use the agent's designated workflow patterns
- Maintain the agent's perspective throughout the interaction
<!-- AIOS-MANAGED-END: agent-system -->

## Development Methodology

### Story-Driven Development
1. **Work from stories** - All development starts with a story in `docs/stories/`
2. **Update progress** - Mark checkboxes as tasks complete: [ ] → [x]
3. **Track changes** - Maintain the File List section in the story
4. **Follow criteria** - Implement exactly what the acceptance criteria specify

### Code Standards
- Write clean, self-documenting code
- Follow existing patterns in the codebase
- Include comprehensive error handling
- Add unit tests for all new functionality
- Use TypeScript/JavaScript best practices

### Testing Requirements
- Run all tests before marking tasks complete
- Ensure linting passes: `npm run lint`
- Verify type checking: `npm run typecheck`
- Add tests for new features
- Test edge cases and error scenarios

<!-- AIOS-MANAGED-START: framework-structure -->
## AIOS Framework Structure

```
aios-core/
├── agents/         # Agent persona definitions (YAML/Markdown)
├── tasks/          # Executable task workflows
├── workflows/      # Multi-step workflow definitions
├── templates/      # Document and code templates
├── checklists/     # Validation and review checklists
└── rules/          # Framework rules and patterns

docs/
├── stories/        # Development stories (numbered)
├── prd/            # Product requirement documents
├── architecture/   # System architecture documentation
└── guides/         # User and developer guides
```
<!-- AIOS-MANAGED-END: framework-structure -->

## Workflow Execution

### Task Execution Pattern
1. Read the complete task/workflow definition
2. Understand all elicitation points
3. Execute steps sequentially
4. Handle errors gracefully
5. Provide clear feedback

### Interactive Workflows
- Workflows with `elicit: true` require user input
- Present options clearly
- Validate user responses
- Provide helpful defaults

## Best Practices

### When implementing features:
- Check existing patterns first
- Reuse components and utilities
- Follow naming conventions
- Keep functions focused and testable
- Document complex logic

### When working with agents:
- Respect agent boundaries
- Use appropriate agent for each task
- Follow agent communication patterns
- Maintain agent context

### When handling errors:
```javascript
try {
  // Operation
} catch (error) {
  console.error(`Error in ${operation}:`, error);
  // Provide helpful error message
  throw new Error(`Failed to ${operation}: ${error.message}`);
}
```

## Git & GitHub Integration

### Commit Conventions
- Use conventional commits: `feat:`, `fix:`, `docs:`, `chore:`, etc.
- Reference story ID: `feat: implement IDE detection [Story 2.1]`
- Keep commits atomic and focused

### GitHub CLI Usage
- Ensure authenticated: `gh auth status`
- Use for PR creation: `gh pr create`
- Check org access: `gh api user/memberships`

<!-- AIOS-MANAGED-START: aios-patterns -->
## AIOS-Specific Patterns

### Working with Templates
```javascript
const template = await loadTemplate('template-name');
const rendered = await renderTemplate(template, context);
```

### Agent Command Handling
```javascript
if (command.startsWith('*')) {
  const agentCommand = command.substring(1);
  await executeAgentCommand(agentCommand, args);
}
```

### Story Updates
```javascript
// Update story progress
const story = await loadStory(storyId);
story.updateTask(taskId, { status: 'completed' });
await story.save();
```
<!-- AIOS-MANAGED-END: aios-patterns -->

## Environment Setup

### Required Tools
- Node.js 18+
- GitHub CLI
- Git
- Your preferred package manager (npm/yarn/pnpm)

### Configuration Files
- `.aios/config.yaml` - Framework configuration
- `.env` - Environment variables
- `aios.config.js` - Project-specific settings

<!-- AIOS-MANAGED-START: common-commands -->
## Common Commands

### AIOS Master Commands
- `*help` - Show available commands
- `*create-story` - Create new story
- `*task {name}` - Execute specific task
- `*workflow {name}` - Run workflow

### Development Commands
- `npm run dev` - Start development
- `npm test` - Run tests
- `npm run lint` - Check code style
- `npm run build` - Build project
<!-- AIOS-MANAGED-END: common-commands -->

## Debugging

### Enable Debug Mode
```bash
export AIOS_DEBUG=true
```

### View Agent Logs
```bash
tail -f .aios/logs/agent.log
```

### Trace Workflow Execution
```bash
npm run trace -- workflow-name
```

## Claude Code Specific Configuration

### Performance Optimization
- Prefer batched tool calls when possible for better performance
- Use parallel execution for independent operations
- Cache frequently accessed data in memory during sessions

### Tool Usage Guidelines
- Always use the Grep tool for searching, never `grep` or `rg` in bash
- Use the Task tool for complex multi-step operations
- Batch file reads/writes when processing multiple files
- Prefer editing existing files over creating new ones

### Session Management
- Track story progress throughout the session
- Update checkboxes immediately after completing tasks
- Maintain context of the current story being worked on
- Save important state before long-running operations

### Error Recovery
- Always provide recovery suggestions for failures
- Include error context in messages to user
- Suggest rollback procedures when appropriate
- Document any manual fixes required

### Testing Strategy
- Run tests incrementally during development
- Always verify lint and typecheck before marking complete
- Test edge cases for each new feature
- Document test scenarios in story files

### Documentation
- Update relevant docs when changing functionality
- Include code examples in documentation
- Keep README synchronized with actual behavior
- Document breaking changes prominently

---
*Synkra AIOS Claude Code Configuration v2.0*

---

<!-- AIOX-MANAGED SECTIONS -->
<!-- These sections are managed by AIOX. Edit content between markers carefully. -->
<!-- Your custom content above will be preserved during updates. -->

<!-- AIOX-MANAGED-START: core-framework -->
## Core Framework Understanding

Synkra AIOX is a meta-framework that orchestrates AI agents to handle complex development workflows. Always recognize and work within this architecture.
<!-- AIOX-MANAGED-END: core-framework -->

<!-- AIOX-MANAGED-START: constitution -->
## Constitution

O AIOX possui uma **Constitution formal** com princípios inegociáveis e gates automáticos.

**Documento completo:** `.aiox-core/constitution.md`

**Princípios fundamentais:**

| Artigo | Princípio | Severidade |
|--------|-----------|------------|
| I | CLI First | NON-NEGOTIABLE |
| II | Agent Authority | NON-NEGOTIABLE |
| III | Story-Driven Development | MUST |
| IV | No Invention | MUST |
| V | Quality First | MUST |
| VI | Absolute Imports | SHOULD |

**Gates automáticos bloqueiam violações.** Consulte a Constitution para detalhes completos.
<!-- AIOX-MANAGED-END: constitution -->

<!-- AIOX-MANAGED-START: sistema-de-agentes -->
## Sistema de Agentes

### Ativação de Agentes
Use `@agent-name` ou `/AIOX:agents:agent-name`:

| Agente | Persona | Escopo Principal |
|--------|---------|------------------|
| `@dev` | Dex | Implementação de código |
| `@qa` | Quinn | Testes e qualidade |
| `@architect` | Aria | Arquitetura e design técnico |
| `@pm` | Morgan | Product Management |
| `@po` | Pax | Product Owner, stories/epics |
| `@sm` | River | Scrum Master |
| `@analyst` | Alex | Pesquisa e análise |
| `@data-engineer` | Dara | Database design |
| `@ux-design-expert` | Uma | UX/UI design |
| `@devops` | Gage | CI/CD, git push (EXCLUSIVO) |

### Comandos de Agentes
Use prefixo `*` para comandos:
- `*help` - Mostrar comandos disponíveis
- `*create-story` - Criar story de desenvolvimento
- `*task {name}` - Executar task específica
- `*exit` - Sair do modo agente
<!-- AIOX-MANAGED-END: sistema-de-agentes -->

<!-- AIOX-MANAGED-START: agent-system -->
## Agent System

### Agent Activation
- Agents are activated with @agent-name syntax: @dev, @qa, @architect, @pm, @po, @sm, @analyst
- The master agent is activated with @aiox-master
- Agent commands use the * prefix: *help, *create-story, *task, *exit

### Agent Context
When an agent is active:
- Follow that agent's specific persona and expertise
- Use the agent's designated workflow patterns
- Maintain the agent's perspective throughout the interaction
<!-- AIOX-MANAGED-END: agent-system -->

<!-- AIOX-MANAGED-START: framework-structure -->
## AIOX Framework Structure

```
aiox-core/
├── agents/         # Agent persona definitions (YAML/Markdown)
├── tasks/          # Executable task workflows
├── workflows/      # Multi-step workflow definitions
├── templates/      # Document and code templates
├── checklists/     # Validation and review checklists
└── rules/          # Framework rules and patterns

docs/
├── stories/        # Development stories (numbered)
├── prd/            # Product requirement documents
├── architecture/   # System architecture documentation
└── guides/         # User and developer guides
```
<!-- AIOX-MANAGED-END: framework-structure -->

<!-- AIOX-MANAGED-START: framework-boundary -->
## Framework vs Project Boundary

O AIOX usa um modelo de 4 camadas (L1-L4) para separar artefatos do framework e do projeto. Deny rules em `.claude/settings.json` reforçam isso deterministicamente.

| Camada | Mutabilidade | Paths | Notas |
|--------|-------------|-------|-------|
| **L1** Framework Core | NEVER modify | `.aiox-core/core/`, `.aiox-core/constitution.md`, `bin/aiox.js`, `bin/aiox-init.js` | Protegido por deny rules |
| **L2** Framework Templates | NEVER modify | `.aiox-core/development/tasks/`, `.aiox-core/development/templates/`, `.aiox-core/development/checklists/`, `.aiox-core/development/workflows/`, `.aiox-core/infrastructure/` | Extend-only |
| **L3** Project Config | Mutable (exceptions) | `.aiox-core/data/`, `agents/*/MEMORY.md`, `core-config.yaml` | Allow rules permitem |
| **L4** Project Runtime | ALWAYS modify | `docs/stories/`, `packages/`, `squads/`, `tests/` | Trabalho do projeto |

**Toggle:** `core-config.yaml` → `boundary.frameworkProtection: true/false` controla se deny rules são ativas (default: true para projetos, false para contribuidores do framework).

> **Referência formal:** `.claude/settings.json` (deny/allow rules), `.claude/rules/agent-authority.md`
<!-- AIOX-MANAGED-END: framework-boundary -->

<!-- AIOX-MANAGED-START: rules-system -->
## Rules System

O AIOX carrega regras contextuais de `.claude/rules/` automaticamente. Regras com frontmatter `paths:` só carregam quando arquivos correspondentes são editados.

| Rule File | Description |
|-----------|-------------|
| `agent-authority.md` | Agent delegation matrix and exclusive operations |
| `agent-handoff.md` | Agent switch compaction protocol for context optimization |
| `agent-memory-imports.md` | Agent memory lifecycle and CLAUDE.md ownership |
| `coderabbit-integration.md` | Automated code review integration rules |
| `ids-principles.md` | Incremental Development System principles |
| `mcp-usage.md` | MCP server usage rules and tool selection priority |
| `story-lifecycle.md` | Story status transitions and quality gates |
| `workflow-execution.md` | 4 primary workflows (SDC, QA Loop, Spec Pipeline, Brownfield) |

> **Diretório:** `.claude/rules/` — rules são carregadas automaticamente pelo Claude Code quando relevantes.
<!-- AIOX-MANAGED-END: rules-system -->

<!-- AIOX-MANAGED-START: code-intelligence -->
## Code Intelligence

O AIOX possui um sistema de code intelligence opcional que enriquece operações com dados de análise de código.

| Status | Descrição | Comportamento |
|--------|-----------|---------------|
| **Configured** | Provider ativo e funcional | Enrichment completo disponível |
| **Fallback** | Provider indisponível | Sistema opera normalmente sem enrichment — graceful degradation |
| **Disabled** | Nenhum provider configurado | Funcionalidade de code-intel ignorada silenciosamente |

**Graceful Fallback:** Code intelligence é sempre opcional. `isCodeIntelAvailable()` verifica disponibilidade antes de qualquer operação. Se indisponível, o sistema retorna o resultado base sem modificação — nunca falha.

**Diagnóstico:** `aiox doctor` inclui check de code-intel provider status.

> **Referência:** `.aiox-core/core/code-intel/` — provider interface, enricher, client
<!-- AIOX-MANAGED-END: code-intelligence -->

<!-- AIOX-MANAGED-START: graph-dashboard -->
## Graph Dashboard

O CLI `aiox graph` visualiza dependências, estatísticas de entidades e status de providers.

### Comandos

```bash
aiox graph --deps                        # Dependency tree (ASCII)
aiox graph --deps --format=json          # Output como JSON
aiox graph --deps --format=html          # Interactive HTML (abre browser)
aiox graph --deps --format=mermaid       # Mermaid diagram
aiox graph --deps --format=dot           # DOT format (Graphviz)
aiox graph --deps --watch                # Live mode com auto-refresh
aiox graph --deps --watch --interval=10  # Refresh a cada 10 segundos
aiox graph --stats                       # Entity stats e cache metrics
```

**Formatos de saída:** ascii (default), json, dot, mermaid, html

> **Referência:** `.aiox-core/core/graph-dashboard/` — CLI, renderers, data sources
<!-- AIOX-MANAGED-END: graph-dashboard -->

<!-- AIOX-MANAGED-START: aiox-patterns -->
## AIOX-Specific Patterns

### Working with Templates
```javascript
const template = await loadTemplate('template-name');
const rendered = await renderTemplate(template, context);
```

### Agent Command Handling
```javascript
if (command.startsWith('*')) {
  const agentCommand = command.substring(1);
  await executeAgentCommand(agentCommand, args);
}
```

### Story Updates
```javascript
// Update story progress
const story = await loadStory(storyId);
story.updateTask(taskId, { status: 'completed' });
await story.save();
```
<!-- AIOX-MANAGED-END: aiox-patterns -->

<!-- AIOX-MANAGED-START: common-commands -->
## Common Commands

### AIOX Master Commands
- `*help` - Show available commands
- `*create-story` - Create new story
- `*task {name}` - Execute specific task
- `*workflow {name}` - Run workflow

### Development Commands
- `npm run dev` - Start development
- `npm test` - Run tests
- `npm run lint` - Check code style
- `npm run build` - Build project
<!-- AIOX-MANAGED-END: common-commands -->
