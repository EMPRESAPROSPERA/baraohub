-- Primeiro removemos a constraint que está limitando as categorias
ALTER TABLE interview_questions DROP CONSTRAINT IF EXISTS interview_questions_category_check;

-- Agora vamos limpar e organizar as perguntas por etapa correta
DELETE FROM interview_questions;

-- ETAPA 1: TRIAGEM - Perguntas de sondagem inicial
INSERT INTO interview_questions (interview_type, category, question, weight) VALUES
('triagem', 'triagem', 'Conte-nos um pouco sobre você e sua experiência profissional', 5),
('triagem', 'triagem', 'Por que você está interessado nesta vaga?', 4),
('triagem', 'triagem', 'Qual sua expectativa salarial?', 4),
('triagem', 'triagem', 'Você tem disponibilidade para trabalhar no horário proposto?', 3),
('triagem', 'triagem', 'Como soube desta oportunidade?', 2),
('triagem', 'triagem', 'Tem disponibilidade para início imediato?', 3);

-- ETAPA 2: TÉCNICA - Perguntas específicas técnicas
INSERT INTO interview_questions (interview_type, category, question, weight) VALUES
('tecnica', 'tecnica', 'Descreva sua experiência com as principais ferramentas da área', 5),
('tecnica', 'tecnica', 'Como você resolveria [problema específico da função]?', 5),
('tecnica', 'tecnica', 'Quais foram seus maiores desafios técnicos no trabalho anterior?', 4),
('tecnica', 'tecnica', 'Como você se mantém atualizado na sua área?', 3),
('tecnica', 'tecnica', 'Qual projeto profissional você considera seu maior sucesso?', 4),
('tecnica', 'tecnica', 'Como você lida com prazos apertados em projetos complexos?', 3);

-- ETAPA 3: COMPORTAMENTAL - Análise de perfil e comportamento
INSERT INTO interview_questions (interview_type, category, question, weight) VALUES
('comportamental', 'comportamental', 'Descreva uma situação onde você teve que trabalhar em equipe para alcançar um objetivo', 5),
('comportamental', 'comportamental', 'Como você lida com conflitos no ambiente de trabalho?', 4),
('comportamental', 'comportamental', 'Conte sobre uma vez que você teve que liderar ou influenciar outras pessoas', 4),
('comportamental', 'comportamental', 'Como você gerencia situações de alta pressão ou prazos apertados?', 3),
('comportamental', 'comportamental', 'Descreva uma mudança significativa que você teve que se adaptar no trabalho', 3),
('comportamental', 'comportamental', 'Como você lida com feedback e críticas construtivas?', 3);

-- ETAPA 4: FINAL - Decisão final e alinhamento cultural
INSERT INTO interview_questions (interview_type, category, question, weight) VALUES
('final', 'final', 'Como você se alinha com os valores e cultura da nossa empresa?', 5),
('final', 'final', 'Onde você se vê profissionalmente em 3-5 anos?', 4),
('final', 'final', 'O que te motiva a dar o seu melhor no trabalho?', 4),
('final', 'final', 'Se oferecermos a vaga, quais fatores influenciarão sua decisão?', 3),
('final', 'final', 'Que dúvidas você tem sobre a empresa, a vaga ou o time?', 2),
('final', 'final', 'Quando você poderia começar a trabalhar conosco?', 3);