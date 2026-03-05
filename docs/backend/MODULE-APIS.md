# Backend Module Public APIs

This document describes the public API exports from each backend module.

## Quick Reference

All backend modules expose their public APIs via `index.ts` barrel exports.

### Module Import Pattern

```typescript
// ✅ RECOMMENDED: Use barrel exports
import { CustomersService, CustomersModule } from '@/customers';

// ❌ AVOID: Direct file imports
import { CustomersService } from '@/customers/customers.service';
```

---

## Modules

### 1. Audit

**Path:** `src/audit/`

**Public API:**
- `AuditController` - HTTP endpoints for audit logs
- `AuditModule` - NestJS module
- `AuditService` - Business logic for audit operations
- `AuditDto` - DTO for audit operations

**Usage:**
```typescript
import { AuditModule, AuditService } from '@/audit';
```

---

### 2. Auth

**Path:** `src/auth/`

**Public API:**
- `AuthModule` - NestJS authentication module
- `JwtAuthGuard` - JWT authentication guard
- `SupabaseStrategy` - Passport strategy for Supabase
- `CreateEmployeeUserService` - Service for creating employee users
- `UserCreationService` - User creation utilities

**Usage:**
```typescript
import { AuthModule, JwtAuthGuard } from '@/auth';
```

---

### 3. Chatwoot

**Path:** `src/chatwoot/`

**Public API:**
- `ChatwootModule` - NestJS module
- `ChatwootService` - Integration with Chatwoot API

**Usage:**
```typescript
import { ChatwootService } from '@/chatwoot';
```

---

### 4. Common

**Path:** `src/common/`

**Public API:**
- `SupabaseModule` - Supabase integration
- `CompanyScopeDecorator` - Decorator for company scope
- `UserPayloadDecorator` - Decorator for user payload
- `TenantAwareEntity` - Base entity for multi-tenant data
- `HttpExceptionFilter` - Global exception filter
- `CompanyScopeInterceptor` - Interceptor for company scope
- `DataShape` - Type definitions for data structures
- `JwtPayloadType` - JWT payload type definition

**Usage:**
```typescript
import {
  CompanyScopeDecorator,
  UserPayloadDecorator,
  TenantAwareEntity
} from '@/common';
```

---

### 5. Customers

**Path:** `src/customers/`

**Public API:**
- `CustomersController` - HTTP endpoints for customers
- `CustomersModule` - NestJS module
- `CustomersService` - Customer business logic
- `CustomerEntity` - Customer domain entity
- `CreateCustomerDto` - DTO for creating customers
- `UpdateCustomerDto` - DTO for updating customers

**Usage:**
```typescript
import { CustomersService, CustomersModule } from '@/customers';
```

---

### 6. Evolution

**Path:** `src/evolution/`

**Public API:**
- `EvolutionController` - Main HTTP endpoints
- `EvolutionModule` - NestJS module
- `EvolutionWebhookController` - Webhook endpoints
- `EvolutionWebhookGuard` - Security guard for webhooks
- `BulkSendService` - Service for bulk message sending
- `EvolutionMessagingService` - Messaging service

**Usage:**
```typescript
import { EvolutionModule, EvolutionMessagingService } from '@/evolution';
```

---

### 7. Finance

**Path:** `src/finance/`

**Public API:**
- `FinanceController` - HTTP endpoints
- `FinanceModule` - NestJS module
- `FinanceService` - Finance business logic
- `FinancialAssistantService` - AI-powered financial analysis

**Usage:**
```typescript
import { FinanceModule, FinanceService } from '@/finance';
```

---

### 8. Health

**Path:** `src/health/`

**Public API:**
- `HealthController` - Liveness and readiness endpoints
- `HealthModule` - NestJS module

**Usage:**
```typescript
import { HealthModule } from '@/health';
```

---

### 9. Internal Management

**Path:** `src/internal-management/`

**Public API:**
- `InternalManagementController` - HTTP endpoints
- `InternalManagementModule` - NestJS module
- `InternalManagementService` - Internal operations logic

**Usage:**
```typescript
import { InternalManagementModule } from '@/internal-management';
```

---

### 10. Marketing

**Path:** `src/marketing/`

**Public API:**
- `MarketingController` - HTTP endpoints
- `MarketingModule` - NestJS module
- `ContentMiningService` - Extract marketing content from sources
- `CopywriterService` - AI copywriting service
- `CreativeGeneratorService` - AI creative generation
- `StrategyGeneratorService` - AI strategy generation
- `MarketingTrackerService` - Campaign tracking

**Usage:**
```typescript
import {
  MarketingModule,
  ContentMiningService,
  CopywriterService,
  CreativeGeneratorService
} from '@/marketing';
```

---

### 11. Messaging

**Path:** `src/messaging/`

