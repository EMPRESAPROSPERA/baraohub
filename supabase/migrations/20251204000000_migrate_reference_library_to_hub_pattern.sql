-- Migração: reference_library para padrão hub_company_id
-- Data: 2025-12-04
-- Descrição: Migra reference_library de company_id para hub_company_id

-- 1. Adicionar coluna hub_company_id
ALTER TABLE public.reference_library 
  ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES public.core_hub_companies(id) ON DELETE CASCADE;

-- 2. Migrar dados de company_id para hub_company_id
-- Mapear companies.id para core_hub_companies.id através do code
UPDATE public.reference_library rl
SET hub_company_id = (
  SELECT hc.id 
  FROM public.core_hub_companies hc
  INNER JOIN public.companies c ON c.code = hc.code
  WHERE c.id = rl.company_id
  LIMIT 1
)
WHERE rl.hub_company_id IS NULL AND rl.company_id IS NOT NULL;

-- 3. Se ainda houver registros sem hub_company_id, usar a empresa padrão do usuário
-- (Apenas se necessário - ajustar conforme regra de negócio)
UPDATE public.reference_library rl
SET hub_company_id = (
  SELECT uc.company_id
  FROM public.core_user_companies uc
  WHERE uc.user_id = rl.user_id
  LIMIT 1
)
WHERE rl.hub_company_id IS NULL;

-- 4. Tornar hub_company_id NOT NULL (após migração)
ALTER TABLE public.reference_library 
  ALTER COLUMN hub_company_id SET NOT NULL;

-- 5. Criar índice para performance
CREATE INDEX IF NOT EXISTS idx_reference_library_hub_company_id 
  ON public.reference_library(hub_company_id);

-- 6. Remover políticas antigas
DROP POLICY IF EXISTS "Users can view reference_library from their company" ON public.reference_library;
DROP POLICY IF EXISTS "Users can insert reference_library for their company" ON public.reference_library;
DROP POLICY IF EXISTS "Users can update reference_library from their company" ON public.reference_library;
DROP POLICY IF EXISTS "Users can delete reference_library from their company" ON public.reference_library;

-- 7. Criar novas políticas RLS usando hub_company_id
CREATE POLICY "Users can view reference_library from their hub company"
  ON public.reference_library
  FOR SELECT
  USING (hub_company_id IN (
    SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can insert reference_library for their hub company"
  ON public.reference_library
  FOR INSERT
  WITH CHECK (hub_company_id IN (
    SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can update reference_library from their hub company"
  ON public.reference_library
  FOR UPDATE
  USING (hub_company_id IN (
    SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can delete reference_library from their hub company"
  ON public.reference_library
  FOR DELETE
  USING (hub_company_id IN (
    SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
  ));

-- 8. Comentário na tabela
COMMENT ON TABLE public.reference_library IS 'Biblioteca de referências (links e ferramentas) - Padrão hub_company_id';
COMMENT ON COLUMN public.reference_library.hub_company_id IS 'ID da empresa no sistema hub (substitui company_id)';

-- Nota: A coluna company_id pode ser removida em uma migração futura após validação
-- ALTER TABLE public.reference_library DROP COLUMN IF EXISTS company_id;

