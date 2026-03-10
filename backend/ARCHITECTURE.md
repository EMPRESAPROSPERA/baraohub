# 🏛️ Barão Hub Backend — Architecture Guide

> **Visão completa da arquitetura NestJS, como módulos se conectam, fluxos de dados e padrões de design**

---

## 📐 Arquitetura de Camadas (3-Tier)

```
┌─────────────────────────────────────────────────┐
│          FRONTEND (React + TypeScript)          │
│   HTTP Requests com JWT + X-Hub-Company-ID      │
└────────────────────┬────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│        BACKEND (NestJS) — Este arquivo         │
│                                                 │
│  ┌─────────────────────────────────────────┐  │
│  │  Controllers (HTTP routes)              │  │
│  │  @Get, @Post, @Patch, @Delete          │  │
│  └────────────────┬────────────────────────┘  │
│                   │                            │
│  ┌────────────────▼────────────────────────┐  │
│  │  Guards & Interceptors                 │  │
│  │  JwtAuthGuard, CompanyScope validation │  │
│  └────────────────┬────────────────────────┘  │
│                   │                            │
│  ┌────────────────▼────────────────────────┐  │
│  │  Services (Business Logic)              │  │
│  │  Database queries, validations, RLS     │  │
│  └────────────────┬────────────────────────┘  │
│                   │                            │
│  ┌────────────────▼────────────────────────┐  │
│  │  Prisma Client (ORM)                    │  │
│  │  Type-safe queries, migrations          │  │
│  └────────────────┬────────────────────────┘  │
└────────────────────┼────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│        DATABASE (PostgreSQL/Supabase)           │
│  RLS policies enforce hub_company_id security   │
└─────────────────────────────────────────────────┘
```

---

## 🗂️ Estrutura de Diretórios

