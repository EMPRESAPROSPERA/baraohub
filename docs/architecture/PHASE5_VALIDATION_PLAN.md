# ✅ Phase 5: Draft & Validation Coordination Plan

**Fase 5 de 10: Brownfield Discovery Validation**
**Data:** 20/02/2026
**Coordinator:** Quinn (@qa)
**Status:** 🚀 INICIADO

---

## Executive Overview

```
Phase 5 Execution Model: PARALLEL VALIDATION (3 Workstreams)

Workstream 1: DATABASE VALIDATION
Owner: @data-engineer (Dara)
Duration: 4-6 hours
Deliverables: RLS-verification.md, performance-baseline.md

Workstream 2: PERFORMANCE & ARCHITECTURE
Owner: @architect (Aria)
Duration: 6-8 hours
Deliverables: performance-baseline.md, deployment-strategy.md

Workstream 3: ACCESSIBILITY & FRONTEND
Owner: @ux-design-expert (Uma)
Duration: 4-5 hours
Deliverables: a11y-audit.md, component-consolidation-plan.md

TOTAL PARALLEL TIME: 6-8 hours
SEQUENTIAL REVIEW: 2-3 hours
TOTAL PHASE 5: 2-3 days
```

---

## Workstream 1: DATABASE VALIDATION

**Owner:** @data-engineer (Dara)
**Timeline:** 4-6 hours
**QA Gate:** db-specialist-review.md

### 1.1 RLS Policy Verification (2-3 hours)

```yaml
TASK: Verify RLS policies prevent cross-tenant data leakage

EXECUTION STEPS:
  1. List all RLS policies in mod_stock schema
  2. For each policy:
     - Verify it filters by hub_company_id
     - Check WITH CHECK clause prevents privilege escalation
     - Test positive case: User can access own company data
     - Test negative case: User cannot access other company data

  3. Test protocol:
     - Create test users for company_a and company_b
     - Execute: *test-as-user {company_a_user_id}
     - Execute: *test-as-user {company_b_user_id}
     - Verify data isolation at both database and application level

SQL VERIFICATION QUERIES:
  -- List all RLS policies
  SELECT * FROM pg_policies
  WHERE schemaname = 'mod_stock';

  -- Verify RLS is enabled
  SELECT relname, relrowsecurity
  FROM pg_class
  WHERE schemaname = 'mod_stock' AND relrowsecurity = true;

  -- Check policy logic
  SELECT policyname, qual, with_check
  FROM pg_policy
  WHERE tablename IN (
    'stock_inventory', 'stock_movements', 'catalog_products'
  );

EXPECTED OUTPUT: RLS-verification.md
└─ Summary: All policies verified or gaps documented
└─ Verdict: PASS | FAIL | CONCERNS
```

### 1.2 Performance Benchmarking (2-3 hours)

```yaml
TASK: Benchmark critical queries against SLO targets

CRITICAL QUERIES TO BENCHMARK:
  1. Product lookup by ID
     └─ SLO: < 50ms (P99)
     └─ Query: SELECT * FROM catalog_products WHERE id = $1
     └─ Expected: Uses index on PK

  2. Stock availability check
     └─ SLO: < 50ms (P99)
     └─ Query: SELECT quantity_available FROM stock_inventory
        WHERE product_id = $1 AND location_id = $2
     └─ Expected: Uses (product_id, location_id) index

  3. Movement history (last 30 days)
     └─ SLO: < 500ms (P99)
     └─ Query: SELECT * FROM stock_movements
        WHERE hub_company_id = $1
          AND created_at >= NOW() - INTERVAL '30 days'
        ORDER BY created_at DESC LIMIT 100
     └─ Expected: Uses (hub_company_id, created_at DESC) index

BENCHMARKING PROTOCOL:
  1. Use EXPLAIN (ANALYZE, BUFFERS) for actual plans
  2. Run query 100+ times (warm cache)
  3. Measure P50, P95, P99 latencies
  4. Check index hit ratio
  5. Identify any sequential scans or N+1 patterns

EXPECTED OUTPUT: performance-baseline.md
└─ Query 1: Actual latency vs SLO
└─ Query 2: Actual latency vs SLO
└─ Query 3: Actual latency vs SLO
└─ Verdict: MET | BELOW | CONCERNING
```

