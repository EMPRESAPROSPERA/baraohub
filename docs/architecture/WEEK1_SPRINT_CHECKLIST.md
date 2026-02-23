# ✅ WEEK 1 EXECUTION CHECKLIST — Sprint 1.1-1.3

**Period:** Feb 23-29, 2026
**Total Effort:** 7 hours
**Team:** @data-engineer (Dara), @dev (Dex), @architect (Aria)

---

## SPRINT 1.1: RLS POLICY AUDIT & FIX [CRITICAL]

**Owner:** @data-engineer (Dara)
**Duration:** 2 hours
**Blocker:** YES (must complete before FASE 4 → production)

### Task 1.1.1: Identify Broken Policies
```bash
# COMMAND:
grep -r "USING(true)" /d/github/barao/baron-uni-nexus/supabase/

# EXPECTED OUTPUT:
# Location 1: mod_crm_leads table policy
# Location 2: mod_attendance_conversations table policy
# Location 3: mod_finance_accounts table policy

# ACCEPTANCE:
[ ] 3 broken policies identified
[ ] Files containing policies documented
[ ] Severity assessment: 🔴 CRITICAL
```

**Time Estimate:** 15 minutes

---

### Task 1.1.2: Create Migration File
```bash
# FILE: supabase/migrations/[YYYYMMDD]_fix_rls_security_bypass.sql

# CONTENT TEMPLATE:
-- Fix RLS security bypass on 3 tables
-- Issue: USING(true) allows any user to read any row

BEGIN;

-- 1. Fix mod_crm_leads policy
DROP POLICY IF EXISTS "users_can_view_leads" ON mod_crm_leads;
CREATE POLICY "users_can_view_leads" ON mod_crm_leads
  FOR SELECT
  USING (
    hub_company_id = auth.jwt() -> 'company_id'::text::uuid
  );

-- 2. Fix mod_attendance_conversations policy
DROP POLICY IF EXISTS "users_can_view_conversations" ON mod_attendance_conversations;
CREATE POLICY "users_can_view_conversations" ON mod_attendance_conversations
  FOR SELECT
  USING (
    hub_company_id = auth.jwt() -> 'company_id'::text::uuid
  );

-- 3. Fix mod_finance_accounts policy
DROP POLICY IF EXISTS "users_can_view_accounts" ON mod_finance_accounts;
CREATE POLICY "users_can_view_accounts" ON mod_finance_accounts
  FOR SELECT
  USING (
    hub_company_id = auth.jwt() -> 'company_id'::text::uuid
  );

COMMIT;

# ACCEPTANCE:
[ ] Migration file created
[ ] All 3 policies corrected
[ ] SQL syntax validated
[ ] Company ID field verified in schema
```

**Time Estimate:** 45 minutes

---

### Task 1.1.3: Test Company Isolation
```bash
# PREREQUISITE:
# - Have 2 test companies created (A and B)
# - Have test user in company A, test user in company B

# TEST SCENARIO:
npm run test:e2e -- --testNamePattern="rls.*company.*isolation"

# EXPECTED RESULTS:
✅ Company A user CAN read rows with hub_company_id = A
✅ Company A user CANNOT read rows with hub_company_id = B
✅ Company B user CAN read rows with hub_company_id = B
✅ Company B user CANNOT read rows with hub_company_id = A

# MANUAL TEST (if E2E unavailable):
-- Connect as user from Company A (company_id = 123e4567-e89b-12d3-a456-426614174000)
SELECT * FROM mod_crm_leads
WHERE hub_company_id != '123e4567-e89b-12d3-a456-426614174000';
-- Should return: 0 rows (no data leakage)

# ACCEPTANCE:
[ ] E2E test passing (or manual test validating isolation)
[ ] No data leakage between companies
[ ] @data-engineer sign-off
```

**Time Estimate:** 30 minutes

---

## SPRINT 1.2: CORE→MODULES IMPORT CLEANUP

**Owner:** @dev (Dex)
**Duration:** 1 hour
**Blocker:** NO (but required for lint passing)

### Task 1.2.1: Fix useCompanyScope.ts
```typescript
// FILE: src/core/hooks/useCompanyScope.ts

// BEFORE:
import { AccessLevel, ROLE_TO_LEVEL } from "@/core/modules/users/types/accessLevels";

// PROBLEM: Core imports from modules (violates 3-layer architecture)

// AFTER (Option A): Move type to core
// FILE: src/core/types/access-levels.ts
export type AccessLevel = 'admin' | 'manager' | 'user';
export const ROLE_TO_LEVEL = { ... };

// FILE: src/core/hooks/useCompanyScope.ts
import { AccessLevel, ROLE_TO_LEVEL } from "@/core/types/access-levels";

// AFTER (Option B): Remove dependency entirely
// If AccessLevel not used in useCompanyScope, just delete the import

// ACCEPTANCE:
[ ] No @/modules/* imports in useCompanyScope.ts
[ ] Types moved to src/core/types/ OR import removed
[ ] npm run lint passes (no architectural violations)
```

