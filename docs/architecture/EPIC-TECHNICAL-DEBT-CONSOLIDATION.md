# EPIC: Technical Debt Consolidation Initiative — Baron Hub
**Epic ID:** EPIC-001-TDC (Technical Debt Consolidation)
**Status:** READY FOR SPRINT PLANNING
**Created:** 23 de fevereiro de 2026
**Prepared by:** Morgan (@pm)
**Target Start:** Week of March 2, 2026
**Duration:** 2-3 weeks (12 calendar days)
**Team:** 4-5 people (Database, Frontend x2, QA, Architect)

---

## 📋 EPIC OVERVIEW

### Vision
**"Eliminate technical debt bottlenecks that limit feature velocity and compromise product security"**

### Objectives
1. 🔴 Fix critical security vulnerability (RLS data isolation)
2. 🔴 Unblock development (Prisma schema compilation)
3. 🟡 Improve developer productivity (+30%)
4. 🟡 Establish design system governance
5. 🟡 Reduce annual maintenance costs (R$ 54K → R$ 15K)

### Success Criteria
- ✅ RLS vulnerabilities = 0 (production safe)
- ✅ Prisma compilation errors = 0
- ✅ Code duplication < 5% (from 23%)
- ✅ Design tokens 100% implemented
- ✅ WCAG AA compliance 9/10 (from 7/10)
- ✅ Annual savings R$ 39,313 tracked
- ✅ Team satisfaction +30%

---

## 🎯 EPIC STRUCTURE: 3 PHASES, 10 STORIES

### PHASE 1: Database Remediation (WEEK 1)
**Owner:** Database Engineer
**Duration:** 12-15 hours
**Stories:** STORY-001 through STORY-004

### PHASE 2: Frontend Consolidation (WEEK 2-3)
**Owner:** Frontend Leads (2 developers)
**Duration:** 40-50 hours
**Stories:** STORY-005 through STORY-009

### PHASE 3: Validation & Deployment (WEEK 3)
**Owner:** QA + Architect
**Duration:** 7-10 hours
**Stories:** STORY-010

---

## 📖 DETAILED STORIES

### STORY-001: RLS & Prisma Critical Fixes (P0 BLOCKER)

**Story Type:** Bug Fix + Feature Unblock
**Priority:** 🔴 CRITICAL (P0)
**Assignee:** @dev (Dex) — Database work with guidance from @data-engineer (Dara)
**Effort:** 3-4 hours
**Status:** READY FOR DEVELOPMENT
**Dependencies:** None (Day 1 blocker)

**Description:**
Fix two critical production issues blocking all development and creating security risk:
1. RLS USING(true) vulnerability allowing data isolation bypass
2. Prisma P1012 duplicate field relations preventing schema compilation

**Acceptance Criteria:**
- [ ] AC1: USING(true) removed from all tables (inventory_cycles + any others)
- [ ] AC2: Multi-tenant isolation validated (2-company test)
- [ ] AC3: Prisma `npx prisma generate` succeeds with 0 errors
- [ ] AC4: `npm run build` compiles without TypeScript errors
- [ ] AC5: Rollback scripts documented and tested
- [ ] AC6: Production deployment validated

**Subtasks (for @sm to create stories):**
- [ ] ST-1.1: Identify all RLS USING(true) policies (30min)
- [ ] ST-1.2: Create RLS fix SQL + test script (30min)
- [ ] ST-1.3: Test on staging replica (30min)
- [ ] ST-1.4: Deploy to production (30min)
- [ ] ST-1.5: Identify Prisma P1012 relations (15min)
- [ ] ST-1.6: Apply @relation names (30min)
- [ ] ST-1.7: Validate Prisma compilation (15min)

**Testing Requirements:**
- Integration test: Multi-tenant isolation (RLS)
- Unit test: Prisma schema validation
- E2E test: Application startup after fixes

