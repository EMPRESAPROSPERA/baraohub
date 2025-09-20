-- Create companies table (checking if exists first)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables 
                   WHERE table_schema = 'public' 
                   AND table_name = 'companies') THEN
        CREATE TABLE public.companies (
          id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
          name TEXT NOT NULL,
          code TEXT NOT NULL UNIQUE,
          type TEXT NOT NULL CHECK (type IN ('loja', 'madereira')),
          address TEXT,
          phone TEXT,
          email TEXT,
          created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
          updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
        );
    END IF;
END
$$;

-- Update profiles table to fix role enum
DO $$
BEGIN
    -- Check if company_id column exists and is nullable
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'profiles' 
        AND column_name = 'company_id' 
        AND is_nullable = 'YES'
    ) THEN
        ALTER TABLE public.profiles 
        ALTER COLUMN company_id SET NOT NULL;
    END IF;
    
    -- Add foreign key if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE table_schema = 'public' 
        AND table_name = 'profiles' 
        AND constraint_name = 'profiles_company_id_fkey'
    ) THEN
        ALTER TABLE public.profiles 
        ADD CONSTRAINT profiles_company_id_fkey 
        FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
    END IF;
END
$$;

-- Create employee time tracking table (checking if exists first)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables 
                   WHERE table_schema = 'public' 
                   AND table_name = 'employee_time_tracking') THEN
        CREATE TABLE public.employee_time_tracking (
          id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
          user_id UUID NOT NULL,
          company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
          date DATE NOT NULL,
          check_in_time TIME,
          check_out_time TIME,
          break_start_time TIME,
          break_end_time TIME,
          status TEXT NOT NULL CHECK (status IN ('present', 'absent', 'late', 'vacation', 'sick')),
          total_hours DECIMAL(4,2),
          overtime_hours DECIMAL(4,2) DEFAULT 0,
          notes TEXT,
          created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
          updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
          UNIQUE(user_id, date)
        );
    END IF;
END
$$;

-- Create dashboard metrics table (checking if exists first)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables 
                   WHERE table_schema = 'public' 
                   AND table_name = 'dashboard_metrics') THEN
        CREATE TABLE public.dashboard_metrics (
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
    END IF;
END
$$;

-- Enable RLS only if not already enabled
DO $$
BEGIN
    -- Enable RLS on companies if not already enabled
    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename = 'companies' 
        AND rowsecurity = true
    ) THEN
        ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
    END IF;
    
    -- Enable RLS on dashboard_metrics if not already enabled
    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename = 'dashboard_metrics' 
        AND rowsecurity = true
    ) THEN
        ALTER TABLE public.dashboard_metrics ENABLE ROW LEVEL SECURITY;
    END IF;
END
$$;

-- Create RLS policies (only if they don't exist)
DO $$
BEGIN
    -- Companies policy
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'companies' 
        AND policyname = 'Companies are viewable by authenticated users'
    ) THEN
        CREATE POLICY "Companies are viewable by authenticated users" 
        ON public.companies 
        FOR SELECT 
        USING (auth.uid() IS NOT NULL);
    END IF;
    
    -- Dashboard metrics policy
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
    
    -- Dashboard metrics insert policy for managers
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

-- Insert sample companies (only if they don't exist)
INSERT INTO public.companies (name, code, type, address, phone, email) 
VALUES
  ('Barão dos Móveis', 'LOJA', 'loja', 'Rua das Flores, 123 - Centro', '(11) 3456-7890', 'contato@baraomoveis.com.br'),
  ('Barão das Madeiras', 'MADEREIRA', 'madereira', 'Av. Industrial, 456 - Distrito', '(11) 3456-7891', 'contato@baraomadeiras.com.br')
ON CONFLICT (code) DO NOTHING;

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