# 🏛️ System Architecture — Baron Hub

**Fase 1 de 10: Descoberta Brownfield**
**Data:** 20/02/2026
**Arquiteto:** Aria (🏛️)
**Status:** Completo

---

## 1. Visão Geral do Sistema

### 1.1 Identificação

```
Nome:           Barão Hub
Sigla:          BH
Tipo:           Multi-tenant Business Management System
Domínio:        Gestão Comercial para Grupo Barão (Móveis + Madeira)
Modelo:         SaaS (potencial)
Escala:         Médio (2-3 divisões de negócio)
```

### 1.2 Problema & Solução

```
PROBLEMA:
- Grupo Barão opera 2+ divisões (Móveis, Madeira)
- Cada divisão tem processos distintos (catálogo, estoque, vendas)
- Necessidade de integração com WhatsApp (Evolution), automação (N8N)

SOLUÇÃO:
- Plataforma unificada multi-tenant
- Módulos independentes por divisão
- Integrações nativas com Evolution, N8N
- Dados isolados por tenant (RLS + company scope)
```

### 1.3 Usuários & Stakeholders

| Perfil | Quantidade | Necessidades |
|--------|-----------|-------------|
| **Gerentes de Catálogo** | 2-3 | Manutenção de produtos, dimensões, materiais |
| **Gestores de Estoque** | 2-3 | Controle de movimentações, FIFO, distribuição |
| **Vendedores** | 5-10 | Cotações, acompanhamento de propostas, pedidos |
| **Admin de Sistema** | 1-2 | Gestão de empresas, usuários, configurações |

---

## 2. Arquitetura de Três Camadas

### 2.1 Diagrama da Arquitetura

```
┌──────────────────────────────────────────────────────────────┐
│                    CLIENTE (Browser)                         │
│                    React 19 + TypeScript                     │
└────────────────────────┬─────────────────────────────────────┘
                         │ HTTPS
                         ↓
┌──────────────────────────────────────────────────────────────┐
│         CAMADA 1: CORE (Portável, Reutilizável)             │
│  src/core/                                                   │
│  ├── ui/              → 59 componentes Shadcn/UI            │
│  ├── systems/         → Auth, Routing, ModuleLoader         │
│  ├── modules/         → Users, Companies, Settings          │
│  ├── hooks/           → useCompanyScope, useAuth, etc       │
│  └── lib/             → Cliente Supabase interno            │
│                                                              │
│  Características: ZERO dependências em modules/             │
└────────────────┬───────────────────────────────────┬────────┘
                 │                                   │
        ┌────────▼────────┐            ┌────────────▼──┐
        │ Módulos importam │            │ Integrações  │
        │ do Core apenas  │            │ usam Core    │
        └────────┬────────┘            └────────────┬──┘
                 │                                  │
┌────────────────▼──────────────────────────────────▼────────┐
│      CAMADA 2: MÓDULOS DE NEGÓCIO (Isolados)              │
│  src/modules/                                              │
│  ├── operacional/                                          │
│  │   ├── catalogo/    → Gestão de catálogo (produtos)    │
│  │   └── estoque/     → Gestão de estoque (movimentação) │
│  ├── gestao/          → Planejamento, relatórios          │
│  ├── comercial/       → Marketing, vendas                 │
│  ├── financeiro/      → Contas a receber/pagar            │
│  └── plataforma/      → Sistema core (Admin)              │
│                                                            │
│  Padrão: system/area/[nicho]/vertical/components          │
└────────────────┬──────────────────────────────────────────┘
                 │ REST API
                 ↓
┌────────────────────────────────────────────────────────────┐
│      CAMADA 3: INTEGRAÇÕES EXTERNAS                        │
│  src/integrations/                                         │
│  ├── evolution/       → WhatsApp API                      │
│  ├── n8n/             → Automação de workflows            │
│  └── supabase/        → Cliente Supabase                  │
└────────────────┬──────────────────────────────────────────┘
                 │ REST/WebSocket
                 ↓
┌────────────────────────────────────────────────────────────┐
│         BACKEND SERVICES (NestJS + Prisma)                │
│  backend/src/                                              │
│  ├── auth/            → JWT, RLS, Supabase Auth           │
│  ├── stock/           → Gestão de estoque (API)           │
│  ├── sales/           → Vendas e propostas (API)          │
│  ├── products/        → Catálogo (API)                    │
│  ├── customers/       → Clientes (API)                    │
│  ├── evolution/       → Integração Evolution              │
│  ├── n8n/             → Integração N8N                    │
│  └── chatwoot/        → Integração Chatwoot               │
└────────────────┬──────────────────────────────────────────┘
                 │ SQL/RLS
                 ↓
┌────────────────────────────────────────────────────────────┐
│    BANCO DE DADOS (PostgreSQL/Supabase)                   │
│  Multi-schema com RLS (Row-Level Security)                │
│  ├── auth.* → Usuários, sessões, MFA                      │
│  ├── core.* → Empresas, escopos, configurações            │
│  ├── mod_stock.* → Tabelas de estoque                     │
│  ├── mod_crm.* → Leads, clientes (se tiver)               │
│  └── ... (other modules)                                  │
│                                                            │
│  Padrão: Updateable Views (vw_mod_*) para abstração       │
└────────────────────────────────────────────────────────────┘
```

