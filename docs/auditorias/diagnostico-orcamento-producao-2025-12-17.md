# 🔍 Diagnóstico: Orçamento não está sendo enviado para Produção

**Data**: 17/12/2025  
**Problema Reportado**: "ERRO AO ATUALIZAR O STATUS E NÃO ESTÁ CRIANDO A ORDEM DE SERVICO"

---

## 📋 Resumo Executivo

Ao marcar um orçamento como "won" (ganho), ocorrem dois problemas críticos que impedem o fluxo completo:

1. **❌ Erro 403 ao criar lançamento financeiro** - A integração financeira falha por violação de RLS
2. **❌ Ordem de Serviço não é criada** - O fluxo é interrompido pelo erro anterior

---

## 🔍 Análise Detalhada

### Problema 1: Erro 403 no Financeiro ❌

#### Evidências no Banco de Dados

**Orçamento com problema**:
- ID: `5c04068d-3883-4150-a6f9-be0cb5fff4ea`
- Status: `won` ✅
- `financial_entry_id`: `NULL` ❌ (não foi criado)
- `hub_company_id`: `f7e8d9c0-1234-5678-9abc-def012345678` (Barão dos Móveis)

**Verificação**: Não há lançamento financeiro associado a este orçamento.

#### Causa Raiz Identificada

**Arquivo**: `src/modules/financeiro/financeiro/hooks/useFinancialIntegration.ts`  
**Linhas**: 27-39

```typescript
const { data: cashEntry, error } = await supabase
  .from(TABLES.FINANCEIRO_LANCAMENTOS_CAIXA)
  .insert([{
    company_id: companyId,  // ❌ PROBLEMA: Envia apenas company_id
    type: 'receita',
    // ... outros campos
  }])
```

**Problema**:
- O INSERT não envia `hub_company_id`
- A tabela `mod_financeiro_lancamentos_caixa` exige `hub_company_id` (NOT NULL)
- A política RLS valida acesso por `hub_company_id`:

```sql
-- Política RLS ativa
policyname: "Users can manage cash entries from their hub company"
qual: "hub_company_id IN (SELECT core_user_companies.company_id FROM core_user_companies WHERE core_user_companies.user_id = auth.uid())"
```

**Impacto**:
1. O INSERT falha com erro 403 (violação de RLS)
2. O erro é lançado (throw) na mutation
3. O fluxo seguinte é interrompido
4. O usuário vê "Erro ao atualizar status" mesmo que o status tenha sido atualizado

#### Estrutura da Tabela

| Campo | Tipo | Nullable | Descrição |
|-------|------|----------|-----------|
| `id` | uuid | NOT NULL | ✅ OK |
| `hub_company_id` | uuid | **NOT NULL** | ❌ **AUSENTE no INSERT** |
| `company_id` | uuid | NULL | ⚠️ Opcional (legado) |

---

### Problema 2: Ordem de Serviço não é criada ❌

#### Evidências no Banco de Dados

**Orçamentos com status 'won'**:
- `5c04068d-3883-4150-a6f9-be0cb5fff4ea` → **0 ordens de produção** ❌
- `200b313c-ff62-4c8a-8d7a-36ff83001eb8` → **2 ordens de produção** ✅ (criadas manualmente?)

**Análise das OS criadas** (orçamento `200b313c`):
- `customer_id`: Preenchido com ID de `mod_comercial_clientes`
- `mod_customer_id`: NULL ❌
- Funciona porque `customer_id` aceita NULL, mas não é o campo correto

#### Causa Raiz Identificada

**Arquivo**: `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx`  
**Linhas**: 739-749

```typescript
const productionItems = quote.quote_items.map((item: QuoteItem) => ({
  hub_company_id: companyData.companyId, // ✅ OK
  company_id: companyData.companyId,
  mod_quote_id: quoteId, // ✅ OK
  customer_id: quote.customer_id, // ❌ PROBLEMA: Campo incorreto
  // ... outros campos
}));
```

**Estrutura da Tabela `mod_producao_ordens`**:

