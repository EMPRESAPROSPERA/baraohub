-- P0 FIX: Roteamento dinâmico do trigger da vw_mod_crm_quote_items
-- Causa raiz: trigger sempre insere em mod_crm.mod_crm_quote_items, mas o cabeçalho
-- da UI nova nasce em mod_comercial.orcamentos_propostas → itens ficam órfãos.
-- Solução: detectar onde o quote_id existe e rotear o DML para a tabela correta.

-- =========================================================================
-- INSERT FUNCTION
-- =========================================================================
CREATE OR REPLACE FUNCTION public.vw_mod_crm_quote_items_insert_fn()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_comercial, mod_crm
AS $$
DECLARE
  v_exists_comercial boolean := false;
  v_exists_crm boolean := false;
  v_new_id uuid;
BEGIN
  -- Detect where the quote header lives
  SELECT EXISTS (
    SELECT 1 FROM mod_comercial.orcamentos_propostas WHERE id = NEW.quote_id
  ) INTO v_exists_comercial;

  IF NOT v_exists_comercial THEN
    SELECT EXISTS (
      SELECT 1 FROM mod_crm.mod_crm_quotes WHERE id = NEW.quote_id
    ) INTO v_exists_crm;
  END IF;

  -- Route to mod_comercial.orcamentos_itens
  IF v_exists_comercial THEN
    INSERT INTO mod_comercial.orcamentos_itens (
      id,
      orcamento_id,
      product_id,
      product_code,
      product_name,
      product_description,
      quantity,
      unit,
      unit_price,
      discount_percent,
      discount_value,
      total_price,
      notes,
      hub_company_id,
      created_at,
      updated_at
    ) VALUES (
      COALESCE(NEW.id, gen_random_uuid()),
      NEW.quote_id,
      NEW.product_id,
      COALESCE(NEW.product_code, NEW.product_sku),
      NEW.product_name,
      NEW.product_description,
      COALESCE(NEW.quantity, 1),
      NEW.unit,
      COALESCE(NEW.unit_price, 0),
      COALESCE(NEW.discount_percent, 0),
      COALESCE(NEW.discount_value, 0),
      COALESCE(NEW.total_price, COALESCE(NEW.quantity, 1) * COALESCE(NEW.unit_price, 0)),
      NEW.notes,
      NEW.hub_company_id,
      COALESCE(NEW.created_at, now()),
      COALESCE(NEW.updated_at, now())
    )
    RETURNING id INTO v_new_id;

    NEW.id := v_new_id;
    RETURN NEW;
  END IF;

  -- Route to mod_crm.mod_crm_quote_items (legacy CRM path)
  IF v_exists_crm THEN
    INSERT INTO mod_crm.mod_crm_quote_items (
      id,
      quote_id,
      product_id,
      product_sku,
      product_name,
      product_description,
      quantity,
      unit,
      unit_price,
      discount_percent,
      discount_value,
      total_price,
      notes,
      hub_company_id,
      created_at,
      updated_at
    ) VALUES (
      COALESCE(NEW.id, gen_random_uuid()),
      NEW.quote_id,
      NEW.product_id,
      COALESCE(NEW.product_code, NEW.product_sku),
      NEW.product_name,
      NEW.product_description,
      COALESCE(NEW.quantity, 1),
      NEW.unit,
      COALESCE(NEW.unit_price, 0),
      COALESCE(NEW.discount_percent, 0),
      COALESCE(NEW.discount_value, 0),
      COALESCE(NEW.total_price, COALESCE(NEW.quantity, 1) * COALESCE(NEW.unit_price, 0)),
      NEW.notes,
      NEW.hub_company_id,
      COALESCE(NEW.created_at, now()),
      COALESCE(NEW.updated_at, now())
    )
    RETURNING id INTO v_new_id;

    NEW.id := v_new_id;
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'quote_id % não encontrado em mod_comercial.orcamentos_propostas nem em mod_crm.mod_crm_quotes', NEW.quote_id;
END;
$$;

