

## Causa-raiz
`ConfiguracoesFinanceiras.tsx` faz INSERT/DELETE em `public.mod_finance_chart_categories` e `public.mod_finance_chart_subcategories`, **tabelas que não existem no schema público**. As tabelas reais estão em `mod_finance.chart_categories` / `mod_finance.chart_subcategories` (não expostas via PostgREST). As views `vw_mod_finance_chart_*` existem só para SELECT, sem rules de DML.

→ Erro: *"Could not find the table 'public.mod_finance_chart_subcategories' in the schema cache"*.

Adicionalmente, as views não têm coluna de ordenação hierárquica (mostradas alfabeticamente, como no screenshot).

## Correção (escopo cirúrgico)

### 1. Migration — INSTEAD OF rules nas duas views
Padrão já usado no projeto (memória `view-dml-persistence-rules`):

```sql
-- Categorias
CREATE OR REPLACE RULE vw_chart_categories_insert AS
ON INSERT TO public.vw_mod_finance_chart_categories DO INSTEAD
  INSERT INTO mod_finance.chart_categories (hub_company_id, name, account_type)
  VALUES (NEW.hub_company_id, NEW.name, NEW.account_type)
  RETURNING *;

CREATE OR REPLACE RULE vw_chart_categories_delete AS
ON DELETE TO public.vw_mod_finance_chart_categories DO INSTEAD
  DELETE FROM mod_finance.chart_categories WHERE id = OLD.id RETURNING *;

-- Subcategorias (mesmo padrão com category_id)
CREATE OR REPLACE RULE vw_chart_subcategories_insert ...
CREATE OR REPLACE RULE vw_chart_subcategories_delete ...
```

### 2. Frontend — apontar mutations para as views (fonte única)
Em `ConfiguracoesFinanceiras.tsx` (linhas 396, 413, 428, 445):
- `.from('mod_finance_chart_categories')` → `.from('vw_mod_finance_chart_categories')`
- `.from('mod_finance_chart_subcategories')` → `.from('vw_mod_finance_chart_subcategories')`

Assim INSERT/SELECT/DELETE compartilham a mesma view (cache key `['chart-categories', companyId]` já correto).

## Validação
- `/financeiro?config_tab=categorias-padrao`: erro desaparece, lista carrega.
- Criar nova categoria → aparece na lista sem reload.
- Excluir → some da lista.
- Madeiras intacto (RLS por `hub_company_id`).

## Escopo NÃO alterado
Schema base, RLS, código Madeiras, tema azul/verde.

## Risco
Baixo. Rules INSTEAD OF é padrão recorrente no projeto.

