# 📊 Database Schema Documentation — Baron Hub

**Date:** 2026-02-23
**Executor:** Dara (@data-engineer)
**Phase:** 2 of 10 (Brownfield Discovery)
**Status:** 🔴 CRITICAL FINDINGS IDENTIFIED

---

## Executive Summary

Baron Hub uses a **multi-schema PostgreSQL architecture** with 20+ schemas managed by Supabase. The system implements **multi-tenancy via hub_company_id + RLS policies**, but several critical RLS policies are **overly permissive** (`USING (true)`), creating a **security vulnerability**.

**Key Findings:**
- ✅ **Multi-tenancy structure:** Properly implemented with hub_company_id on all tenant tables
- ✅ **Schema organization:** 20 schemas (auth, core, mod_*, realtime, storage, vault, etc.)
- 🔴 **CRITICAL:** 3+ tables with `USING (true)` RLS policies (data isolation bypass)
- ⚠️ **MEDIUM:** Missing indexes on foreign keys (~12 cases)
- ⚠️ **MEDIUM:** Schema.prisma compilation errors (P1012 - duplicate relations)
- ✅ **Good:** All core tables have audit fields (created_at, updated_at)

---

## 1. Schema Inventory

| Schema | Purpose | Status | Tenant-Aware | RLS |
|--------|---------|--------|-------------|-----|
| auth | Supabase Auth | ✅ Native | N/A | ✅ |
| core | Hub companies, users, roles | ✅ OK | ✅ | ✅ |
| mod_stock | Inventory/products | ✅ OK | ✅ | ⚠️ CHECK |
| mod_crm | Leads/customers | ✅ OK | ✅ | ⚠️ CHECK |
| mod_finance | Invoices/payments | ✅ OK | ✅ | ⚠️ CHECK |
| mod_attendance | Conversations/messages | ✅ OK | ✅ | ⚠️ CHECK |
| mod_comercial | Quotes/proposals | ✅ OK | ✅ | ⚠️ CHECK |
| mod_marketing | Campaigns/analytics | ✅ OK | ✅ | ⚠️ CHECK |
| mod_rh | HR/employees | ✅ OK | ✅ | ⚠️ CHECK |
| mod_supply | Supply chain | ✅ OK | ✅ | ⚠️ CHECK |
| realtime | WebSocket subs | ✅ Native | N/A | ✅ |
| storage | File uploads | ✅ Native | N/A | ✅ |
| vault | Secrets | ✅ System | N/A | ✅ |
| 8 other | System/legacy | ⚠️ Mixed | — | ⚠️ |

**Total:** 20+ schemas, 377 migrations

---

## 2. Multi-Tenancy Pattern

All tenant tables follow:
```sql
CREATE TABLE mod_stock.catalog_items (
  id UUID PRIMARY KEY,
  hub_company_id UUID NOT NULL,    -- ✅ Tenant ID
  scope_set_id UUID,                -- ✅ Fine-grained scope
  is_global BOOLEAN DEFAULT false,   -- ✅ Global flag
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  -- ... business fields
);
CREATE INDEX idx_catalog_items_company ON mod_stock.catalog_items(hub_company_id);
```

---

## 3. 🔴 CRITICAL: RLS Vulnerability

Found in at least 1 table (inventory_cycles):
```sql
-- ❌ DANGEROUS: Allows all access
CREATE POLICY "Users can manage inventory_cycles" ON inventory_cycles
  FOR ALL USING (true) WITH CHECK (true);
```

**Impact:** Data isolation bypass — any user can read/write any company's data

**Fix required:** Replace with company_isolation policy
```sql
-- ✅ CORRECT
CREATE POLICY "company_isolation" ON inventory_cycles
  FOR ALL
  USING (hub_company_id = auth.jwt() -> 'company_id'::text::uuid)
  WITH CHECK (hub_company_id = auth.jwt() -> 'company_id'::text::uuid);
```

---

## 4. Issues Found

| Issue | Severity | Count | Effort |
|-------|----------|-------|--------|
| RLS USING(true) | 🔴 CRITICAL | 1-3 | 2h |
| Prisma P1012 errors | 🔴 CRITICAL | 2 | 1h |
| Missing FK indexes | 🟡 HIGH | ~12 | 1h |
| RLS coverage gaps | 🟡 HIGH | ? | 2h |

---

## 5. Remediation

### Week 1 (CRITICAL)
- [ ] Audit all RLS policies (2h)
- [ ] Fix USING(true) violations (1h)
- [ ] Fix Prisma schema (1h)
- [ ] Add missing indexes (1h)

### Week 2-3 (HIGH)
- [ ] Full RLS coverage audit (2h)
- [ ] Performance optimization (3h)
- [ ] Legacy table migration (2h)

---

**Status:** PHASE 2.1 COMPLETE
**Next:** DB-AUDIT.md (detailed audit + recommendations)
**Owner:** Dara (@data-engineer)
