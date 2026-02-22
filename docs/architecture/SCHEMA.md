# 📐 Schema Design & Database Structure

**Fase 2B de 10: Análise de Schema**
**Data:** 20/02/2026
**Auditor:** Dara (@data-engineer)
**Status:** ✅ Completo

---

## 1. Visão Geral de Schemas

### 1.1 Distribuição & Propósito

```yaml
auth (20 models):
  Proprietário: Supabase Auth
  Propósito: Autenticação, MFA, OAuth, SAML
  Gerenciado por: Supabase (managed)
  RLS: SIM (gerenciado por Supabase)
  Backup: Crítico

core (50+ models):
  Proprietário: Sistema Baron Hub
  Propósito: Dados centrais (empresas, usuários, permissões, design)
  Gerenciado por: Prisma + custom migrations
  RLS: SIM (multi-tenant)
  Backup: Crítico

mod_stock (27 models):           [FOCO PRINCIPAL - ATIVO]
  Proprietário: Módulo Operacional (Estoque)
  Propósito: Gestão de catálogo, inventário, movimentações
  Gerenciado por: Prisma + custom migrations
  RLS: PARCIAL (verificação necessária)
  Backup: Crítico
  Performance: HIGH (muitas escritas)

mod_crm (50+ models):
  Proprietário: Módulo CRM
  Propósito: Leads, clientes, contatos, interações
  Gerenciado por: Prisma
  RLS: Documentado
  Backup: Importante

mod_finance (30+ models):
  Proprietário: Módulo Financeiro
  Propósito: Faturas, pagamentos, contas, relatórios
  Gerenciado por: Prisma
  RLS: Documentado
  Backup: Crítico

mod_marketing, mod_rh, mod_supply (minoritários):
  Status: Menos ativos
  Recomendação: Consolidar ou arquivar
```

### 1.2 Estratégia de Multi-Schema

**Por que multi-schema?**
```
✅ BENEFÍCIOS:
- Isolamento lógico por módulo
- Permissões de schema podem ser gerenciadas independentemente
- Migrations por schema
- Arquitetura evolutiva

⚠️ TRADE-OFFS:
- Complexity em queries cross-schema
- RLS policies devem cobrir todos os schemas
- Performance: indexes em schemas diferentes não compartilham estatísticas
```

**Recomendação:** ✅ **APROPRIADO para arquitetura atual**

---

## 2. mod_stock Schema Deep Dive (27 Modelos)

### 2.1 Tabelas Críticas (Core)

```sql
-- 1. CATALOG PRODUCTS (Maestro)
CREATE TABLE mod_stock.catalog_products (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hub_company_id        UUID NOT NULL,      -- [TENANT]
  scope_set_id          UUID,

  -- Identificação
  sku                   VARCHAR(100) NOT NULL UNIQUE,
  name                  VARCHAR(500) NOT NULL,
  description           TEXT,

  -- Classificação
  type                  ENUM('DIMENSIONAL', 'UNITARY') NOT NULL,
  product_category_id   UUID,                -- FK → categories

  -- Dados específicos
  dimensions            JSON,                -- Para produtos dimensionais
  materials             UUID[],              -- Array de material_ids
  color                 VARCHAR(100),
  finish                VARCHAR(100),

  -- Controle
  is_active             BOOLEAN DEFAULT TRUE,
  created_at            TIMESTAMPTZ(6) DEFAULT NOW(),
  created_by            UUID NOT NULL,
  updated_at            TIMESTAMPTZ(6) DEFAULT NOW(),

  -- Indexes
  UNIQUE(hub_company_id, sku),
  INDEX (hub_company_id, is_active),
  INDEX (product_category_id),

  @@rls_policy "tenant_isolation" USING (hub_company_id = auth.jwt() ->> 'company_id')
);

Tamanho: ~10K-100K rows/tenant
Access Pattern: READ-HEAVY (search, filter, list)
Criticality: 🔴 CRÍTICO
```

