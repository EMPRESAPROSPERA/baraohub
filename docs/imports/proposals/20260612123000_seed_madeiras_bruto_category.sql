-- NAO EXECUTAR SEM APROVACAO EXPLICITA DE @architect, @data-engineer E @qa.
-- Proposta tecnica, NAO EXECUTADA nesta fase.
--
-- Referencia minima para futura carga NON_DOF da Barao das Madeiras.
-- Escopo: criar somente a categoria/condicao operacional de estoque
-- tenant-scoped `Bruto` para:
--   hub_company_id = ca5a72d0-55af-4367-bb99-255b2c43c580
--
-- `Bruto` nao e regra comercial/orcamentaria.
-- Nao mapear `Bruto` para `Aparelhado`.
-- Nao alterar `planing_surcharge_percent`.
--
-- Fora de escopo:
-- - Nao cria produtos.
-- - Nao cria estoque.
-- - Nao cria DOF, lote, movimento ou saldo.
-- - Nao altera logica de orcamento.
-- - Nao altera regra de Aparelhado.
-- - Nao inclui Deck/beneficiados na primeira carga automatica.
-- - Nao altera unidades globais core.units.
-- - Nao altera categorias existentes.
-- - Nao altera RLS/policies.

BEGIN;

DO $$
DECLARE
  v_hub_company_id uuid := 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid;
  v_category_name text := 'Bruto';
BEGIN
  INSERT INTO mod_stock.categories (
    hub_company_id,
    name,
    description,
    is_active,
    dimension_schema,
    default_uom_code
  )
  SELECT
    v_hub_company_id,
    v_category_name,
    'Categoria/condicao operacional de estoque para futura carga NON_DOF da Barao das Madeiras.',
    true,
    NULL,
    NULL
  WHERE NOT EXISTS (
    SELECT 1
    FROM mod_stock.categories c
    WHERE c.hub_company_id = v_hub_company_id
      AND lower(c.name) = lower(v_category_name)
  );
END $$;

COMMIT;

-- Rollback planejado:
-- remover ou desativar esta categoria somente se nao houver dependencia ativa.
-- Ver docs/imports/madeiras_reference_seed_rollback.md antes de qualquer execucao.
