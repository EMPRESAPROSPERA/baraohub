-- Migração: Atualizar instance_id nas conversas usando wa_instance_identifier do metadata
-- Data: 2025-12-10
-- Descrição: Atualiza conversas que foram importadas sem instance_id, usando o wa_instance_identifier
--            do metadata para fazer lookup na tabela de instâncias

-- Atualizar conversas sem instance_id usando wa_instance_identifier do metadata
UPDATE mod_comercial_atendimento_chat_conversations c
SET instance_id = i.id
FROM mod_comercial_atendimento_whatsapp_instances i
WHERE c.instance_id IS NULL
  AND c.metadata->>'wa_instance_identifier' IS NOT NULL
  AND (
    c.metadata->>'wa_instance_identifier' = i.instance_key
    OR c.metadata->>'wa_instance_identifier' = i.instance_name
  );

-- Log da quantidade de conversas atualizadas
DO $$
DECLARE
  updated_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO updated_count
  FROM mod_comercial_atendimento_chat_conversations
  WHERE instance_id IS NOT NULL
    AND metadata->>'wa_instance_identifier' IS NOT NULL;
  
  RAISE NOTICE 'Migração concluída: % conversas agora têm instance_id', updated_count;
END $$;

