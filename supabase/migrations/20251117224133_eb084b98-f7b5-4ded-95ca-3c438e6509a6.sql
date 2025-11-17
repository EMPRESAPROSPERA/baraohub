-- Corrigir registros de DOF antigos sem hub_company_id
-- Atualizar lotes DOF órfãos para empresa Barão das Madeiras

UPDATE mod_erp_stock_dof_lotes
SET hub_company_id = (
  SELECT id 
  FROM core_hub_companies 
  WHERE code = 'MADEIRAS' 
  LIMIT 1
)
WHERE hub_company_id IS NULL;