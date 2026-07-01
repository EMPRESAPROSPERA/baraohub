
CREATE OR REPLACE FUNCTION mod_finance.fn_quote_won_to_cash_entry()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = mod_finance, mod_crm, public
AS $$
DECLARE
  v_moveis_company constant uuid := 'f7e8d9c0-1234-5678-9abc-def012345678';
  v_amount numeric;
BEGIN
  -- Guard de escopo: apenas Barão dos Móveis
  IF NEW.hub_company_id IS DISTINCT FROM v_moveis_company THEN
    RETURN NEW;
  END IF;

  -- Só age quando o status é 'won'
  IF NEW.status IS DISTINCT FROM 'won' THEN
    RETURN NEW;
  END IF;

  -- Em UPDATE, evita reprocessar se já era 'won'
  IF TG_OP = 'UPDATE' AND OLD.status = 'won' THEN
    RETURN NEW;
  END IF;

  v_amount := COALESCE(NEW.amount_net, NEW.amount_total, 0);
  IF v_amount <= 0 THEN
    RETURN NEW;
  END IF;

  INSERT INTO mod_finance.cash_entries (
    hub_company_id, date, type, account, amount, status,
    source_ref, description, customer_supplier_id
  ) VALUES (
    NEW.hub_company_id,
    CURRENT_DATE,
    'receita',
    'Venda - Orçamento #' || COALESCE(NEW.quote_number, NEW.id::text),
    v_amount,
    'pendente',
    'quote:' || NEW.id::text,
    'Lançamento automático — orçamento ganho',
    NEW.customer_id
  )
  ON CONFLICT (hub_company_id, source_ref) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_quote_won_to_cash_entry ON mod_crm.mod_crm_quotes;
CREATE TRIGGER trg_quote_won_to_cash_entry
AFTER INSERT OR UPDATE OF status ON mod_crm.mod_crm_quotes
FOR EACH ROW
EXECUTE FUNCTION mod_finance.fn_quote_won_to_cash_entry();

-- Backfill idempotente: orçamentos 'won' de Móveis sem lançamento correspondente
INSERT INTO mod_finance.cash_entries (
  hub_company_id, date, type, account, amount, status,
  source_ref, description, customer_supplier_id
)
SELECT
  q.hub_company_id,
  COALESCE(q.created_at::date, CURRENT_DATE),
  'receita',
  'Venda - Orçamento #' || COALESCE(q.quote_number, q.id::text),
  COALESCE(q.amount_net, q.amount_total),
  'pendente',
  'quote:' || q.id::text,
  'Lançamento automático — orçamento ganho (backfill)',
  q.customer_id
FROM mod_crm.mod_crm_quotes q
WHERE q.hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'
  AND q.status = 'won'
  AND COALESCE(q.amount_net, q.amount_total, 0) > 0
ON CONFLICT (hub_company_id, source_ref) DO NOTHING;
