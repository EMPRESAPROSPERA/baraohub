-- Hub Multi-Tenancy Core Tables

-- Custom types -------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'core_hub_status') THEN
    CREATE TYPE public.core_hub_status AS ENUM ('active', 'inactive', 'archived');
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'core_hub_company_type') THEN
    CREATE TYPE public.core_hub_company_type AS ENUM ('holding', 'sister', 'subsidiary', 'branch', 'unit', 'other');
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'core_hub_scope_kind') THEN
    CREATE TYPE public.core_hub_scope_kind AS ENUM ('group', 'company', 'unit', 'mixed');
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'core_hub_tenant_scope') THEN
    CREATE TYPE public.core_hub_tenant_scope AS ENUM ('global', 'per_company', 'per_unit', 'hybrid');
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'core_hub_inherit_mode') THEN
    CREATE TYPE public.core_hub_inherit_mode AS ENUM ('default', 'inherit', 'override', 'custom');
  END IF;
END
$$;

-- Helper function to centralize permission checks -------------------------

CREATE OR REPLACE FUNCTION public.core_hub_is_admin()
RETURNS boolean
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.core_profiles p
    WHERE p.user_id = auth.uid()
      AND p.role = 'admin_grupo'
      AND p.status = 'approved'
  );
$$ LANGUAGE sql;

-- Core organization tables -------------------------------------------------

CREATE TABLE IF NOT EXISTS public.core_hub_org_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  legal_name TEXT,
  tax_id TEXT,
  timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  status public.core_hub_status NOT NULL DEFAULT 'active',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.core_hub_companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_group_id UUID NOT NULL REFERENCES public.core_hub_org_groups(id) ON DELETE CASCADE,
  legal_name TEXT NOT NULL,
  trade_name TEXT,
  cnpj TEXT NOT NULL,
  code TEXT NOT NULL,
  company_type public.core_hub_company_type NOT NULL DEFAULT 'other',
  tax_regime TEXT,
  timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  status public.core_hub_status NOT NULL DEFAULT 'active',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT core_hub_companies_cnpj_unique UNIQUE (cnpj),
  CONSTRAINT core_hub_companies_code_unique UNIQUE (org_group_id, code)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_companies_id_group
  ON public.core_hub_companies (id, org_group_id);

CREATE TABLE IF NOT EXISTS public.core_hub_business_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.core_hub_companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  unit_type TEXT NOT NULL DEFAULT 'operation',
  timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  status public.core_hub_status NOT NULL DEFAULT 'active',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT core_hub_business_units_code_unique UNIQUE (company_id, code)
);

