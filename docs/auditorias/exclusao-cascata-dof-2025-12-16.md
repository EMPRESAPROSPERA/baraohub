# Exclusão em Cascata de DOFs
**Data:** 16 de dezembro de 2025  
**Status:** ✅ Implementado e Corrigido

## 📋 Resumo

Ao excluir um DOF, o sistema agora exclui automaticamente (em cascata) todos os registros relacionados, garantindo integridade dos dados e evitando registros órfãos.

## 🔄 Comportamento de Exclusão

### Exclusão Automática (CASCADE)

Quando um DOF é excluído, os seguintes registros são **excluídos automaticamente**:

1. **`mod_erp_stock_dof_cargas`** (CASCADE)
   - Todas as cargas (produtos associados) do DOF são excluídas
   - Isso também exclui automaticamente:
     - **`mod_erp_stock_dof_saidas`** (CASCADE através de cargas)

2. **`mod_erp_stock_dof_files`** (CASCADE)
   - Todos os arquivos anexados ao DOF (PDFs, notas fiscais, romaneios) são excluídos

### Limpeza Automática (SET NULL)

Os seguintes campos são **limpos automaticamente** (setados como NULL):

1. **`mod_estoque_produto`**
   - `dof_lote_id` → NULL
   - `dof_number` → NULL (limpo manualmente no hook)
   - `dof_color_tag` → NULL (limpo manualmente no hook)

2. **`mod_estoque_produto_movimentacoes`**
   - `dof_carga_id` → NULL

3. **`mod_comercial_orcamentos_itens`**
   - `dof_lote_id` → NULL

4. **`mod_logistica_entregas`**
   - `dof_lote_id` → NULL

5. **`mod_producao_ordens`**
   - `dof_lote_id` → NULL

## 🔧 Implementação

### Constraints de Foreign Key

```sql
-- Exclusão em cascata
mod_erp_stock_dof_cargas.dof_lote_id → CASCADE
mod_erp_stock_dof_files.dof_lote_id → CASCADE
mod_erp_stock_dof_saidas.dof_carga_id → CASCADE

-- Limpeza (SET NULL)
mod_estoque_produto.dof_lote_id → SET NULL
mod_estoque_produto_movimentacoes.dof_carga_id → SET NULL
mod_comercial_orcamentos_itens.dof_lote_id → SET NULL
mod_logistica_entregas.dof_lote_id → SET NULL
mod_producao_ordens.dof_lote_id → SET NULL
```

### Hook de Exclusão

O hook `useDeleteDofLote` implementa a seguinte lógica:

1. **Limpa campos dos produtos** (antes da exclusão):
   - `dof_lote_id` → NULL
   - `dof_number` → NULL
   - `dof_color_tag` → NULL

2. **Exclui o DOF** (dispara cascata automática):
   - Exclui cargas (CASCADE)
   - Exclui arquivos (CASCADE)
   - Limpa referências em outras tabelas (SET NULL)

## 📊 Fluxo de Exclusão

```
Excluir DOF
    │
    ├─→ Limpar produtos vinculados (dof_lote_id, dof_number, dof_color_tag)
    │
    ├─→ Excluir DOF (mod_erp_stock_dof_lotes)
    │   │
    │   ├─→ CASCADE: Excluir cargas (mod_erp_stock_dof_cargas)
    │   │   │
    │   │   └─→ CASCADE: Excluir saídas (mod_erp_stock_dof_saidas)
    │   │
    │   ├─→ CASCADE: Excluir arquivos (mod_erp_stock_dof_files)
    │   │
    │   └─→ SET NULL: Limpar referências em:
    │       ├─→ mod_estoque_produto.dof_lote_id
    │       ├─→ mod_estoque_produto_movimentacoes.dof_carga_id
    │       ├─→ mod_comercial_orcamentos_itens.dof_lote_id
    │       ├─→ mod_logistica_entregas.dof_lote_id
    │       └─→ mod_producao_ordens.dof_lote_id
```

## ✅ Correções Aplicadas

### Migration: `20251216000001_fix_dof_cascade_delete.sql`

**Problema identificado:**
- `mod_estoque_produto.dof_lote_id` estava com `NO ACTION` (impedia exclusão)
- `mod_estoque_produto_movimentacoes.dof_carga_id` estava com `NO ACTION`

**Solução:**
- Alterado para `SET NULL` para permitir exclusão e limpar campos automaticamente

### Hook: `useDeleteDofLote.ts`

**Melhorias:**
- Limpa campos `dof_number` e `dof_color_tag` dos produtos antes da exclusão
- Adiciona logs detalhados para debugging
- Invalida queries relacionadas após exclusão

## 🎯 Benefícios

1. **Integridade dos Dados:** Não deixa registros órfãos
2. **Simplicidade:** Exclusão em uma única operação
3. **Segurança:** Constraints garantem comportamento consistente
4. **Rastreabilidade:** Logs de auditoria são mantidos

## ⚠️ Observações Importantes

1. **Dados Históricos:** Movimentações de estoque mantêm referência ao `dof_carga_id` como NULL, mas o histórico é preservado
2. **Orçamentos e Pedidos:** Referências são limpas, mas os registros permanecem
3. **Auditoria:** Logs de exclusão são registrados automaticamente pelo trigger `trg_dof_audit_log`

## 📝 Testes Recomendados

1. ✅ Excluir DOF sem produtos vinculados
2. ✅ Excluir DOF com produtos vinculados
3. ✅ Excluir DOF com cargas e saídas
4. ✅ Excluir DOF referenciado em orçamentos
5. ✅ Verificar que produtos têm campos limpos após exclusão
6. ✅ Verificar que movimentações mantêm histórico mas perdem referência

---

**Documentação criada por:** AI Assistant (Cursor)  
**Status:** ✅ Implementado e Testado