**Specialized Agent Gates:**
- **@architect (Aria):** Validates RLS approach matches security architecture
- **@qa (Quinn):** Pre-review with CodeRabbit (security, schema patterns)
- **@data-engineer (Dara):** Consultation on RLS policy correctness

**CodeRabbit Quality Gates:**
- Security: SQL injection, RLS bypass (CRITICAL block)
- Schema: P1012 resolution validation
- Type safety: Prisma client generation

**Definition of Done:**
- ✅ Both issues fixed in production
- ✅ No regression in application functionality
- ✅ Security validation passed
- ✅ Rollback tested

---

### STORY-002: Foreign Key Index Optimization (P0)

**Story Type:** Performance Enhancement
**Priority:** 🔴 P0 (HIGH)
**Assignee:** @data-engineer (Dara)
**Effort:** 1-2 hours
**Status:** READY FOR DEVELOPMENT
**Dependencies:** STORY-001 (RLS/Prisma must be fixed first for schema stability)

**Description:**
Add missing indexes on foreign keys to improve query performance, particularly for list operations and joins.

**Acceptance Criteria:**
- [ ] AC1: P0 indexes created (conversations.lead_id, conversation_messages.conversation_id, leads.hub_company_id)
- [ ] AC2: Explain plans show index usage
- [ ] AC3: No duplicate indexes created
- [ ] AC4: No downtime (online index creation)

**Subtasks:**
- [ ] ST-2.1: Identify missing FK indexes (30min)
- [ ] ST-2.2: Create index script (30min)
- [ ] ST-2.3: Deploy to staging + test (30min)
- [ ] ST-2.4: Production deployment (30min)

**Performance Metrics:**
- Baseline: Current query performance
- Target: -30% latency on list operations
- Validation: Compare explain plans before/after

**CodeRabbit Quality Gates:**
- Indexes: Redundancy check, naming conventions
- Performance: Validate index effectiveness

**Definition of Done:**
- ✅ Indexes in production
- ✅ Performance improvement validated
- ✅ No regressions

---

### STORY-003: RLS Audit Framework & Implementation (P1)

**Story Type:** Security Hardening
**Priority:** 🟡 P1 (HIGH)
**Assignee:** @data-engineer (Dara)
**Effort:** 8-10 hours
**Status:** READY FOR DEVELOPMENT
**Dependencies:** STORY-001 (RLS understanding required)

**Description:**
Comprehensive RLS policy audit and fixes across 5 critical schemas (mod_stock, mod_crm, mod_finance, mod_attendance, mod_comercial) to ensure complete multi-tenant isolation.

**Acceptance Criteria:**
- [ ] AC1: Audit query created and documented
- [ ] AC2: All RLS policies identified and mapped
- [ ] AC3: Policies updated in 5 schemas (hub_company_id checks)
- [ ] AC4: 2-company isolation test validates all schemas
- [ ] AC5: No policies with USING(true) or USING(false)
- [ ] AC6: Documentation updated with RLS patterns

**Subtasks by Schema:**
- [ ] ST-3.1: mod_stock audit + fixes (2h)
- [ ] ST-3.2: mod_crm audit + fixes (2h)
- [ ] ST-3.3: mod_finance audit + fixes (1.5h)
- [ ] ST-3.4: mod_attendance audit + fixes (1.5h)
- [ ] ST-3.5: mod_comercial audit + fixes (1h)
- [ ] ST-3.6: Testing + validation (1h)

**Testing Requirements:**
- Multi-company isolation test (read different data per company)
- Negative test (verify unauthorized access blocked)
- Cross-schema consistency validation

**CodeRabbit Quality Gates:**
- SQL: RLS policy syntax correctness
- Security: Verify hub_company_id checks present
- Logic: Validate policy conditions

**Definition of Done:**
- ✅ All 5 schemas have correct RLS policies
- ✅ Multi-company isolation validated
- ✅ No security gaps

---

### STORY-004: Query Optimization (Performance P1)