### 2.2 Fluxo de Dados (User Story)

```
Vendedor quer criar uma COTAÇÃO
└─ Acessa módulo comercial
   └─ Seleciona produtos do catálogo (React)
      └─ Chama GET /products (NestJS API)
         └─ Prisma executa SELECT sobre vw_mod_products
            └─ RLS filtra pela hub_company_id (segurança tenant)
               └─ Dados retornam ao frontend
                  └─ Form cria proposta (estado local Zustand)
                     └─ POST /sales/proposals (NestJS)
                        └─ Prisma INSERT + TRIGGER
                           └─ N8N dispara (webhook)
                              └─ Evolution envia WhatsApp ao cliente
```

---

## 3. Estrutura de Diretórios Detalhada

### 3.1 Frontend (`src/`)

```
src/
├── core/                                 [CAMADA 1: CORE]
│   ├── systems/
│   │   ├── auth/                         Sistema de autenticação
│   │   │   ├── AuthContext.tsx
│   │   │   └── useAuth.ts
│   │   ├── routing/                      Roteamento dinâmico
│   │   │   ├── routes.tsx
│   │   │   └── RouteGuard.tsx
│   │   ├── module-loader/                Carregamento de módulos
│   │   │   └── ModuleLoader.tsx
│   │   └── bootstrap/                    Inicialização app
│   │       └── App.tsx
│   │
│   ├── ui/
│   │   ├── library/                      59 componentes Shadcn/UI
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── table.tsx
│   │   │   └── ... (56 outros)
│   │   ├── design-tokens/                Sistema de design
│   │   │   ├── index.ts                  Variáveis CSS (--color-*)
│   │   │   ├── semantic-colors.ts        Cores semânticas
│   │   │   ├── hooks/useSemanticColor.ts
│   │   │   └── services/ThemeService.ts  Multi-tenant themes
│   │   ├── forms/                        Componentes de formulários
│   │   │   ├── FormField.tsx
│   │   │   ├── FormSelect.tsx
│   │   │   └── ...
│   │   ├── components/                   Componentes compartilhados
│   │   │   ├── modals/
│   │   │   ├── data-display/
│   │   │   └── navigation/
│   │   └── DynamicSidebar/               Sidebar dinâmica por módulos
│   │
│   ├── modules/                          Módulos de infraestrutura
│   │   ├── users/                        Gestão de usuários
│   │   ├── company-management/           Gestão de empresas
│   │   ├── settings-system/              Configurações
│   │   ├── page-system/                  Sistema de páginas
│   │   ├── kanban/                       Componentes Kanban
│   │   ├── documentation/                Documentação wiki
│   │   └── debug-control/                Ferramentas debug
│   │
│   ├── hooks/                            Hooks globais
│   │   ├── useCompanyScope.ts            [CRÍTICO] Multi-tenancy
│   │   ├── useAuth.ts                    Estado de autenticação
│   │   └── usePermissions.ts             Verificação de permissões
│   │
│   ├── lib/
│   │   ├── supabase.ts                   Cliente Supabase tipado
│   │   ├── utils/
│   │   └── integrations/
│   │
│   ├── registry/                         Type definitions
│   │   └── ModuleRegistry.ts             Registro de módulos
│   │
│   ├── types/                            Tipos globais
│   │   ├── index.ts
│   │   └── domain.ts
│   │
│   ├── constants/                        Constantes globais
│   │   ├── routes.ts
│   │   └── defaults.ts
│   │
│   └── docs/                             Docs do CORE
│       └── ARCHITECTURE.md
│
├── modules/                              [CAMADA 2: NEGÓCIO]
│   ├── _meta/
│   │   └── shared/                       Componentes reutilizáveis
│   │       ├── UnifiedClientDetailsModal/
│   │       └── ... (outros shared)
│   │
│   ├── __template__/                     Template para novos módulos
│   │   ├── config/settings.config.tsx
│   │   ├── pages/
│   │   └── components/
│   │
│   ├── operacional/                      [MÓDULO 1]
│   │   ├── catalogo/                     Gestão de catálogo
│   │   │   ├── nicho/
│   │   │   │   └── madereira/            Catálogo para madeira
│   │   │   │       ├── components/
│   │   │   │       │   ├── CategoryManager.tsx
│   │   │   │       │   ├── DimensionSchemaDesigner.tsx
│   │   │   │       │   ├── MaterialsManager.tsx
│   │   │   │       │   └── ShapesManager.tsx
│   │   │   │       └── pages/
│   │   │   │           └── CatalogPage.tsx
│   │   │   └── config/settings.config.tsx
│   │   │
│   │   └── estoque/                      Gestão de estoque
│   │       ├── nicho/
│   │       │   └── madereira/            Estoque para madeira
│   │       │       ├── components/
│   │       │       │   ├── StockEntryForm.tsx
│   │       │       │   └── StockDashboard.tsx
│   │       │       └── pages/
│   │       └── config/settings.config.tsx
│   │
│   ├── gestao/                           [MÓDULO 2]
│   │   ├── gestao/
│   │   │   └── nicho/
│   │   │       └── madereira/
│   │   │           └── planejamento/     Planejamento
│   │   │               ├── components/
│   │   │               └── pages/Planejamento.tsx
│   │   └── config/settings.config.tsx
│   │
│   ├── comercial/                        [MÓDULO 3]
│   │   ├── marketing/
│   │   │   └── nicho/
│   │   │       └── madereira/
│   │   │           ├── components/
│   │   │           │   ├── CampaignManager.tsx
│   │   │           │   ├── CreativeManager.tsx
│   │   │           │   └── AdPerformanceModal.tsx
│   │   │           └── pages/
│   │   └── config/settings.config.tsx
│   │
│   ├── comercial_base/                   [MÓDULO 3B]
│   │   └── config/settings.config.tsx
│   │
│   ├── financeiro/                       [MÓDULO 4]
│   │   └── config/settings.config.tsx
│   │
│   ├── plataforma/                       [MÓDULO 5]
│   │   └── config/settings.config.tsx
│   │
│   └── automations/                      [MÓDULO 6]
│       └── config/settings.config.tsx
│
├── integrations/                         [CAMADA 3: EXTERNAS]
│   ├── evolution/
│   │   ├── hooks/useEvolutionAPI.ts
│   │   ├── services/EvolutionService.ts
│   │   ├── types/
│   │   └── pages/InstancePage.tsx
│   │
│   ├── n8n/
│   │   └── services/N8NService.ts
│   │
│   ├── supabase/
│   │   └── SupabaseClient.ts
│   │
│   └── zapier/                          (opcional)
│       └── services/ZapierService.ts
│
├── app/
│   ├── router.tsx                        Roteador principal
│   └── App.tsx                           Componente root
│
└── main.tsx                              Entry point (Vite)
```