### 1.3 Foreign Key Validation (1 hour)

```yaml
TASK: Verify data integrity with foreign keys

VALIDATION QUERIES:
  -- Check for orphaned records in stock_inventory
  SELECT COUNT(*) as orphaned
  FROM mod_stock.stock_inventory i
  LEFT JOIN mod_stock.catalog_products p ON i.product_id = p.id
  WHERE p.id IS NULL;

  -- Check for orphaned records in stock_movements
  SELECT COUNT(*) as orphaned
  FROM mod_stock.stock_movements m
  LEFT JOIN mod_stock.stock_inventory i ON m.inventory_id = i.id
  WHERE i.id IS NULL;

EXPECTED RESULT: 0 orphaned records

EXPECTED OUTPUT: Included in db-specialist-review.md
└─ FK constraint status: OK | GAPS FOUND
└─ Orphaned records: None | [list]
```

---

## Workstream 2: PERFORMANCE & ARCHITECTURE

**Owner:** @architect (Aria)
**Timeline:** 6-8 hours
**QA Gate:** architect-specialist-review.md

### 2.1 Query Performance Analysis (3-4 hours)

```yaml
TASK: Deep analyze query performance using EXPLAIN plans

PROTOCOL:
  1. For each critical query:
     └─ Generate EXPLAIN (ANALYZE, BUFFERS) output
     └─ Identify execution plan
     └─ Check for:
        - Sequential scans on large tables
        - Missing indexes
        - N+1 query patterns
        - Suboptimal join strategies

  2. Analyze results:
     └─ Do actual latencies match SLOs?
     └─ Are indexes being used effectively?
     └─ Are there opportunities for optimization?

EXPECTED OUTPUT: performance-analysis.md
├─ Query plans (with actual execution data)
├─ Bottleneck identification
├─ Index recommendations
├─ Optimization opportunities
└─ Estimated improvement potential
```

### 2.2 Deployment Strategy (2-3 hours)

```yaml
TASK: Document CI/CD, scaling, and rollback strategy

DELIVERABLES:
  1. CI/CD Pipeline
     ├─ Build stage (lint, typecheck, compile)
     ├─ Test stage (unit, integration, E2E)
     ├─ Review stage (CodeRabbit, QA)
     └─ Deploy stage (staging → prod)

  2. Scaling Strategy
     ├─ Horizontal scaling (load balancing)
     ├─ Vertical scaling (instance sizes)
     ├─ Database replication
     └─ Caching layers

  3. Rollback Procedures
     ├─ Zero-downtime rollback
     ├─ Data recovery procedures
     └─ Communication plan

EXPECTED OUTPUT: deployment-strategy.md
└─ Executable steps for each stage
```

### 2.3 Architecture Alignment (1 hour)

```yaml
TASK: Verify architecture matches CLAUDE.md principles

CHECKLIST:
  ☐ Three-layer pattern (core → modules → integrations)
  ☐ Multi-tenancy (hub_company_id in all tables)
  ☐ Design tokens usage (no hardcoded colors)
  ☐ RLS policies (tenant isolation)
  ☐ Type safety (full TypeScript)
  ☐ Naming conventions (PascalCase, camelCase, snake_case)
  ☐ No circular dependencies
  ☐ No core importing from modules

EXPECTED OUTPUT: architecture-alignment.md
└─ All principles verified or gaps documented
```

---

## Workstream 3: ACCESSIBILITY & FRONTEND

**Owner:** @ux-design-expert (Uma)
**Timeline:** 4-5 hours
**QA Gate:** ux-specialist-review.md

