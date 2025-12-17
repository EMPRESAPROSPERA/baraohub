# 🧹 LIMPEZA COMPLETA DE ORÇAMENTOS PARA TESTES
**Data:** 21/12/2025  
**Sistema:** Baron Uni Nexus  
**Ambiente:** Testes  
**Status:** ✅ CONCLUÍDO

---

## 📊 RESUMO DA OPERAÇÃO

**Migração aplicada:** `cleanup_all_quotes_for_testing`

**Objetivo:** Deletar TODOS os orçamentos e todas as dependências relacionadas para limpar o banco de dados durante testes.

---

## 🗑️ DADOS DELETADOS

### 1. Saídas DOF
- **Tabela:** `mod_erp_stock_dof_saidas`
- **Critério:** Saídas vinculadas a movimentações de orçamentos
- **Status:** ✅ Deletadas

### 2. Movimentações de Estoque
- **Tabela:** `mod_estoque_produto_movimentacoes`
- **Critério:** Movimentações do tipo 'saida' vinculadas a orçamentos
- **Status:** ✅ Deletadas

### 3. Ordens de Produção
- **Tabela:** `mod_producao_ordens`
- **Critério:** Ordens vinculadas a orçamentos (via `mod_quote_id` ou `quote_id`)
- **Status:** ✅ Deletadas

### 4. Lançamentos Financeiros
- **Tabela:** `mod_financeiro_lancamentos_caixa`
- **Ação:** Referência removida (campo `source_ref` setado para NULL)
- **Status:** ✅ Referências removidas (lançamentos mantidos para histórico)

### 5. Itens de Orçamentos
- **Tabela:** `mod_comercial_orcamentos_itens`
- **Status:** ✅ Deletados (CASCADE automático + DELETE explícito)

### 6. Orçamentos
- **Tabela:** `mod_comercial_orcamentos_propostas`
- **Status:** ✅ Todos deletados

---

## 📋 ORDEM DE DELEÇÃO

A deleção foi realizada na seguinte ordem para evitar violações de foreign key:

1. **Saídas DOF** (mais dependente)
2. **Movimentações de Estoque**
3. **Ordens de Produção**
4. **Referências em Lançamentos Financeiros** (atualização, não deleção)
5. **Itens de Orçamentos**
6. **Orçamentos** (raiz)

---

## ✅ VERIFICAÇÃO FINAL

| Item | Quantidade Restante |
|------|---------------------|
| Orçamentos | **0** ✅ |
| Itens de Orçamentos | **0** ✅ |
| Movimentações de Estoque | **0** ✅ |
| Saídas DOF | **0** ✅ |
| Ordens de Produção | **0** ✅ |

**Status:** ✅ **BANCO DE DADOS LIMPO**

---

## ⚠️ OBSERVAÇÕES IMPORTANTES

### 1. Lançamentos Financeiros
- **NÃO foram deletados** (mantidos para histórico financeiro)
- Apenas a referência ao orçamento foi removida (`source_ref = NULL`)
- Isso preserva o histórico contábil

### 2. Cargas DOF
- **NÃO foram afetadas** (cargas permanecem no sistema)
- Apenas as **saídas** vinculadas a orçamentos foram deletadas
- O estoque disponível nas cargas foi preservado

### 3. Produtos e Estoque
- **NÃO foram afetados** (produtos permanecem)
- Apenas as **movimentações** vinculadas a orçamentos foram deletadas
- Quantidades de estoque dos produtos **NÃO foram revertidas**

---

## 🔄 REVERSÃO DE ESTOQUE (OPCIONAL)

Se desejar reverter as quantidades de estoque que foram deduzidas quando os orçamentos foram ganhos, será necessário executar uma migração adicional:

```sql
-- Exemplo (NÃO executado automaticamente):
-- Reverter estoque dos produtos que tiveram movimentações deletadas
UPDATE mod_estoque_produto p
SET stock_quantity = stock_quantity + (
  SELECT COALESCE(SUM(m.quantity), 0)
  FROM mod_estoque_produto_movimentacoes m
  WHERE m.product_id = p.id
    AND m.movement_type = 'saida'
    AND m.reference_id IN (SELECT id FROM mod_comercial_orcamentos_propostas)
    -- Nota: Esta query não funcionará agora pois as movimentações já foram deletadas
)
WHERE EXISTS (
  SELECT 1 FROM mod_estoque_produto_movimentacoes m
  WHERE m.product_id = p.id
    AND m.movement_type = 'saida'
    AND m.reference_id IN (SELECT id FROM mod_comercial_orcamentos_propostas)
);
```

**Nota:** Como as movimentações já foram deletadas, não é possível reverter automaticamente. Se necessário, será preciso:
1. Restaurar movimentações de backup
2. Ou ajustar estoque manualmente

---

## 📝 PRÓXIMOS PASSOS

1. ✅ Banco de dados limpo e pronto para novos testes
2. ✅ Sistema pronto para criar novos orçamentos
3. ⚠️ Se necessário reverter estoque, fazer manualmente ou via backup

---

## 🎯 CONCLUSÃO

**Limpeza concluída com sucesso!**

Todos os orçamentos e dependências relacionadas foram deletados. O banco de dados está limpo e pronto para novos testes.

**Migração aplicada:** `20251221000002_cleanup_all_quotes_for_testing`

---

**Operação realizada em:** 21/12/2025  
**Responsável:** Sistema Automatizado  
**Status:** ✅ CONCLUÍDO