| Campo | Tipo | Nullable | FK | Descrição |
|-------|------|----------|-----|-----------|
| `customer_id` | uuid | YES | `customers_deprecated.id` | ⚠️ **Tabela antiga (deprecated)** |
| `mod_customer_id` | uuid | YES | `mod_comercial_clientes.id` | ✅ **Tabela correta** |

**Problema**:
- O orçamento usa `mod_comercial_clientes` (tabela nova)
- O código tenta inserir em `customer_id` (FK para tabela antiga)
- **Risco**: Pode falhar se o ID não existir em `customers_deprecated`
- **Inconsistência**: Dados corretos devem ir em `mod_customer_id`

**Verificação no Banco**:
```sql
-- Orçamento usa mod_comercial_clientes
quote.customer_id = '0de531f2-d986-47ba-98f5-526e1bf165b5'
-- Este ID existe em mod_comercial_clientes, não em customers_deprecated
```

---

## 🔄 Fluxo Atual vs Esperado

### Fluxo Atual (Com Erro)

```
1. Usuário marca orçamento como "won"
   ↓
2. updateQuotationStatusMutation.executa()
   ↓
3. UPDATE status = 'won' ✅ SUCESSO (204)
   ↓
4. approveQuoteWithFinancialIntegration.mutateAsync()
   ↓
5. INSERT em mod_financeiro_lancamentos_caixa
   ❌ ERRO 403: "new row violates row-level security policy"
   ❌ Causa: hub_company_id não enviado
   ↓
6. throw error → interrompe fluxo
   ↓
7. onError da mutation → mostra toast "Erro ao atualizar status"
   ↓
8. ❌ Ordem de produção NÃO é criada (fluxo interrompido)
```

### Fluxo Esperado (Corrigido)

```
1. Usuário marca orçamento como "won"
   ↓
2. updateQuotationStatusMutation.executa()
   ↓
3. UPDATE status = 'won' ✅
   ↓
4. approveQuoteWithFinancialIntegration.mutateAsync()
   ↓
5. INSERT em mod_financeiro_lancamentos_caixa
   ✅ SUCESSO: hub_company_id enviado corretamente
   ↓
6. UPDATE orçamento com financial_entry_id ✅
   ↓
7. onSuccess da mutation → toast "Orçamento marcado como ganho"
   ↓
8. Usuário clica em "Criar OS" (ou automático se implementado)
   ↓
9. createProductionOrderMutation.executa()
   ↓
10. INSERT em mod_producao_ordens
    ✅ SUCESSO: mod_customer_id usado corretamente
    ↓
11. ✅ Ordem de produção criada
```

---

## 🎯 Soluções Propostas

### Correção 1: Adicionar `hub_company_id` no Financeiro

**Arquivo**: `src/modules/financeiro/financeiro/hooks/useFinancialIntegration.ts`

**Alteração necessária**:
```typescript
// ANTES (linha 29-39)
.insert([{
  company_id: companyId,  // ❌
  type: 'receita',
  // ...
}])

// DEPOIS
.insert([{
  hub_company_id: companyId,  // ✅ Campo obrigatório para RLS
  company_id: companyId,      // ✅ Manter para compatibilidade
  type: 'receita',
  // ...
}])
```

**Também corrigir** em `createPurchaseWithFinancialIntegration` (linha 89):
```typescript
.insert([{
  hub_company_id: companyId,  // ✅ Adicionar
  company_id: companyId,
  type: 'despesa',
  // ...
}])
```

### Correção 2: Usar `mod_customer_id` na Produção

**Arquivo**: `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx`

**Alteração necessária** (linha 743):
```typescript
// ANTES
const productionItems = quote.quote_items.map((item: QuoteItem) => ({
  hub_company_id: companyData.companyId,
  company_id: companyData.companyId,
  mod_quote_id: quoteId,
  customer_id: quote.customer_id,  // ❌ Campo errado
  // ...
}));

// DEPOIS
const productionItems = quote.quote_items.map((item: QuoteItem) => ({
  hub_company_id: companyData.companyId,
  company_id: companyData.companyId,
  mod_quote_id: quoteId,
  mod_customer_id: quote.customer_id,  // ✅ Campo correto
  customer_id: null,                    // ✅ Limpar campo antigo
  // ...
}));
```

