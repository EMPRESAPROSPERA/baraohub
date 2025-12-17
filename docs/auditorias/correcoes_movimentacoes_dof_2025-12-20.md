# Correções - Movimentações DOF não aparecem
**Data:** 20/12/2025  
**Problema:** Movimentações não aparecem no histórico após criar DOF

## 🔍 Diagnóstico

### Problema Identificado
1. **Banco de dados vazio:** Não há DOFs, cargas, movimentações ou produtos
2. **Foreign Key:** A tabela `mod_estoque_produto_movimentacoes` tem foreign key para `mod_estoque_produto`
3. **Produto não existe:** Se o produto não existir em `mod_estoque_produto`, a movimentação não pode ser criada

### Causa Raiz
O código em `useCreateDofLote.ts` tentava atualizar um produto existente, mas se o produto não existisse, a movimentação falhava silenciosamente devido à foreign key constraint.

## ✅ Correções Aplicadas

### 1. Criação Automática de Produto
**Arquivo:** `src/modules/operacional/estoque/nicho/madereira/hooks/useCreateDofLote.ts`

**Mudança:** Se o produto não existir em `mod_estoque_produto`, o código agora cria automaticamente um produto básico antes de criar a movimentação.

```typescript
if (product) {
  // Atualizar produto existente
} else {
  // Criar produto básico se não existir
  await supabase
    .from('mod_estoque_produto')
    .insert({
      id: piece.product_id,
      hub_company_id: companyId,
      name: piece.product_name,
      stock_quantity: 0,
      is_active: true,
      dof_lote_id: newLote.id,
      dof_number: data.dof_number,
      dof_color_tag: data.color_tag,
    });
}
```

### 2. Tratamento de Erro Melhorado
**Mudança:** Adicionado tratamento específico para erro de foreign key, tentando criar o produto e depois retentar a movimentação.

### 3. Logs Mais Detalhados
**Mudança:** Adicionados logs para rastrear:
- Se o produto existe ou não
- Erros ao criar produto
- Erros ao criar movimentação
- Tentativas de retry

## 📋 Próximos Passos

1. **Criar um DOF de teste** para verificar se as movimentações são criadas corretamente
2. **Verificar logs do console** ao criar DOF para identificar possíveis erros
3. **Verificar se há produtos** em `mod_estoque_produto` antes de criar DOF

## 🔧 Como Testar

1. Abrir o console do navegador (F12)
2. Criar um novo DOF
3. Verificar logs:
   - `[useCreateDofLote] 📝 Criando movimentação`
   - `[useCreateDofLote] ✅ Movimentação criada com sucesso`
   - `[useStockMovements] 📊 Dados recebidos do banco`
4. Verificar se as movimentações aparecem no histórico

## ⚠️ Observações

- O `product_id` usado vem da seleção de produtos em `StockDistributionSection`
- Se não houver produtos em `mod_estoque_produto`, não será possível selecionar um produto
- O código agora cria o produto automaticamente, mas é recomendado ter produtos cadastrados antes

---

**Status:** ✅ Correções aplicadas - Aguardando teste

