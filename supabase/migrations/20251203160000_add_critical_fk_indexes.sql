-- Migração: Adicionar índices em Foreign Keys críticas
-- Performance: JOINs em tabelas grandes sem índices causam full table scans
-- Prioridade: Tabelas com >1000 rows primeiro
-- Nota: Sem CONCURRENTLY para compatibilidade com transações

-- PRIORIDADE ALTA: Tabelas com >10k rows
-- mod_comercial_atendimento_chat_conversations_messages (35k rows)
CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation_id 
  ON mod_comercial_atendimento_chat_conversations_messages(conversation_id);

CREATE INDEX IF NOT EXISTS idx_chat_messages_instance_id 
  ON mod_comercial_atendimento_chat_conversations_messages(instance_id);

-- PRIORIDADE MÉDIA: Tabelas com >1k rows
-- mod_comercial_atendimento_whatsapp_contacts_history (6k rows)
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_history_contact_id 
  ON mod_comercial_atendimento_whatsapp_contacts_history(contact_id);

-- mod_comercial_atendimento_clients (855 rows)
CREATE INDEX IF NOT EXISTS idx_atendimento_clients_whatsapp_contact_id 
  ON mod_comercial_atendimento_clients(whatsapp_contact_id);

CREATE INDEX IF NOT EXISTS idx_atendimento_clients_scope_set_id 
  ON mod_comercial_atendimento_clients(scope_set_id);

-- mod_marketing_leads (estimado >500 rows)
CREATE INDEX IF NOT EXISTS idx_marketing_leads_assigned_to 
  ON mod_marketing_leads(assigned_to);

CREATE INDEX IF NOT EXISTS idx_marketing_leads_campaign_id 
  ON mod_marketing_leads(campaign_id);

CREATE INDEX IF NOT EXISTS idx_marketing_leads_company_id 
  ON mod_marketing_leads(company_id);

-- mod_comercial_clientes (421 rows)
CREATE INDEX IF NOT EXISTS idx_comercial_clientes_hub_unit_id 
  ON mod_comercial_clientes(hub_unit_id);

-- mod_comercial_atendimento_chat_conversations (59 rows + alto volume de queries)
CREATE INDEX IF NOT EXISTS idx_chat_conversations_instance_id 
  ON mod_comercial_atendimento_chat_conversations(instance_id);

CREATE INDEX IF NOT EXISTS idx_chat_conversations_negocio_id 
  ON mod_comercial_atendimento_chat_conversations(negocio_id);

CREATE INDEX IF NOT EXISTS idx_chat_conversations_scope_set_id 
  ON mod_comercial_atendimento_chat_conversations(scope_set_id);

-- mod_producao_ordens (14 rows mas FKs frequentes em relatórios)
CREATE INDEX IF NOT EXISTS idx_producao_ordens_assigned_operator 
  ON mod_producao_ordens(assigned_operator);

CREATE INDEX IF NOT EXISTS idx_producao_ordens_customer_id 
  ON mod_producao_ordens(customer_id);

CREATE INDEX IF NOT EXISTS idx_producao_ordens_order_id 
  ON mod_producao_ordens(order_id);

CREATE INDEX IF NOT EXISTS idx_producao_ordens_quote_id 
  ON mod_producao_ordens(quote_id);

-- mod_comercial_orcamentos_itens (13 rows mas JOIN frequente)
CREATE INDEX IF NOT EXISTS idx_orcamentos_itens_quote_id 
  ON mod_comercial_orcamentos_itens(quote_id);

CREATE INDEX IF NOT EXISTS idx_orcamentos_itens_dof_lote_id 
  ON mod_comercial_orcamentos_itens(dof_lote_id);

-- Comentários para auditoria futura
COMMENT ON INDEX idx_chat_messages_conversation_id IS 
  'Performance: JOIN frequente em queries de mensagens (35k rows)';

COMMENT ON INDEX idx_whatsapp_contacts_history_contact_id IS 
  'Performance: JOIN frequente em histórico de contatos (6k rows)';

COMMENT ON INDEX idx_marketing_leads_campaign_id IS 
  'Performance: JOIN frequente em análises de campanha';

