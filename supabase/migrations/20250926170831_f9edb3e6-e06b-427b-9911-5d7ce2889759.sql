-- Create supplier_products table for products offered by suppliers
CREATE TABLE public.supplier_products (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  supplier_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  sku TEXT,
  unit_price NUMERIC,
  unit_of_measure TEXT,
  image_url TEXT,
  specifications JSONB,
  lead_time_days INTEGER DEFAULT 0,
  minimum_order_quantity INTEGER DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.supplier_products ENABLE ROW LEVEL SECURITY;

-- Create policy for supplier products access based on company
CREATE POLICY "Users can access supplier products from their company suppliers" 
ON public.supplier_products 
FOR ALL 
USING (supplier_id IN ( 
  SELECT s.id 
  FROM suppliers s
  JOIN profiles p ON (s.company_id = p.company_id)
  WHERE p.user_id = auth.uid()
));

-- Add trigger for automatic timestamp updates
CREATE TRIGGER update_supplier_products_updated_at
BEFORE UPDATE ON public.supplier_products
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for better performance
CREATE INDEX idx_supplier_products_supplier_id ON public.supplier_products(supplier_id);
CREATE INDEX idx_supplier_products_active ON public.supplier_products(is_active);