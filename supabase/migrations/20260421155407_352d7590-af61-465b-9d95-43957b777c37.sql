-- Fix RLS for mod_stock.catalog_item_categories (junction table N:N).
-- Tabela não tem hub_company_id; tenant é validado via join com mod_stock.catalog_items.
-- Sintoma: "new row violates row-level security policy" em INSERT durante save de produto.
-- Causa: RLS habilitado, zero policies registradas → tudo é negado.

-- Idempotência: drop antes de recriar
DROP POLICY IF EXISTS "catalog_item_categories_select_by_item_tenant" ON mod_stock.catalog_item_categories;
DROP POLICY IF EXISTS "catalog_item_categories_insert_by_item_tenant" ON mod_stock.catalog_item_categories;
DROP POLICY IF EXISTS "catalog_item_categories_update_by_item_tenant" ON mod_stock.catalog_item_categories;
DROP POLICY IF EXISTS "catalog_item_categories_delete_by_item_tenant" ON mod_stock.catalog_item_categories;

-- SELECT: usuário enxerga vínculo se enxerga o catalog_item correspondente
CREATE POLICY "catalog_item_categories_select_by_item_tenant"
ON mod_stock.catalog_item_categories
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM mod_stock.catalog_items ci
    WHERE ci.id = catalog_item_categories.catalog_item_id
      AND (
        ci.hub_company_id IN (
          SELECT company_id FROM core.core_user_companies WHERE user_id = auth.uid()
        )
        OR EXISTS (
          SELECT 1 FROM core.profiles p
          WHERE p.user_id = auth.uid()
            AND p.role IN ('superadmin'::core_user_role, 'admin'::core_user_role)
        )
      )
  )
);

-- INSERT: só permite vincular categoria a item que pertence à empresa do usuário
CREATE POLICY "catalog_item_categories_insert_by_item_tenant"
ON mod_stock.catalog_item_categories
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM mod_stock.catalog_items ci
    WHERE ci.id = catalog_item_categories.catalog_item_id
      AND (
        ci.hub_company_id IN (
          SELECT company_id FROM core.core_user_companies WHERE user_id = auth.uid()
        )
        OR EXISTS (
          SELECT 1 FROM core.profiles p
          WHERE p.user_id = auth.uid()
            AND p.role IN ('superadmin'::core_user_role, 'admin'::core_user_role)
        )
      )
  )
);

-- UPDATE: idem
CREATE POLICY "catalog_item_categories_update_by_item_tenant"
ON mod_stock.catalog_item_categories
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM mod_stock.catalog_items ci
    WHERE ci.id = catalog_item_categories.catalog_item_id
      AND (
        ci.hub_company_id IN (
          SELECT company_id FROM core.core_user_companies WHERE user_id = auth.uid()
        )
        OR EXISTS (
          SELECT 1 FROM core.profiles p
          WHERE p.user_id = auth.uid()
            AND p.role IN ('superadmin'::core_user_role, 'admin'::core_user_role)
        )
      )
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM mod_stock.catalog_items ci
    WHERE ci.id = catalog_item_categories.catalog_item_id
      AND (
        ci.hub_company_id IN (
          SELECT company_id FROM core.core_user_companies WHERE user_id = auth.uid()
        )
        OR EXISTS (
          SELECT 1 FROM core.profiles p
          WHERE p.user_id = auth.uid()
            AND p.role IN ('superadmin'::core_user_role, 'admin'::core_user_role)
        )
      )
  )
);

-- DELETE: idem (necessário para o DELETE prévio do sync N:N no StockRepository)
CREATE POLICY "catalog_item_categories_delete_by_item_tenant"
ON mod_stock.catalog_item_categories
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM mod_stock.catalog_items ci
    WHERE ci.id = catalog_item_categories.catalog_item_id
      AND (
        ci.hub_company_id IN (
          SELECT company_id FROM core.core_user_companies WHERE user_id = auth.uid()
        )
        OR EXISTS (
          SELECT 1 FROM core.profiles p
          WHERE p.user_id = auth.uid()
            AND p.role IN ('superadmin'::core_user_role, 'admin'::core_user_role)
        )
      )
  )
);