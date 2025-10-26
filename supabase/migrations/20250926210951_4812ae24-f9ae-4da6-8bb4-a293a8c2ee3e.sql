-- Mover usuários específicos para a empresa "Barão dos Móveis"
-- Movendo alguns usuários da "Barão das Madeiras - Loja" para "Barão dos Móveis"

UPDATE core_profiles 
SET company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'
WHERE email IN ('thataberna@hotmail.com');

-- Comentário: Este update move a usuária Thalia para a empresa "Barão dos Móveis"
-- para separar os dados entre as duas empresas