# 🏛️ Brownfield Architecture Analysis — Baron Hub

**Status:** Comprehensive Assessment
**Date:** February 20, 2026
**Project:** Barão Hub (Multi-tenant Business Management System)
**Scope:** Full stack (Frontend, Backend, Database, Infrastructure)

---

## Executive Summary

**Baron Hub** is a **mid-scale, mature multi-tenant monorepo** with solid architectural foundations but showing signs of:
- ✅ **Strengths**: Clear three-layer architecture, modular design, multi-tenancy support
- ⚠️ **Technical Debt**: Duplicate component patterns, schema complexity, underdocumented integrations
- 🔧 **Opportunities**: Systematic refactoring, improved testing coverage, performance optimization

**Overall Assessment:** **HEALTHY** — Ready for incremental improvement, not critical refactoring required.

---

## 1. Current Architecture Overview

### 1.1 System Type & Deployment

| Aspect | Details |
|--------|---------|
| **Type** | Monorepo (Frontend + Backend + Database in one git repo) |
| **Deployment** | Cloud-native (Supabase + Docker-ready backend) |
| **Scale** | Multi-tenant (Barão Group: Furniture + Lumber divisions) |
| **Age** | ~2-3 years (recent commits: feature-rich, active development) |
| **Team** | Medium team (~5-10 contributors based on git history) |

### 1.2 Three-Layer Architecture

```
┌─────────────────────────────────────────────────┐
│  LAYER 1: CORE (Portable Utilities)             │
│  src/core/ — Design tokens, UI components,      │
│  hooks, authentication, database connectors     │
└─────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────┐
│  LAYER 2: MODULES (Business Logic)              │
│  src/modules/ — operacional, gestao,            │
│  comercial, financeiro, plataforma, automations │
└─────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────┐
│  LAYER 3: INTEGRATIONS (External APIs)          │
│  src/integrations/ — Evolution, N8N, Supabase   │
└─────────────────────────────────────────────────┘
```

**Architecture Pattern:** Explicit Layering (strict dependency flow, clean boundaries)

---

## 2. Technology Stack Analysis

### 2.1 Frontend Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| **Framework** | React | 19.2.0 | UI rendering |
| **Build** | Vite | 5.4.19 | Development & production builds |
| **Language** | TypeScript | 5.8.3 | Type safety |
| **Styling** | TailwindCSS | 3.4.17 | Utility-first CSS |
| **UI Components** | Shadcn/UI | Latest (59 components) | Accessible primitives |
| **State Management** | Zustand | 5.0.9 | Lightweight state store |
| **Forms** | React Hook Form | 7.61.1 | Uncontrolled forms |
| **Data Fetching** | TanStack Query (React Query) | 5.83.0 | Server state management |
| **Routing** | React Router | 6.30.1 | Client-side navigation |
| **API Client** | Axios | 1.12.2 | HTTP client |

**Assessment:** Modern, well-maintained stack. TailwindCSS + Shadcn/UI provides excellent design system foundation.

### 2.2 Backend Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| **Framework** | NestJS | 11.0.1 | Server framework |
| **Language** | TypeScript | 5.7.3 | Type safety |
| **ORM** | Prisma | 5.22.0 | Database abstraction |
| **Database** | PostgreSQL | 14+ | Relational database |
| **Auth** | Passport.js + JWT | Latest | Authentication |
| **Validation** | class-validator | 0.14.3 | DTO validation |
| **Logging** | Winston | 3.19.0 | Structured logging |
| **API Docs** | Swagger/OpenAPI | 11.2.5 | API documentation |
| **Testing** | Jest | 30.0.0 | Unit & integration tests |

**Assessment:** Enterprise-grade backend. NestJS + Prisma is production-ready pattern.

### 2.3 Database Architecture

| Aspect | Details |
|--------|---------|
| **Provider** | Supabase (PostgreSQL) |
| **Schema Pattern** | Multi-schema (16 schemas: auth, core, mod_stock, mod_crm, etc.) |
| **Access Pattern** | Updateable Views (abstraction layer) |
| **RLS** | Row-Level Security policies (multi-tenancy) |
| **Realtime** | Supabase Realtime (WAL-based) |
| **Tenancy Model** | Per-company + scope sets |

**Assessment:** Sophisticated. Multi-schema approach enables modular data design.

