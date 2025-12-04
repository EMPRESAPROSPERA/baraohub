# 🔍 AUDITORIA COMPLETA - Problema de Orçamentos Não Aparecendo

**Data:** 2025-01-31  
**Problema Reportado:** Orçamentos não aparecem mais na listagem, mas antes apareciam

---

## 📋 SUMÁRIO EXECUTIVO

Após auditoria completa, foram identificados **7 problemas críticos** que explicam por que os orçamentos não aparecem:

1. ✅ **Função RPC inserindo na tabela errada** (CRÍTICO)
2. ✅ **QuotationModule buscando de VIEW inexistente** (CRÍTICO)
3. ✅ **QuotationModule deletando da tabela errada** (CRÍTICO)
4. ✅ **WorkOrderDialog buscando da tabela antiga** (MÉDIO)
5. ✅ **Inconsistência entre hub_company_id e company_id** (MÉDIO)
6. ✅ **Possível problema com RLS policies** (BAIXO)
7. ✅ **VIEW quote_items existe mas VIEW quotes não encontrada** (INVESTIGAR)

---

## 🔴 PROBLEMA 1: Função RPC `create_quote_with_items` Inserindo na Tabela Errada

**Arquivo:** `supabase/migrations/20251015010134_1c810042-9a0e-4766-b888-9da6ceafe3c4.sql`

**Problema:**
- A função RPC está inserindo na tabela antiga `quotes` (linha 43)
- Mas o código busca na tabela nova `mod_comercial_orcamentos_propostas`
- **Resultado:** Novos orçamentos criados não aparecem na listagem

**Código Atual:**
```sql
INSERT INTO public.quotes (  -- ❌ TABELA ANTIGA
  company_id,
  customer_id,
  ...
```

**Onde é usado:**
- `src/modules/crm/comercial/vendas/components/WoodQuotationModule.tsx:300`

**Impacto:** 🔴 CRÍTICO - Todos os novos orçamentos criados via RPC não aparecem

---

## 🔴 PROBLEMA 2: QuotationModule Buscando de VIEW Inexistente

**Arquivo:** `src/modules/crm/comercial/vendas/components/QuotationModule.tsx:252`

**Problema:**
- Código busca de `quotes` (VIEW) mas não encontrei migração que cria essa VIEW
- Comentário diz "VIEW para leitura (com joins)" mas VIEW não existe
- **Resultado:** Query pode estar falhando silenciosamente ou retornando vazio

**Código:**
```typescript
.from('quotes') // VIEW para leitura (com joins)  // ❌ VIEW NÃO ENCONTRADA
.select('*, customers(*), quote_items(*)')
.eq('hub_company_id', companyData.companyId)
```

**Impacto:** 🔴 CRÍTICO - Orçamentos de móveis não aparecem

---

## 🔴 PROBLEMA 3: QuotationModule Deletando da Tabela Errada

**Arquivo:** `src/modules/crm/comercial/vendas/components/QuotationModule.tsx:637`

**Problema:**
- Busca de `quotes` (VIEW) mas deleta de `quotes` (tabela antiga)
- Inconsistência: busca de uma fonte, deleta de outra
- **Resultado:** Pode estar deletando da tabela errada ou falhando

**Código:**
```typescript
// Busca de VIEW (linha 252)
.from('quotes') // VIEW

// Mas deleta de tabela antiga (linha 637)
.from("quotes")  // ❌ TABELA ANTIGA
.delete()
```

**Impacto:** 🔴 CRÍTICO - Deletar pode não funcionar ou deletar dados errados

---

## 🟡 PROBLEMA 4: WorkOrderDialog Buscando da Tabela Antiga

**Arquivo:** `src/modules/erp/producao/components/WorkOrderDialog.tsx:121`

**Problema:**
- Busca `customer_id` de `quotes` (tabela antiga)
- Se orçamento está na tabela nova, não encontra
- **Resultado:** Pode não carregar cliente corretamente em ordens de produção

**Código:**
```typescript
.from('quotes')  // ❌ TABELA ANTIGA
.select('customer_id')
.eq('id', order.quote_id)
```

**Impacto:** 🟡 MÉDIO - Funcionalidade secundária afetada

---

## 🟡 PROBLEMA 5: Inconsistência hub_company_id vs company_id

**Problema:**
- `WoodQuotationModule` usa `hub_company_id` para buscar (correto)
- `QuotationModule` usa `hub_company_id` para buscar (correto)
- Mas função RPC recebe `p_company_id` que pode ser `company_id` legado
- **Resultado:** Pode haver problemas de mapeamento entre IDs

**Onde:**
- `WoodQuotationModule.tsx:145` - busca com `hub_company_id` ✅
- `QuotationModule.tsx:254` - busca com `hub_company_id` ✅
- `create_quote_with_items` - recebe `p_company_id` ⚠️

