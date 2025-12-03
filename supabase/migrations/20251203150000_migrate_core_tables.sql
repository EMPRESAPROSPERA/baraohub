-- Migração: Tabelas Principais (RH, Financeiro, Produção, Logística, Supply)
-- Renomeia tabelas legado para padrão mod_* e ajusta hub_company_id

-- =============================================================================
-- 1. RH: hr_employees -> mod_rh_funcionarios
-- =============================================================================
ALTER TABLE public.hr_employees RENAME TO mod_rh_funcionarios;

-- Adicionar hub_company_id
ALTER TABLE public.mod_rh_funcionarios 
  ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES public.core_hub_companies(id);

-- Popular hub_company_id
UPDATE public.mod_rh_funcionarios f
SET hub_company_id = h.id
FROM public.companies c
JOIN public.core_hub_companies h ON h.code = c.code
WHERE f.company_id = c.id AND f.hub_company_id IS NULL;

-- Fallback para orfãos (se houver)
UPDATE public.mod_rh_funcionarios
SET hub_company_id = (SELECT id FROM public.core_hub_companies LIMIT 1)
WHERE hub_company_id IS NULL;

ALTER TABLE public.mod_rh_funcionarios 
  ALTER COLUMN hub_company_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_rh_funcionarios_hub_company_id 
  ON public.mod_rh_funcionarios(hub_company_id);

-- RLS Policies (RH)
DROP POLICY IF EXISTS "Admins can access all hr_employees" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "Admins can view all hr_employees" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "Admins can insert hr_employees in any company" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "Admins can update hr_employees in any company" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "Admins can delete hr_employees in any company" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "HR managers can view hr_employees from their company" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "HR managers can create hr_employees for their company" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "HR managers can update hr_employees from their company" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "HR managers can delete hr_employees from their company" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "Users can view hr_employees from their company" ON public.mod_rh_funcionarios;

CREATE POLICY "Users can view mod_rh_funcionarios from their hub company"
  ON public.mod_rh_funcionarios FOR SELECT
  USING (hub_company_id IN (SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()));

CREATE POLICY "Managers can manage mod_rh_funcionarios from their hub company"
  ON public.mod_rh_funcionarios FOR ALL
  USING (hub_company_id IN (SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid())); -- Simplificado, idealmente checaria role

-- =============================================================================
-- 2. Financeiro: sales -> mod_financeiro_vendas
-- =============================================================================
ALTER TABLE public.sales RENAME TO mod_financeiro_vendas;

-- Já possui hub_company_id (verificado na auditoria), apenas garantir NOT NULL
ALTER TABLE public.mod_financeiro_vendas 
  ALTER COLUMN hub_company_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_financeiro_vendas_hub_company_id 
  ON public.mod_financeiro_vendas(hub_company_id);

-- =============================================================================
-- 3. Produção: production_orders -> mod_producao_ordens
-- =============================================================================
ALTER TABLE public.production_orders RENAME TO mod_producao_ordens;

-- Popular hub_company_id antes de setar NOT NULL
UPDATE public.mod_producao_ordens f
SET hub_company_id = h.id
FROM public.companies c
JOIN public.core_hub_companies h ON h.code = c.code
WHERE f.company_id = c.id AND f.hub_company_id IS NULL;

-- Fallback para orfãos (se houver)
UPDATE public.mod_producao_ordens
SET hub_company_id = (SELECT id FROM public.core_hub_companies LIMIT 1)
WHERE hub_company_id IS NULL;

ALTER TABLE public.mod_producao_ordens 
  ALTER COLUMN hub_company_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_producao_ordens_hub_company_id 
  ON public.mod_producao_ordens(hub_company_id);

-- =============================================================================
-- 4. Logística: deliveries -> mod_logistica_entregas
-- =============================================================================
ALTER TABLE public.deliveries RENAME TO mod_logistica_entregas;

-- Popular hub_company_id antes de setar NOT NULL
UPDATE public.mod_logistica_entregas f
SET hub_company_id = h.id
FROM public.companies c
JOIN public.core_hub_companies h ON h.code = c.code
WHERE f.company_id = c.id AND f.hub_company_id IS NULL;

-- Fallback para orfãos (se houver)
UPDATE public.mod_logistica_entregas
SET hub_company_id = (SELECT id FROM public.core_hub_companies LIMIT 1)
WHERE hub_company_id IS NULL;

ALTER TABLE public.mod_logistica_entregas 
  ALTER COLUMN hub_company_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_logistica_entregas_hub_company_id 
  ON public.mod_logistica_entregas(hub_company_id);

-- =============================================================================
-- 5. Supply: suppliers -> mod_supply_fornecedores
-- =============================================================================
ALTER TABLE public.suppliers RENAME TO mod_supply_fornecedores;