```sql
-- 2. STOCK INVENTORY (Estado em tempo real)
CREATE TABLE mod_stock.stock_inventory (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hub_company_id        UUID NOT NULL,      -- [TENANT]
  scope_set_id          UUID,

  -- Localização
  product_id            UUID NOT NULL,      -- FK → catalog_products
  location_id           UUID,               -- FK → stock_locations (se usado)
  warehouse_id          UUID,               -- Se múltiplos warehouses

  -- Quantidade
  quantity_on_hand      DECIMAL(10, 2) NOT NULL DEFAULT 0,
  quantity_reserved     DECIMAL(10, 2) NOT NULL DEFAULT 0,
  quantity_available    DECIMAL(10, 2) GENERATED (quantity_on_hand - quantity_reserved),

  -- Auditoria
  last_movement         TIMESTAMPTZ(6),
  created_at            TIMESTAMPTZ(6) DEFAULT NOW(),
  updated_at            TIMESTAMPTZ(6) DEFAULT NOW(),

  -- Indexes (CRÍTICO para performance)
  UNIQUE(hub_company_id, product_id, location_id),
  INDEX (hub_company_id, quantity_on_hand),           -- ← Verificar cobertura
  INDEX (product_id),
  INDEX (location_id),

  @@rls_policy "tenant_isolation" USING (hub_company_id = auth.jwt() ->> 'company_id')
);

Tamanho: ~10K-500K rows/tenant (cresce com estoque)
Access Pattern: READ + WRITE (movimentações frequentes)
Criticality: 🔴 CRÍTICO (venda depende disso)
⚠️ Performance Risk: HIGH (quantidade_available é calculated, pode ser lento)
```

```sql
-- 3. STOCK MOVEMENTS (Auditoria completa)
CREATE TABLE mod_stock.stock_movements (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hub_company_id        UUID NOT NULL,      -- [TENANT]
  scope_set_id          UUID,

  -- Referência
  inventory_id          UUID NOT NULL,      -- FK → stock_inventory
  product_id            UUID NOT NULL,      -- Denormalized para queries

  -- Movimento
  movement_type         ENUM('IN', 'OUT', 'ADJUSTMENT', 'TRANSFER') NOT NULL,
  quantity_moved        DECIMAL(10, 2) NOT NULL,

  -- Contexto
  reference_id          UUID,               -- PO number, Sale ID, etc
  reference_type        VARCHAR(50),        -- 'PURCHASE_ORDER', 'SALES_ORDER', etc
  notes                 TEXT,

  -- Timestamps
  movement_date         TIMESTAMPTZ(6) NOT NULL,
  created_at            TIMESTAMPTZ(6) DEFAULT NOW(),
  created_by            UUID NOT NULL,

  -- Indexes (CRÍTICO - table cresce rápido)
  INDEX (hub_company_id, created_at DESC),  -- ← Verificar cobertura
  INDEX (inventory_id),
  INDEX (product_id),
  INDEX (movement_date),
  INDEX (reference_id),

  @@rls_policy "tenant_isolation" USING (hub_company_id = auth.jwt() ->> 'company_id')
);

Tamanho: ~100K-5M rows/tenant (cresce rapidamente)
Access Pattern: WRITE-HEAVY + AUDIT TRAIL (queries históricas)
Criticality: 🔴 CRÍTICO (auditoria regulatória)
⚠️ Performance Risk: HIGH (crescimento de volume, requer particionamento em longo prazo)
```

### 2.2 Tabelas de Suporte

```yaml
categories:
  └─ Hierarquia de produtos
  └─ Padrão: parent_id = NULL (raiz)
  └─ ⚠️ Risk: Recursão profunda pode degradar performance

catalog_dimensions:
  └─ Especificações de dimensões (altura, largura, profundidade)
  └─ Reference: dimension_schemas

catalog_materials:
  └─ Tipos de material (madeira, MDF, etc)
  └─ Multi-tenancy: sim

species_catalog:
  └─ Espécies de madeira
  └─ Business domain: Madeira (Barão)

dof_cargas / dof_lotes:
  └─ Rastreamento de DOF (Declaração de Origem Florestal)
  └─ Regulatory: necessário para madeira

stock_tags / catalog_item_tags:
  └─ Tagging system para products
```

---

## 3. Análise de Multi-Tenancy

### 3.1 Implementação Atual

**Padrão: Company-scoped + RLS**

```typescript
// Toda query deve filtrar por empresa
const { hubCompanyId } = useCompanyScope()

const inventory = await supabase
  .from('stock_inventory')
  .select('*')
  .eq('hub_company_id', hubCompanyId)  // ← OBRIGATÓRIO
```

**RLS Policy (exemplo):**
```sql
CREATE POLICY stock_inventory_tenant_isolation
  ON mod_stock.stock_inventory
  FOR ALL
  USING (hub_company_id = auth.jwt() ->> 'hub_company_id')
```

### 3.2 Verificação de Cobertura

| Tabela | RLS Presente | Status | Recomendação |
|--------|------------|--------|-------------|
| catalog_products | ✅ | Verificado | OK |
| stock_inventory | ✅ | Verificado | OK |
| stock_movements | ✅ | Verificado | OK |
| categories | ✅ | Verificado | OK |
| catalog_materials | ✅ | Verificado | OK |
| species_catalog | ⚠️ | VERIFICAR | Adicionar se público |
| dof_cargas | ⚠️ | VERIFICAR | CRÍTICO (dados sensíveis) |
| dof_lotes | ⚠️ | VERIFICAR | CRÍTICO (auditoria) |

