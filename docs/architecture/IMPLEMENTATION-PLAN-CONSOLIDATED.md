# Implementation Plan — Consolidated Consolidation Roadmap
**Data:** 23 de fevereiro de 2026
**Executor:** Aria (@architect)
**Status:** FASE 8 — Detailed Implementation Plan
**Duração:** 12 dias (2-3 semanas full-time)
**Esforço Total:** 67-82 horas

---

## 📋 OVERVIEW — Phases & Subtasks

### Summary
```
FASE 5: Database Remediation         12-15 horas    Week 1 (23-27 fev)
FASE 6: Frontend Consolidation       40-50 horas    Week 2-3 (2-6 mar)
FASE 7: Validation & Deploy          7-10 horas     Week 3 (9-13 mar)
──────────────────────────────────────────────────────────────────
TOTAL                                67-82 horas    12 dias
```

---

## 🎯 PHASE 1: DATABASE REMEDIATION (SEMANA 1)

### Phase 1A: Critical Database Fixes (Day 1-2)

#### Task 1.1: RLS USING(true) Vulnerability Fix
**Prioridade:** 🔴 P0 CRÍTICO
**Duração:** 2-3 horas
**Owner:** Database Engineer
**Status:** PENDING
**Subtasks:**
- [ ] 1.1.1 Identify all tables with USING(true) (30min)
  - Query: `SELECT tablename, policyname, qual FROM pg_policies WHERE qual LIKE '%USING (true)%'`
  - Expected: inventory_cycles (primary), check for others
- [ ] 1.1.2 Create fix SQL script (30min)
  - Pattern: Replace `USING (true)` with `USING (hub_company_id = auth.jwt() -> 'company_id'::text::uuid)`
  - Validate: Write both DROP + CREATE policies
- [ ] 1.1.3 Test on replica/staging (30min)
  - 2-company isolation test (read different data per company)
  - Negative test: Verify USING(true) doesn't work
- [ ] 1.1.4 Deploy to production (30min)
  - Maintenance window: 30min max downtime
  - Rollback plan ready
- [ ] 1.1.5 Validate post-deploy (30min)
  - Run isolation test on production
  - Check logs for errors
**Success Criteria:**
- ✅ USING(true) removed from all tables
- ✅ Multi-tenant isolation validated (2+ companies test)
- ✅ Rollback script tested

**Acceptance:** `SELECT * FROM pg_policies WHERE qual LIKE '%USING (true)%'` returns 0 rows

---

#### Task 1.2: Prisma P1012 Duplicate Field Relations Fix
**Prioridade:** 🔴 P0 CRÍTICO
**Duração:** 1-2 horas
**Owner:** Backend Developer
**Status:** PENDING
**Subtasks:**
- [ ] 1.2.1 Identify P1012 errors (15min)
  - Run: `npx prisma validate` or `npm run build`
  - Document error lines and affected models
- [ ] 1.2.2 Analyze relationship ambiguities (30min)
  - Review prisma/schema.prisma for bidirectional relations
  - Identify which relations need `@relation("name")`
- [ ] 1.2.3 Apply @relation names (30min)
  - Add explicit relation names to disambiguate
  - Example: `@relation("LeadConversations", fields: [leadId], references: [id])`
- [ ] 1.2.4 Generate Prisma client (15min)
  - Run: `npx prisma generate`
  - Verify compilation succeeds
- [ ] 1.2.5 Test build (15min)
  - Run: `npm run build`
  - Verify no TypeScript errors
**Success Criteria:**
- ✅ `npx prisma generate` succeeds with 0 errors
- ✅ `npm run build` completes successfully
- ✅ No P1012 errors in schema validation

**Acceptance:** `npx prisma generate && npm run build` returns 0 errors

---