**Time Estimate:** 20 minutes

---

### Task 1.2.2: Clean src/core/index.ts
```typescript
// FILE: src/core/index.ts

// BEFORE:
export * from './modules/debug-control';
export * from './modules/settings-system';
export * from './modules/automation';
export * from './modules/kanban';

// PROBLEM: src/core/index.ts exports modules/* (violates architecture)

// AFTER: Remove all module exports from core
// If these exports are needed elsewhere, they should be in src/modules/index.ts instead

// ALTERNATIVE: If these are truly core utilities, move them to src/core/systems/
// └─ src/core/systems/debug-control/
// └─ src/core/systems/settings-system/
// etc.

// ACCEPTANCE:
[ ] Zero export statements for ./modules/*
[ ] If types needed, they're in src/core/types/
[ ] If utilities needed, they're in src/core/systems/ or src/core/lib/
```

**Time Estimate:** 15 minutes

---

### Task 1.2.3: Validate Architecture
```bash
# COMMAND:
npm run lint -- --rule "no-restricted-imports"

# VALIDATE:
grep -r "from ['\"]@/modules" src/core/
# Expected: 0 results

grep -r "from ['\"]@/integrations" src/core/
# Expected: 0 results

# ACCEPTANCE:
[ ] npm run lint passes (no import violations)
[ ] grep shows 0 results for @/modules imports
[ ] ESLint configured to block future violations
```

**Time Estimate:** 10 minutes

---

## SPRINT 1.3: TYPE SAFETY BASELINE

**Owner:** @dev (Dex)
**Duration:** 4 hours (distributed across days 5-7)
**Target:** 2,001 → <1,800 errors (10% reduction)

### Day 5 Task: Baseline & Analysis (1 hour)

```bash
# COMMAND 1: Get current error count
cd /d/github/barao/baron-uni-nexus/backend
npm run lint 2>&1 | tee lint_baseline_feb23.txt
grep -E "error|warning" lint_baseline_feb23.txt | wc -l
# Output: Should be ~2,001

# COMMAND 2: Identify top 20 violations
grep -r ": any" backend/src/ | sort | head -20 > type_violations_top20.txt

# COMMAND 3: Categorize by file
grep -r ": any" backend/src/ | cut -d: -f1 | sort | uniq -c | sort -rn

# ACCEPTANCE:
[ ] Baseline measurement: 2,001 errors documented
[ ] Top 20 violations identified
[ ] Categories prioritized (API responses, DTOs, services)
```

**Time Estimate:** 1 hour

---

### Days 6-7 Tasks: Fix High-Impact Violations (3 hours)

#### Priority 1: API Response Interfaces (2 violations affecting 10+ endpoints)
```typescript
// FILE: backend/src/*/dto/*.response.dto.ts

// BEFORE:
export class ApiResponse {
  data: any;  // ❌ Too permissive
  error?: any;
  statusCode: number;
}

// AFTER:
export class ApiResponse<T = unknown> {
  data: T;
  error?: ValidationError | null;
  statusCode: number;
  message?: string;
}

// USAGE:
export class GetLeadsResponseDto extends ApiResponse<LeadDto[]> {}

// ACCEPTANCE:
[ ] All API response DTOs typed (not `any`)
[ ] Generic parameters used consistently
[ ] Test responses validate type safety
```

**Time Estimate:** 1 hour

---

#### Priority 2: Service Method Signatures (1 violation affecting stock.service.ts)
```typescript
// FILE: backend/src/stock/stock.service.ts

// BEFORE:
async findCatalog(id: string): Promise<any> {  // ❌ Any return type

// AFTER:
async findCatalog(id: string): Promise<CatalogDto> {  // ✅ Specific type

// ACCEPTANCE:
[ ] All service methods have specific return types
[ ] No Promise<any> remaining
[ ] stock.service.ts errors reduced by 50%
```

**Time Estimate:** 1 hour

---

