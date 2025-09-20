-- Create dashboard metrics table
CREATE TABLE IF NOT EXISTS public.dashboard_metrics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  metric_date DATE NOT NULL,
  daily_revenue DECIMAL(12,2) DEFAULT 0,
  daily_revenue_change DECIMAL(5,2) DEFAULT 0,
  interactions INTEGER DEFAULT 0,
  interactions_change INTEGER DEFAULT 0,
  orders INTEGER DEFAULT 0,
  orders_change DECIMAL(5,2) DEFAULT 0,
  monthly_target_progress DECIMAL(5,2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(company_id, metric_date)
);

-- Enable RLS
ALTER TABLE public.dashboard_metrics ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for dashboard metrics (only if they don't exist)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'dashboard_metrics' 
        AND policyname = 'Users can view metrics from their company'
    ) THEN
        CREATE POLICY "Users can view metrics from their company" 
        ON public.dashboard_metrics 
        FOR SELECT 
        USING (
          company_id IN (
            SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
          )
        );
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'dashboard_metrics' 
        AND policyname = 'Managers can insert metrics for their company'
    ) THEN
        CREATE POLICY "Managers can insert metrics for their company" 
        ON public.dashboard_metrics 
        FOR INSERT 
        WITH CHECK (
          company_id IN (
            SELECT company_id FROM public.profiles 
            WHERE user_id = auth.uid() 
            AND role IN ('admin_grupo', 'diretoria_loja', 'diretoria_madereira', 'gerente_comercial', 'gerente_financeiro')
          )
        );
    END IF;
END
$$;

-- Insert sample dashboard metrics
DO $$
DECLARE
    loja_id UUID;
    madereira_id UUID;
BEGIN
    -- Get company IDs
    SELECT id INTO loja_id FROM public.companies WHERE code = 'LOJA';
    SELECT id INTO madereira_id FROM public.companies WHERE code = 'MADEREIRA';
    
    -- Only proceed if companies exist
    IF loja_id IS NOT NULL AND madereira_id IS NOT NULL THEN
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
    END IF;
END
$$;