#### Task 1.3: Add Missing Foreign Key Indexes (P0)
**Prioridade:** 🔴 P0
**Duração:** 1-2 hours
**Owner:** Database Engineer
**Status:** PENDING
**Subtasks:**
- [ ] 1.3.1 Identify missing FK indexes (30min)
  - Query: Check foreign keys without indexes
  - Focus: conversations.lead_id, conversation_messages.conversation_id, leads.hub_company_id
- [ ] 1.3.2 Create index script (30min)
  - Pattern: `CREATE INDEX idx_{table}_{field} ON {table}({field});`
  - Batch P0 indexes (highest priority)
- [ ] 1.3.3 Test index creation (30min)
  - Run on staging: Verify indexes created
  - Explain plans: Verify index usage
- [ ] 1.3.4 Deploy indexes (30min)
  - No downtime (online index creation in PostgreSQL)
  - Monitor for performance
**Success Criteria:**
- ✅ 8-10 P0 indexes created
- ✅ No duplicate indexes
- ✅ Query plans show index usage

**Acceptance:** `SELECT * FROM pg_indexes WHERE tablename IN (...)` shows new indexes

---

### Phase 1B: RLS Policy Audit & Fixes (Day 2-4)

#### Task 1.4: RLS Policy Audit Framework Setup
**Prioridade:** 🟡 P1
**Duração:** 1-2 hours
**Owner:** Database Engineer
**Status:** PENDING
**Subtasks:**
- [ ] 1.4.1 Create RLS audit query (30min)
  - Query: List all policies with their USING/WITH CHECK clauses
  - Format: table, policy_name, type (USING/WITH), conditions
- [ ] 1.4.2 Identify policies needing fixes (30min)
  - Find: Policies that don't check hub_company_id
  - Prioritize: Core multi-tenant schemas (mod_stock, mod_crm, mod_finance, mod_attendance, mod_comercial)
- [ ] 1.4.3 Create fix templates (30min)
  - Template: Correct RLS policy pattern
  - Include: DROP old + CREATE new
- [ ] 1.4.4 Document audit checklist (15min)
  - Checklist: What each policy should validate
  - Reference: Multi-tenancy isolation requirements
**Success Criteria:**
- ✅ Audit query created and tested
- ✅ 5+ policies identified for fixing
- ✅ Templates ready for fixes

---

#### Task 1.5: Fix RLS in mod_stock Schema (Day 3)
**Prioridade:** 🟡 P1
**Duração:** 2 hours
**Owner:** Database Engineer
**Status:** PENDING
**Subtasks:**
- [ ] 1.5.1 Audit mod_stock tables (30min)
  - List tables: 12 tables in schema
  - Check: Current RLS policies
- [ ] 1.5.2 Apply RLS fixes (1h)
  - For each table: Update/create policy checking hub_company_id
  - Include: CREATE POLICY statements
- [ ] 1.5.3 Test isolation (30min)
  - Create 2 test companies with data
  - Query as each: Verify isolation
**Subtasks Ready:** Yes
**Acceptance:** 2-company isolation test passes

---

#### Task 1.6: Fix RLS in mod_crm Schema (Day 3)
**Prioridade:** 🟡 P1
**Duração:** 2 hours
**Owner:** Database Engineer
**Status:** PENDING
**Subtasks:**
- [ ] 1.6.1 Audit mod_crm tables (30min)
- [ ] 1.6.2 Apply RLS fixes (1h)
- [ ] 1.6.3 Test isolation (30min)

---

#### Task 1.7: Fix RLS in Other 3 Schemas (Day 4)
**Prioridade:** 🟡 P1
**Duração:** 2-3 hours
**Owner:** Database Engineer
**Status:** PENDING
**Subtasks:**
- [ ] 1.7.1 mod_finance (1h)
- [ ] 1.7.2 mod_attendance (1h)
- [ ] 1.7.3 mod_comercial (0.5-1h)

---

### Phase 1C: Query Optimization (Day 4-5)

