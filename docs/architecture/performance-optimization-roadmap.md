# Performance Optimization Roadmap: Barão Hub

**Date:** 2026-02-21
**Phase:** 6 - Architecture Consolidation & Finalization
**Author:** Claude Architect (@architect)
**Status:** ACTIVE

---

## Executive Summary

This roadmap consolidates performance findings from Phase 5 analysis and defines a three-phase optimization plan to address query performance, database indexing, and caching strategy. The plan prioritizes critical SLO-missing queries and RLS policy issues while establishing a sustainable performance culture.

**Key Metrics:**
- **Current State:** 3 of 5 critical queries miss/at-risk SLOs
- **Target State:** 5 of 5 queries meet SLOs with <50ms variance
- **Timeline:** 3 weeks, parallel execution
- **Estimated Impact:** 2-10x performance improvement on identified queries

---

## Phase 1: Critical Optimizations (Week 1)

**Timeline:** 5-7 business days
**Owner:** @data-engineer (lead), @dev (support)
**Effort:** 10-12 hours total

### 1.1 High-Priority Database Indexes

**Objective:** Create composite indexes on most-queried columns to eliminate sequential scans.

**Queries Addressed:** 3 critical patterns identified in analysis

#### Index 1: Stock Balance Availability Check
```sql
-- Current Problem: Sequential scan on product_id, hub_company_id
-- Latency: 100-200ms (FAILS 50ms SLO)

CREATE INDEX IF NOT EXISTS idx_stock_balances_product_company
  ON stock_balances(product_id, hub_company_id);

-- Expected Impact: 10-50x improvement
-- New Latency: 2-5ms (MEETS SLO)
-- Implementation: 5 minutes
```

**Status:** Ready to deploy
**Owner:** @data-engineer
**Effort:** 0.25 hours (execution + testing)

---

#### Index 2: Stock Movement History by Date
```sql
-- Current Problem: Index on hub_company_id only, no created_at ordering
-- Latency: 500-1500ms (AT RISK of 500ms SLO)

CREATE INDEX IF NOT EXISTS idx_stock_movements_company_date
  ON stock_movements(hub_company_id, created_at DESC);

-- Expected Impact: 3-10x improvement
-- New Latency: 50-200ms (MEETS SLO)
-- Implementation: 5 minutes

-- Verification query (after deployment)
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM stock_movements
WHERE hub_company_id = 'target-company-id'
  AND created_at >= NOW() - INTERVAL '30 days'
ORDER BY created_at DESC
LIMIT 100;
```

**Status:** Ready to deploy
**Owner:** @data-engineer
**Effort:** 0.25 hours

---

#### Index 3: Customer Active Records
```sql
-- Current Problem: ILIKE search on multiple columns without indexes
-- Latency: 200-500ms (BORDERLINE 200ms SLO)

CREATE INDEX IF NOT EXISTS idx_customers_company_active
  ON customers(hub_company_id, is_active)
  WHERE is_active = true;

-- Alternative: Full-text search index (if volume increases)
-- ALTER TABLE customers ADD COLUMN search_vector tsvector;
-- CREATE INDEX idx_customers_search USING gin(search_vector);

-- Expected Impact: 5-20x improvement on active customer searches
-- New Latency: 20-50ms (MEETS SLO)
-- Implementation: 10 minutes
```

**Status:** Ready to deploy
**Owner:** @data-engineer
**Effort:** 0.25 hours

---

#### Remaining High-Priority Indexes (Weeks 1-2)

```sql
-- 4. Inventory cycle lookups by status
CREATE INDEX idx_inventory_cycles_status
  ON inventory_cycles(hub_company_id, status);

-- 5. Proposal searches by type
CREATE INDEX idx_proposals_company_type
  ON mod_crm.proposals(hub_company_id, quote_type);

-- 6. Category lookups with joins
CREATE INDEX idx_catalog_categories_company
  ON catalog_item_categories(hub_company_id, catalog_item_id);

-- Total deployment: 15 minutes
-- Total effort: 0.5 hours
```

