
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

const MADEIRAS_COMPANY_ID = 'ca5a72d0-55af-4367-bb99-255b2c43c580';
const MOVEIS_COMPANY_ID = 'f7e8d9c0-1234-5678-9abc-def012345678';
const CUSTOMER_ID = '53a01d24-cf7f-4d53-ae46-b86cdb8f572c'; // Mario Augusto

async function runTest() {
  console.log('--- INICIANDO TESTE CONTROLADO: INTEGRAÇÃO VENDAS -> PRODUÇÃO (MADEIRAS) ---');
  
  const report: any = {
    steps: [],
    results: {}
  };

  try {
    // 1. Criar Orçamento de Teste
    console.log('Passo 1: Criando orçamento de teste...');
    const quoteNumber = `TEST-MADEIRA-${Date.now().toString(36).toUpperCase()}`;
    
    // Usando a view updatable vw_mod_crm_proposals
    const { data: quote, error: quoteError } = await supabase
      .from('vw_mod_crm_proposals')
      .insert({
        hub_company_id: MADEIRAS_COMPANY_ID,
        customer_id: CUSTOMER_ID,
        quote_number: quoteNumber,
        status: 'draft',
        amount_total: 1500.00,
        amount_net: 1500.00,
        quote_type: 'wood'
      })
      .select()
      .single();

    if (quoteError) throw quoteError;
    console.log(`Orçamento criado: ${quote.id} (${quote.quote_number})`);
    
    // Criar item usando vw_mod_crm_quote_items
    const { error: itemError } = await supabase
      .from('vw_mod_crm_quote_items')
      .insert({
        quote_id: quote.id,
        product_name: 'TABUA DE TESTE 3M',
        product_code: 'WOOD-TEST-01',
        quantity: 10,
        unit: 'M3',
        unit_price: 150.00,
        total_price: 1500.00,
        description: JSON.stringify({ measurement: '3000 x 200 x 25', essence: 'Angelim' })
      });

    if (itemError) throw itemError;
    console.log('Item de orçamento criado.');

    report.quote = {
      id: quote.id,
      number: quote.quote_number,
      status_before: 'draft',
      items_count: 1
    };

    // 2. Aprovar Orçamento (Simulando convertToOrderMutation)
    console.log('Passo 2: Aprovando orçamento...');
    
    // Update status to 'won'
    const { error: updateError } = await supabase
      .from('vw_mod_crm_proposals')
      .update({
        status: 'won',
        converted_at: new Date().toISOString()
      })
      .eq('id', quote.id);

    if (updateError) throw updateError;
    
    // Call RPC generate_production_order_v2_from_quote
    console.log('Chamando RPC generate_production_order_v2_from_quote...');
    const { data: orderId, error: rpcError } = await supabase.rpc(
      'generate_production_order_v2_from_quote',
      { p_quote_id: quote.id }
    );

    if (rpcError) {
      console.warn('Erro na RPC v2, tentando v1:', rpcError.message);
      const { data: orderIdV1, error: rpcErrorV1 } = await supabase.rpc(
        'generate_production_orders_from_quote',
        { p_quote_id: quote.id }
      );
      if (rpcErrorV1) throw rpcErrorV1;
    }

    // Create Financial Entry (usando vw_mod_finance_transactions)
    console.log('Criando lançamento financeiro...');
    const { data: finance, error: financeError } = await supabase
      .from('vw_mod_finance_transactions')
      .insert({
        hub_company_id: MADEIRAS_COMPANY_ID,
        customer_supplier_id: CUSTOMER_ID,
        amount: 1500.00,
        type: 'receita',
        status: 'pendente',
        source_ref: quote.id,
        description: `Venda Madeiras - Teste Integração ${quote.quote_number}`,
        date: new Date().toISOString().split('T')[0]
      })
      .select()
      .single();

    if (financeError) throw financeError;

    report.approval = {
      status_after: 'won',
      timestamp: new Date().toISOString()
    };

    // 3. Validar OS
    console.log('Passo 3: Validando OS criada...');
    const { data: os, error: osError } = await supabase
      .from('vw_mod_production_orders')
      .select('*')
      .eq('mod_quote_id', quote.id)
      .single();

    if (osError) throw osError;
    
    report.os = {
      id: os.id,
      hub_company_id: os.hub_company_id,
      mod_quote_id: os.mod_quote_id,
      status: os.status,
      customer_id: os.customer_id
    };

    // 4. Validar Financeiro
    console.log('Passo 4: Validando financeiro...');
    report.finance = {
      id: finance.id,
      description: finance.description,
      amount: finance.amount,
      status: finance.status,
      source_ref: finance.source_ref
    };

    // 5. Testar Idempotência
    console.log('Passo 5: Testando idempotência...');
    // Tentando chamar a RPC novamente para o mesmo ID
    await supabase.rpc('generate_production_order_v2_from_quote', { p_quote_id: quote.id });
    
    const { data: finalOsList } = await supabase
      .from('vw_mod_production_orders')
      .select('id')
      .eq('mod_quote_id', quote.id);
    
    report.idempotency = {
      os_count: finalOsList?.length || 0,
      is_idempotent: (finalOsList?.length || 0) === 1
    };

    // 6. Validar Isolamento Multiempresa
    console.log('Passo 6: Validando isolamento (Móveis)...');
    const { data: moveisOs } = await supabase
      .from('vw_mod_production_orders')
      .select('id')
      .eq('hub_company_id', MOVEIS_COMPANY_ID)
      .eq('mod_quote_id', quote.id);
    
    report.isolation = {
      moveis_os_created: (moveisOs?.length || 0) > 0 ? 'FAIL' : 'OK'
    };

    // 7. Validar Estoque
    console.log('Passo 7: Validando impacto no estoque...');
    const { data: stockMov } = await supabase
      .from('vw_mod_stock_movements')
      .select('*')
      .eq('order_reference', quote.id);
    
    report.stock = {
      impacted: stockMov && stockMov.length > 0 ? 'SIM' : 'NÃO (Via UI hook)',
      movements_count: stockMov?.length || 0,
      table: 'vw_mod_stock_movements'
    };

    // 8. Unidade de Medida
    console.log('Passo 8: Validando Unidade de Medida...');
    const { data: osItems } = await supabase
      .from('vw_mod_production_order_items')
      .select('*')
      .eq('order_id', os.id);
    
    report.units = {
      quote_unit: 'M3',
      os_units: osItems?.map((i: any) => i.unit) || [],
      match: osItems?.every((i: any) => i.unit === 'M3') ? 'OK' : 'DIVERTENTE'
    };

    console.log('--- TESTE CONCLUÍDO ---');
    console.log('Relatório gerado.');

    // Final Report Summary
    report.summary = {
      status: report.os && report.finance && report.idempotency.is_idempotent && report.isolation.moveis_os_created === 'OK' ? 'OK' : 'ATENÇÃO'
    };

    console.log(JSON.stringify(report, null, 2));

  } catch (err: any) {
    console.error('--- ERRO NO TESTE ---');
    console.error(err.message);
    if (err.details) console.error(err.details);
    if (err.hint) console.error(err.hint);
  }
}

runTest();