**Public API:**
- `MessagingController` - HTTP endpoints
- `MessagingModule` - NestJS module
- `MessagingService` - Multi-channel messaging logic

**Usage:**
```typescript
import { MessagingModule, MessagingService } from '@/messaging';
```

---

### 12. Migrations

**Path:** `src/migrations/`

**Public API:**
- `MigrationsController` - HTTP endpoints for migrations
- `MigrationsModule` - NestJS module
- `MigrationsService` - Database migration management

**Usage:**
```typescript
import { MigrationsModule, MigrationsService } from '@/migrations';
```

---

### 13. N8N

**Path:** `src/n8n/`

**Public API:**
- `N8nController` - HTTP endpoints
- `N8nModule` - NestJS module
- `N8nService` - Main n8n integration service
- `N8nWebhookService` - Webhook handling for n8n

**Usage:**
```typescript
import { N8nModule, N8nWebhookService } from '@/n8n';
```

---

### 14. Prisma

**Path:** `src/prisma/`

**Public API:**
- `PrismaModule` - NestJS module for Prisma integration
- `PrismaService` - Database client and utility methods

**Usage:**
```typescript
import { PrismaService } from '@/prisma';

// Inject into service
constructor(private prisma: PrismaService) {}
```

---

### 15. Products

**Path:** `src/products/`

**Public API:**
- `ProductsController` - HTTP endpoints
- `ProductsModule` - NestJS module
- `ProductsService` - Product business logic
- `ProductEntity` - Main product domain entity
- `ProductFactory` - Factory for creating products
- `ProductMapper` - Mapping between domain and DTO
- `PricingAnalysisService` - AI pricing analysis service

**Usage:**
```typescript
import { ProductsModule, ProductsService } from '@/products';
```

---

### 16. RH (Human Resources)

**Path:** `src/rh/`

**Public API:**
- `RhController` - HTTP endpoints
- `RhModule` - NestJS module
- `RhService` - HR business logic
- `UserCreationService` - Employee user creation
- `UserManagementService` - User lifecycle management
- `ResendEmployeeCredentialsService` - Credential reset service

**Usage:**
```typescript
import { RhModule, UserManagementService } from '@/rh';
```

---

### 17. Sales

**Path:** `src/sales/`

**Public API:**
- `SalesController` - HTTP endpoints
- `SalesModule` - NestJS module
- `SalesService` - Sales business logic
- `QuoteTemplatesConfig` - Quotation template configuration
- `SaleEntity` - Sales domain entity
- `QuoteStatusEnum` - Quotation status enumeration
- `QuoteTemplateEnum` - Template type enumeration

**Usage:**
```typescript
import { SalesModule, SalesService } from '@/sales';
```

---

### 18. Stock

**Path:** `src/stock/`

**Public API:**
- `StockController` - HTTP endpoints
- `StockModule` - NestJS module
- `StockService` - Stock management logic
- `UnitsConfigController` - Units configuration endpoints
- `UnitsConfigService` - Units configuration logic
- `ProductImageService` - Product image management
- `MaterialTypeEnum` - Material type enumeration
- `MaterialBaseTypeEnum` - Base material type enumeration

**Usage:**
```typescript
import { StockModule, StockService } from '@/stock';
```

---

### 19. Suppliers

**Path:** `src/suppliers/`

**Public API:**
- `SuppliersController` - HTTP endpoints
- `SuppliersModule` - NestJS module
- `SuppliersService` - Supplier business logic

**Usage:**
```typescript
import { SuppliersModule, SuppliersService } from '@/suppliers';
```

---

## Patterns

### Module Imports

```typescript
// ✅ Import from barrel exports
import { CustomersService } from '@/customers';
import { JwtAuthGuard } from '@/auth';
import { PrismaService } from '@/prisma';
```

### Service Injection

```typescript
@Injectable()
export class MyService {
  constructor(
    private customers: CustomersService,
    private prisma: PrismaService,
  ) {}
}
```

### Module Registration

```typescript
@Module({
  imports: [
    CustomersModule,
    AuthModule,
    PrismaModule,
  ],
})
export class MyFeatureModule {}
```

---

## Module Dependencies

```
Graph of module dependencies:

auth → common, prisma
customers → auth, common, prisma
evolution → chatwoot, common, prisma
finance → auth, common, prisma
internal-management → auth, common, prisma
marketing → common, prisma
messaging → auth, common, prisma
n8n → common, prisma
products → auth, common, prisma, stock
rh → auth, common, prisma
sales → auth, common, prisma
stock → auth, common, prisma
suppliers → auth, common, prisma

Core modules (no dependencies on features):
- common: shared utilities
- prisma: database layer
- health: system status
```

---

## Version

Created: 2026-03-05
Last Updated: 2026-03-05

Related:
- `src/*/index.ts` - Barrel export files
- `backend/src/` - Backend source code