### 3.1 Accessibility Audit (2-3 hours)

```yaml
TASK: Run comprehensive WCAG AA accessibility audit

TESTING SCOPE:
  1. Automated tools (axe DevTools or similar)
     └─ Browser extension scanning
     └─ Identify violations and best practice issues

  2. Manual keyboard navigation
     ├─ Tab order correctness
     ├─ Focus management in modals
     ├─ Escape key closes modals
     └─ Skip links present

  3. Screen reader testing
     ├─ Labels associated with inputs
     ├─ Error messages announced
     ├─ Form structure proper
     └─ Landmarks defined

  4. Color contrast verification
     ├─ Text:background ratios (4.5:1 minimum)
     ├─ UI components (3:1 minimum)
     ├─ Color not sole indicator of state
     └─ Dark mode contrast checked

EXPECTED OUTPUT: a11y-audit.md
├─ Violations found (by WCAG level)
├─ Best practice issues
├─ Fixes needed
└─ Verdict: WCAG AA COMPLIANT | GAPS FOUND
```

### 3.2 Component Consolidation Plan (1-2 hours)

```yaml
TASK: Create detailed consolidation plan for duplicate components

FOCUS AREAS:
  1. UnifiedClientDetailsModal (3+ instances)
     └─ Map locations
     └─ Identify differences
     └─ Plan consolidation
     └─ Create migration steps

  2. FormField molecule creation
     └─ Design props interface
     └─ Define variants
     └─ Create hook helpers
     └─ Document usage patterns

  3. Component library structure
     └─ Propose core/ui/components/ layout
     └─ Define import patterns
     └─ Create migration guide

EXPECTED OUTPUT: component-consolidation-plan.md
├─ Current state (3+ copies)
├─ Target state (1 source)
├─ Migration steps (by priority)
├─ Effort estimates (P0/P1/P2)
└─ Timeline (1-2 weeks for P0)
```

### 3.3 Design Tokens Export (1 hour)

```yaml
TASK: Export design tokens in W3C DTCG format

DELIVERABLES:
  1. tokens.json (DTCG format)
     └─ Typography, spacing, colors, shadows
     └─ Organized hierarchically

  2. tokens.css (CSS variables)
     └─ :root { --color-primary: ... }
     └─ Ready for Tailwind integration

  3. tokens-tailwind.js (Tailwind config)
     └─ Extend config with custom tokens
     └─ Maintain design token sync

EXPECTED OUTPUT: tokens-exported.md
└─ 3 formats generated
└─ Interoperability verified
└─ Integration tested
```

---

## Workstream Synchronization

### Timeline View

```
Day 1 (Wednesday 2026-02-20):
  09:00 - Kickoff (15 min)
  09:15 - All workstreams start in parallel
    ├─ Dara: RLS verification + performance benchmarking
    ├─ Aria: Query analysis + deployment strategy
    └─ Uma: A11y audit + component consolidation plan
  17:00 - End of day sync (30 min)

Day 2 (Thursday 2026-02-21):
  09:00 - Continue parallel work
  14:00 - Specialist reviews (1 hour each)
  15:00 - Consolidate findings (1 hour)
  16:00 - Gate decisions (30 min)
  17:00 - Prepare for Phase 6

Day 3 (Friday 2026-02-22):
  09:00 - Address "NEEDS WORK" items (if any)
  12:00 - Final validation
  14:00 - Ready for Phase 6 proceeding
```

### Dependency Map

```
RLS Verification
    ↓
Performance Baseline
    ↓
Architecture Alignment ← Deployment Strategy
                    ↓
                A11y Audit
                    ↓
            Component Plan
                    ↓
            → Consolidate Findings (Phase 6)
```

---

## Deliverables Checklist

### By Workstream

