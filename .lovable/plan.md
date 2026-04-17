
A mensagem do usuário está vazia, mas a planilha enviada (`Produtos_Loja_separada.xlsx`) e a imagem de preview deixam claro o formato real dos dados. Vou desenhar o plano definitivo com base nas colunas visíveis.

## Colunas detectadas na planilha
Pela imagem do XLSX:
- `QUANTIDADE` → estoque inicial
- `DESCRIÇÃO DO PRODUTO` → nome
- `MEDIDA` → dimensões (ex.: "0.60X0.35X0.90", "80x40x80")
- `MADEIRA / MATERIAL / ACABAMENTO` → acabamento/material (texto livre, opcional)
- `FORNECEDOR` → fornecedor (GF, MAD ART, ACP, BELEZA, ANDERSON, etc.)
- `VALOR DE CUSTO` → preço de custo unitário (R$)
- `VALOR TOTAL CUSTO` → custo × quantidade (derivado, ignorar)
- `VALOR DE VENDA` → preço de venda unitário (R$)
- `VALOR TOTAL DE VENDA` → venda × quantidade (derivado, ignorar)

## Mapeamento para `catalog_items` (Móveis / azul)
| Coluna planilha | Campo banco |
|---|---|
| DESCRIÇÃO DO PRODUTO | `name` |
| MEDIDA | `dimensions` |
| MADEIRA / MATERIAL / ACABAMENTO | `furniture_finish` |
| FORNECEDOR | `supplier` (texto) |
| VALOR DE CUSTO | `cost` |
| VALOR DE VENDA | `price` |
| QUANTIDADE | `stock_quantity` |
| (fixo) | `unit_of_measure = 'un'` |
| (fixo) | `is_wood = false`, `dof_required = false`, `is_active = true` |
| (derivado do nome) | `furniture_type` = primeira palavra do nome (APARADOR, ARCAZ, ADEGA…) |
| (fixo) | `category = 'MÓVEIS'` (cria categoria se não existir) |

SKU será gerado automaticamente (já é o comportamento do importador).

## Plano de execução (ao aprovar, defalt mode)

1. **Abrir e validar a planilha**
   - `lov-copy user-uploads://Produtos_Loja_separada.xlsx /tmp/produtos.xlsx`
   - Ler com pandas, listar todas as abas, total de linhas, prévia de 10 linhas mapeadas.
   - Reportar total que será importado **antes** de qualquer insert.

2. **Estender o parser `general` em `useProductBulkImport.ts`** (cirúrgico)
   - Aceitar como aliases de cabeçalho (case-insensitive, com/sem acento):
     - `Descrição do Produto` / `Nome` → name
     - `Medida` / `Dimensões` → dimensions
     - `Madeira / Material / Acabamento` / `Acabamento` → furniture_finish
     - `Fornecedor` → supplier
     - `Valor de Custo` / `Preço Custo` → cost
     - `Valor de Venda` / `Preço Venda` → price
     - `Quantidade` / `Quantidade Inicial` → stock_quantity
   - Ignorar colunas `Valor Total *` (são derivadas).
   - Limpar valores monetários BR (`R$ 1.430,00` → `1430.00`).
   - Derivar `furniture_type` da primeira palavra do nome.
   - `unit_of_measure` default = `'un'` quando ausente.
   - Sem mudança nos parsers wood (DOF/sem DOF) — Madeiras (verde) intacto.

3. **Importar para Barão dos Móveis**
   - Confirmar empresa ativa = `COMPANY_CODES.MOVEIS` (`effectiveCompanyId`).
   - Auto-criar categoria `MÓVEIS` se não existir.
   - Gravar `hub_company_id` + `company_id` (RLS).
   - Aplicar regra anti-duplicação existente (categoria + nome).

4. **Validação end-to-end**
   - `/produtos/catalogo`: contagem = linhas da planilha, com `dimensions`, `furniture_finish`, `supplier` preenchidos.
   - `/produtos/estoque`: `stock_quantity` correto por item.
   - `/comercial`: criar orçamento Móveis → `StockProductSearch` lista os produtos com nome, dimensão, preço e estoque corretos; adicionar ao orçamento funciona.

## Escopo NÃO alterado
- Templates wood DOF / sem DOF: intactos.
- UI de `/produtos/catalogo`, `/produtos/estoque` e `StockImportExport`: zero mudança visual.
- Madeiras (verde): zero impacto. Móveis mantém padrão azul.
- CRM, financeiro, marketing, atendimento: intactos.

## Arquivos afetados
- `src/modules/operacional/estoque/nicho/madereira/hooks/useProductBulkImport.ts` (extensão do parser `general`).
- Nenhum outro arquivo de UI será tocado.

## Risco
Baixo. Mudança aditiva no parser. Antes de qualquer insert no banco, mostro a prévia das 10 primeiras linhas mapeadas para sua confirmação final.