-- Scope sets ---------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.core_hub_scope_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_group_id UUID NOT NULL REFERENCES public.core_hub_org_groups(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT,
  description TEXT,
  scope_kind public.core_hub_scope_kind NOT NULL DEFAULT 'mixed',
  is_default BOOLEAN NOT NULL DEFAULT false,
  allow_hybrid BOOLEAN NOT NULL DEFAULT false,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_scope_sets_code
  ON public.core_hub_scope_sets (org_group_id, code)
  WHERE code IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_scope_sets_id_group
  ON public.core_hub_scope_sets (id, org_group_id);

CREATE TABLE IF NOT EXISTS public.core_hub_scope_set_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope_set_id UUID NOT NULL REFERENCES public.core_hub_scope_sets(id) ON DELETE CASCADE,
  org_group_id UUID REFERENCES public.core_hub_org_groups(id) ON DELETE CASCADE,
  company_id UUID REFERENCES public.core_hub_companies(id) ON DELETE CASCADE,
  business_unit_id UUID REFERENCES public.core_hub_business_units(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT core_hub_scope_set_members_single_reference CHECK (
    ((org_group_id IS NOT NULL)::INT +
     (company_id IS NOT NULL)::INT +
     (business_unit_id IS NOT NULL)::INT) = 1
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_scope_set_members_org_group
  ON public.core_hub_scope_set_members (scope_set_id, org_group_id)
  WHERE org_group_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_scope_set_members_company
  ON public.core_hub_scope_set_members (scope_set_id, company_id)
  WHERE company_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_scope_set_members_unit
  ON public.core_hub_scope_set_members (scope_set_id, business_unit_id)
  WHERE business_unit_id IS NOT NULL;

-- Module tenancy configuration --------------------------------------------

CREATE TABLE IF NOT EXISTS public.core_hub_module_tenant_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id TEXT NOT NULL,
  org_group_id UUID NOT NULL REFERENCES public.core_hub_org_groups(id) ON DELETE CASCADE,
  company_id UUID REFERENCES public.core_hub_companies(id) ON DELETE CASCADE,
  business_unit_id UUID REFERENCES public.core_hub_business_units(id) ON DELETE CASCADE,
  scope_set_id UUID,
  effective_scope public.core_hub_tenant_scope NOT NULL,
  inherit_mode public.core_hub_inherit_mode NOT NULL DEFAULT 'default',
  domains_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT,
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT core_hub_module_tenant_configs_company_required CHECK (
    business_unit_id IS NULL OR company_id IS NOT NULL
  ),
  CONSTRAINT core_hub_module_tenant_configs_scope_fk FOREIGN KEY (scope_set_id, org_group_id)
    REFERENCES public.core_hub_scope_sets (id, org_group_id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_module_tenant_configs_group
  ON public.core_hub_module_tenant_configs (module_id, org_group_id)
  WHERE company_id IS NULL AND business_unit_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_module_tenant_configs_company
  ON public.core_hub_module_tenant_configs (module_id, company_id)
  WHERE company_id IS NOT NULL AND business_unit_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_module_tenant_configs_unit
  ON public.core_hub_module_tenant_configs (module_id, business_unit_id)
  WHERE business_unit_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_core_hub_module_tenant_configs_scope_set
  ON public.core_hub_module_tenant_configs (scope_set_id);

CREATE INDEX IF NOT EXISTS idx_core_hub_module_tenant_configs_org_group
  ON public.core_hub_module_tenant_configs (org_group_id);

CREATE TABLE IF NOT EXISTS public.core_hub_module_resource_scopes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id UUID NOT NULL,
  org_group_id UUID NOT NULL REFERENCES public.core_hub_org_groups(id) ON DELETE CASCADE,
  scope_set_id UUID NOT NULL,
  effective_scope public.core_hub_tenant_scope NOT NULL,
  inherit_mode public.core_hub_inherit_mode NOT NULL DEFAULT 'inherit',
  domains_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT,
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT core_hub_module_resource_scopes_unique_resource UNIQUE (module_id, resource_type, resource_id),
  CONSTRAINT core_hub_module_resource_scopes_scope_fk FOREIGN KEY (scope_set_id, org_group_id)
    REFERENCES public.core_hub_scope_sets (id, org_group_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_core_hub_module_resource_scopes_module
  ON public.core_hub_module_resource_scopes (module_id, resource_type);

CREATE INDEX IF NOT EXISTS idx_core_hub_module_resource_scopes_scope_set
  ON public.core_hub_module_resource_scopes (scope_set_id);

-- Seed default org/group structure ----------------------------------------

WITH group_upsert AS (
  INSERT INTO public.core_hub_org_groups (name, code, legal_name, metadata)
  VALUES (
    'Grupo Barão Hub',
    'barao-hub',
    'Grupo Barão Sistemas Integrados',
    jsonb_build_object('seed_source', '20251026_migration')
  )
  ON CONFLICT (code) DO UPDATE
    SET name = EXCLUDED.name,
        legal_name = EXCLUDED.legal_name,
        metadata = public.core_hub_org_groups.metadata || jsonb_build_object('last_seed', now())
  RETURNING id, code
),
existing_companies AS (
  SELECT id, name, code
  FROM public.companies
),
companies_upsert AS (
  INSERT INTO public.core_hub_companies (
    org_group_id,
    legal_name,
    trade_name,
    cnpj,
    code,
    company_type,
    status,
    metadata
  )
  SELECT 
    g.id,
    ec.name,
    ec.name,
    CONCAT('PENDING-', ec.code),
    ec.code,
    CASE
      WHEN ec.code = 'moveis' THEN 'sister'
      WHEN ec.code = 'madeiras' THEN 'sister'
      ELSE 'other'
    END,
    'active',
    jsonb_build_object('seed_source', '20251026_migration')
  FROM existing_companies ec
  CROSS JOIN group_upsert g
  ON CONFLICT (org_group_id, code) DO UPDATE
    SET legal_name = EXCLUDED.legal_name,
        trade_name = EXCLUDED.trade_name,
        metadata = public.core_hub_companies.metadata || jsonb_build_object('last_seed', now())
  RETURNING id, org_group_id, code
),
default_scope_set AS (
  INSERT INTO public.core_hub_scope_sets (
    org_group_id,
    name,
    code,
    description,
    scope_kind,
    is_default,
    allow_hybrid,
    metadata
  )
  SELECT 
    g.id,
    'Escopo Global do Grupo',
    'group-global',
    'Abrange todas as empresas do grupo Barão',
    'group',
    true,
    true,
    jsonb_build_object('seed_source', '20251026_migration')
  FROM group_upsert g
  ON CONFLICT (org_group_id, code) DO UPDATE
    SET name = EXCLUDED.name,
        description = EXCLUDED.description,
        is_default = true,
        allow_hybrid = true
  RETURNING id, org_group_id
),
company_scope_sets AS (
  INSERT INTO public.core_hub_scope_sets (
    org_group_id,
    name,
    code,
    description,
    scope_kind,
    is_default,
    allow_hybrid,
    metadata
  )
  SELECT 
    cu.org_group_id,
    'Empresa ' || INITCAP(REPLACE(cu.code, '-', ' ')),
    'company-' || cu.code,
    'Escopo padrão exclusivo da empresa ' || cu.code,
    'company',
    false,
    false,
    jsonb_build_object('seed_source', '20251026_migration')
  FROM companies_upsert cu
  ON CONFLICT (org_group_id, code) DO UPDATE
    SET name = EXCLUDED.name,
        description = EXCLUDED.description
  RETURNING id, org_group_id, code
),
mixed_scope_set AS (
  INSERT INTO public.core_hub_scope_sets (
    org_group_id,
    name,
    code,
    description,
    scope_kind,
    is_default,
    allow_hybrid,
    metadata
  )
  SELECT 
    g.id,
    'Grupo Completo (Todas as Empresas)',
    'group-mixed-all',
    'Escopo combinando todas as empresas irmãs do grupo',
    'mixed',
    false,
    true,
    jsonb_build_object('seed_source', '20251026_migration')
  FROM group_upsert g
  ON CONFLICT (org_group_id, code) DO UPDATE
    SET name = EXCLUDED.name,
        description = EXCLUDED.description,
        allow_hybrid = true
  RETURNING id, org_group_id
),
global_scope_member AS (
  INSERT INTO public.core_hub_scope_set_members (scope_set_id, org_group_id)
  SELECT d.id, d.org_group_id
  FROM default_scope_set d
  ON CONFLICT DO NOTHING
),
company_scope_members AS (
  INSERT INTO public.core_hub_scope_set_members (scope_set_id, company_id)
  SELECT css.id, hc.id
  FROM company_scope_sets css
  JOIN public.core_hub_companies hc
    ON hc.org_group_id = css.org_group_id
   AND ('company-' || hc.code) = css.code
  ON CONFLICT DO NOTHING
)
INSERT INTO public.core_hub_scope_set_members (scope_set_id, company_id)
SELECT ms.id, hc.id
FROM mixed_scope_set ms
JOIN public.core_hub_companies hc
  ON hc.org_group_id = ms.org_group_id
ON CONFLICT DO NOTHING;

-- Seed default module tenancy configs -------------------------------------

WITH group_ref AS (
  SELECT id FROM public.core_hub_org_groups WHERE code = 'barao-hub'
),
scope_default AS (
  SELECT s.id, s.org_group_id
  FROM public.core_hub_scope_sets s
  JOIN group_ref g ON g.id = s.org_group_id
  WHERE s.code = 'group-global'
),
module_defaults AS (
  SELECT 
    'dashboard'::TEXT AS module_id,
    'hybrid'::public.core_hub_tenant_scope AS scope,
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'executive_views', 'scope', 'global'),
        jsonb_build_object('name', 'operational_widgets', 'scope', 'per_company')
      )
    ) AS domains,
    'Dashboard consolida visões globais com filtros por empresa.'::TEXT AS notes
  UNION ALL
  SELECT
    'comercial',
    'per_unit',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'crm_pipeline', 'scope', 'per_unit'),
        jsonb_build_object('name', 'shared_catalog', 'scope', 'global')
      )
    ),
    'CRM separado por unidade, com catálogos compartilhados.'
  UNION ALL
  SELECT
    'marketing',
    'global',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'campaigns', 'scope', 'per_company'),
        jsonb_build_object('name', 'creative_library', 'scope', 'global')
      )
    ),
    'Marketing compartilha biblioteca, mas campanhas respeitam empresas.'
  UNION ALL
  SELECT
    'financeiro',
    'per_company',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'accounts_payable_receivable', 'scope', 'per_company'),
        jsonb_build_object('name', 'corporate_reports', 'scope', 'global')
      )
    ),
    'Financeiro isolado por empresa, relatórios consolidados.'
  UNION ALL
  SELECT
    'gestao',
    'hybrid',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'strategic_indicators', 'scope', 'global'),
        jsonb_build_object('name', 'action_plans', 'scope', 'per_company')
      )
    ),
    'Gestão mistura indicadores corporativos com planos locais.'
  UNION ALL
  SELECT
    'planejamento',
    'hybrid',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'budgets', 'scope', 'per_company'),
        jsonb_build_object('name', 'okrs', 'scope', 'global')
      )
    ),
    'Planejamento alinha budgets por empresa com OKRs globais.'
  UNION ALL
  SELECT
    'configuracoes',
    'global',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'platform_settings', 'scope', 'global'),
        jsonb_build_object('name', 'user_management', 'scope', 'global')
      )
    ),
    'Configurações de plataforma sempre compartilhadas.'
  UNION ALL
  SELECT
    'integracoes',
    'global',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'connectors', 'scope', 'global'),
        jsonb_build_object('name', 'credentials_per_company', 'scope', 'per_company')
      )
    ),
    'Integrações dividem conectores globais e credenciais por empresa.'
  UNION ALL
  SELECT
    'indicacoes',
    'per_company',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'referral_program', 'scope', 'per_company')
      )
    ),
    'Programa de indicações isolado por empresa.'
  UNION ALL
  SELECT
    'parceiros',
    'per_company',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'partners_registry', 'scope', 'per_company'),
        jsonb_build_object('name', 'commissions', 'scope', 'per_company')
      )
    ),
    'Parceiros comissionados por empresa.'
  UNION ALL
  SELECT
    'pos-venda',
    'per_unit',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'support_cases', 'scope', 'per_unit'),
        jsonb_build_object('name', 'satisfaction_surveys', 'scope', 'per_company')
      )
    ),
    'Pós-venda por unidade, pesquisas consolidadas por empresa.'
  UNION ALL
  SELECT
    'sistema',
    'global',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'infrastructure', 'scope', 'global')
      )
    ),
    'Infraestrutura global do sistema.'
)
INSERT INTO public.core_hub_module_tenant_configs (
  module_id,
  org_group_id,
  company_id,
  business_unit_id,
  scope_set_id,
  effective_scope,
  inherit_mode,
  domains_config,
  notes
)
SELECT
  md.module_id,
  g.id,
  NULL,
  NULL,
  sd.id,
  md.scope,
  'default',
  md.domains,
  md.notes
