<final-text>Objetivo: corrigir o módulo de Produtos da Barão das Madeiras pela causa raiz, não por tentativa e erro.

1. Resposta direta da auditoria
- Do I know what the issue is? Sim.
- O problema real é duplo:
  1) o frontend em execução ainda está usando um bundle antigo em parte do fluxo de exclusão, porque o console continua acusando `cannot update view "vw_mod_stock_catalog_items"` dentro de `handleBulkDelete`, mas o código-fonte atual de `Catalogo.tsx` já aponta para `mod_stock.catalog_items`;
  2) a auditoria completa mostrou que o módulo de Produtos continua arquiteturalmente inconsistente: exclusão foi parcialmente movida para tabela física, porém cadastro, edição e importação ainda escrevem na view `vw_mod_stock_catalog_items`, que não é confiável para DML no banco conectado.

2. O que a auditoria confirmou
- Listagem do catálogo:
  - `Catalogo.tsx` -> `useCatalogItems.ts` -> `StockRepository.getCatalogItems()` -> `vw_mod_stock_catalog_items`
- Cadastro/edição/rascunho:
  - `GenericProductWizard.tsx` -> `useProductMutation.ts` -> `StockRepository.upsertProduct()` -> hoje ainda faz `insert/update` na view
- Exclusão:
  - `Catalogo.tsx` na fonte atual já usa `TABLES.CATALOG_ITEMS_PHYSICAL` (`mod_stock.catalog_items`)
- Importação por planilha:
  - `StockImportExport.tsx` -> `useProductBulkImport.ts` -> hoje ainda faz `insert/update` em `TABLES.CATALOG_ITEMS` (que aponta para a view)
- Templates:
  - `StockImportExport.tsx` + `ProductImportTemplates.tsx` existem e estão integrados em `Estoque.tsx`
- Precificação:
  - `registerModules.ts` já oculta `precificacao`, `precificacao-moveis` e `precificacao-madeiras`
  - se ainda aparece no frontend, o problema é sincronização de build/runtime, não ausência de filtro no source atual

3. Conclusão técnica
- A correção anterior da exclusão foi insuficiente porque só tratou um pedaço do módulo.
- O módulo inteiro de Produtos precisa seguir uma regra única:
  - SELECT pela view
  - INSERT/UPDATE/DELETE pela tabela física
- Enquanto `StockRepository.upsertProduct()` e `useProductBulkImport()` continuarem escrevendo na view, o módulo seguirá instável mesmo que a exclusão seja corrigida.

4. Plano de implementação cirúrgico
- Ajustar `StockRepository.upsertProduct()` para gravar em `mod_stock.catalog_items` no fallback Supabase, preservando a leitura pela view.
- Ajustar `useProductBulkImport()` para inserir/atualizar produtos na tabela física, e não mais em `TABLES.CATALOG_ITEMS`.
- Revisar `Catalogo.tsx` para garantir que a exclusão em massa e individual:
  - use `effectiveCompanyId`
  - filtre por `id` + `hub_company_id`
  - invalide catálogo e consultas relacionadas de estoque
- Validar payloads de escrita para respeitar multi-tenant/RLS, inclusive a exigência de `hub_company_id` e, se necessário no fluxo atual, `company_id`.
- Não mexer em layout, navegação geral, outros módulos nem refatorar o sistema inteiro.

5. Arquivos que precisam entrar na correção
- `src/modules/operacional/estoque/nicho/madereira/repositories/StockRepository.ts`
- `src/modules/operacional/estoque/nicho/madereira/hooks/useProductBulkImport.ts`
- `src/modules/operacional/catalogo/nicho/madereira/pages/Catalogo.tsx`

6. Arquivos auditados como evidência
- `src/modules/operacional/catalogo/nicho/madereira/pages/Catalogo.tsx`
- `src/modules/operacional/catalogo/nicho/madereira/hooks/useCatalogItems.ts`
- `src/modules/operacional/catalogo/comum/hooks/useProductMutation.ts`
- `src/modules/operacional/catalogo/comum/components/ProductWizard/GenericProductWizard.tsx`
- `src/modules/operacional/estoque/nicho/madereira/repositories/StockRepository.ts`
- `src/modules/operacional/estoque/nicho/madereira/hooks/useProductBulkImport.ts`
- `src/modules/operacional/estoque/nicho/madereira/components/StockImportExport.tsx`
- `src/modules/operacional/estoque/nicho/madereira/components/ProductImportTemplates.tsx`
- `src/modules/operacional/estoque/nicho/madereira/pages/Estoque.tsx`
- `src/core/systems/bootstrap/registerModules.ts`
- configs de Precificação Madeiras/Móveis

7. Resultado esperado após a correção
- Excluir produtos volta a funcionar de forma confiável
- Cadastro, edição e importação deixam de depender da view problemática
- Catálogo e Estoque continuam sincronizados porque a leitura permanece na view
- O diagnóstico de “Precificação ainda aparece” e “templates só no preview” fica isolado como problema de build/publicação em runtime, não de ausência de código no source atual

8. Verificação obrigatória depois da implementação
- excluir 1 produto
- excluir vários produtos
- criar produto novo
- editar produto existente
- importar planilha
- abrir Estoque e confirmar o menu de templates
- validar preview e produção após publish/update para confirmar que o bundle ativo finalmente corresponde ao código auditado</final-text>