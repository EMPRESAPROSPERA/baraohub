-- Create stock_movements table if not exists (fixing reference issue)
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('entrada', 'saida', 'ajuste')),
  quantity INTEGER NOT NULL,
  reason TEXT NOT NULL,
  reference_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

-- Create policies for stock movements  
CREATE POLICY "Users can access stock_movements from their product company" 
ON public.stock_movements 
FOR ALL 
USING (product_id IN (
  SELECT p.id
  FROM products p
  JOIN profiles pr ON (p.company_id = pr.company_id)
  WHERE pr.user_id = auth.uid()
));

CREATE POLICY "Admins can access all stock_movements" 
ON public.stock_movements 
FOR ALL 
USING (is_admin_user());

-- Create trigger for updated_at
CREATE TRIGGER update_stock_movements_updated_at
BEFORE UPDATE ON public.stock_movements
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();