### 3.2 Backend (`backend/`)

```
backend/
├── src/
│   ├── main.ts                           Bootstrap NestJS
│   │
│   ├── app.module.ts                     Módulo raiz
│   ├── app.service.ts
│   ├── app.controller.ts
│   │
│   ├── auth/                             [MÓDULO AUTH]
│   │   ├── auth.module.ts
│   │   ├── supabase.strategy.ts          Passport strategy
│   │   ├── jwt-auth.guard.ts
│   │   └── ...
│   │
│   ├── stock/                            [MÓDULO STOCK]
│   │   ├── stock.module.ts
│   │   ├── stock.service.ts
│   │   ├── stock.controller.ts
│   │   ├── entities/stock.entity.ts
│   │   ├── dto/
│   │   │   ├── create-stock.dto.ts
│   │   │   ├── create-stock-movement.dto.ts
│   │   │   └── ...
│   │   └── validation/
│   │       └── catalog-validation.service.ts
│   │
│   ├── sales/                            [MÓDULO SALES]
│   │   ├── sales.module.ts
│   │   ├── sales.service.ts
│   │   ├── sales.controller.ts
│   │   ├── dto/
│   │   │   ├── create-sale.dto.ts
│   │   │   ├── create-proposal.dto.ts
│   │   │   └── ...
│   │   └── entities/sale.entity.ts
│   │
│   ├── products/                         [MÓDULO PRODUCTS]
│   │   ├── products.module.ts
│   │   ├── products.service.ts
│   │   ├── products.controller.ts
│   │   ├── domain/
│   │   │   ├── product.entity.ts         Entidade base
│   │   │   ├── dimensional-product.entity.ts
│   │   │   ├── unitary-product.entity.ts
│   │   │   ├── product.factory.ts
│   │   │   ├── product.mapper.ts
│   │   │   └── value-objects/
│   │   │       ├── dimensions.vo.ts
│   │   │       └── money.vo.ts
│   │   ├── dto/
│   │   │   ├── create-product.dto.ts
│   │   │   └── ...
│   │   └── entities/product.entity.ts
│   │
│   ├── customers/                        [MÓDULO CUSTOMERS]
│   │   ├── customers.module.ts
│   │   ├── customers.service.ts
│   │   ├── customers.controller.ts
│   │   └── dto/
│   │       ├── create-customer.dto.ts
│   │       └── ...
│   │
│   ├── evolution/                        [MÓDULO EVOLUTION]
│   │   ├── evolution.module.ts
│   │   ├── evolution.service.ts
│   │   ├── evolution.controller.ts
│   │   ├── evolution.webhook.controller.ts
│   │   ├── guards/evolution-webhook.guard.ts
│   │   ├── dto/
│   │   │   ├── create-instance.dto.ts
│   │   │   └── webhook-payload.dto.ts
│   │   └── ...
│   │
│   ├── n8n/                              [MÓDULO N8N]
│   │   ├── n8n.module.ts
│   │   ├── n8n.service.ts
│   │   └── ...
│   │
│   ├── chatwoot/                         [MÓDULO CHATWOOT]
│   │   ├── chatwoot.module.ts
│   │   ├── chatwoot.service.ts
│   │   └── ...
│   │
│   ├── health/                           [MÓDULO HEALTH]
│   │   ├── health.module.ts
│   │   ├── health.controller.ts
│   │   └── ...
│   │
│   ├── prisma/                           [SERVIÇO PRISMA]
│   │   ├── prisma.module.ts
│   │   └── prisma.service.ts
│   │
│   ├── common/
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts
│   │   ├── decorators/
│   │   │   └── user-payload.decorator.ts
│   │   ├── config/
│   │   │   ├── winston.config.ts          Logging
│   │   │   └── env.validation.ts          Validação de env
│   │   └── domain/
│   │       └── tenant-aware.entity.ts     Base para entidades
│   │
│   └── ...
│
├── prisma/
│   ├── schema.prisma                     [CRÍTICO] Esquema Prisma
│   │   - Modelo de dados
│   │   - 16 schemas (auth, core, mod_*)
│   │   - Relações entre entidades
│   │
│   └── migrations/
│       ├── 20250220000001_add_supplier_id.sql
│       └── ... (outras migrations)
│
├── test/
│   ├── jest-e2e.json
│   └── ... (testes E2E)
│
├── package.json                          Dependências backend
├── tsconfig.json
└── nest-cli.json
```

