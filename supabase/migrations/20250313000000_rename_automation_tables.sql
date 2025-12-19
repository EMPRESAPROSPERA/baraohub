-- Migration: Padroniza tabelas de automação para prefixo core_automation_*
-- Objetivo: renomear tabelas existentes e alinhar FKs com core_hub_companies

-- Renomear tabelas mantendo RLS, comentários e índices
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'company_n8n_integrations'
  ) THEN
    ALTER TABLE public.company_n8n_integrations
      RENAME TO core_automation_flows;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'company_n8n_integration_nodes'
  ) THEN
    ALTER TABLE public.company_n8n_integration_nodes
      RENAME TO core_automation_nodes;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'company_n8n_integration_connections'
  ) THEN
    ALTER TABLE public.company_n8n_integration_connections
      RENAME TO core_automation_connections;
  END IF;
END $$;

-- Garantir chave estrangeira alinhada ao novo modelo multi-tenant
ALTER TABLE IF EXISTS public.core_automation_flows
  ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES core_hub_companies(id);

-- Migrar valores existentes quando company_id ainda estiver presente
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'core_automation_flows' AND column_name = 'company_id'
  ) THEN
    EXECUTE 'UPDATE public.core_automation_flows
             SET hub_company_id = COALESCE(hub_company_id, company_id)
             WHERE company_id IS NOT NULL';
  END IF;
END $$;

-- Ajustar constraint para apontar para core_hub_companies e preferir hub_company_id
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'company_n8n_integrations_company_id_key'
  ) THEN
    ALTER TABLE IF EXISTS public.core_automation_flows
      DROP CONSTRAINT IF EXISTS company_n8n_integrations_company_id_key;
  END IF;
END $$;

ALTER TABLE IF EXISTS public.core_automation_flows
  ADD CONSTRAINT core_automation_flows_hub_company_id_key UNIQUE (hub_company_id);

-- Criar índices compatíveis com o novo prefixo
CREATE INDEX IF NOT EXISTS idx_core_automation_flows_hub_company_id
  ON public.core_automation_flows(hub_company_id);

-- Renomear índices antigos se ainda existirem
ALTER INDEX IF EXISTS company_n8n_integrations_pkey RENAME TO core_automation_flows_pkey;
ALTER INDEX IF EXISTS company_n8n_integrations_company_id_key RENAME TO core_automation_flows_company_id_key;
ALTER INDEX IF EXISTS company_n8n_integration_nodes_pkey RENAME TO core_automation_nodes_pkey;
ALTER INDEX IF EXISTS company_n8n_integration_connections_pkey RENAME TO core_automation_connections_pkey;

-- Manter referências das tabelas filhas para o novo nome
ALTER TABLE IF EXISTS public.core_automation_nodes
  DROP CONSTRAINT IF EXISTS company_n8n_integration_nodes_flow_id_fkey,
  ADD CONSTRAINT core_automation_nodes_flow_id_fkey FOREIGN KEY (flow_id) REFERENCES public.core_automation_flows(id) ON DELETE CASCADE;

ALTER TABLE IF EXISTS public.core_automation_connections
  DROP CONSTRAINT IF EXISTS company_n8n_integration_connections_source_node_id_fkey,
  DROP CONSTRAINT IF EXISTS company_n8n_integration_connections_target_node_id_fkey,
  ADD CONSTRAINT core_automation_connections_source_node_id_fkey FOREIGN KEY (source_node_id) REFERENCES public.core_automation_nodes(id) ON DELETE CASCADE,
  ADD CONSTRAINT core_automation_connections_target_node_id_fkey FOREIGN KEY (target_node_id) REFERENCES public.core_automation_nodes(id) ON DELETE CASCADE;

-- Garantir colunas de empresa em tabelas filhas para filtros RLS
ALTER TABLE IF EXISTS public.core_automation_nodes
  ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES core_hub_companies(id);

ALTER TABLE IF EXISTS public.core_automation_connections
  ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES core_hub_companies(id);

-- Sincronizar hub_company_id das tabelas filhas a partir do fluxo principal
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'core_automation_nodes' AND column_name = 'flow_id'
  ) THEN
    EXECUTE 'UPDATE public.core_automation_nodes n
             SET hub_company_id = f.hub_company_id
             FROM public.core_automation_flows f
             WHERE n.flow_id = f.id AND f.hub_company_id IS NOT NULL';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'core_automation_connections' AND column_name = 'source_node_id'
  ) THEN
    EXECUTE 'UPDATE public.core_automation_connections c
             SET hub_company_id = n.hub_company_id
             FROM public.core_automation_nodes n
             WHERE c.source_node_id = n.id AND n.hub_company_id IS NOT NULL';
  END IF;
END $$;

-- Índices auxiliares para colunas de empresa em tabelas filhas
CREATE INDEX IF NOT EXISTS idx_core_automation_nodes_hub_company_id
  ON public.core_automation_nodes(hub_company_id);

CREATE INDEX IF NOT EXISTS idx_core_automation_connections_hub_company_id
  ON public.core_automation_connections(hub_company_id);
