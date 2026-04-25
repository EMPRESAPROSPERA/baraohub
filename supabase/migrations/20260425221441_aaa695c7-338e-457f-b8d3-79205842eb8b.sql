-- Adiciona colunas de rejeição em mod_crm.mod_crm_quotes (necessárias para useRejectQuotation)
ALTER TABLE mod_crm.mod_crm_quotes
  ADD COLUMN IF NOT EXISTS lost_reason TEXT,
  ADD COLUMN IF NOT EXISTS lost_notes TEXT,
  ADD COLUMN IF NOT EXISTS lost_at TIMESTAMPTZ;

-- Limpa o orçamento órfão criado durante teste (total 0.01 sem itens)
DELETE FROM mod_crm.mod_crm_quotes
WHERE id = '36ddf644-271a-4b81-92f5-cd23f9872165'
  AND amount_total = 0.01
  AND NOT EXISTS (
    SELECT 1 FROM mod_crm.mod_crm_quote_items WHERE quote_id = '36ddf644-271a-4b81-92f5-cd23f9872165'
  );