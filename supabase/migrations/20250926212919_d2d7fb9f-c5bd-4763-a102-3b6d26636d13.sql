-- Delete suppliers from "Barão dos Móveis" company
DELETE FROM suppliers 
WHERE company_id = (
  SELECT id FROM companies WHERE name = 'Barão dos Móveis'
);