### 3.3 Banco de Dados (`backend/prisma/schema.prisma`)

```sql
-- 16 SCHEMAS no PostgreSQL/Supabase
auth              -- Autenticação (Supabase Auth)
core              -- Dados centrais (empresas, escopos, usuários)
extensions        -- Extensões PostgreSQL
graphql           -- (não usado atualmente)
mod_attendance    -- Módulo Frequência
mod_comercial     -- Módulo Comercial
mod_crm           -- Módulo CRM
mod_finance       -- Módulo Financeiro
mod_rh            -- Módulo Recursos Humanos
mod_stock         -- Módulo Estoque [ATIVO]
mod_supply        -- Módulo Suprimentos
pg_stat_statements -- Performance monitoring
pgsodium          -- Encryption
pgtap             -- Testing
public            -- Schema público
realtime          -- Supabase Realtime
storage           -- Supabase Storage
vault             -- Secrets

-- TABELAS PRINCIPAIS (exemplo: mod_stock)
model StockMovement {
  id                UUID     @id @default(dbgenerated("gen_random_uuid()"))
  hub_company_id    UUID     @db.Uuid  [TENANT]
  scope_set_id      UUID     @db.Uuid  [SCOPE]

  product_id        UUID     @db.Uuid
  quantity          Decimal  @db.Numeric(10, 2)
  movement_type     String   -- IN, OUT, ADJUSTMENT

  created_at        DateTime @default(now()) @db.Timestamptz(6)
  created_by        UUID     @db.Uuid

  @@index([hub_company_id])
  @@schema("mod_stock")
}

-- PADRÃO: Todas as tabelas têm
-- - hub_company_id (para tenant isolation)
-- - scope_set_id (para escopo fino)
-- - RLS policies (para segurança)
```

