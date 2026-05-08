-- 1. Automate Financial Transactions when Quote is Approved/Won
CREATE OR REPLACE FUNCTION public.fn_create_finance_from_quote()
RETURNS TRIGGER AS $$
DECLARE
    v_hub_company_id UUID;
    v_amount NUMERIC;
    v_customer_id UUID;
    v_description TEXT;
BEGIN
    -- Only trigger when status changes to approved or won
    IF (NEW.status IN ('approved', 'won', 'ACCEPTED') AND (OLD.status IS NULL OR OLD.status NOT IN ('approved', 'won', 'ACCEPTED'))) THEN
        
        SELECT NEW.hub_company_id, NEW.amount_net, NEW.customer_id, 'Venda - Orçamento #' || NEW.quote_number
        INTO v_hub_company_id, v_amount, v_customer_id, v_description;

        -- Create pending transaction
        INSERT INTO mod_finance.transactions (
            hub_company_id,
            date,
            type,
            amount,
            source_ref,
            description,
            customer_supplier_id,
            status,
            created_at,
            updated_at
        ) VALUES (
            v_hub_company_id,
            CURRENT_DATE,
            'receita',
            v_amount,
            'quote_id:' || NEW.id,
            v_description,
            v_customer_id,
            'pendente',
            NOW(),
            NOW()
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tr_create_finance_on_quote_approved ON mod_crm.mod_crm_quotes;
CREATE TRIGGER tr_create_finance_on_quote_approved
AFTER UPDATE ON mod_crm.mod_crm_quotes
FOR EACH ROW
EXECUTE FUNCTION public.fn_create_finance_from_quote();


-- 2. Automate Logistics Delivery when Production Order is Finalized
CREATE OR REPLACE FUNCTION public.fn_create_delivery_from_order()
RETURNS TRIGGER AS $$
DECLARE
    v_customer_address TEXT;
    v_customer_id UUID;
BEGIN
    -- Only trigger when status changes to finalizado
    IF (NEW.status = 'finalizado' AND (OLD.status IS NULL OR OLD.status != 'finalizado')) THEN
        
        -- Try to get address from the order metadata or customer
        v_customer_address := COALESCE(NEW.customer_full_address, 'Endereço não informado');
        
        -- Create delivery record
        INSERT INTO mod_logistics.deliveries (
            hub_company_id,
            order_id,
            delivery_address,
            status,
            created_at,
            updated_at
        ) VALUES (
            NEW.hub_company_id,
            NEW.id,
            v_customer_address,
            'pendente',
            NOW(),
            NOW()
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tr_create_delivery_on_order_finalized ON mod_production.orders;
CREATE TRIGGER tr_create_delivery_on_order_finalized
AFTER UPDATE ON mod_production.orders
FOR EACH ROW
EXECUTE FUNCTION public.fn_create_delivery_from_order();


-- 3. Ensure quality_control table has a checklist column if needed, or use inspection_notes
-- Already have quality_control table, let's add a JSONB column for formal checklist if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_production' AND table_name = 'quality_control' AND column_name = 'checklist_data') THEN
        ALTER TABLE mod_production.quality_control ADD COLUMN checklist_data JSONB;
    END IF;
END $$;
