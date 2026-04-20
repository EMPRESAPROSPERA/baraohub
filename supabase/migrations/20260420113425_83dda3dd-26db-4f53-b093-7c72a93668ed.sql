-- Fix triggers da view vw_mod_crm_quote_items: usar somente colunas que existem na view.
-- Colunas reais da view: id, quote_id, product_id, product_name, product_code, quantity,
-- unit_price, total_price, description, calc_snapshot, dof_lote_id, unit, created_at.

CREATE OR REPLACE FUNCTION public.vw_mod_crm_quote_items_insert_fn()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'mod_comercial', 'mod_crm'
AS $function$
DECLARE
  v_exists_comercial boolean := false;
  v_exists_crm boolean := false;
  v_new_id uuid;
  v_hub_company_id uuid;
BEGIN
  SELECT EXISTS (SELECT 1 FROM mod_comercial.orcamentos_propostas WHERE id = NEW.quote_id)
    INTO v_exists_comercial;

  IF NOT v_exists_comercial THEN
    SELECT EXISTS (SELECT 1 FROM mod_crm.mod_crm_quotes WHERE id = NEW.quote_id)
      INTO v_exists_crm;
  END IF;

  IF v_exists_comercial THEN
    SELECT hub_company_id INTO v_hub_company_id
      FROM mod_comercial.orcamentos_propostas WHERE id = NEW.quote_id;

    INSERT INTO mod_comercial.orcamentos_itens (
      id, orcamento_id, product_id, product_code, product_name, product_description,
      quantity, unit, unit_price, discount_percent, discount_value, total_price,
      notes, hub_company_id, created_at, updated_at
    ) VALUES (
      COALESCE(NEW.id, gen_random_uuid()),
      NEW.quote_id,
      NEW.product_id,
      NEW.product_code,
      NEW.product_name,
      NEW.description,
      COALESCE(NEW.quantity, 1),
      NEW.unit,
      COALESCE(NEW.unit_price, 0),
      0,
      0,
      COALESCE(NEW.total_price, COALESCE(NEW.quantity, 1) * COALESCE(NEW.unit_price, 0)),
      NULL,
      v_hub_company_id,
      COALESCE(NEW.created_at, now()),
      now()
    )
    RETURNING id INTO v_new_id;

    NEW.id := v_new_id;
    RETURN NEW;
  END IF;

  IF v_exists_crm THEN
    SELECT hub_company_id INTO v_hub_company_id
      FROM mod_crm.mod_crm_quotes WHERE id = NEW.quote_id;

    INSERT INTO mod_crm.mod_crm_quote_items (
      id, quote_id, product_id, product_sku, product_name,
      quantity, unit, unit_price, total_price, description,
      calc_snapshot, dof_lote_id, created_at
    ) VALUES (
      COALESCE(NEW.id, gen_random_uuid()),
      NEW.quote_id,
      NEW.product_id,
      NEW.product_code,
      NEW.product_name,
      COALESCE(NEW.quantity, 1),
      NEW.unit,
      COALESCE(NEW.unit_price, 0),
      COALESCE(NEW.total_price, COALESCE(NEW.quantity, 1) * COALESCE(NEW.unit_price, 0)),
      NEW.description,
      NEW.calc_snapshot,
      NEW.dof_lote_id,
      COALESCE(NEW.created_at, now())
    )
    RETURNING id INTO v_new_id;

    NEW.id := v_new_id;
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'quote_id % não encontrado em mod_comercial.orcamentos_propostas nem em mod_crm.mod_crm_quotes', NEW.quote_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.vw_mod_crm_quote_items_update_fn()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'mod_comercial', 'mod_crm'
AS $function$
DECLARE
  v_in_comercial boolean := false;
  v_in_crm boolean := false;
BEGIN
  SELECT EXISTS (SELECT 1 FROM mod_comercial.orcamentos_itens WHERE id = OLD.id)
    INTO v_in_comercial;

  IF NOT v_in_comercial THEN
    SELECT EXISTS (SELECT 1 FROM mod_crm.mod_crm_quote_items WHERE id = OLD.id)
      INTO v_in_crm;
  END IF;

  IF v_in_comercial THEN
    UPDATE mod_comercial.orcamentos_itens SET
      product_id          = NEW.product_id,
      product_code        = NEW.product_code,
      product_name        = NEW.product_name,
      product_description = NEW.description,
      quantity            = COALESCE(NEW.quantity, 1),
      unit                = NEW.unit,
      unit_price          = COALESCE(NEW.unit_price, 0),
      total_price         = COALESCE(NEW.total_price, COALESCE(NEW.quantity, 1) * COALESCE(NEW.unit_price, 0)),
      updated_at          = now()
    WHERE id = OLD.id;
    RETURN NEW;
  END IF;

  IF v_in_crm THEN
    UPDATE mod_crm.mod_crm_quote_items SET
      product_id   = NEW.product_id,
      product_sku  = NEW.product_code,
      product_name = NEW.product_name,
      quantity     = COALESCE(NEW.quantity, 1),
      unit         = NEW.unit,
      unit_price   = COALESCE(NEW.unit_price, 0),
      total_price  = COALESCE(NEW.total_price, COALESCE(NEW.quantity, 1) * COALESCE(NEW.unit_price, 0)),
      description  = NEW.description,
      calc_snapshot = NEW.calc_snapshot,
      dof_lote_id  = NEW.dof_lote_id
    WHERE id = OLD.id;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$function$;