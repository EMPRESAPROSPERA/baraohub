# Technical Dependency Analysis: 7.x Fixes Impact on 8.x Stories

**Date**: 22 Feb 2026
**Scope**: Backend DTO, Schema, RLS, API Contracts
**Level**: Detailed Technical

---

## 1. STORY 7.2 - Schema Impact

### What Changes

```sql
-- Migration 20260221000004
ALTER TABLE mod_stock.product_variations
ADD COLUMN hub_company_id UUID NOT NULL
CONSTRAINT fk_product_variations_company
FOREIGN KEY (hub_company_id)
REFERENCES core_hub_companies(id);

CREATE INDEX idx_product_variations_company
ON mod_stock.product_variations(hub_company_id);

-- RLS Policy
CREATE POLICY product_variations_tenant_isolation
ON mod_stock.product_variations
FOR SELECT USING (
  hub_company_id = auth.jwt() -> 'company_id'::text::uuid
);
```

### Prisma Schema Update

```prisma
// BEFORE
model ProductVariations {
  id           String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  product_id   String    @db.Uuid
  color        String
  size         String
  stock_qty    Int
  // Missing hub_company_id
}

// AFTER
model ProductVariations {
  id              String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  product_id      String    @db.Uuid
  hub_company_id  String    @db.Uuid  // ← NOVO
  color           String
  size            String
  stock_qty       Int
  company         Company   @relation(fields: [hub_company_id], references: [id])

  @@index([hub_company_id])
  @@unique([product_id, hub_company_id])
}
```

### Impact on 8.x

#### Story 8.1 - Sales Migration
```typescript
// backend/src/sales/sales.service.ts (Story 8.1)

// REQUIRES: product_variations.hub_company_id from 7.2
async getSalesProposalVariations(proposalId: string, companyId: string) {
  // This query DEPENDS on product_variations having hub_company_id
  const variations = await this.prisma.productVariations.findMany({
    where: {
      product_id: ...,
      hub_company_id: companyId  // ← REQUIRES 7.2 schema change
    }
  });
}

// WITHOUT 7.2: TypeScript error - hub_company_id field does not exist
// npm run build → ❌ Property 'hub_company_id' does not exist
```

#### Story 8.30 - Product Listing
```typescript
// backend/src/stock/stock.controller.ts (Story 8.30)

@Get('catalog')
async listProducts(
  @Query() query: ListProductsQueryDto,
  @Req() req
) {
  // REQUIRES: hub_company_id in product schema for filtering
  const products = await this.stockService.listProducts(
    query,
    req.user.companyId  // ← Uses hub_company_id for RLS
  );
}
```

#### Story 8.50 - Inventory Hierarchy
```typescript
// backend/src/stock/stock.service.ts (Story 8.50)

async auditSchemaHierarchy(companyId: string) {
  // Story 8.50 AC: "Validar hub_company_id em todas as tabelas"
  // REQUIRES product_variations.hub_company_id from 7.2
  const variations = await this.prisma.productVariations.findMany({
    where: { hub_company_id: companyId }
  });
  // WITHOUT 7.2: Field does not exist → Query fails
}
```

### Blocker Status: YES

**Without 7.2**: 8.1, 8.30, 8.50+ **cannot compile**

---

## 2. STORY 7.3 - CreateCustomerDto Impact

### What Changes

```typescript
// BEFORE (7.2 - broken)
import { IsString, IsEmail } from 'class-validator';

export class CreateCustomerDto {
  @IsString()
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  company_id: string;  // ← SECURITY BUG: Cliente pode sobrescrever
}
```

```typescript
// AFTER (7.3 - fixed)
import { IsString, IsEmail, MinLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCustomerDto {
  @ApiProperty({
    example: 'João Silva',
    description: 'Customer full name'
  })
  @IsString()
  @MinLength(3)
  name: string;

  @ApiProperty({
    example: 'joao@example.com',
    description: 'Customer email'
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    example: '123.456.789-00',
    description: 'CPF or CNPJ'
  })
  @IsString()
  @Matches(/^\d{3}\.\d{3}\.\d{3}-\d{2}$/)  // CPF format
  document: string;

  @ApiProperty({
    example: '12345-678',
    description: 'CEP (Brazilian postal code)'
  })
  @IsString()
  @Matches(/^\d{5}-\d{3}$/)
  cep: string;

  @ApiProperty({
    example: 'SP',
    description: 'State abbreviation'
  })
  @IsString()
  @Matches(/^[A-Z]{2}$/)
  state: string;

  // company_id REMOVED - injected via @CompanyScope() decorator
}
```

### Controller Change Required (by 8.x)

