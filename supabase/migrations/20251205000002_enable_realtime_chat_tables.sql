-- Habilitar realtime para tabelas de chat
-- Necessário para que as subscriptions em tempo real funcionem corretamente

-- Habilitar REPLICA IDENTITY para mod_comercial_atendimento_chat_conversations
ALTER TABLE mod_comercial_atendimento_chat_conversations REPLICA IDENTITY FULL;

-- Adicionar mod_comercial_atendimento_chat_conversations à publicação realtime
ALTER PUBLICATION supabase_realtime ADD TABLE mod_comercial_atendimento_chat_conversations;

-- Habilitar REPLICA IDENTITY para mod_comercial_atendimento_chat_conversations_messages
ALTER TABLE mod_comercial_atendimento_chat_conversations_messages REPLICA IDENTITY FULL;

-- Adicionar mod_comercial_atendimento_chat_conversations_messages à publicação realtime
ALTER PUBLICATION supabase_realtime ADD TABLE mod_comercial_atendimento_chat_conversations_messages;

