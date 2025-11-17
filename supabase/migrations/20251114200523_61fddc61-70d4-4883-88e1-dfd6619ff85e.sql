-- Criar tabela principal de lotes DOF
CREATE TABLE IF NOT EXISTS public.mod_erp_stock_dof_lotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hub_company_id UUID NOT NULL,
  supplier_id UUID,
  dof_number TEXT NOT NULL,
  color_tag TEXT NOT NULL,
  wood_species TEXT,
  product_id UUID,
  unit TEXT NOT NULL DEFAULT 'm3',
  initial_quantity NUMERIC NOT NULL,
  current_quantity NUMERIC NOT NULL,
  entry_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'encerrado', 'bloqueado')),
  dof_file_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(hub_company_id, dof_number)
);

-- Criar índices
CREATE INDEX IF NOT EXISTS idx_dof_lotes_company ON public.mod_erp_stock_dof_lotes(hub_company_id);
CREATE INDEX IF NOT EXISTS idx_dof_lotes_status ON public.mod_erp_stock_dof_lotes(status);
CREATE INDEX IF NOT EXISTS idx_dof_lotes_color ON public.mod_erp_stock_dof_lotes(color_tag);

-- RLS Policies
ALTER TABLE public.mod_erp_stock_dof_lotes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários podem ver lotes DOF da sua empresa"
ON public.mod_erp_stock_dof_lotes FOR SELECT
USING (
  hub_company_id IN (
    SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Usuários podem inserir lotes DOF"
ON public.mod_erp_stock_dof_lotes FOR INSERT
WITH CHECK (
  hub_company_id IN (
    SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Usuários podem atualizar lotes DOF"
ON public.mod_erp_stock_dof_lotes FOR UPDATE
USING (
  hub_company_id IN (
    SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
  )
);

-- Criar tabela para múltiplos arquivos
CREATE TABLE IF NOT EXISTS public.mod_erp_stock_dof_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dof_lote_id UUID NOT NULL REFERENCES public.mod_erp_stock_dof_lotes(id) ON DELETE CASCADE,
  file_type TEXT NOT NULL CHECK (file_type IN ('nota_fiscal', 'dof', 'romaneio')),
  file_url TEXT NOT NULL,
  file_name TEXT,
  uploaded_at TIMESTAMPTZ DEFAULT now(),
  uploaded_by UUID REFERENCES auth.users(id),
  UNIQUE(dof_lote_id, file_type)
);

CREATE INDEX IF NOT EXISTS idx_dof_files_lote ON public.mod_erp_stock_dof_files(dof_lote_id);

ALTER TABLE public.mod_erp_stock_dof_files ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários podem ver arquivos DOF"
ON public.mod_erp_stock_dof_files FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.mod_erp_stock_dof_lotes l
    WHERE l.id = dof_lote_id
    AND l.hub_company_id IN (
      SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
    )
  )
);

CREATE POLICY "Usuários podem inserir arquivos DOF"
ON public.mod_erp_stock_dof_files FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.mod_erp_stock_dof_lotes l
    WHERE l.id = dof_lote_id
    AND l.hub_company_id IN (
      SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
    )
  )
);

-- Bucket de storage
INSERT INTO storage.buckets (id, name, public)
VALUES ('dof-documents', 'dof-documents', false)
ON CONFLICT (id) DO NOTHING;

-- RLS Storage
CREATE POLICY "Upload documentos DOF"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'dof-documents' AND auth.role() = 'authenticated');

CREATE POLICY "Ver documentos DOF"
ON storage.objects FOR SELECT
USING (bucket_id = 'dof-documents' AND auth.role() = 'authenticated');

CREATE POLICY "Deletar documentos DOF"
ON storage.objects FOR DELETE
USING (bucket_id = 'dof-documents' AND auth.role() = 'authenticated');