```typescript
// BEFORE (7.2 - broken)
@Post()
async createCustomer(
  @Body() createCustomerDto: CreateCustomerDto,
  @Req() req
) {
  // ❌ DTO has company_id - customer could specify their company
  return this.customersService.create(createCustomerDto);
}

// AFTER (7.3 - fixed)
@Post()
@CompanyScope()  // ← Pattern from 7.3
async createCustomer(
  @Body() createCustomerDto: CreateCustomerDto,
  @Req() req
) {
  // ✓ hub_company_id injected via decorator
  // ✓ DTO doesn't have company_id field
  return this.customersService.create(
    createCustomerDto,
    req.user.companyId  // Injected securely
  );
}
```

### Impact on 8.x

#### Story 8.2 - Customer Management
```typescript
// backend/src/customers/customers.service.ts (Story 8.2)

// REQUIRES: CreateCustomerDto without company_id field
async create(
  createCustomerDto: CreateCustomerDto,  // From 7.3
  companyId: string  // Injected via decorator
) {
  // If 7.3 NOT DONE: company_id field still in DTO
  // → Customer could pass company_id in request body
  // → SECURITY BREACH (customer could create record in wrong company)

  return this.prisma.customers.create({
    data: {
      ...createCustomerDto,
      hub_company_id: companyId  // ← MUST be injected, not from DTO
    }
  });
}
```

### Blocker Status: MODERATE

**Without 7.3**: 8.2+ inherit security vulnerability (company_id in DTO)

---

## 3. STORY 7.4 - CreateProposalDto Impact (CRITICAL BUG)

### The Bug

```typescript
// BEFORE (7.3 - BUG in place)
import { IsString, IsUUID, IsOptional } from 'class-validator';

export class CreateProposalDto {
  @IsString()
  @IsUUID()  // ← WRONG! payment_terms is STRING not UUID
  payment_terms?: string;

  @IsOptional()
  gross_amount?: number;  // ← NO @IsPositive validation

  @IsOptional()
  discount_amount?: number;  // ← NO @IsPositive validation

  @IsOptional()
  total?: number;  // ← NO @IsPositive validation
}
```

**Why this is a bug**:
- `payment_terms` value: "Net 30" (string)
- Validator expects: UUID format "550e8400-e29b-41d4-a716-446655440000"
- Result: Validation fails silently, field ignored
- API accepts garbage data

### The Fix

```typescript
// AFTER (7.4 - fixed)
import { IsString, IsPositive, IsOptional, Type } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum QuoteType {
  WOOD = 'WOOD',
  FURNITURE = 'FURNITURE'
}

export enum ProposalStatus {
  DRAFT = 'DRAFT',
  SENT = 'SENT',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED'
}

export class CreateProposalDto {
  @ApiProperty({
    example: 'Net 30',
    description: 'Payment terms (e.g., Net 30, 2/10 Net 30)'
  })
  @IsOptional()
  @IsString()  // ← CORRECT: payment_terms is string
  payment_terms?: string;

  @ApiProperty({
    example: 1000.00,
    description: 'Gross amount before discount'
  })
  @IsPositive()  // ← NEW: validate positive
  @Type(() => Number)  // Type coercion
  gross_amount: number;

  @ApiProperty({
    example: 100.00,
    description: 'Discount amount',
    required: false
  })
  @IsOptional()
  @IsPositive()  // ← NEW: validate positive
  @Type(() => Number)
  discount_amount?: number;

  @ApiProperty({
    example: 900.00,
    description: 'Total amount after discount'
  })
  @IsPositive()  // ← NEW: validate positive
  @Type(() => Number)
  total: number;

  @ApiProperty({
    enum: QuoteType,
    example: QuoteType.FURNITURE
  })
  quote_type: QuoteType;

  @ApiProperty({
    enum: ProposalStatus,
    example: ProposalStatus.DRAFT,
    default: ProposalStatus.DRAFT
  })
  status?: ProposalStatus = ProposalStatus.DRAFT;
}
```

### Impact on 8.x

#### Story 8.1-8.4 - Sales Features
```typescript
// backend/src/sales/sales.service.ts (Story 8.1-8.4)

async createProposal(
  createProposalDto: CreateProposalDto,  // From 7.4
  companyId: string
) {
  // WITHOUT 7.4 fix:
  // ❌ payment_terms: "Net 30" silently fails validation
  // ❌ gross_amount: -1000 accepted (no @IsPositive)
  // ❌ discount: 100000 (greater than gross!) accepted
  // Result: Invalid data in database

  // WITH 7.4 fix:
  // ✓ payment_terms: "Net 30" accepted (correct validator)
  // ✓ gross_amount: -1000 REJECTED (@IsPositive)
  // ✓ Amounts validate correctly
  // Result: Clean data only

  if (createProposalDto.gross_amount < 0) {
    throw new Error('Gross amount must be positive');  // ← 7.4 does this
  }

  return this.prisma.proposals.create({
    data: {
      ...createProposalDto,
      hub_company_id: companyId
    }
  });
}
```

