# Architecture Resolution Plan: Barão Hub

**Date:** 2026-02-21
**Phase:** 6 - Architecture Consolidation & Finalization
**Author:** Claude Architect (@architect)
**Status:** ACTIVE

---

## Executive Summary

This plan addresses the 7 findings from Phase 5 architecture alignment review (architecture-alignment.md). The review scored the system at 8.6/10 overall alignment with 1 critical issue (RLS policies) and 6 minor issues requiring attention.

**Scope:** Path to 100% CLAUDE.md compliance
**Timeline:** 2 weeks, parallel execution
**Effort:** 16-20 hours total
**Critical Blocker:** RLS policy issue requires fix before deployment
**Target Completion:** End of Phase 6

---

## Issue Summary & Resolution Map

### Critical Issues (Must Fix Before Deployment)

| Issue # | Title | Severity | Timeline | Owner | Status |
|---------|-------|----------|----------|-------|--------|
| **ARCH-001** | RLS Policies Too Permissive | 🔴 CRITICAL | 1-2 hours | @data-engineer | BLOCKING |

### High Priority Issues (Fix in Week 1)

| Issue # | Title | Severity | Timeline | Owner | Status |
|---------|-------|----------|----------|-------|--------|
| **ARCH-002** | Type Safety Gaps in Services | 🟠 HIGH | 4-6 hours | @dev | SCHEDULED |
| **ARCH-003** | Core Layer Boundary Violations | 🟠 HIGH | 2-3 hours | @dev | SCHEDULED |
| **ARCH-004** | Module Documentation Missing | 🟠 HIGH | 2-3 hours | @dev | SCHEDULED |
| **ARCH-005** | Logging Inconsistency | 🟠 HIGH | 2-3 hours | @dev | SCHEDULED |

### Medium Priority Issues (Fix in Week 2)

| Issue # | Title | Severity | Timeline | Owner | Status |
|---------|-------|----------|----------|-------|--------|
| **ARCH-006** | Mixed View Usage Pattern | 🟡 MEDIUM | 1-2 hours | @architect | SCHEDULED |
| **ARCH-007** | Any Types in Service Signatures | 🟡 MEDIUM | 3-4 hours | @dev | SCHEDULED |

---

## CRITICAL: ARCH-001 - RLS Policies Too Permissive

### Finding

Location: `supabase/migrations/20260219150000_inventory_tables.sql`

```sql
-- CURRENT (BROKEN - allows all access)
CREATE POLICY "Users can manage inventory_cycles" ON inventory_cycles
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Users can manage inventory_count_items" ON inventory_count_items
  FOR ALL USING (true) WITH CHECK (true);
```

**Issue:** Any user can access ANY company's data (critical security breach)

### Root Cause

Permissive RLS policies override application-level tenant checks. The `USING (true)` clause allows all database access regardless of company_id.

### Impact

- **Security:** Cross-tenant data leakage possible
- **Compliance:** Violates GDPR/data protection regulations
- **Business:** Customer data exposure
- **Severity:** 🔴 CRITICAL - Deployment blocker

### Resolution

#### Step 1: Create Fix Migration

```sql
-- supabase/migrations/20260221000001_fix_rls_policies.sql

-- Fix inventory_cycles policy
DROP POLICY IF EXISTS "Users can manage inventory_cycles" ON inventory_cycles;

CREATE POLICY "company_isolation_inventory_cycles" ON inventory_cycles
  FOR ALL
  USING (hub_company_id = auth.jwt() -> 'company_id'::text::uuid)
  WITH CHECK (hub_company_id = auth.jwt() -> 'company_id'::text::uuid);

-- Fix inventory_count_items policy
DROP POLICY IF EXISTS "Users can manage inventory_count_items" ON inventory_count_items;

CREATE POLICY "company_isolation_inventory_items" ON inventory_count_items
  FOR ALL
  USING (hub_company_id = auth.jwt() -> 'company_id'::text::uuid)
  WITH CHECK (hub_company_id = auth.jwt() -> 'company_id'::text::uuid);

-- Verify: List all RLS policies
-- SELECT schemaname, tablename, policyname, qual, with_check FROM pg_policies;
```

