-- 1. Improved Automation for Logistics Delivery
CREATE OR REPLACE FUNCTION public.fn_create_delivery_from_order()
RETURNS TRIGGER AS $$
DECLARE
    v_customer_address TEXT;
BEGIN
    -- Only trigger when status changes to finalizado
    IF (NEW.status = 'finalizado' AND (OLD.status IS NULL OR OLD.status != 'finalizado')) THEN
        
        -- Get address from customer table
        SELECT 
            COALESCE(
                address, 
                TRIM(CONCAT_WS(', ', street_name, number, neighborhood, city, state))
            )
        INTO v_customer_address
        FROM mod_crm.customers
        WHERE id = NEW.customer_id;
        
        -- Default if still null
        IF v_customer_address IS NULL OR v_customer_address = '' THEN
            v_customer_address := 'Endereço não informado no cadastro do cliente';
        END IF;
        
        -- Create delivery record
        INSERT INTO mod_logistics.deliveries (
            hub_company_id,
            hub_unit_id,
            order_id,
            customer_id,
            delivery_address,
            status,
            created_at,
            updated_at
        ) VALUES (
            NEW.hub_company_id,
            NEW.hub_unit_id,
            NEW.id,
            NEW.customer_id,
            v_customer_address,
            'pendente',
            NOW(),
            NOW()
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Improved Automation for Financial Transactions
CREATE OR REPLACE FUNCTION public.fn_create_finance_from_quote()
RETURNS TRIGGER AS $$
DECLARE
    v_hub_company_id UUID;
    v_hub_unit_id UUID;
    v_amount NUMERIC;
    v_customer_id UUID;
    v_description TEXT;
BEGIN
    -- Only trigger when status changes to approved or won
    IF (NEW.status IN ('approved', 'won', 'ACCEPTED') AND (OLD.status IS NULL OR OLD.status NOT IN ('approved', 'won', 'ACCEPTED'))) THEN
        
        SELECT NEW.hub_company_id, NEW.hub_unit_id, NEW.amount_net, NEW.customer_id, 'Venda - Orçamento #' || NEW.quote_number
        INTO v_hub_company_id, v_hub_unit_id, v_amount, v_customer_id, v_description;

        -- Create pending transaction
        INSERT INTO mod_finance.transactions (
            hub_company_id,
            hub_unit_id,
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
            v_hub_unit_id,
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
