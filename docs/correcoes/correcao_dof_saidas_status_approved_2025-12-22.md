# 🔧 Correção: DOF Saídas não processadas com status 'approved'

**Data**: 22/12/2025  
**Módulo**: Comercial > Orçamentos > Madeira  
**Tabelas Afetadas**: `mod_erp_stock_dof_saidas`, `mod_comercial_orcamentos_propostas`

---

## 📋 Problema Identificado

Ao marcar um orçamento como **ganho** (status `'approved'`), os itens e quantidades **não eram lançados** na tabela `mod_erp_stock_dof_saidas`, mesmo quando os produtos tinham DOF configurado.

### Causa Raiz

A função trigger `auto_deduct_stock_on_quote_won()` estava verificando **apenas** o status `'won'`:

```sql
IF NEW.status = 'won' AND (OLD.status IS NULL OR OLD.status != 'won') THEN
```

Porém, o componente `WoodQuotationModule.tsx` atualiza o status para `'approved'` quando o orçamento é marcado como ganho:

```typescript
status: "approved"
```

**Resultado**: A trigger nunca era acionada, então:
- ❌ Não criava movimentações de estoque
- ❌ Não processava saídas DOF via FIFO
- ❌ Não registrava em `mod_erp_stock_dof_saidas`
- ❌ Não atualizava `remaining_quantity` das cargas DOF

---

## ✅ Solução Implementada

### Migração: `20251222000001_fix_auto_deduct_stock_process_approved_status.sql`

Atualizada a função `auto_deduct_stock_on_quote_won()` para processar **tanto** `'won'` **quanto** `'approved'` como status de ganho:

```sql
-- Verificar se mudou para 'won' OU 'approved' (ambos significam ganho)
v_is_won_status := (NEW.status = 'won' OR NEW.status = 'approved');

-- Só processa se mudou para status de ganho e não estava nesse status antes
IF v_is_won_status AND (OLD.status IS NULL OR (OLD.status != 'won' AND OLD.status != 'approved')) THEN
```

### Comportamento Após Correção

Quando um orçamento é marcado como ganho (status `'approved'` ou `'won'`):

1. ✅ **Cria movimentação de estoque** em `mod_estoque_produto_movimentacoes`
2. ✅ **Verifica se produto tem DOF** (via `dof_lote_id` ou `tipo_origem = 'nativa'`)
3. ✅ **Se tem DOF**: Chama `fn_process_dof_saida()` com FIFO automático
4. ✅ **Registra em `mod_erp_stock_dof_saidas`** com:
   - `dof_carga_id` (carga DOF alocada via FIFO)
   - `product_id`
   - `movement_id` (vinculado à movimentação)
   - `quantity` e `volume_m3`
   - `exit_type = 'venda'`
5. ✅ **Atualiza `remaining_quantity`** das cargas DOF
6. ✅ **Atualiza estoque** do produto

---

## 🧪 Como Testar

1. **Criar orçamento** com produtos que tenham DOF configurado
2. **Adicionar itens** ao orçamento
3. **Marcar como ganho** (status `'approved'`)
4. **Verificar**:
   ```sql
   -- Verificar se registros foram criados em mod_erp_stock_dof_saidas
   SELECT * FROM mod_erp_stock_dof_saidas 
   WHERE notes LIKE '%Orçamento #<ID>%'
   ORDER BY created_at DESC;
   
   -- Verificar movimentações criadas
   SELECT * FROM mod_estoque_produto_movimentacoes 
   WHERE reference_id = '<ID_DO_ORCAMENTO>'
   ORDER BY created_at DESC;
   
   -- Verificar se remaining_quantity foi atualizado
   SELECT id, remaining_quantity, updated_at 
   FROM mod_erp_stock_dof_cargas
   WHERE id IN (
     SELECT dof_carga_id FROM mod_erp_stock_dof_saidas 
     WHERE notes LIKE '%Orçamento #<ID>%'
   );
   ```

---

## 📝 Arquivos Modificados

- ✅ `supabase/migrations/20251222000001_fix_auto_deduct_stock_process_approved_status.sql` (nova migração)

---

## 🔗 Referências

- Função original: `supabase/migrations/20251221000001_update_auto_deduct_stock_with_dof.sql`
- Componente: `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationModule.tsx`
- Tabela de orçamentos: `mod_comercial_orcamentos_propostas`
- Função DOF: `fn_process_dof_saida()`

---

## ⚠️ Observações

- A correção é **retrocompatível**: orçamentos marcados como `'won'` continuam funcionando normalmente
- A trigger verifica se o status **mudou** para ganho (não processa se já estava ganho)
- Se o processamento DOF falhar, registra WARNING mas **não bloqueia** a baixa de estoque

---

**Status**: ✅ Corrigido  
**Aplicado em**: 22/12/2025

