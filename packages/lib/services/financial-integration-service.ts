import { supabase } from './supabase-client';

// Import para integração DOF
// NOTA: Este import será usado em runtime, não em build time
// A lógica DOF está no hook useDofIntegrationQuotes

export interface FinancialIntegrationData {
  type: 'receita' | 'despesa';
  amount: number;
  description: string;
  source_ref: string;
  company_id: string;
  customer_supplier_id?: string;
  payment_terms?: string;
}

export class FinancialIntegrationService {
  /**
   * Creates a financial entry when a quote is approved (revenue)
   */
  static async createRevenueFromQuote(
    quoteId: string,
    amount: number,
    customerName: string,
    companyId: string,
    customerId?: string
  ) {
    const { data: cashEntry, error } = await supabase
      .from('cash_entries')
      .insert([{
        company_id: companyId,
        type: 'receita',
        account: 'Vendas',
        amount,
        description: `Receita do orçamento aprovado - ${customerName}`,
        date: new Date().toISOString().split('T')[0],
        status: 'pendente',
        source_ref: `ORÇ-${quoteId}`,
        customer_supplier_id: customerId
      }])
      .select()
      .single();

    if (error) throw error;

    // Link financial entry to quote
    const { error: updateError } = await supabase
      .from('quotes')
      .update({ financial_entry_id: cashEntry.id })
      .eq('id', quoteId);

    if (updateError) throw updateError;

    return cashEntry;
  }

  /**
   * Creates a financial entry when a purchase order is created (expense)
   */
  static async createExpenseFromPurchase(
    purchaseOrderId: string,
    amount: number,
    supplierName: string,
    companyId: string,
    supplierId?: string
  ) {
    const { data: cashEntry, error } = await supabase
      .from('cash_entries')
      .insert([{
        company_id: companyId,
        type: 'despesa',
        account: 'Compras',
        amount,
        description: `Despesa de compra - ${supplierName}`,
        date: new Date().toISOString().split('T')[0],
        status: 'pendente',
        source_ref: `CP-${purchaseOrderId}`,
        customer_supplier_id: supplierId
      }])
      .select()
      .single();

    if (error) throw error;

    // Link financial entry to purchase order
    const { error: updateError } = await supabase
      .from('purchase_orders')
      .update({ financial_entry_id: cashEntry.id })
      .eq('id', purchaseOrderId);

    if (updateError) throw updateError;

    return cashEntry;
  }

  /**
   * Updates stock when a quote is approved
   * NOTA: Para produtos com DOF, usar useProcessQuoteConversionWithDof() hook no frontend
   */
  static async updateStockFromQuote(quoteItems: unknown[], companyId: string) {
    const promises = quoteItems.map(async (item) => {
      if (item.sku) {
        // Find product by SKU and company
        const { data: product, error: findError } = await supabase
          .from('mod_estoque_produto')
          .select('id, stock_quantity')
          .eq('sku', item.sku)
          .eq('company_id', companyId)
          .single();

        if (findError || !product) {
          console.warn(`Product with SKU ${item.sku} not found for company ${companyId}`);
          return;
        }

        // Update stock quantity
        const newQuantity = product.stock_quantity - item.quantity;
        const { error: updateError } = await supabase
          .from('mod_estoque_produto')
          .update({ stock_quantity: Math.max(0, newQuantity) })
          .eq('id', product.id);

        if (updateError) {
          console.error(`Error updating stock for product ${item.sku}:`, updateError);
        }

        // Create stock movement record
        await supabase
          .from('mod_estoque_produto_movimentacoes')
          .insert([{
            product_id: product.id,
            user_id: (await supabase.auth.getUser()).data.user?.id || '00000000-0000-0000-0000-000000000000',
            movement_type: 'saida',
            quantity: item.quantity,
            reason: 'Venda',
            hub_company_id: companyId,
            order_reference: null // Could link to order if needed
          }]);
      }
    });

    await Promise.all(promises);
  }

  /**
   * Gets financial entries linked to quotes/purchases
   */
  static async getLinkedFinancialEntries(companyId: string) {
    const { data, error } = await supabase
      .from('cash_entries')
      .select('*')
      .eq('company_id', companyId)
      .not('source_ref', 'is', null)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }
}