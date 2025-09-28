-- Criar tabelas para o sistema comercial completo

-- Tabela de leads/clientes
CREATE TABLE public.commercial_leads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL,
  phone TEXT NOT NULL,
  name TEXT,
  email TEXT,
  document TEXT,
  lead_type TEXT DEFAULT 'individual' CHECK (lead_type IN ('individual', 'company')),
  source TEXT DEFAULT 'whatsapp',
  stage TEXT DEFAULT 'lead' CHECK (stage IN ('lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost')),
  owner_id UUID,
  value NUMERIC DEFAULT 0,
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_contact_at TIMESTAMP WITH TIME ZONE
);

-- Tabela de conversas
CREATE TABLE public.conversations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  lead_id UUID NOT NULL REFERENCES public.commercial_leads(id) ON DELETE CASCADE,
  company_id UUID NOT NULL,
  instance_id TEXT,
  channel TEXT DEFAULT 'whatsapp' CHECK (channel IN ('whatsapp', 'chat', 'email', 'phone')),
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'closed', 'waiting', 'assigned')),
  assigned_to UUID,
  opened_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  closed_at TIMESTAMP WITH TIME ZONE,
  first_response_at TIMESTAMP WITH TIME ZONE,
  last_message_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Tabela de mensagens
CREATE TABLE public.messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  direction TEXT NOT NULL CHECK (direction IN ('in', 'out')),
  content TEXT NOT NULL,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'audio', 'document', 'location')),
  author_role TEXT DEFAULT 'customer' CHECK (author_role IN ('customer', 'agent', 'ai', 'system')),
  author_id UUID,
  metadata JSONB,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Tabela de funis de vendas
CREATE TABLE public.sales_funnels (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  stages JSONB NOT NULL DEFAULT '[
    {"id": "lead", "name": "Lead", "color": "#3b82f6", "order": 1},
    {"id": "qualified", "name": "Qualificado", "color": "#f59e0b", "order": 2},
    {"id": "proposal", "name": "Proposta", "color": "#8b5cf6", "order": 3},
    {"id": "negotiation", "name": "Negociação", "color": "#f97316", "order": 4},
    {"id": "won", "name": "Ganho", "color": "#10b981", "order": 5}
  ]',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Tabela de configurações de instâncias do WhatsApp
CREATE TABLE public.whatsapp_instances (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL,
  instance_name TEXT NOT NULL,
  instance_key TEXT NOT NULL,
  webhook_url TEXT,
  is_active BOOLEAN DEFAULT true,
  status TEXT DEFAULT 'disconnected' CHECK (status IN ('connected', 'disconnected', 'connecting')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Índices para performance
CREATE INDEX idx_commercial_leads_company_id ON public.commercial_leads(company_id);
CREATE INDEX idx_commercial_leads_phone ON public.commercial_leads(phone);
CREATE INDEX idx_commercial_leads_stage ON public.commercial_leads(stage);
CREATE INDEX idx_conversations_lead_id ON public.conversations(lead_id);
CREATE INDEX idx_conversations_company_id ON public.conversations(company_id);
CREATE INDEX idx_conversations_status ON public.conversations(status);
CREATE INDEX idx_messages_conversation_id ON public.messages(conversation_id);
CREATE INDEX idx_messages_created_at ON public.messages(created_at);

-- Habilitar RLS
ALTER TABLE public.commercial_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_funnels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_instances ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para commercial_leads
CREATE POLICY "Users can access leads from their company" ON public.commercial_leads
FOR ALL USING (company_id IN (
  SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
));

-- Políticas RLS para conversations
CREATE POLICY "Users can access conversations from their company" ON public.conversations
FOR ALL USING (company_id IN (
  SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
));

-- Políticas RLS para messages
CREATE POLICY "Users can access messages from their company conversations" ON public.messages
FOR ALL USING (conversation_id IN (
  SELECT c.id FROM public.conversations c
  JOIN public.profiles p ON c.company_id = p.company_id
  WHERE p.user_id = auth.uid()
));

-- Políticas RLS para sales_funnels
CREATE POLICY "Users can access funnels from their company" ON public.sales_funnels
FOR ALL USING (company_id IN (
  SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
));

-- Políticas RLS para whatsapp_instances
CREATE POLICY "Users can access instances from their company" ON public.whatsapp_instances
FOR ALL USING (company_id IN (
  SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
));

-- Triggers para updated_at
CREATE TRIGGER update_commercial_leads_updated_at
  BEFORE UPDATE ON public.commercial_leads
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_conversations_updated_at
  BEFORE UPDATE ON public.conversations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_sales_funnels_updated_at
  BEFORE UPDATE ON public.sales_funnels
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_whatsapp_instances_updated_at
  BEFORE UPDATE ON public.whatsapp_instances
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- View corrigida para KPIs de atendimento
CREATE VIEW public.vw_commercial_kpis AS
SELECT 
  conv.company_id,
  COUNT(DISTINCT CASE WHEN conv.status = 'open' THEN conv.id END) as active_conversations,
  COUNT(DISTINCT CASE WHEN m.created_at::date = CURRENT_DATE AND m.direction = 'in' THEN m.id END) as messages_today,
  COUNT(DISTINCT CASE WHEN conv.first_response_at IS NULL AND conv.status = 'open' THEN conv.id END) as unanswered_chats,
  AVG(EXTRACT(EPOCH FROM (conv.first_response_at - conv.opened_at))/60) as avg_response_time_minutes,
  COUNT(DISTINCT CASE WHEN cl.stage = 'won' AND cl.updated_at::date = CURRENT_DATE THEN cl.id END) as won_leads_today,
  SUM(CASE WHEN cl.stage = 'won' AND cl.updated_at::date = CURRENT_DATE THEN cl.value ELSE 0 END) as revenue_today
FROM public.conversations conv
JOIN public.commercial_leads cl ON conv.lead_id = cl.id
LEFT JOIN public.messages m ON conv.id = m.conversation_id
GROUP BY conv.company_id;

-- Habilitar realtime para as tabelas
ALTER TABLE public.commercial_leads REPLICA IDENTITY FULL;
ALTER TABLE public.conversations REPLICA IDENTITY FULL;
ALTER TABLE public.messages REPLICA IDENTITY FULL;

-- Inserir funil padrão para todas as empresas existentes
INSERT INTO public.sales_funnels (company_id, name, description)
SELECT id, 'Funil Principal', 'Funil de vendas padrão' 
FROM public.companies;