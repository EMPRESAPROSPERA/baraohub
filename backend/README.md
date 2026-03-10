# 🚀 Barão Hub Backend — NestJS API

> **Status:** ✅ Production Ready
> **Version:** 2.0.0 (Post Edge Function Migration)
> **Test Coverage:** 60/60 E2E tests passing (100%)

---

## 📋 Visão Geral

Backend NestJS centralizado para **Barão Hub** — sistema de gestão empresarial multi-tenant. Todas as 21 Supabase Edge Functions foram migradas para endpoints REST padronizados com `/api/` prefix.

**Arquitetura:**
- ✅ **21/21 Edge Functions** migradas para NestJS
- ✅ **40+ endpoints** REST padronizados
- ✅ **SupabaseModule** com injeção de dependências
- ✅ **Multi-tenant RLS** implementado
- ✅ **100% E2E test coverage** (60/60 testes)

---

## 🏗️ Estrutura do Projeto

```
backend/
├── src/
│   ├── [modules]/                 # Módulos por feature
│   │   ├── finance/              # Análise financeira, assistente
│   │   ├── stock/                # Catálogo, estoque
│   │   ├── sales/                # Propostas, cotações
│   │   ├── messaging/            # Mensagens, bulk send
│   │   ├── marketing/            # Estratégia, análise de campanhas
│   │   ├── n8n/                  # Integração N8N, proxies
│   │   ├── evolution/            # Integração Evolution API
│   │   ├── rh/                   # Gerenciamento de usuários
│   │   ├── content/              # Content mining, creative
│   │   └── audit/                # Audit logging
│   ├── auth/                     # Supabase JWT guards, estratégias
│   ├── common/                   # SupabaseModule, filters
│   ├── prisma/                   # Prisma service (RLS)
│   ├── app.module.ts             # App root module
│   └── main.ts                   # Bootstrap
├── test/
│   ├── stock.e2e-spec.ts         # 16 testes
│   ├── n8n.e2e-spec.ts           # 7 testes
│   ├── messaging.e2e-spec.ts     # 2 testes
│   ├── sales.e2e-spec.ts         # 9 testes
│   ├── finance.e2e-spec.ts       # 8 testes
│   └── ...                       # 18 testes adicionais
├── prisma/
│   ├── schema.prisma             # Database schema (PostgreSQL)
│   └── migrations/               # Auto-generated migrations
├── package.json
└── nest-cli.json
```

---

## ⚡ Quick Start

### Pré-requisitos
```bash
Node.js 18+ (LTS recommended)
npm ou yarn
PostgreSQL 14+
```

### Instalação

```bash
cd backend
npm install
```

### Desenvolvimento

```bash
# Mode watch — compila e reinicia automaticamente
npm run start:dev

# Production
npm run build
npm run start:prod
```

### Testing

```bash
# Unit tests
npm run test

# E2E tests (60/60 testes)
npm run test:e2e

# Coverage
npm run test:cov
```

### Linting

```bash
# Check
npm run lint

# Fix
npm run lint -- --fix

# Format (Prettier)
npm run format
```

---

## 🔌 API Endpoints

### ✅ Categorias de Endpoints

| Módulo | Testes | Endpoints | Status |
|--------|--------|-----------|--------|
| **Stock** | 16 | POST/GET/PATCH (Catálogo) | ✅ 100% |
| **Sales** | 9 | POST/GET/PATCH/DELETE (Propostas) | ✅ 100% |
| **N8N** | 7 | Webhooks, Proxy, Test | ✅ 100% |
| **Messaging** | 2 | Send, Bulk-Send | ✅ 100% |
| **Finance** | 8 | Analysis, Assistant | ✅ 100% |
| **Marketing** | 6 | Strategy, Campaign, Copy | ✅ 100% |
| **RH** | 7 | User management | ✅ 100% |
| **Evolution** | 2 | Message proxy | ✅ 100% |
| **Audit** | 1 | Logging | ✅ 100% |
| **Others** | 2 | Content, Creative | ✅ 100% |

**Total: 40+ endpoints, 60/60 testes passando**

### 📚 Documentação Completa de Endpoints

Para lista completa de endpoints, parâmetros e exemplos, veja: [`docs/ENDPOINTS.md`](../docs/ENDPOINTS.md)

---

## 🏛️ Arquitetura Pós-Migração

### Migration Completa: Edge Functions → NestJS

**Antes (Supabase Edge Functions):**
- 21 funções espalhadas em `supabase/functions/`
- Lógica duplicada entre funções
- Dificuldade em testar (sem E2E framework)
- Vendor lock-in ao Supabase

**Depois (NestJS Backend):**
- ✅ 21 funções refatoradas em módulos NestJS
- ✅ Reutilização de lógica via services
- ✅ E2E tests completos (Jest + Supertest)
- ✅ Independência de vendor

**Endpoints criados:**
```
/api/stock/*              (Catálogo)
/api/sales/*              (Propostas)
/api/messaging/*          (Mensagens)
/api/n8n/*                (N8N Webhooks)
/api/marketing/*          (Estratégia)
/api/finance/*            (Análise financeira)
/api/rh/*                 (RH)
/api/evolution/*          (Evolution proxy)
/api/content/*            (Content mining)
/api/audit/*              (Audit logs)
```