FROM module_defaults md
CROSS JOIN group_ref g
LEFT JOIN scope_default sd ON sd.org_group_id = g.id
ON CONFLICT (module_id, org_group_id) DO UPDATE
  SET effective_scope = EXCLUDED.effective_scope,
      domains_config = EXCLUDED.domains_config,
      inherit_mode = EXCLUDED.inherit_mode,
      scope_set_id = EXCLUDED.scope_set_id,
      notes = EXCLUDED.notes,
      updated_at = now();

-- Triggers -----------------------------------------------------------------

CREATE TRIGGER core_hub_org_groups_updated_at
  BEFORE UPDATE ON public.core_hub_org_groups
  FOR EACH ROW EXECUTE FUNCTION public.core_update_updated_at_column();

CREATE TRIGGER core_hub_companies_updated_at
  BEFORE UPDATE ON public.core_hub_companies
  FOR EACH ROW EXECUTE FUNCTION public.core_update_updated_at_column();

CREATE TRIGGER core_hub_business_units_updated_at
  BEFORE UPDATE ON public.core_hub_business_units
  FOR EACH ROW EXECUTE FUNCTION public.core_update_updated_at_column();

CREATE TRIGGER core_hub_scope_sets_updated_at
  BEFORE UPDATE ON public.core_hub_scope_sets
  FOR EACH ROW EXECUTE FUNCTION public.core_update_updated_at_column();

