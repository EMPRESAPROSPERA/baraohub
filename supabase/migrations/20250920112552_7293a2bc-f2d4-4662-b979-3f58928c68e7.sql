-- Add missing columns to companies table
ALTER TABLE public.companies 
ADD COLUMN IF NOT EXISTS type TEXT CHECK (type IN ('loja', 'madereira')),
ADD COLUMN IF NOT EXISTS address TEXT,
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS email TEXT;

-- Update existing companies if they exist
UPDATE public.companies 
SET type = 'loja' 
WHERE code = 'LOJA' AND type IS NULL;

UPDATE public.companies 
SET type = 'madereira' 
WHERE code = 'MADEREIRA' AND type IS NULL;

-- Insert sample companies (only if they don't exist)
INSERT INTO public.companies (name, code, type, address, phone, email) 
VALUES
  ('Barão dos Móveis', 'LOJA', 'loja', 'Rua das Flores, 123 - Centro', '(11) 3456-7890', 'contato@baraomoveis.com.br'),
  ('Barão das Madeiras', 'MADEREIRA', 'madereira', 'Av. Industrial, 456 - Distrito', '(11) 3456-7891', 'contato@baraomadeiras.com.br')
ON CONFLICT (code) DO UPDATE SET
  type = EXCLUDED.type,
  address = EXCLUDED.address,
  phone = EXCLUDED.phone,
  email = EXCLUDED.email,
  updated_at = now();

-- Insert sample dashboard metrics
DO $$
DECLARE
    loja_id UUID;
    madereira_id UUID;
BEGIN
    -- Get company IDs
    SELECT id INTO loja_id FROM public.companies WHERE code = 'LOJA';
    SELECT id INTO madereira_id FROM public.companies WHERE code = 'MADEREIRA';
    
    -- Insert metrics for today
    INSERT INTO public.dashboard_metrics (
        company_id, metric_date, daily_revenue, daily_revenue_change, 
        interactions, interactions_change, orders, orders_change, 
        monthly_target_progress
    ) VALUES
    (loja_id, CURRENT_DATE, 15500.00, 12.5, 45, 8, 12, 15.0, 75.2),
    (madereira_id, CURRENT_DATE, 32000.00, 8.3, 28, 5, 8, 10.0, 82.5)
    ON CONFLICT (company_id, metric_date) DO UPDATE SET
        daily_revenue = EXCLUDED.daily_revenue,
        daily_revenue_change = EXCLUDED.daily_revenue_change,
        interactions = EXCLUDED.interactions,
        interactions_change = EXCLUDED.interactions_change,
        orders = EXCLUDED.orders,
        orders_change = EXCLUDED.orders_change,
        monthly_target_progress = EXCLUDED.monthly_target_progress,
        updated_at = now();
END
$$;