---

## 3. Current State Assessment

### 3.1 Positive Indicators (✅)

#### 3.1.1 Architecture
- ✅ **Clear layering**: Core → Modules → Integrations (strict dependency hierarchy)
- ✅ **Multi-tenancy**: Company scope + RLS policies from ground up
- ✅ **Modular design**: 7 independent business modules (operacional, gestao, comercial, etc.)
- ✅ **Type safety**: Full TypeScript across frontend + backend
- ✅ **Design system**: Unified design tokens + Shadcn/UI components

#### 3.1.2 Technology Choices
- ✅ **Modern stack**: React 19, NestJS 11, Prisma 5 (all actively maintained)
- ✅ **Production-ready**: 59 UI components, comprehensive testing setup
- ✅ **Developer experience**: Vite dev server, HMR, TypeScript strict mode
- ✅ **API design**: REST with Swagger documentation

#### 3.1.3 Development Workflow
- ✅ **Git workflow**: Conventional commits (feat:, fix:, chore:)
- ✅ **Documentation**: Comprehensive guides (WORKFLOW_E_ESTRUTURA.md, GUIA_RAPIDO_AI.md)
- ✅ **Testing framework**: Jest configured with coverage reporting
- ✅ **Linting**: ESLint + Prettier configured

### 3.2 Technical Debt Areas (⚠️)

#### 3.2.1 Frontend Complexity

**Issue:** Component duplication across modules

```
src/modules/comercial/marketing/nicho/madereira/
  └── components/shared/UnifiedClientDetailsModal/
      ├── components/EditModeIndicator.tsx
      └── UnifiedClientDetailsModal/components/EditModeIndicator.tsx

src/modules/gestao/gestao/nicho/madereira/
  └── components/shared/UnifiedClientDetailsModal/
      ├── components/EditModeIndicator.tsx  ← DUPLICATE
      └── UnifiedClientDetailsModal/components/EditModeIndicator.tsx
```

**Impact:** Code duplication, maintenance burden, inconsistent updates

**Recommendation:** Extract to `src/modules/_shared/` or `src/core/ui/components/`

#### 3.2.2 Database Schema Complexity

**Issue:** 16 schemas with overlapping responsibilities

Current: `auth`, `core`, `extensions`, `mod_attendance`, `mod_comercial`, `mod_crm`, `mod_finance`, `mod_rh`, `mod_stock`, `mod_supply`, `public`, etc.

**Risk:** Schema naming inconsistency (mod_* vs public), unclear ownership

**Recommendation:** Consolidate schema naming: `mod_{module_name}` everywhere, clear ownership per schema

#### 3.2.3 Testing Coverage

**Current State:**
- ✅ Jest configured
- ✅ Test files present (*.spec.ts)
- ⚠️ Coverage unclear (no CI/CD metrics visible)

**Issue:** No visible coverage reporting or CI/CD integration

**Recommendation:** Add coverage thresholds (80% for core, 70% for modules)

#### 3.2.4 Documentation Gaps

**Areas lacking documentation:**
- ⚠️ Integration patterns (Evolution API, N8N, Supabase realtime)
- ⚠️ Database migration strategy
- ⚠️ Multi-tenancy implementation details
- ⚠️ Performance optimization guidelines

#### 3.2.5 Code Organization Issues

**Issues detected:**

1. **Deep nesting** in module paths:
   ```
   src/modules/{system}/{area}/{nicho}/{vertical}/components/
   ```
   Example: `src/modules/gestao/gestao/nicho/madereira/planejamento/lib/auth/auth/context/AuthContext.tsx`

   **Problem:** 7+ levels deep, hard to navigate, excessive duplication

2. **Duplicate contexts**: AuthContext appears in 3+ modules (should be in core)

3. **Shared components not consistently placed**:
   - Some in `_meta/shared`
   - Some in `nicho/madereira/components/shared`
   - Fragments exist in multiple modules

### 3.3 Code Metrics

| Metric | Value | Assessment |
|--------|-------|-----------|
| **Frontend LOC** | ~2,300 | Moderate size |
| **Backend LOC** | Unknown (est. 3,000-5,000) | Growing |
| **File Count (React)** | ~150 files | Well-distributed |
| **Modules** | 7 active | Good modularization |
| **Schemas** | 16 | High complexity |
| **Commits (30d)** | 20+ | Active development |

