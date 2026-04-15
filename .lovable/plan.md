

# Adicionar botões de download de templates na página Gestão de Produtos (Catálogo)

## Problema
Os 3 templates de planilha (Madeira COM DOF, Madeira SEM DOF, Material Geral) só estão acessíveis na página de **Estoque**, dentro do componente `StockImportExport` (menu ⋮). Na página de **Gestão de Produtos** (`/produtos/catalogo`), onde o usuário está agora, essas opções não existem — o `dataActions` do toolbar tem apenas placeholders com `console.log`.

## Solução
Integrar o componente `StockImportExport` diretamente na toolbar da página de Catálogo (`Catalogo.tsx`), na área de ações do `ModuleDataToolbar`, tornando os templates visíveis e acessíveis na gestão de produtos.

## Implementação

### Arquivo: `src/modules/operacional/catalogo/nicho/madereira/pages/Catalogo.tsx`

1. Importar `StockImportExport` do módulo de estoque
2. Adicionar o componente na área `actions` do `ModuleDataToolbar` (seção de produtos, linha ~559), ao lado dos outros controles
3. Passar `companyId={effectiveCompanyId}`, `companyCode={companyData?.companyCode}`, e `products={productsResult.items}`
4. Manter o `dataActions` existente (exportar, limpar base) sem conflito

O resultado: o botão ⋮ com as 3 opções de template + importação/exportação aparecerá diretamente na toolbar da lista de produtos do Catálogo.

## Arquivo alterado
- `src/modules/operacional/catalogo/nicho/madereira/pages/Catalogo.tsx`