#### Task 1.8: Query Performance Analysis & Fixes
**Prioridade:** 🟡 P1
**Duração:** 3-4 hours
**Owner:** Backend Developer
**Status:** PENDING
**Subtasks:**
- [ ] 1.8.1 Identify N+1 patterns (1h)
  - Queries: catalog_items + categories, conversations + messages
  - Tool: Query explain plans, application logs
- [ ] 1.8.2 Refactor with JOIN/include (1.5h)
  - Convert: N+1 to single query with include/select
  - Test: Verify query count reduction
- [ ] 1.8.3 Add pagination (0.5h)
  - Implement: take/skip or cursor pagination
  - Prevent: Large result sets
- [ ] 1.8.4 Performance testing (1h)
  - Baseline: Measure before
  - After: Verify improvements
  - Target: -30% latency on list operations

---

### Phase 1D: Testing & Validation (Day 5)

#### Task 1.9: Full Regression Testing
**Prioridade:** 🟡 P1
**Duração:** 2 hours
**Owner:** QA Engineer
**Status:** PENDING
**Subtasks:**
- [ ] 1.9.1 Database connectivity test (30min)
  - Verify: All apps connect successfully
  - Check: No connection timeouts
- [ ] 1.9.2 Multi-tenancy isolation test (1h)
  - Setup: 2+ test companies
  - Verify: Each company sees only own data
  - Negative test: Cross-company access denied
- [ ] 1.9.3 Query performance baseline (30min)
  - Measure: Common list operations
  - Compare: Before/after database fixes

---

#### Task 1.10: Production Deploy Readiness
**Prioridade:** 🟡 P1
**Duração:** 2 hours
**Owner:** DevOps/Database Lead
**Status:** PENDING
**Subtasks:**
- [ ] 1.10.1 Backup current schema (30min)
  - Create: Snapshot of prod database
  - Document: Backup location & rollback procedure
- [ ] 1.10.2 Staging validation (1h)
  - Deploy: All fixes to staging
  - Test: Full regression on staging
  - Verify: Performance improvements
- [ ] 1.10.3 Production deployment plan (30min)
  - Timeline: Maintenance window
  - Procedure: Step-by-step deploy
  - Rollback: Ready-to-execute plan

---

## 💻 PHASE 2: FRONTEND CONSOLIDATION (SEMANA 2-3)

### Phase 2A: Design Tokens Setup (Day 6-7)

#### Task 2.1: Setup CSS Variables & Tailwind Config
**Prioridade:** 🔴 P0
**Duração:** 4-6 hours
**Owner:** Frontend Lead
**Status:** PENDING
**Subtasks:**
- [ ] 2.1.1 Create design-tokens.ts (1h)
  - Define: 7-layer token structure (colors, spacing, typography, shadows, transitions)
  - Reference: DESIGN-TOKENS-EXTRACTION.md
- [ ] 2.1.2 Setup CSS variables (1h)
  - Create: src/core/ui/styles/tokens.css
  - Export: All tokens as --token-name format
- [ ] 2.1.3 Update tailwind.config.ts (1.5h)
  - Import: Design tokens
  - Extend: colors, spacing, fontSize, boxShadow
  - Verify: Build succeeds
- [ ] 2.1.4 Create useSemanticColor hook (1h)
  - Hook: Access tokens in React components
  - Usage: `const color = useSemanticColor('primary')`
- [ ] 2.1.5 Testing & validation (0.5h)
  - Verify: Tokens accessible in all layers
  - Check: No TypeScript errors
**Success Criteria:**
- ✅ Design tokens fully defined (7 layers)
- ✅ CSS variables created & exported
- ✅ Tailwind config integrated
- ✅ useSemanticColor hook working

---

### Phase 2B: Critical Component Consolidation (Day 6-8)

#### Task 2.2: UnifiedClientDetailsModal Consolidation
**Prioridade:** 🔴 P0
**Duração:** 4-6 hours
**Owner:** Frontend Developer
**Status:** PENDING
**Subtasks:**
- [ ] 2.2.1 Audit 11 locations (1h)
  - List: All 11 UnifiedClientDetailsModal copies
  - Compare: Verify they're identical
  - Document: Differences if any