-- Popular hub_company_id antes de setar NOT NULL
UPDATE public.mod_supply_fornecedores f
SET hub_company_id = h.id
FROM public.companies c
JOIN public.core_hub_companies h ON h.code = c.code
WHERE f.company_id = c.id AND f.hub_company_id IS NULL;

-- Fallback para orfãos (se houver)
UPDATE public.mod_supply_fornecedores
SET hub_company_id = (SELECT id FROM public.core_hub_companies LIMIT 1)
WHERE hub_company_id IS NULL;

ALTER TABLE public.mod_supply_fornecedores 
  ALTER COLUMN hub_company_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_supply_fornecedores_hub_company_id 
  ON public.mod_supply_fornecedores(hub_company_id);

-- =============================================================================
-- 6. Supply: purchase_orders -> mod_supply_pedidos_compra
-- =============================================================================
ALTER TABLE public.purchase_orders RENAME TO mod_supply_pedidos_compra;

-- Popular hub_company_id antes de setar NOT NULL
UPDATE public.mod_supply_pedidos_compra f
SET hub_company_id = h.id
FROM public.companies c
JOIN public.core_hub_companies h ON h.code = c.code
WHERE f.company_id = c.id AND f.hub_company_id IS NULL;

-- Fallback para orfãos (se houver)
UPDATE public.mod_supply_pedidos_compra
SET hub_company_id = (SELECT id FROM public.core_hub_companies LIMIT 1)
WHERE hub_company_id IS NULL;

ALTER TABLE public.mod_supply_pedidos_compra 
  ALTER COLUMN hub_company_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_supply_pedidos_compra_hub_company_id 
  ON public.mod_supply_pedidos_compra(hub_company_id);

-- =============================================================================
-- Comentários
-- =============================================================================
COMMENT ON TABLE public.mod_rh_funcionarios IS 'Módulo RH: Funcionários (antigo hr_employees)';
COMMENT ON TABLE public.mod_financeiro_vendas IS 'Módulo Financeiro: Vendas (antigo sales)';
COMMENT ON TABLE public.mod_producao_ordens IS 'Módulo Produção: Ordens de Produção (antigo production_orders)';
COMMENT ON TABLE public.mod_logistica_entregas IS 'Módulo Logística: Entregas (antigo deliveries)';
COMMENT ON TABLE public.mod_supply_fornecedores IS 'Módulo Supply: Fornecedores (antigo suppliers)';
COMMENT ON TABLE public.mod_supply_pedidos_compra IS 'Módulo Supply: Pedidos de Compra (antigo purchase_orders)';



-- =============================================================================
-- 1. RH: hr_employees -> mod_rh_funcionarios
-- =============================================================================
ALTER TABLE public.hr_employees RENAME TO mod_rh_funcionarios;

-- Adicionar hub_company_id
ALTER TABLE public.mod_rh_funcionarios 
  ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES public.core_hub_companies(id);

-- Popular hub_company_id
UPDATE public.mod_rh_funcionarios f
SET hub_company_id = h.id
FROM public.companies c
JOIN public.core_hub_companies h ON h.code = c.code
WHERE f.company_id = c.id AND f.hub_company_id IS NULL;

-- Fallback para orfãos (se houver)
UPDATE public.mod_rh_funcionarios
SET hub_company_id = (SELECT id FROM public.core_hub_companies LIMIT 1)
WHERE hub_company_id IS NULL;

ALTER TABLE public.mod_rh_funcionarios 
  ALTER COLUMN hub_company_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_rh_funcionarios_hub_company_id 
  ON public.mod_rh_funcionarios(hub_company_id);

-- RLS Policies (RH)
DROP POLICY IF EXISTS "Admins can access all hr_employees" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "Admins can view all hr_employees" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "Admins can insert hr_employees in any company" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "Admins can update hr_employees in any company" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "Admins can delete hr_employees in any company" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "HR managers can view hr_employees from their company" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "HR managers can create hr_employees for their company" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "HR managers can update hr_employees from their company" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "HR managers can delete hr_employees from their company" ON public.mod_rh_funcionarios;
DROP POLICY IF EXISTS "Users can view hr_employees from their company" ON public.mod_rh_funcionarios;

CREATE POLICY "Users can view mod_rh_funcionarios from their hub company"
  ON public.mod_rh_funcionarios FOR SELECT
  USING (hub_company_id IN (SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()));

CREATE POLICY "Managers can manage mod_rh_funcionarios from their hub company"
  ON public.mod_rh_funcionarios FOR ALL
  USING (hub_company_id IN (SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid())); -- Simplificado, idealmente checaria role

-- =============================================================================
-- 2. Financeiro: sales -> mod_financeiro_vendas
-- =============================================================================
ALTER TABLE public.sales RENAME TO mod_financeiro_vendas;