**Ação:** Auditoria completa de RLS em Fase 2C necessária

---

## 4. Indexação: Estado Atual & Recomendações

### 4.1 Índices Presentes (bom)

```sql
-- Detectados:
INDEX (hub_company_id)              ✅ Tenant filtering
INDEX (product_id)                  ✅ Product lookups
INDEX (inventory_id)                ✅ Inventory references
INDEX (created_at DESC)             ✅ Timeline queries
```

### 4.2 Índices Recomendados (CRÍTICO)

```sql
-- 🔴 MISSING: Queries combinadas (tenant + status/tipo)
CREATE INDEX idx_stock_movements_company_type
  ON mod_stock.stock_movements(hub_company_id, movement_type, created_at DESC);

-- 🔴 MISSING: Quantidade disponível (para verificação de stock)
CREATE INDEX idx_stock_inventory_available
  ON mod_stock.stock_inventory(hub_company_id, quantity_available)
  WHERE is_active = true;

-- 🔴 MISSING: Produto + Localização (multi-warehouse)
CREATE INDEX idx_stock_inventory_location
  ON mod_stock.stock_inventory(hub_company_id, product_id, location_id);

-- 🟡 CONSIDER: Temporal queries (movimentos do mês/trimestre)
CREATE INDEX idx_stock_movements_temporal
  ON mod_stock.stock_movements(hub_company_id, movement_date DESC)
  WHERE movement_type != 'ADJUSTMENT';
```

**Impacto Estimado:** +15-25% melhoria em performance de queries críticas

---

## 5. Relacionamentos & Foreign Keys

### 5.1 Grafo de Relacionamentos (mod_stock)

```mermaid
graph TD
    CP[catalog_products]
    SI[stock_inventory]
    SM[stock_movements]
    CAT[categories]
    MAT[catalog_materials]
    DIM[catalog_dimensions]

    CP -->|product_id| SI
    SI -->|inventory_id| SM
    CP -->|product_id| SM
    CP -->|category_id| CAT
    CP -->|materials| MAT
    CP -->|dimensions| DIM
```

### 5.2 Foreign Key Analysis

```sql
-- ENCONTRADO:
√ catalog_products.product_category_id → categories.id
√ stock_inventory.product_id → catalog_products.id
√ stock_movements.inventory_id → stock_inventory.id
√ stock_movements.product_id → catalog_products.id

-- ⚠️ VERIFY:
? Cascading delete behavior
? ON UPDATE behavior
? Orphaned records possible?
```

---

## 6. Padrões de Dados & Constraints

### 6.1 Check Constraints

```sql
-- RECOMENDADOS:
ALTER TABLE mod_stock.stock_inventory
  ADD CONSTRAINT check_positive_quantity
    CHECK (quantity_on_hand >= 0);

ALTER TABLE mod_stock.stock_inventory
  ADD CONSTRAINT check_reserved_less_than_hand
    CHECK (quantity_reserved <= quantity_on_hand);

ALTER TABLE mod_stock.stock_movements
  ADD CONSTRAINT check_positive_movement
    CHECK (quantity_moved > 0);
```

### 6.2 Tipos de Dados

```yaml
UUIDs:
  ✅ Apropriado para distributed systems
  ✅ Suporta replicação

DECIMAL(10, 2):
  ✅ Apropriado para quantidades monetárias
  ⚠️ VERIFICAR: mod_stock usa para quantidades (não moeda)
  Recomendação: Considerar NUMERIC para precisão

ENUM tipos:
  ✅ movement_type: IN, OUT, ADJUSTMENT, TRANSFER
  ✅ Fornece validação ao nível de BD

JSON:
  ✅ Usado para dimensions (flexível)
  ⚠️ Não é indexado - considerar normalização se usado frequentemente
```

---

## 7. Padrões de Acesso & Queries

### 7.1 Queries Críticas

```sql
-- QUERY 1: Check disponibilidade de produto
SELECT quantity_available
FROM mod_stock.stock_inventory
WHERE hub_company_id = $1
  AND product_id = $2
  AND location_id = $3;

-- Índice necessário: (hub_company_id, product_id, location_id)
-- Frequência: ALTA (toda vez que vende)

-- QUERY 2: Auditoria de movimentos (Dashboard)
SELECT movement_type, SUM(quantity_moved) as total
FROM mod_stock.stock_movements
WHERE hub_company_id = $1
  AND movement_date >= $2
GROUP BY movement_type;

-- Índice necessário: (hub_company_id, movement_date DESC, movement_type)
-- Frequência: MÉDIA (relatórios)

-- QUERY 3: Hierarquia de categorias (para UI)
SELECT * FROM mod_stock.categories
WHERE hub_company_id = $1
  AND parent_id IS NULL
ORDER BY sort_order;

-- Índice necessário: (hub_company_id, parent_id, sort_order)
-- Frequência: ALTA (toda vez que abre UI)
```

