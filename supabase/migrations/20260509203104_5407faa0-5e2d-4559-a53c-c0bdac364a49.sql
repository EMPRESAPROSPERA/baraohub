-- 1. Criar a tabela de backup com segurança
CREATE TABLE IF NOT EXISTS mod_finance.cash_entries_backup_classificacao_20260509 (
    id UUID PRIMARY KEY,
    hub_company_id UUID,
    company_name TEXT,
    description TEXT,
    amount NUMERIC,
    type TEXT,
    date DATE,
    status TEXT,
    current_chart_account_id UUID,
    suggested_chart_account_id UUID,
    rule_used TEXT,
    confidence TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Inserir snapshot dos lançamentos de Alta Confiança
WITH MappingRules AS (
    SELECT 'TARIFAS' as keyword, '7f7cf796-643b-4738-829b-5c1fd5b1faa4'::uuid as category_id, 'Tarifas Bancárias' as rule_name UNION ALL
    SELECT 'TAR BANC' as keyword, '7f7cf796-643b-4738-829b-5c1fd5b1faa4'::uuid as category_id, 'Tarifas Bancárias' as rule_name UNION ALL
    SELECT 'JUROS' as keyword, '66fc6245-5af4-4f83-92dc-8cf890ebf1dd'::uuid as category_id, 'Juros e Multas' as rule_name UNION ALL
    SELECT 'MULTA' as keyword, '66fc6245-5af4-4f83-92dc-8cf890ebf1dd'::uuid as category_id, 'Juros e Multas' as rule_name UNION ALL
    SELECT 'VENDA' as keyword, 'd99a5624-e3fa-4ae8-aa81-05a22f17e1c2'::uuid as category_id, 'Receita de Vendas' as rule_name UNION ALL
    SELECT 'BARAO DOS MOVEIS' as keyword, '65697641-ef01-4e48-8c2a-3af240b006a2'::uuid as category_id, 'Móveis e Madeiras' as rule_name UNION ALL
    SELECT 'BARÃO DOS MÓVEIS' as keyword, '65697641-ef01-4e48-8c2a-3af240b006a2'::uuid as category_id, 'Móveis e Madeiras' as rule_name
),
TargetTransactions AS (
    SELECT 
        ce.*,
        ca.dre_group,
        ca.cashflow_group
    FROM mod_finance.cash_entries ce
    LEFT JOIN mod_finance.chart_of_accounts ca ON ce.chart_account_id = ca.id
    WHERE 
        ce.chart_account_id IS NULL 
        OR ca.dre_group IS NULL 
        OR ca.cashflow_group IS NULL
),
ValidatedMapping AS (
    SELECT 
        t.id,
        t.hub_company_id,
        COALESCE(comp.trade_name, comp.legal_name) as company_name,
        t.description,
        t.amount,
        t.type,
        t.date,
        t.status,
        t.chart_account_id as current_chart_account_id,
        mr.category_id as suggested_chart_account_id,
        mr.rule_name as rule_used,
        'alta' as confidence,
        ROW_NUMBER() OVER(PARTITION BY t.id ORDER BY length(mr.keyword) DESC) as rn
    FROM TargetTransactions t
    JOIN MappingRules mr ON t.description ILIKE '%' || mr.keyword || '%'
    LEFT JOIN public.vw_core_hub_companies comp ON t.hub_company_id = comp.id
    JOIN mod_finance.chart_of_accounts sca ON mr.category_id = sca.id
    WHERE 
        (sca.is_shared = true OR sca.hub_company_id = t.hub_company_id)
)
INSERT INTO mod_finance.cash_entries_backup_classificacao_20260509 (
    id, hub_company_id, company_name, description, amount, type, date, status, 
    current_chart_account_id, suggested_chart_account_id, rule_used, confidence
)
SELECT 
    id, hub_company_id, company_name, description, amount, type, date, status, 
    current_chart_account_id, suggested_chart_account_id, rule_used, confidence
FROM ValidatedMapping
WHERE rn = 1
ON CONFLICT (id) DO NOTHING;