COMMENT ON INDEX idx_producao_ordens_quote_id IS 
  'Performance: JOIN frequente em relatórios de produção';


-- Prioridade: Tabelas com >1000 rows primeiro
-- Nota: Sem CONCURRENTLY para compatibilidade com transações

-- PRIORIDADE ALTA: Tabelas com >10k rows
-- mod_comercial_atendimento_chat_conversations_messages (35k rows)
CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation_id 
  ON mod_comercial_atendimento_chat_conversations_messages(conversation_id);

CREATE INDEX IF NOT EXISTS idx_chat_messages_instance_id 
  ON mod_comercial_atendimento_chat_conversations_messages(instance_id);

-- PRIORIDADE MÉDIA: Tabelas com >1k rows
-- mod_comercial_atendimento_whatsapp_contacts_history (6k rows)
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_history_contact_id 
  ON mod_comercial_atendimento_whatsapp_contacts_history(contact_id);

-- mod_comercial_atendimento_clients (855 rows)
CREATE INDEX IF NOT EXISTS idx_atendimento_clients_whatsapp_contact_id 
  ON mod_comercial_atendimento_clients(whatsapp_contact_id);

CREATE INDEX IF NOT EXISTS idx_atendimento_clients_scope_set_id 
  ON mod_comercial_atendimento_clients(scope_set_id);

-- mod_marketing_leads (estimado >500 rows)
CREATE INDEX IF NOT EXISTS idx_marketing_leads_assigned_to 
  ON mod_marketing_leads(assigned_to);

CREATE INDEX IF NOT EXISTS idx_marketing_leads_campaign_id 
  ON mod_marketing_leads(campaign_id);

CREATE INDEX IF NOT EXISTS idx_marketing_leads_company_id 
  ON mod_marketing_leads(company_id);

-- mod_comercial_clientes (421 rows)
CREATE INDEX IF NOT EXISTS idx_comercial_clientes_hub_unit_id 
  ON mod_comercial_clientes(hub_unit_id);

-- mod_comercial_atendimento_chat_conversations (59 rows + alto volume de queries)
CREATE INDEX IF NOT EXISTS idx_chat_conversations_instance_id 
  ON mod_comercial_atendimento_chat_conversations(instance_id);

CREATE INDEX IF NOT EXISTS idx_chat_conversations_negocio_id 
  ON mod_comercial_atendimento_chat_conversations(negocio_id);

CREATE INDEX IF NOT EXISTS idx_chat_conversations_scope_set_id 
  ON mod_comercial_atendimento_chat_conversations(scope_set_id);

-- mod_producao_ordens (14 rows mas FKs frequentes em relatórios)
CREATE INDEX IF NOT EXISTS idx_producao_ordens_assigned_operator 
  ON mod_producao_ordens(assigned_operator);

CREATE INDEX IF NOT EXISTS idx_producao_ordens_customer_id 
  ON mod_producao_ordens(customer_id);

CREATE INDEX IF NOT EXISTS idx_producao_ordens_order_id 
  ON mod_producao_ordens(order_id);

CREATE INDEX IF NOT EXISTS idx_producao_ordens_quote_id 
  ON mod_producao_ordens(quote_id);

-- mod_comercial_orcamentos_itens (13 rows mas JOIN frequente)
CREATE INDEX IF NOT EXISTS idx_orcamentos_itens_quote_id 
  ON mod_comercial_orcamentos_itens(quote_id);

CREATE INDEX IF NOT EXISTS idx_orcamentos_itens_dof_lote_id 
  ON mod_comercial_orcamentos_itens(dof_lote_id);

-- Comentários para auditoria futura
COMMENT ON INDEX idx_chat_messages_conversation_id IS 
  'Performance: JOIN frequente em queries de mensagens (35k rows)';

COMMENT ON INDEX idx_whatsapp_contacts_history_contact_id IS 
  'Performance: JOIN frequente em histórico de contatos (6k rows)';

COMMENT ON INDEX idx_marketing_leads_campaign_id IS 
  'Performance: JOIN frequente em análises de campanha';

COMMENT ON INDEX idx_producao_ordens_quote_id IS 
  'Performance: JOIN frequente em relatórios de produção';

