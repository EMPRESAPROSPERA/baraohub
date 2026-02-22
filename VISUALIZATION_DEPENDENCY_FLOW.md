# Dependency Flow Visualization: 7.x → 8.x

**Date**: 22 Feb 2026

---

## High-Level Flow

```
┌─────────────────────────────────────┐
│  Phase 7: Schema & DTO Alignment    │
│  (Fixes, Validation, Synchronization)
└──────────────┬──────────────────────┘
               │
        ┌──────▼──────┐
        │   7.1 DONE  │ Schema Audit (identify problems)
        └──────┬──────┘
               │
        ┌──────▼──────────────────────────────┐
        │ 7.2 / 7.3 / 7.4 / 7.5 READY      │ Fix problems
        │ (Schema + DTOs)                     │
        └──────┬─────────────────────────────┘
               │
        ┌──────▼──────┐
        │   7.6 DONE  │ Prisma Sync (regenerate client)
        └──────┬──────┘
               │
        ┌──────▼──────┐
        │   7.7 DONE  │ QA Validation (confirm all OK)
        └──────┬──────┘
               │
       ╔═══════▼═══════╗
       ║  GATE CLOSED  ║  All 7.x must be DONE
       ║  Phase 7: GO  ║
       ╚═══════╤═══════╝
               │
        ┌──────▼──────────────────────────────┐
        │ Phase 8: Feature Implementation     │
        │ (Sales, Stock, Inventory, etc)    │
        │ 8.1-8.67 can NOW begin             │
        └──────────────────────────────────────┘
```

---

## DTO Dependency Matrix

```
CreateCustomerDto (7.3)
  ├─ 8.1: Sales Migration (create customer for proposal)
  ├─ 8.2: Customer Management
  ├─ 8.19: Customer Portal
  └─ ... (any story creating customers)

CreateProposalDto (7.4) ← CRITICAL BUG FIX
  ├─ 8.1: Sales Migration (primary user)
  ├─ 8.2: Sales Features
  ├─ 8.3: Proposal Management
  ├─ 8.4: Quote System
  └─ ... (any story handling sales)

CreateStockMovementDto (7.5) ← CRITICAL VALIDATIONS
  ├─ 8.30: Product Listing (uses stock data)
  ├─ 8.31: Stock Entry
  ├─ 8.50: Inventory Hierarchy Audit
  ├─ 8.51-8.67: Inventory Management
  └─ ... (any story handling stock)
```

---

## Schema Dependency Matrix

```
product_variations.hub_company_id (7.2)
  ├─ 8.1: Sales Migration (queries product variations)
  ├─ 8.30: Product Listing (lists products with variations)
  ├─ 8.50: Schema Audit (validates hub_company_id present)
  ├─ 8.51-8.67: Inventory Management (all depend on schema)
  └─ Prisma Model (must be generated in 7.6)

RLS Policies (7.2-7.5)
  ├─ 8.1: "User A sees only their data" (requires RLS)
  ├─ 8.2: Security validation
  ├─ 8.10: Marketing features (requires RLS)
  ├─ 8.30: Product filtering by company
  └─ ALL 8.x: Depend on tenant isolation
```

---

## Execution Timeline (Correct Order)

```
Now (22 Feb 2026)
├─ 7.1 ✓ DONE (30 min)
│
├─ 7.2 → MUST EXECUTE (45 min)
│  ├─ Add hub_company_id to product_variations
│  ├─ Create RLS policy
│  ├─ npx prisma generate
│  └─ Blocks: 8.1, 8.30, 8.50+ compilation
│
├─ 7.3 → MUST EXECUTE (1 hour)
│  ├─ Remove company_id from CreateCustomerDto
│  ├─ Add @CompanyScope() pattern
│  └─ Blocks: 8.2 security
│
├─ 7.4 → MUST EXECUTE (45 min) ← CRITICAL BUG FIX
│  ├─ Fix payment_terms: @IsString() [was @IsUUID - BUG]
│  ├─ Add @IsPositive() on amounts
│  └─ Blocks: 8.1-8.4 data validation
│
├─ 7.5 ✓ DONE (1 hour)
│  ├─ Add @IsUUID, @IsPositive to CreateStockMovementDto
│  ├─ Create MovementType enum
│  └─ Blocks: 8.50-8.67 inventory
│
├─ 7.6 ✓ DONE (30 min)
│  ├─ npx prisma generate
│  ├─ npm run build (validates TypeScript)
│  └─ Blocks: All 8.x compilation
│
└─ 7.7 ✓ DONE (1 hour)
   ├─ Validate RLS policies
   ├─ Test DTOs
   ├─ Confirm functional test
   └─ Gate: All 7.x must PASS

═══════════════════════════════════════

ESTIMATED PHASE 7 TIME:
├─ Done: 3.5 hours (7.1, 7.5, 7.6, 7.7)
├─ Remaining: 2.5 hours (7.2, 7.3, 7.4)
└─ Total: 6 hours

After 7.x COMPLETE & VALIDATED
        ↓
START Phase 8 (8.1-8.67)
├─ 260+ hours (parallel development)
├─ 8 developers → ~5 days
└─ All with confidence (no schema/DTO surprises)
```

---

## Blocker Analysis

### CRITICAL Blockers (Code won't compile)

```
7.2 (Schema: hub_company_id)
  └─ Blocks: 8.1, 8.30, 8.50+
     Impact: Prisma model missing field
     Severity: COMPILATION ERROR

7.6 (Prisma Sync)
  └─ Blocks: ALL 8.x
     Impact: TypeScript types not generated
     Severity: COMPILATION ERROR
```

