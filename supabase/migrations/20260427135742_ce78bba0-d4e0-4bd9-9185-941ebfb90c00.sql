CREATE OR REPLACE FUNCTION public.delete_catalog_item(p_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_stock, core
AS $$
DECLARE
  v_company uuid;
  v_is_admin boolean;
  v_allowed boolean;
BEGIN
  SELECT hub_company_id INTO v_company
  FROM mod_stock.catalog_items
  WHERE id = p_id;

  IF v_company IS NULL THEN
    RAISE EXCEPTION 'Produto não encontrado';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM core.profiles
    WHERE user_id = auth.uid()
      AND role IN ('superadmin'::core.core_user_role, 'admin'::core.core_user_role)
  ) INTO v_is_admin;

  SELECT v_is_admin OR EXISTS (
    SELECT 1 FROM core.core_user_companies
    WHERE user_id = auth.uid() AND company_id = v_company
  ) INTO v_allowed;

  IF NOT v_allowed THEN
    RAISE EXCEPTION 'Sem permissão para excluir este produto';
  END IF;

  DELETE FROM mod_stock.catalog_items WHERE id = p_id;
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_catalog_item(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_catalog_item(uuid) TO authenticated;