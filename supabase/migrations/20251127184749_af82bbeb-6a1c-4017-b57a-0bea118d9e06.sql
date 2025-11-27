-- Corrigir policies de INSERT e UPDATE da tabela product_categories
-- O problema: subquery referencia product_categories.hub_company_id dentro de core_user_companies

-- Recriar policy de INSERT com subquery correta
DROP POLICY IF EXISTS "Users can create product categories for their company" ON public.product_categories;
CREATE POLICY "Users can create product categories for their company"
ON public.product_categories
FOR INSERT
WITH CHECK (
  can_manage_categories()
  AND (
    company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
    OR hub_company_id IN (SELECT company_id FROM core_user_companies WHERE user_id = auth.uid())
  )
);

-- Recriar policy de UPDATE com subquery correta
DROP POLICY IF EXISTS "Users can update product categories from their company" ON public.product_categories;
CREATE POLICY "Users can update product categories from their company"
ON public.product_categories
FOR UPDATE
USING (
  can_manage_categories()
  AND (
    company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
    OR hub_company_id IN (SELECT company_id FROM core_user_companies WHERE user_id = auth.uid())
  )
)
WITH CHECK (
  can_manage_categories()
  AND (
    company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
    OR hub_company_id IN (SELECT company_id FROM core_user_companies WHERE user_id = auth.uid())
  )
);