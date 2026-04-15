
Objetivo: fazer uma correção cirúrgica e confiável no fluxo de exclusão de produtos da Barão das Madeiras, baseada na arquitetura real de Catálogo + Estoque, sem tentativa e erro.

1. Diagnóstico consolidado
- O erro atual acontece no fluxo de exclusão em massa do Catálogo (`Catalogo.tsx`), mas o impacto é percebido no Estoque porque ambos consomem a mesma fonte de dados.
- A listagem de produtos em Catálogo e a hierarquia do Estoque vêm da view `public.vw_mod_stock_catalog_items`, via `useCatalogItems` -> `stockRepository.getCatalogItems(...)`.
- O console confirma a causa imediata: `cannot update view "vw_mod_stock_catalog_items"`.
- Isso indica que, no ambiente efetivamente em uso, a view não está aceitando `UPDATE`, apesar de existirem migrations antigas tentando torná-la editável.
- Há forte sinal de divergência entre código/migrations históricas e o banco realmente ativo, então a correção não deve assumir que o trigger da view existe ou está funcional.

2. Como o processo funciona hoje
- Cadastro/edição:
  - `GenericProductWizard` -> `useProductMutation`
  - `useProductMutation` chama `stockRepository.upsertProduct(...)`
  - `upsertProduct` grava em `vw_mod_stock_catalog_items` no fallback Supabase
- Listagem:
  - `useCatalogItems` busca `vw_mod_stock_catalog_items`
- Dashboard de estoque:
  - `StockDashboard` e `StockHierarchyList` também dependem dessa mesma view
- Limpeza total:
  - `rpc_clear_catalog(p_company_id)` apaga histórico e depois remove `mod_stock.catalog_items`
- Exclusão individual/lógica:
  - `handleDelete` usa `update({ is_active: false })` na view
- Exclusão em massa:
  - `handleBulkDelete` busca o registro e tenta `update({ ...data, is_active: false })` na view
- Portanto, o gargalo real é: o frontend está tentando fazer soft delete numa view que, no banco atual, não é atualizável.

3. Causa raiz mais provável
- A estratégia anterior de “mandar o objeto completo” não resolve se a view não tiver `INSTEAD OF UPDATE` válido no banco atual.
- Como existem várias migrations concorrentes/redefinições da mesma view, o estado final do banco pode ter perdido trigger, regra, ou permissões.
- O problema é estrutural de persistência, não apenas da tela.

4. Correção proposta
- Trocar a exclusão de produtos para um caminho estável que não dependa de `UPDATE` na view:
  - preferir operação direta na tabela física `mod_stock.catalog_items` para soft delete, usando `TABLES.CATALOG_ITEMS_PHYSICAL`
  - sempre filtrar por `id` + `hub_company_id = effectiveCompanyId`
- Aplicar isso em:
  - `handleDelete`
  - `handleBulkDelete`
- Manter a listagem pela view, mas a exclusão pela tabela física, em linha com a memória do projeto: DML deve preferir tabelas-base quando a view não for confiável para escrita.

5. Auditoria adicional antes de implementar
- Verificar se há outros pontos de exclusão/desativação de produto no módulo Madeiras usando a view por engano.
- Validar se o cache invalidado cobre ambos os contextos:
  - `['catalog-items', ...]`
  - consultas do estoque que reutilizam produtos/listagens
- Revisar feedback de erro para distinguir:
  - erro de permissão/RLS
  - erro de vínculo
  - item não encontrado

6. Implementação planejada
- Arquivo principal:
  - `src/modules/operacional/catalogo/nicho/madereira/pages/Catalogo.tsx`
- Ajustes:
  - substituir soft delete via `TABLES.CATALOG_ITEMS` por update via `TABLES.CATALOG_ITEMS_PHYSICAL`
  - garantir filtro por `effectiveCompanyId`
  - simplificar bulk delete para update direto na tabela física, sem roundtrip para ler o registro inteiro
  - melhorar logs/toasts para expor causa real caso ainda falhe
- Se necessário após inspeção final:
  - revisar `stockRepository.upsertProduct(...)` separadamente, mas isso fica fora do escopo imediato da exclusão, a menos que a auditoria mostre que o mesmo bug afeta edição.

7. Resultado esperado
- Excluir/desativar produtos volta a funcionar
- Catálogo e Estoque permanecem sincronizados, pois ambos leem da mesma view
- A correção fica resistente mesmo se a view continuar sem trigger de update no banco
- Escopo preservado: apenas fluxo de exclusão de produtos Madeiras, sem refatoração global

8. Observação técnica importante
- Se, após a correção no frontend, a tabela física também bloquear `UPDATE`, então a próxima etapa será auditar RLS/políticas da tabela real no banco conectado. Mas a evidência atual aponta primeiro para falha de escrita na view, e esse é o caminho mais seguro e cirúrgico para corrigir.