---

## 4. Padrões Arquiteturais

### 4.1 Hierarquia de Dependências (Permitidas)

```
✅ PERMITIDAS:
modules/ → core/        (módulos importam core)
integrations/ → core/   (integrações importam core)
integrations/ → modules/ (integrações importam módulos)

❌ BLOQUEADAS:
core/ → modules/        (NUNCA! Core deve ser portável)
core/ → integrations/   (NUNCA! Core deve ser portável)
```

### 4.2 Multi-Tenancy Pattern

```typescript
// 1. SEMPRE usar useCompanyScope para obter tenant atual
const { companyId, scopeSetId } = useCompanyScope()

// 2. SEMPRE filtrar queries com empresa
const leads = await supabase
  .from('vw_mod_crm_leads')
  .select('*')
  .eq('hub_company_id', companyId)  // ← OBRIGATÓRIO

// 3. SEMPRE incluir RLS policies no banco
CREATE POLICY company_isolation ON mod_crm_leads
  USING (hub_company_id = auth.jwt() -> 'hub_company_id'::text::uuid)
```

### 4.3 Padrão de Módulo (Backend - NestJS)

```typescript
// 1. Module
@Module({
  imports: [PrismaModule],
  controllers: [StockController],
  providers: [StockService, StockValidationService],
  exports: [StockService], // Exporta se outros módulos precisam
})
export class StockModule {}

// 2. Service (Lógica de negócio)
@Injectable()
export class StockService {
  constructor(private prisma: PrismaService) {}

  async createMovement(dto: CreateStockMovementDto) {
    // Validação, transformação, persitência
  }
}

// 3. Controller (HTTP routes)
@Controller('stock')
export class StockController {
  constructor(private stockService: StockService) {}

  @Post('movements')
  async createMovement(@Body() dto: CreateStockMovementDto) {
    return this.stockService.createMovement(dto)
  }
}

// 4. DTO (Validação de entrada)
export class CreateStockMovementDto {
  @IsNumber()
  quantity: number

  @IsEnum(MovementType)
  movement_type: MovementType
  // ... mais fields
}
```

### 4.4 Padrão de Componente (Frontend - React)

```typescript
// 1. Component
interface Props {
  productId: string
  onClose: () => void
}

export function ProductDetailsModal({ productId, onClose }: Props) {
  // Hooks
  const { companyId } = useCompanyScope()
  const { data: product } = useQuery(
    ['product', productId],
    () => fetchProduct(productId, companyId)
  )

  // Render
  return (
    <Modal open onClose={onClose}>
      <h2>{product.name}</h2>
      {/* ... conteúdo */}
    </Modal>
  )
}

// 2. Custom Hook (reutilizável)
function useProductDetails(productId: string) {
  const { companyId } = useCompanyScope()
  return useQuery(
    ['product', productId, companyId],
    () => fetchProduct(productId, companyId)
  )
}
```

