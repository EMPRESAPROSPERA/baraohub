-- ==========================================
-- MIGRATION: Adicionar hub_company_id às conversas
-- Data: 2025-12-22
-- Descrição: Adiciona hub_company_id à tabela de conversas para suporte real a multi-tenancy
-- ==========================================

-- 1. Adicionar a coluna hub_company_id se não existir
ALTER TABLE mod_comercial_atendimento_chat_conversations 
ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES core_hub_companies(id);

-- 2. Popular hub_company_id a partir da instância (vinculada via instance_id)
UPDATE mod_comercial_atendimento_chat_conversations c
SET hub_company_id = i.hub_company_id
FROM mod_comercial_atendimento_whatsapp_instances i
WHERE c.instance_id = i.id
  AND c.hub_company_id IS NULL;

-- 3. Fallback: Se ainda houver nulos, tentar popular a partir de company_id (legado)
UPDATE mod_comercial_atendimento_chat_conversations
SET hub_company_id = company_id
WHERE hub_company_id IS NULL AND company_id IS NOT NULL;

-- 4. Criar índice para performance
CREATE INDEX IF NOT EXISTS idx_chat_conversations_hub_company_id 
ON mod_comercial_atendimento_chat_conversations(hub_company_id);

-- 5. Atualizar RLS Policies para usar hub_company_id
DROP POLICY IF EXISTS "Users view accessible conversations" ON mod_comercial_atendimento_chat_conversations;

CREATE POLICY "Users view accessible conversations" ON mod_comercial_atendimento_chat_conversations
  FOR SELECT
  USING (
    -- SuperAdmin vê tudo
    (SELECT role FROM core_profiles WHERE user_id = auth.uid()) = 'superadmin'
    OR
    -- Se tem hub_company_id, verifica se corresponde à empresa do usuário
    (
      hub_company_id IS NOT NULL 
      AND hub_company_id IN (
        SELECT company_id FROM core_profiles WHERE user_id = auth.uid()
      )
    )
    OR
    -- Fallback para o sistema de scopes (legado ou híbrido)
    check_user_has_scope_access(scope_set_id, is_global, hub_company_id)
  );

COMMENT ON COLUMN mod_comercial_atendimento_chat_conversations.hub_company_id IS 'Empresa proprietária da conversa (FK para core_hub_companies). Essencial para multi-tenancy.';
