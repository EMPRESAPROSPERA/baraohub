-- Apagar registros que causariam conflito antes de mover os dados
-- e depois apagar a empresa "Barão das Madeiras - Loja"

-- Primeiro, apagar métricas que causariam conflito de chave única
DELETE FROM dashboard_metrics 
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

-- Mover usuários
UPDATE core_profiles 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

-- Mover fornecedores
UPDATE suppliers 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

-- Mover outros dados (exceto dashboard_metrics que já foi apagado)
UPDATE products 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE orders 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE campaigns 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE leads 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE marketing_campaigns 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE customers 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE deliveries 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE vehicles 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE candidates 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE interviews 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE purchase_orders 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE production_orders 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE sales 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE cash_entries 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE customer_interactions 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE employee_time_tracking 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE monthly_targets 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE quotes 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

UPDATE notifications 
SET company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
WHERE company_id = '61bda08e-30cf-45f4-bce2-7484f655bf30';

-- Apagar a empresa "Barão das Madeiras - Loja"
DELETE FROM companies 
WHERE id = '61bda08e-30cf-45f4-bce2-7484f655bf30';