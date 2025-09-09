-- Insert sample data for existing companies

-- First, get company IDs
DO $$
DECLARE
    loja_id UUID;
    madereira_id UUID;
BEGIN
    -- Get company IDs
    SELECT id INTO loja_id FROM companies WHERE code = 'LOJA' LIMIT 1;
    SELECT id INTO madereira_id FROM companies WHERE code = 'MADEREIRA' LIMIT 1;

    -- Insert sample customers if they don't exist
    IF loja_id IS NOT NULL THEN
        INSERT INTO customers (company_id, name, document, phone, email, address) 
        VALUES 
            (loja_id, 'Maria Silva Santos', '123.456.789-00', '(11) 99999-9999', 'maria@email.com', 'Rua das Flores, 123'),
            (loja_id, 'João Carlos Lima', '987.654.321-00', '(11) 88888-8888', 'joao@email.com', 'Av. Principal, 456')
        ON CONFLICT DO NOTHING;

        -- Insert sample suppliers
        INSERT INTO suppliers (company_id, name, contact_person, phone, email, cnpj) 
        VALUES 
            (loja_id, 'Fornecedor MDF Brasil', 'Carlos Santos', '(11) 1111-1111', 'carlos@mdfbrasil.com', '11.222.333/0001-44'),
            (loja_id, 'Ferragens Premium', 'Ana Costa', '(11) 2222-2222', 'ana@ferragens.com', '22.333.444/0001-55')
        ON CONFLICT DO NOTHING;

        -- Insert sample campaigns
        INSERT INTO campaigns (company_id, channel, name, budget, status) 
        VALUES 
            (loja_id, 'Google Ads', 'Campanha Black Friday 2024', 5000.00, 'active'),
            (loja_id, 'Meta Ads', 'Meta - Móveis Planejados', 3000.00, 'active')
        ON CONFLICT DO NOTHING;

        -- Insert sample leads
        INSERT INTO leads (company_id, name, phone, email, source, status, interest, budget_range, notes) 
        VALUES 
            (loja_id, 'Carlos Mendes', '(11) 4444-4444', 'carlos@email.com', 'Google Ads', 'new', 'Móveis Planejados', 'R$ 10k - R$ 20k', 'Interessado em cozinha planejada'),
            (loja_id, 'Fernanda Costa', '(11) 5555-5555', 'fernanda@email.com', 'Meta Ads', 'qualified', 'Móveis de Escritório', 'R$ 5k - R$ 10k', 'Precisa mobiliar escritório novo')
        ON CONFLICT DO NOTHING;

        -- Insert sample cash entries
        INSERT INTO cash_entries (company_id, date, type, account, amount, description) 
        VALUES 
            (loja_id, CURRENT_DATE, 'in', 'Vendas', 12500.00, 'Venda à vista - Pedido #123'),
            (loja_id, CURRENT_DATE - 1, 'out', 'Fornecedores', -5200.00, 'Compra matéria-prima'),
            (loja_id, CURRENT_DATE - 1, 'out', 'Despesas', -1800.00, 'Aluguel da loja')
        ON CONFLICT DO NOTHING;

        -- Insert sample vehicles
        INSERT INTO vehicles (company_id, plate, type, km) 
        VALUES 
            (loja_id, 'ABC-1234', 'Van', 45000),
            (loja_id, 'DEF-5678', 'Caminhão', 78000)
        ON CONFLICT DO NOTHING;
    END IF;

END $$;