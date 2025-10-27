-- ═══════════════════════════════════════════════════════════════════════════
-- Migration: Fix Dashboard RPC para Sistema Multi-Tenant
-- Data: 27/10/2025
-- Objetivo: Adaptar get_dashboard_metrics para o novo modelo (core_hub_companies)
-- ═══════════════════════════════════════════════════════════════════════════

-- DROP da VIEW antiga (se existir)
DROP VIEW IF EXISTS dashboard_metrics_consolidated CASCADE;

-- DROP da função antiga
DROP FUNCTION IF EXISTS get_dashboard_metrics(UUID, TEXT);

-- ═══════════════════════════════════════════════════════════════════════════
-- NOVA FUNÇÃO RPC ADAPTADA PARA MULTI-TENANT
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION get_dashboard_metrics(
  p_company_id UUID, 
  p_user_role TEXT DEFAULT 'colaborador'
)
RETURNS TABLE (
  daily_revenue NUMERIC,
  daily_revenue_change NUMERIC,
  interactions INTEGER,
  interactions_change INTEGER,
  orders INTEGER,
  orders_change NUMERIC,
  monthly_target_progress NUMERIC
) 
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today DATE := CURRENT_DATE;
  v_yesterday DATE := CURRENT_DATE - INTERVAL '1 day';
  v_month_start DATE := DATE_TRUNC('month', CURRENT_DATE);
  v_current_year INTEGER := EXTRACT(YEAR FROM CURRENT_DATE)::int;
  v_current_month INTEGER := EXTRACT(MONTH FROM CURRENT_DATE)::int;
  
  -- Variáveis para métricas
  v_daily_revenue NUMERIC := 0;
  v_yesterday_revenue NUMERIC := 0;
  v_today_interactions INTEGER := 0;
  v_yesterday_interactions INTEGER := 0;
  v_today_orders INTEGER := 0;
  v_yesterday_orders INTEGER := 0;
  v_monthly_revenue NUMERIC := 0;
  v_monthly_target NUMERIC := 0;
BEGIN
  -- Validar company_id
  IF p_company_id IS NULL THEN
    RETURN QUERY SELECT 0::NUMERIC, 0::NUMERIC, 0::INTEGER, 0::INTEGER, 0::INTEGER, 0::NUMERIC, 0::NUMERIC;
    RETURN;
  END IF;

  -- IMPORTANTE: Verificar se company existe no novo modelo multi-tenant
  IF NOT EXISTS (
    SELECT 1 FROM core_hub_companies 
    WHERE id = p_company_id AND status = 'active'
  ) THEN
    -- Company não encontrada ou inativa - retornar zeros
    RETURN QUERY SELECT 0::NUMERIC, 0::NUMERIC, 0::INTEGER, 0::INTEGER, 0::INTEGER, 0::NUMERIC, 0::NUMERIC;
    RETURN;
  END IF;

  -- ══════════════════════════════════════════════════════════════════════════
  -- FATURAMENTO (sales)
  -- ══════════════════════════════════════════════════════════════════════════
  
  -- Faturamento hoje
  SELECT COALESCE(SUM(amount), 0) INTO v_daily_revenue
  FROM sales
  WHERE company_id = p_company_id
    AND sale_date >= v_today;
  
  -- Faturamento ontem
  SELECT COALESCE(SUM(amount), 0) INTO v_yesterday_revenue
  FROM sales
  WHERE company_id = p_company_id
    AND sale_date >= v_yesterday
    AND sale_date < v_today;
  
  -- Faturamento mensal
  SELECT COALESCE(SUM(amount), 0) INTO v_monthly_revenue
  FROM sales
  WHERE company_id = p_company_id
    AND sale_date >= v_month_start;

  -- ══════════════════════════════════════════════════════════════════════════
  -- INTERAÇÕES (customer_interactions)
  -- ══════════════════════════════════════════════════════════════════════════
  
  -- Interações hoje
  SELECT COUNT(*) INTO v_today_interactions
  FROM customer_interactions
  WHERE company_id = p_company_id
    AND created_at >= v_today;
  
  -- Interações ontem
  SELECT COUNT(*) INTO v_yesterday_interactions
  FROM customer_interactions
  WHERE company_id = p_company_id
    AND created_at >= v_yesterday
    AND created_at < v_today;

  -- ══════════════════════════════════════════════════════════════════════════
  -- PEDIDOS (orders)
  -- ══════════════════════════════════════════════════════════════════════════
  
  -- Pedidos hoje
  SELECT COUNT(*) INTO v_today_orders
  FROM orders
  WHERE company_id = p_company_id
    AND created_at >= v_today;
  
  -- Pedidos ontem
  SELECT COUNT(*) INTO v_yesterday_orders
  FROM orders
  WHERE company_id = p_company_id
    AND created_at >= v_yesterday
    AND created_at < v_today;

  -- ══════════════════════════════════════════════════════════════════════════
  -- META MENSAL (monthly_targets)
  -- ══════════════════════════════════════════════════════════════════════════
  
  SELECT COALESCE(revenue_target, 0) INTO v_monthly_target
  FROM monthly_targets
  WHERE company_id = p_company_id
    AND year = v_current_year
    AND month = v_current_month
  LIMIT 1;

  -- ══════════════════════════════════════════════════════════════════════════
  -- CALCULAR VARIAÇÕES E RETORNAR
  -- ══════════════════════════════════════════════════════════════════════════
  
  RETURN QUERY SELECT 
    v_daily_revenue,
    -- Variação do faturamento (%)
    CASE 
      WHEN v_yesterday_revenue > 0 THEN 
        ((v_daily_revenue - v_yesterday_revenue) / v_yesterday_revenue) * 100
      ELSE 0 
    END,
    -- Interações
    v_today_interactions,
    -- Variação de interações (absoluta)
    v_today_interactions - v_yesterday_interactions,
    -- Pedidos
    v_today_orders,
    -- Variação de pedidos (%)
    CASE 
      WHEN v_yesterday_orders > 0 THEN 
        ((v_today_orders - v_yesterday_orders)::NUMERIC / v_yesterday_orders) * 100
      ELSE 0 
    END,
    -- Progresso da meta mensal (%)
    CASE 
      WHEN v_monthly_target > 0 THEN 
        (v_monthly_revenue / v_monthly_target) * 100
      ELSE 0 
    END;
END;
$$;

COMMENT ON FUNCTION get_dashboard_metrics IS 
'Função RPC otimizada para sistema multi-tenant (core_hub_companies). Retorna métricas do dashboard consolidadas em uma única chamada.';

-- ═══════════════════════════════════════════════════════════════════════════
-- VERIFICAÇÃO E SUCESSO
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
BEGIN
  -- Testar se a função foi criada
  IF EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'get_dashboard_metrics'
  ) THEN
    RAISE NOTICE '✅ Função get_dashboard_metrics criada/atualizada com sucesso!';
    RAISE NOTICE '   - Adaptada para core_hub_companies';
    RAISE NOTICE '   - Sem dependência de profiles.company_id';
    RAISE NOTICE '   - Validação de empresa ativa no multi-tenant';
  ELSE
    RAISE EXCEPTION '❌ Erro: Função get_dashboard_metrics não foi criada';
  END IF;
END $$;