### Correção 3 (Opcional): Não travar status se financeiro falhar

**Consideração**: Separar a atualização de status da integração financeira para tornar o sistema mais resiliente.

**Implementação sugerida**:
```typescript
// Marcar status como 'won' primeiro (sempre funciona)
await updateQuoteStatus('won');

// Tentar integrar financeiro (não crítico)
try {
  await integrateFinancial(quoteId);
} catch (error) {
  // Log erro mas não bloqueia o status
  console.error('Erro na integração financeira:', error);
  toast({
    title: "Status atualizado",
    description: "Orçamento marcado como ganho, mas houve erro ao registrar receita. Você pode criar manualmente.",
    variant: "warning"
  });
}
```

---

## 📊 Validações no Banco

### Query de Validação 1: Verificar RLS

```sql
-- Verificar se usuário tem acesso à empresa
SELECT 
  cuc.user_id,
  cuc.company_id,
  hc.trade_name
FROM core_user_companies cuc
JOIN core_hub_companies hc ON cuc.company_id = hc.id
WHERE cuc.user_id = auth.uid()
  AND cuc.company_id = 'f7e8d9c0-1234-5678-9abc-def012345678';
```

### Query de Validação 2: Verificar Cliente

```sql
-- Verificar em qual tabela está o cliente
SELECT 
  'mod_comercial_clientes' as tabela,
  id,
  name
FROM mod_comercial_clientes
WHERE id = '0de531f2-d986-47ba-98f5-526e1bf165b5'

UNION ALL

SELECT 
  'customers_deprecated' as tabela,
  id,
  name
FROM customers_deprecated
WHERE id = '0de531f2-d986-47ba-98f5-526e1bf165b5';
```

---

## ✅ Checklist de Correções

- [ ] **Financeiro**: Adicionar `hub_company_id` em `useFinancialIntegration.ts`
  - [ ] `approveQuoteWithFinancialIntegration` (linha 29)
  - [ ] `createPurchaseWithFinancialIntegration` (linha 89)
  
- [ ] **Produção**: Corrigir campo de cliente em `QuotationModule.tsx`
  - [ ] Usar `mod_customer_id` ao invés de `customer_id` (linha 743)
  - [ ] Testar criação de OS após correção

- [ ] **Testes**: Validar fluxo completo
  - [ ] Marcar orçamento como "won"
  - [ ] Verificar lançamento financeiro criado
  - [ ] Criar ordem de produção
  - [ ] Verificar OS criada corretamente

---

## 🔧 Impacto das Correções

### Antes das Correções
- ❌ Erro 403 ao marcar como "won"
- ❌ Nenhum lançamento financeiro criado
- ❌ Ordem de produção não pode ser criada
- ❌ Fluxo completo quebrado

### Depois das Correções
- ✅ Status atualizado sem erro
- ✅ Lançamento financeiro criado automaticamente
- ✅ Ordem de produção pode ser criada
- ✅ Fluxo completo funcional

---

## 📝 Notas Técnicas

### Dados do Hook `useCompanyScope`

O `companyData.companyId` retornado por `useCompanyScope()` **já é o `hub_company_id`**:
- Vem de `core_user_companies.company_id` (que referencia `core_hub_companies.id`)
- Não precisa conversão adicional
- Pode ser usado diretamente em `hub_company_id`

### Compatibilidade com Tabelas Legacy

- `company_id` (legacy) deve ser mantido para compatibilidade
- `hub_company_id` (novo) é obrigatório para RLS funcionar
- Ambos podem receber o mesmo valor (`companyData.companyId`)

---

**Status**: ✅ Diagnóstico completo - Aguardando aprovação para aplicar correções  
**Próximo Passo**: Aplicar as 2 correções identificadas após confirmação do usuário