---

## 5. Integrações Externas

### 5.1 Evolution API (WhatsApp)

```
FLUXO:
1. Usuário cria proposta no módulo comercial
   └─ POST /sales/proposals
2. Backend dispara webhook N8N
   └─ N8N chama Evolution API
3. Evolution envia mensagem WhatsApp
   └─ Cliente recebe notificação

DADOS:
- Instance ID: Identificador da instância Evolution
- Webhook URL: Supabase Edge Function ou backend direct
- Webhook Guard: JWT validation para segurança
```

### 5.2 N8N (Automação)

```
FLUXO:
1. Webhook (entrada de estoque, nova venda)
   └─ Backend dispara POST /n8n/webhook
2. N8N executa workflow customizado
   └─ Pode chamar Evolution, Zapier, BD
3. Resultado retorna ao backend (opcional)

CASOS DE USO:
- Envio de WhatsApp em eventos
- Atualização de planilhas externas
- Notificações em tempo real
- Processamento de arquivos
```

### 5.3 Supabase (Backend BaaS)

```
COMPONENTES USADOS:
1. Auth        → Autenticação (JWT, MFA)
2. Database    → PostgreSQL com RLS
3. Realtime    → WebSocket para atualizações live
4. Storage     → Arquivos (PDFs, imagens)
5. Edge Func.  → Funções serverless (optional)

SEGURANÇA:
- RLS policies por tenant
- JWT contém company_id
- Environment secrets no .env
```

---

## 6. Stack Tecnológico Completo

### Frontend
```yaml
Framework:         React 19.2.0
Build:            Vite 5.4.19
Language:         TypeScript 5.8.3
Styling:          TailwindCSS 3.4.17
UI Components:    Shadcn/UI (59 componentes)
State Management: Zustand 5.0.9
Forms:            React Hook Form 7.61.1
Data Fetching:    TanStack Query 5.83.0
Routing:          React Router 6.30.1
HTTP Client:      Axios 1.12.2
Charts:           Recharts 2.15.4
Rich Text:        TipTap 3.14.0
PDF Export:       react-pdf, pdf-lib
QR Code:          qrcode.react 4.2.0
Drag & Drop:      dnd-kit, react-beautiful-dnd
Toasts:           Sonner 1.7.4
Modals:           Radix UI Dialog
```

### Backend
```yaml
Framework:        NestJS 11.0.1
Language:         TypeScript 5.7.3
ORM:              Prisma 5.22.0
Database:         PostgreSQL 14+ (Supabase)
Auth:             Passport.js + JWT
Validation:       class-validator 0.14.3
Logging:          Winston 3.19.0
HTTP Client:      Axios 1.13.4
API Docs:         Swagger/OpenAPI 11.2.5
Testing:          Jest 30.0.0
```

### DevOps & Tools
```yaml
Version Control:  Git + GitHub
Container:        Docker
CI/CD:           GitHub Actions (inferido)
Package Manager:  npm (ambos frontend e backend)
Linting:         ESLint + Prettier
Type Checking:   TypeScript strict mode
Testing:         Jest
```

---

## 7. Fluxos de Dados Críticos

### 7.1 Fluxo: "Vendedor cria Cotação"