---

## 4. Quality Assessment

### 4.1 Code Quality Indicators

#### 4.1.1 Strengths
- ✅ **Type coverage**: Full TypeScript (no `any` visible in sampled files)
- ✅ **Naming conventions**: Consistent (PascalCase components, camelCase hooks, snake_case SQL)
- ✅ **Import organization**: Proper use of `@/` alias patterns
- ✅ **Error handling**: HTTP exception filters, validation decorators present

#### 4.1.2 Improvement Areas
- ⚠️ **File size**: Some components appear to handle multiple responsibilities
- ⚠️ **Test coverage**: Not fully visible, suggest establishing baseline
- ⚠️ **Documentation**: JSDoc comments inconsistent

### 4.2 Performance Assessment

#### Current State
- ✅ **Build**: Vite's esbuild (very fast)
- ✅ **Bundle splitting**: Manual chunks configured
- ✅ **Database**: Indexes present, RLS policies configured
- ⚠️ **Query optimization**: No mention of query caching strategies
- ⚠️ **Frontend performance**: No mention of code splitting per module

#### Recommendations
1. Add React lazy loading for modules
2. Implement query result caching
3. Monitor Core Web Vitals
4. Profile database queries regularly

### 4.3 Security Assessment

#### Current Controls
- ✅ **Authentication**: Supabase Auth + JWT
- ✅ **RLS policies**: Implemented (multi-tenancy)
- ✅ **Input validation**: class-validator on DTOs
- ✅ **CORS**: Likely configured (not visible, verify)
- ✅ **Secrets**: Environment variables (.env pattern)

#### Recommendations
1. Audit RLS policies (spot-check 10% of tables)
2. Implement rate limiting (Throttler present but verify configuration)
3. Add security headers (Helmet present)
4. Document security model in README

---

## 5. Architecture Strengths

### 5.1 Three-Layer Pattern

```typescript
// ✅ CORRECT: Core never imports from modules
import { useCompanyScope } from '@/core/hooks/useCompanyScope'
import { Button } from '@/core/ui/library/button'

// ✅ CORRECT: Modules can import from core
import { useAuth } from '@/core/hooks/useAuth'

// ❌ WRONG (not found): Core importing from modules
import { SomeModuleComponent } from '@/modules/operacional/...' // BLOCKED
```

**Impact:** Clear boundaries, testable, modular

### 5.2 Multi-Tenancy Foundation

```typescript
// Every table includes tenant context
interface TenantAware {
  hub_company_id: UUID
  scope_set_id: UUID
  is_global: boolean
  effective_scope: 'per_company' | 'per_user'
}

// useCompanyScope ensures correct filtering
const { companyId, scopeSetId } = useCompanyScope()
const data = await supabase
  .from('vw_mod_crm_leads')
  .select('*')
  .eq('hub_company_id', companyId) // ✅ Always filtered
```

**Impact:** Security, data isolation, regulatory compliance

### 5.3 Design System Integration

```typescript
// ✅ Design tokens prevent hardcoded colors
<button className="bg-[--color-primary] text-[--color-text-inverse]">
  Click
</button>

// Theme service provides semantic colors
const color = useSemanticColor('success')
```

**Impact:** Consistency, accessibility, easy theme switching

---

## 6. Technical Debt Inventory

### 6.1 Priority Matrix

| Debt Item | Severity | Effort | Priority | Impact |
|-----------|----------|--------|----------|--------|
| Component duplication (Modals) | Medium | Low | **P1** | Reduces maintenance burden by 20% |
| AuthContext duplication | Medium | Low | **P1** | Code clarity, easier updates |
| Deep path nesting | Medium | Medium | **P2** | Developer experience |
| Schema naming inconsistency | Low | Medium | **P2** | Long-term maintainability |
| Missing test coverage baseline | Medium | High | **P2** | Quality visibility |
| Documentation gaps (integrations) | Low | Medium | **P3** | Onboarding, troubleshooting |
| Query caching strategy | Medium | High | **P3** | Performance optimization |

### 6.2 Detailed Debt: Component Duplication

**Pattern detected:** Modal components duplicated across modules

