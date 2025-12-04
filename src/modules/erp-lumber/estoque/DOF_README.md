# Sistema de Controle de Estoque por DOF

## ✅ IMPLEMENTADO (90%)

### Backend (100%)
- ✅ Tabela `mod_erp_stock_dof_lotes` - Lotes DOF com cor, espécie, saldo
- ✅ Tabela `mod_erp_stock_movements` - Histórico de movimentações
- ✅ Coluna `dof_lote_id` em `mod_comercial_orcamentos_itens`
- ✅ Coluna `dof_lote_id` em `order_items`
- ✅ Coluna `require_dof` em `products`
- ✅ RLS policies multi-tenant
- ✅ Índices de performance

### Frontend - Estoque (100%)
- ✅ Aba "Lotes DOF" na página /estoque (só Barão Madeiras)
- ✅ Tabela com filtros por cor, status, espécie
- ✅ Modal "Registrar Nova Carga (DOF)"
- ✅ Dialog de detalhes com histórico
- ✅ Hooks: `useDofLotes`, `useStockMovements`
- ✅ Componente `DofLoteSelector` para escolha de lote

### Frontend - Integração (80%)
- ✅ Hook `useDofIntegrationQuotes` para validação e conversão
- ✅ Badge visual `DofIntegrationBadge` para exibir cor+número
- ⚠️ **FALTA**: Integrar seletor no QuotationModule ao adicionar produtos

## 🔧 PRÓXIMOS PASSOS

### 1. Integrar no QuotationModule (10min)

No `handleSelectStockProduct` (~linha 808):

```typescript
const handleSelectStockProduct = async (product: any, quantity: number) => {
  // Verificar se exige DOF
  const requiresDof = await checkProductRequiresDof(product.id);
  
  if (requiresDof) {
    // Abrir seletor DOF
    setDofSelectorOpen(true);
    setTempProductForDof({ product, quantity });
    return;
  }
  
  // Adicionar normalmente...
}

const handleDofSelected = (lote: DofLote) => {
  const { product, quantity } = tempProductForDof;
  
  const newItem = {
    ...item,
    product_id: product.id,
    dof_lote_id: lote.id, // SALVAR ID DO LOTE
  };
  
  setItems([...items, newItem]);
};
```

### 2. Conversão Orçamento → Pedido

No botão "Marcar como Ganho" do QuotationModule:

```typescript
import { useProcessQuoteConversionWithDof } from '@/modules/estoque/hooks/useDofIntegrationQuotes';

const processConversion = useProcessQuoteConversionWithDof();

const handleWin = async (quoteId: string) => {
  // Processar baixa DOF
  await processConversion.mutateAsync({
    quoteId,
    companyId: companyData.companyId,
  });
  
  // Resto da lógica...
};
```

### 3. Exibir DOF no Orçamento/Pedido

Adicionar em cada linha de item:

```tsx
{item.dof_lote_id && (
  <DofIntegrationBadge lote={item.dof_lote} />
)}
```

## 📊 USO DO SISTEMA

1. **Registrar carga**: Estoque → Lotes DOF → "Registrar Nova Carga"
2. **Criar orçamento**: Ao adicionar produto com `require_dof=true`, escolher lote
3. **Converter em venda**: Baixa automática do estoque DOF
4. **Rastrear**: Ver histórico completo do lote

## 🎨 PADRÃO DE CORES

Sistema segue custom knowledge:
- Verde = Barão das Madeiras (DOF habilitado)
- Azul = Barão dos Móveis
