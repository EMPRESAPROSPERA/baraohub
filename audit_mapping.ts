import { Client } from 'pg';

async function runAudit() {
  const client = new Client({
    host: process.env.PGHOST,
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: process.env.PGDATABASE,
    port: parseInt(process.env.PGPORT || '5432'),
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();

  try {
    // 1. Fetch CoA
    const coaRes = await client.query(`
      SELECT id, code, name, type, dre_group, cashflow_group, hub_company_id, is_shared 
      FROM mod_finance.chart_of_accounts 
      WHERE is_active = true
    `);
    const coa = coaRes.rows;

    // 2. Fetch Unclassified Transactions
    // We look for dre_group IS NULL OR cashflow_group IS NULL OR chart_account_id IS NULL
    const transRes = await client.query(`
      SELECT 
          t.id, 
          t.hub_company_id, 
          t.description, 
          t.amount, 
          t.type, 
          t.date, 
          t.status, 
          t.chart_account_id,
          t.chart_account_name as current_category,
          t.dre_group as current_dre_group,
          t.cashflow_group as current_cashflow_group
      FROM public.vw_mod_finance_transactions t
      WHERE t.dre_group IS NULL OR t.cashflow_group IS NULL OR t.chart_account_id IS NULL
    `);
    const transactions = transRes.rows;

    const companies = {
      'f7e8d9c0-1234-5678-9abc-def012345678': 'Barão dos Móveis',
      'ca5a72d0-55af-4367-bb99-255b2c43c580': 'Barão das Madeiras'
    };

    const suggestions = [];
    const report = {
      totalAnalysed: transactions.length,
      highConfidence: 0,
      mediumConfidence: 0,
      lowConfidence: 0,
      byCategory: {},
      byCompany: {
        'Barão dos Móveis': 0,
        'Barão das Madeiras': 0,
        'Outros': 0
      }
    };

    const findCoAByCode = (code, hub_company_id) => {
      return coa.find(c => c.code === code && (c.is_shared || c.hub_company_id === hub_company_id));
    };

    const findCoAByName = (name, hub_company_id) => {
       return coa.find(c => c.name.toLowerCase().includes(name.toLowerCase()) && (c.is_shared || c.hub_company_id === hub_company_id));
    }

    for (const tx of transactions) {
      const companyName = companies[tx.hub_company_id] || 'Outros';
      report.byCompany[companyName]++;

      let suggested = null;
      let rule = '';
      let confidence = 'baixa';

      const desc = tx.description.toLowerCase();

      // Rule Engine
      if (desc.includes('aluguel') || desc.includes('condomínio')) {
        suggested = findCoAByCode('3.2.01', tx.hub_company_id);
        rule = 'Descrição contém aluguel/condomínio';
        confidence = 'alta';
      } else if (desc.includes('energia') || desc.includes('água') || desc.includes('internet') || desc.includes('saae') || desc.includes('light') || desc.includes('telefonia')) {
        suggested = findCoAByCode('3.2.02', tx.hub_company_id);
        rule = 'Descrição contém utilidades (energia/água/internet)';
        confidence = 'alta';
      } else if (desc.includes('comissão')) {
        suggested = findCoAByCode('3.3.01', tx.hub_company_id);
        rule = 'Descrição contém comissão';
        confidence = 'alta';
      } else if (desc.includes('frete')) {
        suggested = findCoAByCode('3.4.01', tx.hub_company_id);
        rule = 'Descrição contém frete';
        confidence = 'alta';
      } else if (desc.includes('combustível') || desc.includes('gasolina') || desc.includes('diesel')) {
        suggested = findCoAByCode('3.4.02', tx.hub_company_id);
        rule = 'Descrição contém combustível';
        confidence = 'alta';
      } else if (desc.includes('salário') || desc.includes('pagamento funcionário') || desc.includes('folha')) {
        // Simple logic: if Barão dos Móveis and contains "produção" or "fábrica" -> 2.3.01, else 3.1.01
        if (desc.includes('fábrica') || desc.includes('produção') || desc.includes('operário')) {
           suggested = findCoAByCode('2.3.01', tx.hub_company_id);
           rule = 'Pagamento de pessoal (Produção)';
        } else {
           suggested = findCoAByCode('3.1.01', tx.hub_company_id);
           rule = 'Pagamento de pessoal (ADM)';
        }
        confidence = 'média';
      } else if (desc.includes('orçamento') || desc.includes('venda') || desc.includes('pedido') || desc.includes('orc-') || desc.includes('ped-')) {
        if (tx.hub_company_id === 'f7e8d9c0-1234-5678-9abc-def012345678') { // Móveis
          suggested = findCoAByCode('1.1.01', tx.hub_company_id); // Venda de Móveis
        } else {
          suggested = findCoAByCode('1.1.10', tx.hub_company_id); // Venda de Madeira Bruta
        }
        rule = 'Venda/Pedido identificada na descrição';
        confidence = 'média';
      } else if (desc.includes('taxa') || desc.includes('banco') || desc.includes('tarifa') || desc.includes('juros') || desc.includes('iof')) {
        suggested = findCoAByCode('4.2', tx.hub_company_id);
        rule = 'Encargos financeiros/Bancários';
        confidence = 'média';
      } else if (desc.includes('madeira') && tx.type === 'despesa') {
        suggested = findCoAByCode('2.1.01', tx.hub_company_id); // Insumos / Materiais
        rule = 'Compra de madeira identificada';
        confidence = 'média';
      }

      if (suggested) {
        if (confidence === 'alta') report.highConfidence++;
        else if (confidence === 'média') report.mediumConfidence++;
        
        report.byCategory[suggested.name] = (report.byCategory[suggested.name] || 0) + 1;
      } else {
        report.lowConfidence++;
        confidence = 'baixa';
      }

      suggestions.push({
        id: tx.id,
        description: tx.description,
        amount: tx.amount,
        type: tx.type,
        date: tx.date,
        company: companyName,
        current_category: tx.current_category,
        suggested_id: suggested?.id || null,
        suggested_name: suggested?.name || null,
        suggested_code: suggested?.code || null,
        dre_group: suggested?.dre_group || null,
        cashflow_group: suggested?.cashflow_group || null,
        rule,
        confidence
      });
    }

    console.log('--- RELATÓRIO DE AUDITORIA ---');
    console.log(JSON.stringify(report, null, 2));
    
    console.log('\n--- DETALHAMENTO (Top 20 por empresa) ---');
    const moveis = suggestions.filter(s => s.company === 'Barão dos Móveis').slice(0, 20);
    const madeiras = suggestions.filter(s => s.company === 'Barão das Madeiras').slice(0, 20);
    console.log('\nMóveis:', JSON.stringify(moveis, null, 2));
    console.log('\nMadeiras:', JSON.stringify(madeiras, null, 2));

    console.log('\n--- SQL ALTA CONFIANÇA ---');
    const highConfSql = suggestions.filter(s => s.confidence === 'alta').map(s => 
      `UPDATE mod_finance.cash_entries SET chart_account_id = '${s.suggested_id}' WHERE id = '${s.id}'; -- ${s.description}`
    ).join('\n');
    console.log(highConfSql);

    console.log('\n--- SQL MÉDIA CONFIANÇA (COMENTADO) ---');
    const medConfSql = suggestions.filter(s => s.confidence === 'média').map(s => 
      `-- UPDATE mod_finance.cash_entries SET chart_account_id = '${s.suggested_id}' WHERE id = '${s.id}'; -- ${s.description}`
    ).join('\n');
    console.log(medConfSql);

  } finally {
    await client.end();
  }
}

runAudit();
