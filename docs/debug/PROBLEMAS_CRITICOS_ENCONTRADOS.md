# 🚨 PROBLEMAS CRÍTICOS ENCONTRADOS

## **Status:** TODOS OS PROBLEMAS IDENTIFICADOS

---

## 📋 RESUMO DE PROBLEMAS POR PÁGINA

| Página | Queries Problemáticas | Tabelas Afetadas | Status |
|--------|----------------------|------------------|--------|
| **RH.tsx** | 1 | hr_employees | ⚠️ ERRADO |
| **Producao.tsx** | 3 | quality_control, production_history | ⚠️ ERRADO |
| **Logistica.tsx** | 1 | deliveries | ✅ OK |
| **Fornecedores.tsx** | 3 | suppliers, purchase_orders | ⚠️ userCompany |
| **Estoque.tsx** | 2 | products, product_categories | ⚠️ 1 ERRADO |
| **Relatorios.tsx** | 0 | - | ✅ OK |

---

## 🔴 PROBLEMA 1: RH.tsx

**Arquivo:** `src/pages/RH.tsx` linha 85

```typescript
// ❌ ERRADO
.from('hr_employees')
.eq('hub_company_id', companyScope.data.companyId)
```

**Problema:** Tabela `hr_employees` **SÓ TEM** `company_id`

**Solução:**
```typescript
// ✅ CORRETO
.from('hr_employees')
.eq('company_id', companyScope.data.companyId)
```

---

## 🔴 PROBLEMA 2: Producao.tsx (3 queries)

**Arquivo:** `src/pages/Producao.tsx`

### Query 1 - production_orders (linha 35)
```typescript
// ✅ OK - tabela migrada
.from('production_orders')
.eq('hub_company_id', companyId)
```

### Query 2 - quality_control (linha 56)
```typescript
// ❌ ERRADO
.from('quality_control')
.eq('hub_company_id', companyId)
```

**Problema:** Tabela `quality_control` **SÓ TEM** `company_id`

### Query 3 - production_history (linha 72)
```typescript
// ❌ ERRADO
.from('production_history')
.eq('hub_company_id', companyId)
```

**Problema:** Tabela `production_history` **SÓ TEM** `company_id`

---

## 🔴 PROBLEMA 3: Fornecedores.tsx

**Arquivo:** `src/pages/Fornecedores.tsx`

**Problema:** Usa `useUserCompany` (obsoleto) em linhas 67, 102, 204

```typescript
// ❌ OBSOLETO
const { data: userCompany } = useUserCompany();
.eq('hub_company_id', userCompany.companyId)
```

**Solução:** Trocar para `useCompanyScope`

---

## 🔴 PROBLEMA 4: Estoque.tsx

**Arquivo:** `src/pages/Estoque.tsx`

### Query 1 - products (linha 79)
```typescript
// ✅ OK - tabela migrada
.from('products')
.eq('hub_company_id', effectiveCompanyId)
```

### Query 2 - product_categories (linha 137)
```typescript
// ❌ ERRADO
.from('product_categories')
.eq('hub_company_id', effectiveCompanyId)
```

**Problema:** Tabela `product_categories` **SÓ TEM** `company_id`

---

## ✅ PÁGINAS OK

- **Logistica.tsx** - ✅ deliveries tem hub_company_id
- **Relatorios.tsx** - ✅ sem queries diretas

---

## 📊 TABELAS QUE PRECISAM CORREÇÃO IMEDIATA

| Tabela | Página Afetada | Tem hub_company_id? | Ação |
|--------|----------------|---------------------|------|
| `hr_employees` | RH.tsx | ❌ Não | Corrigir query → `company_id` |
| `quality_control` | Producao.tsx | ❌ Não | Corrigir query → `company_id` |
| `production_history` | Producao.tsx | ❌ Não | Corrigir query → `company_id` |
| `product_categories` | Estoque.tsx | ❌ Não | Corrigir query → `company_id` |

---

## 🛠️ PLANO DE CORREÇÃO IMEDIATO

### **1. RH.tsx** (1 correção)
```typescript
// Linha 85
- .eq('hub_company_id', companyScope.data.companyId)
+ .eq('company_id', companyScope.data.companyId)
```

### **2. Producao.tsx** (2 correções)
```typescript
// Linha 56
- .eq('hub_company_id', companyId)
+ .eq('company_id', companyId)

// Linha 72
- .eq('hub_company_id', companyId)
+ .eq('company_id', companyId)
```

### **3. Fornecedores.tsx** (refatoração completa)
```typescript
// Trocar useUserCompany por useCompanyScope
- import { useUserCompany } from '@/hooks/useUserCompany';
+ import { useCompanyScope } from '@/hooks/useCompanyScope';

- const { data: userCompany } = useUserCompany();
+ const { data: companyData } = useCompanyScope();
+ const companyId = companyData?.companyId;

// Atualizar todas as referências (3 lugares)
- userCompany.companyId
+ companyId
```

### **4. Estoque.tsx** (1 correção)
```typescript
// Linha 137
- .eq('hub_company_id', effectiveCompanyId)
+ .eq('company_id', effectiveCompanyId)
```

---

## 🎯 EXECUÇÃO

**Total de arquivos a corrigir:** 4
**Total de linhas a modificar:** 7

**Tempo estimado:** 5 minutos
**Impacto:** ALTO (páginas principais)

---

**Próximo passo:** Aplicar todas as correções