#### Test Case Example (8.1)
```bash
# WITHOUT 7.4 fix
POST /api/sales/proposals
{
  "customer_id": "cust-123",
  "payment_terms": "Net 30",     # Silently rejected (wrong validator)
  "gross_amount": -1000,         # ❌ Accepted! (no validation)
  "discount_amount": 500,        # ❌ Accepted!
  "total": -500                  # ❌ Accepted!
}
Response 201: Proposal created with negative amounts

# WITH 7.4 fix
POST /api/sales/proposals
{
  "customer_id": "cust-123",
  "payment_terms": "Net 30",     # ✓ Accepted
  "gross_amount": -1000,         # ❌ REJECTED (@IsPositive)
  "discount_amount": 500,        # ❌ REJECTED
  "total": -500                  # ❌ REJECTED
}
Response 400: Validation error - amounts must be positive
```

### Blocker Status: YES (CRITICAL)

**Without 7.4**: 8.1-8.4 accept invalid negative prices

---

## 4. STORY 7.5 - CreateStockMovementDto Impact

### What Changes

```typescript
// BEFORE (7.4 - incomplete)
import { IsString, IsNumber, IsOptional } from 'class-validator';

export class CreateStockMovementDto {
  @IsString()
  supplier_id: string;  // ← NO @IsUUID validation - accepts any string

  @IsNumber()
  quantity: number;  // ← NO @IsPositive - accepts negative

  @IsOptional()
  @IsNumber()
  unit_price?: number;  // ← NO @IsPositive

  @IsOptional()
  @IsNumber()
  total_amount?: number;  // ← NO @IsPositive

  @IsString()
  movement_type: string;  // ← Not enum, loses type safety
}
```

```typescript
// AFTER (7.5 - complete)
import {
  IsString,
  IsNumber,
  IsUUID,
  IsPositive,
  IsOptional,
  IsEnum,
  Type
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum MovementType {
  ENTRADA = 'ENTRADA',
  SAIDA = 'SAIDA',
  AJUSTE = 'AJUSTE',
  QR_CODE_DEDUCTION = 'QR_CODE_DEDUCTION'
}

export class CreateStockMovementDto {
  @ApiProperty({
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @IsUUID('4')  // ← NEW: validate UUID format
  supplier_id: string;

  @ApiProperty({
    example: 100,
    description: 'Quantity of items'
  })
  @IsPositive()  // ← NEW: must be > 0
  @Type(() => Number)
  quantity: number;

  @ApiProperty({
    example: 10.50,
    description: 'Unit price',
    required: false
  })
  @IsOptional()
  @IsPositive()  // ← NEW: must be > 0
  @Type(() => Number)
  unit_price?: number;

  @ApiProperty({
    example: 1050.00,
    description: 'Total amount',
    required: false
  })
  @IsOptional()
  @IsPositive()  // ← NEW: must be > 0
  @Type(() => Number)
  total_amount?: number;

  @ApiProperty({
    enum: MovementType,
    example: MovementType.ENTRADA
  })
  @IsEnum(MovementType)  // ← NEW: type-safe enum
  movement_type: MovementType;

  @ApiProperty({
    example: 'Restock from supplier',
    required: false
  })
  @IsOptional()
  @IsString()
  notes?: string;
}
```

### Impact on 8.x

#### Story 8.50-8.67 - Inventory Management
```typescript
// backend/src/stock/stock.service.ts (Story 8.50-8.67)

async createStockMovement(
  dto: CreateStockMovementDto,  // From 7.5
  companyId: string
) {
  // WITHOUT 7.5:
  // ❌ supplier_id: "not-a-uuid" accepted
  // ❌ quantity: -100 accepted (negative stock!)
  // ❌ unit_price: "abc" could be coerced to 0
  // Result: Corrupt inventory

  // WITH 7.5:
  // ✓ supplier_id: must be UUID
  // ✓ quantity: must be > 0
  // ✓ unit_price: must be number and > 0
  // Result: Valid inventory movements

  return this.prisma.stockMovements.create({
    data: {
      ...dto,
      hub_company_id: companyId
    }
  });
}

async getStockHierarchy(companyId: string) {
  // Story 8.50 AC: "Validar hub_company_id em todas as tabelas"
  // REQUIRES MovementType enum from 7.5
  const movements = await this.prisma.stockMovements.findMany({
    where: { hub_company_id: companyId },
    select: {
      movement_type: true  // ← MovementType enum from 7.5
    }
  });

  // WITHOUT 7.5: movement_type is just string, no type safety
  // WITH 7.5: movement_type enforced to enum (ENTRADA|SAIDA|AJUSTE|QR_CODE_DEDUCTION)
}
```

