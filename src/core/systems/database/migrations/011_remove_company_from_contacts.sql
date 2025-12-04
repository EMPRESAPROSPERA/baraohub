-- ==========================================
-- MIGRATION 011: Remover Company ID dos Contatos WhatsApp
-- Descrição: Contatos herdam escopo da instância, não precisam de hub_company_id
-- Data: 2025-12-03
-- Dependências: 010_unify_whatsapp_scope_system.sql
-- ==========================================

-- ==========================================
-- PROBLEMA:
-- Contatos WhatsApp tinham hub_company_id e company_id, mas isso é redundante.
-- O escopo deve ser definido pela INSTÂNCIA, não pelo contato individual.
-- ==========================================

-- SOLUÇÃO:
-- Remover campos de empresa dos contatos. O escopo é herdado da instância via instance_id.
-- ==========================================

-- ==========================================
-- PASSO 1: Verificar se há contatos com instance_id NULL
-- ==========================================

DO $$
DECLARE
  v_orphan_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_orphan_count
  FROM mod_comercial_atendimento_whatsapp_contacts
  WHERE instance_id IS NULL;
  
  IF v_orphan_count > 0 THEN
    RAISE WARNING 'Encontrados % contatos sem instance_id. Estes contatos serão vinculados à primeira instância ativa.', v_orphan_count;
    
    -- Vincular contatos órfãos à primeira instância ativa
    UPDATE mod_comercial_atendimento_whatsapp_contacts
    SET instance_id = (
      SELECT id FROM mod_comercial_atendimento_whatsapp_instances 
      WHERE is_active = true 
      ORDER BY created_at 
      LIMIT 1
    )
    WHERE instance_id IS NULL;
  END IF;
END $$;

-- ==========================================
-- PASSO 2: Garantir que instance_id não pode ser NULL
-- ==========================================

ALTER TABLE mod_comercial_atendimento_whatsapp_contacts
  ALTER COLUMN instance_id SET NOT NULL;

COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_contacts.instance_id IS 
  'Instância WhatsApp de origem do contato. O escopo de acesso é herdado da instância.';

-- ==========================================
-- PASSO 3: Remover policies antigas ANTES de dropar colunas
-- ==========================================

-- Remover TODAS as policies antigas que podem depender de hub_company_id
DROP POLICY IF EXISTS "Users can access whatsapp contacts from their company" ON mod_comercial_atendimento_whatsapp_contacts;
DROP POLICY IF EXISTS "whatsapp_contacts_select_policy" ON mod_comercial_atendimento_whatsapp_contacts;
DROP POLICY IF EXISTS "whatsapp_contacts_insert_policy" ON mod_comercial_atendimento_whatsapp_contacts;
DROP POLICY IF EXISTS "whatsapp_contacts_update_policy" ON mod_comercial_atendimento_whatsapp_contacts;
DROP POLICY IF EXISTS "whatsapp_contacts_delete_policy" ON mod_comercial_atendimento_whatsapp_contacts;

-- ==========================================
-- PASSO 4: Remover campos de empresa
-- ==========================================

-- Remover company_id (sistema legado)
ALTER TABLE mod_comercial_atendimento_whatsapp_contacts
  DROP COLUMN IF EXISTS company_id;

-- Remover hub_company_id (redundante - escopo vem da instância)
ALTER TABLE mod_comercial_atendimento_whatsapp_contacts
  DROP COLUMN IF EXISTS hub_company_id;

-- ==========================================
-- PASSO 5: Atualizar índices
-- ==========================================

-- Índice otimizado para buscar contatos por instância
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_instance_active 
  ON mod_comercial_atendimento_whatsapp_contacts(instance_id, is_active) 
  WHERE is_active = true;

-- Índice para busca por JID
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_remote_jid 
  ON mod_comercial_atendimento_whatsapp_contacts(ev_remote_jid);

-- Índice para busca por nome
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_push_name 
  ON mod_comercial_atendimento_whatsapp_contacts(ev_push_name) 
  WHERE ev_push_name IS NOT NULL;

-- ==========================================
-- PASSO 6: Criar VIEW Helper para buscar contatos com escopo
-- ==========================================

