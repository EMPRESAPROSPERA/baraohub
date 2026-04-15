
Objetivo: corrigir pela causa raiz a tela branca do preview e fazer os 3 templates aparecerem na Gestão de Produtos.

1. Resposta direta
- Do I know what the issue is? Sim.
- Há 2 problemas reais e separados:
  1) `src/modules/operacional/catalogo/nicho/madereira/pages/Catalogo.tsx` tem erro de execução: `useProductBulkImport(effectiveCompanyId)` é chamado antes de `effectiveCompanyId` ser declarado. Isso pode quebrar a rota do Catálogo antes da toolbar renderizar.
  2) O preview está instável por bundle/cache do Vite. O log mostra `server connection lost` e `Pre-transform error: Failed to load url /node_modules/.vite/deps/react-dom_client.js...`, o que explica a tela branca/stale preview.
- Os 3 templates já existem no source atual do Catálogo em `dataActions.options`. Ou seja: o menu não está faltando no código; ele não está chegando corretamente ao frontend em execução.
- O preview atual também está em `/auth`, então nessa rota os templates nunca aparecerão até voltar para `/produtos/catalogo/produtos`.

2. Correção proposta
- Ajustar `Catalogo.tsx` para declarar `effectiveCompanyId` antes de qualquer hook/callback que o utilize.
- Proteger as ações de importar/exportar/baixar template para não executarem sem `effectiveCompanyId`.
- Manter o menu atual da Gestão de Dados com estas 3 opções visíveis:
  - Template: Madeira COM DOF
  - Template: Madeira SEM DOF
  - Template: Material Geral
- Não alterar `ModuleDataToolbar`: ele já suporta `dataActions.options`.
- Não alterar `ProductImportTemplates.tsx`: os geradores das planilhas já existem e estão corretos.

3. Trabalho necessário no ambiente
- Depois da correção do `Catalogo.tsx`, sincronizar o frontend ativo do preview para tirar o estado branco/stale do Vite.
- Validar o preview já logado e na rota correta `/produtos/catalogo/produtos`.
- Publicar com `Publish -> Update` para a produção refletir o frontend novo.

4. Arquivos envolvidos
- Alterar: `src/modules/operacional/catalogo/nicho/madereira/pages/Catalogo.tsx`
- Auditado sem mudança: `src/core/ui/Layout/module-ui/ModuleDataToolbar.tsx`
- Auditado sem mudança: `src/modules/operacional/estoque/nicho/madereira/components/ProductImportTemplates.tsx`

5. Verificação obrigatória após implementar
- Preview abrir sem tela branca
- Login concluído
- Acesso em `/produtos/catalogo/produtos`
- Menu de 3 pontos da Gestão de Dados abrindo
- As 3 planilhas visíveis
- Download das 3 planilhas funcionando
- Importação por planilha funcionando
- Preview e produção exibindo o mesmo menu após `Update`

6. Escopo
- Correção cirúrgica apenas no módulo de Produtos/Catálogo e na sincronização do bundle ativo
- Sem refatoração global, sem alterar outros módulos, sem unificar Madeiras/Móveis