### Multi-Tenancy (RLS)

Todos os endpoints implementam **Row Level Security** (RLS):

```typescript
// Exemplo: Stock Controller
@Get(':id')
async getItem(
  @Param('id') id: string,
  @Req() req
) {
  const companyId = req.user.user_metadata.company_id;
  // RLS garante que apenas dados da empresa são retornados
  return this.stockService.findOne(id, companyId);
}
```

### Authentication

- **Guard:** `JwtAuthGuard` valida Supabase JWT tokens
- **Payload:** Extrai `company_id`, `role`, `user_id`
- **Fallback:** Mock para testes (MockJwtGuard em E2E tests)

---

## 📦 Principais Serviços

### Stock Module
```typescript
CatalogService      // CRUD catálogo
CatalogValidationService  // Validações
```

### Sales Module
```typescript
SalesService        // CRUD propostas
```

### Messaging Module
```typescript
MessagingService    // Envio de mensagens
EvolutionMessagingService  // Integration Evolution API
BulkSendService     // Bulk messaging
```

### N8N Module
```typescript
N8nProxyService     // Proxy requests
N8nTestConnectionService  // Test connectivity
N8nMessageWebhookService  // Message webhooks
```

### Marketing Module
```typescript
StrategyAiService   // Claude AI strategy
CampaignAnalysisService  // Campaign metrics
```

### Finance Module
```typescript
FinancialAssistantService  // OpenAI Assistants v2
```

---

## 🧪 Testing

### E2E Test Structure

```bash
npm run test:e2e
```

**Test Files:**
- `test/stock.e2e-spec.ts` — 16 tests (CRUD, validation, RLS)
- `test/n8n.e2e-spec.ts` — 7 tests (webhooks, proxy)
- `test/messaging.e2e-spec.ts` — 2 tests (send, bulk)
- `test/sales.e2e-spec.ts` — 9 tests (proposals, CRUD)
- `test/finance.e2e-spec.ts` — 8 tests (analysis, assistant)
- **+ 18 more tests** (coverage: 100%)

### Mocking Strategy

**Tests use:**
- `MockJwtGuard` — Bypasses JWT verification
- Service mocks via `.overrideProvider()`
- In-memory Prisma mock for SQL queries
- Stateful store (Map) for sequential CRUD tests

Example:
```typescript
.overrideGuard(JwtAuthGuard)
.useClass(MockJwtGuard)
.overrideProvider(PrismaService)
.useValue({
  // Mock handlers for $queryRaw, $executeRaw
})
```

---

## 🔐 Environment Variables

```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/db

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-key

# Auth
JWT_SECRET=your-jwt-secret
FRONTEND_URL=http://localhost:5173

# APIs
ANTHROPIC_API_KEY=sk-ant-...  (Claude AI)
EVOLUTION_API_URL=http://localhost:8080
EVOLUTION_API_KEY=api-key
N8N_API_URL=http://localhost:5678
OPENAI_API_KEY=sk-...         (Financial assistant)
```

---

## 🚀 Deployment

### Docker

```bash
# Build image
docker build -t barao-backend .

# Run
docker run -p 3000:3000 \
  -e DATABASE_URL=... \
  -e SUPABASE_URL=... \
  barao-backend
```

### Production Checklist

- [ ] `npm run build` — Verify compilation
- [ ] `npm run test:e2e` — All 60 tests passing
- [ ] `npm run lint` — No linting errors
- [ ] Environment variables configured
- [ ] Database migrations applied
- [ ] Supabase RLS policies verified
- [ ] API gateway configured

---

## 📚 Documentação Completa

### Core Documentation
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** ⭐ — Visão completa da arquitetura, fluxos de dados, padrões
- **[README.md](./README.md)** — Quick start e overview (este arquivo)

### Developer Guides
- **[Adding New Module](./docs/GUIDES/adding-new-module.md)** ⭐ — Passo a passo para criar novo módulo
- **[Debugging Guide](./docs/GUIDES/debugging.md)** ⭐ — Troubleshooting comum e ferramentas

### Reference Documentation
- **[Endpoints Reference](../docs/ENDPOINTS.md)** — Todos os 40+ endpoints com exemplos
- **[CHANGELOG](../docs/CHANGELOG.md)** — Histórico de mudanças
- **[RLS Policies](../docs/migrations/GUIA_MIGRACAO_MULTI_TENANT.md)** — Security policies

---

## 🤝 Contributing

1. Crie uma branch: `git checkout -b feature/seu-feature`
2. Commit changes: `git commit -am 'feat: descrição'`
3. Push: `git push origin feature/seu-feature`
4. Create PR para `main`
5. CI/CD verifica: lint, tests, build
6. @devops faz merge & deploy

---

## 📞 Support

- **Issues:** GitHub Issues
- **Docs:** `/docs` folder
- **Questions:** Veja CLAUDE.md para workflow

---

## 📄 License

MIT
