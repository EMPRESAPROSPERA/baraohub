# Correção: DOF FIFO com Múltiplos Itens no Orçamento

**Data:** 21/12/2025  
**Módulo:** Comercial > Vendas > Madeireira  
**Tabelas Afetadas:** `mod_comercial_orcamentos_itens`, `mod_erp_stock_dof_saidas`, `mod_estoque_produto_movimentacoes`

## Problema Identificado

Quando um orçamento era ganho e o produto tinha DOF, o sistema processava a saída usando FIFO, mas:

1. **Não atualizava os itens do orçamento** com os DOFs reais usados (número e cor)
2. **Não dividia itens quando FIFO usava múltiplos DOFs** - se a quantidade precisasse de 2 ou mais cargas DOF diferentes, tudo ficava em um único item
3. **No PDF, cor e número DOF não apareciam** porque os itens não eram atualizados com os dados reais

## Solução Implementada

### 1. Atualização da Função `auto_deduct_stock_on_quote_won`

A função foi completamente reescrita para:

- **Processar cada carga DOF separadamente** quando FIFO usa múltiplos DOFs
- **Atualizar o item original** com o primeiro DOF usado
- **Criar novos itens** para cada DOF adicional necessário
- **Cada item recebe**:
  - `dof_lote_id`: ID do lote DOF usado
  - `dof_number`: Número do DOF
  - `dof_color_tag`: Cor do DOF
  - `quantity`: Quantidade alocada daquela carga específica
  - `unit_price`: Mantém o preço unitário original
  - `total_price`: Recalculado com a quantidade alocada

### 2. Fluxo de Processamento

```
Orçamento ganho (status = 'won')
  ↓
Para cada item do orçamento:
  ↓
  Verifica se produto tem DOF
  ↓
  Se SIM:
    ↓
    Chama fn_process_dof_saida() com FIFO automático
    ↓
    Retorna múltiplas linhas (uma por carga DOF usada)
    ↓
    Para cada carga DOF:
      ↓
      Busca dados completos (número, cor, lote)
      ↓
      Cria movimentação de estoque vinculada à carga
      ↓
      Se primeira carga:
        → Atualiza item original com DOF
      Se carga adicional:
        → Cria novo item com DOF específico
  ↓
  Se NÃO:
    → Cria movimentação normalmente (sem DOF)
  ↓
  Atualiza estoque do produto
```

### 3. Estrutura de Dados

**Item Original (antes):**
```json
{
  "id": "uuid-1",
  "quote_id": "uuid-quote",
  "product_name": "Madeira Teste",
  "quantity": 100,
  "dof_number": null,
  "dof_color_tag": null
}
```

**Após ganhar orçamento (exemplo com 2 DOFs):**

**Item 1 (atualizado):**
```json
{
  "id": "uuid-1",
  "quote_id": "uuid-quote",
  "product_name": "Madeira Teste",
  "quantity": 60,  // Quantidade da primeira carga
  "dof_number": "DOF-001",
  "dof_color_tag": "VERDE",
  "dof_lote_id": "uuid-lote-1"
}
```

**Item 2 (novo):**
```json
{
  "id": "uuid-2",
  "quote_id": "uuid-quote",
  "product_name": "Madeira Teste",
  "quantity": 40,  // Quantidade da segunda carga
  "dof_number": "DOF-002",
  "dof_color_tag": "AZUL",
  "dof_lote_id": "uuid-lote-2"
}
```

## Migrações Aplicadas

1. **`20251221000003_update_auto_deduct_stock_split_items_by_dof_v2.sql`**
   - Atualiza função `auto_deduct_stock_on_quote_won()`
   - Implementa divisão de itens por DOF
   - Atualiza itens com dados reais do DOF usado

## Impacto

### ✅ Benefícios

1. **Rastreabilidade completa**: Cada item do orçamento mostra exatamente qual DOF foi usado
2. **PDF correto**: Cor e número DOF aparecem corretamente no PDF
3. **Transparência**: Cliente vê exatamente quais DOFs foram usados na venda
4. **Auditoria**: Banco de dados reflete exatamente o que foi vendido

### ⚠️ Considerações

1. **Múltiplos itens**: Orçamentos com produtos que usam múltiplos DOFs terão mais itens na lista
2. **Preço total**: O preço total do orçamento pode mudar ligeiramente devido a arredondamentos (quantidade × preço unitário)
3. **Histórico**: Itens criados após ganhar o orçamento não têm `created_at` original (usam `now()`)

## Testes Recomendados

1. ✅ Criar orçamento com produto que tem DOF
2. ✅ Ganhar orçamento e verificar se itens foram atualizados
3. ✅ Verificar se múltiplos DOFs criam múltiplos itens
4. ✅ Gerar PDF e verificar se DOF aparece corretamente
5. ✅ Verificar se movimentações de estoque estão corretas
6. ✅ Verificar se `mod_erp_stock_dof_saidas` tem registros corretos

## Exemplo de Uso

```sql
-- Ver itens de um orçamento ganho
SELECT 
  id,
  product_name,
  quantity,
  dof_number,
  dof_color_tag,
  unit,
  unit_price,
  total_price
FROM mod_comercial_orcamentos_itens
WHERE quote_id = 'uuid-do-orcamento'
ORDER BY created_at;
```

## Referências

- Função: `auto_deduct_stock_on_quote_won()`
- Função auxiliar: `fn_process_dof_saida()`
- Tabela: `mod_comercial_orcamentos_itens`
- Tabela: `mod_erp_stock_dof_saidas`
- Tabela: `mod_estoque_produto_movimentacoes`

