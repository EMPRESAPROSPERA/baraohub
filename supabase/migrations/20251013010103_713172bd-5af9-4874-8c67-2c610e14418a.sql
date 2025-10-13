-- Criar tabela de reuniões
CREATE TABLE public.reunioes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  titulo TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('missao', 'one-on-one', 'setor')),
  setor TEXT,
  data_hora TIMESTAMP WITH TIME ZONE NOT NULL,
  duracao_minutos INTEGER NOT NULL DEFAULT 60,
  local TEXT NOT NULL,
  participantes TEXT[] NOT NULL DEFAULT '{}',
  pauta TEXT,
  status TEXT NOT NULL DEFAULT 'agendada' CHECK (status IN ('agendada', 'em-andamento', 'concluida', 'cancelada')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.reunioes ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
CREATE POLICY "Users can access reunioes from their company"
ON public.reunioes
FOR ALL
USING (company_id IN (
  SELECT company_id FROM profiles WHERE user_id = auth.uid()
));

-- Criar tabela de atas
CREATE TABLE public.atas_reuniao (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  reuniao_id UUID NOT NULL REFERENCES public.reunioes(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  conteudo TEXT NOT NULL,
  decisoes TEXT[],
  proximos_passos TEXT[],
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS para atas
ALTER TABLE public.atas_reuniao ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para atas
CREATE POLICY "Users can access atas from their company"
ON public.atas_reuniao
FOR ALL
USING (company_id IN (
  SELECT company_id FROM profiles WHERE user_id = auth.uid()
));

-- Criar tabela de plano de ação 5W2H
CREATE TABLE public.planos_acao (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  reuniao_id UUID REFERENCES public.reunioes(id) ON DELETE SET NULL,
  titulo TEXT NOT NULL,
  what_o_que TEXT NOT NULL,
  why_por_que TEXT NOT NULL,
  where_onde TEXT NOT NULL,
  when_quando DATE NOT NULL,
  who_quem TEXT NOT NULL,
  how_como TEXT NOT NULL,
  how_much_quanto NUMERIC,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'em-andamento', 'concluida', 'cancelada')),
  responsavel_id UUID,
  setor TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS para planos de ação
ALTER TABLE public.planos_acao ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para planos de ação
CREATE POLICY "Users can access planos_acao from their company"
ON public.planos_acao
FOR ALL
USING (company_id IN (
  SELECT company_id FROM profiles WHERE user_id = auth.uid()
));

-- Criar índices para performance
CREATE INDEX idx_reunioes_company_id ON public.reunioes(company_id);
CREATE INDEX idx_reunioes_data_hora ON public.reunioes(data_hora);
CREATE INDEX idx_reunioes_status ON public.reunioes(status);
CREATE INDEX idx_atas_reuniao_id ON public.atas_reuniao(reuniao_id);
CREATE INDEX idx_planos_acao_company_id ON public.planos_acao(company_id);
CREATE INDEX idx_planos_acao_status ON public.planos_acao(status);

-- Trigger para atualizar updated_at
CREATE TRIGGER update_reunioes_updated_at
  BEFORE UPDATE ON public.reunioes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_atas_updated_at
  BEFORE UPDATE ON public.atas_reuniao
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_planos_acao_updated_at
  BEFORE UPDATE ON public.planos_acao
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