- [ ] 2.2.2 Create master component (2h)
  - Location: src/core/ui/components/modals/UnifiedClientDetailsModal.tsx
  - Copy: Best version from existing copies
  - Props: Make fully configurable
- [ ] 2.2.3 Update 11 module imports (1.5h)
  - Import: From src/core/ui/components/modals/
  - Test: Each module works after update
  - Gradual: One module at a time
- [ ] 2.2.4 Delete old copies (30min)
  - Remove: 10 old component directories
  - Verify: No broken imports
- [ ] 2.2.5 Testing & QA (1h)
  - Functional: Component works in all modules
  - Visual: No regression
  - E2E: Full flow works
**Success Criteria:**
- ✅ 1 master component in core
- ✅ 11 modules using master copy
- ✅ 10 old copies deleted
- ✅ 3,300 lines of redundancy eliminated (95% reduction)

---

#### Task 2.3: Modal State Management Hooks
**Prioridade:** 🔴 P0
**Duración:** 2-3 hours
**Owner:** Frontend Developer
**Status:** PENDING
**Subtasks:**
- [ ] 2.3.1 Design useModalState hook (30min)
  - Hook: Single modal state management
  - API: { isOpen, open, close, toggle }
- [ ] 2.3.2 Design useCRUDModals hook (30min)
  - Hook: CRUD modal states (create, edit, delete, details)
  - API: { create, edit, delete, details }
- [ ] 2.3.3 Implement hooks (1h)
  - Create: src/core/ui/hooks/useModalState.ts
  - Create: src/core/ui/hooks/useCRUDModals.ts
- [ ] 2.3.4 Update 13+ modules (1h)
  - Replace: useState patterns with hooks
  - Test: Each module after update
- [ ] 2.3.5 Testing (0.5h)
  - Functional: Modals open/close correctly
  - State: Modal state manages correctly
**Success Criteria:**
- ✅ useModalState hook created & exported
- ✅ useCRUDModals hook created & exported
- ✅ 13+ modules using new hooks
- ✅ 80% boilerplate reduction

---

### Phase 2C: Form/Table/Filter Components (Day 8-9)

#### Task 2.4: Form Field Wrapper Consolidation
**Prioridade:** 🟡 P1
**Duración:** 3 hours
**Owner:** Frontend Developer
**Status:** PENDING
**Subtasks:**
- [ ] 2.4.1 Audit form components (30min)
- [ ] 2.4.2 Create consolidated FormSection (1h)
- [ ] 2.4.3 Update 8-12 modules (1h)
- [ ] 2.4.4 Testing (0.5h)
**Result:** 400 lines → 150 lines (62% reduction)

---

#### Task 2.5: Table Headers/Footers Consolidation
**Prioridade:** 🟡 P1
**Duración:** 4-5 hours
**Owner:** Frontend Developer
**Status:** PENDING
**Subtasks:**
- [ ] 2.5.1 Analyze table patterns (1h)
- [ ] 2.5.2 Create DataTable base components (2h)
- [ ] 2.5.3 Update 6-8 table instances (1.5h)
- [ ] 2.5.4 Testing (0.5h)
**Result:** 600 lines → 250 lines (58% reduction)

---

#### Task 2.6: Filter Panels Consolidation
**Prioridade:** 🟡 P1
**Duración:** 4-5 hours
**Owner:** Frontend Developer
**Status:** PENDING
**Subtasks:**
- [ ] 2.6.1 Create filter components (2h)
  - FilterChip, DateRangeSelector, MultiSelectFilter, SearchFilter
- [ ] 2.6.2 Consolidate 7+ filter panels (2h)
- [ ] 2.6.3 Testing (1h)
**Result:** 600 lines → 200 lines (67% reduction)

---

### Phase 2D: Additional Component Consolidations (Day 9-10)

