-- Create payment_terms table for storing payment conditions
CREATE TABLE IF NOT EXISTS public.payment_terms (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(company_id, name)
);

-- Enable RLS
ALTER TABLE public.payment_terms ENABLE ROW LEVEL SECURITY;

-- Create policies for payment_terms
CREATE POLICY "Users can access payment_terms from their company" 
ON public.payment_terms 
FOR ALL 
USING (company_id IN ( 
  SELECT profiles.company_id
  FROM profiles
  WHERE profiles.user_id = auth.uid()
));

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_payment_terms_updated_at
BEFORE UPDATE ON public.payment_terms
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();