-- ============================================================================
-- CRIAÇÃO DA TABELA DE MADEIRAS
-- Tabela específica para cadastro de madeiras com identificação de origem nacional
-- ============================================================================

-- Criar tabela de madeiras
CREATE TABLE IF NOT EXISTS public.madeiras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome_popular TEXT NOT NULL,
  nome_cientifico TEXT NOT NULL,
  is_nacional BOOLEAN NOT NULL DEFAULT true,
  hub_company_id UUID REFERENCES public.core_hub_companies(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  CONSTRAINT madeiras_unique_per_company UNIQUE (hub_company_id, nome_popular, nome_cientifico)
);

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_madeiras_company 
  ON public.madeiras(hub_company_id);

CREATE INDEX IF NOT EXISTS idx_madeiras_nome_popular 
  ON public.madeiras(nome_popular);

CREATE INDEX IF NOT EXISTS idx_madeiras_is_nacional 
  ON public.madeiras(is_nacional);

-- Trigger para updated_at
CREATE OR REPLACE FUNCTION public.update_madeiras_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_madeiras_updated_at
  BEFORE UPDATE ON public.madeiras
  FOR EACH ROW
  EXECUTE FUNCTION public.update_madeiras_updated_at();

-- RLS Policies
ALTER TABLE public.madeiras ENABLE ROW LEVEL SECURITY;

-- Policy: Usuários podem ver madeiras da própria empresa
CREATE POLICY "madeiras_select_own_company"
  ON public.madeiras FOR SELECT 
  USING (
    hub_company_id IN (
      SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
    )
  );

-- Policy: Usuários podem gerenciar madeiras da própria empresa
CREATE POLICY "madeiras_manage_own_company"
  ON public.madeiras FOR ALL 
  USING (
    hub_company_id IN (
      SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
    )
  );

-- Comentários para documentação
COMMENT ON TABLE public.madeiras IS 'Tabela de cadastro de madeiras com identificação de origem nacional';
COMMENT ON COLUMN public.madeiras.nome_popular IS 'Nome popular da madeira (ex: Cumaru, Cedrinho, Eucalipto)';
COMMENT ON COLUMN public.madeiras.nome_cientifico IS 'Nome científico da espécie de madeira';
COMMENT ON COLUMN public.madeiras.is_nacional IS 'Indica se a madeira é nacional (true) ou importada (false)';

