
-- ============================================================================
-- DOF Pieces (granular) — Barão das Madeiras
-- Cria tabela de peças individuais lançadas a partir de cada lote DOF,
-- permitindo editar/excluir cada lançamento e recalcular o saldo do lote
-- automaticamente via trigger.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.mod_erp_stock_dof_pieces (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hub_company_id  uuid NOT NULL,
  dof_lote_id     uuid NOT NULL,
  product_id      uuid,
  length          numeric(10,3) NOT NULL CHECK (length > 0),
  width_cm        numeric(10,3),
  thickness_cm    numeric(10,3),
  quantity        integer NOT NULL CHECK (quantity > 0),
  volume_m3       numeric(14,6) NOT NULL CHECK (volume_m3 >= 0),
  notes           text,
  created_by      uuid,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dof_pieces_lote   ON public.mod_erp_stock_dof_pieces(dof_lote_id);
CREATE INDEX IF NOT EXISTS idx_dof_pieces_company ON public.mod_erp_stock_dof_pieces(hub_company_id);
CREATE INDEX IF NOT EXISTS idx_dof_pieces_product ON public.mod_erp_stock_dof_pieces(product_id);

ALTER TABLE public.mod_erp_stock_dof_pieces ENABLE ROW LEVEL SECURITY;

-- Hub isolation (mesmo padrão do mod_erp_stock_dof_lotes)
DROP POLICY IF EXISTS dof_pieces_hub_isolation ON public.mod_erp_stock_dof_pieces;
CREATE POLICY dof_pieces_hub_isolation
  ON public.mod_erp_stock_dof_pieces
  FOR ALL
  USING (
    (hub_company_id IN (SELECT company_id FROM core.core_user_companies WHERE user_id = auth.uid()))
    OR EXISTS (SELECT 1 FROM core.profiles WHERE user_id = auth.uid()
               AND role = ANY (ARRAY['superadmin'::core_user_role, 'admin'::core_user_role]))
  )
  WITH CHECK (
    (hub_company_id IN (SELECT company_id FROM core.core_user_companies WHERE user_id = auth.uid()))
    OR EXISTS (SELECT 1 FROM core.profiles WHERE user_id = auth.uid()
               AND role = ANY (ARRAY['superadmin'::core_user_role, 'admin'::core_user_role]))
  );

-- ============================================================================
-- RPC: recalcula current_quantity do lote DOF a partir das peças
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_recalculate_dof_lote_current_quantity(p_dof_lote_id uuid)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_stock
AS $$
DECLARE
  v_initial numeric;
  v_used    numeric;
  v_new     numeric;
BEGIN
  SELECT initial_quantity INTO v_initial
    FROM mod_stock.dof_lotes WHERE id = p_dof_lote_id;
  IF v_initial IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(SUM(volume_m3), 0) INTO v_used
    FROM public.mod_erp_stock_dof_pieces
    WHERE dof_lote_id = p_dof_lote_id;

  v_new := GREATEST(v_initial - v_used, 0);

  UPDATE mod_stock.dof_lotes
     SET current_quantity = v_new,
         updated_at = now()
   WHERE id = p_dof_lote_id;

  RETURN v_new;
END;
$$;

-- ============================================================================
-- Trigger: garante volume coerente + recalcula lote em insert/update/delete
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_dof_pieces_after_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lote uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_lote := OLD.dof_lote_id;
  ELSE
    v_lote := NEW.dof_lote_id;
  END IF;

  PERFORM public.fn_recalculate_dof_lote_current_quantity(v_lote);

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_dof_pieces_after_change ON public.mod_erp_stock_dof_pieces;
CREATE TRIGGER trg_dof_pieces_after_change
  AFTER INSERT OR UPDATE OR DELETE ON public.mod_erp_stock_dof_pieces
  FOR EACH ROW EXECUTE FUNCTION public.fn_dof_pieces_after_change();

CREATE OR REPLACE FUNCTION public.fn_dof_pieces_compute_volume()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- Se o caller não enviar volume_m3 explicito, calcula a partir das dimensões
  IF NEW.volume_m3 IS NULL OR NEW.volume_m3 = 0 THEN
    NEW.volume_m3 := COALESCE(NEW.length,0)
                   * (COALESCE(NEW.width_cm,0)/100.0)
                   * (COALESCE(NEW.thickness_cm,0)/100.0)
                   * COALESCE(NEW.quantity,0);
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_dof_pieces_compute_volume ON public.mod_erp_stock_dof_pieces;
CREATE TRIGGER trg_dof_pieces_compute_volume
  BEFORE INSERT OR UPDATE ON public.mod_erp_stock_dof_pieces
  FOR EACH ROW EXECUTE FUNCTION public.fn_dof_pieces_compute_volume();
