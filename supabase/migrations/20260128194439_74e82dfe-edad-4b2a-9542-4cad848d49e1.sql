-- Fix OS creation for "Orçamentos (Móveis)": quote_id must reference mod_comercial.orcamentos_propostas
-- Current FK points to mod_crm.quotes_legacy, which breaks inserts when quote comes from vw_mod_crm_proposals (mod_comercial.orcamentos_propostas)

ALTER TABLE mod_production.orders
  DROP CONSTRAINT IF EXISTS production_orders_quote_id_fkey;

ALTER TABLE mod_production.orders
  ADD CONSTRAINT production_orders_quote_id_fkey
  FOREIGN KEY (quote_id)
  REFERENCES mod_comercial.orcamentos_propostas(id);