```yaml
WORKSTREAM 1 (Database):
  ☐ RLS-verification.md (2-3 hours)
  ☐ performance-baseline.md (2-3 hours)
  ☐ Foreign key validation (1 hour)
  ☐ db-specialist-review.md (gate file)

WORKSTREAM 2 (Architecture):
  ☐ performance-analysis.md (3-4 hours)
  ☐ deployment-strategy.md (2-3 hours)
  ☐ architecture-alignment.md (1 hour)
  ☐ architect-specialist-review.md (gate file)

WORKSTREAM 3 (Frontend):
  ☐ a11y-audit.md (2-3 hours)
  ☐ component-consolidation-plan.md (1-2 hours)
  ☐ tokens-exported.md (1 hour)
  ☐ ux-specialist-review.md (gate file)
```

### Summary

```
TOTAL DELIVERABLES: 12 documents
TOTAL EFFORT: 18-25 hours (parallel: 6-8 hours calendar time)
QUALITY GATE: 3x specialist reviews + consolidation
STATUS: Ready for Phase 6 (Finalization)
```

---

## Quality Gate Criteria (Phase 5)

### All Workstreams Must Achieve:

```yaml
APPROVED:
  ☐ No critical security gaps (RLS working)
  ☐ Performance within SLOs (or documented trade-offs)
  ☐ WCAG AA accessibility compliance
  ☐ Architecture alignment with CLAUDE.md
  ☐ Clear consolidation roadmap
  ☐ All specialist reviews signed off

CONCERNS:
  - Minor gaps that can be addressed in Phase 6-7
  - Non-blocking improvements documented

BLOCKED:
  - RLS bypass detected
  - Performance < 50% of SLO targets
  - Accessibility barriers preventing use
  - Architecture misalignment requiring redesign
```

---

## Contingency Plans

### If RLS Verification Fails

```yaml
IMPACT: Security issue → Phase 6 blocked
ACTION:
  1. Identify affected policies
  2. Create hotfix immediately
  3. Re-verify policies
  4. Document root cause
  5. Resume Phase 5
TIMELINE: +2-3 hours
```

### If Performance Below SLO

```yaml
IMPACT: Performance issue → Phase 6 addresses
ACTION:
  1. Identify bottleneck query
  2. Recommend optimization (index, query rewrite)
  3. Schedule optimization in Phase 7
  4. Document current vs target
  5. Resume Phase 5
TIMELINE: No blocking
```

### If A11y Issues Critical

```yaml
IMPACT: Accessibility issue → Phase 6 addresses
ACTION:
  1. Categorize issues (WCAG A/AA/AAA)
  2. Create backlog items for fixes
  3. Schedule remediation in Phase 7
  4. Document baseline
  5. Resume Phase 5
TIMELINE: No blocking
```

---

## Success Criteria

**Phase 5 Complete When:**

```yaml
✅ All 12 deliverables created
✅ 3x specialist reviews completed
✅ No blocking issues found
✅ All gate decisions are APPROVED | CONCERNS
✅ Clear roadmap for Phase 6-7
✅ All findings documented
✅ Team alignment achieved
```

---

## Next Steps (After Phase 5)

### Phase 6: Finalization

```
@architect consolidates feedback
@data-engineer finalizes schema
@ux-design-expert finalizes components
@qa provides final gate decision
→ Ready for Phase 7 (QA Review)
```

### Phase 7: QA Review

```
Full gate review of all changes
Final sign-off before epics
```

### Phases 8-10: Epic Creation & Story Writing

```
@pm creates epics from findings
@sm drafts stories for implementation
@dev ready to start work
```

---

**Document:** PHASE5_VALIDATION_PLAN.md
**Coordinator:** Quinn (@qa) ✅
**Status:** 🚀 READY TO EXECUTE

---

## 🚀 Execute Validation Now?

All workstreams ready to start. Coordinator (Quinn) will:
1. Monitor parallel progress
2. Coordinate between teams
3. Collect deliverables
4. Provide consolidation summary
5. Generate Phase 6 readiness report

**Timeline: 2-3 days (parallel execution)**

Ready to proceed? 🚀