CREATE TRIGGER core_hub_scope_set_members_updated_at
  BEFORE UPDATE ON public.core_hub_scope_set_members
  FOR EACH ROW EXECUTE FUNCTION public.core_update_updated_at_column();

CREATE TRIGGER core_hub_module_tenant_configs_updated_at
  BEFORE UPDATE ON public.core_hub_module_tenant_configs
  FOR EACH ROW EXECUTE FUNCTION public.core_update_updated_at_column();

CREATE TRIGGER core_hub_module_resource_scopes_updated_at
  BEFORE UPDATE ON public.core_hub_module_resource_scopes
  FOR EACH ROW EXECUTE FUNCTION public.core_update_updated_at_column();

-- Row level security -------------------------------------------------------

ALTER TABLE public.core_hub_org_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.core_hub_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.core_hub_business_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.core_hub_scope_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.core_hub_scope_set_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.core_hub_module_tenant_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.core_hub_module_resource_scopes ENABLE ROW LEVEL SECURITY;

-- Policies for authenticated administrators

CREATE POLICY core_hub_org_groups_admin_manage
  ON public.core_hub_org_groups
  FOR ALL
  TO authenticated
  USING (public.core_hub_is_admin())
  WITH CHECK (public.core_hub_is_admin());

CREATE POLICY core_hub_companies_admin_manage
  ON public.core_hub_companies
  FOR ALL
  TO authenticated
  USING (public.core_hub_is_admin())
  WITH CHECK (public.core_hub_is_admin());

