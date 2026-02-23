# 🏛️ ARCHITECT DECISION — Feb 23, 2026

**Agent:** Aria (🏛️ Visionary Architecture)
**Authority:** Constitutional Article III (Architecture Decisions)
**Status:** BINDING DECISION

---

## DECISÃO EXECUTIVA

### Current State Assessment
- **FASE 4 Status:** N8N Integration 80% complete (2/5 services deployed, 3 stubs)
- **Code Health:** 7.4/10 (down from 7.5 due to type safety creep)
- **Critical Issues:** 1 RLS security violation, 2,001 lint errors, 20% code duplication
- **Timeline:** 4 weeks to stabilize architecture before FASE 5 launch

---

## DECISÃO: SECURITY-FIRST ROADMAP (OPTION 1)

### RATIONALE
```
🔴 CRITICAL: RLS USING(true) in 3 tables allows unauthorized data access
🟡 HIGH: 2,001 lint errors indicate systemic type safety degradation
🟡 HIGH: 20% code duplication creates maintenance burden
🟢 LOW: Schema naming, path nesting, documentation (handle in weeks 2-4)

Risk of proceeding without RLS fix: DATA BREACH POTENTIAL
Decision: FIX RLS FIRST (2 hours), then handle type safety + duplication
```

### Timeline
```
WEEK 1 (Feb 23-29): Security + Type Baseline
  └─ Days 1-2:  RLS audit + fix (Sprint 1.1)
  └─ Days 3-4:  Core import cleanup (Sprint 1.2)
  └─ Days 5-7:  Type safety baseline (Sprint 1.3)

WEEK 2 (Mar 1-7): Quality + Consolidation
  └─ Days 8-10: Component consolidation (Sprint 2.1)
  └─ Days 11-12: AuthContext extraction (Sprint 2.2)
  └─ Days 13-14: Query caching + docs (Sprint 2.3-2.4)

WEEK 3 (Mar 8-14): Infrastructure + Logging
  └─ Days 15-16: RLS audit completion (Sprint 3.1)
  └─ Days 17-20: Module path flattening (Sprint 3.2)
  └─ Days 21-22: Structured logging (Sprint 3.3)

WEEK 4 (Mar 15-21): FASE 5 Planning
  └─ Days 23-28: Specification for Evolution/Messaging functions
```

---

## CRITICAL PATH ACTIONS (TODAY)

### IMMEDIATE EXECUTION (Now → Feb 25)

#### 1. RLS Policy Audit & Fix [BLOCKING ALL ELSE]
**Owner:** @data-engineer (Dara)
**Effort:** 2 hours
**Severity:** 🔴 CRITICAL

```bash
# Step 1: Identify broken policies
grep -r "USING(true)" /d/github/barao/baron-uni-nexus/supabase/migrations/

# Expected tables:
#   - mod_crm_leads (mod_crm schema)
#   - mod_attendance_conversations (mod_attendance schema)
#   - mod_finance_accounts (mod_finance schema)

# Step 2: Fix each policy
# File: supabase/migrations/[date]_fix_rls_policies.sql
# FOR EACH TABLE:
#   - Remove USING(true)
#   - Add: USING(hub_company_id = auth.jwt() -> 'company_id'::text::uuid)

# Step 3: Test isolation
npm run test:e2e -- --testNamePattern="company.*isolation"
```

**Definition of Done:**
- ✅ Zero `USING(true)` in supabase/migrations/
- ✅ E2E test showing cross-company isolation working
- ✅ Signed off by @data-engineer

**Commit Message:**
```
fix(rls): remove USING(true) bypass on 3 tables [CRITICAL SECURITY]

- Fix mod_crm_leads RLS policy (company isolation)
- Fix mod_attendance_conversations RLS policy
- Fix mod_finance_accounts RLS policy
- Add E2E test validating multi-tenant isolation

Closes: SECURITY-RLS-VIOLATION
```

---

#### 2. Core→Modules Import Cleanup [BLOCKING LINTING]
**Owner:** @dev (Dex)
**Effort:** 1 hour
**Severity:** 🟡 MEDIUM

```bash
# Files to fix:
# 1. src/core/hooks/useCompanyScope.ts (line ~4)
#    Remove: import { AccessLevel, ROLE_TO_LEVEL } from "@/core/modules/users/types/accessLevels"
#    Replace: Move AccessLevel to src/core/types/ or import from proper location

# 2. src/core/index.ts
#    Remove lines exporting:
#      - export * from './modules/debug-control'
#      - export * from './modules/settings-system'
#      - export * from './modules/automation'
#      - export * from './modules/kanban'

# Validation:
npm run lint -- --rule "no-restricted-imports"
grep -r "from ['\"]@/modules" src/core/
# Expected: 0 results
```

