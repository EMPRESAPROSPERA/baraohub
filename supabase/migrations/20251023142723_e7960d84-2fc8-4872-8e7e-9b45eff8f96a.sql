-- ============================================================================
-- P0: Cost Profiles & Price Lists - Precificação Inteligente
-- ============================================================================

-- Garantir tabela cost_profiles (pode já existir, usar IF NOT EXISTS)
CREATE TABLE IF NOT EXISTS cost_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id),
  product_id uuid NOT NULL REFERENCES products(id),
  channel text NOT NULL DEFAULT 'balcao',
  purchase_unit text,
  purchase_cost numeric NOT NULL DEFAULT 0,
  freight_cost numeric NOT NULL DEFAULT 0,
  loss_percent numeric NOT NULL DEFAULT 0,
  tax_out_percent numeric NOT NULL DEFAULT 0,
  card_fee_percent numeric NOT NULL DEFAULT 0,
  marketplace_fee_percent numeric NOT NULL DEFAULT 0,
  commission_percent numeric NOT NULL DEFAULT 0,
  logistics_out_cost numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(company_id, product_id, channel)
);

-- Índices para cost_profiles
CREATE INDEX IF NOT EXISTS idx_cost_profiles_company ON cost_profiles(company_id);
CREATE INDEX IF NOT EXISTS idx_cost_profiles_product ON cost_profiles(product_id);

-- RLS para cost_profiles
ALTER TABLE cost_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can access cost_profiles from their company" ON cost_profiles;
CREATE POLICY "Users can access cost_profiles from their company"
  ON cost_profiles FOR ALL
  USING (company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid()));

-- Tabela price_lists
CREATE TABLE IF NOT EXISTS price_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id),
  name text NOT NULL,
  channel text DEFAULT 'balcao',
  rounding_rule text DEFAULT '99/9,90',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_price_lists_company ON price_lists(company_id);

ALTER TABLE price_lists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can access price_lists from their company" ON price_lists;
CREATE POLICY "Users can access price_lists from their company"
  ON price_lists FOR ALL
  USING (company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid()));

-- Tabela price_list_items
CREATE TABLE IF NOT EXISTS price_list_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  price_list_id uuid NOT NULL REFERENCES price_lists(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id),
  sell_unit text NOT NULL DEFAULT 'pc',
  suggested_price numeric NOT NULL DEFAULT 0,
  calc_snapshot jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(price_list_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_price_list_items_list ON price_list_items(price_list_id);
CREATE INDEX IF NOT EXISTS idx_price_list_items_product ON price_list_items(product_id);

ALTER TABLE price_list_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can access price_list_items from their company" ON price_list_items;
CREATE POLICY "Users can access price_list_items from their company"
  ON price_list_items FOR ALL
  USING (price_list_id IN (
    SELECT id FROM price_lists WHERE company_id IN (
      SELECT company_id FROM profiles WHERE user_id = auth.uid()
    )
  ));

-- Função para salvar snapshot em price_list_items
CREATE OR REPLACE FUNCTION fn_save_price_snapshot(
  p_price_list uuid,
  p_product uuid,
  p_sell_unit text,
  p_snapshot jsonb
)
RETURNS uuid AS $$
DECLARE
  v_price numeric;
  v_item_id uuid;
BEGIN
  v_price := COALESCE((p_snapshot->>'price')::numeric, 0);
  
  INSERT INTO price_list_items(
    price_list_id, 
    product_id, 
    sell_unit, 
    suggested_price, 
    calc_snapshot,
    created_at,
    updated_at
  )
  VALUES(
    p_price_list, 
    p_product, 
    p_sell_unit, 
    v_price, 
    p_snapshot,
    now(),
    now()
  )
  ON CONFLICT(price_list_id, product_id) 
  DO UPDATE SET
    suggested_price = EXCLUDED.suggested_price,
    calc_snapshot = EXCLUDED.calc_snapshot,
    sell_unit = EXCLUDED.sell_unit,
    updated_at = now()
  RETURNING id INTO v_item_id;
  
  RETURN v_item_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Função para anexar snapshot a quote_item
CREATE OR REPLACE FUNCTION fn_attach_snapshot_to_quote_item(
  p_quote_item uuid,
  p_snapshot jsonb
)
RETURNS void AS $$
BEGIN
  UPDATE quote_items 
  SET calc_snapshot = p_snapshot,
      updated_at = now()
  WHERE id = p_quote_item;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger para updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_cost_profiles_updated_at ON cost_profiles;
CREATE TRIGGER update_cost_profiles_updated_at
  BEFORE UPDATE ON cost_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_price_lists_updated_at ON price_lists;
CREATE TRIGGER update_price_lists_updated_at
  BEFORE UPDATE ON price_lists
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_price_list_items_updated_at ON price_list_items;
CREATE TRIGGER update_price_list_items_updated_at
  BEFORE UPDATE ON price_list_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();