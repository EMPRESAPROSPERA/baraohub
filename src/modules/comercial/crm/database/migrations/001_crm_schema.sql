-- ==========================================
-- MÓDULO: CRM (Customer Relationship Management)
-- Descrição: Gestão de funis de vendas, negócios e empresas
-- Dependências: Core (core_profiles, auth.users)
-- Convenção: mod_comercial_crm_*
-- ==========================================

-- ==========================================
-- 1. TABELA: FUNNELS
-- Funis de vendas (pipelines comerciais)
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_crm_funnels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  type TEXT DEFAULT 'individual' CHECK (type IN ('individual', 'corporate', 'partnership', 'referral')),
  color TEXT DEFAULT '#A48CF0',
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_funnels_user_id ON mod_comercial_crm_funnels(user_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_funnels_type ON mod_comercial_crm_funnels(type);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_funnels_is_active ON mod_comercial_crm_funnels(is_active);

COMMENT ON TABLE mod_comercial_crm_funnels IS '[mod_comercial_crm] Funis de vendas - definem os pipelines comerciais';
COMMENT ON COLUMN mod_comercial_crm_funnels.type IS 'Tipo do funil: individual (vendedor), corporate (empresa), partnership (parceria), referral (indicação)';
COMMENT ON COLUMN mod_comercial_crm_funnels.color IS 'Cor para identificação visual no Kanban';

-- ==========================================
-- 2. TABELA: FUNNEL_STAGES
-- Etapas dos funis
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_crm_funnel_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  funnel_id UUID NOT NULL REFERENCES mod_comercial_crm_funnels(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#A48CF0',
  position INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(funnel_id, position)
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_funnel_stages_funnel_id ON mod_comercial_crm_funnel_stages(funnel_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_funnel_stages_position ON mod_comercial_crm_funnel_stages(position);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_funnel_stages_is_active ON mod_comercial_crm_funnel_stages(is_active);

COMMENT ON TABLE mod_comercial_crm_funnel_stages IS '[mod_comercial_crm] Etapas dos funis de venda';
COMMENT ON COLUMN mod_comercial_crm_funnel_stages.position IS 'Ordem da etapa no funil (1, 2, 3...)';
COMMENT ON COLUMN mod_comercial_crm_funnel_stages.color IS 'Cor para identificação visual no Kanban';

-- ==========================================
-- 3. TABELA: COMPANIES
-- Empresas e clientes
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_crm_companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  document TEXT, -- CPF ou CNPJ
  type TEXT DEFAULT 'individual' CHECK (type IN ('individual', 'corporate', 'partnership')),
  status TEXT DEFAULT 'prospect' CHECK (status IN ('active', 'inactive', 'prospect')),
  tags TEXT[] DEFAULT '{}',
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_companies_user_id ON mod_comercial_crm_companies(user_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_companies_type ON mod_comercial_crm_companies(type);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_companies_status ON mod_comercial_crm_companies(status);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_companies_phone ON mod_comercial_crm_companies(phone);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_companies_email ON mod_comercial_crm_companies(email);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_companies_document ON mod_comercial_crm_companies(document);

COMMENT ON TABLE mod_comercial_crm_companies IS '[mod_comercial_crm] Empresas e clientes - entidade central para relacionamento com negócios';
COMMENT ON COLUMN mod_comercial_crm_companies.type IS 'individual (pessoa física), corporate (pessoa jurídica), partnership (parceria)';
COMMENT ON COLUMN mod_comercial_crm_companies.document IS 'CPF ou CNPJ do cliente';

-- ==========================================
-- 4. TABELA: ACTIVITY_SEQUENCES
-- Sequências de atividades automatizadas
-- (Criada antes de negocios pois é referenciada)
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_crm_activity_sequences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_activity_sequences_user_id ON mod_comercial_crm_activity_sequences(user_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_activity_sequences_is_active ON mod_comercial_crm_activity_sequences(is_active);

COMMENT ON TABLE mod_comercial_crm_activity_sequences IS '[mod_comercial_crm] Sequências automatizadas de atividades de follow-up';

-- ==========================================
-- 5. TABELA: SEQUENCE_STEPS
-- Passos das sequências de atividades
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_crm_sequence_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sequence_id UUID NOT NULL REFERENCES mod_comercial_crm_activity_sequences(id) ON DELETE CASCADE,
  step_order INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  activity_type TEXT NOT NULL CHECK (activity_type IN ('task', 'call', 'email', 'meeting', 'follow_up')),
  days_after_start INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(sequence_id, step_order)
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_sequence_steps_sequence_id ON mod_comercial_crm_sequence_steps(sequence_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_sequence_steps_step_order ON mod_comercial_crm_sequence_steps(step_order);

COMMENT ON TABLE mod_comercial_crm_sequence_steps IS '[mod_comercial_crm] Passos individuais de uma sequência de atividades';
COMMENT ON COLUMN mod_comercial_crm_sequence_steps.days_after_start IS 'Dias após início da sequência para executar este passo';

-- ==========================================
-- 6. TABELA: NEGOCIOS (Arquitetura Legada)
-- Negócios/Deals - tabela original
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_crm_negocios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  value NUMERIC DEFAULT 0,
  stage TEXT DEFAULT 'lead',
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  estimated_close_date DATE,
  actual_close_date DATE,
  company_id UUID REFERENCES mod_comercial_crm_companies(id) ON DELETE SET NULL,
  funnel_id UUID NOT NULL REFERENCES mod_comercial_crm_funnels(id) ON DELETE CASCADE,
  assigned_to UUID NOT NULL REFERENCES core_profiles(user_id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES core_profiles(user_id) ON DELETE CASCADE,
  sequence_id UUID REFERENCES mod_comercial_crm_activity_sequences(id) ON DELETE SET NULL,
  conversation_id UUID, -- Referência externa opcional
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_negocios_funnel_id ON mod_comercial_crm_negocios(funnel_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_negocios_assigned_to ON mod_comercial_crm_negocios(assigned_to);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_negocios_created_by ON mod_comercial_crm_negocios(created_by);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_negocios_company_id ON mod_comercial_crm_negocios(company_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_negocios_stage ON mod_comercial_crm_negocios(stage);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_negocios_created_at ON mod_comercial_crm_negocios(created_at);

COMMENT ON TABLE mod_comercial_crm_negocios IS '[mod_comercial_crm] Negócios/Deals - Arquitetura legada mantida para compatibilidade';
COMMENT ON COLUMN mod_comercial_crm_negocios.stage IS 'Nome da etapa do funil onde o negócio está';
COMMENT ON COLUMN mod_comercial_crm_negocios.sequence_id IS 'Sequência de atividades automatizada vinculada ao negócio';
COMMENT ON COLUMN mod_comercial_crm_negocios.conversation_id IS 'Conversa do WhatsApp relacionada ao negócio (referência externa)';

-- ==========================================
-- 7. TABELA: DEALS (Nova Arquitetura)
-- Negócios/Deals - arquitetura unificada
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_crm_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type VARCHAR CHECK (type IN ('standard', 'proposal')),
  title VARCHAR NOT NULL,
  description TEXT,
  stage VARCHAR NOT NULL,
  priority VARCHAR DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  funnel_id UUID NOT NULL REFERENCES mod_comercial_crm_funnels(id) ON DELETE CASCADE,
  assigned_to UUID NOT NULL REFERENCES core_profiles(user_id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES core_profiles(user_id) ON DELETE CASCADE,
  company_id UUID REFERENCES mod_comercial_crm_companies(id) ON DELETE SET NULL,
  value NUMERIC,
  estimated_close_date DATE,
  actual_close_date DATE,
  tags TEXT[],
  
  -- Dados JSON para propostas
  client_data JSONB, -- PersonalData, ContactData, FinancialData
  proposal_data JSONB, -- ProposalDetails
  
  -- Metadados de migração
  origin_deal_id UUID REFERENCES mod_comercial_crm_deals(id) ON DELETE SET NULL,
  legacy_source VARCHAR, -- 'negocios' ou 'dados_proposta_cliente'
  legacy_id UUID,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_deals_type ON mod_comercial_crm_deals(type);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_deals_funnel_id ON mod_comercial_crm_deals(funnel_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_deals_assigned_to ON mod_comercial_crm_deals(assigned_to);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_deals_created_by ON mod_comercial_crm_deals(created_by);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_deals_company_id ON mod_comercial_crm_deals(company_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_deals_stage ON mod_comercial_crm_deals(stage);

COMMENT ON TABLE mod_comercial_crm_deals IS '[mod_comercial_crm] Nova arquitetura unificada de negócios - suporta deals simples e propostas complexas';
COMMENT ON COLUMN mod_comercial_crm_deals.type IS 'standard (negócio simples) ou proposal (proposta detalhada)';
COMMENT ON COLUMN mod_comercial_crm_deals.client_data IS 'Dados do cliente em formato JSON (apenas para proposals)';
COMMENT ON COLUMN mod_comercial_crm_deals.proposal_data IS 'Dados da proposta em formato JSON (apenas para proposals)';
COMMENT ON COLUMN mod_comercial_crm_deals.legacy_source IS 'Origem dos dados se migrado de sistema legado';

-- ==========================================
-- 8. TABELA: DADOS_PROPOSTA_CLIENTE
-- Dados detalhados de propostas (Legado)
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_crm_dados_proposta_cliente (
  id UUID PRIMARY KEY REFERENCES mod_comercial_crm_negocios(id) ON DELETE CASCADE, -- Relacionamento 1:1
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo_pessoa TEXT NOT NULL CHECK (tipo_pessoa IN ('fisica', 'juridica')),
  
  -- Dados Pessoa Física
  nome TEXT,
  cpf TEXT,
  rg TEXT,
  data_emissao_rg DATE,
  data_nascimento DATE,
  local_nascimento TEXT,
  nacionalidade TEXT,
  nome_mae TEXT,
  profissao TEXT,
  renda_mensal NUMERIC,
  estado_civil TEXT,
  nome_conjuge TEXT,
  cpf_conjuge TEXT,
  
  -- Contato
  tel_fixo TEXT,
  cel TEXT,
  email TEXT,
  
  -- Endereço
  cep TEXT,
  endereco TEXT,
  bairro TEXT,
  cidade TEXT,
  
  -- Dados Bancários
  banco TEXT,
  agencia TEXT,
  conta TEXT,
  
  -- Dados Pessoa Jurídica
  razao_social TEXT,
  cnpj TEXT,
  inscricao_estadual TEXT,
  data_constituicao DATE,
  email_empresa TEXT,
  telefone_comercial TEXT,
  telefone_celular TEXT,
  ramo_atividade TEXT,
  receita_mensal NUMERIC,
  cep_empresa TEXT,
  endereco_empresa TEXT,
  numero_empresa TEXT,
  complemento_empresa TEXT,
  bairro_empresa TEXT,
  cidade_empresa TEXT,
  banco_empresa TEXT,
  agencia_empresa TEXT,
  conta_empresa TEXT,
  socios JSONB,
  
  -- Metadados
  api_key_used TEXT,
  ultima_saida_consultor TEXT,
  stage TEXT DEFAULT 'Lead',
  funnel_id UUID REFERENCES mod_comercial_crm_funnels(id) ON DELETE SET NULL,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_dados_proposta_cpf ON mod_comercial_crm_dados_proposta_cliente(cpf);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_dados_proposta_cnpj ON mod_comercial_crm_dados_proposta_cliente(cnpj);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_dados_proposta_funnel_id ON mod_comercial_crm_dados_proposta_cliente(funnel_id);

COMMENT ON TABLE mod_comercial_crm_dados_proposta_cliente IS '[mod_comercial_crm] Dados detalhados de propostas - relacionamento 1:1 com negocios (legado)';
COMMENT ON COLUMN mod_comercial_crm_dados_proposta_cliente.id IS 'Mesmo ID do negócio associado (relacionamento 1:1)';
COMMENT ON COLUMN mod_comercial_crm_dados_proposta_cliente.tipo_pessoa IS 'fisica ou juridica';
COMMENT ON COLUMN mod_comercial_crm_dados_proposta_cliente.socios IS 'Array de sócios para pessoas jurídicas (JSONB)';

-- ==========================================
-- 9. TABELA: ACTIVITY_LOG
-- Histórico de atividades nos negócios
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_crm_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES mod_comercial_crm_negocios(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL CHECK (activity_type IN ('task', 'call', 'stage_change', 'note', 'tag', 'meeting', 'email', 'proposal')),
  title TEXT NOT NULL,
  description TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_activity_log_deal_id ON mod_comercial_crm_activity_log(deal_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_activity_log_created_by ON mod_comercial_crm_activity_log(created_by);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_activity_log_activity_type ON mod_comercial_crm_activity_log(activity_type);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_activity_log_created_at ON mod_comercial_crm_activity_log(created_at);

COMMENT ON TABLE mod_comercial_crm_activity_log IS '[mod_comercial_crm] Histórico de todas as atividades realizadas em negócios';
COMMENT ON COLUMN mod_comercial_crm_activity_log.activity_type IS 'Tipo de atividade realizada';
COMMENT ON COLUMN mod_comercial_crm_activity_log.metadata IS 'Dados adicionais da atividade em formato JSON';

-- ==========================================
-- 10. TABELA: TASKS
-- Tarefas relacionadas a negócios
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_crm_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES mod_comercial_crm_negocios(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  due_date TIMESTAMPTZ,
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  assigned_to UUID REFERENCES core_profiles(user_id) ON DELETE SET NULL,
  created_by UUID NOT NULL REFERENCES core_profiles(user_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_tasks_deal_id ON mod_comercial_crm_tasks(deal_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_tasks_assigned_to ON mod_comercial_crm_tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_tasks_created_by ON mod_comercial_crm_tasks(created_by);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_tasks_status ON mod_comercial_crm_tasks(status);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_tasks_due_date ON mod_comercial_crm_tasks(due_date);

COMMENT ON TABLE mod_comercial_crm_tasks IS '[mod_comercial_crm] Tarefas vinculadas a negócios';
COMMENT ON COLUMN mod_comercial_crm_tasks.due_date IS 'Data e hora de vencimento da tarefa';

-- ==========================================
-- 11. TABELA: SCHEDULED_CONTACTS
-- Contatos agendados com clientes
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_crm_scheduled_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID REFERENCES mod_comercial_crm_negocios(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  scheduled_date TIMESTAMPTZ NOT NULL,
  contact_type TEXT DEFAULT 'call' CHECK (contact_type IN ('call', 'meeting', 'email', 'whatsapp')),
  status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled', 'rescheduled')),
  assigned_to UUID REFERENCES core_profiles(user_id) ON DELETE SET NULL,
  created_by UUID NOT NULL REFERENCES core_profiles(user_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_scheduled_contacts_deal_id ON mod_comercial_crm_scheduled_contacts(deal_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_scheduled_contacts_assigned_to ON mod_comercial_crm_scheduled_contacts(assigned_to);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_scheduled_contacts_scheduled_date ON mod_comercial_crm_scheduled_contacts(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_scheduled_contacts_status ON mod_comercial_crm_scheduled_contacts(status);

COMMENT ON TABLE mod_comercial_crm_scheduled_contacts IS '[mod_comercial_crm] Contatos e follow-ups agendados';
COMMENT ON COLUMN mod_comercial_crm_scheduled_contacts.contact_type IS 'Tipo de contato: ligação, reunião, email ou WhatsApp';

-- ==========================================
-- 12. TABELA: IMPORT_STAGE_MAPPING
-- Mapeamento de etapas para importação de leads
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_crm_import_stage_mapping (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  excel_stage_name TEXT NOT NULL,
  funnel_id UUID NOT NULL REFERENCES mod_comercial_crm_funnels(id) ON DELETE CASCADE,
  mapped_stage_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, excel_stage_name, funnel_id)
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_import_stage_mapping_user_id ON mod_comercial_crm_import_stage_mapping(user_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_import_stage_mapping_funnel_id ON mod_comercial_crm_import_stage_mapping(funnel_id);

COMMENT ON TABLE mod_comercial_crm_import_stage_mapping IS '[mod_comercial_crm] Mapeamento de nomes de etapas do Excel para etapas do funil';
COMMENT ON COLUMN mod_comercial_crm_import_stage_mapping.excel_stage_name IS 'Nome da etapa como vem no arquivo Excel';
COMMENT ON COLUMN mod_comercial_crm_import_stage_mapping.mapped_stage_name IS 'Nome da etapa correspondente no funil';

-- ==========================================
-- ✅ FIM DO SCHEMA CRM
-- ==========================================
-- Todas as 12 tabelas criadas com prefixo mod_comercial_crm_
-- Total de ~45 índices criados
-- Relacionamentos entre tabelas do módulo mantidos
-- Referências externas para core_profiles e auth.users preservadas
-- ==========================================