**Deployment Checklist:**
- [ ] Indexes created in staging environment
- [ ] Performance verified with EXPLAIN ANALYZE
- [ ] No negative impacts on other queries
- [ ] Deployed to production during low-traffic window
- [ ] Monitoring enabled for query latencies

---

### 1.2 Critical Security Fix: RLS Policies

**Objective:** Replace permissive USING (true) policies with proper tenant isolation.

**Issue:** Users from any company can access all inventory cycles (CRITICAL SECURITY)

```sql
-- Current (BROKEN - allows all access)
CREATE POLICY "Users can manage inventory_cycles" ON inventory_cycles
  FOR ALL USING (true) WITH CHECK (true);

-- FIX (Enforce tenant isolation)
DROP POLICY IF EXISTS "Users can manage inventory_cycles" ON inventory_cycles;

CREATE POLICY "company_isolation_inventory_cycles" ON inventory_cycles
  FOR ALL
  USING (hub_company_id = auth.jwt() -> 'company_id'::text::uuid)
  WITH CHECK (hub_company_id = auth.jwt() -> 'company_id'::text::uuid);

-- Apply same pattern to inventory_count_items
CREATE POLICY "company_isolation_inventory_items" ON inventory_count_items
  FOR ALL
  USING (hub_company_id = auth.jwt() -> 'company_id'::text::uuid)
  WITH CHECK (hub_company_id = auth.jwt() -> 'company_id'::text::uuid);
```

**Verification Tests:**
```bash
# Test 1: User from Company A cannot see Company B data
npm run test:rls-isolation -- --company-a --company-b

# Test 2: Cross-tenant access prevented
npm run test:multi-tenancy -- --expected-failure

# Test 3: RLS policies audit
psql -c "SELECT * FROM pg_policies WHERE tablename IN ('inventory_cycles', 'inventory_count_items');"
```

**Timeline:** 1-2 hours (audit + fix + testing)
**Owner:** @data-engineer
**Effort:** 1.5 hours
**Status:** BLOCKING - Must complete before Phase 6 completion

---

### 1.3 Connection Pooling Setup

**Objective:** Implement PgBouncer to reduce connection overhead by 20-30%.

**Current State:** Prisma with default settings (10 connections)
**Target State:** PgBouncer with 25-50 connection pool

```yaml
# pgbouncer.ini configuration
pgbouncer:
  databases:
    barao_prod: host=prod-db.internal port=5432 dbname=barao_prod

  pool_mode: transaction          # Most flexible, per-transaction pooling
  max_client_conn: 1000           # Max client connections
  default_pool_size: 25           # Connections per database
  reserve_pool_size: 5            # Backup connections
  reserve_pool_timeout: 3         # Seconds before using reserve

  # Performance tuning
  pkt_buf: 4096                  # Packet buffer size
  listen_backlog: 128             # Socket accept queue
```

**Prisma Configuration Update:**
```prisma
// prisma/schema.prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")

  // Connection pool settings (via PgBouncer)
  // Direct Prisma pooling: max 10 connections
  // Via PgBouncer: unlimited (PgBouncer manages)
}
```

**Timeline:** 2-3 hours (setup + configuration + testing)
**Owner:** @devops (deployment), @dev (configuration)
**Effort:** 2 hours
**Expected Impact:** 20-30% reduction in connection overhead

---

## Phase 2: Medium Optimizations (Week 2)

**Timeline:** 5-7 business days
**Owner:** @dev (lead), @architect (review)
**Effort:** 8-10 hours total

### 2.1 Application-Level Caching

**Objective:** Implement Redis caching for frequently accessed, slowly changing data.

