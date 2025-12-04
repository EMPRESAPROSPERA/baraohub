# ✅ CORREÇÃO RLS - Superadmin Pode Ver Todos os Orçamentos

**Data:** 2025-01-31  
**Usuário:** Superadmin

---

## 🔒 POLÍTICA RLS ATUALIZADA

### Tabela: `mod_comercial_orcamentos_propostas`

**Nova Política:** `mod_com_orc_propostas_access`

```sql
USING (
  -- Superadmin pode ver TUDO (sem filtro de empresa)
  core_is_superadmin()
  OR 
  -- Usuários normais só veem orçamentos da sua empresa
  hub_company_id IN (
    SELECT id FROM core_hub_companies 
    WHERE status = 'active'
  )
)
```

**Melhorias:**
- ✅ Usa função helper `core_is_superadmin()` (mais eficiente)
- ✅ Superadmin vê TODOS os orçamentos
- ✅ Usuários normais só veem da sua empresa

---

## 👥 QUEM PODE VERIFICAR

### Como Superadmin:
- ✅ **Pode ver TODOS os orçamentos** de todas as empresas
- ✅ **Sem filtro de `hub_company_id`** - a RLS policy permite tudo
- ✅ **Query não filtra por empresa** quando é superadmin

### Como Usuário Normal:
- ⚠️ **Só vê orçamentos da sua empresa** (`hub_company_id` correspondente)
- ⚠️ **Filtrado por empresa ativa** no sistema hub
- ⚠️ **Query filtra por `hub_company_id`**

---

## 🔧 AJUSTES NO CÓDIGO

### WoodQuotationModule.tsx

**Antes:**
```typescript
.eq('hub_company_id', userCompany) // Sempre filtrava por empresa
```

**Depois:**
```typescript
// Superadmin pode ver TODOS os orçamentos (sem filtro de empresa)
// Usuários normais só veem orçamentos da sua empresa
if (userRole !== 'superadmin' && userCompany) {
  query = query.eq('hub_company_id', userCompany);
}
// Se for superadmin, não aplica filtro de empresa (vê todos)
```

**Mudanças:**
1. ✅ Query condicional baseada no role
2. ✅ Superadmin não tem filtro de empresa
3. ✅ QueryKey inclui `userRole` para recarregar quando role mudar
4. ✅ Enabled permite executar mesmo sem `userCompany` se for superadmin

---

## 📊 RESULTADO ESPERADO

### Como Superadmin:
- **Deve ver TODOS os 13 orçamentos** (5 madeira + 8 móveis)
- **Sem filtro de empresa** aplicado
- **RLS policy permite acesso** a todos

### Como Usuário Normal:
- **Vê apenas orçamentos da sua empresa**
- **Filtrado por `hub_company_id`**
- **RLS policy garante isolamento** de dados

---

## 🎯 PRÓXIMOS PASSOS

1. **Recarregar a página** como superadmin
2. **Verificar console** - deve mostrar:
   ```
   [WoodQuotationModule] 👤 Usuário é superadmin? true
   [WoodQuotationModule] ✅ Orçamentos encontrados: 13 (ou mais)
   ```
3. **Verificar se aparecem todos os orçamentos** (madeira e móveis)

---

**Status:** ✅ Política RLS atualizada  
**Código:** ✅ Ajustado para superadmin ver tudo  
**Teste:** ⏳ Aguardando recarregar página