CREATE POLICY core_hub_business_units_admin_manage
  ON public.core_hub_business_units
  FOR ALL
  TO authenticated
  USING (public.core_hub_is_admin())
  WITH CHECK (public.core_hub_is_admin());

CREATE POLICY core_hub_scope_sets_admin_manage
  ON public.core_hub_scope_sets
  FOR ALL
  TO authenticated
  USING (public.core_hub_is_admin())
  WITH CHECK (public.core_hub_is_admin());

CREATE POLICY core_hub_scope_set_members_admin_manage
  ON public.core_hub_scope_set_members
  FOR ALL
  TO authenticated
  USING (public.core_hub_is_admin())
  WITH CHECK (public.core_hub_is_admin());

CREATE POLICY core_hub_module_tenant_configs_admin_manage
  ON public.core_hub_module_tenant_configs
  FOR ALL
  TO authenticated
  USING (public.core_hub_is_admin())
  WITH CHECK (public.core_hub_is_admin());

CREATE POLICY core_hub_module_resource_scopes_admin_manage
  ON public.core_hub_module_resource_scopes
  FOR ALL
  TO authenticated
  USING (public.core_hub_is_admin())
  WITH CHECK (public.core_hub_is_admin());

-- Service role fallback (for backend jobs)

CREATE POLICY core_hub_org_groups_service_manage
  ON public.core_hub_org_groups
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY core_hub_companies_service_manage
  ON public.core_hub_companies
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY core_hub_business_units_service_manage
  ON public.core_hub_business_units
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY core_hub_scope_sets_service_manage
  ON public.core_hub_scope_sets
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY core_hub_scope_set_members_service_manage
  ON public.core_hub_scope_set_members
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY core_hub_module_tenant_configs_service_manage
  ON public.core_hub_module_tenant_configs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY core_hub_module_resource_scopes_service_manage
  ON public.core_hub_module_resource_scopes
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
