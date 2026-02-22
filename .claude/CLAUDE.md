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

## 🗂️ Project Structure

```
baron-uni-nexus/
├── src/                              # Frontend (React)
│   ├── core/                        # Portable utilities (NO module deps)
│   │   ├── registry/               # ModuleRegistry, type definitions
│   │   ├── ui/                     # Design system, form components
│   │   ├── hooks/                  # Custom hooks (useCompanyScope, etc)
│   │   └── lib/                    # Security, integrations, observability
│   ├── modules/                     # Business logic (system/area/module structure)
│   │   ├── operacional/
│   │   │   ├── catalogo/          # Catalog management
│   │   │   └── estoque/           # Stock management
│   │   └── [other modules]/
│   └── integrations/                # External APIs (Zapier, n8n, etc)
│
├── backend/                          # NestJS Backend
│   ├── src/
│   │   ├── [modules]/              # Feature modules
│   │   ├── filters/                # Exception filters
│   │   ├── guards/                 # JWT, RLS guards
│   │   └── main.ts                 # App bootstrap
│   ├── prisma/
│   │   ├── schema.prisma           # Data model (TypeScript-adjacent)
│   │   └── migrations/             # Auto-generated migrations
│   └── package.json                # NestJS configuration
│
├── supabase/                         # Postgres backend
│   ├── migrations/                 # RLS policies, views, functions
│   └── functions/                  # Edge functions
│
└── docs/
    ├── stories/                    # Development stories (1.1, 1.2, etc)
    ├── WORKFLOW_E_ESTRUTURA.md     # Project structure guide
    ├── AI_CONTEXT.md               # AI-specific context
    └── [other documentation]/
```

---

## 🎯 Architecture Principles

### 1. **Three-Layer Architecture**
- **Core Layer** (`src/core/`) — Portable utilities with ZERO dependencies on modules
  - Design tokens, form components, hooks, utilities
  - Never import from `modules/` or `integrations/`
- **Modules Layer** (`src/modules/`) — Business logic organized as `system/area/module`
  - Can import from `core/` and other modules
  - Each module can register itself in `ModuleRegistry`
- **Integration Layer** (`src/integrations/`) — External API connectors
  - Isolated from business logic

### 2. **Everything is a View**
The database uses an "abstraction layer" pattern:
- Frontend **never** accesses physical tables directly
- All CRUD operations point to **Updateable Views** (e.g., `vw_mod_crm_leads`)
- Views provide security (`security_invoker`), flexibility, and version control
- **Realtime** uses physical tables for WAL performance

### 3. **Multi-Tenancy**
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
| SQL Tables/Views | snake_case + prefix | `core_users`, `mod_crm_leads`, `vw_mod_crm_leads` |
| Fields | snake_case everywhere | `first_name`, `product_id`, `created_at` |
| Constants | SCREAMING_SNAKE_CASE | `DEFAULT_PAGE_SIZE`, `MAX_UPLOAD_MB` |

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

## 📝 Cursor Rules Integration

Key rules from `.cursorrules` that Claude Code must follow:

1. **Imports** — Always use `@/` alias (never `../../../`)
2. **Naming** — PascalCase (components), camelCase (hooks), kebab-case (folders), snake_case (SQL)
3. **Design** — Always use design tokens, NEVER hardcode colors
4. **Multi-Tenancy** — Always include company_id/scope_set_id in SQL tables
5. **Documentation** — Add JSDoc to components, create README.md for new modules
6. **Language** — Respond in Portuguese (PT-BR) when appropriate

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
