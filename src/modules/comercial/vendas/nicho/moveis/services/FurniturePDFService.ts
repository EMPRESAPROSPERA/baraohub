import { normalizeFurnitureQuoteItem } from "../../madereira/utils/quoteItemNormalizer";

/**
 * FurniturePDFService
 * Fonte única de verdade para montagem de payload e formatação de dados
 * específicos para o PDF da Barão dos Móveis Rústicos.
 */

export interface CustomerAddressData {
  street_name?: string;
  street_type?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  reference?: string;
  full_address?: string;
  address?: string; // Fallback legacy
}

/**
 * Formata o endereço do cliente a partir de campos atômicos.
 * Regra: Logradouro, Nº - Complemento - Bairro - Cidade/UF - CEP (Ref: ...)
 */
export function formatCustomerAddress(c: CustomerAddressData | null | undefined): string {
  if (!c) return '';

  const street = [c.street_type, c.street_name].filter(Boolean).join(' ').trim();
  const parts: string[] = [];

  if (street) {
    let mainStreet = street;
    if (c.number) mainStreet += `, ${c.number}`;
    if (c.complement) mainStreet += ` - ${c.complement}`;
    parts.push(mainStreet);
  } else if (c.full_address || c.address) {
    parts.push(c.full_address || c.address || '');
  }

  if (c.neighborhood) parts.push(c.neighborhood);
  
  const cityState = [c.city, c.state].filter(Boolean).join('/');
  if (cityState) parts.push(cityState);
  
  if (c.zip_code) parts.push(`CEP: ${c.zip_code}`);
  if (c.reference) parts.push(`(Ref: ${c.reference})`);

  return parts.join(' - ');
}

/**
 * Prepara o payload para o template ApprovedQuotationPDF.
 * Garante que os itens e o endereço estejam normalizados.
 */
export function prepareFurniturePDFPayload(data: any) {
  const customer = data.customer || data;
  
  const rawItems = data.quote_items || data.mod_crm_quote_items || data.items || [];
  const normalizedItems = rawItems.map((it: any) => {
    const n = normalizeFurnitureQuoteItem(it);
    return {
      product_name: n.product_name,
      quantity: n.quantity,
      unit_price: n.unit_price,
      total_price: n.total_price,
      unit: n.unit || 'un',
      description: n.description || '',
      measurement: n.measurement || '',
      code: n.product_code || '',
    };
  });

  const total = Number(data.total || data.amount_total || 0);
  const discount = Number(data.discount_amount || data.amount_discount || data.discount || 0);
  const subtotal = Number(data.subtotal || data.gross_amount || data.amount_total || (total + discount));

  const quotationNumber = data.number || data.quote_number || data.document_number || '---';

  return {
    quotation_id: data.id || '',
    // Aliases para compatibilidade com QuotationPDFGenerator (template oficial bordô)
    // que lê `number` e `quote_items`, e ApprovedQuotationPDF que lê `quotation_number` e `items`.
    quotation_number: quotationNumber,
    number: quotationNumber,
    customer_name: customer.name || customer.customer_name || customer.razao_social || 'Cliente',
    customer_email: customer.email || customer.customer_email,
    customer_phone: customer.phone || customer.customer_phone,
    customer_address: formatCustomerAddress(customer),
    created_at: data.created_at || new Date().toISOString(),
    total,
    subtotal,
    discount,
    payment_terms: data.payment_terms || data.payment?.terms,
    valid_until: data.valid_until || data.valid_date,
    items: normalizedItems,
    quote_items: normalizedItems,
    company_name: data.company_name || 'Barão dos Móveis Rústicos',
    company_cnpj: data.company_cnpj,
  };
}

/**
 * Busca dados do orçamento no Supabase e gera o payload completo
 */
export async function generateFurniturePayloadFromQuoteId(quoteId: string) {
  const { supabase } = await import("@/integrations/supabase/client");
  
  const { data: quote, error } = await supabase
    .from('vw_mod_crm_proposals')
    .select('*, mod_crm_customers(*)')
    .eq('id', quoteId)
    .single();

  if (error) throw error;
  if (!quote) throw new Error("Orçamento não encontrado");

  // Injetar dados do cliente no objeto principal para o formatCustomerAddress
  const payloadData = {
    ...quote,
    customer: quote.mod_crm_customers
  };

  return prepareFurniturePDFPayload(payloadData);
}

export const FurniturePDFService = {
  formatCustomerAddress,
  prepareFurniturePDFPayload,
  generatePayload: generateFurniturePayloadFromQuoteId
};
