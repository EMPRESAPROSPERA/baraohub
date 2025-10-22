-- =====================================================
-- PRECIFICAÇÃO INTELIGENTE - BARÃO DAS MADEIRAS
-- Acesso: admin_grupo e superadmin apenas
-- =====================================================

-- 1) Tabela de unidades (global, sem company_id)
CREATE TABLE IF NOT EXISTS public.units (
  code TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Seed unidades
INSERT INTO public.units (code, label) VALUES
  ('m3', 'Metro cúbico'),
  ('m2', 'Metro quadrado'),
  ('ml', 'Metro linear'),
  ('pc', 'Peça')
ON CONFLICT (code) DO NOTHING;

-- RLS para units (somente leitura para autenticados)
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view units"
  ON public.units FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Only admins can manage units"
  ON public.units FOR ALL
  TO authenticated
  USING (public.is_admin_user_v2())
  WITH CHECK (public.is_admin_user_v2());

-- 2) Espécies de madeira
CREATE TABLE IF NOT EXISTS public.species (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  active BOOLEAN DEFAULT true,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(company_id, name)
);

ALTER TABLE public.species ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage species for Madeiras"
  ON public.species FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  );

-- 3) Grades de qualidade
CREATE TABLE IF NOT EXISTS public.grades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.grades ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage grades for Madeiras"
  ON public.grades FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  );

-- 4) Produtos para precificação
CREATE TABLE IF NOT EXISTS public.pricing_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  code TEXT,
  name TEXT NOT NULL,
  species_id UUID REFERENCES public.species(id),
  grade_id UUID REFERENCES public.grades(id),
  thickness_mm NUMERIC,
  width_mm NUMERIC,
  coverage_width_mm NUMERIC,
  length_m NUMERIC,
  base_unit TEXT REFERENCES public.units(code) DEFAULT 'm3',
  use_coverage_width BOOLEAN DEFAULT true,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(company_id, code)
);

ALTER TABLE public.pricing_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage pricing_products for Madeiras"
  ON public.pricing_products FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  );

-- 5) Conversões entre unidades
CREATE TABLE IF NOT EXISTS public.unit_conversions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.pricing_products(id) ON DELETE CASCADE,
  from_unit TEXT REFERENCES public.units(code) NOT NULL,
  to_unit TEXT REFERENCES public.units(code) NOT NULL,
  formula TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.unit_conversions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage unit_conversions for Madeiras"
  ON public.unit_conversions FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  );

-- Seed conversão padrão
INSERT INTO public.unit_conversions (company_id, from_unit, to_unit, formula, notes)
VALUES (
  'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid,
  'm2',
  'm3',
  'm3 = m2 * (thickness_mm/1000)',
  'Deck/forro: área × espessura'
)
ON CONFLICT DO NOTHING;

-- 6) Perfis de custo
CREATE TABLE IF NOT EXISTS public.cost_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.pricing_products(id) ON DELETE CASCADE,
  purchase_unit TEXT REFERENCES public.units(code) NOT NULL,
  purchase_cost NUMERIC NOT NULL,
  freight_cost NUMERIC DEFAULT 0,
  loss_percent NUMERIC DEFAULT 0,
  logistics_out_cost NUMERIC DEFAULT 0,
  tax_out_percent NUMERIC DEFAULT 0,
  card_fee_percent NUMERIC DEFAULT 0,
  marketplace_fee_percent NUMERIC DEFAULT 0,
  commission_percent NUMERIC DEFAULT 0,
  channel TEXT DEFAULT 'balcao',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.cost_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage cost_profiles for Madeiras"
  ON public.cost_profiles FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  );

-- 7) Centros de trabalho
CREATE TABLE IF NOT EXISTS public.work_centers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT CHECK (type IN ('labor', 'machine')),
  hourly_rate NUMERIC NOT NULL,
  oee_efficiency NUMERIC DEFAULT 0.85,
  cost_center TEXT DEFAULT 'Producao',
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.work_centers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage work_centers for Madeiras"
  ON public.work_centers FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  );