#### Catalog Items Cache (High Stability)
```typescript
// backend/src/common/cache/catalog.cache.ts
import { Injectable } from '@nestjs/common';
import { Redis } from 'ioredis';

@Injectable()
export class CatalogCache {
  private redis: Redis;
  private readonly TTL = 3600; // 1 hour for stable data

  async getCatalogItems(companyId: string, isActive = true) {
    const cacheKey = `catalog:${companyId}:${isActive}`;

    // Try cache first
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    // Cache miss: fetch from DB
    const items = await this.prisma.catalog_items.findMany({
      where: { hub_company_id: companyId, is_active: isActive }
    });

    // Store in cache
    await this.redis.setex(cacheKey, this.TTL, JSON.stringify(items));
    return items;
  }

  async invalidate(companyId: string) {
    const patterns = [`catalog:${companyId}:*`];
    // Delete all related keys
    for (const pattern of patterns) {
      const keys = await this.redis.keys(pattern);
      if (keys.length > 0) await this.redis.del(...keys);
    }
  }
}

// Usage in catalog.service.ts
async getActiveItems(companyId: string) {
  return this.catalogCache.getCatalogItems(companyId, true);
}

// On item update
async updateItem(id: string, data: any, companyId: string) {
  const result = await this.prisma.catalog_items.update({
    where: { id },
    data
  });
  await this.catalogCache.invalidate(companyId); // Invalidate cache
  return result;
}
```

**Configuration:**
- **Cache Duration:** 1 hour (or on-change invalidation)
- **Storage:** Redis (primary) with localStorage fallback
- **Key Pattern:** `catalog::{company_id}::{filter}`
- **Expected Impact:** 95%+ cache hit rate, 100-1000x faster reads

**Deployment:**
- [ ] Redis cluster setup (staging/production)
- [ ] Cache module integration
- [ ] Invalidation triggers configured
- [ ] Hit rate monitoring enabled

**Timeline:** 3-4 hours
**Owner:** @dev
**Effort:** 3.5 hours

---

#### Stock Balances Cache (Medium Volatility)
```typescript
// backend/src/stock/cache/stock-balance.cache.ts
@Injectable()
export class StockBalanceCache {
  private readonly TTL = 300; // 5 minutes (more volatile)

  async getBalance(productId: string, companyId: string) {
    const cacheKey = `stock:balance:${companyId}:${productId}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const balance = await this.prisma.stock_balances.findUnique({
      where: {
        product_id_hub_company_id: {
          product_id: productId,
          hub_company_id: companyId
        }
      }
    });

    if (balance) {
      await this.redis.setex(cacheKey, this.TTL, JSON.stringify(balance));
    }
    return balance;
  }

  async invalidateOnMovement(movement: StockMovement) {
    // On each stock movement, invalidate the specific product balance
    const cacheKey = `stock:balance:${movement.hub_company_id}:${movement.catalog_item_id}`;
    await this.redis.del(cacheKey);
  }
}
```

**Configuration:**
- **Cache Duration:** 5 minutes
- **Storage:** Redis + application memory
- **Invalidation:** On stock movement (event-driven)
- **Expected Impact:** 70-80% cache hit rate

**Timeline:** 2-3 hours
**Owner:** @dev
**Effort:** 2.5 hours

---

#### Dashboard Stats Cache (Materialized View)
```sql
-- Database-level caching for aggregations
CREATE MATERIALIZED VIEW stock_summary AS
SELECT
  hub_company_id,
  COUNT(DISTINCT catalog_item_id) as total_products,
  SUM(quantity) as total_quantity,
  SUM(quantity * cost_price) as total_cost_value,
  COUNT(DISTINCT CASE WHEN quantity <= min_stock THEN product_id END) as low_stock_count,
  MAX(updated_at) as last_update
FROM stock_balances
GROUP BY hub_company_id;

-- Create index for fast lookup
CREATE INDEX ON stock_summary(hub_company_id);

-- Refresh materialized view every hour
CREATE OR REPLACE FUNCTION refresh_stock_summary()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY stock_summary;
END;
$$ LANGUAGE plpgsql;

-- Scheduled via pg_cron or external scheduler
-- SELECT cron.schedule('refresh-stock-summary', '0 * * * *', 'SELECT refresh_stock_summary()');
```

**Deployment:**
- [ ] Materialized view created
- [ ] Indexes configured
- [ ] Refresh schedule activated
- [ ] Dashboard queries updated to use view

**Timeline:** 1-2 hours
**Owner:** @data-engineer
**Effort:** 1.5 hours

---

### 2.2 Query Optimization: Cursor-Based Pagination

**Objective:** Replace LIMIT/OFFSET with cursor-based pagination for constant performance.

**Current Problem:**
```typescript
// ❌ SLOW at high page numbers (O(n) scan)
const items = await this.prisma.items.findMany({
  skip: (page - 1) * pageSize,  // Scans all prior rows
  take: pageSize,
  orderBy: { created_at: 'desc' }
});
```

**Solution:**
```typescript
// ✅ FAST regardless of page (O(1) performance)
interface CursorPaginationQuery {
  cursor?: string;  // ID of last item from previous page
  take: number;     // Items per page
}