#### Step 2: Test Cross-Tenant Isolation

```bash
# backend/test/rls-isolation.spec.ts

describe('RLS Policy Isolation', () => {
  it('should prevent Company A user from accessing Company B inventory', async () => {
    // Create test companies and users
    const companyA = await createCompany('Company A');
    const companyB = await createCompany('Company B');
    const userA = await createUser('User A', companyA.id);
    const userB = await createUser('User B', companyB.id);

    // Company A creates inventory cycle
    const cycleA = await createInventoryCycle(userA, companyA.id);

    // Company B user tries to access Company A's cycle (should fail)
    const response = await getInventoryCycle(userB, cycleA.id);

    expect(response.status).toBe(403);  // Forbidden
    expect(response.body.error).toContain('Not authorized');
  });

  it('should allow Company A user to access own inventory', async () => {
    const companyA = await createCompany('Company A');
    const userA = await createUser('User A', companyA.id);

    const cycleA = await createInventoryCycle(userA, companyA.id);
    const response = await getInventoryCycle(userA, cycleA.id);

    expect(response.status).toBe(200);
    expect(response.body.id).toBe(cycleA.id);
  });
});
```

#### Step 3: Deployment Procedure

```bash
#!/bin/bash
# scripts/deploy-rls-fixes.sh

echo "=== Deploying RLS Policy Fixes ==="

# 1. Backup database
echo "1️⃣  Backing up database..."
pg_dump --format=custom \
  postgresql://user@host/barao_prod > backup-before-rls-fix.dump

# 2. Apply migration
echo "2️⃣  Applying RLS policy migration..."
cd backend
npx prisma migrate deploy --skip-generate

# 3. Verify policies installed
echo "3️⃣  Verifying RLS policies..."
psql postgresql://user@host/barao_prod << SQL
  SELECT schemaname, tablename, policyname, qual, with_check
  FROM pg_policies
  WHERE tablename IN ('inventory_cycles', 'inventory_count_items')
  ORDER BY tablename, policyname;
SQL

# 4. Run isolation tests
echo "4️⃣  Running isolation tests..."
npm run test:rls-isolation

# 5. Verify in application
echo "5️⃣  Smoke testing application..."
npm run test:smoke --env=production

echo "✅ RLS fixes deployed successfully"
```

### Success Criteria

- [ ] Migration executes without errors
- [ ] RLS policies verified in `pg_policies`
- [ ] Cross-tenant isolation test passes
- [ ] No regressions in existing functionality
- [ ] Application smoke tests pass

### Timeline & Owner

**Timeline:** 1-2 hours
**Owner:** @data-engineer (migration), @qa (testing)
**Status:** 🔴 BLOCKING - Must complete before Phase 6 sign-off
**Priority:** IMMEDIATE

---

## HIGH PRIORITY: ARCH-002 - Type Safety Gaps in Services

### Finding

Location: `backend/src/customers/customers.service.ts` and `backend/src/stock/stock.service.ts`

```typescript
// ❌ CURRENT (Weak typing)
async findAll(query: any, user?: any) {
  // Type safety lost
}

async getStats(user: any, companyId?: string) {
  // Type safety lost
}
```

### Root Cause

Services use `any` types instead of proper DTOs/interfaces. This reduces type safety and makes refactoring risky.

### Impact

- **Type Safety:** 90% → 70% coverage
- **Maintainability:** Higher risk of runtime errors
- **Code Quality:** Harder to understand function contracts
- **Severity:** 🟠 HIGH - Code quality issue

### Resolution

#### Step 1: Create DTO Types

```typescript
// backend/src/common/dto/query.dto.ts

export interface FindAllQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  type?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}
```

```typescript
// backend/src/common/dto/auth.dto.ts

export interface AuthUser {
  userId: string;
  email: string;
  user_metadata?: {
    company_id: string;
    role?: string;
    name?: string;
  };
  role?: 'authenticated' | 'service_role';
  aud?: string;
  exp?: number;
}

export interface AuthContext {
  user: AuthUser;
  companyId: string;
  userId: string;
}
```

