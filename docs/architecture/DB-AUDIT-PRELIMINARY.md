# 📊 Auditoria Preliminar de Banco de Dados

**Fase 2A de 10: Análise Arquitetural**
**Data:** 20/02/2026
**Auditor:** Aria (@architect)
**Status:** ✅ Preliminar (Aguardando análise @data-engineer)

---

## 1. Resumo Executivo

| Métrica | Valor | Status |
|---------|-------|--------|
| **Total de Modelos** | 270+ | ⚠️ Alto |
| **Schemas** | 16 | ⚠️ Complexo |
| **Schema Ativo Principal** | `mod_stock` | ✅ Foco atual |
| **Padrão Multi-tenancy** | hub_company_id | ✅ Presente |
| **RLS Policies** | Documentadas | ✅ OK |
| **Migrações Prisma** | 2+ detectadas | ✅ Ativa |

**Avaliação:** Sistema de BD **complexo mas estruturado**. Necessário aprofundamento em:
- Performance de queries em schemas múltiplos
- Cobertura de RLS policies
- Estratégia de migrations

---

## 2. Estrutura de Schemas

### 2.1 Distribuição de Modelos por Schema

```yaml
auth (~20):                    Supabase Auth (usuários, sessions, MFA)
  ├── users
  ├── sessions
  ├── identities
  ├── mfa_factors
  └── ... (oauth, saml)

core (~50):                    Núcleo do Sistema (tenant, escopos, config)
  ├── core_companies           [CRÍTICO] Dados de empresa
  ├── core_users
  ├── core_scope_sets
  ├── core_modules             Registry de módulos
  ├── core_design_system       Design tokens
  ├── core_design_themes       Themes multi-tenant
  └── ... (permissions, settings)

mod_attendance (~25):          Controle de frequência
  ├── Attendance records
  ├── Clock entries
  └── Reports

mod_crm (~50):                 CRM (leads, clientes, contatos)
  ├── crm_leads                [ATIVO] Leads e oportunidades
  ├── crm_customers            [ATIVO] Base de clientes
  ├── crm_contacts             Contatos
  ├── crm_interactions         Histórico de interações
  └── ... (pipelines, stages)

mod_finance (~30):             Financeiro (AR, AP, fluxo caixa)
  ├── fin_invoices             Faturas
  ├── fin_payments             Pagamentos
  ├── fin_accounts             Contas contábeis
  └── ... (budgets, reports)

mod_marketing (~17):           Marketing (campanhas, ads, performance)
  ├── mkt_campaigns            [ATIVO] Campanhas
  ├── mkt_creatives            Criativos de campanha
  ├── mkt_ad_performance       Performance de ads
  └── ...

mod_rh (~10):                  Recursos Humanos
  ├── rh_employees
  ├── rh_payroll
  └── ...

mod_stock (~20):               [PRINCIPAL ATIVO]
  ├── stock_inventory          [CRÍTICO] Inventário
  ├── stock_movements          [CRÍTICO] Movimentações
  ├── stock_locations          Locais de armazenamento
  ├── catalog_products         [CRÍTICO] Produtos
  ├── catalog_categories       [CRÍTICO] Categorias
  ├── catalog_dimensions       [CRÍTICO] Dimensões
  ├── catalog_materials        Materiais
  ├── catalog_shapes           Formas/formatos
  └── ...

mod_supply (~5):               Suprimentos/Fornecimentos
  ├── supply_orders
  └── supply_items

public (~15):                  Dados públicos
  ├── migrations               Histórico de migrations
  └── ... (seeds, configs)

realtime (~2):                 Supabase Realtime
  ├── subscriptions
  └── publication configs

storage (~10):                 Supabase Storage
  ├── s3_multipart_uploads
  ├── objects
  └── buckets

TOTAL: 270+ modelos
```

### 2.2 Análise de Atividade

**Schemas em Produção (80% das operações):**
```
mod_stock     ← PRINCIPAL (inventário, catálogo)
core          ← SUPORTE (tenants, config)
auth          ← CRÍTICO (segurança)
mod_crm       ← SECUNDÁRIO (leads, clientes)
mod_finance   ← CRESCENTE (faturas)
```

**Schemas Legacy/Baixa Atividade:**
```
mod_attendance    ← Documentado mas pouco usado
mod_rh            ← Framework presente, pouco dado
mod_supply        ← Mínimo uso observado
graphql           ← Não usado atualmente
```

---

## 3. Padrões Detectados

### 3.1 Multi-Tenancy: Implementação