-- =========================================================================
-- UPDATE FUNCTION
-- =========================================================================
CREATE OR REPLACE FUNCTION public.vw_mod_crm_quote_items_update_fn()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_comercial, mod_crm
AS $$
DECLARE
  v_in_comercial boolean := false;
  v_in_crm boolean := false;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM mod_comercial.orcamentos_itens WHERE id = OLD.id
  ) INTO v_in_comercial;

  IF NOT v_in_comercial THEN
    SELECT EXISTS (
      SELECT 1 FROM mod_crm.mod_crm_quote_items WHERE id = OLD.id
    ) INTO v_in_crm;
  END IF;

  IF v_in_comercial THEN
    UPDATE mod_comercial.orcamentos_itens SET
      product_id          = NEW.product_id,
      product_code        = COALESCE(NEW.product_code, NEW.product_sku),
      product_name        = NEW.product_name,
      product_description = NEW.product_description,
      quantity            = COALESCE(NEW.quantity, 1),
      unit                = NEW.unit,
      unit_price          = COALESCE(NEW.unit_price, 0),
      discount_percent    = COALESCE(NEW.discount_percent, 0),
      discount_value      = COALESCE(NEW.discount_value, 0),
      total_price         = COALESCE(NEW.total_price, COALESCE(NEW.quantity, 1) * COALESCE(NEW.unit_price, 0)),
      notes               = NEW.notes,
      updated_at          = now()
    WHERE id = OLD.id;
    RETURN NEW;
  END IF;

  IF v_in_crm THEN
    UPDATE mod_crm.mod_crm_quote_items SET
      product_id          = NEW.product_id,
      product_sku         = COALESCE(NEW.product_code, NEW.product_sku),
      product_name        = NEW.product_name,
      product_description = NEW.product_description,
      quantity            = COALESCE(NEW.quantity, 1),
      unit                = NEW.unit,
      unit_price          = COALESCE(NEW.unit_price, 0),
      discount_percent    = COALESCE(NEW.discount_percent, 0),
      discount_value      = COALESCE(NEW.discount_value, 0),
      total_price         = COALESCE(NEW.total_price, COALESCE(NEW.quantity, 1) * COALESCE(NEW.unit_price, 0)),
      notes               = NEW.notes,
      updated_at          = now()
    WHERE id = OLD.id;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

-- =========================================================================
-- DELETE FUNCTION
-- =========================================================================
CREATE OR REPLACE FUNCTION public.vw_mod_crm_quote_items_delete_fn()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_comercial, mod_crm
AS $$
BEGIN
  DELETE FROM mod_comercial.orcamentos_itens WHERE id = OLD.id;
  IF NOT FOUND THEN
    DELETE FROM mod_crm.mod_crm_quote_items WHERE id = OLD.id;
  END IF;
  RETURN OLD;
END;
$$;

-- =========================================================================
-- (Re)attach INSTEAD OF triggers to the view
-- =========================================================================
DROP TRIGGER IF EXISTS vw_mod_crm_quote_items_insert_trg ON public.vw_mod_crm_quote_items;
DROP TRIGGER IF EXISTS vw_mod_crm_quote_items_update_trg ON public.vw_mod_crm_quote_items;
DROP TRIGGER IF EXISTS vw_mod_crm_quote_items_delete_trg ON public.vw_mod_crm_quote_items;

CREATE TRIGGER vw_mod_crm_quote_items_insert_trg
INSTEAD OF INSERT ON public.vw_mod_crm_quote_items
FOR EACH ROW EXECUTE FUNCTION public.vw_mod_crm_quote_items_insert_fn();

CREATE TRIGGER vw_mod_crm_quote_items_update_trg
INSTEAD OF UPDATE ON public.vw_mod_crm_quote_items
FOR EACH ROW EXECUTE FUNCTION public.vw_mod_crm_quote_items_update_fn();

CREATE TRIGGER vw_mod_crm_quote_items_delete_trg
INSTEAD OF DELETE ON public.vw_mod_crm_quote_items
FOR EACH ROW EXECUTE FUNCTION public.vw_mod_crm_quote_items_delete_fn();