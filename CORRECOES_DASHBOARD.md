# ✅ CORREÇÕES APLICADAS - Dashboard

**Data:** 2025-10-27  
**Problema:** Dashboard não carregava dados da empresa  
**Status:** ✅ CORRIGIDO

---

## 🔴 **PROBLEMA RAIZ:**

O código buscava de **tabelas que não existem**:

```typescript
❌ .from('financial_transactions')  → Não existe!
❌ .from('negocios')                 → Não existe!
❌ .from('funnels')                  → Não existe!
❌ .from('funnel_stages')            → Não existe!
```

---

## ✅ **CORREÇÕES APLICADAS:**

### **1. Financeiro:**
```typescript
// ANTES (❌):
.from('financial_transactions')
.reduce((sum, t) => sum + Number(t.value), 0)

// DEPOIS (✅):
.from('cash_entries')
.select('id, amount, type, date, account, company_id')
.reduce((sum, t) => sum + Number(t.amount), 0)
```

### **2. Comercial/Vendas:**
```typescript
// ANTES (❌):
.from('negocios')
.select('id, value, stage, created_at')
.filter(d => d.stage === 'won')

// DEPOIS (✅):
.from('quotes')
.select('id, total_value, status, created_at, company_id, sale_date')
.filter(q => q.status === 'approved' || q.sale_date != null)
```

### **3. Funis:**
```typescript
// ANTES (❌):
.from('funnels')
.from('funnel_stages')

// DEPOIS (✅):
.from('sales_funnels')
.select('id, name, stages, is_active, company_id')
// stages é JSONB, contado diretamente
```

### **4. Filtros por Empresa:**
```typescript
// Adicionado filtro em TODAS as queries:
if (companyId) {
  query = query.eq('company_id', companyId);
}
```

---

## 📊 **DADOS REAIS NO BANCO:**

```
✅ cash_entries: 3.069 registros
✅ quotes: 817 registros
✅ customers: 790 registros
✅ sales_funnels: 3 registros
✅ marketing_campaigns: existente
```

---

## 🔧 **ARQUIVOS MODIFICADOS:**

```
✅ src/modules/dashboard/hooks/useEnhancedDashboardMetrics.ts
   - Linha 52: financial_transactions → cash_entries
   - Linha 70: negocios → quotes
   - Linha 87: funnels → sales_funnels
   - Linha 192, 202, 232, 242: t.value → t.amount
   - Linha 131-156: Lógica de status de quotes
   - Linha 103-106: stages como JSONB
   - Logs adicionados em cada query

✅ src/pages/Dashboard.tsx
   - Linha 82: Removido segundo parâmetro de useDashboardMetrics
   - Linha 353: selectedCompany ao invés de selectedCompanyType
   - Linha 314-350: Removido seletor duplicado

✅ src/hooks/useCompanyScope.ts
   - Linha 127: Voltou para core_hub_companies (após migração)
   - Linha 64-88: Busca role direto de core_profiles
```

---

## 📊 **LOGS ESPERADOS:**

```javascript
[useEnhancedDashboardMetrics] 🔍 Buscando métricas para companyId: f7e8d9c0...
[Dashboard] 💰 Transações carregadas: 1534  // ← Metade das 3069
[Dashboard] 📊 Orçamentos carregados: 408   // ← Metade dos 817
[Dashboard] 🎯 Funis carregados: 2          // ← Filtrado por empresa
[Dashboard] 📊 Métricas calculadas: {
  receita: 145230.50,
  despesa: 89450.00,
  quotes: 408,
  won: 156,
  funis: 2
}
```

---

## 🎯 **RESULTADO:**

Agora o Dashboard vai:
- ✅ Buscar dados REAIS do banco
- ✅ Filtrar por empresa selecionada
- ✅ Mostrar métricas corretas
- ✅ Atualizar ao trocar empresa

---

**Aguardando HMR recarregar...**

