-- inventory_cycles: ciclo de contagem (snapshot)
CREATE TABLE IF NOT EXISTS public.inventory_cycles (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  hub_company_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'cancelled')),
  opened_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  opened_by uuid references auth.users(id),
  notes text,
  created_at timestamptz DEFAULT now()
);

-- inventory_count_items: itens a serem contados neste ciclo
CREATE TABLE IF NOT EXISTS public.inventory_count_items (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  cycle_id uuid NOT NULL REFERENCES inventory_cycles(id) ON DELETE CASCADE,
  product_id uuid NOT NULL, -- references catalog_items (via view, soft ref)
  hub_company_id uuid NOT NULL,
  expected_quantity numeric NOT NULL DEFAULT 0,
  counted_quantity numeric, -- null = não contado ainda
  variance numeric GENERATED ALWAYS AS (counted_quantity - expected_quantity) STORED,
  updated_at timestamptz,
  updated_by uuid references auth.users(id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_inv_cycles_company ON inventory_cycles(hub_company_id);
CREATE INDEX IF NOT EXISTS idx_inv_cycles_status ON inventory_cycles(status);
CREATE INDEX IF NOT EXISTS idx_inv_items_cycle ON inventory_count_items(cycle_id);
CREATE INDEX IF NOT EXISTS idx_inv_items_product ON inventory_count_items(product_id);

-- RLS
ALTER TABLE inventory_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_count_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage inventory_cycles" ON inventory_cycles
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Users can manage inventory_count_items" ON inventory_count_items
  FOR ALL USING (true) WITH CHECK (true);

-- RPC: Abrir ciclo atomicamente (snapshot)
CREATE OR REPLACE FUNCTION open_inventory_cycle(
  p_company_id uuid,
  p_opened_by uuid
) RETURNS uuid AS $$
DECLARE
  v_cycle_id uuid;
  v_existing_count int;
BEGIN
  -- 1. Verificar se já existe ciclo aberto
  SELECT COUNT(*) INTO v_existing_count
  FROM inventory_cycles
  WHERE hub_company_id = p_company_id AND status = 'open';

  IF v_existing_count > 0 THEN
    RAISE EXCEPTION 'Já existe um ciclo de inventário aberto para esta empresa.';
  END IF;

  -- 2. Criar o ciclo
  INSERT INTO inventory_cycles (hub_company_id, opened_by, status)
  VALUES (p_company_id, p_opened_by, 'open')
  RETURNING id INTO v_cycle_id;

  -- 3. Snapshot: Copiar saldos atuais de stock_balances para inventory_count_items
  -- Captura apenas produtos com saldo > 0 ou movimentação recente (aqui simplificado para saldo > 0)
  -- Nota: stock_balances é uma tabela real, não view.
  INSERT INTO inventory_count_items (cycle_id, product_id, hub_company_id, expected_quantity)
  SELECT 
    v_cycle_id, 
    sb.product_id, 
    sb.hub_company_id, 
    sb.quantity
  FROM stock_balances sb
  WHERE sb.hub_company_id = p_company_id 
    AND sb.quantity > 0;

  RETURN v_cycle_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
