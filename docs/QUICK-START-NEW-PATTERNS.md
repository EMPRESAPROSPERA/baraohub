# Quick Start: New Architecture Patterns

**TL;DR:** Use `@/` alias instead of relative paths. That's it.

---

## The One Rule You Need to Know

### ❌ OLD (Don't Do This)

```typescript
// Backend - relative imports
import { CustomersService } from '../customers/customers.service';
import { PrismaService } from '../prisma/prisma.service';

// Long, breaks when files move, hard to find
```

### ✅ NEW (Do This)

```typescript
// Backend - @/ alias imports
import { CustomersService } from '@/customers';
import { PrismaService } from '@/prisma';

// Short, works after refactoring, easy to find
```

---

## Backend Examples

### Creating a New Service

```typescript
// ✅ File: backend/src/myfeature/myfeature.service.ts

import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma';              // ✅ Core
import { CustomersService } from '@/customers';        // ✅ Feature
import { JwtAuthGuard } from '@/auth';                 // ✅ Auth

@Injectable()
export class MyfeatureService {
  constructor(
    private prisma: PrismaService,
    private customers: CustomersService,
  ) {}

  async doSomething() {
    // Your code here
  }
}
```

### Creating a Controller

```typescript
// ✅ File: backend/src/myfeature/myfeature.controller.ts

import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@/auth';                  // ✅ Use alias
import { MyfeatureService } from '@/myfeature';         // ✅ Use alias

@Controller('myfeature')
@UseGuards(JwtAuthGuard)
export class MyfeatureController {
  constructor(private service: MyfeatureService) {}

  @Get()
  getAll() {
    return this.service.doSomething();
  }
}
```

### Using DTOs

```typescript
// ✅ File: backend/src/myfeature/myfeature.controller.ts

import { Body, Post } from '@nestjs/common';
import { CreateMyfeatureDto } from '@/myfeature';      // ✅ Barrel export

@Post()
create(@Body() dto: CreateMyfeatureDto) {
  return this.service.create(dto);
}
```

---

## Frontend Examples

### Using Core Hooks

```typescript
// ✅ File: src/modules/mymodule/components/MyComponent.tsx

import { useCompanyScope } from '@/core/hooks';        // ✅ Use @/
import { CustomersService } from '@/modules/customers'; // ✅ Use @/

export function MyComponent() {
  const { companyId } = useCompanyScope();

  return <div>{companyId}</div>;
}
```

### Using Moved Libraries

```typescript
// ✅ File: src/modules/mymodule/components/PDFView.tsx

import { DEFAULT_WOOD_ORDER_TEMPLATE } from '@/core/lib/templates/wood';
import { AutomationIntegrationService } from '@/core/lib/automation';

// These are now in core/lib, accessible via @/
```

---

## Module Structure Template

### Create New Module (Backend)

```
backend/src/mynewmodule/
├── mynewmodule.controller.ts
├── mynewmodule.module.ts
├── mynewmodule.service.ts
├── dto/
│   ├── create-mynewmodule.dto.ts
│   └── update-mynewmodule.dto.ts
├── entities/
│   └── mynewmodule.entity.ts
├── services/
│   └── helper.service.ts
└── index.ts  ← IMPORTANT!
```

### Create index.ts (Barrel Export)

```typescript
// ✅ File: backend/src/mynewmodule/index.ts

/**
 * My New Module
 *
 * Description of what this module does
 */

export * from './mynewmodule.controller';
export * from './mynewmodule.module';
export * from './mynewmodule.service';
export * from './dto/create-mynewmodule.dto';
export * from './dto/update-mynewmodule.dto';
export * from './entities/mynewmodule.entity';
export * from './services/helper.service';
```

### Use in app.module.ts

```typescript
// ✅ File: backend/src/app.module.ts

import { MynewmoduleModule } from '@/mynewmodule';  // ✅ Use barrel export

@Module({
  imports: [
    // Other modules...
    MynewmoduleModule,
  ],
})
export class AppModule {}
```

