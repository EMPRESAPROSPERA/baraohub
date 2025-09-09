-- Insert sample companies
INSERT INTO companies (id, code, name) VALUES
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', 'LOJA', 'Barão dos Móveis'),
  ('a12b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d', 'MADEREIRA', 'Barão das Madeiras')
ON CONFLICT (id) DO NOTHING;

-- Insert sample customers
INSERT INTO customers (company_id, name, document, phone, email, address) VALUES
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', 'Maria Silva Santos', '123.456.789-00', '(11) 99999-9999', 'maria@email.com', 'Rua das Flores, 123'),
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', 'João Carlos Lima', '987.654.321-00', '(11) 88888-8888', 'joao@email.com', 'Av. Principal, 456'),
  ('a12b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d', 'Construtora ABC Ltda', '12.345.678/0001-90', '(11) 77777-7777', 'contato@abc.com', 'Rua Industrial, 789');

-- Insert sample suppliers
INSERT INTO suppliers (company_id, name, contact, phone, email, cnpj, rating) VALUES
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', 'Fornecedor MDF Brasil', 'Carlos Santos', '(11) 1111-1111', 'carlos@mdfbrasil.com', '11.222.333/0001-44', 4),
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', 'Ferragens Premium', 'Ana Costa', '(11) 2222-2222', 'ana@ferragens.com', '22.333.444/0001-55', 5),
  ('a12b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d', 'Madeiras do Norte', 'Pedro Oliveira', '(11) 3333-3333', 'pedro@madeiras.com', '33.444.555/0001-66', 4);

-- Insert sample products for Loja
INSERT INTO products (company_id, name, sku, category, description, cost, price, stock_quantity, min_stock_quantity, max_stock_quantity) VALUES
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', 'Mesa de Escritório MDF', 'ME001', 'Móveis de Escritório', 'Mesa em MDF com gavetas', 180.00, 320.00, 15, 10, 50),
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', 'Cadeira Ergonômica', 'CE002', 'Móveis de Escritório', 'Cadeira com apoio lombar', 250.00, 450.00, 5, 8, 30),
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', 'Estante Modulada', 'EM003', 'Móveis Planejados', 'Estante com módulos ajustáveis', 420.00, 750.00, 0, 5, 20);

-- Insert sample products for Madereira
INSERT INTO products (company_id, name, sku, category, description, cost, price, stock_quantity, min_stock_quantity, max_stock_quantity) VALUES
  ('a12b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d', 'Tábua de Pinus 20cm', 'TP001', 'Madeira Bruta', 'Tábua de pinus 20x3cm', 12.00, 25.00, 150, 50, 300),
  ('a12b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d', 'Viga de Eucalipto', 'VE002', 'Madeira Tratada', 'Viga tratada 6x12cm', 45.00, 85.00, 80, 30, 150);

-- Insert sample campaigns
INSERT INTO campaigns (company_id, channel, name, budget, status) VALUES
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', 'Google Ads', 'Campanha Black Friday 2024', 5000.00, 'active'),
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', 'Meta Ads', 'Meta - Móveis Planejados', 3000.00, 'active'),
  ('a12b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d', 'Google Ads', 'Madeiras para Construção', 2000.00, 'active');

-- Insert sample ad metrics
INSERT INTO ad_metrics (campaign_id, date, impressions, clicks, spend, conversions, revenue) 
SELECT 
  c.id,
  CURRENT_DATE,
  CASE 
    WHEN c.channel = 'Google Ads' THEN 45000
    WHEN c.channel = 'Meta Ads' THEN 32000
    ELSE 25000
  END as impressions,
  CASE 
    WHEN c.channel = 'Google Ads' THEN 2300
    WHEN c.channel = 'Meta Ads' THEN 1800
    ELSE 1200
  END as clicks,
  CASE 
    WHEN c.channel = 'Google Ads' THEN 3200.00
    WHEN c.channel = 'Meta Ads' THEN 2100.00
    ELSE 1500.00
  END as spend,
  CASE 
    WHEN c.channel = 'Google Ads' THEN 180
    WHEN c.channel = 'Meta Ads' THEN 95
    ELSE 60
  END as conversions,
  CASE 
    WHEN c.channel = 'Google Ads' THEN 25000.00
    WHEN c.channel = 'Meta Ads' THEN 18000.00
    ELSE 12000.00
  END as revenue
FROM campaigns c;

-- Insert sample leads
INSERT INTO leads (company_id, name, phone, email, source, status, interest, budget_range, notes) VALUES
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', 'Carlos Mendes', '(11) 4444-4444', 'carlos@email.com', 'Google Ads', 'new', 'Móveis Planejados', 'R$ 10k - R$ 20k', 'Interessado em cozinha planejada'),
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', 'Fernanda Costa', '(11) 5555-5555', 'fernanda@email.com', 'Meta Ads', 'qualified', 'Móveis de Escritório', 'R$ 5k - R$ 10k', 'Precisa mobiliar escritório novo'),
  ('a12b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d', 'Construtora XYZ', '(11) 6666-6666', 'obra@xyz.com', 'Site', 'proposal', 'Madeiras para Obra', 'R$ 20k+', 'Obra de grande porte');

-- Insert sample cash entries
INSERT INTO cash_entries (company_id, date, type, account, amount, description) VALUES
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', CURRENT_DATE, 'in', 'Vendas', 12500.00, 'Venda à vista - Pedido #123'),
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', CURRENT_DATE - 1, 'out', 'Fornecedores', -5200.00, 'Compra matéria-prima'),
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', CURRENT_DATE - 1, 'out', 'Despesas', -1800.00, 'Aluguel da loja'),
  ('a12b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d', CURRENT_DATE, 'in', 'Vendas', 8500.00, 'Venda madeiras - Cliente ABC'),
  ('a12b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d', CURRENT_DATE - 2, 'out', 'Despesas', -3200.00, 'Transporte e logística');

-- Insert sample vehicles
INSERT INTO vehicles (company_id, plate, type, km) VALUES
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', 'ABC-1234', 'Van', 45000),
  ('f47b4e3a-7d17-4c5a-9c7f-3e8d5c9a2b1e', 'DEF-5678', 'Caminhão', 78000),
  ('a12b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d', 'GHI-9012', 'Caminhão Toco', 65000);