-- 8) Operações
CREATE TABLE IF NOT EXISTS public.operations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  base_unit TEXT REFERENCES public.units(code) NOT NULL,
  std_time_min_per_base NUMERIC NOT NULL,
  setup_min NUMERIC DEFAULT 0,
  labor_center_id UUID REFERENCES public.work_centers(id),
  machine_center_id UUID REFERENCES public.work_centers(id),
  overhead_mode TEXT DEFAULT 'none',
  overhead_value NUMERIC DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.operations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage operations for Madeiras"
  ON public.operations FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  );

-- Seed operações padrão
INSERT INTO public.operations (company_id, name, base_unit, std_time_min_per_base, setup_min, overhead_mode, overhead_value)
VALUES 
  ('ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid, 'Aparelhar', 'm3', 18, 10, 'percent_of_labor', 0.15),
  ('ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid, 'Lixar', 'm2', 3, 5, 'per_hour', 30)
ON CONFLICT DO NOTHING;

-- 9) Roteiros de produção
CREATE TABLE IF NOT EXISTS public.routings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.pricing_products(id) ON DELETE CASCADE,
  sequence INT NOT NULL,
  operation_id UUID REFERENCES public.operations(id),
  base_override TEXT REFERENCES public.units(code),
  time_min_per_base_override NUMERIC,
  setup_min_override NUMERIC,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.routings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage routings for Madeiras"
  ON public.routings FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  );

-- 10) Políticas de processo
CREATE TABLE IF NOT EXISTS public.process_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.pricing_products(id) ON DELETE CASCADE,
  mode TEXT DEFAULT 'cost_hour',
  percent_fallback NUMERIC DEFAULT 0.12,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.process_policies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage process_policies for Madeiras"
  ON public.process_policies FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  );

-- 11) Listas de preços
CREATE TABLE IF NOT EXISTS public.price_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  channel TEXT DEFAULT 'balcao',
  rounding_rule TEXT DEFAULT '99/9,90',
  min_mc_percent NUMERIC DEFAULT 0.18,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.price_lists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage price_lists for Madeiras"
  ON public.price_lists FOR ALL
  TO authenticated
  USING (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  )
  WITH CHECK (
    public.is_admin_user_v2() 
    AND company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  );

-- 12) Itens de lista de preços
CREATE TABLE IF NOT EXISTS public.price_list_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  price_list_id UUID REFERENCES public.price_lists(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.pricing_products(id) ON DELETE CASCADE,
  sell_unit TEXT REFERENCES public.units(code) NOT NULL,
  target_margin_percent NUMERIC DEFAULT 0.25,
  suggested_price NUMERIC,
  calc_snapshot JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.price_list_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can manage price_list_items for Madeiras"
  ON public.price_list_items FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.price_lists pl
      WHERE pl.id = price_list_items.price_list_id
      AND pl.company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
      AND public.is_admin_user_v2()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.price_lists pl
      WHERE pl.id = price_list_items.price_list_id
      AND pl.company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
      AND public.is_admin_user_v2()
    )
  );

-- Triggers para updated_at
CREATE TRIGGER update_species_updated_at BEFORE UPDATE ON public.species
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_grades_updated_at BEFORE UPDATE ON public.grades
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_pricing_products_updated_at BEFORE UPDATE ON public.pricing_products
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_unit_conversions_updated_at BEFORE UPDATE ON public.unit_conversions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_cost_profiles_updated_at BEFORE UPDATE ON public.cost_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_work_centers_updated_at BEFORE UPDATE ON public.work_centers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_operations_updated_at BEFORE UPDATE ON public.operations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_routings_updated_at BEFORE UPDATE ON public.routings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_process_policies_updated_at BEFORE UPDATE ON public.process_policies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_price_lists_updated_at BEFORE UPDATE ON public.price_lists
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_price_list_items_updated_at BEFORE UPDATE ON public.price_list_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_units_updated_at BEFORE UPDATE ON public.units
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();