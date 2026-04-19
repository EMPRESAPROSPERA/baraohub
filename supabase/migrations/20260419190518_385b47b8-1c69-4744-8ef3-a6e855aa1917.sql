
-- INSTEAD OF INSERT
CREATE OR REPLACE FUNCTION public.vw_mod_crm_quote_items_insert_fn()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_crm
AS $$
BEGIN
  INSERT INTO mod_crm.mod_crm_quote_items (
    id, quote_id, product_id, product_name, product_sku,
    quantity, unit_price, total_price, description, calc_snapshot,
    dof_lote_id, unit, created_at
  ) VALUES (
    COALESCE(NEW.id, gen_random_uuid()),
    NEW.quote_id, NEW.product_id, NEW.product_name, NEW.product_code,
    NEW.quantity, NEW.unit_price, NEW.total_price, NEW.description, NEW.calc_snapshot,
    NEW.dof_lote_id, NEW.unit, COALESCE(NEW.created_at, now())
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS vw_mod_crm_quote_items_insert_trg ON public.vw_mod_crm_quote_items;
CREATE TRIGGER vw_mod_crm_quote_items_insert_trg
INSTEAD OF INSERT ON public.vw_mod_crm_quote_items
FOR EACH ROW EXECUTE FUNCTION public.vw_mod_crm_quote_items_insert_fn();

-- INSTEAD OF UPDATE (apenas roteia para mod_crm; orcamentos_itens é legado e não recebe updates aqui)
CREATE OR REPLACE FUNCTION public.vw_mod_crm_quote_items_update_fn()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_crm
AS $$
BEGIN
  UPDATE mod_crm.mod_crm_quote_items SET
    quote_id = NEW.quote_id,
    product_id = NEW.product_id,
    product_name = NEW.product_name,
    product_sku = NEW.product_code,
    quantity = NEW.quantity,
    unit_price = NEW.unit_price,
    total_price = NEW.total_price,
    description = NEW.description,
    calc_snapshot = NEW.calc_snapshot,
    dof_lote_id = NEW.dof_lote_id,
    unit = NEW.unit
  WHERE id = OLD.id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS vw_mod_crm_quote_items_update_trg ON public.vw_mod_crm_quote_items;
CREATE TRIGGER vw_mod_crm_quote_items_update_trg
INSTEAD OF UPDATE ON public.vw_mod_crm_quote_items
FOR EACH ROW EXECUTE FUNCTION public.vw_mod_crm_quote_items_update_fn();

-- INSTEAD OF DELETE
CREATE OR REPLACE FUNCTION public.vw_mod_crm_quote_items_delete_fn()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_crm
AS $$
BEGIN
  DELETE FROM mod_crm.mod_crm_quote_items WHERE id = OLD.id;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS vw_mod_crm_quote_items_delete_trg ON public.vw_mod_crm_quote_items;
CREATE TRIGGER vw_mod_crm_quote_items_delete_trg
INSTEAD OF DELETE ON public.vw_mod_crm_quote_items
FOR EACH ROW EXECUTE FUNCTION public.vw_mod_crm_quote_items_delete_fn();