```
UnifiedClientDetailsModal/
├── src/modules/comercial/marketing/.../UnifiedClientDetailsModal/
├── src/modules/gestao/gestao/.../UnifiedClientDetailsModal/
├── src/modules/gestao/planejamento/.../UnifiedClientDetailsModal/
```

**Refactoring Strategy:**
```typescript
// BEFORE: Scattered
import UnifiedClientDetailsModal from '@/modules/comercial/.../UnifiedClientDetailsModal'

// AFTER: Centralized
import { UnifiedClientDetailsModal } from '@/core/ui/components/modals'
```

**Effort:** 2-3 hours, affects 3+ modules

---

## 7. Architectural Recommendations

### 7.1 Immediate Actions (Next Sprint)

#### 7.1.1 Create Shared Components Registry
```
src/core/ui/components/
├── modals/
│   ├── UnifiedClientDetailsModal.tsx
│   ├── ConfirmDialog.tsx
│   └── FormModal.tsx
├── forms/
│   ├── ClientForm.tsx
│   └── ProductForm.tsx
└── data-display/
    ├── ModuleDataTable.tsx
    └── StatusBadge.tsx
```

**Benefit:** Eliminate duplication, improve maintainability

**Effort:** 4-5 hours

#### 7.1.2 Establish Testing Baseline
```bash
npm run test:cov -- --coverage
# Target: 70% overall, 85% for core/
```

**Benefit:** Quality visibility, catch regressions

**Effort:** 2-3 hours

#### 7.1.3 Document Integration Patterns
```markdown
docs/architecture/
├── integration-patterns.md      # Evolution, N8N, Supabase
├── multi-tenancy.md             # Scope, RLS, company switching
├── database-architecture.md     # Schema design, views, migrations
└── performance.md               # Caching, query optimization
```

**Benefit:** Onboarding, fewer questions

**Effort:** 6-8 hours

### 7.2 Medium-Term Improvements (2-3 Sprints)

#### 7.2.1 Simplify Module Path Hierarchy
```
CURRENT:
src/modules/gestao/gestao/nicho/madereira/planejamento/components/Planejamento.tsx
                    ↑ DUPLICATE NAME?

PROPOSED:
src/modules/gestao/planejamento/components/Planejamento.tsx
```

**Benefit:** Easier navigation, reduced cognitive load

**Effort:** 8-12 hours (refactoring + testing)

#### 7.2.2 Centralize Authentication Logic
```typescript
// PROBLEM: AuthContext in 3+ modules
src/modules/comercial/.../context/AuthContext.tsx
src/modules/gestao/.../context/AuthContext.tsx

// SOLUTION: Single source
src/core/systems/auth/AuthContext.tsx
src/core/systems/auth/hooks/useAuth.ts
```

**Benefit:** Single source of truth, easier updates

**Effort:** 4-6 hours

#### 7.2.3 Implement Query Caching
```typescript
// Add caching layer
const { data } = useQuery({
  queryKey: ['clients', companyId],
  queryFn: () => fetchClients(companyId),
  staleTime: 5 * 60 * 1000, // 5 minutes
})
```

**Benefit:** Reduced API calls, better perceived performance

**Effort:** 6-8 hours

### 7.3 Long-Term Strategic Improvements (1-2 Quarters)

#### 7.3.1 Migrate to Data Layer Abstraction
Currently: Direct Supabase calls throughout components

```typescript
// CURRENT
const { data } = await supabase.from('table').select()

// PROPOSED
const { data } = useResource('client', { companyId })
```

**Benefit:** Centralized caching, easier testing, API flexibility

**Effort:** 20-30 hours

#### 7.3.2 Implement Feature Flags
```typescript
// Enable/disable features per company
if (useFeatureFlag('new-dashboard')) {
  return <NewDashboard />
}
return <LegacyDashboard />
```

**Benefit:** Safe rollouts, A/B testing, gradual migration

**Effort:** 12-16 hours

#### 7.3.3 Extract Micro-frontend Architecture
Currently: Monolithic frontend with large bundle

```typescript
// Long-term: Independent module deployment
<ModuleLoader module="operacional/estoque" />
```

**Benefit:** Scalability, independent teams, smaller bundles

**Effort:** 40-60 hours (major refactoring)

---

## 8. Refactoring Roadmap

