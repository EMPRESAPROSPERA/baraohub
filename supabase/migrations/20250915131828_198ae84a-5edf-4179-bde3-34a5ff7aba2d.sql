-- Create candidates table (Banco de Talentos)
CREATE TABLE public.candidates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  position_applied TEXT NOT NULL,
  experience_years INTEGER DEFAULT 0,
  education_level TEXT,
  skills JSONB,
  resume_url TEXT,
  linkedin_profile TEXT,
  classification TEXT CHECK (classification IN ('A', 'B', 'C', 'D')) DEFAULT 'C',
  classification_score INTEGER DEFAULT 0 CHECK (classification_score >= 0 AND classification_score <= 100),
  status TEXT DEFAULT 'novo' CHECK (status IN ('novo', 'em_processo', 'contratado', 'rejeitado')),
  source TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create interviews table
CREATE TABLE public.interviews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  candidate_id UUID NOT NULL,
  interviewer_id UUID NOT NULL,
  company_id UUID NOT NULL,
  interview_type TEXT NOT NULL CHECK (interview_type IN ('triagem', 'tecnica', 'comportamental', 'final')),
  scheduled_date TIMESTAMP WITH TIME ZONE NOT NULL,
  duration_minutes INTEGER DEFAULT 60,
  status TEXT DEFAULT 'agendada' CHECK (status IN ('agendada', 'realizada', 'cancelada')),
  location TEXT DEFAULT 'online',
  meeting_link TEXT,
  notes TEXT,
  score INTEGER CHECK (score >= 0 AND score <= 10),
  approved BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create interview questions table
CREATE TABLE public.interview_questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  interview_type TEXT NOT NULL CHECK (interview_type IN ('triagem', 'tecnica', 'comportamental', 'final')),
  question TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('tecnica', 'comportamental', 'cultural', 'experiencia', 'motivacao')),
  weight INTEGER DEFAULT 1 CHECK (weight >= 1 AND weight <= 5),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create interview answers table
CREATE TABLE public.interview_answers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  interview_id UUID NOT NULL,
  question_id UUID NOT NULL,
  answer TEXT,
  score INTEGER CHECK (score >= 1 AND score <= 5),
  interviewer_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_answers ENABLE ROW LEVEL SECURITY;

-- RLS Policies for candidates
CREATE POLICY "Users can access candidates from their company" 
ON public.candidates 
FOR ALL 
USING (company_id IN (
  SELECT p.company_id 
  FROM profiles p 
  WHERE p.user_id = auth.uid()
));

-- RLS Policies for interviews
CREATE POLICY "Users can access interviews from their company" 
ON public.interviews 
FOR ALL 
USING (company_id IN (
  SELECT p.company_id 
  FROM profiles p 
  WHERE p.user_id = auth.uid()
));

-- RLS Policies for interview questions (read-only for all authenticated users)
CREATE POLICY "Users can view interview questions" 
ON public.interview_questions 
FOR SELECT 
USING (true);

-- RLS Policies for interview answers
CREATE POLICY "Users can access interview answers from their company interviews" 
ON public.interview_answers 
FOR ALL 
USING (interview_id IN (
  SELECT i.id 
  FROM interviews i 
  JOIN profiles p ON i.company_id = p.company_id 
  WHERE p.user_id = auth.uid()
));

-- Add foreign key constraints
ALTER TABLE public.candidates ADD CONSTRAINT fk_candidates_company FOREIGN KEY (company_id) REFERENCES public.companies(id);
ALTER TABLE public.candidates ADD CONSTRAINT fk_candidates_created_by FOREIGN KEY (created_by) REFERENCES public.core_profiles(user_id);

ALTER TABLE public.interviews ADD CONSTRAINT fk_interviews_candidate FOREIGN KEY (candidate_id) REFERENCES public.candidates(id) ON DELETE CASCADE;
ALTER TABLE public.interviews ADD CONSTRAINT fk_interviews_interviewer FOREIGN KEY (interviewer_id) REFERENCES public.core_profiles(user_id);
ALTER TABLE public.interviews ADD CONSTRAINT fk_interviews_company FOREIGN KEY (company_id) REFERENCES public.companies(id);

