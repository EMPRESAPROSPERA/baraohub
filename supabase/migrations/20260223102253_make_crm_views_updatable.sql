-- 20260223102253_make_crm_views_updatable.sql (CORRIGIDA v3)

-- 0. Remover gatilhos conflitantes conhecidos
DROP TRIGGER IF EXISTS tr_mod_crm_items_dml ON public.vw_mod_crm_quote_items;

-- 1. Redirecionar INSERT na vw_mod_crm_quotes (e proposals)
CREATE OR REPLACE FUNCTION public.fn_tr_vw_mod_crm_quotes_insert()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO mod_crm.orcamentos (
        customer_id, hub_company_id, company_id, status, total, gross_amount,
        discount_amount, notes, quote_type, payment_terms, payment_method_id,
        customer_name, customer_phone, customer_email, document_number,
        valid_until, delivery_forecast, salesperson_id
    ) VALUES (
        NEW.customer_id, NEW.hub_company_id, NEW.company_id, NEW.status, NEW.total, NEW.gross_amount,
        NEW.discount_amount, NEW.notes, NEW.quote_type, 
        CASE WHEN NEW.payment_terms ~ '^[0-9a-fA-F-]{36}$' THEN NEW.payment_terms::uuid ELSE NULL END,
        CASE WHEN NEW.payment_method_id::text ~ '^[0-9a-fA-F-]{36}$' THEN NEW.payment_method_id::uuid ELSE NULL END,
        NEW.customer_name, NEW.customer_phone, NEW.customer_email, NEW.document_number,
        NEW.valid_until, NEW.delivery_forecast, NEW.salesperson_id
    ) RETURNING id INTO NEW.id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para vw_mod_crm_quotes
DROP TRIGGER IF EXISTS tr_vw_mod_crm_quotes_insert ON public.vw_mod_crm_quotes;
CREATE TRIGGER tr_vw_mod_crm_quotes_insert
INSTEAD OF INSERT ON public.vw_mod_crm_quotes
FOR EACH ROW EXECUTE FUNCTION public.fn_tr_vw_mod_crm_quotes_insert();

-- Trigger para vw_mod_crm_proposals
DROP TRIGGER IF EXISTS tr_vw_mod_crm_proposals_insert ON public.vw_mod_crm_proposals;
CREATE TRIGGER tr_vw_mod_crm_proposals_insert
INSTEAD OF INSERT ON public.vw_mod_crm_proposals
FOR EACH ROW EXECUTE FUNCTION public.fn_tr_vw_mod_crm_quotes_insert();

-- 2. Redirecionar UPDATE na vw_mod_crm_quotes
CREATE OR REPLACE FUNCTION public.fn_tr_vw_mod_crm_quotes_update()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE mod_crm.orcamentos SET
        status = NEW.status,
        total = NEW.total,
        gross_amount = NEW.gross_amount,
        discount_amount = NEW.discount_amount,
        notes = NEW.notes,
        valid_until = NEW.valid_until,
        delivery_forecast = NEW.delivery_forecast,
        updated_at = now()
    WHERE id = OLD.id;
    
    IF NOT FOUND THEN
        UPDATE mod_comercial.orcamentos_propostas SET
            status = NEW.status,
            total = NEW.total,
            updated_at = now()
        WHERE id = OLD.id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tr_vw_mod_crm_quotes_update ON public.vw_mod_crm_quotes;
CREATE TRIGGER tr_vw_mod_crm_quotes_update
INSTEAD OF UPDATE ON public.vw_mod_crm_quotes
FOR EACH ROW EXECUTE FUNCTION public.fn_tr_vw_mod_crm_quotes_update();

DROP TRIGGER IF EXISTS tr_vw_mod_crm_proposals_update ON public.vw_mod_crm_proposals;
CREATE TRIGGER tr_vw_mod_crm_proposals_update
INSTEAD OF UPDATE ON public.vw_mod_crm_proposals
FOR EACH ROW EXECUTE FUNCTION public.fn_tr_vw_mod_crm_quotes_update();

-- 3. Redirecionar DELETE na vw_mod_crm_quotes
CREATE OR REPLACE FUNCTION public.fn_tr_vw_mod_crm_quotes_delete()
RETURNS TRIGGER AS $$
BEGIN
    DELETE FROM mod_crm.orcamentos WHERE id = OLD.id;
    DELETE FROM mod_comercial.orcamentos_propostas WHERE id = OLD.id;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tr_vw_mod_crm_quotes_delete ON public.vw_mod_crm_quotes;
CREATE TRIGGER tr_vw_mod_crm_quotes_delete
INSTEAD OF DELETE ON public.vw_mod_crm_quotes
FOR EACH ROW EXECUTE FUNCTION public.fn_tr_vw_mod_crm_quotes_delete();

DROP TRIGGER IF EXISTS tr_vw_mod_crm_proposals_delete ON public.vw_mod_crm_proposals;
CREATE TRIGGER tr_vw_mod_crm_proposals_delete
INSTEAD OF DELETE ON public.vw_mod_crm_proposals
FOR EACH ROW EXECUTE FUNCTION public.fn_tr_vw_mod_crm_quotes_delete();

-- 4. Redirecionar INSERT na vw_mod_crm_quote_items
CREATE OR REPLACE FUNCTION public.fn_tr_vw_mod_crm_quote_items_insert()
RETURNS TRIGGER AS $$
BEGIN
    -- Determinar se o quote_id pertence ao novo esquema ou ao antigo
    IF EXISTS (SELECT 1 FROM mod_crm.orcamentos WHERE id = NEW.quote_id) THEN
        INSERT INTO mod_crm.mod_crm_quote_items (
            quote_id, product_id, product_name, product_sku, quantity, unit_price,
            total_price, description, calc_snapshot, dof_lote_id, unit
        ) VALUES (
            NEW.quote_id, NEW.product_id, NEW.product_name, NEW.product_code, NEW.quantity, NEW.unit_price,
            NEW.total_price, NEW.description, NEW.calc_snapshot, NEW.dof_lote_id, NEW.unit
        );
    ELSE
        INSERT INTO mod_comercial.orcamentos_itens (
            quote_id, product_name, quantity, unit_price, total_price, description
        ) VALUES (
            NEW.quote_id, NEW.product_name, NEW.quantity, NEW.unit_price, NEW.total_price, NEW.description
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tr_vw_mod_crm_quote_items_insert ON public.vw_mod_crm_quote_items;
CREATE TRIGGER tr_vw_mod_crm_quote_items_insert
INSTEAD OF INSERT ON public.vw_mod_crm_quote_items
FOR EACH ROW EXECUTE FUNCTION public.fn_tr_vw_mod_crm_quote_items_insert();