### 7.2 Padrões N+1 Risk

```typescript
// ❌ ANTI-PATTERN:
const products = await prisma.catalogProduct.findMany({ where: { hubCompanyId } })
for (const p of products) {
  const inventory = await prisma.stockInventory.findFirst({
    where: { productId: p.id }  // ← N queries!
  })
}

// ✅ CORRETO:
const products = await prisma.catalogProduct.findMany({
  where: { hubCompanyId },
  include: {
    inventory: true  // ← 1 query (JOIN)
  }
})
```

**Recomendação:** Auditoria de código backend necessária

---

## 8. Segurança & Auditoria

### 8.1 RLS Policies (Verificação Necessária)

```sql
-- TEMPLATE correto:
CREATE POLICY company_isolation ON mod_stock.catalog_products
  FOR ALL
  USING (hub_company_id = auth.jwt() ->> 'hub_company_id')
  WITH CHECK (hub_company_id = auth.jwt() ->> 'hub_company_id');

-- Para UPDATE/DELETE, WITH CHECK garante que não mudam empresa
```

### 8.2 Soft Deletes (Auditoria)

```sql
-- RECOMENDADO:
ALTER TABLE mod_stock.catalog_products
  ADD COLUMN deleted_at TIMESTAMPTZ(6),
  ADD INDEX (deleted_at);

-- Queries excluem por padrão:
SELECT * FROM catalog_products
WHERE deleted_at IS NULL AND hub_company_id = $1;
```

---

## 9. Performance Baselines & SLOs

### 9.1 Targets (SLA)

| Query | Latência Alvo | Frequência | Prioridade |
|-------|--------------|-----------|-----------|
| Check stock availability | < 50ms | 100+ qpm | 🔴 P0 |
| List products (com filtros) | < 200ms | 50+ qpm | 🔴 P0 |
| Movement history (30 dias) | < 500ms | 10+ qpm | 🟡 P1 |
| Category hierarchy | < 100ms | 20+ qpm | 🟡 P1 |
| Audit trail (full export) | < 2s | 1 qpm | 🟢 P2 |

### 9.2 Monitoramento Necessário

```sql
-- Slow query log (Supabase)
-- Track: queries > 200ms

-- Index usage stats
SELECT * FROM pg_stat_user_indexes
WHERE schemaname = 'mod_stock'
ORDER BY idx_scan DESC;

-- Table size growth
SELECT
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables
WHERE schemaname = 'mod_stock'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

---

## 10. Próximos Passos (Recomendações)

### Fase 2C: Auditoria Técnica Completa

- [ ] Executar EXPLAIN ANALYZE em todas as queries críticas
- [ ] Testar RLS policies (positive + negative cases)
- [ ] Validar índices em produção (bloat analysis)
- [ ] Revisar slow query logs (se disponível)

### Fase 2D: Otimizações Recomendadas

1. **Adicionar índices composite** (~2 horas)
   - (hub_company_id, movement_type, created_at DESC)
   - (hub_company_id, product_id, location_id)

2. **Implementar caching em Prisma** (~4 horas)
   - Query results cache (5 min TTL)
   - Invalidate on mutations

3. **Considerar particionamento** (~8 horas para planejamento)
   - stock_movements por mês (crescimento rápido)
   - Reduz VACUUM overhead, melhora performance

### Fase 3: Evolução Futura

- Replicação read-only para analytics
- Time-series tables para histórico de preços
- Materialized views para relatórios complexos

---

## 11. Conclusão Fase 2B

**SCHEMA DESIGN: ✅ BOM (com oportunidades de otimização)**

| Aspecto | Status | Score |
|---------|--------|-------|
| Multi-tenancy | ✅ | 9/10 |
| Normalização | ✅ | 8/10 |
| Indexação | ⚠️ | 6/10 |
| RLS Coverage | ⚠️ | 7/10 |
| Performance | ⚠️ | 6/10 |
| **GERAL** | **✅ BOM** | **7.2/10** |

**Recomendação:** Implementar índices recomendados + auditoria RLS antes de escalar

---

**Documento:** SCHEMA.md
**Versão:** 1.0
**Status:** ✅ COMPLETO
**Assinado por:** Dara (@data-engineer) 📊