#### Task 2.7: Skeleton Screens Consolidation
**Prioridade:** 🟡 P1
**Duración:** 2-3 hours
**Owner:** Frontend Developer
**Status:** PENDING
**Subtasks:**
- [ ] 2.7.1 Create Skeleton base component (1h)
- [ ] 2.7.2 Create variants (card, table, list) (0.5h)
- [ ] 2.7.3 Update 10+ components (1h)
- [ ] 2.7.4 Testing (0.5h)
**Result:** 300 lines → 100 lines (67% reduction)

---

#### Task 2.8: Empty States Consolidation
**Prioridade:** 🟡 P1
**Duración:** 1-2 hours
**Owner:** Frontend Developer
**Status:** PENDING
**Subtasks:**
- [ ] 2.8.1 Create EmptyState component (0.5h)
- [ ] 2.8.2 Update 8+ modules (0.5h)
- [ ] 2.8.3 Testing (0.5h)
**Result:** 250 lines → 75 lines (70% reduction)

---

#### Task 2.9: Toast/Alert & Icon Library Consolidation
**Prioridade:** 🟡 P1
**Duración:** 3-4 hours
**Owner:** Frontend Developer
**Status:** PENDING
**Subtasks:**
- [ ] 2.9.1 Setup Shadcn Toast + useToast hook (1.5h)
- [ ] 2.9.2 Consolidate icon libraries to Lucide (1.5h)
- [ ] 2.9.3 Update modules (1h)
**Result:** 150 lines → 20 lines toast (87% reduction), -18KB bundle size

---

### Phase 2E: Colors & Responsive Design Migration (Day 10-12)

#### Task 2.10: Hardcoded Colors → Design Tokens Migration
**Prioridade:** 🟡 P1
**Duración:** 30-40 hours (phased over Days 10-12)
**Owner:** Frontend Team
**Status:** PENDING
**Subtasks:**
- [ ] 2.10.1 Audit hardcoded colors (3h)
  - Find: All instances of hardcoded colors
  - Categorize: By color value
  - Prioritize: Most common colors first
- [ ] 2.10.2 Create migration script (2h)
  - Script: Find & replace patterns
  - Validate: Test replacements
- [ ] 2.10.3 Manual color migration (20-25h)
  - Phase 1: Core UI components (5h)
  - Phase 2: Module components (10h)
  - Phase 3: Remaining (5-10h)
- [ ] 2.10.4 Visual regression testing (3-5h)
  - Screenshot: Before & after
  - Compare: Pixel-perfect validation
  - Fix: Any visual discrepancies
**Success Criteria:**
- ✅ 0 hardcoded colors in code (unless CSS-in-JS)
- ✅ All colors use design tokens
- ✅ Visual regression: 0 differences

---

#### Task 2.11: Responsive Design Standardization
**Prioridade:** 🟡 P1
**Duración:** 2-3 hours
**Owner:** Frontend Developer
**Status:** PENDING
**Subtasks:**
- [ ] 2.11.1 Audit responsive patterns (0.5h)
- [ ] 2.11.2 Document mobile-first standard (0.5h)
- [ ] 2.11.3 Update inconsistencies (1h)
- [ ] 2.11.4 Testing on devices (0.5h)
**Success Criteria:**
- ✅ Mobile-first approach documented
- ✅ Consistent breakpoint usage
- ✅ Responsive on mobile/tablet/desktop

---

## ✅ PHASE 3: VALIDATION & DEPLOYMENT (SEMANA 3)

#### Task 3.1: Bundle Size Measurement
**Prioridade:** 🟢 P2
**Duración:** 1-2 hours
**Owner:** Frontend Lead
**Status:** PENDING
**Subtasks:**
- [ ] 3.1.1 Establish baseline (1h)
  - Tool: webpack-bundle-analyzer
  - Measure: Current bundle size
- [ ] 3.1.2 Post-consolidation measurement (0.5h)
  - Compare: Before/after
  - Target: <5% increase (acceptable with new features)

---