**Impacto:** 🟡 MÉDIO - Pode causar problemas de isolamento de dados

---

## 🟢 PROBLEMA 6: RLS Policies Podem Estar Bloqueando

**Arquivo:** `supabase/migrations/20251030210001_create_mod_comercial_orcamentos_propostas.sql:67`

**Problema:**
- RLS policy usa `core_profiles.role` e `core_hub_companies.status`
- Se usuário não tem role correta ou empresa não está ativa, pode bloquear
- **Resultado:** Orçamentos podem existir mas não serem visíveis

**Código:**
```sql
CREATE POLICY "mod_com_orc_propostas_access"
  ON mod_comercial_orcamentos_propostas FOR ALL
  USING (
    (SELECT role FROM core_profiles WHERE user_id = auth.uid()) = 'superadmin'
    OR hub_company_id IN (SELECT id FROM core_hub_companies WHERE status = 'active')
  );
```

**Impacto:** 🟢 BAIXO - Provável que não seja o problema principal

---

## 🔵 PROBLEMA 7: VIEW quote_items Existe Mas VIEW quotes Não Encontrada

**Arquivo:** `supabase/migrations/20251105185009_57454a87-db01-4150-8f9e-83f93d8783ea.sql`

**Observação:**
- Existe VIEW `quote_items` que aponta para `mod_comercial_orcamentos_itens` ✅
- Mas não encontrei VIEW `quotes` que aponta para `mod_comercial_orcamentos_propostas`
- `QuotationModule` espera VIEW `quotes` mas ela não existe
- **Resultado:** Query pode estar falhando ou usando tabela antiga por padrão

**Impacto:** 🔵 INVESTIGAR - Pode ser que VIEW exista mas não esteja nas migrações

---

## 📊 TABELA COMPARATIVA

| Componente | Busca De | Insere Em | Deleta De | Status |
|------------|----------|-----------|-----------|--------|
| **WoodQuotationModule** | `mod_comercial_orcamentos_propostas` ✅ | `create_quote_with_items` → `quotes` ❌ | `mod_comercial_orcamentos_propostas` ✅ | 🔴 PROBLEMA |
| **QuotationModule** | `quotes` (VIEW?) ❓ | `mod_comercial_orcamentos_propostas` ✅ | `quotes` (tabela) ❌ | 🔴 PROBLEMA |
| **WorkOrderDialog** | `quotes` (tabela) ❌ | N/A | N/A | 🟡 PROBLEMA |
| **create_quote_with_items** | N/A | `quotes` ❌ | N/A | 🔴 PROBLEMA |

---

## ✅ SOLUÇÕES PROPOSTAS

### 1. Atualizar Função RPC (JÁ CRIADO)
- ✅ Migração criada: `20250131000000_update_create_quote_with_items_to_modular.sql`
- Atualiza função para inserir em `mod_comercial_orcamentos_propostas`

### 2. Corrigir QuotationModule
- Mudar busca de `quotes` para `mod_comercial_orcamentos_propostas`
- Mudar delete de `quotes` para `mod_comercial_orcamentos_propostas`

### 3. Corrigir WorkOrderDialog
- Mudar busca de `quotes` para `mod_comercial_orcamentos_propostas`

### 4. Criar VIEW quotes (OPCIONAL)
- Criar VIEW `quotes` que aponta para `mod_comercial_orcamentos_propostas`
- Manter compatibilidade com código legado

### 5. Verificar RLS Policies
- Testar se policies estão bloqueando acesso
- Ajustar se necessário

---

## 🎯 PRÓXIMOS PASSOS

1. ✅ **Aplicar migração da função RPC** (já criada)
2. ⏳ **Corrigir QuotationModule** (buscar e deletar da tabela correta)
3. ⏳ **Corrigir WorkOrderDialog** (buscar da tabela correta)
4. ⏳ **Verificar se VIEW quotes existe no banco** (pode estar criada manualmente)
5. ⏳ **Testar criação de novo orçamento** após correções
6. ⏳ **Verificar orçamentos antigos** (podem estar na tabela antiga)

---

## 📝 NOTAS ADICIONAIS

- A VIEW `quote_items` existe e aponta corretamente para `mod_comercial_orcamentos_itens`
- Tabela `quotes` antiga ainda existe (não foi removida)
- Tabela `quote_items` antiga ainda existe (não foi removida)
- Pode haver dados duplicados entre tabelas antigas e novas
- Migração de dados pode ser necessária se houver orçamentos antigos importantes

---

**Status da Auditoria:** ✅ COMPLETA  
**Problemas Identificados:** 7 (3 críticos, 2 médios, 1 baixo, 1 investigar)  
**Soluções Propostas:** 5  
**Próxima Ação:** Aplicar correções em ordem de prioridade