```typescript
// backend/src/stock/dto/stock-stats.dto.ts

export interface GetStatsQuery {
  companyId?: string;
  startDate?: Date;
  endDate?: Date;
  includeHistory?: boolean;
}

export interface StockStats {
  totalProducts: number;
  totalQuantity: number;
  totalCostValue: Decimal;
  totalSaleValue: Decimal;
  lowStockCount: number;
  movementCount: number;
  lastUpdated: Date;
}
```

#### Step 2: Update Service Signatures

```typescript
// backend/src/customers/customers.service.ts

import { FindAllQuery, PaginatedResponse } from '@/common/dto/query.dto';
import { AuthContext } from '@/common/dto/auth.dto';

@Injectable()
export class CustomersService {
  // ✅ FIXED: Strong typing
  async findAll(
    query: FindAllQuery,
    auth: AuthContext
  ): Promise<PaginatedResponse<Customer>> {
    const { page = 1, pageSize = 20, search } = query;
    const { companyId } = auth;

    const where: Prisma.customersWhereInput = {
      hub_company_id: companyId,
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { document: { contains: search, mode: 'insensitive' } }
        ]
      })
    };

    const [data, total] = await Promise.all([
      this.prisma.customers.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { created_at: 'desc' }
      }),
      this.prisma.customers.count({ where })
    ]);

    const totalPages = Math.ceil(total / pageSize);

    return {
      data,
      meta: {
        page,
        pageSize,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    };
  }
}
```

```typescript
// backend/src/stock/stock.service.ts

import { GetStatsQuery, StockStats } from './dto/stock-stats.dto';
import { AuthContext } from '@/common/dto/auth.dto';

@Injectable()
export class StockService {
  // ✅ FIXED: Strong typing
  async getStats(
    query: GetStatsQuery,
    auth: AuthContext
  ): Promise<StockStats> {
    const { companyId } = auth;
    const { startDate, endDate, includeHistory = false } = query;

    // Implementation with full type safety
    const stats = await this.prisma.stock_balances.aggregate({
      where: {
        hub_company_id: companyId
      },
      _count: { product_id: true },
      _sum: { quantity: true, cost_price: true }
    });

    return {
      totalProducts: stats._count.product_id || 0,
      totalQuantity: stats._sum.quantity || 0,
      totalCostValue: stats._sum.cost_price || new Decimal(0),
      totalSaleValue: new Decimal(0), // Calculate as needed
      lowStockCount: 0, // Calculate as needed
      movementCount: 0, // Calculate as needed
      lastUpdated: new Date()
    };
  }
}
```

#### Step 3: Update Controllers

```typescript
// backend/src/customers/customers.controller.ts

import { FindAllQuery } from '@/common/dto/query.dto';
import { Request } from 'express';

@Controller('customers')
export class CustomersController {
  constructor(private service: CustomersService) {}

  @Get()
  async findAll(
    @Query() query: FindAllQuery,
    @Request() req: Request
  ) {
    const auth = this.buildAuthContext(req);
    return this.service.findAll(query, auth);
  }

  private buildAuthContext(req: Request): AuthContext {
    const user = req.user as any;
    return {
      user,
      companyId: user.user_metadata?.company_id,
      userId: user.sub
    };
  }
}
```

#### Step 4: Create Type Validation

```typescript
// backend/src/common/validation/query.validation.ts

import { IsNumber, IsOptional, IsString, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class FindAllQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  pageSize?: number = 20;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  type?: string;
}

// Usage in controller with validation pipe
@Get()
async findAll(
  @Query(new ValidationPipe({ transform: true }))
  query: FindAllQueryDto,
  @Request() req: Request
) {
  return this.service.findAll(query, this.buildAuthContext(req));
}
```

### Success Criteria

