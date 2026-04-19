-- =====================================================
-- 1. SEED MÍNIMO DE WORK_CENTERS (idempotente)
-- =====================================================
DO $$
DECLARE
  v_company RECORD;
  v_centers text[] := ARRAY['Corte', 'Montagem', 'Acabamento', 'Expedição'];
  v_center text;
BEGIN
  FOR v_company IN
    SELECT id FROM core.hub_companies
    WHERE code IN ('MOVEIS', 'MADEIRAS')
       OR trade_name ILIKE '%móveis%'
       OR trade_name ILIKE '%madeiras%'
  LOOP
    FOREACH v_center IN ARRAY v_centers
    LOOP
      INSERT INTO mod_production.work_centers (hub_company_id, name, code, is_active)
      SELECT v_company.id, v_center, UPPER(v_center), true
      WHERE NOT EXISTS (
        SELECT 1 FROM mod_production.work_centers
        WHERE hub_company_id = v_company.id AND name = v_center
      );
    END LOOP;
  END LOOP;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Seed work_centers skipped: %', SQLERRM;
END $$;

-- =====================================================
-- 2. FUNÇÃO REFORÇADA: generate_production_orders_from_quote
-- =====================================================
CREATE OR REPLACE FUNCTION public.generate_production_orders_from_quote(p_quote_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_production, mod_crm, mod_comercial
AS $$
DECLARE
  v_quote RECORD;
  v_item RECORD;
  v_template RECORD;
  v_order_id uuid;
  v_count integer := 0;
  v_step_seq integer;
  v_has_templates boolean;
BEGIN
  -- Buscar orçamento na view unificada
  SELECT * INTO v_quote
  FROM public.vw_mod_crm_proposals
  WHERE id = p_quote_id
  LIMIT 1;

  IF v_quote IS NULL THEN
    RAISE EXCEPTION 'Orçamento % não encontrado', p_quote_id;
  END IF;

  -- Proteção contra duplicidade
  IF EXISTS (
    SELECT 1 FROM mod_production.orders WHERE quote_id = p_quote_id
  ) THEN
    RAISE NOTICE 'OS já existe para orçamento %', p_quote_id;
    RETURN 0;
  END IF;

  -- Iterar pelos itens
  FOR v_item IN
    SELECT * FROM public.vw_mod_crm_quote_items WHERE quote_id = p_quote_id
  LOOP
    -- Criar a OS
    INSERT INTO mod_production.orders (
      hub_company_id, quote_id, quote_item_id, product_name,
      quantity, status, created_at
    ) VALUES (
      v_quote.hub_company_id, p_quote_id, v_item.id,
      COALESCE(v_item.product_name, v_item.description, 'Item'),
      COALESCE(v_item.quantity, 1), 'pending', now()
    ) RETURNING id INTO v_order_id;

    v_count := v_count + 1;

    -- Verificar se há templates
    SELECT EXISTS (
      SELECT 1 FROM mod_production.step_templates
      WHERE hub_company_id = v_quote.hub_company_id AND is_active = true
    ) INTO v_has_templates;

    IF v_has_templates THEN
      -- Popular etapas a partir dos templates
      v_step_seq := 0;
      FOR v_template IN
        SELECT * FROM mod_production.step_templates
        WHERE hub_company_id = v_quote.hub_company_id AND is_active = true
        ORDER BY sequence NULLS LAST, name
      LOOP
        v_step_seq := v_step_seq + 1;
        INSERT INTO mod_production.order_steps (
          order_id, name, sequence, status, work_center_id, created_at
        ) VALUES (
          v_order_id, v_template.name, v_step_seq, 'pending',
          v_template.work_center_id, now()
        );
      END LOOP;
    ELSE
      -- Fallback: etapa genérica
      INSERT INTO mod_production.order_steps (
        order_id, name, sequence, status, created_at
      ) VALUES (v_order_id, 'Produção', 1, 'pending', now());
    END IF;
  END LOOP;

  RETURN v_count;
END;
$$;

-- =====================================================
-- 3. TRIGGER AUTOMÁTICO: gerar OS na mudança de status
-- =====================================================
CREATE OR REPLACE FUNCTION public.trg_auto_generate_production_orders()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  IF NEW.status IN ('won', 'approved', 'em_producao')
     AND (OLD.status IS NULL OR OLD.status NOT IN ('won', 'approved', 'em_producao')) THEN
    BEGIN
      v_count := public.generate_production_orders_from_quote(NEW.id);
      RAISE NOTICE 'Auto-generated % OS for quote %', v_count, NEW.id;
    EXCEPTION WHEN OTHERS THEN
      BEGIN
        INSERT INTO public.audit_logs (
          user_id, hub_company_id, module, table_name, record_id, action, new_values
        ) VALUES (
          auth.uid(),
          (to_jsonb(NEW) ->> 'hub_company_id')::uuid,
          TG_TABLE_SCHEMA, TG_TABLE_NAME, NEW.id::text,
          'AUTO_GENERATE_OS_FAILED',
          jsonb_build_object('error', SQLERRM, 'quote_id', NEW.id)
        );
      EXCEPTION WHEN OTHERS THEN NULL;
      END;
    END;
  END IF;
  RETURN NEW;
END;
$$;

-- Trigger em mod_comercial.orcamentos_propostas (Móveis)
DROP TRIGGER IF EXISTS trg_auto_gen_os_comercial ON mod_comercial.orcamentos_propostas;
CREATE TRIGGER trg_auto_gen_os_comercial
  AFTER UPDATE OF status ON mod_comercial.orcamentos_propostas
  FOR EACH ROW
  WHEN (NEW.status IS DISTINCT FROM OLD.status)
  EXECUTE FUNCTION public.trg_auto_generate_production_orders();

-- Trigger em mod_crm.mod_crm_quotes (Madeiras)
DROP TRIGGER IF EXISTS trg_auto_gen_os_crm ON mod_crm.mod_crm_quotes;
CREATE TRIGGER trg_auto_gen_os_crm
  AFTER UPDATE OF status ON mod_crm.mod_crm_quotes
  FOR EACH ROW
  WHEN (NEW.status IS DISTINCT FROM OLD.status)
  EXECUTE FUNCTION public.trg_auto_generate_production_orders();