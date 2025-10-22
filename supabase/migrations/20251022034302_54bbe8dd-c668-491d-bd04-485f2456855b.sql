-- =====================================================
-- PRECIFICAÇÃO INTELIGENTE - MÓVEIS & MANUTENÇÃO
-- Barão dos Móveis - Acesso: admin_grupo e superadmin apenas
-- =====================================================

-- 1) Materiais (madeira, ferragens, acabamento, embalagem)
CREATE TABLE IF NOT EXISTS public.furniture_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  code TEXT,
  name TEXT NOT NULL,
  unit TEXT REFERENCES public.units(code) NOT NULL,
  unit_cost NUMERIC NOT NULL,
  category TEXT,
  wastage_percent NUMERIC DEFAULT 0,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(company_id, code)
);

ALTER TABLE public.furniture_materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage furniture_materials for Moveis"
  ON public.furniture_materials FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  );

-- 2) Modelos de móveis
CREATE TABLE IF NOT EXISTS public.furniture_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  code TEXT,
  name TEXT NOT NULL,
  base_unit TEXT REFERENCES public.units(code) DEFAULT 'pc',
  notes TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(company_id, code)
);

ALTER TABLE public.furniture_models ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage furniture_models for Moveis"
  ON public.furniture_models FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  );

-- 3) BOM - Bill of Materials (materiais por modelo)
CREATE TABLE IF NOT EXISTS public.furniture_bom_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  model_id UUID REFERENCES public.furniture_models(id) ON DELETE CASCADE,
  material_id UUID REFERENCES public.furniture_materials(id) ON DELETE CASCADE,
  qty NUMERIC NOT NULL,
  unit TEXT REFERENCES public.units(code) NOT NULL,
  formula TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.furniture_bom_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage furniture_bom_items for Moveis"
  ON public.furniture_bom_items FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  );

-- 4) Centros de trabalho (móveis)
CREATE TABLE IF NOT EXISTS public.furniture_work_centers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  hourly_rate_labor NUMERIC NOT NULL,
  hourly_rate_machine NUMERIC DEFAULT 0,
  oee_efficiency NUMERIC DEFAULT 0.85,
  overhead_mode TEXT DEFAULT 'per_hour',
  overhead_value NUMERIC DEFAULT 0,
  cost_center TEXT DEFAULT 'Producao',
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.furniture_work_centers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage furniture_work_centers for Moveis"
  ON public.furniture_work_centers FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  );

-- 5) Operações de produção
CREATE TABLE IF NOT EXISTS public.furniture_operations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  std_time_min NUMERIC NOT NULL,
  setup_min NUMERIC DEFAULT 0,
  work_center_id UUID REFERENCES public.furniture_work_centers(id),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.furniture_operations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage furniture_operations for Moveis"
  ON public.furniture_operations FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  );

-- 6) Roteiros de produção
CREATE TABLE IF NOT EXISTS public.furniture_routings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  model_id UUID REFERENCES public.furniture_models(id) ON DELETE CASCADE,
  sequence INT NOT NULL,
  operation_id UUID REFERENCES public.furniture_operations(id),
  std_time_min_override NUMERIC,
  setup_min_override NUMERIC,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.furniture_routings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage furniture_routings for Moveis"
  ON public.furniture_routings FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  );

-- 7) Políticas de precificação
CREATE TABLE IF NOT EXISTS public.furniture_pricing_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  model_id UUID REFERENCES public.furniture_models(id) ON DELETE CASCADE,
  logistics_out_cost NUMERIC DEFAULT 0,
  tax_out_percent NUMERIC DEFAULT 0.00,
  card_fee_percent NUMERIC DEFAULT 0.00,
  marketplace_fee_percent NUMERIC DEFAULT 0.00,
  commission_percent NUMERIC DEFAULT 0.00,
  target_margin_percent NUMERIC DEFAULT 0.25,
  min_mc_percent NUMERIC DEFAULT 0.18,
  rounding_rule TEXT DEFAULT '99/9,90',
  channel TEXT DEFAULT 'balcao',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.furniture_pricing_policies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage furniture_pricing_policies for Moveis"
  ON public.furniture_pricing_policies FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  );

-- 8) Catálogo de serviços de manutenção
CREATE TABLE IF NOT EXISTS public.furniture_service_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  code TEXT,
  name TEXT NOT NULL,
  base_unit TEXT REFERENCES public.units(code) DEFAULT 'pc',
  std_time_min NUMERIC NOT NULL,
  material_package_id UUID REFERENCES public.furniture_materials(id),
  material_package_qty NUMERIC DEFAULT 0,
  notes TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(company_id, code)
);

ALTER TABLE public.furniture_service_catalog ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage furniture_service_catalog for Moveis"
  ON public.furniture_service_catalog FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  );

-- 9) Listas de preços (móveis)
CREATE TABLE IF NOT EXISTS public.furniture_price_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  channel TEXT DEFAULT 'balcao',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.furniture_price_lists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage furniture_price_lists for Moveis"
  ON public.furniture_price_lists FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  );

-- 10) Itens de lista de preços
CREATE TABLE IF NOT EXISTS public.furniture_price_list_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  price_list_id UUID REFERENCES public.furniture_price_lists(id) ON DELETE CASCADE,
  model_id UUID REFERENCES public.furniture_models(id) ON DELETE CASCADE,
  sell_unit TEXT REFERENCES public.units(code) DEFAULT 'pc',
  suggested_price NUMERIC,
  calc_snapshot JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.furniture_price_list_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage furniture_price_list_items for Moveis"
  ON public.furniture_price_list_items FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.furniture_price_lists pl
      WHERE pl.id = furniture_price_list_items.price_list_id
      AND pl.company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
      AND public.is_admin_user_v2()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.furniture_price_lists pl
      WHERE pl.id = furniture_price_list_items.price_list_id
      AND pl.company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
      AND public.is_admin_user_v2()
    )
  );

-- Triggers para updated_at
CREATE TRIGGER update_furniture_materials_updated_at BEFORE UPDATE ON public.furniture_materials
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_furniture_models_updated_at BEFORE UPDATE ON public.furniture_models
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_furniture_bom_items_updated_at BEFORE UPDATE ON public.furniture_bom_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_furniture_work_centers_updated_at BEFORE UPDATE ON public.furniture_work_centers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_furniture_operations_updated_at BEFORE UPDATE ON public.furniture_operations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_furniture_routings_updated_at BEFORE UPDATE ON public.furniture_routings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_furniture_pricing_policies_updated_at BEFORE UPDATE ON public.furniture_pricing_policies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_furniture_service_catalog_updated_at BEFORE UPDATE ON public.furniture_service_catalog
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_furniture_price_lists_updated_at BEFORE UPDATE ON public.furniture_price_lists
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_furniture_price_list_items_updated_at BEFORE UPDATE ON public.furniture_price_list_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();