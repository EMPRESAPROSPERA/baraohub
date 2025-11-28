-- Expandir campos da tabela stock_movements
ALTER TABLE public.stock_movements
ADD COLUMN IF NOT EXISTS unit_price DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS total_amount DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS cost_center TEXT,
ADD COLUMN IF NOT EXISTS location TEXT,
ADD COLUMN IF NOT EXISTS hub_company_id UUID;

-- Adicionar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_stock_movements_hub_company_id ON public.stock_movements(hub_company_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_created_at ON public.stock_movements(created_at DESC);

-- Adicionar constraint para garantir que total_amount seja calculado (pode ser feito via trigger ou aplicação)
-- Se unit_price for fornecido, calcular total_amount automaticamente
CREATE OR REPLACE FUNCTION calculate_total_amount()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.unit_price IS NOT NULL AND NEW.quantity IS NOT NULL THEN
    NEW.total_amount := NEW.unit_price * NEW.quantity;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para calcular total_amount automaticamente
DROP TRIGGER IF EXISTS trigger_calculate_total_amount ON public.stock_movements;
CREATE TRIGGER trigger_calculate_total_amount
BEFORE INSERT OR UPDATE ON public.stock_movements
FOR EACH ROW
EXECUTE FUNCTION calculate_total_amount();

-- Atualizar hub_company_id dos registros existentes usando product_id
UPDATE public.stock_movements sm
SET hub_company_id = p.hub_company_id
FROM public.products p
WHERE sm.product_id = p.id
  AND sm.hub_company_id IS NULL
  AND p.hub_company_id IS NOT NULL;

-- Comentários para documentação
COMMENT ON COLUMN public.stock_movements.unit_price IS 'Valor unitário da movimentação';
COMMENT ON COLUMN public.stock_movements.total_amount IS 'Valor total da movimentação (unit_price * quantity)';
COMMENT ON COLUMN public.stock_movements.cost_center IS 'Centro de custo da movimentação';
COMMENT ON COLUMN public.stock_movements.location IS 'Localização/almoxarifado da movimentação';
COMMENT ON COLUMN public.stock_movements.hub_company_id IS 'ID da empresa no sistema novo (multi-tenant)';

