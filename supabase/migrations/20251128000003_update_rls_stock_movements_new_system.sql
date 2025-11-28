-- Atualizar RLS policies para usar hub_company_id + core_user_companies (sistema novo)
-- Remover policies antigas que usam apenas company_id + profiles

-- Remover políticas antigas
DROP POLICY IF EXISTS "Users can access stock_movements from their product company" ON public.stock_movements;
DROP POLICY IF EXISTS "Admins can access all stock_movements" ON public.stock_movements;

-- Criar nova política para usuários usando sistema novo (hub_company_id + core_user_companies)
CREATE POLICY "Users can access stock_movements from their hub company"
ON public.stock_movements
FOR ALL
USING (
  hub_company_id IN (
    SELECT company_id
    FROM public.core_user_companies
    WHERE user_id = auth.uid()
  )
  OR
  -- Fallback: usar product_id para buscar hub_company_id
  product_id IN (
    SELECT p.id
    FROM public.products p
    JOIN public.core_user_companies cuc ON p.hub_company_id = cuc.company_id
    WHERE cuc.user_id = auth.uid()
  )
);

-- Política para admins (manter compatibilidade)
CREATE POLICY "Admins can access all stock_movements"
ON public.stock_movements
FOR ALL
USING (is_admin_user());

-- Comentário para documentação
COMMENT ON POLICY "Users can access stock_movements from their hub company" ON public.stock_movements IS 
'Permite que usuários acessem movimentações de estoque baseado em hub_company_id através de core_user_companies';