#### Task 3.2: Accessibility Validation (WCAG AA)
**Prioridade:** 🟡 P1
**Duración:** 3 hours
**Owner:** QA Engineer
**Status:** PENDING
**Subtasks:**
- [ ] 3.2.1 Contrast ratio audit (1h)
  - Tool: axe DevTools
  - Verify: All text meets WCAG AA contrast
- [ ] 3.2.2 ARIA labels review (1h)
  - Check: All interactive elements have labels
  - Verify: Screen reader compatibility
- [ ] 3.2.3 Keyboard navigation test (1h)
  - Test: Tab through all components
  - Verify: Focus indicators visible
  - Fix: Any keyboard traps

---

#### Task 3.3: Performance Audit
**Prioridade:** 🟡 P1
**Duración:** 2 hours
**Owner:** Frontend Lead
**Status:** PENDING
**Subtasks:**
- [ ] 3.3.1 Measure Core Web Vitals (1h)
  - Tool: Lighthouse
  - Measure: LCP, CLS, FID
  - Target: >90 score
- [ ] 3.3.2 Monitor query performance (0.5h)
  - Verify: N+1 fixes working
  - Measure: Query response times
- [ ] 3.3.3 Code splitting review (0.5h)
  - Check: Lazy loading working
  - Verify: No bundle bloat

---

#### Task 3.4: Documentation Finalization
**Prioridade:** 🟡 P1
**Duración:** 2 hours
**Owner:** Frontend Lead + Architect
**Status:** PENDING
**Subtasks:**
- [ ] 3.4.1 Design system documentation (1h)
  - Write: Component usage guide
  - Include: Examples & best practices
- [ ] 3.4.2 Migration guide (0.5h)
  - Document: How teams should migrate
  - Include: Common patterns & gotchas
- [ ] 3.4.3 Team training materials (0.5h)
  - Record: 10-min video walkthrough
  - Create: Quick reference card

---

#### Task 3.5: Production Deployment
**Prioridade:** 🔴 P0
**Duración:** 2 hours
**Owner:** DevOps/Frontend Lead
**Status:** PENDING
**Subtasks:**
- [ ] 3.5.1 Staging smoke test (1h)
  - Deploy: All changes to staging
  - Test: Full regression
  - Verify: No blocking issues
- [ ] 3.5.2 Production deployment (0.5h)
  - Deploy: Blue-green or canary
  - Monitor: Error rates & performance
  - Rollback: Ready if needed
- [ ] 3.5.3 Post-deploy monitoring (0.5h)
  - Monitor: Application metrics
  - Alert: On any anomalies
  - Dashboard: Real-time status

---

#### Task 3.6: Team Training & Adoption
**Prioridade:** 🟡 P1
**Duración:** 2-3 hours (spanning Days 11-12 + Day 1 Week 4)
**Owner:** Frontend Lead + Architect
**Status:** PENDING
**Subtasks:**
- [ ] 3.6.1 Design system workshop (2h)
  - Audience: All frontend developers
  - Content: Token system, component patterns, consolidation patterns
  - Format: Live walkthrough + Q&A
- [ ] 3.6.2 Hands-on pairing sessions (1h)
  - Pair: New developers with design system mentor
  - Task: Implement small feature using new patterns
  - Goal: Confidence building

---

## 📊 TIMELINE & DEPENDENCIES