- [ ] All `any` types replaced with specific types
- [ ] DTOs created for all service parameters
- [ ] TypeScript strict mode passes without errors
- [ ] Runtime validation pipes added
- [ ] Tests updated with proper types
- [ ] No type regression in test coverage

### Timeline & Owner

**Timeline:** 4-6 hours
**Owner:** @dev (implementation), @architect (review)
**Status:** 🟠 HIGH - Week 1 priority
**Priority:** Week 1

---

## HIGH PRIORITY: ARCH-003 - Core Layer Boundary Violations

### Finding

Location: `src/core/hooks/useCompanyScope.ts` and `src/core/index.ts`

```typescript
// ❌ VIOLATION: Core importing from modules
import { AccessLevel, ROLE_TO_LEVEL } from "@/core/modules/users/types/accessLevels";

// ❌ VIOLATION: Core re-exporting from modules
export * from './modules/debug-control';
export * from './modules/settings-system';
```

### Root Cause

Core layer was used to house shared utilities, but some were incorrectly placed in core/modules/. Core should only import from core/lib, core/types, core/ui, never from core/modules.

### Impact

- **Architecture:** Violates three-layer principle
- **Coupling:** Core becomes dependent on modules
- **Maintainability:** Makes refactoring modules risky
- **Severity:** 🟠 HIGH - Architectural violation

### Resolution

#### Step 1: Reorganize Core Structure

```
src/core/
├── lib/                              # ← Shared utilities
│   ├── debug-control/               # Moved from core/modules
│   ├── settings-system/             # Moved from core/modules
│   ├── automation/                  # Moved from core/modules
│   └── kanban/                      # Moved from core/modules
├── types/                            # NEW: Shared types
│   ├── auth.types.ts                # AuthUser, AuthContext
│   ├── access-levels.types.ts       # AccessLevel, ROLE_TO_LEVEL ← MOVED HERE
│   └── common.types.ts
├── hooks/                           # Unchanged
├── ui/                              # Unchanged
└── registry/                        # Unchanged
```

#### Step 2: Create Core Types

```typescript
// src/core/types/access-levels.types.ts

export enum AccessLevel {
  VIEWER = 'viewer',
  EDITOR = 'editor',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin'
}

export const ROLE_TO_LEVEL: Record<string, AccessLevel> = {
  'user': AccessLevel.VIEWER,
  'manager': AccessLevel.EDITOR,
  'admin': AccessLevel.ADMIN,
  'service_role': AccessLevel.SUPER_ADMIN
};

export function hasAccess(
  userLevel: AccessLevel,
  requiredLevel: AccessLevel
): boolean {
  const levels = Object.values(AccessLevel);
  return levels.indexOf(userLevel) >= levels.indexOf(requiredLevel);
}
```

#### Step 3: Update Imports

```typescript
// src/core/hooks/useCompanyScope.ts
// ✅ FIXED: Import from core/types instead of core/modules
import { AccessLevel, ROLE_TO_LEVEL } from "@/core/types/access-levels.types";

export function useCompanyScope() {
  // Implementation using core/types
}
```

#### Step 4: Move Core Modules to Core Lib

```bash
# Move directories
mv src/core/modules/debug-control src/core/lib/debug-control
mv src/core/modules/settings-system src/core/lib/settings-system
mv src/core/modules/automation src/core/lib/automation
mv src/core/modules/kanban src/core/lib/kanban

# Update exports
rm src/core/modules  # Delete empty directory
```

#### Step 5: Update Core Index

```typescript
// src/core/index.ts
// ✅ FIXED: Export from lib/ not modules/

// Types
export * from './types/access-levels.types';
export * from './types/auth.types';
export * from './types/common.types';

// Hooks
export * from './hooks';

// UI Components
export * from './ui/components';
export * from './ui/forms/components';
export * from './ui/design-tokens';

// Lib utilities
export * from './lib/debug-control';
export * from './lib/settings-system';
export * from './lib/automation';
export * from './lib/kanban';

// Registry
export { ModuleRegistry } from './registry';
```

#### Step 6: Update All Imports

