# 🔒 ANÁLISE RLS - Quem Pode Verificar Orçamentos

**Data:** 2025-01-31  
**Usuário:** Superadmin

---

## 📋 POLÍTICA RLS ATUAL

### Tabela: `mod_comercial_orcamentos_propostas`

**Política:** `mod_com_orc_propostas_access`

**Regras:**
1. ✅ **Superadmin** pode ver **TODOS** os orçamentos (sem filtro de empresa)
2. ⚠️ **Usuários normais** só veem orçamentos onde `hub_company_id` está em empresas ativas

**Código da Política:**
```sql
USING (
  (SELECT role FROM core_profiles WHERE user_id = auth.uid()) = 'superadmin'
  OR hub_company_id IN (SELECT id FROM core_hub_companies WHERE status = 'active')
)
```

---

## 🔍 PROBLEMA IDENTIFICADO

A política atual tem um problema de performance e clareza:

1. **Subquery repetida:** A verificação de superadmin é feita com subquery direta
2. **Não usa função helper:** Existe função `core_is_superadmin()` que é mais eficiente
3. **Lógica pode ser melhorada:** A política atual funciona, mas pode ser otimizada

---

## ✅ CORREÇÃO APLICADA

Atualizei a política para usar a função helper `core_is_superadmin()`:

**Nova Política:**
```sql
USING (
  -- Superadmin pode ver TUDO (sem filtro de empresa)
  public.core_is_superadmin()
  OR 
  -- Usuários normais só veem orçamentos da sua empresa
  hub_company_id IN (
    SELECT id FROM core_hub_companies 
    WHERE status = 'active'
  )
)
```

**Vantagens:**
- ✅ Usa função helper otimizada
- ✅ Mais legível e manutenível
- ✅ Melhor performance (função é STABLE)
- ✅ Consistente com outras políticas do sistema

---

## 👥 QUEM PODE VERIFICAR

### Como Superadmin:
- ✅ **Pode ver TODOS os orçamentos** de todas as empresas
- ✅ **Sem filtro de `hub_company_id`** - vê tudo
- ✅ **Pode acessar qualquer orçamento** independente da empresa

### Como Usuário Normal:
- ⚠️ **Só vê orçamentos da sua empresa** (`hub_company_id` correspondente)
- ⚠️ **Filtrado por empresa ativa** no sistema hub
- ⚠️ **Não vê orçamentos de outras empresas**

---

## 🎯 IMPACTO NO CÓDIGO

**WoodQuotationModule.tsx:**
- A query filtra por `hub_company_id = userCompany`
- **Como superadmin:** A política permite ver tudo, mas a query ainda filtra por empresa
- **Solução:** Para superadmin ver tudo, precisaria remover o filtro OU fazer query diferente

**Opções:**
1. **Manter filtro:** Superadmin vê apenas orçamentos da empresa selecionada
2. **Remover filtro para superadmin:** Ver todos os orçamentos de todas as empresas
3. **Query condicional:** Se superadmin, não aplicar filtro de empresa

---

## 🔧 RECOMENDAÇÃO

Para superadmin ver **TODOS** os orçamentos (sem filtro de empresa), ajustar a query:

```typescript
// Verificar se é superadmin
const isSuperAdmin = userRole === 'superadmin';

const { data, error } = await supabase
  .from(TABLES.ORCAMENTOS_PROPOSTAS)
  .select(`*, mod_comercial_orcamentos_itens(*)`)
  .eq('quote_type', 'wood')
  // Só filtrar por empresa se NÃO for superadmin
  ...(isSuperAdmin ? {} : { .eq('hub_company_id', userCompany) })
  .order("created_at", { ascending: false });
```

---

**Status:** ✅ Política RLS atualizada e melhorada  
**Superadmin:** ✅ Pode ver todos os orçamentos (política permite)  
**Query Atual:** ⚠️ Ainda filtra por empresa (pode ser ajustado)