### Critical Path Analysis
```
Day 1 (23 fev - Monday)
  ├─ Task 1.1: RLS Fix (2-3h) ← CRITICAL BLOCKER
  ├─ Task 1.2: Prisma Fix (1-2h) ← CRITICAL BLOCKER
  └─ Task 1.3: FK Indexes (1h)

Day 2-4 (24-26 fev)
  ├─ Task 1.4: RLS Audit (1-2h)
  ├─ Tasks 1.5-1.7: RLS Fixes in 5 schemas (6-8h)
  └─ Task 1.8: Query Optimization (3-4h)

Day 5 (27 fev - Friday)
  ├─ Task 1.9: Full regression testing (2h)
  └─ Task 1.10: Production deployment (2h)

Day 6-8 (2-4 mar - Mon-Wed)
  ├─ Task 2.1: Design tokens setup (4-6h) ← FOUNDATION FOR OTHERS
  ├─ Task 2.2: UnifiedClientDetailsModal (4-6h)
  ├─ Task 2.3: Modal hooks (2-3h)
  └─ Tasks 2.4-2.6: Form/Table/Filter (10-12h)

Day 9-10 (5-6 mar - Thu-Fri)
  ├─ Tasks 2.7-2.9: Skeleton/Empty/Toast (6-7h)
  └─ Task 2.10: Colors migration starts (10-15h, continues to Day 12)

Day 11-12 (9-10 mar - Mon-Tue, partial)
  ├─ Task 2.10: Colors migration continues (20-25h)
  ├─ Task 2.11: Responsive design (2-3h)
  ├─ Task 3.1: Bundle size (1-2h)
  └─ Task 3.2: Accessibility (3h)

Day 13+ (11+ mar - Wed+)
  ├─ Task 3.3: Performance audit (2h)
  ├─ Task 3.4: Documentation (2h)
  ├─ Task 3.5: Production deploy (2h)
  └─ Task 3.6: Team training (2-3h)
```

### Dependency Matrix
```
Task 1.1 (RLS Fix)
  ↓ Blocks: Task 1.4 (RLS Audit Framework setup can proceed in parallel)

Task 1.2 (Prisma Fix)
  ↓ Unblocks: All backend development

Task 2.1 (Design Tokens Setup)
  ↓ Blocks: Tasks 2.4-2.11 (all color/design updates)
  ↓ Depends on: None

Task 2.2 (UnifiedClientDetailsModal)
  ↓ No dependencies

Task 2.10 (Colors Migration)
  ↓ Depends on: Task 2.1 (Design tokens setup)
```

---

## 👥 RESOURCE ALLOCATION

### Team Structure (4-5 people, 2-3 weeks)

**Database Engineer (1 FTE)**
- Week 1: FASE 5 (Tasks 1.1-1.10) = 12-15 hours
- Week 2+: On-call for database issues

**Frontend Developer (2 FTE)**
- Developer 1: FASE 6 Phase 1-2 (Tasks 2.1-2.6) = 15-20 hours
- Developer 2: FASE 6 Phase 2-3 (Tasks 2.7-2.11) = 15-20 hours
- Overlap: Days 8-12 for colors migration (30-40 hours split)

**QA/Testing Engineer (1 FTE)**
- Week 1: Database testing (Task 1.9) = 2 hours
- Week 2-3: Frontend testing (Tasks 3.1-3.2) = 5 hours
- Ongoing: Regression testing throughout

**Architect (1 PT = 20% time)**
- Coordination & oversight = 5 hours
- Planning & decision-making
- Documentation review

**Total:** 4-5 people × 2-3 weeks = 67-82 hours

---

## ✅ SUCCESS CRITERIA & ACCEPTANCE

### Phase 1 (Database) Success
- ✅ RLS USING(true) removed from all tables
- ✅ Prisma schema compiles without P1012 errors
- ✅ 8-10 FK indexes created and validated
- ✅ Multi-tenant isolation tested and verified (2+ companies)
- ✅ Query performance improved (-30% latency on list ops)
- ✅ Full regression testing passes
- ✅ 0 critical issues in staging

### Phase 2 (Frontend) Success
- ✅ Design tokens extracted and implemented (7 layers)
- ✅ UnifiedClientDetailsModal consolidated (1 source, 11 → 1)
- ✅ Modal hooks created and adopted (useModalState, useCRUDModals)
- ✅ 12+ pattern consolidations complete
- ✅ Hardcoded colors → design tokens (0 hardcoded colors)
- ✅ Bundle size <5% increase
- ✅ WCAG AA compliance (9/10 score)
- ✅ Visual regression: 0 differences
- ✅ Responsive design standardized

