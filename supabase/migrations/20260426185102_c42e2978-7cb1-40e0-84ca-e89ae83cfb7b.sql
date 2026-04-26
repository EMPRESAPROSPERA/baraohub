-- Restore fn_generate_next_quotation_number based on current schema (mod_crm.mod_crm_quotes.quote_number)
-- Format: ORC-{YYYY}-{NNNN}

CREATE OR REPLACE FUNCTION public.fn_generate_next_quotation_number(
  p_hub_company_id UUID,
  p_year INTEGER DEFAULT NULL
) RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_crm
AS $$
DECLARE
  v_year INTEGER;
  v_prefix TEXT;
  v_next_seq INTEGER;
  v_quotation_number TEXT;
BEGIN
  v_year := COALESCE(p_year, EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER);
  v_prefix := 'ORC-' || v_year::TEXT || '-';

  -- Calculate next sequential number based on existing quote_number values for this company/year
  SELECT COALESCE(
           MAX(
             NULLIF(
               regexp_replace(substring(quote_number FROM length(v_prefix) + 1), '\D', '', 'g'),
               ''
             )::INTEGER
           ),
           0
         ) + 1
    INTO v_next_seq
    FROM mod_crm.mod_crm_quotes
   WHERE hub_company_id = p_hub_company_id
     AND quote_number LIKE v_prefix || '%';

  v_quotation_number := v_prefix || LPAD(v_next_seq::TEXT, 4, '0');

  RETURN v_quotation_number;
END;
$$;

-- Compatibility overload: single-argument signature (matches client call shape)
CREATE OR REPLACE FUNCTION public.fn_generate_next_quotation_number(
  p_hub_company_id UUID
) RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.fn_generate_next_quotation_number(p_hub_company_id, NULL::INTEGER);
$$;

GRANT EXECUTE ON FUNCTION public.fn_generate_next_quotation_number(UUID, INTEGER) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.fn_generate_next_quotation_number(UUID) TO anon, authenticated, service_role;

COMMENT ON FUNCTION public.fn_generate_next_quotation_number(UUID, INTEGER) IS 'Gera próximo número sequencial de orçamento (ORC-YYYY-0001) por empresa/ano, baseado em mod_crm.mod_crm_quotes.quote_number';
COMMENT ON FUNCTION public.fn_generate_next_quotation_number(UUID) IS 'Overload compatível: chama fn_generate_next_quotation_number(p_hub_company_id, NULL)';