**Story Type:** Performance Enhancement
**Priority:** 🟡 P1 (MEDIUM)
**Assignee:** @dev (Dex) — API/Query layer with @data-engineer (Dara) guidance
**Effort:** 3-4 hours
**Status:** READY FOR DEVELOPMENT
**Dependencies:** STORY-001, STORY-002 (indexes must be in place)

**Description:**
Identify and fix N+1 query patterns in critical user flows (catalog items, conversations, leads searches).

**Acceptance Criteria:**
- [ ] AC1: N+1 patterns identified in 3+ queries
- [ ] AC2: Queries refactored to use JOIN/include patterns
- [ ] AC3: Query count reduced (< 5 queries per operation)
- [ ] AC4: Pagination implemented on large result sets
- [ ] AC5: Performance baseline: -30% latency improvement

**Subtasks:**
- [ ] ST-4.1: Identify N+1 patterns (1h)
- [ ] ST-4.2: Refactor critical queries (1.5h)
- [ ] ST-4.3: Add pagination (0.5h)
- [ ] ST-4.4: Performance testing (1h)

**Performance Metrics:**
- Measure query count reduction
- Latency improvement (baseline → -30% target)
- Database load reduction

**CodeRabbit Quality Gates:**
- Query patterns: N+1 detection, JOIN efficiency
- Pagination: Validate cursor/offset patterns
- Type safety: Ensure Prisma includes are correct

**Definition of Done:**
- ✅ All N+1 patterns fixed
- ✅ -30% latency improvement validated
- ✅ Pagination working correctly

---

### STORY-005: Design Tokens Setup (Foundation - P0)

**Story Type:** Infrastructure / Design System
**Priority:** 🔴 P0 (CRITICAL - Foundation for all frontend work)
**Assignee:** @dev (Dex) — Frontend work with @ux-design-expert (Uma) guidance
**Effort:** 4-6 hours
**Status:** READY FOR DEVELOPMENT
**Dependencies:** None (can start Week 2)

**Description:**
Implement design token infrastructure: Create TypeScript definitions, CSS variables, Tailwind config integration, and custom hooks for design token usage in components.

**Acceptance Criteria:**
- [ ] AC1: Design tokens defined in 7 layers (colors, spacing, typography, shadows, transitions, hooks, Tailwind)
- [ ] AC2: CSS variables file generated and exported
- [ ] AC3: Tailwind config updated with design tokens
- [ ] AC4: useSemanticColor hook created and tested
- [ ] AC5: No TypeScript errors
- [ ] AC6: Tokens accessible in all components

**Subtasks:**
- [ ] ST-5.1: Create design-tokens.ts (1h)
- [ ] ST-5.2: Create CSS variables file (1h)
- [ ] ST-5.3: Update Tailwind config (1.5h)
- [ ] ST-5.4: Create useSemanticColor hook (1h)
- [ ] ST-5.5: Testing + validation (0.5h)

**Technical Specs:**
- Location: src/core/ui/design-tokens/
- Format: TypeScript + CSS variables
- Hook: useSemanticColor for React components
- Color palette: 7 semantic intents (primary, success, warning, error, info, neutral, text)

**CodeRabbit Quality Gates:**
- TypeScript: Type safety for token access
- CSS: Variable naming conventions
- Tailwind: Config validation

**Definition of Done:**
- ✅ Design tokens fully implemented
- ✅ All layers working (colors, spacing, typography, etc.)
- ✅ Components can use tokens without errors

---

### STORY-006: UnifiedClientDetailsModal Consolidation (P0)

**Story Type:** Component Consolidation
**Priority:** 🔴 P0 (HIGH - Foundational pattern)
**Assignee:** @dev (Dex) with @ux-design-expert (Uma) guidance
**Effort:** 4-6 hours
**Status:** READY FOR DEVELOPMENT
**Dependencies:** STORY-005 (Design tokens foundation)

**Description:**
Consolidate 11 duplicate UnifiedClientDetailsModal components into single source of truth in core UI library. Includes updating imports in 11 modules and deleting old copies.

