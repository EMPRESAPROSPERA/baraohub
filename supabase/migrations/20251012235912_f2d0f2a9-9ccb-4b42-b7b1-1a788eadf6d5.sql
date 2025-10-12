-- Criar tabela de posts agendados
CREATE TABLE IF NOT EXISTS public.scheduled_posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  platform TEXT NOT NULL,
  post_type TEXT NOT NULL,
  content TEXT NOT NULL,
  media_urls JSONB DEFAULT '[]'::jsonb,
  scheduled_date DATE NOT NULL,
  scheduled_time TIME NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled',
  campaign_id UUID REFERENCES public.marketing_campaigns(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  published_at TIMESTAMP WITH TIME ZONE
);

-- Criar índice para buscas por company_id
CREATE INDEX idx_scheduled_posts_company_id ON public.scheduled_posts(company_id);

-- Criar índice para buscas por status
CREATE INDEX idx_scheduled_posts_status ON public.scheduled_posts(status);

-- Habilitar RLS
ALTER TABLE public.scheduled_posts ENABLE ROW LEVEL SECURITY;

-- Política para usuários visualizarem posts da sua empresa
CREATE POLICY "Users can view scheduled posts from their company"
ON public.scheduled_posts
FOR SELECT
USING (
  company_id IN (
    SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
  )
);

-- Política para usuários criarem posts para sua empresa
CREATE POLICY "Users can create scheduled posts for their company"
ON public.scheduled_posts
FOR INSERT
WITH CHECK (
  company_id IN (
    SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
  )
);

-- Política para usuários atualizarem posts da sua empresa
CREATE POLICY "Users can update scheduled posts from their company"
ON public.scheduled_posts
FOR UPDATE
USING (
  company_id IN (
    SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
  )
);

-- Política para usuários excluírem posts da sua empresa
CREATE POLICY "Users can delete scheduled posts from their company"
ON public.scheduled_posts
FOR DELETE
USING (
  company_id IN (
    SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
  )
);

-- Admins podem acessar tudo
CREATE POLICY "Admins can access all scheduled posts"
ON public.scheduled_posts
FOR ALL
USING (is_admin_user());

-- Trigger para atualizar updated_at
CREATE TRIGGER update_scheduled_posts_updated_at
  BEFORE UPDATE ON public.scheduled_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Criar tabela para armazenar copies gerados
CREATE TABLE IF NOT EXISTS public.generated_copies (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  copy_type TEXT NOT NULL,
  objective TEXT NOT NULL,
  product_info TEXT,
  generated_text TEXT NOT NULL,
  explanation TEXT,
  tags JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar índice para buscas por company_id
CREATE INDEX idx_generated_copies_company_id ON public.generated_copies(company_id);

-- Habilitar RLS
ALTER TABLE public.generated_copies ENABLE ROW LEVEL SECURITY;

-- Políticas para generated_copies
CREATE POLICY "Users can view generated copies from their company"
ON public.generated_copies
FOR SELECT
USING (
  company_id IN (
    SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can create generated copies for their company"
ON public.generated_copies
FOR INSERT
WITH CHECK (
  company_id IN (
    SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Admins can access all generated copies"
ON public.generated_copies
FOR ALL
USING (is_admin_user());

-- Criar tabela para estratégias de marketing
CREATE TABLE IF NOT EXISTS public.marketing_strategies (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  objective TEXT NOT NULL,
  budget NUMERIC,
  product_info TEXT,
  duration TEXT,
  target_audience TEXT,
  strategy_content JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar índice
CREATE INDEX idx_marketing_strategies_company_id ON public.marketing_strategies(company_id);

-- Habilitar RLS
ALTER TABLE public.marketing_strategies ENABLE ROW LEVEL SECURITY;

-- Políticas
CREATE POLICY "Users can view strategies from their company"
ON public.marketing_strategies
FOR SELECT
USING (
  company_id IN (
    SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can create strategies for their company"
ON public.marketing_strategies
FOR INSERT
WITH CHECK (
  company_id IN (
    SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Admins can access all strategies"
ON public.marketing_strategies
FOR ALL
USING (is_admin_user());