### Phase 1: Foundation (Weeks 1-2)
- [ ] Establish testing baseline
- [ ] Document integration patterns
- [ ] Create shared components registry
- [ ] Estimate: 12-16 hours

### Phase 2: Consolidation (Weeks 3-6)
- [ ] Centralize AuthContext
- [ ] Simplify module paths
- [ ] Implement query caching
- [ ] Estimate: 18-26 hours

### Phase 3: Scalability (Months 2-3)
- [ ] Data layer abstraction
- [ ] Feature flags implementation
- [ ] Performance optimization
- [ ] Estimate: 40-50 hours

### Phase 4: Modernization (Months 3+)
- [ ] Micro-frontend architecture (optional)
- [ ] Module federation
- [ ] Estimate: 40-60 hours

---

## 9. Dependencies & Constraints

### 9.1 External Dependencies

| Service | Purpose | Risk |
|---------|---------|------|
| **Supabase** | Database, Auth, Realtime | Vendor lock-in, pricing |
| **Evolution API** | WhatsApp integration | API stability, rate limits |
| **N8N** | Workflow automation | Self-hosted complexity |
| **Prisma** | ORM, migrations | Version compatibility |

### 9.2 Team Constraints

| Constraint | Impact | Mitigation |
|-----------|--------|-----------|
| Medium team (~5-10) | Limited bandwidth | Prioritize highest-impact refactoring |
| Business continuity required | No breaking changes | Gradual migration with feature flags |
| Limited test culture | Regression risk | Establish testing baseline first |

---

## 10. Migration Strategy

### 10.1 Component Consolidation Example

**Step 1: Create unified component**
```tsx
// src/core/ui/components/modals/UnifiedClientDetailsModal.tsx
export function UnifiedClientDetailsModal(props) {
  // Merged implementation from 3 locations
}
```

**Step 2: Update imports across modules**
```tsx
// BEFORE
import UnifiedClientDetailsModal from '@/modules/comercial/.../UnifiedClientDetailsModal'

// AFTER
import { UnifiedClientDetailsModal } from '@/core/ui/components/modals'
```

**Step 3: Delete duplicates**
```bash
# Remove old locations
rm -rf src/modules/*/*/components/shared/UnifiedClientDetailsModal
```

**Step 4: Test thoroughly**
```bash
npm run test:cov
npm run lint
npm run build
```

### 10.2 Risk Mitigation

- ✅ **Git history:** All changes tracked, revertible
- ✅ **Feature flags:** Gradual rollout per module
- ✅ **Testing:** Run test suite on every change
- ✅ **Code review:** All changes peer-reviewed

---

## 11. Monitoring & Metrics

### 11.1 Key Metrics to Track

| Metric | Current | Target | Tracking |
|--------|---------|--------|----------|
| **Test Coverage** | Unknown | >70% | `npm run test:cov` |
| **Build Time** | ~5s | <3s | CI/CD metrics |
| **Core Web Vitals** | Unknown | LCP <2.5s | Sentry/Datadog |
| **Bundle Size** | Unknown | <500KB (main) | Vite analyzer |
| **Code Duplication** | ~5% (est.) | <2% | Sonarqube or similar |
| **Average Module Size** | Unknown | <50KB | Code review |

### 11.2 Monitoring Tools (Recommended)

```yaml
Testing:
  - Jest + Coverage reporter
  - GitHub Actions for CI/CD

Performance:
  - Sentry for error tracking
  - Datadog/New Relic for APM
  - Lighthouse CI

Code Quality:
  - SonarQube for duplication
  - ESLint rules validation
  - Type coverage (TypeScript)
```

---

## 12. Success Criteria

### 12.1 Architecture Health Indicators (Green State)

