-- Criar tabela para biblioteca de referências
CREATE TABLE IF NOT EXISTS public.reference_library (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('link', 'tool')),
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT,
  category TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.reference_library ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view reference_library from their company"
  ON public.reference_library
  FOR SELECT
  USING (company_id IN (
    SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can insert reference_library for their company"
  ON public.reference_library
  FOR INSERT
  WITH CHECK (company_id IN (
    SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can update reference_library from their company"
  ON public.reference_library
  FOR UPDATE
  USING (company_id IN (
    SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can delete reference_library from their company"
  ON public.reference_library
  FOR DELETE
  USING (company_id IN (
    SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
  ));

-- Trigger para updated_at
CREATE TRIGGER update_reference_library_updated_at
  BEFORE UPDATE ON public.reference_library
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();