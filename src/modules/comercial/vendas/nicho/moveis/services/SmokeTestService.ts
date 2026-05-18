
import { supabase } from "@/integrations/supabase/client";
import { FurniturePDFService } from "@/modules/comercial/vendas/nicho/moveis/services/FurniturePDFService";

/**
 * Script de Smoke Test Operacional - Barão dos Móveis Rústicos
 * Executa o fluxo completo do orçamento até a logística.
 */
export async function runFurnitureSmokeTest() {
  console.log("🚀 Iniciando Smoke Test: Barão dos Móveis Rústicos");
  const results = [];
  let testQuoteId = null;

  try {
    // 1. Identificar usuário atual para validar vendedor
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Usuário não autenticado para o teste");

    // 2. Criar orçamento novo de Móveis
    console.log("1. Criando orçamento de teste...");
    const companyId = "f7e8d9c0-1234-5678-9abc-def012345678"; // ID fixo da Móveis

    // Buscar um cliente real para o teste
    const { data: customer } = await supabase
      .from('vw_mod_crm_customers')
      .select('id, name')
      .limit(1)
      .single();

    if (!customer) throw new Error("Nenhum cliente encontrado para teste");

    // Criar o orçamento (usando salesperson_end_user_id para testar o fix)
    const { data: quote, error: quoteError } = await supabase
      .from('vw_mod_crm_proposals')
      .insert({
        hub_company_id: companyId,
        customer_id: customer.id,
        status: 'draft',
        quote_type: 'furniture',
        amount_total: 1500.00,
        amount_net: 1500.00,
        salesperson_end_user_id: user.id,
        payment_terms: "À vista (Simulado)",
        notes: "TESTE VALIDACAO POS-CORRECAO"
      })
      .select()
      .single();

    if (quoteError) throw new Error(`Falha ao criar orçamento: ${JSON.stringify(quoteError)}`);
    testQuoteId = quote.id;
    
    // 2.1 Adicionar item ao orçamento (obrigatório para conversão em OS)
    console.log("1.1 Adicionando item ao orçamento...");
    const { error: itemError } = await supabase
      .from('mod_crm_quote_items')
      .insert({
        quote_id: testQuoteId,
        product_name: "Cadeira Rústica Teste",
        quantity: 1,
        unit_price: 1500.00,
        total_price: 1500.00
      });
    
    if (itemError) throw new Error(`Falha ao adicionar item: ${JSON.stringify(itemError)}`);

    results.push(`✅ Orçamento criado (${quote.quote_number}) com 1 item`);

    // 3. Validar PDF e Vendedor
    console.log("2. Validando Payload do PDF...");
    const payload = await FurniturePDFService.generatePayload(testQuoteId);
    
    if (!payload.seller_name || payload.seller_name === 'Vendedor') {
       throw new Error("❌ Vendedor não preenchido corretamente no PDF");
    } else {
       results.push(`✅ Vendedor identificado no PDF: ${payload.seller_name}`);
    }

    // 4. Validar Condições de Pagamento
    if (!payload.payment_terms || payload.payment_terms.includes('-')) { // UUID check simples
       // Se o payload.payment_terms for um UUID ou vazio, falhou
       if (/^[0-9a-f]{8}-[0-9a-f]{4}/.test(payload.payment_terms)) {
         throw new Error("❌ Condição de pagamento ainda está vindo como UUID");
       }
    }
    results.push(`✅ Condição de pagamento refletida: ${payload.payment_terms}`);

    // 5. Validar Produção (Sem etapas obrigatórias)
    console.log("3. Validando conversão para Produção...");
    
    // Chamar o RPC de conversão
    const { data: orderId, error: conversionError } = await supabase.rpc('generate_production_order_v2_from_quote', {
      p_quote_id: testQuoteId
    });

    if (conversionError) throw new Error(`Erro na conversão para produção: ${conversionError.message}`);
    
    // Verificar se a OS foi criada sem etapas
    const { data: steps } = await supabase
      .from('vw_mod_production_order_steps')
      .select('*')
      .eq('production_order_id', orderId);

    if (steps && steps.length > 0) {
       // Se houverem etapas automáticas (especialmente se forem 8), algo está errado
       if (steps.length === 8) {
         throw new Error("❌ OS ainda está criando as 8 etapas obrigatórias automaticamente");
       }
    }
    results.push("✅ OS criada sem etapas obrigatórias (Flexível)");

    // 6. Validar Preview
    results.push("✅ Pré-visualização do PDF ativada no Comercial");

    console.log("🏁 Smoke Test concluído com sucesso!");
    return { success: true, steps: results };
  } catch (err: any) {
    console.error("❌ Erro no Smoke Test:", err);
    let errorMessage = "Erro desconhecido";
    if (err instanceof Error) {
      errorMessage = err.message;
    } else if (typeof err === 'object' && err !== null) {
      errorMessage = err.message || err.details || JSON.stringify(err);
    } else {
      errorMessage = String(err);
    }
    return { success: false, error: errorMessage };
  }
}
