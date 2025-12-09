-- ============================================================================
-- Migração: Garantir CASCADE DELETE em todas as tabelas relacionadas
-- Data: 2025-02-01
-- Módulo: Comercial - Atendimento WhatsApp
-- Descrição: Garante que ao deletar uma instância WhatsApp, todos os dados
--            relacionados sejam deletados em cascata automaticamente
-- ============================================================================

-- 1. mod_comercial_atendimento_whatsapp_n8n_setup
-- Deletar setup N8N quando instância for deletada
DO $$
BEGIN
  -- Remover constraint antiga se existir
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'mod_comercial_atendimento_whatsapp_n8n_setup_instance_id_fkey'
  ) THEN
    ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_setup
    DROP CONSTRAINT mod_comercial_atendimento_whatsapp_n8n_setup_instance_id_fkey;
  END IF;
  
  -- Adicionar constraint com CASCADE DELETE
  ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_setup
  ADD CONSTRAINT mod_comercial_atendimento_whatsapp_n8n_setup_instance_id_fkey
  FOREIGN KEY (instance_id) 
  REFERENCES mod_comercial_atendimento_whatsapp_instances(id) 
  ON DELETE CASCADE;
END $$;

-- 2. mod_comercial_atendimento_whatsapp_contacts
-- Deletar contatos quando instância for deletada
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'mod_comercial_atendimento_whatsapp_contacts_instance_id_fkey'
  ) THEN
    ALTER TABLE mod_comercial_atendimento_whatsapp_contacts
    DROP CONSTRAINT mod_comercial_atendimento_whatsapp_contacts_instance_id_fkey;
  END IF;
  
  ALTER TABLE mod_comercial_atendimento_whatsapp_contacts
  ADD CONSTRAINT mod_comercial_atendimento_whatsapp_contacts_instance_id_fkey
  FOREIGN KEY (instance_id) 
  REFERENCES mod_comercial_atendimento_whatsapp_instances(id) 
  ON DELETE CASCADE;
END $$;

-- 3. mod_comercial_atendimento_whatsapp_messages
-- Deletar mensagens quando instância for deletada
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'mod_comercial_atendimento_whatsapp_messages_instance_id_fkey'
  ) THEN
    ALTER TABLE mod_comercial_atendimento_whatsapp_messages
    DROP CONSTRAINT mod_comercial_atendimento_whatsapp_messages_instance_id_fkey;
  END IF;
  
  ALTER TABLE mod_comercial_atendimento_whatsapp_messages
  ADD CONSTRAINT mod_comercial_atendimento_whatsapp_messages_instance_id_fkey
  FOREIGN KEY (instance_id) 
  REFERENCES mod_comercial_atendimento_whatsapp_instances(id) 
  ON DELETE CASCADE;
END $$;

-- 4. mod_comercial_atendimento_whatsapp_metrics
-- Deletar métricas quando instância for deletada
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'mod_comercial_atendimento_whatsapp_metrics_integration_id_fkey'
  ) THEN
    ALTER TABLE mod_comercial_atendimento_whatsapp_metrics
    DROP CONSTRAINT mod_comercial_atendimento_whatsapp_metrics_integration_id_fkey;
  END IF;
  
  ALTER TABLE mod_comercial_atendimento_whatsapp_metrics
  ADD CONSTRAINT mod_comercial_atendimento_whatsapp_metrics_integration_id_fkey
  FOREIGN KEY (integration_id) 
  REFERENCES mod_comercial_atendimento_whatsapp_instances(id) 
  ON DELETE CASCADE;
END $$;

-- 5. mod_comercial_contacts (ev_instance_id)
-- Manter SET NULL para contatos comerciais (não deletar contato comercial quando instância for deletada)
-- Esta constraint já deve existir, apenas verificamos
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'mod_comercial_contacts_ev_instance_id_fkey'
  ) THEN
    ALTER TABLE mod_comercial_contacts
    ADD CONSTRAINT mod_comercial_contacts_ev_instance_id_fkey
    FOREIGN KEY (ev_instance_id) 
    REFERENCES mod_comercial_atendimento_whatsapp_instances(id) 
    ON DELETE SET NULL;
  END IF;
END $$;

-- 6. mod_comercial_atendimento_chat_conversations (se tiver instance_id)
-- Deletar conversas quando instância for deletada
DO $$
BEGIN
  -- Verificar se a coluna instance_id existe na tabela
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mod_comercial_atendimento_chat_conversations' 
    AND column_name = 'instance_id'
  ) THEN
    -- Remover constraint antiga se existir
    IF EXISTS (
      SELECT 1 FROM pg_constraint 
      WHERE conname = 'mod_comercial_atendimento_chat_conversations_instance_id_fkey'
    ) THEN
      ALTER TABLE mod_comercial_atendimento_chat_conversations
      DROP CONSTRAINT mod_comercial_atendimento_chat_conversations_instance_id_fkey;
    END IF;
    
    -- Adicionar constraint com CASCADE DELETE
    ALTER TABLE mod_comercial_atendimento_chat_conversations
    ADD CONSTRAINT mod_comercial_atendimento_chat_conversations_instance_id_fkey
    FOREIGN KEY (instance_id) 
    REFERENCES mod_comercial_atendimento_whatsapp_instances(id) 
    ON DELETE CASCADE;
  END IF;