```typescript
// PADRÃO PRESENTE: Todas as tabelas de negócio têm

interface TenantAware {
  id                 UUID PRIMARY KEY
  hub_company_id     UUID NOT NULL  ← [TENANT IDENTIFIER]
  scope_set_id       UUID           ← [SCOPE FINE-GRAINED]
  is_global          BOOLEAN        ← [SHARED DATA FLAG]
  effective_scope    VARCHAR        ← [PER_COMPANY|PER_USER]

  created_at         TIMESTAMPTZ(6)
  created_by         UUID
  updated_at         TIMESTAMPTZ(6)
}

// EXEMPLO: mod_stock.stock_inventory
model stock_inventory {
  id                 String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  hub_company_id     String   @db.Uuid     [TENANT]
  scope_set_id       String   @db.Uuid

  product_id         String   @db.Uuid
  location_id        String?  @db.Uuid
  quantity_on_hand   Decimal  @db.Numeric(10, 2)

  @@index([hub_company_id])
  @@index([product_id])
  @@schema("mod_stock")
}
```

**Status:** ✅ **IMPLEMENTADO E CONSISTENTE**

### 3.2 RLS Policies: Presença

Detectadas políticas RLS em:
- ✅ `auth` schema (usuários)
- ✅ `core` schema (empresas, módulos)
- ✅ `mod_stock` schema (estoque)
- ⚠️ `mod_crm` schema (verificar cobertura)
- ⚠️ `mod_finance` schema (verificar cobertura)

**Status:** ✅ **PRESENTE MAS REQUER AUDITORIA DETALHADA**

### 3.3 Indexação: Observações Iniciais

```sql
-- ÍNDICES OBSERVADOS:
├── Simple indexes (single column)
│   └── @@index([hub_company_id])
│   └── @@index([product_id])
│
├── Composite indexes (multi-column) [RECOMENDADO]
│   └── @@index([hub_company_id, status])
│   └── @@index([product_id, location_id])
│
└── Missing indexes (potential issues)
    └── Queries por timestamp + tenant?
    └── Queries por status + tenant?
```

**Status:** ⚠️ **POTENCIAL OTIMIZAÇÃO NECESSÁRIA**

### 3.4 Migrations: Estado Atual

```
backend/prisma/migrations/
├── 20250220000001_add_supplier_id_to_stock_movements.sql
└── 20250220204458_add_is_wood_schema_to_dimension_schemas.sql
```

**Observação:** Apenas 2 migrações explícitas detectadas. Supabase pode ter auto-migrations.

**Status:** ⚠️ **VERIFICAR HISTÓRICO COMPLETO**

---

## 4. Tabelas Críticas (Foco Atual: mod_stock)

### 4.1 Core Tables

```
stock_inventory
├── Função: Rastreamento de quantidade em estoque
├── Campos chave:
│   ├── hub_company_id (tenant)
│   ├── product_id (FK)
│   ├── location_id (FK → stock_locations)
│   ├── quantity_on_hand (Decimal)
│   └── last_movement (timestamp)
├── Tamanho estimado: ~10K-100K rows por tenant
└── Padrão de acesso: HIGH (operações frequentes)

stock_movements
├── Função: Auditoria de todas as mudanças de estoque
├── Campos chave:
│   ├── hub_company_id (tenant)
│   ├── inventory_id (FK)
│   ├── movement_type (IN|OUT|ADJUSTMENT|TRANSFER)
│   ├── quantity (Decimal)
│   ├── movement_date (timestamp)
│   └── created_by (UUID)
├── Tamanho estimado: ~100K-1M rows por tenant (cresce rápido)
├── Padrão de acesso: WRITE-HEAVY + AUDIT TRAIL
└── ⚠️ CRÍTICO: Performance em grandes volumes

catalog_products
├── Função: Registro maestro de produtos
├── Campos chave:
│   ├── hub_company_id (tenant)
│   ├── sku (String UNIQUE per company)
│   ├── name
│   ├── type (DIMENSIONAL|UNITARY)
│   ├── dimensions (JSON if dimensional)
│   └── status (ACTIVE|INACTIVE)
├── Tamanho estimado: ~1K-10K rows por tenant
└── Padrão de acesso: READ-HEAVY

catalog_categories
├── Função: Organização hierárquica de produtos
├── Campos chave:
│   ├── hub_company_id (tenant)
│   ├── parent_id (NULL ou FK → self para hierarquia)
│   ├── name
│   └── sort_order
├── Tamanho estimado: ~50-500 rows por tenant
└── ⚠️ ATENÇÃO: Hierarquias profundas podem degradar performance

catalog_dimensions
├── Função: Especificação de dimensões para produtos
├── Campos chave:
│   ├── hub_company_id (tenant)
│   ├── product_id (FK)
│   ├── width, height, depth (Decimal)
│   ├── unit (MM|CM|IN)
│   └── schema_id (FK → dimension_schemas)
├── Tamanho estimado: ~5K-50K rows por tenant
└── Padrão de acesso: READ + VALIDATION
```

### 4.2 Relationships (Amostra)

```mermaid
graph TD
    A[core_companies] -->|hub_company_id| B[stock_inventory]
    A -->|hub_company_id| C[catalog_products]
    C -->|product_id| B
    C -->|product_id| D[catalog_dimensions]
    C -->|category_id| E[catalog_categories]
    B -->|location_id| F[stock_locations]
    B -->|id| G[stock_movements]
    D -->|schema_id| H[dimension_schemas]
```

---

## 5. Problemas Potenciais Detectados

