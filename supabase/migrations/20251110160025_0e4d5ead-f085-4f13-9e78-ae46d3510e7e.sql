-- Adicionar Foreign Key para permitir nested selects
ALTER TABLE mod_comercial_orcamentos_itens
ADD CONSTRAINT fk_mod_comercial_orcamentos_itens_quote_id
FOREIGN KEY (quote_id) 
REFERENCES mod_comercial_orcamentos_propostas(id)
ON DELETE CASCADE;