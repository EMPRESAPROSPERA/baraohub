-- Add quotation_number_seq column to track sequential number per company
-- Format: ORC-{YYYY}-{NNNN} (e.g., ORC-2026-0042)

ALTER TABLE mod_comercial_orcamentos_propostas
ADD COLUMN IF NOT EXISTS quotation_number_seq INTEGER,
ADD COLUMN IF NOT EXISTS quotation_number_generated_at TIMESTAMPTZ;

-- Create index for querying max sequence number per company
CREATE INDEX IF NOT EXISTS idx_mod_com_orc_quotation_number_seq
ON mod_comercial_orcamentos_propostas(hub_company_id, quotation_number_seq DESC)
WHERE quotation_number_seq IS NOT NULL;

-- RPC Function to generate next quotation number with locking
CREATE OR REPLACE FUNCTION fn_generate_next_quotation_number(
  p_hub_company_id UUID,
  p_year INTEGER DEFAULT NULL
) RETURNS TEXT AS $$
DECLARE
  v_year INTEGER;
  v_next_seq INTEGER;
  v_quotation_number TEXT;
  v_current_date DATE;
BEGIN
  v_current_date := CURRENT_DATE;
  v_year := COALESCE(p_year, EXTRACT(YEAR FROM v_current_date)::INTEGER);

  -- Get next sequence number with row-level lock to prevent race conditions
  SELECT COALESCE(MAX(quotation_number_seq), 0) + 1
  INTO v_next_seq
  FROM mod_comercial_orcamentos_propostas
  WHERE hub_company_id = p_hub_company_id
    AND EXTRACT(YEAR FROM quotation_number_generated_at)::INTEGER = v_year
  FOR UPDATE;

  -- Format: ORC-{YYYY}-{NNNN}
  v_quotation_number := FORMAT(
    'ORC-%s-%s',
    v_year,
    LPAD(v_next_seq::TEXT, 4, '0')
  );

  RETURN v_quotation_number;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION fn_generate_next_quotation_number IS 'Generate next sequential quotation number for a company and year (e.g., ORC-2026-0042)';

-- Comments
COMMENT ON COLUMN mod_comercial_orcamentos_propostas.quotation_number_seq IS 'Sequential number component (e.g., 42 in ORC-2026-0042)';
COMMENT ON COLUMN mod_comercial_orcamentos_propostas.quotation_number_generated_at IS 'Timestamp when quotation_number was generated (imutable)';
