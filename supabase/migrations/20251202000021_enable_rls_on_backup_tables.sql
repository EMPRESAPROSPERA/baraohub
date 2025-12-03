-- ============================================================================
-- MIGRATION: Habilitar RLS em Tabelas de Backup
-- Data: 02/12/2025
-- Descrição: Habilita RLS em 11 tabelas de backup criadas em 30/10/2025
-- Segurança: CRÍTICO - Tabelas estavam públicas
-- ============================================================================

BEGIN;

-- ============================================================================
-- HABILITAR RLS EM TODAS AS TABELAS DE BACKUP
-- ============================================================================

ALTER TABLE IF EXISTS public.backup_quotes_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_quote_items_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_customers_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_payment_terms_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_cash_entries_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_orcamentos_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_orcamentos_itens_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_clientes_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_condicoes_pagamento_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_lancamentos_caixa_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_orcamentos_itens_financeiros_falsos_20251030 ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- CRIAR POLÍTICA RESTRITIVA: NINGUÉM ACESSA (APENAS ADMINS VIA BYPASS RLS)
-- ============================================================================

-- Política que nega acesso a todos os usuários
-- Admins podem usar SET SESSION AUTHORIZATION ou BYPASS RLS para acessar

DO $$
DECLARE
  backup_table TEXT;
BEGIN
  FOR backup_table IN 
    SELECT tablename 
    FROM pg_tables 
    WHERE schemaname = 'public' 
      AND tablename LIKE 'backup_%_20251030'
  LOOP
    EXECUTE format('
      CREATE POLICY "backup_no_access_policy" 
      ON public.%I
      FOR ALL 
      USING (false)
      WITH CHECK (false);
    ', backup_table);
  END LOOP;
END $$;

-- ============================================================================
-- COMENTÁRIOS DE DOCUMENTAÇÃO
-- ============================================================================

COMMENT ON POLICY "backup_no_access_policy" ON public.backup_quotes_20251030 IS 
'Política restritiva: Nenhum usuário regular pode acessar backups. Apenas admins com BYPASS RLS.';

COMMIT;


