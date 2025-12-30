-- ==========================================
-- Script para verificar escopo de instâncias WhatsApp
-- Data: 2025-12-21
-- ==========================================

-- 1. Listar todas as instâncias com seus escopos
SELECT 
  id,
  instance_name,
  hub_company_id,
  scope_set_id,
  is_global,
  effective_scope,
  created_at,
  updated_at
FROM mod_comercial_atendimento_whatsapp_instances
ORDER BY updated_at DESC;

-- 2. Verificar instância específica (substitua o ID)
-- SELECT 
--   id,
--   instance_name,
--   hub_company_id,
--   scope_set_id,
--   is_global,
--   effective_scope,
--   (SELECT trade_name FROM core_hub_companies WHERE id = hub_company_id) as company_name,
--   (SELECT code FROM core_hub_companies WHERE id = hub_company_id) as company_code,
--   (SELECT name FROM core_hub_scope_sets WHERE id = scope_set_id) as scope_set_name,
--   created_at,
--   updated_at
-- FROM mod_comercial_atendimento_whatsapp_instances
-- WHERE id = 'SEU_ID_AQUI';

-- 3. Verificar empresas disponíveis
SELECT 
  id,
  trade_name,
  legal_name,
  code
FROM core_hub_companies
ORDER BY trade_name;

-- 4. Verificar se há instâncias com hub_company_id mas is_global = true (inconsistência)
SELECT 
  id,
  instance_name,
  hub_company_id,
  is_global,
  effective_scope
FROM mod_comercial_atendimento_whatsapp_instances
WHERE is_global = true 
  AND hub_company_id IS NOT NULL;

-- 5. Verificar se há instâncias com scope_set_id mas is_global = true (inconsistência)
SELECT 
  id,
  instance_name,
  scope_set_id,
  is_global,
  effective_scope
FROM mod_comercial_atendimento_whatsapp_instances
WHERE is_global = true 
  AND scope_set_id IS NOT NULL;

-- 6. Verificar instâncias por empresa específica
-- SELECT 
--   i.id,
--   i.instance_name,
--   i.hub_company_id,
--   c.trade_name as company_name,
--   c.code as company_code,
--   i.is_global,
--   i.effective_scope
-- FROM mod_comercial_atendimento_whatsapp_instances i
-- LEFT JOIN core_hub_companies c ON c.id = i.hub_company_id
-- WHERE i.hub_company_id = 'ID_DA_EMPRESA_AQUI'
--    OR c.code = 'MOVEIS'  -- ou 'MADEIRAS'
-- ORDER BY i.updated_at DESC;











