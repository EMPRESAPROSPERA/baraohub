# ✅ CORREÇÃO APLICADA - QuotationModule (Móveis)

**Data:** 2025-01-31  
**Status:** ✅ CORRIGIDO

---

## 🔍 PROBLEMA IDENTIFICADO

O `QuotationModule.tsx` estava filtrando orçamentos por `hub_company_id` mesmo para superadmins, impedindo que vissem todos os orçamentos de móveis.

**Dados no banco:**
- ✅ **8 orçamentos de móveis** (`quote_type = 'furniture'`)
- ✅ Todos têm `hub_company_id` preenchido
- ✅ Todos pertencem à empresa `f7e8d9c0-1234-5678-9abc-def012345678` (Barão dos Móveis)

---

## 🔧 CORREÇÕES APLICADAS

### 1. **Detecção de Superadmin**
```typescript
const { data: companyData, isAdmin } = useCompanyScope();
const userCompany = companyData?.companyId;
const userRole = companyData?.role;
```

### 2. **Query Condicional**
```typescript
// Construir query base
let query = supabase
  .from(TABLES.ORCAMENTOS_PROPOSTAS)
  .select(`*, mod_comercial_clientes(*), mod_comercial_orcamentos_itens(*)`)
  .eq('quote_type', 'furniture');

// Aplicar filtro de empresa apenas se NÃO for superadmin
if (!isAdmin && userCompany) {
  query = query.eq('hub_company_id', userCompany);
} else {
  // Superadmin vê todos os orçamentos
}
```

### 3. **Enabled Ajustado**
```typescript
enabled: (!!userCompany || isAdmin === true) && companyData !== undefined
```
Permite execução para superadmins mesmo sem `userCompany`.

### 4. **Logs Detalhados Adicionados**
- Log de início da busca
- Log de detecção de superadmin
- Log de aplicação de filtro
- Log de resultado da query
- Log de erros (se houver)

---

## 📊 STATUS DOS MÓDULOS

| Módulo | Tipo | Orçamentos no Banco | Status |
|--------|------|---------------------|--------|
| **WoodQuotationModule** | Madeiras (`wood`) | 5 | ✅ Corrigido |
| **QuotationModule** | Móveis (`furniture`) | 8 | ✅ Corrigido |

---

## 🎯 PRÓXIMOS PASSOS

1. **Recarregue a página** (F5)
2. **Abra o Console** (F12 → Console)
3. **Verifique os logs** que começam com `[QuotationModule]`
4. **Confirme** se os 8 orçamentos aparecem

---

## 📋 LOGS ESPERADOS

```
[QuotationModule] 🔍 Buscando orçamentos de MÓVEIS
[QuotationModule] 👤 Usuário é superadmin? true
[QuotationModule] 📋 Dados completos: { userCompany, userRole, isAdmin }
[QuotationModule] 🔓 Superadmin ou sem empresa - sem filtro de empresa
[QuotationModule] 📊 Resultado da query: { dataLength: 8, ... }
[QuotationModule] ✅ Orçamentos encontrados: 8
```

---

**Ambos os módulos agora estão corrigidos e devem funcionar para superadmins!** 🎉