ALTER TABLE public.interview_answers ADD CONSTRAINT fk_answers_interview FOREIGN KEY (interview_id) REFERENCES public.interviews(id) ON DELETE CASCADE;
ALTER TABLE public.interview_answers ADD CONSTRAINT fk_answers_question FOREIGN KEY (question_id) REFERENCES public.interview_questions(id);

-- Add triggers for updated_at
CREATE TRIGGER update_candidates_updated_at
  BEFORE UPDATE ON public.candidates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_interviews_updated_at
  BEFORE UPDATE ON public.interviews
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default interview questions
INSERT INTO public.interview_questions (interview_type, question, category, weight) VALUES
-- Triagem
('triagem', 'Conte-me sobre sua experiência na área de [cargo]', 'experiencia', 3),
('triagem', 'Qual foi seu maior desafio profissional e como o superou?', 'experiencia', 3),
('triagem', 'Por que está deixando seu emprego atual?', 'motivacao', 2),
('triagem', 'Quais ferramentas/tecnologias domina relacionadas ao cargo?', 'tecnica', 4),
('triagem', 'Descreva um projeto que considera seu melhor trabalho', 'tecnica', 3),
('triagem', 'Como se mantém atualizado na sua área?', 'tecnica', 2),
('triagem', 'Qual sua pretensão salarial?', 'motivacao', 1),
('triagem', 'Tem disponibilidade para horários/viagens conforme necessário?', 'motivacao', 2),
('triagem', 'Quando poderia iniciar?', 'motivacao', 1),
('triagem', 'Por que tem interesse em trabalhar na nossa empresa?', 'motivacao', 3),
('triagem', 'Onde se vê profissionalmente em 3 anos?', 'motivacao', 2),
('triagem', 'O que mais valoriza em um ambiente de trabalho?', 'cultural', 2),

-- Técnica
('tecnica', 'Descreva um projeto desafiador que liderou', 'tecnica', 4),
('tecnica', 'Como aborda problemas complexos?', 'tecnica', 4),
('tecnica', 'Conte sobre uma vez que teve que aprender algo novo rapidamente', 'tecnica', 3),
('tecnica', 'Como organiza seu trabalho e prioridades?', 'tecnica', 3),
('tecnica', 'Tem experiência com metodologias ágeis?', 'tecnica', 2),
('tecnica', 'Como trabalha em equipe?', 'comportamental', 3),

-- Comportamental
('comportamental', 'Conte sobre um conflito no trabalho e como resolveu', 'comportamental', 4),
('comportamental', 'Descreva uma situação onde teve que influenciar sem autoridade', 'comportamental', 4),
('comportamental', 'Como lida com pressão e prazos apertados?', 'comportamental', 3),
('comportamental', 'Conte sobre uma vez que teve que dar feedback difícil', 'comportamental', 3),
('comportamental', 'Como motiva uma equipe desmotivada?', 'comportamental', 3),
('comportamental', 'Descreva seu estilo de comunicação', 'comportamental', 3),
('comportamental', 'O que considera comportamento inadequado no trabalho?', 'cultural', 3),
('comportamental', 'Como equilibra vida pessoal e profissional?', 'cultural', 2),
('comportamental', 'Qual tipo de gestão funciona melhor com você?', 'cultural', 2),

-- Final
('final', 'Como contribuiria para os objetivos da empresa?', 'motivacao', 4),
('final', 'Que mudanças sugeriria na área?', 'tecnica', 3),
('final', 'Como vê o futuro da nossa indústria?', 'tecnica', 2),
('final', 'Por que devemos escolhê-lo entre os finalistas?', 'motivacao', 4),
('final', 'Tem outras propostas em andamento?', 'motivacao', 2),
('final', 'O que precisa para aceitar nossa oferta?', 'motivacao', 3);