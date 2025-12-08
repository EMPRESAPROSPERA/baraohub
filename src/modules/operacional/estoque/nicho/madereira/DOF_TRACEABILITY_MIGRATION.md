# ✅ Migration: Rastreabilidade DOF Completa

## Resumo
Migration executada com sucesso em **26/11/2025** adicionando rastreabilidade completa do DOF (número + cor) em todas as etapas do workflow: Orçamentos → Produção → Entregas.

---

## 🗄️ Alterações no Banco de Dados

### Colunas Adicionadas

#### 1. `mod_comercial_orcamentos_itens`
- `dof_lote_id` (UUID) - FK para `mod_erp_stock_dof_lotes`
- `dof_number` (VARCHAR 100) - Número do DOF
- `dof_color_tag` (VARCHAR 50) - Cor identificadora

#### 2. `production_orders`
- `dof_lote_id` (UUID) - FK para `mod_erp_stock_dof_lotes`
- `dof_number` (VARCHAR 100) - Número do DOF
- `dof_color_tag` (VARCHAR 50) - Cor identificadora

#### 3. `deliveries`
- `dof_lote_id` (UUID) - FK para `mod_erp_stock_dof_lotes`
- `dof_number` (VARCHAR 100) - Número do DOF
- `dof_color_tag` (VARCHAR 50) - Cor identificadora

### Índices Criados
- `idx_quote_items_dof_lote` - Performance em JOINs
- `idx_production_orders_dof_lote` - Performance em JOINs
- `idx_deliveries_dof_lote` - Performance em JOINs
- `idx_quote_items_dof_number` - Busca por número DOF
- `idx_production_orders_dof_number` - Busca por número DOF
- `idx_deliveries_dof_number` - Busca por número DOF

---

## 🔄 Fluxo de Propagação

### 1️⃣ Orçamento → Produção (✅ Implementado)
**Arquivo:** `WoodQuotationModule.tsx` (linhas 703-716, 818-830)

Quando item é adicionado ao orçamento:
```typescript
{
  dof_lote_id: item.dof_lote_id,
  dof_number: item.dof_lote?.dof_number,
  dof_color_tag: item.dof_lote?.color_tag,
}
```

Quando orçamento é aprovado → cria ordem de produção:
```typescript
{
  dof_lote_id: item.dof_lote_id,
  dof_number: item.dof_number,
  dof_color_tag: item.dof_color_tag,
}
```

### 2️⃣ Produção → Entrega (⚠️ Pendente)
**Onde implementar:** Trigger ou função que cria entrega após QC approval

Quando QC aprova → criar entrega com:
```sql
INSERT INTO deliveries (
  ...,
  dof_lote_id,
  dof_number,
  dof_color_tag
) 
SELECT 
  ...,
  po.dof_lote_id,
  po.dof_number,
  po.dof_color_tag
FROM production_orders po
WHERE po.id = <production_order_id>;
```

---

## 🎨 Badges Visuais (✅ Implementado)

### Componentes Atualizados

#### 1. `ProductionOrderCard.tsx`
Badge DOF exibido no título do card de produção (linha 263-272)

#### 2. `DeliveryCard.tsx`
Badge DOF exibido no título do card de entrega (linha 286-296)

#### 3. `WoodQuotationModule.tsx`
Badge DOF já exibido na tabela de itens do orçamento (linha 1968-1972)

---

## 📋 Query de Rastreamento Completo

Para rastrear uma carga DOF em todo o fluxo:

```sql
SELECT 
  'Orçamento' as etapa,
  qi.id,
  qi.product_name,
  qi.quantity,
  qi.dof_number,
  qi.dof_color_tag,
  q.customer_name,
  q.created_at
FROM mod_comercial_orcamentos_itens qi
JOIN mod_comercial_orcamentos_propostas q ON qi.quote_id = q.id
WHERE qi.dof_number = 'DOF_123456'

UNION ALL

SELECT 
  'Produção' as etapa,
  po.id,
  po.product_name,
  po.quantity::text,
  po.dof_number,
  po.dof_color_tag,
  po.status,
  po.created_at
FROM production_orders po
WHERE po.dof_number = 'DOF_123456'

UNION ALL

SELECT 
  'Entrega' as etapa,
  d.id,
  d.notes as product_name,
  NULL::text as quantity,
  d.dof_number,
  d.dof_color_tag,
  d.status,
  d.created_at
FROM deliveries d
WHERE d.dof_number = 'DOF_123456'
ORDER BY created_at;
```

---

## ✅ Status da Implementação

| Etapa | Status | Arquivo |
|-------|--------|---------|
| Migration SQL | ✅ Executado | Migration aplicada |
| Orçamento → Salvar DOF | ✅ OK | WoodQuotationModule.tsx L703-716 |
| Orçamento → Produção | ✅ OK | WoodQuotationModule.tsx L818-830 |
| Produção → Entrega | ⚠️ Pendente | Trigger ou serviço de QC |
| Badge em Orçamento | ✅ OK | WoodQuotationModule.tsx L1968 |
| Badge em Produção | ✅ OK | ProductionOrderCard.tsx L263 |
| Badge em Entrega | ✅ OK | DeliveryCard.tsx L286 |

---

## 🔧 Próximos Passos

1. **Implementar propagação Produção → Entrega**
   - Localizar onde entregas são criadas após QC approval
   - Adicionar campos DOF no INSERT de `deliveries`
   - Copiar dados da `production_orders` relacionada

2. **Testar fluxo completo**
   - Criar orçamento com produto DOF
   - Aprovar → verificar ordem de produção tem DOF
   - QC aprovar → verificar entrega tem DOF
   - Validar badges em todas as telas

3. **Query de relatório**
   - Criar view ou função para rastreamento rápido por DOF
   - Dashboard mostrando ciclo de vida de cada lote DOF