```
backend/src/
│
├── app.module.ts              # Root module — registra todos os módulos
├── main.ts                    # Bootstrap: cria NestFactory, ouve porta 3000
│
├── common/                    # ⭐ Camada compartilhada (COMPARTILHADA POR TODOS)
│   ├── supabase.module.ts     # Injeção Supabase (Supabase client singleton)
│   ├── config/
│   │   └── env.validation.ts  # Validação de env vars (Joi schema)
│   ├── filters/
│   │   └── exception.filter.ts   # Error handling global
│   └── interceptors/
│       ├── cache-control.interceptor.ts     # Headers HTTP
│       └── company-scope.interceptor.ts     # Multi-tenancy enforcement
│
├── auth/                      # ⭐ Autenticação & JWT
│   ├── auth.module.ts         # Registro do guard
│   ├── auth.controller.ts     # GET /auth/me, POST /auth/refresh-token
│   ├── auth.service.ts        # Validação JWT, extração user
│   ├── guards/
│   │   ├── jwt-auth.guard.ts  # Valida JWT token
│   │   └── supabase.strategy.ts  # Passport strategy
│   └── decorators/
│       └── user.decorator.ts  # @User() — extrai dados do request
│
├── prisma/                    # ⭐ ORM Central
│   ├── prisma.module.ts       # Fornece PrismaService
│   ├── prisma.service.ts      # Wrapper do Prisma Client
│   └── schema.prisma          # Data model (tables, fields, relations)
│
├── [FEATURE MODULES]/         # ⭐ Lógica de Negócio (Feature-based)
│   │
│   ├── stock/                 # Catálogo, estoque de produtos
│   │   ├── stock.module.ts
│   │   ├── controllers/
│   │   │   ├── catalog.controller.ts     # GET /stock/catalog/:id
│   │   │   └── stock.controller.ts       # GET /stock/items
│   │   ├── services/
│   │   │   ├── catalog.service.ts        # CRUD catálogo
│   │   │   └── validation.service.ts     # Validações
│   │   └── dto/
│   │       ├── create-catalog.dto.ts
│   │       └── update-catalog.dto.ts
│   │
│   ├── sales/                 # Propostas, cotações
│   │   ├── sales.module.ts
│   │   ├── sales.controller.ts          # POST /sales/quote
│   │   ├── sales.service.ts             # CRUD propostas
│   │   └── dto/
│   │
│   ├── finance/               # Análise financeira
│   │   ├── finance.module.ts
│   │   ├── controllers/
│   │   │   ├── accounts.controller.ts    # GET /finance/accounts
│   │   │   ├── analysis.controller.ts    # GET /finance/analysis
│   │   │   └── realtime.controller.ts    # GET /finance/realtime-stream (SSE)
│   │   ├── services/
│   │   │   ├── accounts.service.ts       # Contas a receber/pagar
│   │   │   ├── analysis.service.ts       # Cálculos financeiros
│   │   │   ├── financial-assistant.service.ts  # OpenAI integration
│   │   │   ├── chart-of-accounts.service.ts    # Plano de contas
│   │   │   └── cost-centers.service.ts         # Centros de custo
│   │   └── dto/
│   │
│   ├── customers/             # Clientes
│   │   ├── customers.module.ts
│   │   ├── customers.controller.ts
│   │   ├── customers.service.ts
│   │   └── dto/
│   │
│   ├── products/              # Produtos (catálogo centralizado)
│   │   ├── products.module.ts
│   │   ├── products.service.ts
│   │   └── dto/
│   │
│   ├── rh/                    # Recursos humanos
│   │   ├── rh.module.ts
│   │   ├── rh.controller.ts
│   │   ├── services/
│   │   │   ├── user-management.service.ts   # CRUD usuários
│   │   │   └── department.service.ts
│   │   └── dto/
│   │
│   ├── marketing/             # Marketing & análise de campanhas
│   │   ├── marketing.module.ts
│   │   ├── services/
│   │   │   ├── strategy.service.ts         # Claude AI strategy
│   │   │   └── campaign-analysis.service.ts # Métricas
│   │   └── dto/
│   │
│   ├── messaging/             # Envio de mensagens
│   │   ├── messaging.module.ts
│   │   ├── messaging.service.ts            # Envio SMS/Email
│   │   ├── bulk-send.service.ts            # Bulk operations
│   │   └── dto/
│   │
│   ├── n8n/                   # Integração N8N
│   │   ├── n8n.module.ts
│   │   ├── n8n.controller.ts
│   │   ├── services/
│   │   │   ├── proxy.service.ts            # Proxy requests
│   │   │   ├── test-connection.service.ts
│   │   │   └── message-webhook.service.ts
│   │   └── dto/
│   │
│   ├── evolution/             # Integração Evolution API (WhatsApp)
│   │   ├── evolution.module.ts
│   │   ├── evolution.controller.ts
│   │   ├── evolution.service.ts
│   │   └── dto/
│   │
│   ├── chatwoot/              # Integração Chatwoot (Customer Service)
│   │   ├── chatwoot.module.ts
│   │   ├── chatwoot.service.ts
│   │   └── dto/
│   │
│   ├── audit/                 # Audit logging
│   │   ├── audit.module.ts
│   │   ├── audit.service.ts                # Log all changes
│   │   └── dto/
│   │
│   ├── internal-management/   # Gestão interna (planejamento, partnerships)
│   │   ├── internal-management.module.ts
│   │   ├── services/
│   │   │   ├── planning.service.ts
│   │   │   └── partnerships.service.ts
│   │   └── dto/
│   │
│   ├── suppliers/             # Fornecedores
│   │   ├── suppliers.module.ts
│   │   ├── suppliers.service.ts
│   │   └── dto/
│   │
│   ├── companies/             # Gerenciamento de empresas (multi-tenant)
│   │   ├── companies.module.ts
│   │   ├── companies.controller.ts
│   │   ├── companies.service.ts
│   │   └── dto/
│   │
│   ├── crm/                   # CRM (leads, contacts)
│   │   ├── crm.module.ts
│   │   ├── crm.controller.ts
│   │   ├── services/
│   │   │   ├── leads.service.ts
│   │   │   └── contacts.service.ts
│   │   └── dto/
│   │
│   ├── health/                # Health check & monitoring
│   │   ├── health.module.ts
│   │   ├── health.controller.ts         # GET /health, /health/deep
│   │   └── health.service.ts
│   │
│   ├── migrations/            # Database migrations helper
│   │   ├── migrations.module.ts
│   │   ├── migrations.controller.ts
│   │   └── migrations.service.ts
│   │
│   └── [adicionar novos módulos aqui]
│
└── prisma/
    ├── schema.prisma          # ⭐ FONTE DE VERDADE para banco
    └── migrations/            # Auto-geradas (nunca editar manual)
```

---

## 🔄 Fluxo de uma Requisição HTTP

### Exemplo: `GET /api/v1/finance/accounts`