```
┌──────────────┐
│ Vendedor     │ Acessa módulo comercial/vendas
└──────┬───────┘
       │ 1. useCompanyScope() → companyId
       ├─ 2. GET /products (TanStack Query)
       │
┌──────▼──────────────────────────┐
│ Backend: GET /products           │
│ - Prisma query com RLS           │
│ - Filtra por hub_company_id      │
│ - Retorna apenas produtos tenant │
└──────┬──────────────────────────┘
       │ 3. Dados em Zustand
       │
┌──────▼──────────────┐
│ Usuário seleciona   │
│ produtos para cota  │
└──────┬──────────────┘
       │ 4. POST /sales/proposals + {items}
       │
┌──────▼────────────────────────────────┐
│ Backend: CREATE proposal               │
│ - Validate products (CatalogValidation)│
│ - Insert into mod_sales.proposals      │
│ - RLS garante isolamento tenant        │
│ - TRIGGER: Dispara webhook N8N        │
└──────┬────────────────────────────────┘
       │ 5. N8N webhook
       │
┌──────▼────────────────────────────────┐
│ N8N automação                          │
│ - Busca dados cliente de CRM           │
│ - Formata mensagem                     │
│ - Chama Evolution API                  │
└──────┬────────────────────────────────┘
       │ 6. Evolution API
       │
┌──────▼────────────────────────────────┐
│ WhatsApp                               │
│ Cliente recebe mensagem com cotação    │
└────────────────────────────────────────┘
```

### 7.2 Fluxo: "Admin gerencia Catálogo"

```
┌──────────────────────────┐
│ Admin abre Catalog Page  │
└──────────┬───────────────┘
           │
┌──────────▼──────────────────────────────────┐
│ React Component (CategoryManager)            │
│ - useCompanyScope() para validação          │
│ - useQuery fetch categorias                 │
│ - Zustand para estado local de edição       │
└──────────┬──────────────────────────────────┘
           │ GET /products/categories
           │
┌──────────▼──────────────────────────────────┐
│ NestJS ProductsService                      │
│ - Prisma query mod_products.categories      │
│ - RLS garante tenant isolation              │
│ - Retorna {id, name, dimensions, materials}│
└──────────┬──────────────────────────────────┘
           │
┌──────────▼──────────────────────────────────┐
│ Frontend renderiza CategoryManager           │
│ - Form para editar categoria                │
│ - Dimension Designer (visual schema editor) │
│ - Materials list com drag-drop              │
└──────────┬──────────────────────────────────┘
           │ Admin edita
           │
┌──────────▼──────────────────────────────────┐
│ POST /products/categories/{id}              │
│ - UpdateCategoryDto com validações          │
│ - class-validator verifica formato          │
│ - Prisma UPDATE com RLS                     │
│ - Responde sucesso/erro                     │
└──────────┬──────────────────────────────────┘
           │
┌──────────▼──────────────────────────────────┐
│ Frontend (TanStack Query)                   │
│ - Query invalidation → re-fetch              │
│ - UI atualiza com novos dados               │
│ - Toast de sucesso                          │
└──────────────────────────────────────────────┘
```

---

## 8. Decisões Arquiteturais Justificadas

| Decisão | Por que? | Trade-off |
|---------|---------|-----------|
| **Monorepo** | Uma única verdade para frontend + backend | Repo único, deploy coordenado |
| **React + TypeScript** | Type safety, DX melhor, comunidade ativa | Bundle size maior |
| **NestJS** | Arquitetura modular, injeção dep., decoradores | Curva aprendizado |
| **Prisma** | Query builder type-safe, migrations auto | Vendor lock-in leve |
| **Supabase** | PostgreSQL gerenciado, Auth built-in, RLS | Vendor lock-in, pricing |
| **Zustand** | Simples, performance, sem boilerplate | Menos debugging tools |
| **TanStack Query** | Caching automático, estado servidor | Outra dependência |
| **Shadcn/UI** | Componentes acessíveis, customizáveis | Requer manual setup |
| **Multi-Schema DB** | Isolamento por módulo, RLS by company | Complexidade queries |

---

## 9. Conclusão Fase 1

**RESUMO:**

- ✅ Arquitetura de 3 camadas bem definida
- ✅ Stack moderno e maduro (React 19, NestJS 11)
- ✅ Multi-tenancy desde a raiz (RLS + company scope)
- ✅ Integrações externas (Evolution, N8N, Supabase)
- ⚠️ Complexidade crescente (16 schemas, 7 módulos)
- ⚠️ Oportunidades de consolidação (componentes duplicados)

**PRÓXIMA FASE:** @data-engineer para auditoria de BD (Fase 2)

---

**Documento:** system-architecture.md
**Versão:** 1.0
**Status:** ✅ COMPLETO
**Data:** 20/02/2026

