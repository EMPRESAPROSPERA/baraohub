-- ═══════════════════════════════════════════════════════════════════════════
-- SCRIPT DE TESTE - SISTEMA DE ROLES E NÍVEIS
-- ═══════════════════════════════════════════════════════════════════════════
-- Este script testa o novo sistema híbrido de permissões:
-- 1. Verificação por nível de acesso (0-99)
-- 2. Roles não-custom: aprovação automática por nível
-- 3. Roles custom: verificação de permissões específicas
-- ═══════════════════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════════════════
-- TESTE 1: Verificar Roles Padrão Existentes
-- ═══════════════════════════════════════════════════════════════════════════
SELECT 
  name,
  access_level,
  is_system,
  is_custom,
  permissions,
  description
FROM core_user_roles
ORDER BY access_level;

-- Resultado esperado:
-- superadmin | 0 | true | false | NULL | Super Administrador
-- admin      | 1 | true | false | NULL | Administrador
-- manager    | 2 | true | false | NULL | Gerente
-- user       | 3 | true | false | NULL | Usuário

-- ═══════════════════════════════════════════════════════════════════════════
-- TESTE 2: Criar Role Custom - Gerente Comercial (Nível 2)
-- ═══════════════════════════════════════════════════════════════════════════
INSERT INTO core_user_roles (name, access_level, is_custom, is_system, permissions, description)
VALUES (
  'Gerente Comercial',
  2,
  true,
  false,
  '{"can_access_crm": true, "can_view_reports": true, "can_access_financial": false, "can_manage_users": false}'::jsonb,
  'Gerente com foco em vendas, sem acesso financeiro'
)
ON CONFLICT (name) DO UPDATE SET
  access_level = EXCLUDED.access_level,
  is_custom = EXCLUDED.is_custom,
  permissions = EXCLUDED.permissions,
  description = EXCLUDED.description;

-- ═══════════════════════════════════════════════════════════════════════════
-- TESTE 3: Criar Role Custom - Gerente Financeiro (Nível 2)
-- ═══════════════════════════════════════════════════════════════════════════
INSERT INTO core_user_roles (name, access_level, is_custom, is_system, permissions, description)
VALUES (
  'Gerente Financeiro',
  2,
  true,
  false,
  '{"can_access_crm": false, "can_view_reports": true, "can_access_financial": true, "can_manage_users": false}'::jsonb,
  'Gerente com foco em finanças, sem acesso ao CRM'
)
ON CONFLICT (name) DO UPDATE SET
  access_level = EXCLUDED.access_level,
  is_custom = EXCLUDED.is_custom,
  permissions = EXCLUDED.permissions,
  description = EXCLUDED.description;

-- ═══════════════════════════════════════════════════════════════════════════
-- TESTE 4: Verificar Mapeamento de Profiles
-- ═══════════════════════════════════════════════════════════════════════════
SELECT 
  p.user_id,
  p.first_name,
  p.last_name,
  p.role as role_enum,
  r.name as role_name,
  r.access_level,
  r.is_custom
FROM core_profiles p
LEFT JOIN core_user_roles r ON p.role_id = r.id
LIMIT 10;

-- ═══════════════════════════════════════════════════════════════════════════
-- TESTE 5: Testar Função core_check_permission - Role NÃO-CUSTOM
-- ═══════════════════════════════════════════════════════════════════════════
-- Substitua 'ADMIN-USER-UUID-AQUI' pelo UUID de um admin real

-- Admin (nível 1) tentando acessar recurso nível 2 (deve aprovar)
SELECT core_check_permission(
  'ADMIN-USER-UUID-AQUI'::uuid,
  'can_access_financial',
  2
) as admin_can_access_financial;
-- Resultado esperado: true (nível 1 <= 2 e não-custom)

-- Admin (nível 1) tentando acessar recurso nível 0 (deve negar)
SELECT core_check_permission(
  'ADMIN-USER-UUID-AQUI'::uuid,
  'can_manage_superadmins',
  0
) as admin_can_manage_superadmins;
-- Resultado esperado: false (nível 1 > 0)

-- ═══════════════════════════════════════════════════════════════════════════
-- TESTE 6: Criar Usuário de Teste com Role Custom
-- ═══════════════════════════════════════════════════════════════════════════
-- Primeiro, buscar o ID do role "Gerente Comercial"
DO $$
DECLARE
  role_gerente_comercial_id UUID;
  test_user_id UUID;
