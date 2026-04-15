

# Plano: 3 Planilhas de Cadastro em Massa — Barão das Madeiras

## Contexto Atual

O sistema já tem um componente `StockImportExport.tsx` com template genérico e importação funcional, mas **insuficiente** para os 3 cenários reais do negócio. O template atual não cobre variações (bitolas), DOF, nem materiais gerais de forma separada.

## As 3 Planilhas

### Planilha 1: MADEIRA COM DOF
Para madeiras com documento de origem florestal obrigatório.

| Coluna | Exemplo | Obrigatório |
|--------|---------|-------------|
| Nome | Caibro | Sim |
| Categoria | MADEIRAS MACIÇAS | Sim |
| Essência (DOF) | GARAPEIRA | Sim |
| Nome Científico | Apuleia leiocarpa | Auto-preenchido |
| Nº DOF | DOF-2025-001 | Sim |
| Espessura (mm) | 50 | Sim |
| Largura (mm) | 50 | Sim |
| Comprimentos (m) | 3,4,5,6 | Sim |
| Unidade | m³ | Sim |
| Preço Custo | 1500.00 | Sim |
| Preço Venda | 2200.00 | Sim |
| Qtd por Comprimento | 10,15,20,8 | Sim |

A aba "Referência" listará as essências DOF válidas do banco com nomes científicos.

### Planilha 2: MADEIRA SEM DOF
Madeiras que não exigem DOF (Eucalipto, Pinus, etc.).

| Coluna | Exemplo | Obrigatório |
|--------|---------|-------------|
| Nome | Eucalipto Tratado | Sim |
| Categoria | MADEIRAS | Sim |
| Essência | EUCALIPTO | Sim |
| Espessura (mm) | 80 | Sim |
| Largura (mm) | 80 | Sim |
| Comprimentos (m) | 2.5,3,4 | Sim |
| Unidade | un | Sim |
| Preço Custo | 45.00 | Sim |
| Preço Venda | 75.00 | Sim |
| Qtd por Comprimento | 50,30,20 | Sim |
| Nº NF | 12345 | Não |
| Fornecedor | Fornecedor XYZ | Não |

### Planilha 3: MATERIAL GERAL
Pregos, arames, tintas, ferragens, químicos.

| Coluna | Exemplo | Obrigatório |
|--------|---------|-------------|
| Nome | Prego 18x27 | Sim |
| SKU | PRG-18X27 | Não (auto) |
| Categoria | FERRAGENS > PREGO | Sim |
| Unidade | kg | Sim |
| Preço Custo | 12.00 | Sim |
| Preço Venda | 18.50 | Sim |
| Estoque Mínimo | 50 | Não |
| Quantidade Inicial | 200 | Sim |
| NCM | 7317.00.00 | Não |
| Fornecedor | Gerdau | Não |
| Descrição | Prego cabeça chata | Não |

## Implementação

### 1. Criar componente `ProductImportTemplates.tsx`
- Novo componente com 3 botões de download (um por planilha)
- Cada planilha XLSX gerada com `xlsx` (já instalado)
- Aba "Dados" com template preenchido com exemplos
- Aba "Referência" com listas válidas (essências DOF, categorias existentes, unidades)
- Cores do header verde (#4A7C2E) seguindo padrão Madeiras

### 2. Criar hook `useProductBulkImport.ts`
- Recebe o arquivo XLSX e identifica automaticamente o tipo (DOF, sem DOF, material) pela presença de colunas-chave
- **Madeira com DOF**: Cria produto no catálogo (`is_wood: true`, `dof_required: true`) + variação (espessura × largura) + comprimentos + cria lote DOF + entrada de estoque
- **Madeira sem DOF**: Cria produto (`is_wood: true`, `dof_required: false`) + variação + comprimentos + entrada de estoque
- **Material geral**: Cria produto (`is_wood: false`, `inventory_type: UNITARY`) + entrada de estoque direta
- Validação de dados antes de inserir (essência válida, categoria existe)
- Relatório de sucesso/erro por linha

### 3. Atualizar `StockImportExport.tsx`
- Substituir o botão "Baixar Template" único por submenu com as 3 opções
- O "Importar Planilha" existente passa a usar o novo hook com detecção automática de tipo
- Manter compatibilidade com planilhas antigas

### 4. Fluxo de dados no banco

```text
PLANILHA DOF:
  → INSERT vw_mod_stock_catalog_items (is_wood=true, dof_required=true)
  → INSERT product_variations (espessura, largura, species_id)
  → INSERT product_variation_lengths (comprimentos)
  → INSERT mod_erp_stock_dof_lotes (lote DOF)
  → INSERT vw_mod_stock_movements (entrada por comprimento)

PLANILHA SEM DOF:
  → INSERT vw_mod_stock_catalog_items (is_wood=true, dof_required=false)
  → INSERT product_variations (espessura, largura, species_id)
  → INSERT product_variation_lengths (comprimentos)
  → INSERT vw_mod_stock_movements (entrada por comprimento)

PLANILHA MATERIAL:
  → INSERT vw_mod_stock_catalog_items (is_wood=false, inventory_type=UNITARY)
  → INSERT vw_mod_stock_movements (entrada unitária)
```

### 5. Arquivos alterados/criados
- **Criar**: `src/modules/operacional/estoque/nicho/madereira/components/ProductImportTemplates.tsx`
- **Criar**: `src/modules/operacional/estoque/nicho/madereira/hooks/useProductBulkImport.ts`
- **Editar**: `src/modules/operacional/estoque/nicho/madereira/components/StockImportExport.tsx` (integrar novos templates)

## Garantias
- NENHUM arquivo do Barão dos Móveis alterado
- Dados existentes preservados (importação usa upsert por SKU)
- Essências validadas contra banco (`vw_mod_stock_species_catalog`)
- Categorias criadas automaticamente se não existirem
- `hub_company_id` e `company_id` sempre preenchidos (multi-tenant)
- Zero impacto na geração de orçamentos (produtos ficam prontos com variações e estoque)

