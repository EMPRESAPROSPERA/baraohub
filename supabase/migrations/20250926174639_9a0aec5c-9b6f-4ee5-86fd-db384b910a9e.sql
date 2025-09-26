-- Add resume file support to candidates table
ALTER TABLE public.candidates ADD COLUMN IF NOT EXISTS resume_file_url TEXT;

-- Insert default interview questions with proper category values
INSERT INTO public.interview_questions (interview_type, category, question, weight, is_active) VALUES
-- Triagem questions
('triagem', 'comportamental', 'Conte-me sobre sua experiência profissional e como ela se relaciona com esta vaga?', 3, true),
('triagem', 'comportamental', 'Por que você tem interesse em trabalhar na nossa empresa?', 2, true),
('triagem', 'comportamental', 'Qual é sua disponibilidade de horários e para início de trabalho?', 2, true),
('triagem', 'comportamental', 'Quais são suas expectativas salariais e de crescimento profissional?', 2, true),
('triagem', 'comportamental', 'Você tem facilidade de locomoção até nosso local de trabalho?', 1, true),

-- Técnica questions
('tecnica', 'tecnica', 'Descreva sua experiência com as principais ferramentas e tecnologias desta área?', 4, true),
('tecnica', 'tecnica', 'Como você abordaria um problema complexo típico desta função?', 4, true),
('tecnica', 'tecnica', 'Conte sobre um projeto desafiador que você trabalhou e como o resolveu?', 3, true),
('tecnica', 'tecnica', 'Como você se mantém atualizado com as novidades da sua área?', 2, true),
('tecnica', 'tecnica', 'Como você garante a qualidade do seu trabalho?', 3, true),

-- Comportamental questions
('comportamental', 'comportamental', 'Descreva uma situação onde você teve que trabalhar em equipe para alcançar um objetivo?', 3, true),
('comportamental', 'comportamental', 'Conte sobre uma vez que você teve que liderar ou influenciar outras pessoas?', 3, true),
('comportamental', 'comportamental', 'Como você lida com conflitos ou disagreements no ambiente de trabalho?', 3, true),
('comportamental', 'comportamental', 'Descreva como você gerencia situações de alta pressão ou prazos apertados?', 3, true),
('comportamental', 'comportamental', 'Conte sobre uma mudança significativa que você teve que se adaptar no trabalho?', 2, true),

-- Final questions
('final', 'comportamental', 'Onde você se vê profissionalmente em 3-5 anos?', 3, true),
('final', 'comportamental', 'Como você se alinha com os valores e cultura da nossa empresa?', 4, true),
('final', 'comportamental', 'O que te motiva a dar o seu melhor no trabalho?', 3, true),
('final', 'comportamental', 'Que dúvidas você tem sobre a empresa, a vaga ou o time?', 2, true),
('final', 'comportamental', 'Se oferecermos a vaga, quais fatores influenciarão sua decisão?', 3, true)
ON CONFLICT DO NOTHING;