-- Insert sample customers (only if not exists)
INSERT INTO customers (company_id, name, document, phone, email, address) 
SELECT c.id, 'Maria Silva Santos', '123.456.789-00', '(11) 99999-9999', 'maria@email.com', 'Rua das Flores, 123'
FROM companies c WHERE c.code = 'LOJA'
ON CONFLICT DO NOTHING;

INSERT INTO customers (company_id, name, document, phone, email, address) 
SELECT c.id, 'João Carlos Lima', '987.654.321-00', '(11) 88888-8888', 'joao@email.com', 'Av. Principal, 456'
FROM companies c WHERE c.code = 'LOJA'
ON CONFLICT DO NOTHING;

-- Insert sample suppliers
INSERT INTO suppliers (company_id, name, contact, phone, email, cnpj, rating) 
SELECT c.id, 'Fornecedor MDF Brasil', 'Carlos Santos', '(11) 1111-1111', 'carlos@mdfbrasil.com', '11.222.333/0001-44', 4
FROM companies c WHERE c.code = 'LOJA'
ON CONFLICT DO NOTHING;

INSERT INTO suppliers (company_id, name, contact, phone, email, cnpj, rating) 
SELECT c.id, 'Ferragens Premium', 'Ana Costa', '(11) 2222-2222', 'ana@ferragens.com', '22.333.444/0001-55', 5
FROM companies c WHERE c.code = 'LOJA'
ON CONFLICT DO NOTHING;

-- Insert sample campaigns
INSERT INTO campaigns (company_id, channel, name, budget, status) 
SELECT c.id, 'Google Ads', 'Campanha Black Friday 2024', 5000.00, 'active'
FROM companies c WHERE c.code = 'LOJA'
ON CONFLICT DO NOTHING;

INSERT INTO campaigns (company_id, channel, name, budget, status) 
SELECT c.id, 'Meta Ads', 'Meta - Móveis Planejados', 3000.00, 'active'
FROM companies c WHERE c.code = 'LOJA'
ON CONFLICT DO NOTHING;

-- Insert sample leads
INSERT INTO leads (company_id, name, phone, email, source, status, interest, budget_range, notes) 
SELECT c.id, 'Carlos Mendes', '(11) 4444-4444', 'carlos@email.com', 'Google Ads', 'new', 'Móveis Planejados', 'R$ 10k - R$ 20k', 'Interessado em cozinha planejada'
FROM companies c WHERE c.code = 'LOJA'
ON CONFLICT DO NOTHING;

INSERT INTO leads (company_id, name, phone, email, source, status, interest, budget_range, notes) 
SELECT c.id, 'Fernanda Costa', '(11) 5555-5555', 'fernanda@email.com', 'Meta Ads', 'qualified', 'Móveis de Escritório', 'R$ 5k - R$ 10k', 'Precisa mobiliar escritório novo'
FROM companies c WHERE c.code = 'LOJA'
ON CONFLICT DO NOTHING;

-- Insert sample cash entries
INSERT INTO cash_entries (company_id, date, type, account, amount, description) 
SELECT c.id, CURRENT_DATE, 'in', 'Vendas', 12500.00, 'Venda à vista - Pedido #123'
FROM companies c WHERE c.code = 'LOJA'
ON CONFLICT DO NOTHING;

INSERT INTO cash_entries (company_id, date, type, account, amount, description) 
SELECT c.id, CURRENT_DATE - 1, 'out', 'Fornecedores', -5200.00, 'Compra matéria-prima'
FROM companies c WHERE c.code = 'LOJA'
ON CONFLICT DO NOTHING;

-- Insert sample vehicles
INSERT INTO vehicles (company_id, plate, type, km) 
SELECT c.id, 'ABC-1234', 'Van', 45000
FROM companies c WHERE c.code = 'LOJA'
ON CONFLICT DO NOTHING;

INSERT INTO vehicles (company_id, plate, type, km) 
SELECT c.id, 'DEF-5678', 'Caminhão', 78000
FROM companies c WHERE c.code = 'LOJA'
ON CONFLICT DO NOTHING;