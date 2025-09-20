-- Create companies table
CREATE TABLE IF NOT EXISTS public.companies (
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

-- Create profiles table (user information)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'colaborador' CHECK (role IN ('admin_grupo', 'admin_empresa', 'gerente', 'colaborador')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'suspended')),
  phone TEXT,
  department TEXT,
  hire_date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create employee time tracking table
CREATE TABLE IF NOT EXISTS public.employee_time_tracking (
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

-- Enable Row Level Security
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_time_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dashboard_metrics ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for companies
CREATE POLICY "Companies are viewable by authenticated users" 
ON public.companies 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- Create RLS policies for profiles
CREATE POLICY "Users can view profiles from their company" 
ON public.profiles 
FOR SELECT 
USING (
  company_id IN (
    SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their own profile" 
ON public.profiles 
FOR UPDATE 
USING (user_id = auth.uid());

CREATE POLICY "Admins can insert profiles" 
ON public.profiles 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role IN ('admin_grupo', 'admin_empresa', 'gerente')
  )
);

-- Create RLS policies for employee time tracking
CREATE POLICY "Users can view time tracking from their company" 
ON public.employee_time_tracking 
FOR SELECT 
USING (
  company_id IN (
    SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert their own time tracking" 
ON public.employee_time_tracking 
FOR INSERT 
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Managers can insert any time tracking for their company" 
ON public.employee_time_tracking 
FOR INSERT 
WITH CHECK (
  company_id IN (
    SELECT company_id FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role IN ('admin_grupo', 'admin_empresa', 'gerente')
  )
);

CREATE POLICY "Users can update their own time tracking" 
ON public.employee_time_tracking 
FOR UPDATE 
USING (user_id = auth.uid());

CREATE POLICY "Managers can update time tracking for their company" 
ON public.employee_time_tracking 
FOR UPDATE 
USING (
  company_id IN (
    SELECT company_id FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role IN ('admin_grupo', 'admin_empresa', 'gerente')
  )
);

-- Create RLS policies for dashboard metrics
CREATE POLICY "Users can view metrics from their company" 
ON public.dashboard_metrics 
FOR SELECT 
USING (
  company_id IN (
    SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Managers can insert metrics for their company" 
ON public.dashboard_metrics 
FOR INSERT 
WITH CHECK (
  company_id IN (
    SELECT company_id FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role IN ('admin_grupo', 'admin_empresa', 'gerente')
  )
);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_companies_updated_at
  BEFORE UPDATE ON public.companies
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_employee_time_tracking_updated_at
  BEFORE UPDATE ON public.employee_time_tracking
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_dashboard_metrics_updated_at
  BEFORE UPDATE ON public.dashboard_metrics
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample companies
INSERT INTO public.companies (name, code, type, address, phone, email) VALUES
  ('Barão dos Móveis', 'LOJA', 'loja', 'Rua das Flores, 123 - Centro', '(11) 3456-7890', 'contato@baraomoveis.com.br'),
  ('Barão das Madeiras', 'MADEREIRA', 'madereira', 'Av. Industrial, 456 - Distrito', '(11) 3456-7891', 'contato@baraomadeiras.com.br')
ON CONFLICT (code) DO NOTHING;