```
1️⃣ REQUISIÇÃO CHEGA
   └─ Client envia: GET /api/v1/finance/accounts
      Headers: Authorization: Bearer {JWT_TOKEN}
               X-Hub-Company-ID: {UUID}

2️⃣ GUARD: JwtAuthGuard (auth/)
   └─ Valida token com Supabase
   └─ Extrai user_metadata (company_id, role, user_id)
   └─ Injeta em req.user

3️⃣ INTERCEPTOR: CompanyScope (common/)
   └─ Valida que X-Hub-Company-ID match req.user.company_id
   └─ Bloqueia se não match (403 Forbidden)

4️⃣ CONTROLLER: FinanceController (finance/)
   @Get('accounts')
   async getAccounts(@Req() req) {
     // req.user.company_id está garantido aqui
     return this.accountsService.findAll(req.user.company_id);
   }

5️⃣ SERVICE: AccountsService (finance/services/)
   async findAll(companyId: UUID) {
     return this.prisma.bankAccount.findMany({
       where: { hub_company_id: companyId }  // ⭐ Filtra por tenant
     });
   }

6️⃣ PRISMA: ORM envia SQL para PostgreSQL
   SELECT * FROM bank_accounts
   WHERE hub_company_id = $1

7️⃣ RLS POLICY: PostgreSQL (Supabase)
   ├─ Valida novamente: usuário pode acessar essa company?
   └─ Retorna apenas rows da empresa do user

8️⃣ RESPOSTA VOLTA
   └─ Service retorna dados
   └─ Controller serializa JSON
   └─ NestJS envia 200 + JSON para client
```

---

## 🔐 Multi-Tenancy Architecture

### Camadas de Segurança:

```
Frontend:
├─ localStorage['currentCompanyId']  # User escolhe qual empresa
└─ api.interceptors injeta X-Hub-Company-ID

Backend:
├─ Guard: JwtAuthGuard valida token
├─ Interceptor: CompanyScope valida match
└─ Service: Filtra WHERE hub_company_id = ?

Database (Supabase):
└─ RLS Policy: Última linha de defesa
   CREATE POLICY "users_can_access_own_company"
   ON bank_accounts
   USING (hub_company_id = (SELECT company_id FROM auth.users))
```

### Arquivo de Dados: `prisma/schema.prisma`

Cada tabela tem:
```prisma
model BankAccount {
  id                String  @id @default(cuid())
  hub_company_id    String  @db.Uuid  // ⭐ Multi-tenancy
  scope_set_id      String  @db.Uuid  // ⭐ Scope filtering
  is_global         Boolean @default(false)
  effective_scope   String  @default("per_company")

  // ... outras colunas

  @@index([hub_company_id])  // ⭐ Critical for performance
  @@index([scope_set_id])
}
```

---

## 🧩 Como Módulos se Comunicam

### Padrão 1: Injeção de Dependência (Recomendado)

```typescript
// finance.module.ts
@Module({
  imports: [PrismaModule, CommonModule],  // ⭐ Importa módulos necessários
  controllers: [FinanceController],
  providers: [FinanceService, ChartOfAccountsService],
})
export class FinanceModule {}

// finance.service.ts
@Injectable()
export class FinanceService {
  constructor(
    private prisma: PrismaService,        // ⭐ Injectado
    private chartOfAccounts: ChartOfAccountsService  // ⭐ Injectado
  ) {}

  async analyze(companyId: UUID) {
    const accounts = await this.chartOfAccounts.findAll(companyId);
    // ... lógica
    return accounts;
  }
}
```

### Padrão 2: Supabase Direct Call (Para dados de outras empresas/públicos)

```typescript
// marketing.service.ts
@Injectable()
export class StrategyService {
  constructor(
    private supabase: SupabaseClient  // ⭐ Injectado de SupabaseModule
  ) {}

  async getPublicCompetitorData(competitorId: UUID) {
    const { data } = await this.supabase
      .from('public_competitors')
      .select('*')
      .eq('id', competitorId);
    return data;
  }
}
```

---

## ⚡ Performance Patterns

### 1. N+1 Query Prevention
```typescript
// ❌ RUIM: N+1 queries
async getOrders() {
  const orders = await this.prisma.order.findMany();
  for (const order of orders) {
    order.customer = await this.prisma.customer.findUnique(...);  // ⭐ Loop!
  }
  return orders;
}

// ✅ BOM: Single query com include
async getOrders() {
  return this.prisma.order.findMany({
    include: { customer: true }  // ⭐ JOIN em 1 query
  });
}
```

### 2. Caching (quando apropriado)
```typescript
@Injectable()
export class ChartOfAccountsService {
  private cache = new Map<string, ChartOfAccount[]>();

  async findAll(companyId: UUID, useCache = true) {
    const cacheKey = `coa_${companyId}`;

    if (useCache && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    const data = await this.prisma.chartOfAccount.findMany({
      where: { hub_company_id: companyId }
    });

    this.cache.set(cacheKey, data);
    return data;
  }
}
```