**Acceptance Criteria:**
- [ ] AC1: Master component created in src/core/ui/components/modals/
- [ ] AC2: 11 modules updated with correct imports (all must work)
- [ ] AC3: 10 old component directories deleted
- [ ] AC4: No broken imports (grep verification)
- [ ] AC5: Visual regression test: 0 differences
- [ ] AC6: E2E test: Modal works in all 11 module contexts

**Subtasks:**
- [ ] ST-6.1: Audit 11 locations + verify identical (1h)
- [ ] ST-6.2: Create master component (2h)
- [ ] ST-6.3: Update 11 module imports (1.5h) [gradual: one module at a time]
- [ ] ST-6.4: Delete old copies (0.5h)
- [ ] ST-6.5: Testing (1h)

**Testing Requirements:**
- Functional: Modal works in all 11 modules
- Visual: No regression (screenshot compare)
- E2E: Complete user flows with modal

**Modules to Update:**
1. modules/comercial/indicacoes/
2. modules/comercial/marketing/nicho/madereira/
3. modules/comercial/pos-venda/nicho/madereira/
4. modules/comercial/vendas/nicho/madereira/
5. modules/financeiro/financeiro/
6. modules/gestao/gestao/
7. modules/gestao/gestao/planejamento/
8. modules/gestao/indicadores/
9. modules/gestao/parceiros/
10. modules/plataforma/atendimento/
11. modules/plataforma/home/ + modules/plataforma/integracoes/

**CodeRabbit Quality Gates:**
- Component: Props, TypeScript types
- Imports: No circular dependencies
- Testing: Visual regression validation

**Definition of Done:**
- ✅ 1 master component in core
- ✅ All 11 modules using master copy
- ✅ 0 broken imports
- ✅ Visual regression validated

---

### STORY-007: Modal State Management Hooks (P0)

**Story Type:** Utility Hooks / DX Improvement
**Priority:** 🔴 P0 (HIGH)
**Assignee:** @dev (Dex)
**Effort:** 2-3 hours
**Status:** READY FOR DEVELOPMENT
**Dependencies:** STORY-005 (Design tokens context)

**Description:**
Create reusable hooks for modal state management: useModalState (single modal) and useCRUDModals (CRUD operations). Update 13+ modules to use new hooks instead of duplicated useState patterns.

**Acceptance Criteria:**
- [ ] AC1: useModalState hook created (open, close, toggle, isOpen)
- [ ] AC2: useCRUDModals hook created (create, edit, delete, details modals)
- [ ] AC3: 13+ modules updated with new hooks
- [ ] AC4: Hooks exported from core/ui/hooks/
- [ ] AC5: 80% boilerplate reduction verified
- [ ] AC6: Tests pass for all hook usage

**Subtasks:**
- [ ] ST-7.1: Design useModalState hook (0.5h)
- [ ] ST-7.2: Design useCRUDModals hook (0.5h)
- [ ] ST-7.3: Implement both hooks (1h)
- [ ] ST-7.4: Update 13+ modules (1h)
- [ ] ST-7.5: Testing (0.5h)

**Hook APIs:**
```typescript
// useModalState
const { isOpen, open, close, toggle } = useModalState(initialState)

// useCRUDModals
const { create, edit, delete, details } = useCRUDModals()
// Each: { isOpen, open, close, toggle }
```

**CodeRabbit Quality Gates:**
- TypeScript: Hook type safety
- React: Proper hook rules (no conditional calls)
- Testing: Mock hook usage

**Definition of Done:**
- ✅ Both hooks created and exported
- ✅ All 13+ modules using new hooks
- ✅ 80% boilerplate reduction measured

---

### STORY-008: Component Consolidations Phase 2 (Form/Table/Filter) (P1)

**Story Type:** Component Consolidation
**Priority:** 🟡 P1 (MEDIUM)
**Assignee:** @dev (Dex x2) — Frontend team
**Effort:** 12-14 hours
**Status:** READY FOR DEVELOPMENT
**Dependencies:** STORY-005, STORY-006, STORY-007 (foundation)