### Phase 3 (Deployment) Success
- ✅ Staging smoke test: 100% pass
- ✅ Production deployment: 0 critical incidents
- ✅ Performance metrics: Maintained or improved
- ✅ Team training: 100% attendance
- ✅ Documentation: Complete & published

---

## 🚀 MILESTONE TRACKING

### Weekly Milestones

**Week 1 (23-27 Feb):**
- [ ] Monday EOD: RLS + Prisma fixes deployed to staging
- [ ] Wednesday EOD: RLS audit completed across 5 schemas
- [ ] Friday EOD: Database changes in production, all tests passing

**Week 2 (2-6 Mar):**
- [ ] Monday EOD: Design tokens setup complete
- [ ] Wednesday EOD: UnifiedClientDetailsModal consolidated
- [ ] Friday EOD: All 12 component consolidations in staging

**Week 3 (9-13 Mar):**
- [ ] Monday EOD: Colors migration 75% complete
- [ ] Wednesday EOD: All testing complete, production ready
- [ ] Friday EOD: Production deployed, team training completed

---

## 📋 DELIVERABLES CHECKLIST

### Phase 1 Deliverables
- [ ] RLS vulnerability fix SQL script
- [ ] Prisma schema corrected
- [ ] Index creation scripts
- [ ] RLS policy audit report
- [ ] Query optimization recommendations
- [ ] Staging validation report
- [ ] Production deployment runbook

### Phase 2 Deliverables
- [ ] Design tokens YAML/TypeScript
- [ ] CSS variables file
- [ ] Updated Tailwind config
- [ ] useSemanticColor hook
- [ ] UnifiedClientDetailsModal (master)
- [ ] useModalState & useCRUDModals hooks
- [ ] Form/Table/Filter consolidated components
- [ ] Skeleton/Empty/Toast components
- [ ] Icon library audit & consolidation
- [ ] Bundle size report

### Phase 3 Deliverables
- [ ] Production deployment checklist
- [ ] Accessibility audit report (WCAG AA)
- [ ] Performance audit report
- [ ] Design system documentation
- [ ] Migration guide for developers
- [ ] Team training materials
- [ ] Post-deployment monitoring dashboard

---

## 🎓 KNOWLEDGE TRANSFER

### Documentation Required
1. Design System Guide
   - Token structure & usage
   - Component patterns
   - Consolidation patterns (what was duplicated & why)

2. Developer Onboarding
   - How to use useSemanticColor
   - How to use useModalState/useCRUDModals
   - Common consolidation patterns

3. Architecture Decision Log
   - Why consolidation (ROI, maintenance)
   - Phased approach rationale
   - Technology choices

---

## ⚠️ RISK MITIGATION

### Risk 1: RLS Fix Breaks Data Access
**Mitigation:** Test thoroughly on staging before production, rollback script ready

### Risk 2: Component Consolidation Breaks Modules
**Mitigation:** Gradual migration with aliasing, test each module individually

### Risk 3: Visual Regression During Colors Migration
**Mitigation:** Visual regression testing with pixel comparison, rollback plan

### Risk 4: Timeline Slippage
**Mitigation:** Prioritize P0 first, defer P2 if needed, daily standup tracking

---

## 🎯 SUCCESS FACTORS

1. **Database fixes on Day 1** — Unblocks everything else
2. **Design tokens early** — Foundation for all other consolidations
3. **Phased approach** — P0 → P1 → P2 (manage risk & team capacity)
4. **Daily standup** — Track progress & blockers
5. **Test-first mindset** — Validate before moving to next task
6. **Team training included** — Adoption is part of project

---

**Status:** ✅ IMPLEMENTATION PLAN READY FOR EXECUTION
**Owner:** Project Lead
**Approval Required:** Before execution
**Data:** 23 de fevereiro de 2026
**Executor:** Aria (@architect)
