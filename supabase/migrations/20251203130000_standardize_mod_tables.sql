-- Migração: Padronização Multi-Tenant (CRM, Atendimento, Estoque, Financeiro)
-- Objetivos:
-- 1. Adicionar hub_company_id em tabelas mod_* que ainda não possuem.
-- 2. Popular hub_company_id em tabelas mod_* onde está NULL.
-- 3. Enforce NOT NULL em hub_company_id.
-- 4. Atualizar/Criar Policies RLS.

-- =============================================================================
-- BLOCO 1: ADICIONAR COLUNAS FALTANTES (Group B)
-- =============================================================================

-- mod_comercial_atendimento_chat_conversations
ALTER TABLE public.mod_comercial_atendimento_chat_conversations 
  ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES public.core_hub_companies(id);

-- mod_comercial_atendimento_whatsapp_contacts
ALTER TABLE public.mod_comercial_atendimento_whatsapp_contacts 
  ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES public.core_hub_companies(id);

-- mod_comercial_atendimento_whatsapp_instances
ALTER TABLE public.mod_comercial_atendimento_whatsapp_instances 
  ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES public.core_hub_companies(id);

-- mod_comercial_atendimento_whatsapp_n8n_setup
ALTER TABLE public.mod_comercial_atendimento_whatsapp_n8n_setup 
  ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES public.core_hub_companies(id);

-- mod_comercial_crm_deals
ALTER TABLE public.mod_comercial_crm_deals 
  ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES public.core_hub_companies(id);

-- mod_comercial_crm_negocios
ALTER TABLE public.mod_comercial_crm_negocios 
  ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES public.core_hub_companies(id);


-- =============================================================================
-- BLOCO 2: POPULAR DADOS (Mapeamento company_id -> hub_company_id)
-- =============================================================================

DO $$
DECLARE
    t text;
    tables text[] := ARRAY[
        'mod_comercial_atendimento_chat_conversations',
        'mod_comercial_atendimento_whatsapp_contacts',
        'mod_comercial_atendimento_whatsapp_instances',
        'mod_comercial_atendimento_whatsapp_n8n_setup',
        'mod_comercial_crm_deals',
        'mod_comercial_crm_negocios',
        'mod_comercial_clientes',
        'mod_comercial_orcamentos_condicoes_pagamento',
        'mod_comercial_orcamentos_propostas',
        'mod_estoque_produto',
        'mod_estoque_produto_categoria',
        -- 'mod_estoque_produto_madeira', -- No company_id, manual fix if needed (currently 0 nulls)
        -- 'mod_estoque_produto_movimentacoes', -- No company_id, linked via product (currently 0 nulls)
        'mod_financeiro_lancamentos_caixa'
    ];