---

## Git Commit Examples

### ✅ Good Commits (Will Pass Validation)

```bash
$ git commit -m "feat: add customer service using @/ imports"
🏛️  Running architecture validation...
✅ Architecture validation PASSED
[main abc123] feat: add customer service

$ git commit -m "refactor: update imports to use @/ alias"
✅ Architecture validation PASSED
[main def456] refactor: update imports
```

### ❌ Bad Commits (Will Be Blocked)

```bash
$ git commit -m "feat: add feature with relative imports"
🏛️  Running architecture validation...
❌ Architecture validation FAILED
   Found 3 relative imports in backend

# FIX: Change ../customers to @/customers
$ git commit -m "feat: add feature with @/ imports"
✅ Architecture validation PASSED
```

---

## Cheat Sheet

### Import Patterns

```typescript
// Core/Shared
import { PrismaService } from '@/prisma';
import { JwtAuthGuard } from '@/auth';
import { SupabaseModule } from '@/common';

// Feature Modules
import { CustomersService } from '@/customers';
import { StockService } from '@/stock';
import { SalesService } from '@/sales';

// With DTOs/Types
import { CustomersService, CreateCustomerDto } from '@/customers';
import { StockService, MaterialTypeEnum } from '@/stock';

// Frontend
import { useCompanyScope } from '@/core/hooks';
import { ModuleRegistry } from '@/core/registry';
import { CustomersModule } from '@/modules/customers';
```

### Common Patterns

```typescript
// Injecting Services
constructor(
  private prisma: PrismaService,
  private customers: CustomersService,
) {}

// Using Guards
@UseGuards(JwtAuthGuard)
findAll() { ... }

// Using DTOs
create(@Body() dto: CreateCustomerDto) { ... }

// Using Enums
status: QuoteStatusEnum.PENDING
```

---

## Troubleshooting

### Problem: Import not found

```typescript
// ❌ Error: Cannot find module '@/customers'
import { CustomersService } from '@/customers';

// Solution 1: Check if module has index.ts
ls backend/src/customers/index.ts

// Solution 2: Check index.ts exports
cat backend/src/customers/index.ts

// Solution 3: Use direct import (temporary)
import { CustomersService } from '@/customers/customers.service';
```

### Problem: Pre-commit hook fails

```bash
$ git commit -m "feat: new feature"
❌ Architecture validation FAILED
   Found 2 relative imports in backend

# Check what's wrong
bash scripts/validate-architecture.sh

# Fix imports in your code
# Change: from '../customers/...'
# To:     from '@/customers'

# Try again
$ git commit -m "feat: new feature"
✅ PASSED
```

### Problem: Barrel export not working

```typescript
// ❌ Error with barrel export
import { CustomersService } from '@/customers';  // undefined

// Fix: Check index.ts
cat backend/src/customers/index.ts

// If missing, create it:
echo "export * from './customers.service';" > backend/src/customers/index.ts
```

---

## Validation Checklist

Before committing, verify:

- [ ] ✅ Using `@/` imports (not relative `../`)
- [ ] ✅ New modules have `index.ts`
- [ ] ✅ Exports in `index.ts` match public API
- [ ] ✅ No circular imports (pre-commit checks)
- [ ] ✅ Build passes (`npm run build`)
- [ ] ✅ Tests pass (if applicable)

---

## Quick Links

- **Full Release Notes:** `docs/RELEASE-NOTES-ARCHITECTURE-2026-03.md`
- **Module APIs:** `docs/backend/MODULE-APIS.md`
- **CI/CD Details:** `docs/architecture/PHASE-3-CI-CD.md`
- **Architecture:** `CLAUDE.md`

---

## Still Have Questions?

Check the full documentation or run validation manually:

```bash
# See what's wrong
bash scripts/validate-architecture.sh

# Check module exports
cat backend/src/[module]/index.ts

# View module API reference
cat docs/backend/MODULE-APIS.md
```

---

**That's it!** Use `@/` instead of relative paths and you're good to go. 🚀
