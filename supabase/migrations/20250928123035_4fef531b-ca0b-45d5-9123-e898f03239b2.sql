-- Melhorar sistema de auditoria para controle de acesso entre empresas

-- Atualizar tabela de audit_logs para incluir mais informações sobre tentativas de acesso
ALTER TABLE public.audit_logs 
ADD COLUMN IF NOT EXISTS company_id UUID,
ADD COLUMN IF NOT EXISTS target_company_id UUID,
ADD COLUMN IF NOT EXISTS access_denied BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS denial_reason TEXT,
ADD COLUMN IF NOT EXISTS session_data JSONB;

-- Criar função para validar acesso entre empresas
CREATE OR REPLACE FUNCTION public.validate_company_access(
  user_company_id UUID,
  target_company_id UUID,
  user_role user_role
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Superadmin e admin_grupo podem acessar qualquer empresa
  IF user_role = 'superadmin' OR user_role = 'admin_grupo' THEN
    RETURN true;
  END IF;
  
  -- Outros usuários só podem acessar dados da própria empresa
  IF user_company_id = target_company_id THEN
    RETURN true;
  END IF;
  
  -- Log tentativa de acesso negado
  INSERT INTO public.audit_logs (
    user_id,
    action,
    table_name,
    company_id,
    target_company_id,
    access_denied,
    denial_reason,
    ip_address,
    user_agent
  ) VALUES (
    auth.uid(),
    'UNAUTHORIZED_ACCESS_ATTEMPT',
    'CROSS_COMPANY_ACCESS',
    user_company_id,
    target_company_id,
    true,
    'User attempted to access data from different company',
    inet_client_addr(),
    current_setting('request.headers', true)::json->>'user-agent'
  );
  
  RETURN false;
END;
$$;

-- Criar função para log de auditoria automático
CREATE OR REPLACE FUNCTION public.audit_company_access()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_company_id UUID;
  current_user_role user_role;
  target_company_id UUID;
BEGIN
  -- Obter informações do usuário atual
  SELECT company_id, role INTO current_user_company_id, current_user_role
  FROM public.profiles
  WHERE user_id = auth.uid();
  
  -- Determinar company_id do registro acessado
  target_company_id := COALESCE(NEW.company_id, OLD.company_id);
  
  -- Se for operação entre empresas diferentes, registrar log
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
    
    -- Bloquear a operação
    RAISE EXCEPTION 'Access denied: Cannot access data from different company';
  ELSE
    -- Log de acesso autorizado para auditoria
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

-- Função para obter informações de empresa do usuário atual
CREATE OR REPLACE FUNCTION public.get_user_company_info()
RETURNS TABLE(company_id UUID, role user_role)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.company_id, p.role
  FROM public.profiles p
  WHERE p.user_id = auth.uid()
  LIMIT 1;
$$;

-- Criar triggers de auditoria para tabelas críticas
DROP TRIGGER IF EXISTS audit_company_access_customers ON public.customers;
CREATE TRIGGER audit_company_access_customers
  BEFORE INSERT OR UPDATE OR DELETE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.audit_company_access();

DROP TRIGGER IF EXISTS audit_company_access_orders ON public.orders;
CREATE TRIGGER audit_company_access_orders
  BEFORE INSERT OR UPDATE OR DELETE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.audit_company_access();

DROP TRIGGER IF EXISTS audit_company_access_products ON public.products;
CREATE TRIGGER audit_company_access_products
  BEFORE INSERT OR UPDATE OR DELETE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.audit_company_access();

DROP TRIGGER IF EXISTS audit_company_access_suppliers ON public.suppliers;
CREATE TRIGGER audit_company_access_suppliers
  BEFORE INSERT OR UPDATE OR DELETE ON public.suppliers
  FOR EACH ROW EXECUTE FUNCTION public.audit_company_access();

DROP TRIGGER IF EXISTS audit_company_access_leads ON public.leads;
CREATE TRIGGER audit_company_access_leads
  BEFORE INSERT OR UPDATE OR DELETE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.audit_company_access();

-- Melhorar políticas RLS existentes para garantir separação de dados
-- Atualizar política de profiles para logs mais detalhados
DROP POLICY IF EXISTS "Users can view profiles from their company" ON public.profiles;
CREATE POLICY "Users can view profiles from their company"
ON public.profiles
FOR SELECT
USING (
  (auth.uid() = user_id) OR 
  (get_current_user_role() = 'superadmin') OR 
  (get_current_user_role() = 'admin_grupo') OR 
  (
    (company_id IS NOT NULL) AND 
    (company_id = get_current_user_company_id()) AND
    validate_company_access(get_current_user_company_id(), company_id, get_current_user_role())
  )
);

-- Criar índices para performance de auditoria
CREATE INDEX IF NOT EXISTS idx_audit_logs_company_access ON public.audit_logs(company_id, target_company_id, access_denied, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_company ON public.audit_logs(user_id, company_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_access_denied ON public.audit_logs(access_denied, created_at) WHERE access_denied = true;

-- View para relatórios de auditoria
CREATE OR REPLACE VIEW public.company_access_audit AS
SELECT 
  al.id,
  al.created_at,
  al.user_id,
  p.name as user_name,
  p.email as user_email,
  p.role as user_role,
  c1.name as user_company,
  c2.name as target_company,
  al.action,
  al.table_name,
  al.access_denied,
  al.denial_reason,
  al.ip_address
FROM public.audit_logs al
LEFT JOIN public.profiles p ON al.user_id = p.user_id
LEFT JOIN public.companies c1 ON al.company_id = c1.id
LEFT JOIN public.companies c2 ON al.target_company_id = c2.id
WHERE al.target_company_id IS NOT NULL
ORDER BY al.created_at DESC;

-- Política RLS para a view de auditoria
CREATE POLICY "Admins can view company access audit"
ON public.audit_logs
FOR SELECT
USING (
  get_current_user_role() IN ('superadmin', 'admin_grupo')
);

-- Função para relatório de tentativas de acesso negado
CREATE OR REPLACE FUNCTION public.get_access_violations(
  days_back INTEGER DEFAULT 30
)
RETURNS TABLE(
  violation_date DATE,
  user_name TEXT,
  user_email TEXT,
  user_company TEXT,
  target_company TEXT,
  table_accessed TEXT,
  attempt_count BIGINT
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    al.created_at::DATE as violation_date,
    p.name as user_name,
    p.email as user_email,
    c1.name as user_company,
    c2.name as target_company,
    al.table_name as table_accessed,
    COUNT(*) as attempt_count
  FROM public.audit_logs al
  LEFT JOIN public.profiles p ON al.user_id = p.user_id
  LEFT JOIN public.companies c1 ON al.company_id = c1.id
  LEFT JOIN public.companies c2 ON al.target_company_id = c2.id
  WHERE 
    al.access_denied = true 
    AND al.created_at >= CURRENT_DATE - INTERVAL '1 day' * days_back
  GROUP BY 
    al.created_at::DATE, p.name, p.email, c1.name, c2.name, al.table_name
  ORDER BY 
    violation_date DESC, attempt_count DESC;
$$;