### 3. Pagination (para grandes datasets)
```typescript
@Get()
async list(
  @Query('page') page: number = 1,
  @Query('limit') limit: number = 20
) {
  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    this.prisma.order.findMany({
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' }
    }),
    this.prisma.order.count()
  ]);

  return {
    data,
    pagination: { page, limit, total }
  };
}
```

---

## 🧪 Testing Strategy

### Unit Tests (Services)
```bash
npm run test
# Testa serviços isolados com mocks
```

### E2E Tests (Full Stack)
```bash
npm run test:e2e
# Testa controller → service → database (mock)
```

### Mocking Strategy
```typescript
// test/fixtures/mock-prisma.ts
export const mockPrismaService = {
  bankAccount: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
  },
};

// test/stock.e2e-spec.ts
.overrideProvider(PrismaService)
.useValue(mockPrismaService)
```

---

## 🚀 Como Adicionar Nova Feature

### Passo 1: Criar estrutura do módulo
```bash
mkdir -p src/[feature]
touch src/[feature]/[feature].module.ts
touch src/[feature]/[feature].controller.ts
touch src/[feature]/[feature].service.ts
```

### Passo 2: Registrar no AppModule
```typescript
// app.module.ts
import { YourNewModule } from './[feature]/[feature].module';

@Module({
  imports: [
    // ... outros módulos
    YourNewModule,  // ⭐ Adicionar aqui
  ],
})
export class AppModule {}
```

### Passo 3: Implementar controller
```typescript
@Controller('api/v1/[feature]')
export class YourController {
  constructor(private service: YourService) {}

  @Get()
  async list(@Req() req) {
    return this.service.findAll(req.user.company_id);
  }
}
```

### Passo 4: Implementar service
```typescript
@Injectable()
export class YourService {
  constructor(private prisma: PrismaService) {}

  async findAll(companyId: UUID) {
    return this.prisma.[table].findMany({
      where: { hub_company_id: companyId }
    });
  }
}
```

**Veja: `docs/GUIDES/adding-new-module.md` para guia completo**

---

## 🔗 Dependências Aceitas (Cross-Module)

Apenas 3 dependências cross-module são aceitas (documentadas):

| De → Para | Razão | Exemplo |
|-----------|-------|---------|
| **RH → Auth** | Criar usuários | `CreateEmployeeUserService` |
| **Products → Stock** | Validar produtos | `CatalogValidationService` |
| **Evolution → Chatwoot** | Rotear mensagens | `ChatwootForwardingService` |

Todas as outras dependências devem ir via Prisma (database), não código.

---

## 📊 Environment Variables

```env
# Database (Prisma)
DATABASE_URL=postgresql://user:password@host:5432/db

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
JWT_SECRET=your-jwt-secret

# Frontend (CORS)
FRONTEND_URL=http://localhost:5173

# APIs Externas
ANTHROPIC_API_KEY=sk-ant-...       (Claude AI)
OPENAI_API_KEY=sk-...              (Financial Assistant)
EVOLUTION_API_URL=http://localhost:8080
EVOLUTION_API_KEY=your-api-key
CHATWOOT_API_URL=http://localhost:3000
CHATWOOT_API_KEY=your-api-key
N8N_API_URL=http://localhost:5678

# Server
PORT=3000
NODE_ENV=development|production
```

---

## 📚 Documentação Complementar

- **[Adding New Module Guide](./docs/GUIDES/adding-new-module.md)** — Passo a passo
- **[Debugging Guide](./docs/GUIDES/debugging.md)** — Troubleshooting comum
- **[Endpoints Reference](./docs/ENDPOINTS.md)** — API completa
- **[README.md](./README.md)** — Quick start

---

## 🎯 Key Takeaways

1. **Feature-based modules** — Cada feature é um módulo auto-contido
2. **Camada compartilhada** — `common/` e `auth/` são usados por todos
3. **Multi-tenancy** — `hub_company_id` em TODA requisição (Guard → Interceptor → Service → RLS)
4. **Type-safe** — Prisma garante tipos corretos em compile-time
5. **Testável** — Mocks fáceis via `.overrideProvider()`
6. **Escalável** — Novos módulos simplesmente adicionados ao AppModule

---

**Última atualização:** Março 2026
**Versão API:** v0.0.45+
**Status:** ✅ Production Ready
