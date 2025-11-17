-- Adicionar foreign keys faltantes na tabela mod_erp_stock_dof_lotes

-- Foreign key para suppliers
ALTER TABLE mod_erp_stock_dof_lotes
ADD CONSTRAINT fk_dof_lotes_supplier
FOREIGN KEY (supplier_id) 
REFERENCES suppliers(id)
ON DELETE SET NULL;

-- Foreign key para products  
ALTER TABLE mod_erp_stock_dof_lotes
ADD CONSTRAINT fk_dof_lotes_product
FOREIGN KEY (product_id)
REFERENCES products(id)
ON DELETE SET NULL;

-- Foreign key para species_catalog
ALTER TABLE mod_erp_stock_dof_lotes
ADD CONSTRAINT fk_dof_lotes_species
FOREIGN KEY (species_id)
REFERENCES species_catalog(id)
ON DELETE SET NULL;