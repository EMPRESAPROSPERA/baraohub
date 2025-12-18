-- Rename table integration_configs to mod_comercial_atendimento_integracao_configs
-- Following project naming pattern: mod_[module]_[entity]

-- Rename the table
ALTER TABLE public.integration_configs 
RENAME TO mod_comercial_atendimento_integracao_configs;

-- Rename the trigger
DROP TRIGGER IF EXISTS update_integration_configs_updated_at ON public.mod_comercial_atendimento_integracao_configs;
CREATE TRIGGER update_mod_comercial_atendimento_integracao_configs_updated_at
BEFORE UPDATE ON public.mod_comercial_atendimento_integracao_configs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Drop old RLS policies
DROP POLICY IF EXISTS "Users can view their company integration configs" ON public.mod_comercial_atendimento_integracao_configs;
DROP POLICY IF EXISTS "Users can insert their company integration configs" ON public.mod_comercial_atendimento_integracao_configs;
DROP POLICY IF EXISTS "Users can update their company integration configs" ON public.mod_comercial_atendimento_integracao_configs;

-- Recreate RLS policies with new names
CREATE POLICY "Users can view their company integration configs" 
ON public.mod_comercial_atendimento_integracao_configs 
FOR SELECT 
USING (company_id IN (
  SELECT company_id 
  FROM public.profiles 
  WHERE user_id = auth.uid()
));

CREATE POLICY "Users can insert their company integration configs" 
ON public.mod_comercial_atendimento_integracao_configs 
FOR INSERT 
WITH CHECK (company_id IN (
  SELECT company_id 
  FROM public.profiles 
  WHERE user_id = auth.uid()
));

CREATE POLICY "Users can update their company integration configs" 
ON public.mod_comercial_atendimento_integracao_configs 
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

-- Add comment to document the table
COMMENT ON TABLE public.mod_comercial_atendimento_integracao_configs IS 
'Configurações de integrações do módulo comercial/atendimento. Armazena configurações como N8N, webhooks, etc.';

