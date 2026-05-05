import { QuotationPDFData } from '../hooks/useGenerateQuotationPDF';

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
export function prepareFurniturePDFPayload(data: any): QuotationPDFData {
  const customer = data.customer || data; // Dependendo de quem chama, o objeto pode variar
  
  // Normalização de Itens (Reutiliza lógica canônica se disponível, ou aplica local)
  const rawItems = data.quote_items || data.items || [];
  const normalizedItems = rawItems.map((it: any) => ({
    product_name: it.product_name || it.name || 'Item',
    quantity: Number(it.quantity || 0),
    unit_price: Number(it.unit_price || it.price || 0),
    total_price: Number(it.total_price || it.total || 0),
    unit: it.unit || 'un',
    description: it.description || it.product_description || '',
    measurement: it.measurement || it.medida || it.dimensions || '',
  }));

  const total = Number(data.total || data.amount_total || 0);
  const discount = Number(data.discount_amount || data.amount_discount || data.discount || 0);
  const subtotal = Number(data.subtotal || data.amount_total || (total + discount));

  return {
    quotation_id: data.id || '',
    quotation_number: data.number || data.quote_number || data.document_number || '---',
    customer_name: customer.name || customer.customer_name || 'Cliente',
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
    company_name: data.company_name || 'Barão dos Móveis Rústicos',
    company_cnpj: data.company_cnpj,
  };
}
