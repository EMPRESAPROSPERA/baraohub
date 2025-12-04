# Origem dos Dados: Madeira nos Produtos

**Data:** 27/11/2024  
**Status:** ✅ Migração completa - Dados vêm da tabela `mod_estoque_produto_madeira`

## 📊 Origem dos Dados Após Migração

Após a migração concluída, as informações de madeira (essência) nos produtos vêm de **DUAS fontes**, com priorização:

### 1️⃣ **Fonte Principal (Prioridade):** `mod_estoque_produto_madeira` via `madeira_id`

- **Campo:** `products.madeira_id` (FK → `mod_estoque_produto_madeira.id`)
- **Join:** Supabase retorna como objeto aninhado `madeira`
- **Dados disponíveis:**
  - `madeira.nome_popular` - Ex: "Pinus", "Angelim", "Cambará Rosa"
  - `madeira.nome_cientifico` - Ex: "Pinus elliottii", "Hymenolobium petraeum"
  - `madeira.tipo_origem` - "nativa" ou "exotica"
  - `madeira.trabalhamos_com` - true/false

### 2️⃣ **Fonte Secundária (Fallback):** `products.wood_essence` (campo legado)

- **Campo:** `products.wood_essence` (texto legado)
- **Usado apenas quando:** `madeira_id` é NULL ou o join não retorna dados
- **Formato:** Texto em maiúsculas - Ex: "PINUS", "ANGELIM", "CAMBARA ROSA"

## 🔄 Fluxo de Dados no Código

### Query no Supabase (linha 79-85):
```typescript
supabase
  .from('products')
  .select(`
    *,
    companies:company_id(name, code),
    madeira:madeira_id(id, nome_popular, nome_cientifico, tipo_origem, trabalhamos_com)
  `)
```

### Processamento (linha 109-132):
```typescript
const items = data.map(p => {
  // Processar join de madeira
  const madeiraJoin = p.madeira;
  const madeiraData = Array.isArray(madeiraJoin) ? madeiraJoin[0] : madeiraJoin;
  
  return {
    ...p,
    // Priorizar nome da madeira do join sobre wood_essence legado
    woodEssence: madeiraData?.nome_popular || p.wood_essence || '',
    madeira: madeiraData, // Objeto completo da madeira
    madeira_id: p.madeira_id
  };
});
```

### Exibição na Tabela (linha 846-856):
```typescript
{product.madeira?.nome_popular || product.woodEssence ? (
  <div>
    <span>{product.madeira?.nome_popular || product.woodEssence}</span>
    {product.madeira?.nome_cientifico && (
      <span>{product.madeira.nome_cientifico}</span>
    )}
  </div>
) : '-'}
```

## ✅ Status Atual Após Migração

| Métrica | Valor | Status |
|---------|-------|--------|
| **Total de produtos com madeira** | 326 | ✅ 100% |
| **Produtos usando `madeira_id` (FK)** | 326 | ✅ 100% |
| **Produtos usando `wood_essence` (legado)** | 0 (apenas fallback) | ✅ OK |

## 📝 Exemplos de Dados

### Produto com PINUS:
- **`wood_essence`:** "PINUS" (legado, mantido por compatibilidade)
- **`madeira_id`:** "4739c3cc-a211-442c-887d-2c80689c8cf0" ✅
- **`madeira.nome_popular`:** "Pinus" ✅ **(Exibido na tela)**
- **`madeira.nome_cientifico`:** "Pinus elliottii" ✅ **(Exibido na tela)**

### Produto com ANGELIM:
- **`wood_essence`:** "ANGELIM" (legado, mantido por compatibilidade)
- **`madeira_id`:** "bddb79c6-21a0-4e07-aae4-a5d43d0ac8a6" ✅
- **`madeira.nome_popular`:** "Angelim" ✅ **(Exibido na tela)**
- **`madeira.nome_cientifico`:** "Hymenolobium petraeum" ✅ **(Exibido na tela)**

## 🎯 Conclusão

**Agora as informações de madeira vêm da tabela `mod_estoque_produto_madeira`** através do join com `madeira_id`. 

Os nomes exibidos são os normalizados da tabela de madeiras:
- ✅ "Pinus" (não mais "PINUS")
- ✅ "Angelim" (não mais "ANGELIM")
- ✅ "Cambará Rosa" (com acentuação correta)
- ✅ Nomes científicos são exibidos quando disponíveis

O campo `wood_essence` é mantido apenas como fallback/legado, mas não é mais a fonte primária de dados.

