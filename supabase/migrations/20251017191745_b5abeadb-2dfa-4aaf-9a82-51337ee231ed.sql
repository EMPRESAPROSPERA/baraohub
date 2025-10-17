-- Fix Pack v1 - Correções de Segurança e RLS (CORRIGIDO)
-- Parte A: Segurança/BD

-- 1. Corrigir views para SECURITY INVOKER com filtro de company_id
DROP VIEW IF EXISTS company_access_audit;
CREATE VIEW company_access_audit
WITH (security_invoker = true)
AS
SELECT 
  al.id,
  al.user_id,
  p.name as user_name,
  p.email as user_email,
  p.role as user_role,
  al.company_id,
  c1.name as user_company,
  al.target_company_id,
  c2.name as target_company,
  al.action,
  al.table_name,
  al.access_denied,
  al.denial_reason,
  al.ip_address,
  al.created_at
FROM audit_logs al
LEFT JOIN profiles p ON al.user_id = p.user_id
LEFT JOIN companies c1 ON al.company_id = c1.id
LEFT JOIN companies c2 ON al.target_company_id = c2.id
WHERE al.company_id IN (
  SELECT company_id 
  FROM profiles 
  WHERE user_id = auth.uid()
)
OR public.is_admin_user_v2();

DROP VIEW IF EXISTS dashboard_metrics_consolidated;
CREATE VIEW dashboard_metrics_consolidated
WITH (security_invoker = true)
AS
SELECT 
  p.user_id,
  p.company_id,
  COALESCE(SUM(CASE WHEN o.created_at::DATE = CURRENT_DATE THEN o.total_amount ELSE 0 END), 0) as daily_revenue,
  COALESCE(SUM(CASE WHEN o.created_at::DATE = CURRENT_DATE - 1 THEN o.total_amount ELSE 0 END), 0) as yesterday_revenue,
  COALESCE(COUNT(CASE WHEN ci.created_at::DATE = CURRENT_DATE THEN 1 END), 0) as today_interactions,
  COALESCE(COUNT(CASE WHEN ci.created_at::DATE = CURRENT_DATE - 1 THEN 1 END), 0) as yesterday_interactions,
  COALESCE(COUNT(CASE WHEN o.created_at::DATE = CURRENT_DATE THEN 1 END), 0) as today_orders,
  COALESCE(COUNT(CASE WHEN o.created_at::DATE = CURRENT_DATE - 1 THEN 1 END), 0) as yesterday_orders,
  COALESCE(SUM(CASE WHEN DATE_TRUNC('month', o.created_at) = DATE_TRUNC('month', CURRENT_DATE) THEN o.total_amount ELSE 0 END), 0) as monthly_revenue,
  100000 as monthly_target
FROM profiles p
LEFT JOIN orders o ON o.company_id = p.company_id
LEFT JOIN customer_interactions ci ON ci.company_id = p.company_id
WHERE p.company_id IN (
  SELECT company_id 
  FROM profiles 
  WHERE user_id = auth.uid()
)
OR public.is_admin_user_v2()
GROUP BY p.user_id, p.company_id;

-- 2. Adicionar search_path em todas as funções SQL críticas
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.log_audit_trail()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.audit_logs (
    user_id,
    action,
    table_name,
    record_id,
    old_values,
    new_values
  ) VALUES (
    auth.uid(),
    TG_OP,
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN to_jsonb(NEW) ELSE NULL END
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE FUNCTION public.log_candidate_access()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.audit_logs (
    user_id,
    action,
    table_name,
    record_id,
    old_values,
    new_values
  ) VALUES (
    auth.uid(),
    TG_OP,
    'candidates',
    COALESCE(NEW.id, OLD.id),
    CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN to_jsonb(NEW) ELSE NULL END
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE FUNCTION public.log_production_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF (TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status) THEN
    INSERT INTO production_history (
      production_order_id,
      company_id,
      previous_status,
      new_status,
      changed_by
    ) VALUES (
      NEW.id,
      NEW.company_id,
      OLD.status,
      NEW.status,
      auth.uid()
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.audit_company_access()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  current_user_company_id UUID;
  current_user_role user_role;
  target_company_id UUID;
BEGIN
  SELECT company_id, role INTO current_user_company_id, current_user_role
  FROM public.profiles
  WHERE user_id = auth.uid();
  
  target_company_id := COALESCE(NEW.company_id, OLD.company_id);
  
  IF current_user_company_id != target_company_id AND 
     current_user_role NOT IN ('superadmin', 'admin_grupo') THEN
    
    INSERT INTO public.audit_logs (
      user_id,
      action,
      table_name,
      record_id,
      company_id,
      target_company_id,
      access_denied,
      denial_reason,
      old_values,
      new_values
    ) VALUES (
      auth.uid(),
      TG_OP,
      TG_TABLE_NAME,
      COALESCE(NEW.id, OLD.id),
      current_user_company_id,
      target_company_id,
      true,
      'Cross-company data access attempt blocked',
      CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
      CASE WHEN TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN to_jsonb(NEW) ELSE NULL END
    );
    
    RAISE EXCEPTION 'Access denied: Cannot access data from different company';
  ELSE
    INSERT INTO public.audit_logs (
      user_id,
      action,
      table_name,
      record_id,
      company_id,
      target_company_id,
      access_denied,
      old_values,
      new_values
    ) VALUES (
      auth.uid(),
      TG_OP,
      TG_TABLE_NAME,
      COALESCE(NEW.id, OLD.id),
      current_user_company_id,
      target_company_id,
      false,
      CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
      CASE WHEN TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN to_jsonb(NEW) ELSE NULL END
    );
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;