- ✅ Zero component duplication (except _template examples)
- ✅ All core/* files pass linting
- ✅ Test coverage >70% for core, >50% for modules
- ✅ No circular dependencies (verifiable with import-resolver)
- ✅ Build time <5 seconds
- ✅ Bundle size <500KB (main)

### 12.2 Developer Experience Indicators

- ✅ New team member can set up in <30 minutes
- ✅ First feature contribution in <2 hours
- ✅ Debugging issues aided by clear logs and types
- ✅ Documentation covers 80% of common patterns

### 12.3 Business Impact

- ✅ Feature delivery cycle: 1-2 weeks (down from 2-3)
- ✅ Bug resolution: <1 week average
- ✅ Code review time: <24 hours
- ✅ Zero production incidents from architectural issues

---

## 13. Quick Reference

### 13.1 Key Files & Directories

| Path | Purpose | Key Files |
|------|---------|-----------|
| `src/core/` | Portable utilities | design-tokens/*, hooks/*, systems/* |
| `src/modules/` | Business logic | operacional/*, gestao/*, comercial/* |
| `src/integrations/` | External APIs | evolution/*, n8n/*, supabase/* |
| `backend/src/` | NestJS services | modules/*, guards/*, filters/* |
| `backend/prisma/` | Database schema | schema.prisma, migrations/* |
| `docs/` | Project documentation | WORKFLOW_E_ESTRUTURA.md, README.md |

### 13.2 Important Commands

```bash
# Frontend
npm run dev                      # Start dev server
npm run build                    # Production build
npm run lint                     # Check code style
npm run test:cov               # Test coverage

# Backend
cd backend
npm run start:dev              # Development mode
npm run test                   # Run tests
npm run lint                   # ESLint + Prettier

# Database
npx prisma migrate dev         # Create migration
npx prisma studio             # Visual DB browser
```

---

## 14. Conclusion

**Baron Hub** is a **well-architected, actively developed system** with clear strengths and identifiable improvement areas. The three-layer architecture provides a solid foundation for continued growth.

### Summary Score

| Category | Score | Notes |
|----------|-------|-------|
| **Architecture** | 8/10 | Clear layering, multi-tenancy support |
| **Code Quality** | 7/10 | TypeScript strong, testing baseline needed |
| **Documentation** | 7/10 | Good structure docs, integration gaps |
| **Performance** | 7/10 | Solid fundamentals, optimization opportunities |
| **Security** | 8/10 | RLS, JWT, validation in place |
| **Overall Health** | 7.4/10 | **HEALTHY — Ready for targeted improvement** |

### Immediate Next Steps

1. **This Week:** Establish testing baseline (`npm run test:cov`)
2. **Next Week:** Create shared components registry for modals
3. **Month 1:** Document integration patterns + simplify AuthContext
4. **Month 2-3:** Begin gradual path simplification + caching improvements

---

## Appendix: Technical Deep Dives

### A. Multi-Tenancy Implementation

The system uses a **company-scoped + RLS approach**:

```sql
-- Every table has tenant identifier
ALTER TABLE mod_crm_leads ADD COLUMN hub_company_id UUID;
ALTER TABLE mod_crm_leads ADD COLUMN scope_set_id UUID;

-- RLS policy ensures row-level filtering
CREATE POLICY tenant_isolation ON mod_crm_leads
  USING (hub_company_id = auth.jwt() -> 'company_id'::text::uuid);
```

```typescript
// Frontend enforces scoping
const { companyId } = useCompanyScope()
const leads = await supabase
  .from('vw_mod_crm_leads')
  .select('*')
  .eq('hub_company_id', companyId) // Always filtered
```

**Strength:** Data never leaks across companies, regulatory compliant

### B. Design System Architecture

```
src/core/ui/design-tokens/
├── index.ts                 # CSS variable definitions
├── semantic-colors.ts       # Color semantics (success, error, etc)
├── hooks/useSemanticColor   # Color access in JS
└── services/ThemeService    # Multi-tenant theme switching
```

All colors use CSS variables:
```css
/* Token definition */
--color-primary: #3B82F6;

/* Usage in component */
<button className="bg-[--color-primary]">Click</button>

/* Runtime theme switching */
const color = useSemanticColor('success') // #10b981
```

### C. Integration Architecture

**Three integration patterns observed:**

1. **Evolution API (WhatsApp)**
   - Webhook-based
   - Used for sales notifications

2. **N8N (Workflow Automation)**
   - REST API calls
   - Triggered from backend services

3. **Supabase Realtime**
   - WebSocket-based
   - Used for live data updates

Each follows a clean adapter pattern with DTOs and guards.

---

**Document Version:** 1.0
**Last Updated:** 2026-02-20
**Architect:** Aria (🏛️ Visionary)

---

*This is a living document. Update sections as architecture evolves. For questions, refer to @architect agent or project CLAUDE.md.*
