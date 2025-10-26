-- Criar função para inserir usuário administrativo
DO $$
DECLARE
    user_id uuid;
    company_grupo_id uuid;
BEGIN
    -- Buscar ou criar empresa "Grupo Barão"
    INSERT INTO companies (code, name)
    VALUES ('GRUPO', 'Grupo Barão')
    ON CONFLICT (code) DO NOTHING;
    
    SELECT id INTO company_grupo_id 
    FROM companies 
    WHERE code = 'GRUPO';
    
    -- Inserir perfil administrativo para o usuário específico
    -- Nota: O usuário de auth precisa ser criado via Supabase Auth
    -- Aqui preparamos apenas os dados do perfil
    INSERT INTO core_profiles (
        user_id, 
        email, 
        name, 
        role, 
        status, 
        company_id,
        approved_at,
        approved_by
    ) VALUES (
        'user_gutorazevedo_placeholder'::uuid, -- placeholder, será atualizado
        'gutorazevedo@gmail.com',
        'Gustavo Azevedo',
        'admin_grupo',
        'approved',
        company_grupo_id,
        now(),
        'system'::uuid
    ) ON CONFLICT (email) DO NOTHING;
END $$;