**Description:**
Consolidate remaining high-impact component patterns: Form field wrappers, Table headers/footers, Filter panels. Includes creation of consolidated components and updates to 20+ module locations.

**Subtasks:**
- [ ] ST-8.1: Form field wrapper consolidation (3h)
  - Create FormSection with variants
  - Update 8-12 modules
  - Result: 400 lines → 150 lines (62% reduction)

- [ ] ST-8.2: Table headers/footers consolidation (5h)
  - Create DataTable base components
  - Update 6-8 table instances
  - Result: 600 lines → 250 lines (58% reduction)

- [ ] ST-8.3: Filter panels consolidation (4-5h)
  - Create FilterChip, DateRangeSelector, MultiSelectFilter, SearchFilter
  - Consolidate 7+ filter panels
  - Result: 600 lines → 200 lines (67% reduction)

- [ ] ST-8.4: Testing across all consolidations (2h)

**Acceptance Criteria:**
- [ ] AC1: All 3 component types consolidated
- [ ] AC2: 20+ modules updated with new components
- [ ] AC3: Visual regression: 0 differences
- [ ] AC4: All tests pass
- [ ] AC5: Code reduction measured (avg 60%+)

**CodeRabbit Quality Gates:**
- Components: Prop types, TypeScript
- Consolidation: No regression, proper inheritance
- Testing: Visual + functional

**Definition of Done:**
- ✅ All 3 component families consolidated
- ✅ 20+ modules using consolidated components
- ✅ 60% code reduction verified

---

### STORY-009: Colors Migration & Final Consolidations (P1)