BEGIN
  -- Buscar role
  SELECT id INTO role_gerente_comercial_id
  FROM core_user_roles
  WHERE name = 'Gerente Comercial';
  
  -- Buscar ou criar usuário de teste
  SELECT user_id INTO test_user_id
  FROM core_profiles
  WHERE email = 'teste.comercial@example.com'
  LIMIT 1;
  
  -- Atualizar role_id do usuário
  IF test_user_id IS NOT NULL AND role_gerente_comercial_id IS NOT NULL THEN
    UPDATE core_profiles
    SET role_id = role_gerente_comercial_id
    WHERE user_id = test_user_id;
    
    RAISE NOTICE 'Usuário de teste atualizado com role_id: %', role_gerente_comercial_id;
  ELSE
    RAISE NOTICE 'Usuário de teste não encontrado ou role não criado';
  END IF;
END $$;

-- ═══════════════════════════════════════════════════════════════════════════
-- TESTE 7: Testar Função core_check_permission - Role CUSTOM
-- ═══════════════════════════════════════════════════════════════════════════
-- Substitua 'TEST-USER-UUID-AQUI' pelo UUID do usuário de teste

-- Gerente Comercial tentando acessar CRM (permissão habilitada)
SELECT core_check_permission(
  'TEST-USER-UUID-AQUI'::uuid,
  'can_access_crm',
  2
) as gerente_comercial_can_access_crm;
-- Resultado esperado: true (nível OK + custom + permissão habilitada)

-- Gerente Comercial tentando acessar financeiro (permissão DESabilitada)
SELECT core_check_permission(
  'TEST-USER-UUID-AQUI'::uuid,
  'can_access_financial',
  2
) as gerente_comercial_can_access_financial;
-- Resultado esperado: false (nível OK + custom + permissão desabilitada)

-- Gerente Comercial tentando acessar recurso nível 1 (nível insuficiente)
SELECT core_check_permission(
  'TEST-USER-UUID-AQUI'::uuid,
  'can_manage_users',
  1
) as gerente_comercial_can_manage_users;
-- Resultado esperado: false (nível 2 > 1 exigido)

-- ═══════════════════════════════════════════════════════════════════════════
-- TESTE 8: Testar Fallback para ENUM (usuários sem role_id)
-- ═══════════════════════════════════════════════════════════════════════════
-- Para usuários que ainda não têm role_id, a função deve usar o ENUM

SELECT 
  p.user_id,
  p.role::text as role_enum,
  core_check_permission(p.user_id, 'can_access_crm', 2) as can_access,
  CASE 
    WHEN p.role::text = 'superadmin' THEN 0
    WHEN p.role::text = 'admin' THEN 1
    WHEN p.role::text = 'manager' THEN 2
    WHEN p.role::text = 'user' THEN 3
  END as nivel_calculado
FROM core_profiles p
WHERE p.role_id IS NULL
LIMIT 5;

-- ═══════════════════════════════════════════════════════════════════════════
-- TESTE 9: Listar Todos os Roles (Padrão + Custom)
-- ═══════════════════════════════════════════════════════════════════════════
SELECT 
  name,
  description,
  access_level,
  is_system,
  is_custom,
  CASE 
    WHEN is_custom THEN jsonb_pretty(permissions)
    ELSE 'Todas as permissões do nível'
  END as permissions_info,
  created_at
FROM core_user_roles
ORDER BY access_level, is_system DESC, name;

-- ═══════════════════════════════════════════════════════════════════════════
-- TESTE 10: Verificar Integridade
-- ═══════════════════════════════════════════════════════════════════════════
-- Verificar se todos os profiles têm role_id mapeado
SELECT 
  COUNT(*) as total_profiles,
  COUNT(role_id) as profiles_com_role_id,
  COUNT(*) - COUNT(role_id) as profiles_sem_role_id
FROM core_profiles;

-- Listar profiles sem role_id (devem usar fallback para ENUM)
SELECT 
  user_id,
  email,
  role::text as role_enum,
  role_id
FROM core_profiles
WHERE role_id IS NULL;

-- ═══════════════════════════════════════════════════════════════════════════
-- TESTE 11: Performance - Função core_check_permission
-- ═══════════════════════════════════════════════════════════════════════════
EXPLAIN ANALYZE
SELECT core_check_permission(
  (SELECT user_id FROM core_profiles LIMIT 1),
  'can_access_crm',
  2
);

-- ═══════════════════════════════════════════════════════════════════════════
-- LIMPEZA (OPCIONAL - remover roles de teste)
-- ═══════════════════════════════════════════════════════════════════════════
-- CUIDADO: Só executar se quiser remover os roles custom criados

-- DELETE FROM core_user_roles 
-- WHERE name IN ('Gerente Comercial', 'Gerente Financeiro') 
--   AND is_system = false;

-- ═══════════════════════════════════════════════════════════════════════════
-- FIM DOS TESTES
-- ═══════════════════════════════════════════════════════════════════════════


















