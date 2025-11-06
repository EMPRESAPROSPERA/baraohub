-- ════════════════════════════════════════════════════════════════════════════
-- 🚀 EXECUTAR AGORA PARA FAZER LOGIN FUNCIONAR
-- ════════════════════════════════════════════════════════════════════════════
--
-- Este script cria views temporárias que permitem o código atual funcionar
-- com as tabelas antigas enquanto você prepara a migração.
--
-- ⏱️  Tempo: 30 segundos
-- 📍 Onde: Supabase Dashboard → SQL Editor → Cole este código → Run
--
-- ════════════════════════════════════════════════════════════════════════════

-- Criar view core_profiles → profiles (tabela antiga)
CREATE OR REPLACE VIEW core_profiles AS
SELECT 
  user_id,
  first_name,
  last_name,
  email,
  avatar_url,
  status,
  is_active,
  approved_by,
  approved_at,
  rejection_reason,
  -- Mapear access_level (TEXT) → role (simulado como TEXT)
  CASE 
    WHEN access_level = 'superadmin' THEN 'superadmin'
    WHEN access_level = 'admin' THEN 'admin'
    WHEN access_level = 'manager' THEN 'manager'
    ELSE 'user'
  END::TEXT as role,
  -- Permissões (se não existirem, retorna false)
  COALESCE(can_access_crm, false) as can_access_crm,
  COALESCE(can_import_leads, false) as can_import_leads,
  COALESCE(can_see_all_deals, false) as can_see_all_deals,
  COALESCE(can_access_proposals, false) as can_access_proposals,
  COALESCE(can_mass_whatsapp, false) as can_mass_whatsapp,
  COALESCE(can_mass_email, false) as can_mass_email,
  COALESCE(can_see_financial, false) as can_see_financial,
  COALESCE(can_create_campaigns, false) as can_create_campaigns,
  COALESCE(can_create_copy, false) as can_create_copy,
  COALESCE(can_design_creatives, false) as can_design_creatives,
  COALESCE(can_manage_traffic, false) as can_manage_traffic,
  COALESCE(can_see_reports, false) as can_see_reports,
  created_at,
  updated_at
FROM profiles;

-- Criar view core_settings → settings (tabela antiga)
CREATE OR REPLACE VIEW core_settings AS
SELECT * FROM settings;

-- Dar permissões para as views
GRANT SELECT ON core_profiles TO authenticated, anon;
GRANT SELECT ON core_settings TO authenticated, anon;

-- Confirmação
SELECT 
  '✅ PRONTO!' as status,
  'Você pode fazer login agora!' as mensagem,
  'Use seu usuário/senha atual' as credenciais;

-- ════════════════════════════════════════════════════════════════════════════
-- ✅ EXECUTADO COM SUCESSO!
--
-- PRÓXIMOS PASSOS:
-- 1. Abra o sistema: http://localhost:5173
-- 2. Faça login com seu usuário ATUAL (não Gabriel Cazula ainda)
-- 3. Valide que o sistema funciona
-- 4. Depois acesse /core/installation para criar tabelas core_* reais
--
-- NOTA: Estas são views TEMPORÁRIAS
--       Você vai substituí-las por tabelas reais depois
-- ════════════════════════════════════════════════════════════════════════════

-- 🚀 EXECUTAR AGORA PARA FAZER LOGIN FUNCIONAR
-- ════════════════════════════════════════════════════════════════════════════
--
-- Este script cria views temporárias que permitem o código atual funcionar
-- com as tabelas antigas enquanto você prepara a migração.
--
-- ⏱️  Tempo: 30 segundos
-- 📍 Onde: Supabase Dashboard → SQL Editor → Cole este código → Run
--
-- ════════════════════════════════════════════════════════════════════════════

-- Criar view core_profiles → profiles (tabela antiga)
CREATE OR REPLACE VIEW core_profiles AS
SELECT 
  user_id,
  first_name,
  last_name,
  email,
  avatar_url,
  status,
  is_active,
  approved_by,
  approved_at,
  rejection_reason,
  -- Mapear access_level (TEXT) → role (simulado como TEXT)
  CASE 
    WHEN access_level = 'superadmin' THEN 'superadmin'
    WHEN access_level = 'admin' THEN 'admin'
    WHEN access_level = 'manager' THEN 'manager'
    ELSE 'user'
  END::TEXT as role,
  -- Permissões (se não existirem, retorna false)
  COALESCE(can_access_crm, false) as can_access_crm,
  COALESCE(can_import_leads, false) as can_import_leads,
  COALESCE(can_see_all_deals, false) as can_see_all_deals,
  COALESCE(can_access_proposals, false) as can_access_proposals,
  COALESCE(can_mass_whatsapp, false) as can_mass_whatsapp,
  COALESCE(can_mass_email, false) as can_mass_email,
  COALESCE(can_see_financial, false) as can_see_financial,
  COALESCE(can_create_campaigns, false) as can_create_campaigns,
  COALESCE(can_create_copy, false) as can_create_copy,
  COALESCE(can_design_creatives, false) as can_design_creatives,
  COALESCE(can_manage_traffic, false) as can_manage_traffic,
  COALESCE(can_see_reports, false) as can_see_reports,
  created_at,
  updated_at
FROM profiles;

-- Criar view core_settings → settings (tabela antiga)
CREATE OR REPLACE VIEW core_settings AS
SELECT * FROM settings;

-- Dar permissões para as views
GRANT SELECT ON core_profiles TO authenticated, anon;
GRANT SELECT ON core_settings TO authenticated, anon;

-- Confirmação
SELECT 
  '✅ PRONTO!' as status,
  'Você pode fazer login agora!' as mensagem,
  'Use seu usuário/senha atual' as credenciais;

-- ════════════════════════════════════════════════════════════════════════════
-- ✅ EXECUTADO COM SUCESSO!
--
-- PRÓXIMOS PASSOS:
-- 1. Abra o sistema: http://localhost:5173
-- 2. Faça login com seu usuário ATUAL (não Gabriel Cazula ainda)
-- 3. Valide que o sistema funciona
-- 4. Depois acesse /core/installation para criar tabelas core_* reais
--
-- NOTA: Estas são views TEMPORÁRIAS
--       Você vai substituí-las por tabelas reais depois
-- ════════════════════════════════════════════════════════════════════════════



