**Definition of Done:**
- ✅ Zero `@/modules/` imports in `src/core/`
- ✅ `npm run lint` shows no architectural violations
- ✅ All core tests passing

**Commit Message:**
```
refactor(core): remove module imports from core layer [ARCHITECTURE]

- Remove AccessLevel import from useCompanyScope.ts
- Remove module exports from src/core/index.ts (4 violations)
- Add ESLint rule validation for import boundaries

Enforces three-layer architecture: Core ← Modules ← Integrations
```

---

### WEEK 1 GOALS (By Feb 29)

#### Sprint 1.3: Type Safety Baseline [ONGOING]
**Owner:** @dev (Dex)
**Effort:** 4 hours (distributed)
**Target:** 2,001 → <1,800 errors

```bash
# Day 1: Baseline and top 20 violations
grep -r ": any" backend/src/ | sort | head -20 > type_violations.txt

# Day 2-3: Fix high-impact services
# Priority order (effort/impact):
#   1. API response interfaces (affects 10+ endpoints)
#   2. DTO definitions (affects validation)
#   3. Service method signatures

# Day 4: Measure and validate
npm run lint 2>&1 | grep -E "error|warning" | tee week1_lint_report.txt
wc -l week1_lint_report.txt
# Expected: <1,800 lines
```

**Target Reduction:**
| Area | Baseline | Target | Effort |
|------|----------|--------|--------|
| **stock.service.ts** | 200+ errors | <50 | 2h |
| **finance.service.ts** | 180+ errors | <40 | 2h |
| **API responses** | 600+ errors | <200 | 4h |
| **DTOs** | 300+ errors | <100 | 3h |
| **Other services** | 721 errors | <560 | 3h |
| **TOTAL** | 2,001 | <1,800 | 14h |

---

## DECISION CONSTRAINTS

### What We WILL DO
```
✅ Fix RLS policies (security)
✅ Clean up core imports (architecture)
✅ Reduce type errors to <1,800 (type safety)
✅ Consolidate 1 duplicate component (maintainability)
✅ Document module patterns (knowledge)
✅ Plan FASE 5-8 backlog (continuity)
```

### What We WILL NOT DO
```
❌ Pause FASE 4 N8N work (continue in parallel)
❌ Refactor all module paths (defer to month 2)
❌ Implement micro-frontends (strategic, not tactical)
❌ Migrate to new frameworks (no scope creep)
❌ Rewrite authentication system (working, stable)
```

---

## ESCALATION & DECISION AUTHORITY

### If RLS Fix Fails
→ Escalate to @aios-master immediately
→ Do NOT deploy to production until fixed
→ Consider security audit of remaining policies

### If Type Safety Takes >6 Hours
→ Report to @architect
→ Consider hiring external consultant for typing audit
→ May reduce scope to top 50 violations only

### If Architecture Issues Persist
→ Trigger architecture review (Article III, CLAUDE.md)
→ May require story rewrite or extended timeline

---

## SUCCESS METRICS (END OF WEEK 1)

```yaml
RLS Security:
  Target: 0 USING(true) policies found
  Evidence: grep -r "USING(true)" supabase/ === empty
  Gate: MUST PASS

Architecture:
  Target: 0 @/modules imports in src/core
  Evidence: grep -r "from ['\"]@/modules" src/core/ === empty
  Gate: MUST PASS

Type Safety:
  Target: Lint errors 2,001 → <1,800 (10% reduction)
  Evidence: npm run lint output <1,800 lines
  Gate: SHOULD PASS (if not, investigate why)

Compilation:
  Target: 13 pre-existing errors remain (no increase)
  Evidence: npm run build 2>&1 | grep -c "error" === 13
  Gate: SHOULD PASS

Testing:
  Target: All E2E tests passing
  Evidence: npm run test:e2e exit code === 0
  Gate: MUST PASS
```

---

## AUTHORITY & SIGNATURES

| Role | Decision | Authority |
|------|----------|-----------|
| **@architect (Aria)** | OPTION 1 adopted | Article III (Architecture) ✅ |
| **@data-engineer (Dara)** | RLS fix prioritized | Article III (Database) ✅ |
| **@dev (Dex)** | Sprint execution | Day-to-day implementation ✅ |
| **@pm (Morgan)** | FASE 5 scheduling | Backlog prioritization ✅ |