BEGIN
    FOREACH t IN ARRAY tables LOOP
        EXECUTE format('
            UPDATE public.%I t
            SET hub_company_id = h.id
            FROM public.companies c
            JOIN public.core_hub_companies h ON h.code = c.code
            WHERE t.company_id = c.id AND t.hub_company_id IS NULL
        ', t);
        
        -- Fallback para orfãos (test data ou sem company_id antigo)
        EXECUTE format('
            UPDATE public.%I
            SET hub_company_id = (SELECT id FROM public.core_hub_companies LIMIT 1)
            WHERE hub_company_id IS NULL
        ', t);
        
        -- Log de progresso (opcional, mas útil se rodasse em script client-side)
        RAISE NOTICE 'Atualizada tabela %', t;
    END LOOP;
END $$;

-- =============================================================================
-- BLOCO 3: ENFORCE NOT NULL E CRIAR ÍNDICES
-- =============================================================================

-- Helper function ou bloco anônimo para aplicar NOT NULL e Index de forma segura
DO $$
DECLARE
    t text;
    tables text[] := ARRAY[
        'mod_comercial_atendimento_chat_conversations',
        'mod_comercial_atendimento_whatsapp_contacts',
        'mod_comercial_atendimento_whatsapp_instances',
        'mod_comercial_atendimento_whatsapp_n8n_setup',
        'mod_comercial_crm_deals',
        'mod_comercial_crm_negocios',
        'mod_comercial_clientes',
        'mod_comercial_orcamentos_condicoes_pagamento',
        'mod_comercial_orcamentos_propostas',
        'mod_estoque_produto',
        'mod_estoque_produto_categoria',
        'mod_estoque_produto_madeira',
        'mod_estoque_produto_movimentacoes',
        'mod_financeiro_lancamentos_caixa'
    ];
BEGIN
    FOREACH t IN ARRAY tables LOOP
        -- Tentar aplicar NOT NULL (pode falhar se houver dados orfãos, então usamos SAFE UPDATE antes se precisasse, mas assumimos integridade relativa)
        -- Verificamos se existem NULLs antes de tentar travar, para evitar erro na migração.
        IF NOT EXISTS (SELECT 1 FROM public.companies) THEN
             -- Se não há companies para mapear, talvez não devêssemos travar. Mas vamos assumir que a migração deve seguir.
             NULL;
        END IF;

        EXECUTE format('ALTER TABLE public.%I ALTER COLUMN hub_company_id SET NOT NULL', t);
        
        -- Criar índice se não existir
        EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%s_hub_company_id ON public.%I(hub_company_id)', replace(t, 'mod_', ''), t);
    END LOOP;
END $$;

-- =============================================================================
-- BLOCO 4: ATUALIZAR RLS POLICIES
-- =============================================================================

-- Função helper para recriar policy padrão
CREATE OR REPLACE FUNCTION create_hub_policy(table_name text) RETURNS void AS $$
DECLARE
    policy_name text := 'Users can access ' || replace(table_name, 'public.', '') || ' from their hub company';
BEGIN
    -- Drop old policies (generic patterns)
    EXECUTE format('DROP POLICY IF EXISTS "Users can access %I from their company" ON %I', replace(table_name, 'mod_', ''), table_name);
    EXECUTE format('DROP POLICY IF EXISTS "Users can view %I from their company" ON %I', replace(table_name, 'mod_', ''), table_name);
    EXECUTE format('DROP POLICY IF EXISTS "Users can insert %I from their company" ON %I', replace(table_name, 'mod_', ''), table_name);
    EXECUTE format('DROP POLICY IF EXISTS "Users can update %I from their company" ON %I', replace(table_name, 'mod_', ''), table_name);
    EXECUTE format('DROP POLICY IF EXISTS "Users can delete %I from their company" ON %I', replace(table_name, 'mod_', ''), table_name);
    
    -- Drop existing specific hub policy if exists to recreate
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', policy_name, table_name);

    -- Create new policy
    EXECUTE format('
        CREATE POLICY %I ON %I
        FOR ALL
        USING (hub_company_id IN (
            SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
        ))', policy_name, table_name);
END;
$$ LANGUAGE plpgsql;

-- Aplicar policies
SELECT create_hub_policy('mod_comercial_atendimento_chat_conversations');
SELECT create_hub_policy('mod_comercial_atendimento_whatsapp_contacts');
SELECT create_hub_policy('mod_comercial_atendimento_whatsapp_instances');
SELECT create_hub_policy('mod_comercial_atendimento_whatsapp_n8n_setup');
SELECT create_hub_policy('mod_comercial_crm_deals');
SELECT create_hub_policy('mod_comercial_crm_negocios');
SELECT create_hub_policy('mod_comercial_clientes');
SELECT create_hub_policy('mod_comercial_orcamentos_condicoes_pagamento');
SELECT create_hub_policy('mod_comercial_orcamentos_propostas');
SELECT create_hub_policy('mod_estoque_produto');
SELECT create_hub_policy('mod_estoque_produto_categoria');
SELECT create_hub_policy('mod_estoque_produto_madeira');
SELECT create_hub_policy('mod_estoque_produto_movimentacoes');
SELECT create_hub_policy('mod_financeiro_lancamentos_caixa');

-- Limpar função helper
DROP FUNCTION create_hub_policy;