### Blocker Status: MODERATE

**Without 7.5**: 8.50-8.67 accept invalid stock movements (negative quantities, invalid UUIDs)

---

## 5. STORY 7.6 - Prisma Sync Impact

### What 7.6 Does

```bash
# Story 7.6 - Prisma Schema Sync

cd backend
npx prisma generate
# Regenerates:
# - backend/node_modules/.prisma/client/
# - Includes changes from 7.2, 7.3, 7.4, 7.5

npm run build
# Validates:
# - TypeScript compilation against new Prisma types
# - All 8.x code using Prisma types

npx eslint src/
# Checks:
# - Code style
# - No unused imports
```

### Impact on 8.x

```typescript
// WITHOUT 7.6:
// backend/src/stock/stock.service.ts (Story 8.1-8.67)

async listVariations(companyId: string) {
  const variations = await this.prisma.productVariations.findMany({
    where: { hub_company_id: companyId }  // ← 7.2 field
  });
  // ❌ ERROR: TypeScript doesn't know about hub_company_id
  // npm run build → Property 'hub_company_id' does not exist
}

// WITH 7.6:
// Prisma client regenerated with 7.2 schema changes
async listVariations(companyId: string) {
  const variations = await this.prisma.productVariations.findMany({
    where: { hub_company_id: companyId }  // ← ✓ Type-safe
  });
  // ✓ Compiles successfully
}
```

### Blocker Status: YES (Compilation Gate)

**Without 7.6**: 8.x code fails to compile (missing type definitions)

---

## 6. STORY 7.7 - QA Validation Impact

### What 7.7 Validates

```yaml
RLS Security Validation:
  - No USING (true) policies ✓
  - No WITH CHECK (true) policies ✓
  - All company-scoped tables have RLS ✓

Schema Validation:
  - product_variations has hub_company_id ✓
  - stock_movements has supplier_id ✓
  - All indices exist ✓
  - Foreign keys correct ✓

DTO Validation:
  - CreateCustomerDto has no company_id ✓
  - CreateProposalDto has @IsPositive ✓
  - CreateStockMovementDto has @IsUUID ✓
  - All have @ApiProperty ✓

Functional Validation:
  - API endpoints work end-to-end ✓
  - Type safety verified ✓
  - No regressions ✓
```

### Impact on 8.x

```typescript
// Story 8.1 - Sales AC: "Security - RLS (2 Users)"
// REQUIRES 7.7 validation to have passed

// User A (Barão Móveis)
GET /api/sales/proposals
Response: [
  { proposal_id: "prop-456", hub_company_id: "baraomoveis-uuid" },
  { proposal_id: "prop-789", hub_company_id: "baraomoveis-uuid" }
]

// User B (Barão Madeiras)
GET /api/sales/proposals
Response: [
  { proposal_id: "prop-111", hub_company_id: "baraomadera-uuid" },
  { proposal_id: "prop-222", hub_company_id: "baraomadera-uuid" }
]

// WITHOUT 7.7 (RLS not validated):
// User A might see proposals from User B
// ❌ SECURITY BREACH

// WITH 7.7 (RLS validated):
// RLS policies tested and confirmed working
// ✓ Data properly isolated
```

### Blocker Status: MANDATORY

**Without 7.7**: RLS not validated → security vulnerabilities may exist undetected

---

## Summary: Dependency Chain

```
7.1 (Schema Audit)
  ↓
7.2 (Schema Fix: product_variations)          ← 8.1, 8.30, 8.50+ depend
  + 7.3 (DTO Fix: CreateCustomerDto)          ← 8.2, 8.19 depend
  + 7.4 (DTO Fix: CreateProposalDto)          ← 8.1-8.4 depend [CRITICAL BUG]
  + 7.5 (DTO Fix: CreateStockMovementDto)     ← 8.50-8.67 depend [DONE]
  ↓
7.6 (Prisma Sync & Compilation Check)        ← ALL of 8.x depends
  ↓
7.7 (QA Validation - RLS, DTOs, Functional)  ← ALL of 8.x depends

Gate: All 7.x DONE + PASSED → THEN 8.x can start
```

---

## Recommendations

1. **Execute 7.2 immediately** (45 min) - blocks compilation for 8.30+
2. **Execute 7.3 immediately** (1 hour) - removes security vulnerability
3. **Execute 7.4 immediately** (45 min) - fixes critical payment_terms bug
4. **Validate 7.6-7.7 pass** - ensures system is ready
5. **Then start 8.1-8.67** in parallel

**Do not start 8.x until all of 7.x is DONE + VALIDATED**