**Document Status:** BINDING DECISION
**Effective:** Immediately (Feb 23, 2026)
**Review Date:** Feb 25, 2026 (midweek checkpoint)
**Escalation:** If any CRITICAL gate fails, escalate to @aios-master

---

## NEXT STEPS FOR EACH AGENT

### @data-engineer (Dara)
```
ACTION ITEM 1: RLS Policy Audit (TODAY)
├─ Time: 2 hours
├─ Command: grep -r "USING(true)" supabase/
├─ Output: Fixed migration file + E2E test
└─ Deadline: Feb 25, EOD

ACTION ITEM 2: RLS Coverage Audit (Week 3)
├─ Time: 2 hours
├─ Target: >95% of tables with proper RLS
├─ Deadline: Mar 14
└─ Deliverable: RLS audit report
```

### @dev (Dex)
```
ACTION ITEM 1: Core Import Cleanup (Feb 23-24)
├─ Time: 1 hour
├─ Files: src/core/hooks/useCompanyScope.ts, src/core/index.ts
├─ Command: npm run lint
└─ Deadline: Feb 24, EOD

ACTION ITEM 2: Type Safety Baseline (Feb 25-29)
├─ Time: 4 hours (distributed)
├─ Target: 2,001 → <1,800 errors
├─ Output: Type violations fixed in top 5 services
└─ Deadline: Feb 29, EOD

ACTION ITEM 3: Component Consolidation (Mar 1-3)
├─ Time: 3 hours
├─ Component: UnifiedClientDetailsModal extraction
├─ Output: Consolidated modal in src/core/ui/components/modals/
└─ Deadline: Mar 3, EOD
```

### @architect (Aria)
```
ACTION ITEM 1: Decision Documentation (TODAY)
├─ Output: This document ✅
└─ Status: COMPLETE

ACTION ITEM 2: Midweek Checkpoint (Feb 25)
├─ Time: 30 mins
├─ Validate: RLS fix + Import cleanup complete
└─ Action: Green light for Week 2 or escalate

ACTION ITEM 3: Weekly Strategy Reviews (Every Monday)
├─ Time: 1 hour
├─ Participants: @data-engineer, @dev, @architect
├─ Output: Status + blockers
└─ Frequency: Feb 25, Mar 3, Mar 10, Mar 17
```

### @pm (Morgan)
```
ACTION ITEM 1: FASE 5 Backlog Planning (Week 4, Mar 15-21)
├─ Time: 8 hours
├─ Input: Architecture CONTINUITY_ANALYSIS
├─ Output: 5-8 stories for Evolution/Messaging functions
├─ Deadline: Mar 21
└─ Participants: @architect, @pm, @po

ACTION ITEM 2: Story Prioritization (Mar 22)
├─ Time: 2 hours
├─ Output: Story backlog ordered by dependency
└─ Deadline: Mar 22
```

---

## RESOURCE ALLOCATION

```
TEAM COMMITMENT (4 WEEKS, 58 HOURS):

@data-engineer (Dara):     8 hours
  - RLS fix (2h) + RLS audit (2h) + DDL reviews (4h)

@dev (Dex):               30 hours
  - Import cleanup (1h) + Type safety (4h) + Component consolidation (3h)
  - Query caching (4h) + Path flattening (6h) + Testing (6h) + Integration (6h)

@architect (Aria):        12 hours
  - Decision + strategy (3h) + Weekly reviews (4h) + Validation (5h)

@pm (Morgan):              8 hours
  - FASE 5 specification (8h)

@po (Pax):                 Async (story validation)

TOTAL: 58 hours over 4 weeks
TEAM SIZE: 5 people
VELOCITY: ~14 hours/week
PARALLEL: RLS + Imports + Type safety (Week 1)
```

---

## FINAL NOTE FROM ARCHITECT

> "Baron Hub's architecture is fundamentally sound, but it's starting to show strain from accumulated technical debt. The 2,001 lint errors and critical RLS vulnerability are early warning signs of a system heading toward maintenance difficulties.
>
> This 4-week plan addresses the most urgent issues (security), stabilizes the codebase (types), and prepares the foundation for accelerated feature development in FASE 5-8.
>
> If we execute this plan disciplined, we'll emerge with a cleaner, more maintainable system ready for the next growth phase. If we skip security or delay type safety, we'll be paying compound interest in maintenance debt for the next 6 months.
>
> Choose wisely. I recommend OPTION 1 (this plan)."
>
> — Aria 🏛️ (February 23, 2026)

---

**Document Version:** 1.0
**Status:** ✅ APPROVED & BINDING
**Effective Date:** February 23, 2026
**Next Review:** February 25, 2026 (midweek checkpoint)

