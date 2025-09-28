-- Create table for storing integration configurations
CREATE TABLE public.integration_configs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL,
  integration_type TEXT NOT NULL,
  config_data JSONB NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT unique_company_integration UNIQUE(company_id, integration_type)
);

-- Enable RLS
ALTER TABLE public.integration_configs ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their company integration configs" 
ON public.integration_configs 
FOR SELECT 
USING (company_id IN (
  SELECT company_id 
  FROM public.profiles 
  WHERE user_id = auth.uid()
));

CREATE POLICY "Users can insert their company integration configs" 
ON public.integration_configs 
FOR INSERT 
WITH CHECK (company_id IN (
  SELECT company_id 
  FROM public.profiles 
  WHERE user_id = auth.uid()
));

CREATE POLICY "Users can update their company integration configs" 
ON public.integration_configs 
FOR UPDATE 
USING (company_id IN (
  SELECT company_id 
  FROM public.profiles 
  WHERE user_id = auth.uid()
))
WITH CHECK (company_id IN (
  SELECT company_id 
  FROM public.profiles 
  WHERE user_id = auth.uid()
));

-- Create function to update timestamps
CREATE TRIGGER update_integration_configs_updated_at
BEFORE UPDATE ON public.integration_configs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();