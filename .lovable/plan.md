## Problema confirmado

Ao excluir um produto no Catálogo do Barão das Madeiras, aparece "Erro desconhecido". Causa real (do console):

```
PGRST205: Could not find the table 'public.catalog_items' in the schema cache
hint: Perhaps you meant the table 'public.vw_mod_stock_catalog_items'
```

A tabela física `catalog_items` está no schema `mod_stock` (não em `public`), mas o código chama `supabase.from('catalog_items')` diretamente. O PostgREST só enxerga `public`, então toda operação de exclusão/desativação falha. Como o erro retornado é um `PostgrestError` (não `Error`), o toast mostra "Erro desconhecido".

Isso afeta também a tela "Ocorreu um erro inesperado" — o mesmo padrão errado é usado em vários pontos do módulo Catálogo (verificado: 13 ocorrências de `from(TABLES.CATALOG_ITEMS_PHYSICAL)` em hooks de mutação, hard delete e bulk delete).

## Correção

### 1. `src/core/utils/supabase-tables.ts`
Apontar `CATALOG_ITEMS_PHYSICAL` para a view pública `vw_mod_stock_catalog_items` (que tem `security_invoker=on` e aceita UPDATE em colunas simples como `is_active`). Isso corrige TODAS as 13 ocorrências de uma vez sem ter que mexer em cada arquivo.

### 2. `src/modules/operacional/catalogo/nicho/madereira/pages/Catalogo.tsx`
- `handleDelete` (linha 215): extrair mensagem de erro de forma robusta — `(err as any)?.message ?? 'Erro desconhecido'` — para que o usuário veja o erro real caso volte a acontecer.
- `handleBulkDelete` (linha 269): mesma melhoria de mensagem.
- Para o **hard delete** (DELETE físico), criar uma RPC `delete_catalog_item(p_id uuid)` em `mod_stock` com `SECURITY DEFINER` que valide `hub_company_id` do usuário, já que views com JOIN não suportam DELETE. O hard delete passa a chamar `supabase.rpc('delete_catalog_item', { p_id: id })`.

### 3. Migration SQL
Criar a função `public.delete_catalog_item(p_id uuid)` (SECURITY DEFINER) que:
- Valida que o produto pertence a uma empresa do usuário autenticado (via `core.core_user_companies`).
- Faz DELETE em `mod_stock.catalog_items` retornando boolean.

## Escopo
- Somente nicho `madereira` do módulo Catálogo.
- Zero alteração no nicho Móveis (constraint freeze go-live respeitada — Móveis não usa `TABLES.CATALOG_ITEMS_PHYSICAL`, já validado).
- Zero alteração em RLS de outras tabelas.

## Validação pós-deploy
- Soft delete (botão padrão "Excluir"): produto fica inativo e some da lista.
- Hard delete (opção "Exclusão Total"): produto e vínculos removidos.
- Bulk delete: múltiplos produtos desativados.
- Em caso de erro, toast mostra a mensagem real do banco (não mais "Erro desconhecido").