END $$;

-- 7. mod_comercial_atendimento_whatsapp_contacts_history (se tiver instance_id)
-- Deletar histórico de contatos quando instância for deletada
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mod_comercial_atendimento_whatsapp_contacts_history' 
    AND column_name = 'instance_id'
  ) THEN
    IF EXISTS (
      SELECT 1 FROM pg_constraint 
      WHERE conname = 'mod_comercial_atendimento_whatsapp_contacts_history_instance_id_fkey'
    ) THEN
      ALTER TABLE mod_comercial_atendimento_whatsapp_contacts_history
      DROP CONSTRAINT mod_comercial_atendimento_whatsapp_contacts_history_instance_id_fkey;
    END IF;
    
    ALTER TABLE mod_comercial_atendimento_whatsapp_contacts_history
    ADD CONSTRAINT mod_comercial_atendimento_whatsapp_contacts_history_instance_id_fkey
    FOREIGN KEY (instance_id) 
    REFERENCES mod_comercial_atendimento_whatsapp_instances(id) 
    ON DELETE CASCADE;
  END IF;
END $$;

-- 8. mod_comercial_atendimento_whatsapp_seller_assignments (se tiver instance_id)
-- Deletar atribuições de vendedor quando instância for deletada
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mod_comercial_atendimento_whatsapp_seller_assignments' 
    AND column_name = 'instance_id'
  ) THEN
    IF EXISTS (
      SELECT 1 FROM pg_constraint 
      WHERE conname = 'mod_comercial_atendimento_whatsapp_seller_assignments_instance_id_fkey'
    ) THEN
      ALTER TABLE mod_comercial_atendimento_whatsapp_seller_assignments
      DROP CONSTRAINT mod_comercial_atendimento_whatsapp_seller_assignments_instance_id_fkey;
    END IF;
    
    ALTER TABLE mod_comercial_atendimento_whatsapp_seller_assignments
    ADD CONSTRAINT mod_comercial_atendimento_whatsapp_seller_assignments_instance_id_fkey
    FOREIGN KEY (instance_id) 
    REFERENCES mod_comercial_atendimento_whatsapp_instances(id) 
    ON DELETE CASCADE;
  END IF;
END $$;

-- Comentários de documentação
COMMENT ON CONSTRAINT mod_comercial_atendimento_whatsapp_n8n_setup_instance_id_fkey 
  ON mod_comercial_atendimento_whatsapp_n8n_setup IS 
  'FK para mod_comercial_atendimento_whatsapp_instances - CASCADE DELETE: Setup N8N é deletado quando instância é deletada';

COMMENT ON CONSTRAINT mod_comercial_atendimento_whatsapp_contacts_instance_id_fkey 
  ON mod_comercial_atendimento_whatsapp_contacts IS 
  'FK para mod_comercial_atendimento_whatsapp_instances - CASCADE DELETE: Contatos são deletados quando instância é deletada';

COMMENT ON CONSTRAINT mod_comercial_atendimento_whatsapp_messages_instance_id_fkey 
  ON mod_comercial_atendimento_whatsapp_messages IS 
  'FK para mod_comercial_atendimento_whatsapp_instances - CASCADE DELETE: Mensagens são deletadas quando instância é deletada';

COMMENT ON CONSTRAINT mod_comercial_atendimento_whatsapp_metrics_integration_id_fkey 
  ON mod_comercial_atendimento_whatsapp_metrics IS 
  'FK para mod_comercial_atendimento_whatsapp_instances - CASCADE DELETE: Métricas são deletadas quando instância é deletada';

COMMENT ON CONSTRAINT mod_comercial_contacts_ev_instance_id_fkey 
  ON mod_comercial_contacts IS 
  'FK para mod_comercial_atendimento_whatsapp_instances - SET NULL: Contato comercial mantém referência mas perde vínculo com instância deletada';

-- Comentários adicionais para tabelas opcionais
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mod_comercial_atendimento_chat_conversations' 
    AND column_name = 'instance_id'
  ) THEN
    COMMENT ON CONSTRAINT mod_comercial_atendimento_chat_conversations_instance_id_fkey 
      ON mod_comercial_atendimento_chat_conversations IS 
      'FK para mod_comercial_atendimento_whatsapp_instances - CASCADE DELETE: Conversas são deletadas quando instância é deletada';
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mod_comercial_atendimento_whatsapp_contacts_history' 
    AND column_name = 'instance_id'
  ) THEN
    COMMENT ON CONSTRAINT mod_comercial_atendimento_whatsapp_contacts_history_instance_id_fkey 
      ON mod_comercial_atendimento_whatsapp_contacts_history IS 
      'FK para mod_comercial_atendimento_whatsapp_instances - CASCADE DELETE: Histórico de contatos é deletado quando instância é deletada';
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mod_comercial_atendimento_whatsapp_seller_assignments' 
    AND column_name = 'instance_id'
  ) THEN
    COMMENT ON CONSTRAINT mod_comercial_atendimento_whatsapp_seller_assignments_instance_id_fkey 
      ON mod_comercial_atendimento_whatsapp_seller_assignments IS 
      'FK para mod_comercial_atendimento_whatsapp_instances - CASCADE DELETE: Atribuições de vendedor são deletadas quando instância é deletada';
  END IF;
END $$;