```bash
# Find and replace all imports
find src -type f -name "*.ts" -o -name "*.tsx" | xargs sed -i \
  's|@/core/modules/users/types|@/core/types|g' \
  's|from.*core/modules/debug|from @/core/lib/debug|g' \
  's|from.*core/modules/settings|from @/core/lib/settings|g'

# Verify no remaining violations
grep -r "@/core/modules" src/core/ && echo "❌ Violations remain" || echo "✅ No violations"
```

### Success Criteria

- [ ] core/modules directory removed
- [ ] core/lib directory created with utilities
- [ ] core/types directory created with shared types
- [ ] All core imports updated
- [ ] No circular dependencies
- [ ] TypeScript compilation succeeds

### Timeline & Owner

**Timeline:** 2-3 hours
**Owner:** @dev (refactoring), @architect (review)
**Status:** 🟠 HIGH - Week 1 priority
**Priority:** Week 1

---

## HIGH PRIORITY: ARCH-004 - Module Documentation Missing

### Finding

Modules lack README.md documentation:
- `src/modules/operacional/catalogo/`
- `src/modules/operacional/estoque/`
- Other modules

### Impact

- **Onboarding:** New developers need to reverse-engineer module purpose
- **Maintainability:** Unclear module contracts and responsibilities
- **Quality:** Violates CLAUDE.md documentation requirements
- **Severity:** 🟠 HIGH - Documentation gap

### Resolution

#### Step 1: Create Module README Template

```markdown
# {Module Name} Module

## Purpose

{One paragraph describing what this module does and why it exists}

## Module Structure

{Describe the submodules and their purposes}

### Submodules

- **{nicho}/madereira**: {Description}
- **comum**: {Common utilities}

## Key Components

{List main components with brief descriptions}

### Components

- **{ComponentName}**: {What it does}
- **{ServiceName}**: {What it does}

## Database Dependencies

{List the tables/views this module depends on}

## Key Services

{List and describe main services}

## Integration Points

{Describe how this module integrates with other modules}

## Configuration

{Any configuration required}

## Usage Examples

{Code examples of how to use the module}

## Testing

{How to test this module}

## Future Improvements

{Planned enhancements}
```

#### Step 2: Document Catalogo Module

```markdown
# Catalogo Module

## Purpose

The Catalogo (Catalog) module manages product definitions, categories, and dimensional specifications for all divisions (Madereira, Móveis, etc.). It provides the master data layer for product information used across sales, stock, and procurement modules.

## Module Structure

```
catalogo/
├── nicho/
│   └── madereira/                 # Wood/lumber-specific catalog
│       ├── components/            # UI components for wood products
│       ├── pages/                 # Product pages
│       ├── services/              # Business logic
│       └── types/                 # Data types
├── comum/                         # Common catalog utilities
│   ├── components/                # Shared catalog components
│   └── services/                  # Shared catalog services
└── config/
    └── dimensions.config.ts        # Dimension specifications
```

## Key Components

- **CatalogForm**: Product creation and editing form
- **DimensionSchemaDesigner**: UI for designing dimensional product variations
- **ShapesManager**: Manage product shapes/styles
- **MaterialsManager**: Manage material types and properties
- **CategoryForm/CategoryManager**: Category CRUD operations
- **DimensionStandardsManager**: Manage standard dimensions

## Key Services

- **CatalogService**: Main product CRUD
- **DimensionService**: Dimensional product management
- **CategoryService**: Category management
- **MaterialService**: Material type management

## Database Dependencies

- `catalog_items` - Master product table
- `catalog_item_categories` - Category assignments
- `dimension_schemas` - Dimensional specification templates
- `dimension_values` - Actual dimensional values
- `catalog_materials` - Material definitions

## Integration Points

- **Stock Module**: Uses catalog items as product references
- **Sales Module**: Retrieves product info for quotes/proposals
- **Procurement Module**: Sources based on catalog definitions

## Testing

```bash
npm run test --workspace catalog

