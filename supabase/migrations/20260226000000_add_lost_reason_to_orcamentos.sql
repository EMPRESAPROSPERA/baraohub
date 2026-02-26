-- Add lost_reason, lost_notes, and lost_at columns to track quotation rejection reasons
ALTER TABLE mod_comercial_orcamentos_propostas
ADD COLUMN IF NOT EXISTS lost_reason TEXT CHECK (lost_reason IN ('price', 'competition', 'deadline', 'quality', 'customer_withdrew', 'other')),
ADD COLUMN IF NOT EXISTS lost_notes TEXT,
ADD COLUMN IF NOT EXISTS lost_at TIMESTAMPTZ;

-- Create index for filtering by lost_reason (useful for analytics)
CREATE INDEX IF NOT EXISTS idx_mod_com_orc_propostas_lost_reason
ON mod_comercial_orcamentos_propostas(lost_reason)
WHERE lost_reason IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_com_orc_propostas_lost_at
ON mod_comercial_orcamentos_propostas(lost_at DESC)
WHERE lost_at IS NOT NULL;

-- Comments
COMMENT ON COLUMN mod_comercial_orcamentos_propostas.lost_reason IS 'Reason for quotation rejection: price, competition, deadline, quality, customer_withdrew, other';
COMMENT ON COLUMN mod_comercial_orcamentos_propostas.lost_notes IS 'Additional notes/details about the rejection reason';
COMMENT ON COLUMN mod_comercial_orcamentos_propostas.lost_at IS 'Timestamp when quotation was marked as lost';
