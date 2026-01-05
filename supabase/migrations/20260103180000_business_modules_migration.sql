-- ============================================================================
-- Migration: Business Modules (Phase 2 - CRM & Stock)
-- Date: 2026-01-03
-- Description: Moves 'mod_comercial_*' to 'mod_crm' and 'mod_estoque_*' to 'mod_stock'.
--              Renames key tables for clarity e.g. mod_comercial_clientes -> mod_crm.clientes.
--              Creates Views in public for backward compatibility.
-- ============================================================================

BEGIN;

-- 1. Create Schemas
CREATE SCHEMA IF NOT EXISTS mod_crm;
CREATE SCHEMA IF NOT EXISTS mod_stock;

-- Permissions
GRANT USAGE ON SCHEMA mod_crm TO authenticated, service_role, anon;
GRANT USAGE ON SCHEMA mod_stock TO authenticated, service_role, anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA mod_crm TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA mod_stock TO authenticated, service_role;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA mod_crm TO authenticated, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA mod_stock TO authenticated, service_role;


-- ============================================================================
-- 2. MOVE STOCK MODULE (Estoque)
-- ============================================================================

-- A. Move Tables
ALTER TABLE public.mod_estoque_produto SET SCHEMA mod_stock;
ALTER TABLE public.mod_estoque_produto_movimentacoes SET SCHEMA mod_stock;
ALTER TABLE public.mod_estoque_especies_catalogo SET SCHEMA mod_stock;
ALTER TABLE public.mod_estoque_produto_categoria SET SCHEMA mod_stock;
ALTER TABLE public.mod_estoque_produto_comprimento SET SCHEMA mod_stock;
ALTER TABLE public.mod_estoque_produto_madeira SET SCHEMA mod_stock;

-- B. Rename Standards (Removing prefix inside the schema)
ALTER TABLE mod_stock.mod_estoque_produto RENAME TO produtos; -- Main Product Table
ALTER TABLE mod_stock.mod_estoque_produto_movimentacoes RENAME TO movimentacoes;
ALTER TABLE mod_stock.mod_estoque_especies_catalogo RENAME TO especies_catalogo;
ALTER TABLE mod_stock.mod_estoque_produto_categoria RENAME TO categorias;
ALTER TABLE mod_stock.mod_estoque_produto_comprimento RENAME TO comprimentos;
ALTER TABLE mod_stock.mod_estoque_produto_madeira RENAME TO madeiras;

-- C. Create Compatibility Views (Public -> Mod_Stock)
CREATE OR REPLACE VIEW public.mod_estoque_produto AS SELECT * FROM mod_stock.produtos;
CREATE OR REPLACE VIEW public.mod_estoque_produto_movimentacoes AS SELECT * FROM mod_stock.movimentacoes;
CREATE OR REPLACE VIEW public.mod_estoque_especies_catalogo AS SELECT * FROM mod_stock.especies_catalogo;
CREATE OR REPLACE VIEW public.mod_estoque_produto_categoria AS SELECT * FROM mod_stock.categorias;
CREATE OR REPLACE VIEW public.mod_estoque_produto_comprimento AS SELECT * FROM mod_stock.comprimentos;
CREATE OR REPLACE VIEW public.mod_estoque_produto_madeira AS SELECT * FROM mod_stock.madeiras;


-- ============================================================================
-- 3. MOVE CRM MODULE (Comercial)
-- ============================================================================

-- A. Move Main Tables
ALTER TABLE public.mod_comercial_clientes SET SCHEMA mod_crm;
ALTER TABLE public.mod_comercial_orcamentos_propostas SET SCHEMA mod_crm;
ALTER TABLE public.mod_comercial_orcamentos_itens SET SCHEMA mod_crm;

-- B. Rename Main Tables
ALTER TABLE mod_crm.mod_comercial_clientes RENAME TO clientes;
ALTER TABLE mod_crm.mod_comercial_orcamentos_propostas RENAME TO orcamentos;
ALTER TABLE mod_crm.mod_comercial_orcamentos_itens RENAME TO orcamento_itens;

-- C. Create Compatibility Views (Main)
CREATE OR REPLACE VIEW public.mod_comercial_clientes AS SELECT * FROM mod_crm.clientes;
CREATE OR REPLACE VIEW public.mod_comercial_orcamentos_propostas AS SELECT * FROM mod_crm.orcamentos;
CREATE OR REPLACE VIEW public.mod_comercial_orcamentos_itens AS SELECT * FROM mod_crm.orcamento_itens;


-- D. Move & Rename Sub-modules (CRM & Atendimento batches)
-- Moving leads/deals
ALTER TABLE public.mod_comercial_crm_deals SET SCHEMA mod_crm;
ALTER TABLE mod_crm.mod_comercial_crm_deals RENAME TO deals;
CREATE OR REPLACE VIEW public.mod_comercial_crm_deals AS SELECT * FROM mod_crm.deals;

ALTER TABLE public.mod_comercial_crm_funnels SET SCHEMA mod_crm;
ALTER TABLE mod_crm.mod_comercial_crm_funnels RENAME TO funnels;
CREATE OR REPLACE VIEW public.mod_comercial_crm_funnels AS SELECT * FROM mod_crm.funnels;

-- Moving Atendimento (Clients & Interactions)
ALTER TABLE public.mod_comercial_atendimento_clients SET SCHEMA mod_crm;
ALTER TABLE mod_crm.mod_comercial_atendimento_clients RENAME TO atendimento_clients;
CREATE OR REPLACE VIEW public.mod_comercial_atendimento_clients AS SELECT * FROM mod_crm.atendimento_clients;

-- (We can continue moving the rest of ~30 tables in a subsequent batch or if specifically requested needed to avoid timeout/complexity in one transaction, 
-- but these are the CORE core ones. If 'leads' table exists without prefix, consider moving it too).

DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'leads') THEN
        ALTER TABLE public.leads SET SCHEMA mod_crm;
        CREATE OR REPLACE VIEW public.leads AS SELECT * FROM mod_crm.leads;
    END IF;

    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'quotes') THEN
        ALTER TABLE public.quotes SET SCHEMA mod_crm;
         -- 'quotes' might conflict if we renamed 'orcamentos' to 'quotes', but here we kept 'orcamentos'
        CREATE OR REPLACE VIEW public.quotes AS SELECT * FROM mod_crm.quotes; 
    END IF;
END $$;

-- 4. RLS Re-verification
ALTER TABLE mod_crm.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_stock.produtos ENABLE ROW LEVEL SECURITY;

COMMIT;