# E2E tests
npm run test:e2e -- --grep "catalog"
```

## Future Improvements

- [ ] Batch product import/export
- [ ] Product image management
- [ ] Barcode generation
- [ ] Supplier integration for sourcing
```

#### Step 3: Document Estoque Module

```markdown
# Estoque (Stock) Module

## Purpose

The Estoque module manages inventory tracking, stock movements, and warehouse operations for the Barão Group. It provides real-time visibility into product availability and tracks all inventory transactions.

## Module Structure

```
estoque/
├── nicho/
│   └── madereira/                 # Wood product stock management
│       ├── components/
│       ├── pages/
│       └── services/
├── comum/                         # Common stock utilities
├── components/                    # Shared stock components
│   └── StockEntryForm.tsx         # Inventory entry form
└── pages/
    └── StockDashboard.tsx         # Stock overview dashboard
```

## Key Components

- **StockEntryForm**: Record stock movements (inbound/outbound)
- **StockDashboard**: Real-time inventory overview
- **BalanceViewer**: View current stock levels
- **MovementHistory**: Track inventory transactions

## Key Services

- **StockService**: Stock balance management
- **MovementService**: Transaction logging
- **ReportService**: Stock reports and analysis

## Database Dependencies

- `stock_balances` - Current stock levels per product
- `stock_movements` - Transaction log
- `inventory_cycles` - Physical inventory counts
- `inventory_count_items` - Individual count items

## RLS Policies

- `company_isolation_stock_balances`: Users see only their company's stock
- `company_isolation_movements`: Users see only their company's movements
- `company_isolation_inventory_cycles`: Users see only their company's cycles

## Testing

```bash
npm run test --workspace estoque

# RLS isolation tests
npm run test:rls-isolation
```

## Future Improvements

- [ ] Automated reorder point alerts
- [ ] Multi-location inventory
- [ ] Serial number tracking
- [ ] Lot tracking for perishables
```

#### Step 4: Create Index for All Modules

```bash
#!/bin/bash
# scripts/generate-module-docs.sh

MODULES=(
  "src/modules/operacional/catalogo"
  "src/modules/operacional/estoque"
  # Add more modules
)

for MODULE in "${MODULES[@]}"; do
  if [ ! -f "$MODULE/README.md" ]; then
    echo "Creating README for $MODULE"
    cp docs/templates/MODULE_README.md "$MODULE/README.md"
    echo "✅ Created $MODULE/README.md (please edit with module-specific content)"
  fi
done
```

### Success Criteria

- [ ] README.md created for all modules
- [ ] Each README includes purpose, components, services, DB dependencies
- [ ] Examples and testing instructions provided
- [ ] Links between related modules documented

### Timeline & Owner

**Timeline:** 2-3 hours
**Owner:** @dev (documentation)
**Status:** 🟠 HIGH - Week 1 priority
**Priority:** Week 1

---

## HIGH PRIORITY: ARCH-005 - Logging Inconsistency

### Finding

Some services have comprehensive logging, others have none.

Location: `backend/src/customers/customers.service.ts`

```typescript
// ❌ Missing logging
async findAll(query: any, user?: any) {
  // No activity logging
  const customers = await this.prisma.customers.findMany({...});
  return customers;
}
```

### Impact

- **Observability:** Can't trace issues or audit operations
- **Debugging:** Harder to understand system flow
- **Security:** No audit trail for sensitive operations
- **Severity:** 🟠 HIGH - Operational concern

### Resolution

#### Step 1: Create Logger Wrapper

```typescript
// backend/src/common/logger/logger.service.ts

import { Injectable, Logger } from '@nestjs/common';

export interface LogContext {
  userId?: string;
  companyId?: string;
  requestId?: string;
  action?: string;
  duration?: number;
}

@Injectable()
export class LoggerService {
  private logger = new Logger();

  debug(message: string, context?: LogContext) {
    this.logger.debug(JSON.stringify({ message, ...context }));
  }

  info(message: string, context?: LogContext) {
    this.logger.log(JSON.stringify({ message, ...context }));
  }

  warn(message: string, context?: LogContext) {
    this.logger.warn(JSON.stringify({ message, ...context }));
  }

  error(message: string, error?: Error, context?: LogContext) {
    this.logger.error(
      JSON.stringify({ message, error: error?.message, ...context })
    );
  }
}
```

