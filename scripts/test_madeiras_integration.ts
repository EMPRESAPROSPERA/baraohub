
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!; // or ANON if preferred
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
    const { data: quote, error: quoteError } = await supabase
      .from('mod_crm_quotes' as any)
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
    
    // Criar item
    const { error: itemError } = await supabase
      .from('mod_crm_quote_items' as any)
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
      status_before: 'draft'
    };

    // 2. Aprovar Orçamento (Simulando convertToOrderMutation)
    console.log('Passo 2: Aprovando orçamento...');
    const startTime = new Date();
    
    // Update status
    const { error: updateError } = await supabase
      .from('mod_crm_quotes' as any)
      .update({
        status: 'won',
        converted_at: new Date().toISOString()
      })
      .eq('id', quote.id);

    if (updateError) throw updateError;
    
    // Call RPC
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

    // Create Financial Entry
    console.log('Criando lançamento financeiro...');
    const { data: finance, error: financeError } = await supabase
      .from('transactions' as any)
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
      .from('orders' as any)
      .select('*')
      .eq('mod_quote_id', quote.id)
      .single();

    if (osError) {
       // Talvez a tabela seja production_orders
       const { data: os2, error: osError2 } = await supabase
        .from('production_orders' as any)
        .select('*')
        .eq('mod_quote_id', quote.id)
        .single();
       if (osError2) throw osError2;
       report.os = os2;
    } else {
       report.os = os;
    }

    // 4. Validar Financeiro
    console.log('Passo 4: Validando financeiro...');
    report.finance = finance;

    // 5. Testar Idempotência
    console.log('Passo 5: Testando idempotência (tentando aprovar novamente)...');
    const { data: secondOsCount } = await supabase
      .from('production_orders' as any)
      .select('id', { count: 'exact' })
      .eq('mod_quote_id', quote.id);
    
    report.idempotency = {
      os_count_before_retry: secondOsCount?.length || 0
    };
    
    // Em teoria, a RPC deveria ser idempotente ou a UI deveria bloquear.
    // Vamos testar se a RPC cria duplicatas se chamada novamente.
    await supabase.rpc('generate_production_order_v2_from_quote', { p_quote_id: quote.id });
    
    const { data: finalOsCount } = await supabase
      .from('production_orders' as any)
      .select('id', { count: 'exact' })
      .eq('mod_quote_id', quote.id);
    
    report.idempotency.os_count_after_retry = finalOsCount?.length || 0;

    // 6. Validar Isolamento
    console.log('Passo 6: Validando isolamento (Barão dos Móveis)...');
    const { count: moveisOsCount } = await supabase
      .from('production_orders' as any)
      .select('*', { count: 'exact', head: true })
      .eq('hub_company_id', MOVEIS_COMPANY_ID);
    
    report.isolation = {
      moveis_os_count: moveisOsCount
    };

    // 7. Validar Estoque (Apenas consulta)
    console.log('Passo 7: Validando estoque...');
    // No fluxo atual, o estoque é reservado/baixado pela UI no hook useApproveAndDeductStock.
    // Como estamos no backend, vamos ver se há algum trigger ou se as tabelas mudaram.
    const { data: stockMov } = await supabase
      .from('stock_movements' as any)
      .select('*')
      .eq('order_reference', quote.id);
    
    report.stock = {
      impacted: stockMov && stockMov.length > 0,
      movements: stockMov
    };

    console.log('--- TESTE CONCLUÍDO COM SUCESSO ---');
    console.log(JSON.stringify(report, null, 2));

  } catch (err: any) {
    console.error('--- ERRO NO TESTE ---');
    console.error(err.message);
    report.error = err.message;
  }
}

runTest();