-- View que retorna contatos filtrados pelo escopo da instância
CREATE OR REPLACE VIEW vw_whatsapp_contacts_with_scope AS
SELECT 
  c.*,
  i.is_global as instance_is_global,
  i.scope_set_id as instance_scope_set_id,
  i.effective_scope as instance_effective_scope,
  i.instance_name
FROM mod_comercial_atendimento_whatsapp_contacts c
INNER JOIN mod_comercial_atendimento_whatsapp_instances i ON i.id = c.instance_id
WHERE c.is_active = true
  AND i.is_active = true;

COMMENT ON VIEW vw_whatsapp_contacts_with_scope IS 
  'Contatos WhatsApp com informações de escopo herdadas da instância. Use esta view para consultas que precisam verificar escopo.';

-- ==========================================
-- PASSO 7: Criar novas RLS Policies baseadas no escopo da INSTÂNCIA
-- ==========================================
CREATE POLICY "whatsapp_contacts_select_policy" 
  ON mod_comercial_atendimento_whatsapp_contacts
  FOR SELECT
  USING (
    -- Contatos visíveis se a instância for acessível ao usuário
    EXISTS (
      SELECT 1 
      FROM mod_comercial_atendimento_whatsapp_instances i
      WHERE i.id = mod_comercial_atendimento_whatsapp_contacts.instance_id
        AND (
          -- Instância global: todos veem
          i.is_global = true
          OR
          -- Instância restrita: verificar acesso ao scope
          check_user_has_scope_access(i.scope_set_id, i.is_global)
        )
    )
  );

CREATE POLICY "whatsapp_contacts_insert_policy" 
  ON mod_comercial_atendimento_whatsapp_contacts
  FOR INSERT
  WITH CHECK (
    -- Apenas usuários com acesso à instância podem adicionar contatos
    EXISTS (
      SELECT 1 
      FROM mod_comercial_atendimento_whatsapp_instances i
      WHERE i.id = mod_comercial_atendimento_whatsapp_contacts.instance_id
        AND (
          i.is_global = true
          OR
          check_user_has_scope_access(i.scope_set_id, i.is_global)
        )
    )
  );

CREATE POLICY "whatsapp_contacts_update_policy" 
  ON mod_comercial_atendimento_whatsapp_contacts
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 
      FROM mod_comercial_atendimento_whatsapp_instances i
      WHERE i.id = mod_comercial_atendimento_whatsapp_contacts.instance_id
        AND (
          i.is_global = true
          OR
          check_user_has_scope_access(i.scope_set_id, i.is_global)
        )
    )
  );

CREATE POLICY "whatsapp_contacts_delete_policy" 
  ON mod_comercial_atendimento_whatsapp_contacts
  FOR DELETE
  USING (
    -- Apenas admins podem deletar contatos
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'superadmin')
    )
  );

-- ==========================================
-- PASSO 8: Atualizar tabela de histórico
-- ==========================================

-- Remover policies antigas do histórico
DROP POLICY IF EXISTS "Users access by company" ON mod_comercial_atendimento_whatsapp_contacts_history;
DROP POLICY IF EXISTS "whatsapp_contacts_history_select_policy" ON mod_comercial_atendimento_whatsapp_contacts_history;
DROP POLICY IF EXISTS "whatsapp_contacts_history_insert_policy" ON mod_comercial_atendimento_whatsapp_contacts_history;

-- Remover hub_company_id do histórico
ALTER TABLE mod_comercial_atendimento_whatsapp_contacts_history
  DROP COLUMN IF EXISTS hub_company_id;

-- ==========================================
-- FINALIZAÇÃO
-- ==========================================

DO $$
BEGIN
  RAISE NOTICE '✅ Migration 011 concluída: hub_company_id removido dos contatos WhatsApp!';
  RAISE NOTICE '   - Contatos agora herdam escopo da instância via instance_id';
  RAISE NOTICE '   - RLS Policies atualizadas para verificar escopo da instância';
  RAISE NOTICE '   - View helper criada: vw_whatsapp_contacts_with_scope';
  RAISE NOTICE '   - Índices otimizados criados';
END $$;

