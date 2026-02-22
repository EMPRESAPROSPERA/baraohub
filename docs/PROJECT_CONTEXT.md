# PROJECT_CONTEXT.md - Barão Hub - Contexto Técnico Completo

**Última Atualização**: 21 de Fevereiro de 2026
**Status**: Documentação Viva (Atualizada Continuamente)
**Versão**: 2.0

---

## Índice
1. [Overview do Projeto](#overview)
2. [Stack Tecnológico](#stack)
3. [Arquitetura de 3 Camadas](#arquitetura)
4. [Estrutura de Pastas Detalhada](#estrutura)
5. [Padrões e Convenções](#padroes)
6. [Multi-Tenancy & Segurança](#multi-tenancy)
7. [Fluxo de Dados](#fluxos)
8. [Módulos Principais](#modulos)
9. [Backend NestJS](#backend)
10. [Database & Prisma](#database)
11. [Exemplos de Código](#exemplos)

---

## Overview do Projeto {#overview}

**Nome**: Barão Hub
**Descrição**: Sistema multi-tenant de gestão empresarial para o Grupo Barão (Móveis & Madeira)
**Arquitetura**: Monorepo com 3 camadas (Frontend React, Backend NestJS, Database PostgreSQL/Supabase)
**Tech Stack**: React 19 + Vite 5 + TypeScript 5.8 + NestJS 11 + Prisma 5.22 + Supabase
**Status**: Em desenvolvimento ativo com Synkra AIOS

### Estrutura de Alto Nível
```
baron-uni-nexus/
├── src/                      # Frontend React
├── backend/                  # NestJS Backend
├── supabase/                 # Migrations & Edge Functions
├── docs/                     # Documentação
├── .claude/                  # Configurações Claude Code
└── .aios-core/              # Framework Synkra AIOS
```

---

## Stack Tecnológico {#stack}

### Frontend
| Tecnologia | Versão | Propósito |
|-----------|--------|----------|
| React | 19.2.0 | Framework UI |
| Vite | 5.4.19 | Build tool & dev server |
| TypeScript | 5.8.3 | Type safety |
| TailwindCSS | 3.4.17 | Styling |
| Shadcn/UI | Latest | 59 componentes UI pré-built |
| React Router | 6.30.1 | Roteamento |
| React Hook Form | 7.61.1 | Gerenciamento de formulários |
| TanStack Query | 5.83.0 | State management (servidor) |
| Zustand | 5.0.9 | State management (cliente) |
| Supabase JS | 2.57.2 | Cliente database/auth |
| Recharts | 2.15.4 | Gráficos |
| Lucide React | 0.462.0 | Icons |

### Backend
| Tecnologia | Versão | Propósito |
|-----------|--------|----------|
| NestJS | 11.0.1 | Framework backend |
| Prisma | 5.22.0 | ORM & migrations |
| PostgreSQL | (Supabase) | Database |
| Class Validator | 0.14.3 | DTO validation |
| Passport JWT | 4.0.1 | Autenticação |
| Jest | 30.0.0 | Testing |
| TypeScript | 5.7.3 | Type safety |

### Infrastructure
| Tecnologia | Propósito |
|-----------|----------|
| Supabase | Auth, Database, RLS, Edge Functions |
| n8n | Automação de workflows |
| Evolution API | WhatsApp integration |
| Chatwoot | Customer support |

---

## Arquitetura de 3 Camadas {#arquitetura}

### Princípios Fundamentais

```
┌─────────────────────────────────────────────────────┐
│            PRESENTATION LAYER                        │
│  React Components + UI System + Page System          │
│  Location: src/modules/{system}/{area}/{module}/     │
└─────────────────┬───────────────────────────────────┘
                  │
                  ↓ useCompanyScope(), useQuery()
                  │
┌─────────────────────────────────────────────────────┐
│        BUSINESS LOGIC LAYER                          │
│  Services, Hooks, Custom Logic per Module           │
└─────────────────┬───────────────────────────────────┘
                  │
                  ↓ fetch/axios + JWT Bearer Token
                  │
┌─────────────────────────────────────────────────────┐
│        API LAYER (NestJS Backend)                    │
│  Controllers + Services + DTOs                      │
│  Location: backend/src/{modules}/                   │
└─────────────────┬───────────────────────────────────┘
                  │
                  ↓ Prisma ORM + SQL Queries
                  │
┌─────────────────────────────────────────────────────┐
│        DATA ACCESS LAYER                             │
│  Supabase PostgreSQL + RLS Policies                 │
│  Views + Indexes + Constraints                      │
└─────────────────────────────────────────────────────┘
```

### Camada 1: Core (`src/core/`)
**Propriedade**: Portável, ZERO dependências de modules

```
core/
├── systems/                    # Infraestrutura base
│   ├── auth/                   # Supabase Auth + JWT
│   ├── bootstrap/              # App initialization
│   ├── module-loader/          # Sistema de módulos dinâmicos
│   ├── routing/                # Roteamento dinâmico
│   ├── permissions/            # RBAC (Role-Based Access)
│   └── database-config/        # Installer SQL
│
├── ui/                         # Design system
│   ├── components/             # 59 componentes Shadcn/UI
│   ├── design-tokens/          # Tokens CSS (cores, espaçamento, tipografia)
│   ├── DynamicSidebar/         # Sidebar dinâmica por módulos
│   ├── Layout/                 # Layouts principais
│   └── forms/                  # Form components & utilities
│
├── modules/                    # Módulos core (infraestrutura)
│   ├── debug-control/          # Ferramentas de debug
│   ├── settings-system/        # Sistema de configurações dinâmicas
│   ├── page-system/            # Sistema de páginas padronizado
│   ├── kanban/                 # Componente Kanban reutilizável
│   └── automation/             # Automação workflows
│
├── lib/                        # Bibliotecas internas
│   └── supabase.ts            # Cliente Supabase (wrapper)
│
├── hooks/                      # Hooks globais
│   ├── useCompanyScope.ts     # Multi-tenancy (empresa + role + impersonation)
│   ├── useAuth.ts             # Autenticação
│   ├── usePermissions.ts      # Permissões
│   └── ...outros
│
├── types/                      # Tipos TypeScript globais
├── constants/                  # Constantes
├── utils/                      # Utilitários
└── contexts/                   # Contextos React
```

**RULE**: Core NUNCA importa de `modules/` ou `integrations/`

### Camada 2: Modules (`src/modules/`)
**Propriedade**: Lógica de negócio, pode importar core

Estrutura padrão por módulo:
```
modules/[sistema]/[area]/[modulo]/
├── config/
│   ├── index.ts                # Export central
│   ├── module.config.ts        # Configuração (nome, slug, icon)
│   ├── menu.config.ts          # Itens de menu
│   └── settings.config.tsx     # Páginas de settings
│
├── pages/
│   ├── Index.tsx              # Página principal
│   └── [Feature].tsx          # Feature pages
│
├── components/
│   ├── layout/                # Layouts específicos
│   ├── business/              # Componentes de lógica
│   └── ui/                    # UI específica do módulo
│
├── hooks/
│   └── use[Feature].ts        # Hooks customizados
│
├── services/
│   └── [service].ts           # API calls
│
├── types/
│   └── index.ts              # Tipos locais
│
├── utils/
│   └── formatters.ts         # Utilitários
│
└── README.md                 # Documentação
```

### Camada 3: Backend NestJS (`backend/src/`)
**Propriedade**: APIs REST, validações, lógica complexa

```
backend/src/
├── auth/                       # JWT strategy & guards
├── common/
│   ├── decorators/            # @UserPayload(), etc
│   ├── filters/               # Exception handlers
│   ├── guards/                # RLS guards
│   ├── domain/                # Domain entities (TenantAware)
│   └── config/                # Env validation
│
├── [modulo]/
│   ├── [modulo].service.ts    # Business logic
│   ├── [modulo].controller.ts # API endpoints
│   ├── [modulo].module.ts     # Module definition
│   ├── dto/                   # Data Transfer Objects
│   ├── entities/              # Database entities
│   └── guards/                # Module-specific guards
│
├── prisma/                     # ORM & migrations
│   ├── schema.prisma          # Data model
│   └── migrations/            # Auto-generated
│
└── main.ts                     # App bootstrap
```

---

## Estrutura de Pastas Detalhada {#estrutura}

### Frontend Root

```
src/
├── app/
│   ├── components/            # Layouts globais
│   ├── styles/               # CSS global
│   └── utils/                # Utilitários globais
│
├── assets/                    # Imagens, fonts
│
├── core/                      # [Veja camada 1 acima]
│
├── modules/                   # [Veja camada 2 acima]
│   ├── operacional/
│   │   ├── catalogo/         # Gestão de catálogo
│   │   │   ├── comum/        # Componentes compartilhados
│   │   │   └── nicho/
│   │   │       └── madereira/# Division específica (Wood)
│   │   │           ├── components/ (20+ componentes)
│   │   │           ├── pages/Catalogo.tsx
│   │   │           ├── hooks/ (useProductVariations, etc)
│   │   │           └── types/
│   │   │
│   │   └── estoque/          # Stock management
│   │       ├── components/   (StockEntryForm, etc)
│   │       ├── repositories/ (StockRepository.ts)
│   │       └── pages/
│   │
│   ├── comercial/            # CRM + Sales
│   │   ├── atendimento/      # Customer service
│   │   ├── crm/              # CRM core
│   │   ├── vendas/           # Sales (proposals, quotes)
│   │   ├── planejamento/     # Planning
│   │   └── marketing/        # Marketing campaigns
│   │
│   ├── financeiro/           # Financial management
│   ├── gestao/               # Management/Analytics
│   ├── plataforma/           # Platform settings
│   └── automations/          # N8N workflow builder
│
├── integrations/             # External APIs
│   ├── supabase/            # Database client
│   ├── evolution/           # WhatsApp API
│   └── n8n/                 # Automation
│
└── App.tsx                   # Main entry
```

---

## Padrões e Convenções {#padroes}

### 1. Imports
```typescript
// ✅ CORRETO - use @/ alias
import { useCompanyScope } from '@/core/hooks';
import { ProductForm } from '@/modules/operacional/catalogo/components';

// ❌ ERRADO - nunca use ../../../
import { useCompanyScope } from '../../../core/hooks';
```

### 2. Naming Conventions

| Tipo | Padrão | Exemplo |
|------|--------|---------|
| React Components | PascalCase | `ProductWizard.tsx`, `CatalogForm.tsx` |
| Custom Hooks | camelCase + `use` | `useCompanyScope.ts`, `useProductMutation.ts` |
| Folders | kebab-case | `catalog-form/`, `dimension-designer/` |
| SQL Tables | snake_case + prefix | `core_companies`, `mod_stock_movements` |
| SQL Fields | snake_case | `hub_company_id`, `created_at`, `product_id` |
| Constants | SCREAMING_SNAKE_CASE | `DEFAULT_PAGE_SIZE`, `MAX_FILE_MB` |
| Enums | PascalCase | `UserRole`, `OrderStatus` |
| Service Methods | camelCase | `getStats()`, `createMovement()` |

### 3. Design Tokens (NUNCA hardcode cores)

```typescript
// ❌ ERRADO
className="bg-blue-500 text-white"
style={{ color: '#10b981' }}

// ✅ CORRETO - use design tokens
className="bg-[--color-primary] text-[--color-text-inverse]"
const color = useSemanticColor('success');
```

**Disponíveis**:
- `--color-primary`, `--color-secondary`, `--color-accent`
- `--color-success`, `--color-warning`, `--color-danger`, `--color-info`
- `--color-text-primary`, `--color-text-secondary`, `--color-text-inverse`
- `--spacing-xs`, `--spacing-sm`, `--spacing-md`, `--spacing-lg`, `--spacing-xl`

### 4. JSDoc em Componentes

```typescript
/**
 * ProductWizard - Wizard multi-step para criação de produtos
 *
 * Gerencia o fluxo completo de criação com validação em cada step.
 * Usa Zod para validação de esquemas.
 *
 * @example
 * ```tsx
 * <ProductWizard
 *   onComplete={(product) => console.log(product)}
 *   initialValues={draft}
 * />
 * ```
 */
export function ProductWizard({ onComplete, initialValues }: Props) {
  // ...
}
```

### 5. DTO Pattern no Backend

```typescript
// Sempre use class-validator decorators
import { IsNotEmpty, IsOptional, IsString, IsUrl } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateInstanceDto {
  @ApiProperty({
    description: 'The name of the instance',
    example: 'my-instance-1',
  })
  @IsString()
  @IsNotEmpty()
  instanceName: string;

  @ApiProperty({
    description: 'Optional webhook URL',
    required: false,
  })
  @IsOptional()
  @IsUrl()
  webhookUrl?: string;
}
```

### 6. Exception Handling no Backend

```typescript
// ✅ Use NestJS exceptions
import {
  BadRequestException,
  UnauthorizedException,
  NotFoundException
} from '@nestjs/common';

throw new UnauthorizedException('Company ID is required');
throw new NotFoundException(`Product ${id} not found`);
throw new BadRequestException('Invalid product data');
```

### 7. Multi-Tenancy em Services

```typescript
// ✅ PADRÃO
async getStats(user: any, companyId?: string) {
  const targetCompanyId = companyId || user?.user_metadata?.company_id;

  if (!targetCompanyId && user?.role !== 'service_role') {
    throw new UnauthorizedException('Company ID is required');
  }

  const where: any = targetCompanyId
    ? { hub_company_id: targetCompanyId }
    : {};

  return await this.prisma.catalog_items.findMany({ where });
}
```

---

## Multi-Tenancy & Segurança {#multi-tenancy}

### 1. Hook: useCompanyScope

**Localização**: `src/core/hooks/useCompanyScope.ts`

```typescript
const {
  companyId,              // UUID da empresa atual
  companyCode,            // Código da empresa (para CSS vars)
  userId,                 // ID do usuário
  role,                   // Role do usuário
  isImpersonating,        // Flag de impersonação
  companies,              // Lista de empresas do usuário
  switchCompany,          // Função para trocar empresa
  impersonateRole,        // Simular role diferente
  stopImpersonation       // Parar simulação
} = useCompanyScope();
```

**Uso em Componentes**:
```typescript
export function StockDashboard() {
  const { companyId } = useCompanyScope();

  const { data } = useQuery({
    queryKey: ['stock-stats', companyId],
    queryFn: async () => {
      const response = await supabase
        .from('vw_stock_balances')
        .select('*')
        .eq('hub_company_id', companyId);  // ← Sempre filtrar!
      return response.data;
    }
  });

  return <div>{/* ... */}</div>;
}
```

### 2. Tabelas Multi-Tenant

**OBRIGATÓRIO** em toda tabela no Supabase:

```sql
CREATE TABLE catalog_items (
  id UUID PRIMARY KEY,

  -- ↓ MULTI-TENANCY FIELDS (OBRIGATÓRIO)
  hub_company_id UUID NOT NULL REFERENCES core_hub_companies(id),
  scope_set_id UUID REFERENCES core_hub_scope_sets(id),
  is_global BOOLEAN DEFAULT false,
  effective_scope VARCHAR(50) DEFAULT 'per_company',

  -- ↓ BUSINESS FIELDS
  name VARCHAR(255) NOT NULL,
  sku VARCHAR(100),
  price DECIMAL,

  -- ↓ AUDIT FIELDS
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),

  -- ↓ INDEXES
  CONSTRAINT check_company_id CHECK (hub_company_id IS NOT NULL)
);

-- ↓ ENABLE RLS
ALTER TABLE catalog_items ENABLE ROW LEVEL SECURITY;

-- ↓ RLS POLICY (Usuários só veem sua empresa)
CREATE POLICY "users_see_own_company"
  ON catalog_items
  FOR SELECT
  USING (
    hub_company_id = (auth.jwt() ->> 'company_id')::uuid
  );

CREATE POLICY "service_role_all"
  ON catalog_items
  FOR ALL
  USING (auth.role() = 'service_role');
```

### 3. RLS (Row Level Security)

Todas as tables devem ter RLS policies:

```sql
-- View pattern (preferred)
CREATE OR REPLACE VIEW vw_catalog_items AS
SELECT ci.*
FROM catalog_items ci
WHERE ci.hub_company_id = (auth.jwt() ->> 'company_id')::uuid
  OR auth.role() = 'service_role';
```

### 4. Backend: UserPayload Decorator

```typescript
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

@createParamDecorator(
  (data: string, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    return data ? user?.[data] : user;
  },
)
export class UserPayload {}
```

**Uso**:
```typescript
@Get('stats')
getStats(@UserPayload() user: any) {
  const companyId = user?.user_metadata?.company_id;
  // ...
}
```

### 5. TenantAwareEntity (Backend Domain)

```typescript
export interface TenantAwareEntityProps {
  hub_company_id: string;
}

export abstract class TenantAwareEntity {
  hub_company_id: string;

  constructor(props: TenantAwareEntityProps) {
    if (!props.hub_company_id) {
      throw new Error('TenantAwareEntity: hub_company_id is required');
    }
    this.hub_company_id = props.hub_company_id;
  }
}
```

---

## Fluxo de Dados {#fluxos}

### 1. Frontend → Backend → Database

```
┌──────────────────────────────┐
│ React Component              │
│ (ProductForm.tsx)            │
└────────────┬─────────────────┘
             │
             ▼ 1. fetch() ou axios
┌──────────────────────────────┐
│ NestJS Controller            │
│ POST /stock/movements         │
└────────────┬─────────────────┘
             │
             ▼ 2. Service validation + business logic
┌──────────────────────────────┐
│ NestJS Service               │
│ StockService.createMovement()│
└────────────┬─────────────────┘
             │
             ▼ 3. Prisma ORM call
┌──────────────────────────────┐
│ PostgreSQL (Supabase)        │
│ INSERT INTO stock_movements  │
└──────────────────────────────┘
```

### 2. Fluxo Multi-Tenant

```
Frontend Request:
  Header: Authorization: Bearer JWT
  Body: { product_id: "...", quantity: 10 }

┌────────────────────────────────────┐
│ NestJS Controller                  │
│ @UseGuards(JwtAuthGuard)          │
│ @UserPayload() user               │
└────────────┬───────────────────────┘
             │ Extract: user.user_metadata.company_id
             ▼
┌────────────────────────────────────┐
│ Prisma where clause                │
│ where: {                           │
│   hub_company_id: companyId,      │
│   product_id: productId            │
│ }                                  │
└────────────┬───────────────────────┘
             │
             ▼
┌────────────────────────────────────┐
│ RLS Policy (Supabase)              │
│ WHERE hub_company_id =             │
│   (auth.jwt() ->> 'company_id')   │
└────────────────────────────────────┘
```

### 3. Fluxo Real-Time (Supabase Subscriptions)

```typescript
// Usar Supabase Realtime para updates em tempo real
const subscription = supabase
  .channel('catalog_items')
  .on(
    'postgres_changes',
    {
      event: 'INSERT',
      schema: 'public',
      table: 'catalog_items',
      filter: `hub_company_id=eq.${companyId}`
    },
    (payload) => {
      queryClient.invalidateQueries(['catalog-items']);
    }
  )
  .subscribe();
```

---

## Módulos Principais {#modulos}

### 1. Operacional → Catalogo → Madereira

**Responsabilidade**: Gestão de produtos de madeira com variações

**Componentes Principais**:
- `ProductWizard.tsx` - Wizard multi-step
- `DimensionSchemaDesigner.tsx` - Designer de esquemas de dimensões
- `ProductVariationsManager.tsx` - Gerencia variações de produtos
- `CategoryManager.tsx` - Gestão de categorias

**Fluxo**:
```
1. Usuário abre Catalogo.tsx
2. Clica "Novo Produto"
3. ProductWizard abre com steps:
   a. Identificação (nome, SKU)
   b. Atributos (categoria, material, acabamento)
   c. Variações (dimensões, esquemas)
   d. Preçificação (custo, venda, margens)
4. No step 3, DimensionSchemaDesigner permite criar esquemas
5. Salvamento chama useProductMutation.ts
6. Mutation envia para backend
```

### 2. Operacional → Estoque

**Responsabilidade**: Movimentação e controle de estoque

**Endpoints**:
```
GET  /stock/stats              # Dashboard stats
GET  /stock/movements          # Histórico
POST /stock/movements          # Criar movimentação
GET  /stock/balances           # Saldos atuais
POST /stock/adjust             # Ajuste manual
```

### 3. Comercial → CRM

**Responsabilidade**: Gestão de leads, oportunidades

### 4. Financeiro

**Responsabilidade**: Gestão financeira, recebimentos

---

## Backend NestJS {#backend}

### Estrutura de um Módulo

```typescript
// stock.module.ts
import { Module } from '@nestjs/common';
import { StockService } from './stock.service';
import { StockController } from './stock.controller';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  imports: [],
  providers: [StockService, PrismaService],
  controllers: [StockController],
  exports: [StockService],
})
export class StockModule {}
```

### Controller Pattern

```typescript
@Controller('stock')
@UseGuards(JwtAuthGuard)
export class StockController {
  constructor(private readonly stockService: StockService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get stock statistics' })
  getStats(
    @UserPayload() user: any,
    @Query('companyId') companyId?: string
  ) {
    return this.stockService.getStats(user, companyId);
  }

  @Post('movements')
  @ApiBody({ type: CreateStockMovementDto })
  createMovement(
    @Body() dto: CreateStockMovementDto,
    @UserPayload() user: any,
    @Query('companyId') companyId?: string,
  ) {
    return this.stockService.createMovement(dto, user, companyId);
  }
}
```

### Service Pattern

```typescript
@Injectable()
export class StockService {
  private readonly logger = new Logger(StockService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getStats(user: any, companyId?: string) {
    const targetCompanyId = companyId || user?.user_metadata?.company_id;

    if (!targetCompanyId && user?.role !== 'service_role') {
      throw new UnauthorizedException('Company ID is required');
    }

    const where: any = targetCompanyId
      ? { hub_company_id: targetCompanyId }
      : {};

    const totalProducts = await this.prisma.catalog_items.count({
      where: { ...where, is_active: true },
    });

    this.logger.log(`Fetched stats for company: ${targetCompanyId}`);
    return { totalProducts };
  }
}
```

---

## Database & Prisma {#database}

### Prisma Schema Multi-Schema

```prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["multiSchema"]
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
  schemas  = [
    "core",
    "mod_stock",
    "mod_comercial",
    "mod_finance",
    "auth"
  ]
}

model catalog_items {
  id            String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  hub_company_id String  @db.Uuid
  name          String
  sku           String
  price         Decimal
  created_at    DateTime @default(now()) @db.Timestamptz(6)
  updated_at    DateTime @updatedAt @db.Timestamptz(6)

  @@schema("mod_stock")
}
```

### Commands

```bash
# Generate migrations
npx prisma migrate dev --name add_new_table

# Deploy to production
npx prisma migrate deploy

# Open Prisma Studio (visual explorer)
npx prisma studio

# Regenerate Prisma client
npx prisma generate
```

---

## Exemplos de Código {#exemplos}

### Exemplo 1: Component com useCompanyScope

```typescript
// src/modules/operacional/catalogo/pages/Catalogo.tsx
import { useCompanyScope } from '@/core/hooks';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { ProductForm } from '../components/ProductForm';

export function CatalogPage() {
  const { companyId } = useCompanyScope();
  const [isFormOpen, setIsFormOpen] = useState(false);

  const { data: products, isLoading } = useQuery({
    queryKey: ['catalog-products', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('catalog_items')
        .select('id, name, sku, price, category')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    },
  });

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Catálogo de Produtos</h1>
        <Button onClick={() => setIsFormOpen(true)}>
          + Novo Produto
        </Button>
      </div>

      {isLoading ? (
        <Spinner />
      ) : (
        <DataTable columns={columns} data={products || []} />
      )}
    </div>
  );
}
```

### Exemplo 2: DTO com Validação

```typescript
// backend/src/stock/dto/create-stock-movement.dto.ts
import { IsUUID, IsNumber, IsEnum, IsOptional, IsPositive, Type } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

enum MovementType {
  ENTRADA = 'entrada',
  SAIDA = 'saida',
  AJUSTE = 'ajuste',
  DEVOLUCAO = 'devolucao',
}

export class CreateStockMovementDto {
  @ApiProperty({
    description: 'Product ID',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  })
  @IsUUID()
  product_id: string;

  @ApiProperty({
    description: 'Quantity moved',
    example: 10,
  })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  quantity: number;

  @ApiProperty({
    enum: MovementType,
    example: 'entrada',
  })
  @IsEnum(MovementType)
  movement_type: MovementType;

  @ApiProperty({
    description: 'Optional supplier ID',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  supplier_id?: string;
}
```

### Exemplo 3: Hook Customizado

```typescript
// src/modules/operacional/catalogo/hooks/useProductMutation.ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCompanyScope } from '@/core/hooks';
import { useCallback } from 'react';
import { toast } from 'sonner';

interface CreateProductInput {
  name: string;
  sku: string;
  categoryId: string;
  basePrice: number;
  variations?: any[];
}

export function useProductMutation() {
  const { companyId } = useCompanyScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateProductInput) => {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/products`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('authToken')}`,
          },
          body: JSON.stringify({
            ...input,
            hub_company_id: companyId,
          }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create product');
      }

      return response.json();
    },

    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ['catalog-products', companyId],
      });

      toast.success('Produto criado com sucesso!', {
        description: `${data.name} foi adicionado ao catálogo`,
      });

      return data;
    },

    onError: (error: Error) => {
      toast.error('Erro ao criar produto', {
        description: error.message,
      });
    },
  });
}
```

---

## Requisitos Críticos

### ✅ SEMPRE:
1. Use `useCompanyScope()` em componentes que acessam dados
2. Filtre queries com `hub_company_id`
3. Use `@/` alias para imports
4. Implemente RLS policies em tabelas
5. Documente componentes com JSDoc
6. Valide DTOs com class-validator

### ❌ NUNCA:
1. Hardcode cores (use design tokens)
2. Omita `hub_company_id` em tabelas
3. Crie componentes que acessam dados sem filtro de empresa
4. Use `../../../` imports
5. Deixe tabelas sem RLS policies

---

## Problemas Conhecidos & Soluções

### RLS Security Breach (MITIGADO)
- **Status**: ✅ Mitigado pela migration 20260221000001
- **O que foi**: Policies com USING (true) permitiam cross-tenant access
- **Solução**: Aplicada - policies agora filtram por hub_company_id
- **Ação necessária**: Auditar com script VALIDATE_RLS_POLICIES.sql

### product_variations Falta hub_company_id
- **Status**: ⚠️ Requer ação
- **Impacto**: Variações podem não estar isoladas por tenant
- **Solução**: Executar FIX_PRODUCT_VARIATIONS_SCHEMA.sql
- **Timeline**: < 30 minutos

### CreateCustomerDto Uses Legacy company_id
- **Status**: ❌ Bloqueador
- **Impacto**: Multi-tenancy violado
- **Solução**: Remover company_id, injetar hub_company_id no controller
- **Timeline**: < 1 hora

### CreateProposalDto payment_terms Type Error
- **Status**: ❌ Crítico
- **Problema**: `@IsUUID()` decorando STRING field
- **Solução**: Mudar para `@IsString()`
- **Timeline**: < 30 minutos

---

## Para Mais Informações

- **Documentação de Stories**: `docs/stories/`
- **Padrões de Código**: `.cursorrules`
- **Configurações Claude**: `.claude/CLAUDE.md`
- **README do Core**: `src/core/README.md`

---

**Última Atualização**: 21 de Fevereiro de 2026
**Versão**: 2.0
**Responsável**: @architect (Aria)