async findMany(query: CursorPaginationQuery) {
  const items = await this.prisma.items.findMany({
    cursor: query.cursor ? { id: query.cursor } : undefined,
    take: query.take + 1,  // Get one extra to check for next page
    skip: query.cursor ? 1 : 0,  // Skip the cursor item itself
    orderBy: { created_at: 'desc' }
  });

  const hasMore = items.length > query.take;
  const result = hasMore ? items.slice(0, -1) : items;
  const nextCursor = hasMore ? result[result.length - 1]?.id : null;

  return { items: result, nextCursor, hasMore };
}
```

**Frontend Usage:**
```typescript
// React component
const [cursor, setCursor] = useState<string | null>(null);
const [items, setItems] = useState([]);

const loadMore = async () => {
  const { items: newItems, nextCursor } = await api.getItems({
    cursor,
    take: 20
  });
  setItems([...items, ...newItems]);
  setCursor(nextCursor);
};
```

**Implementation Scope:**
- [ ] Stock movement lists
- [ ] Customer searches
- [ ] Proposal lists
- [ ] Inventory cycles
- [ ] General paginated endpoints

**Timeline:** 4-5 hours
**Owner:** @dev
**Effort:** 4 hours
**Expected Impact:** Constant O(1) performance vs O(n) degradation at high page numbers

---

### 2.3 N+1 Query Pattern Fixes

**Objective:** Consolidate multiple queries into single join queries.

**Location:** `backend/src/stock/stock.service.ts` - `getStats()` method

**Current Pattern (N+1 Risk):**
```typescript
const products = await this.prisma.catalog_items.findMany({...});
const stocks = await this.prisma.stock_balances.findMany({...});

// Loop to find quantities (N+1 risk if done per product)
products.forEach(p => {
  const qty = stocks.find(s => s.product_id === p.id)?.quantity || 0;
  // Processing...
});
```

**Optimized Pattern:**
```typescript
// Single join query (N=1)
const productsWithStock = await this.prisma.catalog_items.findMany({
  where: { hub_company_id: companyId, is_active: true },
  select: {
    id: true,
    name: true,
    cost_price: true,
    sale_price: true,
    min_stock: true,
    stock_balances: {
      select: { quantity: true },
      where: { hub_company_id: companyId }
    }
  },
  orderBy: { created_at: 'desc' }
});

// Aggregate in application (now with all data)
const stats = productsWithStock.reduce((acc, product) => {
  const qty = product.stock_balances[0]?.quantity || 0;
  acc.totalProducts += 1;
  acc.totalQuantity += qty;
  acc.totalCost += Number(product.cost_price || 0) * qty;
  acc.totalSale += Number(product.sale_price || 0) * qty;
  return acc;
}, {
  totalProducts: 0,
  totalQuantity: 0,
  totalCost: 0,
  totalSale: 0
});
```

**Scope:** All service methods with potential N+1 patterns

**Timeline:** 2-3 hours
**Owner:** @dev
**Effort:** 2.5 hours
**Expected Impact:** 2-5x improvement on multi-item operations

---

## Phase 3: Advanced Optimizations (Week 3)

**Timeline:** 5-7 business days
**Owner:** @architect (oversight), @dev (implementation)
**Effort:** 6-8 hours total (optional enhancements)

### 3.1 Full-Text Search Optimization

**Objective:** Implement PostgreSQL full-text search for customer/product searches.

**Current Problem:** ILIKE on multiple columns requires sequential scan

**Solution:**
```sql
-- Add search vector column
ALTER TABLE customers ADD COLUMN search_vector tsvector;