#### Step 2: Update Services with Logging

```typescript
// backend/src/customers/customers.service.ts

import { LoggerService } from '@/common/logger/logger.service';

@Injectable()
export class CustomersService {
  constructor(
    private prisma: PrismaService,
    private logger: LoggerService
  ) {}

  async findAll(
    query: FindAllQuery,
    auth: AuthContext
  ): Promise<PaginatedResponse<Customer>> {
    const startTime = Date.now();

    try {
      this.logger.debug('Finding all customers', {
        companyId: auth.companyId,
        action: 'customers.findAll',
        search: query.search
      });

      const { page = 1, pageSize = 20, search } = query;
      const { companyId } = auth;

      const where: Prisma.customersWhereInput = {
        hub_company_id: companyId,
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            // ...
          ]
        })
      };

      const [data, total] = await Promise.all([
        this.prisma.customers.findMany({ where, skip: (page - 1) * pageSize, take: pageSize }),
        this.prisma.customers.count({ where })
      ]);

      const duration = Date.now() - startTime;

      this.logger.info('Customers retrieved successfully', {
        companyId: auth.companyId,
        action: 'customers.findAll',
        count: data.length,
        total,
        duration
      });

      const totalPages = Math.ceil(total / pageSize);
      return {
        data,
        meta: { page, pageSize, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 }
      };
    } catch (error) {
      this.logger.error('Failed to find customers', error as Error, {
        companyId: auth.companyId,
        action: 'customers.findAll',
        duration: Date.now() - startTime
      });
      throw error;
    }
  }

  async create(data: CreateCustomerDto, auth: AuthContext) {
    const startTime = Date.now();

    try {
      this.logger.info('Creating customer', {
        companyId: auth.companyId,
        action: 'customers.create',
        name: data.name
      });

      const customer = await this.prisma.customers.create({
        data: {
          ...data,
          hub_company_id: auth.companyId
        }
      });

      this.logger.info('Customer created successfully', {
        companyId: auth.companyId,
        action: 'customers.create',
        customerId: customer.id,
        duration: Date.now() - startTime
      });

      return customer;
    } catch (error) {
      this.logger.error('Failed to create customer', error as Error, {
        companyId: auth.companyId,
        action: 'customers.create',
        duration: Date.now() - startTime
      });
      throw error;
    }
  }
}
```

#### Step 3: Add Request/Response Interceptor

```typescript
// backend/src/common/interceptors/logging.interceptor.ts

import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { LoggerService } from '../logger/logger.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private logger: LoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const startTime = Date.now();

    this.logger.debug(`${request.method} ${request.path}`, {
      userId: request.user?.sub,
      companyId: request.user?.user_metadata?.company_id,
      action: `${request.method} ${request.path}`
    });

    return next.handle().pipe(
      tap(
        (response) => {
          const duration = Date.now() - startTime;
          this.logger.info(`${request.method} ${request.path} completed`, {
            userId: request.user?.sub,
            companyId: request.user?.user_metadata?.company_id,
            action: `${request.method} ${request.path}`,
            statusCode: context.switchToHttp().getResponse().statusCode,
            duration
          });
        },
        (error) => {
          const duration = Date.now() - startTime;
          this.logger.error(
            `${request.method} ${request.path} failed`,
            error,
            {
              userId: request.user?.sub,
              companyId: request.user?.user_metadata?.company_id,
              action: `${request.method} ${request.path}`,
              duration
            }
          );
        }
      )
    );
  }
}
```

### Success Criteria

- [ ] Logger service created and configured
- [ ] All services have consistent logging
- [ ] Request/response logging added
- [ ] Error logging includes context
- [ ] No `console.log()` in production code
- [ ] Logs are structured JSON format

### Timeline & Owner

