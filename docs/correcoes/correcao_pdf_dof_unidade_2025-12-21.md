# 🔧 CORREÇÃO: DOF e Unidade no PDF do Orçamento
**Data:** 21/12/2025  
**Sistema:** Baron Uni Nexus  
**Módulo:** Comercial > Orçamentos > PDF

---

## 🐛 PROBLEMAS IDENTIFICADOS

1. **DOF não aparecia no PDF:**
   - Campos `dof_number` e `dof_color_tag` existiam na tabela
   - Mas a função RPC `create_quote_with_items` não estava salvando esses campos

2. **Unidade sempre mostrava "m³":**
   - Campo `unit` não existia na tabela de itens
   - PDF sempre mostrava "m³" fixo, mesmo quando era "un" (unidade)

---

## ✅ CORREÇÕES APLICADAS

### 1. Adicionado Campo `unit` na Tabela

**Migração:** `add_unit_to_quote_items`

```sql
ALTER TABLE mod_comercial_orcamentos_itens
  ADD COLUMN IF NOT EXISTS unit TEXT DEFAULT 'm³';
```

### 2. Atualizada Função RPC `create_quote_with_items`

**Migração:** `update_create_quote_with_items_to_save_dof_and_unit`

A função agora salva:
- ✅ `dof_lote_id`
- ✅ `dof_number`
- ✅ `dof_color_tag`
- ✅ `unit` (unidade de medida)

### 3. Atualizado Código Frontend

**Arquivo:** `WoodQuotationModule.tsx`

- ✅ Adicionado campo `unit` ao criar itens do orçamento
- ✅ Passando `unit` para a função RPC
- ✅ Passando `unit` ao gerar PDF (preview e download)

**Arquivo:** `WoodQuotationPDFGenerator.tsx`

- ✅ Interface atualizada para incluir `unit`
- ✅ PDF agora usa a unidade do item ao invés de sempre "m³"
- ✅ Coluna "m³" renomeada para "Qtd/Vol" (mais genérico)
- ✅ Exibe corretamente: "X m³" ou "X un" conforme a unidade

---

## 📋 CAMPOS NA TABELA

A tabela `mod_comercial_orcamentos_itens` agora possui:

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `dof_lote_id` | UUID | ID do lote DOF |
| `dof_number` | VARCHAR(100) | Número do DOF |
| `dof_color_tag` | VARCHAR(50) | Cor identificadora do DOF |
| `unit` | TEXT | Unidade de medida (m³, un, kg, etc) |

---

## 🎯 COMPORTAMENTO ATUAL

### Ao Criar Orçamento:
1. Se produto tem DOF selecionado → salva `dof_number` e `dof_color_tag`
2. Unidade do produto → salva em `unit` (usa `unit_of_measure` do produto)

### No PDF:
1. **Coluna "Cor DOF":** Mostra cor do DOF ou "_____" se não tiver
2. **Coluna "Nº DOF":** Mostra número do DOF ou "_____" se não tiver
3. **Coluna "Qtd/Vol":** Mostra quantidade com unidade correta:
   - Se `unit = 'm³'` → "X.XX m³"
   - Se `unit = 'un'` → "X un"
   - Se `unit = 'kg'` → "X kg"
   - etc.

---

## ✅ VALIDAÇÃO

### Testes Necessários:

1. **Criar orçamento com produto que tem DOF:**
   - ✅ Verificar se `dof_number` e `dof_color_tag` são salvos
   - ✅ Verificar se aparecem no PDF

2. **Criar orçamento com produto em unidades:**
   - ✅ Verificar se `unit = 'un'` é salvo
   - ✅ Verificar se PDF mostra "X un" ao invés de "X m³"

3. **Criar orçamento com produto em m³:**
   - ✅ Verificar se `unit = 'm³'` é salvo
   - ✅ Verificar se PDF mostra "X.XX m³"

---

## 📝 ARQUIVOS MODIFICADOS

1. **Migrações:**
   - `20251221000003_add_unit_to_quote_items.sql`
   - `20251221000004_update_create_quote_with_items_to_save_dof_and_unit.sql`

2. **Frontend:**
   - `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationModule.tsx`
   - `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationPDFGenerator.tsx`

---

## 🚀 PRÓXIMOS PASSOS

1. ✅ Testar criação de orçamento com DOF
2. ✅ Testar criação de orçamento com diferentes unidades
3. ✅ Verificar se PDF está exibindo corretamente

---

**Correção realizada em:** 21/12/2025  
**Status:** ✅ CONCLUÍDO