### CRITICAL Blockers (Security vulnerabilities)

```
7.3 (Remove company_id from DTO)
  └─ Blocks: 8.2
     Impact: Client can override company
     Severity: SECURITY BREACH

7.4 (Fix payment_terms validator)
  └─ Blocks: 8.1-8.4
     Impact: Invalid data accepted
     Severity: DATA INTEGRITY

7.5 (Validate stock movements)
  └─ Blocks: 8.50-8.67
     Impact: Negative quantities accepted
     Severity: BUSINESS LOGIC ERROR
```

### MANDATORY Validation (Must Pass)

```
7.7 (QA Validation)
  └─ Validates:
     ├─ RLS policies working (no data leaks)
     ├─ DTOs reject invalid data
     ├─ Schema synchronized with Prisma
     ├─ TypeScript compilation successful
     └─ All 8.x AC assumptions hold
  Severity: GATE (blocks 8.x start)
```

---

## Parallel Execution NOT Recommended

```
❌ BAD: Start 8.1-8.67 while 7.2-7.4 still READY

Day 1: 8.1 starts
  ├─ Uses CreateProposalDto (7.4 not done yet)
  ├─ Inherits payment_terms BUG (@IsUUID)
  └─ Accepts invalid data

Day 2: 8.30 starts
  ├─ Tries to use product_variations.hub_company_id
  ├─ Schema not updated yet (7.2 pending)
  └─ npm run build fails

Day 3-4: 7.2-7.4 finally complete
  ├─ 8.1-8.67 need massive refactoring
  ├─ Rework existing code
  └─ Re-test everything

Cost: 3-5 days LOST + security vulnerabilities
```

```
✓ GOOD: Complete 7.x FIRST, THEN 8.x

Day 0: 7.1-7.7 execute (6 hours)
  ├─ Schema synchronized
  ├─ DTOs validated
  ├─ RLS policies tested
  └─ System ready

Day 1-5: 8.1-8.67 execute (clean, no surprises)
  ├─ All schema fields exist
  ├─ All DTOs validated correctly
  ├─ All RLS policies working
  └─ Zero rework needed

Cost: 0 days lost + confident system
```

---

## Decision Matrix

| Scenario | Timeline | Risk | Recommendation |
|----------|----------|------|-----------------|
| **Start 8.x after 7.x DONE** | 6h (7.x) + 5d (8.x) = 5.25 days | LOW | ✓ GO |
| **Start 8.x while 7.2-7.4 READY** | -2h saved + 3-5d rework = 6-8 days | HIGH | ❌ NO-GO |
| **Split teams (some 7.x, some 8.x)** | Parallel but dependent | HIGH | ❌ NO-GO |

---

## What Breaks if We Ignore This

### Scenario 1: 7.2 Not Done

```
8.30 (Product Listing):
  const products = await this.prisma.productVariations.findMany({
    where: { hub_company_id: companyId }  // ← FIELD DOESN'T EXIST
  });

Error: npm run build
  ❌ Property 'hub_company_id' does not exist on 'productVariations'
```

### Scenario 2: 7.4 Not Done

```
8.1 (Sales Migration) tests:
  POST /api/sales/proposals {
    "payment_terms": "Net 30",
    "gross_amount": -1000
  }

Expected: 400 Validation Error
Actual: 201 Created (with negative amount) ← BUG PERSISTS
```

### Scenario 3: 7.7 Doesn't Validate RLS

```
8.1 Security test (2 users):
  User A: GET /api/sales/proposals
    Expected: proposals from Barão Móveis only
    Actual: proposals from BOTH Barão Móveis and Barão Madeiras

❌ SECURITY BREACH (RLS not enforced)
```

---

## Success Criteria for 7.x → 8.x Handoff

### Before 8.x starts, verify:

- [ ] 7.2: `product_variations.hub_company_id` exists in database
- [ ] 7.3: `CreateCustomerDto` has no `company_id` field
- [ ] 7.4: `CreateProposalDto` payment_terms validated with `@IsString()`
- [ ] 7.5: `CreateStockMovementDto` has `@IsPositive()` on amounts
- [ ] 7.6: `npm run build` completes with 0 TypeScript errors
- [ ] 7.7: All 7 QA checks pass ✓
  - [ ] RLS validation passed
  - [ ] Schema validation passed
  - [ ] DTO validation passed
  - [ ] Functional tests passed
  - [ ] Performance baseline established
  - [ ] No regressions detected
  - [ ] Documentation complete

### Gate: All PASS → 8.x can start

---

## Recommendation

**EXECUTE 7.2, 7.3, 7.4 NOW**

```
Status Update (22 Feb 2026 ~09:00)
├─ 7.1: ✓ DONE (45 min ago)
├─ 7.2: READY → EXECUTE NEXT (45 min task)
├─ 7.3: READY → EXECUTE (1 hour task)
├─ 7.4: READY → EXECUTE (45 min task) [CRITICAL BUG]
├─ 7.5: ✓ DONE (earlier)
├─ 7.6: ✓ DONE (regenerated)
└─ 7.7: ✓ DONE (validated)

⏱️ Estimated finish: 22 Feb ~12:30
🎯 Then: Start 8.1-8.67 with confidence
```

---

**Sign Off**: @architect (Aria)
**Date**: 22 Feb 2026

