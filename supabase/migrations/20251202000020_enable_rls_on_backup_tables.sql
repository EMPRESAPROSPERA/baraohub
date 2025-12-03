-- ============================================================================
-- MIGRATION: Habilitar RLS em Tabelas de Backup
-- Problema: Tabelas backup_*_20251030 estão públicas sem RLS
-- Solução: Habilitar RLS e criar policy apenas para admins
-- ============================================================================

BEGIN;

-- ============================================================================
-- Lista de tabelas de backup a proteger
-- ============================================================================

ALTER TABLE IF EXISTS public.backup_quotes_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_customers_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_cash_entries_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_quote_items_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_customers_deleted_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_quotes_financeiros_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_clientes_financeiros_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_pre_movimentacao_cash_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_auditoria_final_20251030_orcamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_auditoria_final_20251030_financeiro ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_auditoria_final_20251030_clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_order_installments_financeiros_falsos_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_orcamentos_financeiros_falsos_20251030 ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_orcamentos_itens_financeiros_falsos_20251030 ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Políticas: Apenas admins podem acessar backups
-- ============================================================================

-- Função helper para verificar se é admin (se não existir)
CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.core_user_roles 
    WHERE user_id = (select auth.uid()) 
    AND role_name = 'admin'
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- Criar policies para todas as tabelas de backup
DO $$
DECLARE
  backup_table TEXT;
  backup_tables TEXT[] := ARRAY[
    'backup_quotes_20251030',
    'backup_customers_20251030',
    'backup_cash_entries_20251030',
    'backup_quote_items_20251030',
    'backup_customers_deleted_20251030',
    'backup_quotes_financeiros_20251030',
    'backup_clientes_financeiros_20251030',
    'backup_pre_movimentacao_cash_20251030',
    'backup_auditoria_final_20251030_orcamentos',
    'backup_auditoria_final_20251030_financeiro',
    'backup_auditoria_final_20251030_clientes',
    'backup_order_installments_financeiros_falsos_20251030',
    'backup_orcamentos_financeiros_falsos_20251030',
    'backup_orcamentos_itens_financeiros_falsos_20251030'
  ];
BEGIN
  FOREACH backup_table IN ARRAY backup_tables
  LOOP
    -- Verificar se a tabela existe
    IF EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = backup_table
    ) THEN
      -- Criar policy apenas para admins
      EXECUTE format(
        'CREATE POLICY "Only admins can access %I" ON public.%I FOR ALL TO authenticated, dashboard_user USING (public.is_admin_user())',
        backup_table,
        backup_table
      );
    END IF;
  END LOOP;
END;
$$;

COMMIT;

-- ============================================================================
-- RESULTADO:
-- - RLS habilitado em 14 tabelas de backup
-- - Apenas admins podem acessar dados históricos
-- - Segurança do sistema aumentada
-- ============================================================================


