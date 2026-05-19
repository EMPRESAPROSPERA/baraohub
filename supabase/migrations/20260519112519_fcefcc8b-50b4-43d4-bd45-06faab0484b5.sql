CREATE OR REPLACE FUNCTION public.fn_create_delivery_from_order()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_customer_address TEXT;
    v_delivery_exists BOOLEAN;
BEGIN
    -- Only trigger when status changes to finalizado
    IF (NEW.status = 'finalizado' AND (OLD.status IS NULL OR OLD.status != 'finalizado')) THEN
        
        -- Se não houver pedido comercial vinculado, não podemos criar entrega (FK restriction)
        IF NEW.order_id IS NULL THEN
            RETURN NEW;
        END IF;

        -- Idempotência: verifica se já existe entrega para este pedido comercial
        SELECT EXISTS (
            SELECT 1 FROM mod_logistics.deliveries 
            WHERE order_id = NEW.order_id
        ) INTO v_delivery_exists;

        IF v_delivery_exists THEN
            -- Se já existe, apenas retornamos e evitamos a duplicidade
            RETURN NEW;
        END IF;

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
        
        -- Create delivery record using the COMMERCIAL order_id (NEW.order_id)
        INSERT INTO mod_logistics.deliveries (
            hub_company_id,
            hub_unit_id,
            order_id,
            customer_id,
            delivery_address,
            status,
            notes,
            created_at,
            updated_at
        ) VALUES (
            NEW.hub_company_id,
            NEW.hub_unit_id,
            NEW.order_id,
            NEW.customer_id,
            v_customer_address,
            'pendente',
            'Criado automaticamente via trigger de finalização da OS: ' || NEW.id,
            NOW(),
            NOW()
        );
    END IF;
    RETURN NEW;
END;
$function$;