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
  
  // Consolida itens de múltiplas fontes possíveis e remove duplicados por ID (se houver)
  const rawItems = data.quote_items || data.mod_crm_quote_items || data.items || [];
  const seenIds = new Set<string>();
  const uniqueItems = Array.isArray(rawItems) ? rawItems.filter((it: any) => {
    if (!it) return false;
    const id = it.id || it.product_id || JSON.stringify(it);
    if (seenIds.has(id)) return false;
    seenIds.add(id);
    return true;
  }) : [];

  const normalizedItems = uniqueItems.map((it: any) => {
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
    quotation_number: quotationNumber,
    number: quotationNumber,
    customer_name: customer.name || customer.customer_name || customer.razao_social || 'Cliente',
    customer_email: customer.email || customer.customer_email,
    customer_phone: customer.phone || customer.customer_phone,
    customer_address: formatCustomerAddress(customer),
    customer_bairro: customer.neighborhood || customer.bairro,
    customer_cep: customer.zip_code || customer.cep,
    customer_cidade: customer.city || customer.cidade,
    customer_document: customer.document || customer.cpf_cnpj,
    customer_reference: customer.reference || customer.referencia,
    created_at: data.created_at || new Date().toISOString(),
    total,
    subtotal,
    discount,
    payment_terms: data.payment_terms || data.payment?.terms,
    valid_until: data.valid_until || data.valid_date,
    delivery_forecast: data.delivery_forecast || data.delivery_date,
    items: normalizedItems,
    quote_items: normalizedItems,
    company_name: data.company_name || 'Barão dos Móveis Rústicos',
    company_cnpj: data.company_cnpj,
    company_address: data.company_address,
    company_phone: data.company_phone,
    observations: data.observations || data.notes || data.payment?.notes,
  };
}

/**
 * Busca dados do orçamento no Supabase e gera o payload completo
 */
export async function generateFurniturePayloadFromQuoteId(quoteId: string) {
  const { supabase } = await import("@/integrations/supabase/client");
  
  // Busca proposta + cliente + itens do orçamento
  const [proposalRes, itemsRes] = await Promise.all([
    supabase
      .from('vw_mod_crm_proposals')
      .select('*, mod_crm_customers(*)')
      .eq('id', quoteId)
      .single(),
    supabase
      .from('mod_crm_quote_items')
      .select('*')
      .eq('quote_id', quoteId)
  ]);

  if (proposalRes.error) throw proposalRes.error;
  if (!proposalRes.data) throw new Error("Orçamento não encontrado");

  // Injetar dados do cliente e itens no objeto principal
  const payloadData = {
    ...proposalRes.data,
    customer: proposalRes.data.mod_crm_customers,
    quote_items: itemsRes.data || []
  };

  return prepareFurniturePDFPayload(payloadData);
}

export const FurniturePDFService = {
  formatCustomerAddress,
  prepareFurniturePDFPayload,
  generatePayload: generateFurniturePayloadFromQuoteId
};