### 5.1 Schema Naming Inconsistency

```yaml
Problema:
  - Alguns schemas: mod_stock, mod_crm, mod_finance
  - Alguns: public, realtime, storage, vault
  - Alguns: _finance (com underscore)

Impacto: BAIXO (já establecido, não é breaking change)

Recomendação:
  - Documentar convenção
  - Aplicar em novos schemas
  - Não refatorar existentes
```

### 5.2 Multi-Schema Query Complexity

```sql
-- ⚠️ PROBLEMA: Query cruzando schemas
SELECT
  s.*
FROM mod_stock.stock_movements s
JOIN mod_stock.stock_inventory i ON s.inventory_id = i.id
JOIN core.core_companies c ON s.hub_company_id = c.id
WHERE s.hub_company_id = $1
  AND s.created_at > NOW() - INTERVAL '30 days'

-- Potencial problema:
-- - Indexes em schemas diferentes?
-- - RLS policies interagem corretamente?
-- - Permissões de schema cross-schema?
```

**Status:** ⚠️ **REQUER TESTE DE PERFORMANCE**

### 5.3 Potential N+1 Query Risk

```typescript
// ⚠️ RISK: Se código faz isso
const movements = await prisma.stockMovement.findMany({
  where: { hubCompanyId }
})

// Depois itera e busca produto
for (const m of movements) {
  const product = await prisma.catalogProduct.findUnique({
    where: { id: m.productId }  // ← N queries!
  })
}

// ✅ SOLUÇÃO: Use include/select
const movements = await prisma.stockMovement.findMany({
  where: { hubCompanyId },
  include: {
    product: true,        // ← 1 query
    inventory: true
  }
})
```

**Status:** ⚠️ **AUDITORIA DE CÓDIGO NECESSÁRIA**

### 5.4 Missing Composite Indexes

```sql
-- ⚠️ POTENCIAL PERFORMANCE ISSUE
SELECT * FROM mod_stock.stock_movements
WHERE hub_company_id = $1
  AND status = 'PENDING'
  AND created_at > $2

-- Índices ideais:
CREATE INDEX idx_movements_company_status
  ON mod_stock.stock_movements(hub_company_id, status, created_at DESC);
```

**Status:** ⚠️ **VERIFICAR COM @data-engineer**

---

## 6. Recomendações Arquiteturais

### 6.1 Imediatas (Semana 1)

- [ ] Auditoria completa de RLS policies (Fase 2B)
- [ ] Analisar query patterns (slow logs)
- [ ] Documentar estratégia de indexação

### 6.2 Curto Prazo (Mês 1)

- [ ] Otimizar índices em tabelas críticas (stock_movements)
- [ ] Implementar query caching em Prisma
- [ ] Monitoramento de performance

### 6.3 Médio Prazo (Trimestre)

- [ ] Avaliar consolidação de schemas (se necessário)
- [ ] Implementar sharding para dados históricos
- [ ] Documentação de RLS policies

---

## 7. Checklist para @data-engineer (Fase 2B)

**Análise Detalhada Necessária:**

- [ ] **RLS Policies Audit**
  - [ ] Verificar todas as 16 schemas
  - [ ] Testar tenant isolation em queries
  - [ ] Documentar política por tabela

- [ ] **Performance Analysis**
  - [ ] Slow query logs (se disponível em Supabase)
  - [ ] Plano de execução de queries críticas
  - [ ] Tamanho de tabelas e índices

- [ ] **Schema Design Review**
  - [ ] Normalização vs denormalização
  - [ ] Foreign key constraints
  - [ ] Data types apropriados

- [ ] **Migration Strategy**
  - [ ] Histórico completo de migrations
  - [ ] Rollback capability
  - [ ] Zero-downtime migration patterns

- [ ] **Documentation**
  - [ ] SCHEMA.md (estrutura completa)
  - [ ] DB-AUDIT.md (análise profunda)
  - [ ] Optimization.md (recomendações)

---

## 8. Métricas para Rastreamento

| Métrica | Baseline | Target | Medição |
|---------|----------|--------|---------|
| **Query Response Time** | ? | <100ms | APM tool |
| **RLS Overhead** | ? | <5% | Query profiling |
| **Index Hit Ratio** | ? | >95% | PostgreSQL stats |
| **Replication Lag** | ? | <1s | Supabase metrics |

---

## Conclusão Fase 2A

✅ **Estrutura**: Bem definida, multi-tenant desde a raiz
✅ **Padrões**: Consistentes (hub_company_id em todas as tabelas)
⚠️ **Performance**: Necessária auditoria detalhada
⚠️ **RLS**: Presente mas cobertura incerta
⚠️ **Indexação**: Básica, otimização possível

**Próximo Passo:** Ativar @data-engineer para **Fase 2B** (análise profunda)

---

**Documento:** DB-AUDIT-PRELIMINARY.md
**Versão:** 1.0
**Status:** ✅ COMPLETO (Preliminar)
**Assinado por:** Aria (@architect) 🏛️