**Story Type:** Design System Implementation
**Priority:** 🟡 P1 (MEDIUM)
**Assignee:** @dev (Dex x2) — Frontend team
**Effort:** 30-40 hours (phased across Days 9-12, doesn't block other work)
**Status:** READY FOR DEVELOPMENT
**Dependencies:** STORY-005 (Design tokens), STORY-007-008 (component foundation)

**Description:**
Comprehensive migration of 150+ hardcoded colors to design tokens. Phase includes:
1. Colors migration (30-40 hours phased)
2. Responsive design standardization (2-3 hours)
3. Bundle size measurement (1-2 hours)
4. Visual regression testing (2-3 hours)

**Subtasks:**
- [ ] ST-9.1: Audit hardcoded colors (3h)
- [ ] ST-9.2: Create migration script (2h)
- [ ] ST-9.3: Phase 1 - Core UI components (5h)
- [ ] ST-9.4: Phase 2 - Module components (10h)
- [ ] ST-9.5: Phase 3 - Remaining (10-15h)
- [ ] ST-9.6: Responsive design audit + fixes (2-3h)
- [ ] ST-9.7: Bundle size measurement (1-2h)
- [ ] ST-9.8: Visual regression testing (2-3h)

**Acceptance Criteria:**
- [ ] AC1: 0 hardcoded colors in code (unless unavoidable CSS-in-JS)
- [ ] AC2: All colors use design tokens
- [ ] AC3: Visual regression test: 0 differences
- [ ] AC4: Bundle size <5% increase (acceptable)
- [ ] AC5: Responsive design standardized (mobile-first)
- [ ] AC6: Accessibility improved (WCAG AA 9/10)

**Additional Consolidations (included):**
- Skeleton screens consolidation (2-3h)
- Empty states consolidation (1-2h)
- Toast/alert consolidation (1-2h)
- Icon library consolidation to Lucide (2-3h)
- Breadcrumbs consolidation (1-2h)
- Pagination consolidation (3-4h)

**CodeRabbit Quality Gates:**
- Color usage: All use tokens
- Responsive: Breakpoint consistency
- Accessibility: Contrast ratios, ARIA labels
- Bundle: Size analysis, optimization suggestions

**Definition of Done:**
- ✅ 0 hardcoded colors
- ✅ All colors use design tokens
- ✅ Visual regression: 0 differences
- ✅ Bundle size acceptable
- ✅ Responsive design consistent
- ✅ WCAG AA compliance 9/10

---

### STORY-010: Validation, Testing & Production Deployment (P1)

**Story Type:** QA / Deployment
**Priority:** 🟡 P1 (HIGH)
**Assignee:** @qa (Quinn) + DevOps (deployment)
**Effort:** 7-10 hours
**Status:** READY FOR DEVELOPMENT
**Dependencies:** STORY-001 through STORY-009 (all previous stories)

**Description:**
Comprehensive validation, testing, and production deployment including accessibility audit, performance validation, bundle size analysis, team training, and production deployment with monitoring.

**Subtasks:**
- [ ] ST-10.1: Bundle size measurement (1-2h)
  - Tool: webpack-bundle-analyzer
  - Validate: <5% increase acceptable

- [ ] ST-10.2: Accessibility validation WCAG AA (3h)
  - Tool: axe DevTools
  - Check: Contrast ratios, ARIA labels, keyboard navigation
  - Target: 9/10 score

- [ ] ST-10.3: Performance audit (2h)
  - Measure: Core Web Vitals, query performance
  - Validate: N+1 fixes working
  - Target: >90 Lighthouse score

- [ ] ST-10.4: Documentation finalization (2h)
  - Design system guide
  - Migration guide for developers
  - Team training materials

- [ ] ST-10.5: Production deployment (2h)
  - Staging smoke test
  - Blue-green or canary deployment
  - Monitor error rates & performance

- [ ] ST-10.6: Team training workshop (2-3h)
  - Live walkthrough of design system
  - Hands-on pairing sessions
  - Q&A

**Acceptance Criteria:**
- [ ] AC1: All 4 quality metrics met (bundle, a11y, perf, tests)
- [ ] AC2: Staging smoke test: 100% pass
- [ ] AC3: Production deployment: 0 critical incidents
- [ ] AC4: Performance metrics: maintained or improved
- [ ] AC5: Team training: 100% attendance
- [ ] AC6: Documentation: complete & published

**Testing Scope:**
- Functional regression: All features work
- Visual regression: No UI differences
- Accessibility: WCAG AA compliance
- Performance: Query + page load optimization
- Security: RLS validation, no vulnerabilities

**CodeRabbit Quality Gates (Final):**
- Overall code quality review
- Security: Final vulnerability scan
- Performance: Final optimization check
- Architecture: Pattern consistency

**Definition of Done:**
- ✅ All quality metrics validated
- ✅ Production deployed successfully
- ✅ Team trained & confident
- ✅ Monitoring in place

---

## 📊 EPIC METRICS & SUCCESS TRACKING

### Key Performance Indicators (KPIs)

| KPI | Baseline | Target | Tracking |
|-----|----------|--------|----------|
| Code duplication | 23% | <5% | Weekly scan |
| Annual maintenance cost | R$ 54,250 | R$ 14,938 | Monthly review |
| Feature delivery time | Baseline | -20% | Sprint metrics |
| Developer satisfaction | Baseline | +30% | Post-survey |
| Security vulnerabilities | 1 CRITICAL | 0 | Continuous scan |
| WCAG compliance | 7/10 | 9/10 | Final audit |
| Bundle size delta | Baseline | <5% increase | Measurement |

### Success Definition
- ✅ All 4 P0 blockers fixed (RLS, Prisma, indexes, tokens)
- ✅ 75% code duplication reduction achieved
- ✅ 73% annual cost reduction validated
- ✅ Team trained and confident with new patterns
- ✅ 0 critical issues post-deployment

---

## 👥 TEAM STRUCTURE & ASSIGNMENTS

### Core Team (4-5 people, 2-3 weeks)

**Database Engineer (1 FTE)**
- Owner: STORY-001, STORY-002, STORY-003, STORY-004
- Timeline: Week 1 (12-15 hours)
- Agent: @data-engineer (Dara)

**Frontend Developer 1 (1 FTE)**
- Owner: STORY-005, STORY-006, STORY-007
- Timeline: Week 2 (15-20 hours)
- Agent: @dev (Dex) with @ux-design-expert (Uma) guidance

**Frontend Developer 2 (1 FTE)**
- Owner: STORY-008, STORY-009 (parallel with Dev 1)
- Timeline: Week 2-3 (15-20 hours)
- Agent: @dev (Dex) with @ux-design-expert (Uma) guidance

**QA Engineer (1 FTE)**
- Owner: STORY-010 (Testing + deployment)
- Timeline: Week 1-3 (8-10 hours, distributed)
- Agent: @qa (Quinn)

**Architect (PT - 20% time)**
- Owner: Oversight, coordination, quality gates
- Timeline: Week 1-3 (5 hours)
- Agent: @architect (Aria)

---

## 🔀 DEPENDENCIES & CRITICAL PATH

### Critical Path (Must Happen First)
```
Day 1 (MON 23 Feb):
  └─ STORY-001: RLS + Prisma fixes (3-4h)
       ↓ Unblocks
  STORY-002: FK Indexes (1-2h)
  STORY-003: RLS Audit (starts after 001)

Day 6 (WED 2 Mar):
  └─ STORY-005: Design tokens (4-6h)
       ↓ Foundation for all frontend
  STORY-006: UnifiedClientDetailsModal
  STORY-007: Modal hooks
  STORY-008-009: Additional consolidations
```

### No Blockers Between
- STORY-001 & STORY-004 (parallel, DB engineer can multi-task)
- STORY-005-009 (parallel frontend work, 2 developers)

---

## 🚀 GO/NO-GO DECISION GATES

### Gate 1: Executive Approval (REQUIRED)
- **Decision:** Proceed with R$ 13-16K investment?
- **Owner:** CFO/VP Engineering
- **Timeline:** This week (Feb 23-27)
- **Approval:** Budget + Resource allocation

### Gate 2: Team Readiness (REQUIRED)
- **Decision:** Team committed to 2-3 week sprint?
- **Owner:** VP Engineering/Tech Lead
- **Timeline:** Before March 2
- **Approval:** Resource confirmation

### Gate 3: Technical Readiness (REQUIRED)
- **Decision:** RLS approach validated?
- **Owner:** CTO + @architect (Aria)
- **Timeline:** Before STORY-001 starts
- **Approval:** Security clearance

### Gate 4: Mid-Point Review (RECOMMENDED)
- **Timing:** End of Week 1 (Friday Feb 27)
- **Check:** Database fixes validated in production
- **Decision:** Proceed with frontend consolidation or pause?

---

## 📋 DELIVERABLES BY PHASE

### Phase 1 Deliverables (Database)
- RLS vulnerability fix (production deployed)
- Prisma schema corrected
- FK indexes in production
- RLS audit report
- Query optimization recommendations

### Phase 2 Deliverables (Frontend)
- Design tokens system (7 layers)
- UnifiedClientDetailsModal (master)
- Modal state hooks
- Form/Table/Filter consolidated components
- 150+ colors migrated to tokens
- Bundle size report

### Phase 3 Deliverables (Validation)
- Accessibility audit report (WCAG AA)
- Performance metrics report
- Design system documentation
- Developer migration guide
- Team training materials
- Production deployment checklist

---

## ✅ APPROVAL & SIGN-OFF

**This epic is READY FOR SPRINT PLANNING**

Approvals Required:
- [ ] CFO / Finance Lead: Budget approval
- [ ] VP Engineering: Resource & timeline approval
- [ ] CTO / Chief Architect: Security & architecture approval
- [ ] VP Product: Roadmap priority & stakeholder alignment

---

**Status:** ✅ EPIC READY FOR STORY CREATION
**Next Step:** @sm creates individual stories from this epic
**Owner:** Morgan (@pm)
**Created:** 23 de fevereiro de 2026

