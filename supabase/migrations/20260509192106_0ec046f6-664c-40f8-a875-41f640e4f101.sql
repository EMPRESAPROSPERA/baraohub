-- 1. Snapshot de Backup
CREATE TABLE mod_finance.chart_of_accounts_backup_20260509 AS 
SELECT * FROM mod_finance.chart_of_accounts;

DO $$ 
DECLARE
    id_moveis UUID := 'f7e8d9c0-1234-5678-9abc-def012345678';
    id_madeiras UUID := 'ca5a72d0-55af-4367-bb99-255b2c43c580';
BEGIN
    -- 2. Garantir constraint UNIQUE no campo code
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chart_of_accounts_code_key') THEN
        ALTER TABLE mod_finance.chart_of_accounts ADD CONSTRAINT chart_of_accounts_code_key UNIQUE (code);
    END IF;

    -- 3. Tabela temporária para o Plano de Contas Unificado Expandido
    CREATE TEMP TABLE stage_coa (
        code TEXT, name TEXT, type TEXT, parent_code TEXT, 
        dre TEXT, cash TEXT, shared BOOLEAN, hub_id UUID
    );

    INSERT INTO stage_coa VALUES
    -- 1. RECEITAS
    ('1', 'RECEITAS OPERACIONAIS', 'receita', NULL, 'Receita Bruta', 'Operacional', true, NULL),
    ('1.1', 'Venda de Mercadorias/Produtos', 'receita', '1', 'Receita Bruta', 'Operacional', true, NULL),
    ('1.1.01', 'Venda de Móveis', 'receita', '1.1', 'Receita Bruta', 'Operacional', false, id_moveis),
    ('1.1.02', 'Venda de Decoração/Acessórios', 'receita', '1.1', 'Receita Bruta', 'Operacional', false, id_moveis),
    ('1.1.03', 'Venda de Colchões', 'receita', '1.1', 'Receita Bruta', 'Operacional', false, id_moveis),
    ('1.1.04', 'Venda de Estofados', 'receita', '1.1', 'Receita Bruta', 'Operacional', false, id_moveis),
    ('1.1.05', 'Venda de Móveis Planejados', 'receita', '1.1', 'Receita Bruta', 'Operacional', false, id_moveis),
    ('1.1.10', 'Venda de Madeira Bruta', 'receita', '1.1', 'Receita Bruta', 'Operacional', false, id_madeiras),
    ('1.1.11', 'Venda de Madeira Beneficiada', 'receita', '1.1', 'Receita Bruta', 'Operacional', false, id_madeiras),
    ('1.1.12', 'Venda de Madeira Tratada/Seca', 'receita', '1.1', 'Receita Bruta', 'Operacional', false, id_madeiras),
    ('1.2', 'Prestação de Serviços', 'receita', '1', 'Receita Bruta', 'Operacional', true, NULL),
    ('1.2.01', 'Serviço de Montagem', 'receita', '1.2', 'Receita Bruta', 'Operacional', false, id_moveis),
    ('1.2.10', 'Serviço de Corte', 'receita', '1.2', 'Receita Bruta', 'Operacional', false, id_madeiras),
    ('1.2.11', 'Serviço de Beneficiamento', 'receita', '1.2', 'Receita Bruta', 'Operacional', false, id_madeiras),
    ('1.2.12', 'Serviço de Secagem/Tratamento', 'receita', '1.2', 'Receita Bruta', 'Operacional', false, id_madeiras),
    ('1.3', 'Outras Receitas Operacionais', 'receita', '1', 'Receita Bruta', 'Operacional', true, NULL),
    ('1.3.01', 'Receita de Frete', 'receita', '1.3', 'Receita Bruta', 'Operacional', true, NULL),
    ('1.4', 'Deduções da Receita', 'receita', '1', 'Deduções', 'Operacional', true, NULL),
    ('1.4.01', 'Impostos sobre Vendas', 'receita', '1.4', 'Deduções', 'Operacional', true, NULL),
    ('1.4.02', 'Devoluções de Vendas', 'receita', '1.4', 'Deduções', 'Operacional', true, NULL),
    ('1.4.03', 'Descontos Concedidos', 'receita', '1.4', 'Deduções', 'Operacional', true, NULL),

    -- 2. CUSTOS
    ('2', 'CUSTOS OPERACIONAIS (CPV/CSV)', 'despesa', NULL, 'Custos', 'Operacional', true, NULL),
    ('2.1', 'Custo de Mercadorias p/ Revenda', 'despesa', '2', 'Custos', 'Operacional', true, NULL),
    ('2.1.01', 'Compra de Móveis p/ Revenda', 'despesa', '2.1', 'Custos', 'Operacional', false, id_moveis),
    ('2.1.10', 'Compra de Madeira p/ Revenda', 'despesa', '2.1', 'Custos', 'Operacional', false, id_madeiras),
    ('2.2', 'Matéria-Prima e Produção', 'despesa', '2', 'Custos', 'Operacional', true, NULL),
    ('2.2.10', 'Compra de Madeira Bruta (Produção)', 'despesa', '2.2', 'Custos', 'Operacional', false, id_madeiras),
    ('2.2.11', 'Extração e Manejo', 'despesa', '2.2', 'Custos', 'Operacional', false, id_madeiras),
    ('2.2.12', 'Insumos de Tratamento/Secagem', 'despesa', '2.2', 'Custos', 'Operacional', false, id_madeiras),
    ('2.3', 'Mão de Obra Direta', 'despesa', '2', 'Custos', 'Operacional', true, NULL),
    ('2.3.01', 'Salários Fábrica / Produção', 'despesa', '2.3', 'Custos', 'Operacional', true, NULL),

    -- 3. DESPESAS OPERACIONAIS
    ('3', 'DESPESAS OPERACIONAIS', 'despesa', NULL, 'Despesas', 'Operacional', true, NULL),
    ('3.1', 'Despesas com Pessoal (Folha)', 'despesa', '3', 'Despesas', 'Operacional', true, NULL),
    ('3.1.01', 'Salários e Ordenados ADM', 'despesa', '3.1', 'Despesas', 'Operacional', true, NULL),
    ('3.1.02', 'Encargos Sociais (INSS/FGTS)', 'despesa', '3.1', 'Despesas', 'Operacional', true, NULL),
    ('3.1.03', 'Benefícios (VR/VT/Saúde)', 'despesa', '3.1', 'Despesas', 'Operacional', true, NULL),
    ('3.1.04', 'Pró-Labore', 'despesa', '3.1', 'Despesas', 'Operacional', true, NULL),
    ('3.2', 'Despesas Administrativas', 'despesa', '3', 'Despesas', 'Operacional', true, NULL),
    ('3.2.01', 'Aluguel e Condomínio', 'despesa', '3.2', 'Despesas', 'Operacional', true, NULL),
    ('3.2.02', 'Energia / Água / Internet', 'despesa', '3.2', 'Despesas', 'Operacional', true, NULL),
    ('3.2.05', 'Honorários Contábeis/Jurídicos', 'despesa', '3.2', 'Despesas', 'Operacional', true, NULL),
    ('3.3', 'Comercial e Marketing', 'despesa', '3', 'Despesas', 'Operacional', true, NULL),
    ('3.3.01', 'Comissões de Vendas', 'despesa', '3.3', 'Despesas', 'Operacional', true, NULL),
    ('3.3.02', 'Publicidade e Propaganda', 'despesa', '3.3', 'Despesas', 'Operacional', true, NULL),
    ('3.4', 'Logística e Fretes', 'despesa', '3', 'Despesas', 'Operacional', true, NULL),
    ('3.4.01', 'Fretes sobre Vendas', 'despesa', '3.4', 'Despesas', 'Operacional', true, NULL),
    ('3.4.02', 'Combustível e Manutenção Frota', 'despesa', '3.4', 'Despesas', 'Operacional', true, NULL),

    -- 4/5/6/10/13. OUTROS
    ('4', 'RESULTADO FINANCEIRO', 'outros', NULL, 'Financeiro', 'Operacional', true, NULL),
    ('4.1', 'Receitas Financeiras', 'receita', '4', 'Financeiro', 'Operacional', true, NULL),
    ('4.2', 'Despesas Financeiras', 'despesa', '4', 'Financeiro', 'Operacional', true, NULL),
    ('5', 'INVESTIMENTOS', 'investimento', NULL, 'Não Operacional', 'Investimento', true, NULL),
    ('5.1', 'Máquinas e Equipamentos', 'investimento', '5', 'Não Operacional', 'Investimento', true, NULL),
    ('5.2', 'Móveis e Utensílios (Ativo)', 'investimento', '5', 'Não Operacional', 'Investimento', true, NULL),
    ('5.3', 'Veículos', 'investimento', '5', 'Não Operacional', 'Investimento', true, NULL),
    ('6', 'EMPRÉSTIMOS E FINANCIAMENTOS', 'outros', NULL, 'Não Operacional', 'Financiamento', true, NULL),
    ('10', 'TRANSFERÊNCIAS', 'transferencia', NULL, 'Outros', 'Transferência', true, NULL),
    ('10.1', 'Transferência entre Contas Próprias', 'transferencia', '10', 'Outros', 'Transferência', true, NULL),
    ('10.2', 'Transferência entre Empresas (Intercompany)', 'transferencia', '10', 'Outros', 'Transferência', true, NULL),
    ('13', 'AJUSTES E OUTROS', 'outros', NULL, 'Outros', 'Outros', true, NULL),
    ('13.5', 'Receita não class.', 'receita', '13', 'Outros', 'Outros', true, NULL),
    ('13.6', 'Despesa não class.', 'despesa', '13', 'Outros', 'Outros', true, NULL);

    -- 4. Upsert das categorias
    INSERT INTO mod_finance.chart_of_accounts (
        code, name, type, dre_group, cashflow_group, is_shared, hub_company_id, is_active
    )
    SELECT code, name, type, dre, cash, shared, hub_id, true
    FROM stage_coa
    ON CONFLICT (code) DO UPDATE SET
        name = EXCLUDED.name,
        type = EXCLUDED.type,
        dre_group = EXCLUDED.dre_group,
        cashflow_group = EXCLUDED.cashflow_group,
        is_shared = EXCLUDED.is_shared,
        hub_company_id = EXCLUDED.hub_company_id,
        is_active = true;

    -- 5. Atualizar parent_id via code
    UPDATE mod_finance.chart_of_accounts t
    SET parent_id = p.id
    FROM stage_coa s
    JOIN mod_finance.chart_of_accounts p ON p.code = s.parent_code
    WHERE t.code = s.code AND s.parent_code IS NOT NULL;

    DROP TABLE stage_coa;
END $$;