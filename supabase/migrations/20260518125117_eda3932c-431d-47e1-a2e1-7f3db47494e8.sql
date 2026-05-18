-- Garantir que mod_crm_quotes tenha FK para perfis
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_quotes_salesperson' AND table_name = 'mod_crm_quotes' AND table_schema = 'mod_crm') THEN
        ALTER TABLE mod_crm.mod_crm_quotes 
        ADD CONSTRAINT fk_quotes_salesperson 
        FOREIGN KEY (salesperson_end_user_id) 
        REFERENCES core.profiles(user_id);
    END IF;
END $$;

-- Garantir que mod_production.orders tenha a coluna e FK para vendedor
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND table_schema = 'mod_production' AND column_name = 'salesperson_end_user_id') THEN
        ALTER TABLE mod_production.orders ADD COLUMN salesperson_end_user_id uuid;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_production_orders_salesperson' AND table_name = 'orders' AND table_schema = 'mod_production') THEN
        ALTER TABLE mod_production.orders 
        ADD CONSTRAINT fk_production_orders_salesperson 
        FOREIGN KEY (salesperson_end_user_id) 
        REFERENCES core.profiles(user_id);
    END IF;
END $$;