-- Create function to update vector on INSERT/UPDATE
CREATE OR REPLACE FUNCTION customers_search_update()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector := to_tsvector('portuguese',
    COALESCE(NEW.name, '') || ' ' ||
    COALESCE(NEW.email, '') || ' ' ||
    COALESCE(NEW.document, '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER customers_search_trigger
  BEFORE INSERT OR UPDATE ON customers
  FOR EACH ROW
  EXECUTE FUNCTION customers_search_update();

-- Create GIN index for full-text search
CREATE INDEX idx_customers_search
  ON customers USING gin(search_vector);

-- Usage query (very fast)
SELECT * FROM customers
WHERE hub_company_id = 'company-id'
  AND search_vector @@ to_tsquery('portuguese', 'john:*')  -- Prefix search
ORDER BY ts_rank(search_vector, query) DESC
LIMIT 20;
```

**Expected Impact:** 10-20x improvement on search queries

**Timeline:** 3-4 hours
**Owner:** @data-engineer
**Effort:** 3.5 hours
**Status:** Nice-to-have, optional in Week 3

---

### 3.2 Query Logging and Monitoring

**Objective:** Enable slow query logging for ongoing optimization.

```sql
-- Enable slow query logging
ALTER SYSTEM SET log_min_duration_statement = 1000;  -- Log queries > 1 second
ALTER SYSTEM SET log_statement = 'all';               -- Log all statements

-- Reload PostgreSQL configuration
SELECT pg_reload_conf();

-- View slow queries
SELECT * FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 20;

-- Export to monitoring (Datadog, New Relic, etc)
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
```

**Dashboard Setup:**
- Query latency trends (P50, P95, P99)
- Slow query detection
- Index usage analysis
- Cache hit rates

**Timeline:** 1-2 hours
**Owner:** @devops
**Effort:** 1.5 hours

---

### 3.3 Load Testing and Validation

**Objective:** Validate performance improvements against production-like workloads.

```bash
# Scenario 1: Baseline Load (100 concurrent users)
k6 run load-tests/baseline.js --vus 100 --duration 5m

# Scenario 2: Peak Load (500 concurrent users)
k6 run load-tests/peak.js --vus 500 --duration 5m

# Scenario 3: Soak Test (200 users, 24 hours)
k6 run load-tests/soak.js --vus 200 --duration 24h

# Scenario 4: Stress Test (progressive load)
k6 run load-tests/stress.js --stage 30s:100 --stage 5m:500 --stage 10m:1000
```

**Metrics to Validate:**
- Response time P50 < 100ms
- Response time P95 < 300ms
- Response time P99 < 1000ms
- Error rate < 0.1%
- Database connection pool < 80% utilization

**Timeline:** 3-4 hours
**Owner:** @dev (script writing), @qa (test execution)
**Effort:** 3.5 hours

---

## Success Metrics & SLO Targets

### Before Optimization (Current State)

| Query | SLO Target | Measured | Gap | Status |
|-------|-----------|----------|-----|--------|
| Product lookup by ID | < 50ms | 5-10ms | -40ms | ✅ MET |
| Stock availability | < 50ms | 100-200ms | +100-150ms | ❌ MISS |
| Movement history (30d) | < 500ms | 500-1500ms | 0-1000ms | ⚠️ AT RISK |
| Customer search | < 200ms | 200-500ms | 0-300ms | ⚠️ BORDERLINE |
| Paginated lists | < 300ms | 300-800ms | 0-500ms | ⚠️ BORDERLINE |

### After Optimization (Target State)

| Query | SLO Target | Expected | Improvement | Status |
|-------|-----------|----------|-------------|--------|
| Product lookup | < 50ms | 2-8ms | 10-50x | ✅ EXCEEDS |
| Stock availability | < 50ms | 2-5ms | 10-50x | ✅ EXCEEDS |
| Movement history | < 500ms | 50-150ms | 3-10x | ✅ MEETS |
| Customer search | < 200ms | 20-50ms | 5-20x | ✅ EXCEEDS |
| Paginated lists | < 300ms | 50-100ms | 3-8x | ✅ EXCEEDS |

**Overall Target:** 100% SLO compliance with <10% variance

---

## Implementation Timeline & Dependencies

### Week 1: Phase 1 (Critical)
```
Monday:     RLS policy audit + Index #1-3
Tuesday:    Connection pooling setup
Wednesday:  Testing & verification
Thursday:   Production deployment
Friday:     Monitoring & metrics
```

**Dependencies:** None (can execute immediately)
**Blockers:** None identified
**Owner:** @data-engineer (lead), @devops (deployment)

### Week 2: Phase 2 (Medium Priority)
```
Monday:     Redis cache setup
Tuesday:    Catalog cache implementation
Wednesday:  Stock balance cache + pagination refactor
Thursday:   N+1 pattern fixes
Friday:     Integration testing
```

**Dependencies:** Phase 1 completion
**Blockers:** Redis infrastructure setup
**Owner:** @dev (lead), @devops (infrastructure)

### Week 3: Phase 3 (Optional Enhancements)
```
Monday:     Full-text search implementation
Tuesday:    Query logging setup
Wednesday:  Load testing script development
Thursday:   Load testing execution
Friday:     Results analysis & recommendations
```

**Dependencies:** Phase 1-2 completion
**Blockers:** None (fully optional)
**Owner:** @architect (oversight)

---

## Effort Estimates & Resource Allocation

| Phase | Task | Effort | Owner | Timeline |
|-------|------|--------|-------|----------|
| 1 | High-priority indexes | 1 hour | @data-engineer | Week 1 |
| 1 | RLS policies fix | 1.5 hours | @data-engineer | Week 1 |
| 1 | Connection pooling | 2 hours | @dev + @devops | Week 1 |
| 1 | **Phase 1 Total** | **4.5 hours** | | **Week 1** |
| 2 | Caching setup | 9 hours | @dev | Week 2 |
| 2 | Cursor pagination | 4 hours | @dev | Week 2 |
| 2 | N+1 fixes | 2.5 hours | @dev | Week 2 |
| 2 | **Phase 2 Total** | **15.5 hours** | | **Week 2** |
| 3 | Full-text search | 3.5 hours | @data-engineer | Week 3 |
| 3 | Query logging | 1.5 hours | @devops | Week 3 |
| 3 | Load testing | 3.5 hours | @dev + @qa | Week 3 |
| 3 | **Phase 3 Total** | **8.5 hours** | | **Week 3** |
| | **GRAND TOTAL** | **28.5 hours** | | **3 weeks** |

---

## Risk Mitigation

### Risk 1: Index Creation Blocks Writes
**Mitigation:** Use `CREATE INDEX CONCURRENTLY` for production indexes (no write locks)

### Risk 2: Cache Invalidation Bugs
**Mitigation:** Comprehensive test suite, careful invalidation strategy, fallback to DB

### Risk 3: Pagination Breaks Existing Clients
**Mitigation:** Support both LIMIT/OFFSET and cursor-based, gradual migration

### Risk 4: Connection Pool Exhaustion
**Mitigation:** Monitor pool usage, scale PgBouncer connections as needed

### Risk 5: Load Testing Impacts Production
**Mitigation:** Conduct load tests in staging environment first

---

## Monitoring & Maintenance

### During Implementation
- Monitor index creation progress
- Track cache hit rates
- Validate query execution plans
- Alert on performance regressions

### Post-Implementation
- Weekly slow query review
- Monthly cache effectiveness analysis
- Quarterly performance baseline comparison
- Annual index maintenance (ANALYZE, VACUUM)

---

## Approval & Sign-Off

**Prepared By:** Claude Architect (@architect)
**Date:** 2026-02-21
**Status:** READY FOR EXECUTION
**Approval:** Phase 6 consolidation complete

**Next Steps:**
1. Assign resources to Phase 1 tasks
2. Schedule RLS policy fix (BLOCKING)
3. Create index deployment playbook
4. Set up performance monitoring dashboard
5. Begin Phase 1 execution (Week 1)

---

**Document:** performance-optimization-roadmap.md
**Phase:** 6 - Architecture Consolidation
**Status:** ✅ COMPLETE
**Review Ready:** YES
