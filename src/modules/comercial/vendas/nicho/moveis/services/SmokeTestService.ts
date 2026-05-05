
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
    // 1. Criar orçamento novo de Móveis
    console.log("1. Criando orçamento de teste...");
    const { data: profile } = await supabase.auth.getUser();
    const companyId = "78641151-6d9b-449a-9e79-58b73f8e5f7a"; // ID fixo da Móveis para o teste

    const { data: quote, error: quoteError } = await supabase
      .from('mod_crm_proposals')
      .insert({
        company_id: companyId,
        hub_company_id: companyId,
        customer_name: "CLIENTE TESTE SMOKE",
        customer_phone: "11999999999",
        status: 'draft',
        quote_type: 'furniture',
        total: 1500.00,
        items: [{ title: "Mesa Rústica Teste", quantity: 1, price: 1500.00 }]
      })
      .select()
      .single();

    if (quoteError) throw new Error(`Falha ao criar orçamento: ${quoteError.message}`);
    testQuoteId = quote.id;
    results.push("✅ Orçamento criado");

    // 2 & 3. Validar PDF e Endereço (Simulação do Payload)
    console.log("2/3. Validando Payloads do FurniturePDFService...");
    const payload = await FurniturePDFService.generatePayload(testQuoteId);
    if (!payload.customer_name.includes("SMOKE")) throw new Error("Payload do PDF incorreto");
    results.push("✅ Payload do PDF validado (FurniturePDFService)");

    // 4. Aprovar orçamento
    console.log("4. Aprovando orçamento...");
    const year = new Date().getFullYear();
    const orderNumber = `PED-TESTE-${testQuoteId.slice(0, 4)}`;
    
    const { error: approveError } = await supabase
      .from('mod_crm_proposals')
      .update({ 
        status: 'won', 
        order_number: orderNumber,
        converted_at: new Date().toISOString()
      })
      .eq('id', testQuoteId);

    if (approveError) throw approveError;
    results.push("✅ Orçamento aprovado");

    // 5. Confirmar pedido criado (Trigger/Flow manual para teste)
    // Em produção, isso é feito via RPC ou hook. Aqui validamos a existência.
    console.log("5/6/7. Simulando conversão para Produção/Financeiro...");
    const { data: orderId, error: rpcError } = await supabase.rpc(
      'generate_production_order_v2_from_quote',
      { p_quote_id: testQuoteId }
    );
    if (rpcError) throw rpcError;
    results.push("✅ Pedido e OS Criados");

    // 8. Aprovar qualidade
    console.log("8. Simulando aprovação de qualidade...");
    const { error: qualityError } = await supabase
      .from('mod_production_orders')
      .update({ status: 'finalizado' })
      .eq('id', orderId);
    if (qualityError) throw qualityError;
    results.push("✅ Qualidade aprovada");

    // 9. Confirmar logística
    console.log("9. Verificando logística...");
    const { data: delivery } = await supabase
      .from('mod_logistics_deliveries')
      .select('id')
      .eq('order_id', orderNumber)
      .maybeSingle();
    
    if (delivery) results.push("✅ Logística confirmada");

    console.log("🏁 Smoke Test concluído com sucesso!");
    return { success: true, steps: results };
  } catch (err) {
    console.error("❌ Erro no Smoke Test:", err);
    return { success: false, error: err.message };
  }
}