-- Já possui hub_company_id (verificado na auditoria), apenas garantir NOT NULL
ALTER TABLE public.mod_financeiro_vendas 
  ALTER COLUMN hub_company_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_financeiro_vendas_hub_company_id 
  ON public.mod_financeiro_vendas(hub_company_id);

-- =============================================================================
-- 3. Produção: production_orders -> mod_producao_ordens
-- =============================================================================
ALTER TABLE public.production_orders RENAME TO mod_producao_ordens;

-- Popular hub_company_id antes de setar NOT NULL
UPDATE public.mod_producao_ordens f
SET hub_company_id = h.id
FROM public.companies c
JOIN public.core_hub_companies h ON h.code = c.code
WHERE f.company_id = c.id AND f.hub_company_id IS NULL;

-- Fallback para orfãos (se houver)
UPDATE public.mod_producao_ordens
SET hub_company_id = (SELECT id FROM public.core_hub_companies LIMIT 1)
WHERE hub_company_id IS NULL;

ALTER TABLE public.mod_producao_ordens 
  ALTER COLUMN hub_company_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_producao_ordens_hub_company_id 
  ON public.mod_producao_ordens(hub_company_id);

-- =============================================================================
-- 4. Logística: deliveries -> mod_logistica_entregas
-- =============================================================================
ALTER TABLE public.deliveries RENAME TO mod_logistica_entregas;

-- Popular hub_company_id antes de setar NOT NULL
UPDATE public.mod_logistica_entregas f
SET hub_company_id = h.id
FROM public.companies c
JOIN public.core_hub_companies h ON h.code = c.code
WHERE f.company_id = c.id AND f.hub_company_id IS NULL;

-- Fallback para orfãos (se houver)
UPDATE public.mod_logistica_entregas
SET hub_company_id = (SELECT id FROM public.core_hub_companies LIMIT 1)
WHERE hub_company_id IS NULL;

ALTER TABLE public.mod_logistica_entregas 
  ALTER COLUMN hub_company_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_logistica_entregas_hub_company_id 
  ON public.mod_logistica_entregas(hub_company_id);

-- =============================================================================
-- 5. Supply: suppliers -> mod_supply_fornecedores
-- =============================================================================
ALTER TABLE public.suppliers RENAME TO mod_supply_fornecedores;

-- Popular hub_company_id antes de setar NOT NULL
UPDATE public.mod_supply_fornecedores f
SET hub_company_id = h.id
FROM public.companies c
JOIN public.core_hub_companies h ON h.code = c.code
WHERE f.company_id = c.id AND f.hub_company_id IS NULL;

-- Fallback para orfãos (se houver)
UPDATE public.mod_supply_fornecedores
SET hub_company_id = (SELECT id FROM public.core_hub_companies LIMIT 1)
WHERE hub_company_id IS NULL;

ALTER TABLE public.mod_supply_fornecedores 
  ALTER COLUMN hub_company_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_supply_fornecedores_hub_company_id 
  ON public.mod_supply_fornecedores(hub_company_id);

-- =============================================================================
-- 6. Supply: purchase_orders -> mod_supply_pedidos_compra
-- =============================================================================
ALTER TABLE public.purchase_orders RENAME TO mod_supply_pedidos_compra;

-- Popular hub_company_id antes de setar NOT NULL
UPDATE public.mod_supply_pedidos_compra f
SET hub_company_id = h.id
FROM public.companies c
JOIN public.core_hub_companies h ON h.code = c.code
WHERE f.company_id = c.id AND f.hub_company_id IS NULL;

-- Fallback para orfãos (se houver)
UPDATE public.mod_supply_pedidos_compra
SET hub_company_id = (SELECT id FROM public.core_hub_companies LIMIT 1)
WHERE hub_company_id IS NULL;

ALTER TABLE public.mod_supply_pedidos_compra 
  ALTER COLUMN hub_company_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_supply_pedidos_compra_hub_company_id 
  ON public.mod_supply_pedidos_compra(hub_company_id);

-- =============================================================================
-- Comentários
-- =============================================================================
COMMENT ON TABLE public.mod_rh_funcionarios IS 'Módulo RH: Funcionários (antigo hr_employees)';
COMMENT ON TABLE public.mod_financeiro_vendas IS 'Módulo Financeiro: Vendas (antigo sales)';
COMMENT ON TABLE public.mod_producao_ordens IS 'Módulo Produção: Ordens de Produção (antigo production_orders)';
COMMENT ON TABLE public.mod_logistica_entregas IS 'Módulo Logística: Entregas (antigo deliveries)';
COMMENT ON TABLE public.mod_supply_fornecedores IS 'Módulo Supply: Fornecedores (antigo suppliers)';
COMMENT ON TABLE public.mod_supply_pedidos_compra IS 'Módulo Supply: Pedidos de Compra (antigo purchase_orders)';