#### Priority 3: Finance Service Typing (1 violation affecting finance.service.ts)
```typescript
// FILE: backend/src/finance/finance.service.ts

// Similar approach: Replace any with specific types
// Target: Reduce finance.service.ts errors by 50%

// ACCEPTANCE:
[ ] finance.service.ts type errors reduced
```

**Time Estimate:** 1 hour

---

### Final Measurement (Day 7 EOD)

```bash
# COMMAND: Measure improvement
npm run lint 2>&1 | tee lint_final_feb29.txt
grep -E "error|warning" lint_final_feb29.txt | wc -l
# Expected output: <1,800

# COMPARISON:
BASELINE=$(grep -c "error\|warning" lint_baseline_feb23.txt)
FINAL=$(grep -c "error\|warning" lint_final_feb29.txt)
REDUCTION=$((BASELINE - FINAL))
PERCENT=$((REDUCTION * 100 / BASELINE))

echo "Baseline: $BASELINE errors"
echo "Final:    $FINAL errors"
echo "Improvement: $REDUCTION errors ($PERCENT%)"

# ACCEPTANCE:
[ ] Final lint errors: <1,800
[ ] Improvement: >10% reduction
[ ] All tests passing
```

---

## WEEK 1 GATE CRITERIA (Go/No-Go on Feb 29)

### CRITICAL (Must Pass)
```
[ ] RLS policies: USING(true) removed (0 remaining)
[ ] Company isolation: E2E test passing
[ ] Core imports: 0 @/modules imports in src/core/
[ ] ESLint: All architectural rules passing
```

### HIGH (Should Pass)
```
[ ] Type safety: 2,001 → <1,800 errors
[ ] Build: npm run build succeeds (13 pre-existing errors acceptable)
[ ] Tests: npm run test passes
```

### DECISION LOGIC
```
IF (RLS_FIXED && CORE_IMPORTS_CLEAN && TYPE_SAFETY > 10%):
  DECISION = GO TO WEEK 2
  NEXT = Start Sprint 2.1 (Component Consolidation)
ELSE IF (RLS_FIXED && CORE_IMPORTS_CLEAN):
  DECISION = GO (TYPE_SAFETY continue as background task)
  NEXT = Continue sprints in parallel
ELSE:
  DECISION = HOLD (Escalate to @architect)
  ACTION = Debug blockers, extend timeline
```

---

## COMMITS & TRACKING

### Commit 1 (Day 2 or 3)
```
fix(rls): remove USING(true) security bypass [CRITICAL]

- Fix mod_crm_leads RLS policy (company isolation)
- Fix mod_attendance_conversations RLS policy
- Fix mod_finance_accounts RLS policy
- Add E2E test validating multi-tenant isolation

Severity: CRITICAL (data isolation vulnerability)
Tested: E2E rls.company.isolation tests passing
```

### Commit 2 (Day 4)
```
refactor(core): remove module imports from core layer [ARCHITECTURE]

- Remove AccessLevel import from useCompanyScope.ts
- Remove module exports from src/core/index.ts (4 violations)
- Add ESLint rule validation for import boundaries

Enforces: Three-layer architecture
Impact: Lint passing, no functional changes
```

### Commit 3 (Day 8)
```
refactor(types): improve type safety in services [QA]

- Type API response interfaces (affects 10+ endpoints)
- Add specific return types to service methods
- Reduce any types in stock.service.ts
- Reduce any types in finance.service.ts

Result: 2,001 → ~1,780 lint errors (11% improvement)
```

---

## DAILY STANDUP FORMAT (Mon-Fri 10am)

**Participants:** @data-engineer, @dev, @architect
**Duration:** 15 minutes
**Format:**
```
Day [N]: [Task Name]
├─ Status: [✅ ON TRACK | ⚠️ BLOCKED | ❌ OFF TRACK]
├─ Completed: [X/Y subtasks]
├─ Blockers: [None | List]
└─ ETA: [Time to completion]
```

---

## ESCALATION PROCEDURE

**IF TASK TAKES >25% LONGER THAN ESTIMATED:**
1. Notify @architect immediately
2. Provide reason (complexity, unknown issues, etc)
3. Option A: Extend timeline
4. Option B: Reduce scope (defer lower-priority items)

**IF CRITICAL GATE FAILS (RLS or Core imports):**
1. Do NOT proceed to next sprint
2. Escalate to @aios-master
3. Request security/architecture review
4. Schedule recovery plan meeting

---

**Document Version:** 1.0
**Status:** ✅ READY FOR EXECUTION
**Date:** February 23, 2026
**Prepared By:** Aria (🏛️ Architect)

Start date: **February 23, 2026**
Target completion: **February 29, 2026**

