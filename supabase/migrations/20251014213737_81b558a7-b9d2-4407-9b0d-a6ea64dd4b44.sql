-- ===================================================
-- FASE 1: Otimizações Críticas de Performance
-- ===================================================

-- 1. VIEW CONSOLIDADA PARA DASHBOARD METRICS
-- Consolidar múltiplas queries em uma única view otimizada
CREATE OR REPLACE VIEW dashboard_metrics_consolidated AS
WITH 
  today_date AS (SELECT CURRENT_DATE as today),
  yesterday_date AS (SELECT CURRENT_DATE - INTERVAL '1 day' as yesterday),
  current_period AS (
    SELECT 
      DATE_TRUNC('month', CURRENT_DATE) as month_start,
      EXTRACT(YEAR FROM CURRENT_DATE)::int as current_year,
      EXTRACT(MONTH FROM CURRENT_DATE)::int as current_month
  )
SELECT 
  p.company_id,
  p.user_id,
  -- Faturamento hoje
  COALESCE(SUM(CASE WHEN s.sale_date >= (SELECT today FROM today_date) THEN s.amount ELSE 0 END), 0) as daily_revenue,
  -- Faturamento ontem
  COALESCE(SUM(CASE WHEN s.sale_date >= (SELECT yesterday FROM yesterday_date) AND s.sale_date < (SELECT today FROM today_date) THEN s.amount ELSE 0 END), 0) as yesterday_revenue,
  -- Interações hoje
  (SELECT COUNT(*) FROM customer_interactions ci 
   WHERE ci.company_id = p.company_id 
   AND ci.created_at >= (SELECT today FROM today_date)) as today_interactions,
  -- Interações ontem
  (SELECT COUNT(*) FROM customer_interactions ci 
   WHERE ci.company_id = p.company_id 
   AND ci.created_at >= (SELECT yesterday FROM yesterday_date) 
   AND ci.created_at < (SELECT today FROM today_date)) as yesterday_interactions,
  -- Pedidos hoje
  (SELECT COUNT(*) FROM orders o 
   WHERE o.company_id = p.company_id 
   AND o.created_at >= (SELECT today FROM today_date)) as today_orders,
  -- Pedidos ontem
  (SELECT COUNT(*) FROM orders o 
   WHERE o.company_id = p.company_id 
   AND o.created_at >= (SELECT yesterday FROM yesterday_date) 
   AND o.created_at < (SELECT today FROM today_date)) as yesterday_orders,
  -- Receita mensal
  COALESCE(SUM(CASE WHEN s.sale_date >= (SELECT month_start FROM current_period) THEN s.amount ELSE 0 END), 0) as monthly_revenue,
  -- Meta mensal
  (SELECT mt.revenue_target FROM monthly_targets mt 
   WHERE mt.company_id = p.company_id 
   AND mt.year = (SELECT current_year FROM current_period)
   AND mt.month = (SELECT current_month FROM current_period)
   LIMIT 1) as monthly_target
FROM profiles p
LEFT JOIN sales s ON s.company_id = p.company_id
WHERE p.status = 'approved'
GROUP BY p.company_id, p.user_id;

-- 2. FUNÇÃO RPC PARA DASHBOARD METRICS (Ainda mais otimizada)
CREATE OR REPLACE FUNCTION get_dashboard_metrics(p_company_id UUID, p_user_role TEXT DEFAULT 'colaborador')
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
  v_data RECORD;
BEGIN
  -- Verificar permissões
  IF p_user_role IS NULL OR p_user_role = '' THEN
    RETURN QUERY SELECT 0::NUMERIC, 0::NUMERIC, 0::INTEGER, 0::INTEGER, 0::INTEGER, 0::NUMERIC, 0::NUMERIC;
    RETURN;
  END IF;

  -- Buscar dados consolidados
  SELECT * INTO v_data
  FROM dashboard_metrics_consolidated
  WHERE company_id = p_company_id
  LIMIT 1;

  -- Calcular variações
  RETURN QUERY SELECT 
    COALESCE(v_data.daily_revenue, 0),
    CASE 
      WHEN v_data.yesterday_revenue > 0 THEN 
        ((v_data.daily_revenue - v_data.yesterday_revenue) / v_data.yesterday_revenue) * 100
      ELSE 0 
    END,
    COALESCE(v_data.today_interactions, 0)::INTEGER,
    CASE 
      WHEN v_data.yesterday_interactions > 0 THEN 
        v_data.today_interactions - v_data.yesterday_interactions
      ELSE 0 
    END::INTEGER,
    COALESCE(v_data.today_orders, 0)::INTEGER,
    CASE 
      WHEN v_data.yesterday_orders > 0 THEN 
        ((v_data.today_orders - v_data.yesterday_orders)::NUMERIC / v_data.yesterday_orders) * 100
      ELSE 0 
    END,
    CASE 
      WHEN v_data.monthly_target > 0 THEN 
        (v_data.monthly_revenue / v_data.monthly_target) * 100
      ELSE 0 
    END;
END;
$$;

-- 3. ÍNDICES OTIMIZADOS (sem CONCURRENTLY para funcionar em transação)
DO $$
BEGIN
  -- Índices para queries do dashboard
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_sales_company_date') THEN
    CREATE INDEX idx_sales_company_date ON sales(company_id, sale_date DESC);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_customer_interactions_company_created') THEN
    CREATE INDEX idx_customer_interactions_company_created ON customer_interactions(company_id, created_at DESC);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_orders_company_created') THEN
    CREATE INDEX idx_orders_company_created ON orders(company_id, created_at DESC);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_products_company_active_stock') THEN
    CREATE INDEX idx_products_company_active_stock ON products(company_id, is_active) WHERE is_active = true;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_deliveries_company_created') THEN
    CREATE INDEX idx_deliveries_company_created ON deliveries(company_id, created_at DESC);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_profiles_company_status') THEN
    CREATE INDEX idx_profiles_company_status ON profiles(company_id, status) WHERE status = 'approved';
  END IF;
END $$;

COMMENT ON VIEW dashboard_metrics_consolidated IS 
'View consolidada para métricas do dashboard - otimizada para reduzir queries';

COMMENT ON FUNCTION get_dashboard_metrics IS 
'Função RPC otimizada para buscar todas as métricas do dashboard em uma única chamada';