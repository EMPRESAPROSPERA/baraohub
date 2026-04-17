-- Repoint mod_crm.mod_crm_quote_items.quote_id FK from legacy mod_crm.orcamentos
-- to the active proposals table mod_crm.mod_crm_quotes so item inserts succeed.
ALTER TABLE mod_crm.mod_crm_quote_items
  DROP CONSTRAINT IF EXISTS quote_items_quote_id_fkey;

ALTER TABLE mod_crm.mod_crm_quote_items
  ADD CONSTRAINT mod_crm_quote_items_quote_id_fkey
  FOREIGN KEY (quote_id) REFERENCES mod_crm.mod_crm_quotes(id) ON DELETE CASCADE;