**Timeline:** 2-3 hours
**Owner:** @dev
**Status:** 🟠 HIGH - Week 1 priority
**Priority:** Week 1

---

## MEDIUM PRIORITY: ARCH-006 - Mixed View Usage Pattern

### Finding

Some queries use views, others use physical tables directly. This is inconsistent with "everything is a view" principle.

### Impact

- **Consistency:** Mixed patterns harder to maintain
- **Security:** Not all access goes through view abstraction
- **Flexibility:** Harder to evolve data model
- **Severity:** 🟡 MEDIUM - Architecture inconsistency

### Recommendation (Not Blocking)

**Action:** Document as intentional trade-off

```markdown
# View Usage Strategy - Documented Trade-off

## Pattern

- **Business Logic**: Use views (proposals, quotes) for encapsulation
- **Performance-Critical**: Use physical tables (stock_balances, movements) for speed

## Rationale

- Views add abstraction layer beneficial for business logic changes
- Direct table access necessary for high-frequency queries (inventory)
- RLS policies applied at both layers

## Future

Consider views for all tables once performance monitoring proves feasibility.
```

**Timeline:** 1-2 hours (documentation only)
**Owner:** @architect
**Priority:** MEDIUM (Week 2)

---

## MEDIUM PRIORITY: ARCH-007 - Any Types in Service Signatures

### Finding

See ARCH-002 above (Type Safety Gaps) - this is the detailed implementation of that finding.

**Timeline:** Covered in ARCH-002 (4-6 hours)
**Owner:** @dev
**Priority:** MEDIUM (included in HIGH priority work)

---

## Overall Implementation Timeline

### Week 1: Critical + High Priority

```
Monday:
  - RLS policy fix & deployment (2 hours) ← BLOCKING
  - Core layer reorganization (2-3 hours)

Tuesday:
  - Type safety improvements (4-6 hours)
  - Module documentation (2-3 hours)

Wednesday:
  - Logging implementation (2-3 hours)
  - Testing & verification (2 hours)

Thursday:
  - Integration testing across fixes
  - Documentation updates

Friday:
  - Code review & approval
  - Merge to main
```

### Week 2: Medium Priority + Refinement

```
Monday-Tuesday:
  - Mixed view pattern documentation
  - Code quality improvements

Wednesday-Friday:
  - Load testing
  - Performance validation
  - Final cleanup
```

---

## Effort Summary

| Issue | Effort | Timeline | Owner |
|-------|--------|----------|-------|
| ARCH-001 (RLS) | 1-2 hrs | IMMEDIATE | @data-engineer |
| ARCH-002 (Type Safety) | 4-6 hrs | Week 1 | @dev |
| ARCH-003 (Core Boundary) | 2-3 hrs | Week 1 | @dev |
| ARCH-004 (Documentation) | 2-3 hrs | Week 1 | @dev |
| ARCH-005 (Logging) | 2-3 hrs | Week 1 | @dev |
| ARCH-006 (View Pattern) | 1-2 hrs | Week 2 | @architect |
| **TOTAL** | **16-20 hrs** | **2 weeks** | |

---

## Success Criteria for 100% Alignment

- [ ] RLS policies fixed and tested
- [ ] All `any` types replaced with specific types
- [ ] Core layer boundary violations resolved
- [ ] Module README documentation complete
- [ ] Consistent logging across all services
- [ ] View usage pattern documented
- [ ] TypeScript strict mode passes
- [ ] No linting errors
- [ ] All tests passing
- [ ] Code review approved
- [ ] Merged to main branch

---

## Approval & Sign-Off

**Prepared By:** Claude Architect (@architect)
**Date:** 2026-02-21
**Status:** READY FOR EXECUTION

**Next Steps:**
1. Assign resources to Phase 1 (RLS fix)
2. Schedule team sync on architecture improvements
3. Begin Week 1 execution
4. Track progress daily
5. Report findings in Phase 6 summary

---

**Document:** architecture-resolution-plan.md
**Phase:** 6 - Architecture Consolidation
**Status:** ✅ COMPLETE
**Review Ready:** YES
