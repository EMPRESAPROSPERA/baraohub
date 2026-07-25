import { supabase } from "@/integrations/supabase/client";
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

const parseObjectPayload = (raw: unknown): Record<string, unknown> | null => {
  if (!raw) return null;
  if (typeof raw === 'object') return raw as Record<string, unknown>;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{')) return null;
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    return null;
  }
};

const pickDimension = (
  raw: Record<string, unknown>,
  parsed: Record<string, unknown> | null,
  keys: string[]
): unknown => {
  const dim = parsed?.furniture_dimensions;
  const dimObject = dim && typeof dim === 'object' ? dim as Record<string, unknown> : null;

  for (const key of keys) {
    const value = raw[key] ?? parsed?.[key] ?? dimObject?.[key];
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      return value;
    }
  }

  return undefined;
};

const composeFurniturePDFMeasurement = (item: unknown, fallback?: string): string => {
  const raw = (item || {}) as Record<string, unknown>;
  const parsed = parseObjectPayload(raw.description);

  const length = pickDimension(raw, parsed, ['length', 'comprimento', 'depth', 'profundidade', 'selectedLength']);
  const width = pickDimension(raw, parsed, ['width', 'largura']);
  const thickness = pickDimension(raw, parsed, ['thickness', 'espessura', 'height', 'altura']);
  const orderedParts = [length, width, thickness]
    .filter((p) => p !== undefined && p !== null && String(p).trim() !== '')
    .map(String);

  return orderedParts.length ? orderedParts.join(' x ') : (fallback || '');
};

export async function resolveCurrentUserSellerName(): Promise<string | null> {
  try {
    const { data: auth } = await supabase.auth.getUser();
    const user = auth?.user;
    if (!user?.id) return null;

    const { data: profile } = await supabase
      .from('vw_core_profiles')
      .select('first_name, last_name, email')
      .eq('user_id', user.id)
      .maybeSingle();

    const fullName = `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim();
    return fullName || profile?.email || user.user_metadata?.full_name || user.email || null;
  } catch (error) {
    console.warn('[FurniturePDFService] Falha ao resolver vendedor logado', error);
    return null;
  }
}

export function resolveFurnitureSellerName(...candidates: unknown[]): string | null {
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
  }

  return null;
}

export function getProfileSellerName(profile: unknown): string | null {
  if (!profile || typeof profile !== 'object') return null;

  const { first_name, last_name, email } = profile as {
    first_name?: unknown;
    last_name?: unknown;
    email?: unknown;
  };

  return resolveFurnitureSellerName(
    [first_name, last_name]
      .filter((name): name is string => typeof name === 'string' && name.trim() !== '')
      .join(' '),
    email,
  );
}

/**
 * Formata o endereço do cliente em uma única linha (para logística/romaneio).
 */
export function formatCustomerAddress(c: CustomerAddressData | null | undefined): string {
  if (!c) return '';

  const streetLine = formatStreetLine(c);
  const parts: string[] = [];

  if (streetLine) {
    parts.push(streetLine);
  }

  if (c.neighborhood) parts.push(c.neighborhood);
  
  const cityState = [c.city, c.state].filter(Boolean).join('/');
  if (cityState) parts.push(cityState);
  
  if (c.zip_code) parts.push(`CEP: ${c.zip_code}`);
  if (c.reference) parts.push(`(Ref: ${c.reference})`);

  return parts.join(' - ');
}

/**
 * Formata apenas a linha de logradouro (Rua + Número + Complemento).
 * Evita duplicidade como "Rua Rua" e garante que não contenha bairro/cidade/CEP.
 */
/**
 * Remove duplicidades como "Rua Rua", "Avenida Avenida", "Av Av." no início da string.
 * Roda múltiplas vezes para cobrir casos com mais de uma duplicação ou variantes (Av/Av./Avenida).
 */
export function stripDuplicatePrefix(text: string): string {
  if (!text) return text;
  const prefixGroup = '(Rua|Avenida|Av\\.?|Estrada|Rodovia|Travessa|Alameda|Pra(?:ç|c)a|Viela)';
  let out = text.trim();
  for (let i = 0; i < 3; i++) {
    // Mesmo prefixo repetido (Rua Rua, Avenida Avenida)
    const sameRe = new RegExp(`^${prefixGroup}\\s+\\1\\b`, 'i');
    // Variantes equivalentes (Av Avenida, Avenida Av., etc.) — quando ambos forem da família "Av*"
    const avRe = /^(Av\.?|Avenida)\s+(Av\.?|Avenida)\b/i;
    const before = out;
    out = out.replace(sameRe, (_m, p1) => p1).replace(avRe, (_m, p1) => p1);
    if (out === before) break;
  }
  return out;
}

export function formatStreetLine(c: CustomerAddressData | null | undefined): string {
  if (!c) return '';

  let street = (c.street_name || '').trim();
  const type = (c.street_type || '').trim();

  // Lista de prefixos para evitar duplicidade "Rua Rua" conforme exigência
  const prefixes = ['Rua', 'Avenida', 'Av', 'Av.', 'Estrada', 'Rodovia', 'Travessa', 'Alameda', 'Praça', 'Viela'];
  
  // Regex para verificar se já começa com um prefixo seguido de separador (espaço, ponto, vírgula) ou fim
  const checkPrefix = (text: string, p: string) => {
    const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`^${escaped}(\\s|[.,-]|$)`, 'i');
    return regex.test(text);
  };

  const alreadyHasPrefix = prefixes.some(p => checkPrefix(street, p));
  const typeMatch = type ? checkPrefix(street, type) : false;

  if (type && !alreadyHasPrefix && !typeMatch) {
    street = `${type} ${street}`;
  }

  // Se não tem nome atômico, tenta extrair apenas o logradouro do full_address
  if (!street && (c.full_address || c.address)) {
    const full = (c.full_address || c.address || '');
    
    // Tenta quebrar por ' - ' primeiro (nosso padrão interno)
    let parts = full.split(' - ');
    let candidate = parts[0].trim();

    // Se a primeira parte ainda parece um endereço completo (contém vírgulas extras ou "CEP:")
    // Vamos tentar quebrar por vírgulas e pegar apenas Logradouro e Número
    if (candidate.includes(',') || candidate.toUpperCase().includes('CEP:')) {
      const commaParts = candidate.split(',');
      if (commaParts.length >= 2) {
        // Assume "Logradouro, Número"
        candidate = `${commaParts[0].trim()}, ${commaParts[1].trim()}`;
      } else {
        // Se só tem uma parte mas tem "CEP:", corta antes do CEP
        const cepIndex = candidate.toUpperCase().indexOf('CEP:');
        if (cepIndex !== -1) {
          candidate = candidate.substring(0, cepIndex).trim();
        }
        // Remove possíveis traços ou vírgulas no final
        candidate = candidate.replace(/[,\s-]+$/, '');
      }
    }
    
    return stripDuplicatePrefix(candidate);
  }

  let mainStreet = street;
  if (c.number) {
    // Evita duplicar número se ele já estiver no nome da rua (comum em preenchimentos manuais)
    if (!mainStreet.includes(`, ${c.number}`) && !mainStreet.endsWith(` ${c.number}`)) {
      mainStreet += `, ${c.number}`;
    }
  }
  if (c.complement) mainStreet += ` - ${c.complement}`;

  return stripDuplicatePrefix(mainStreet.trim());
}

/**
 * Prepara o payload comum para os templates da Barão dos Móveis.
 * Garante que os itens e o endereço estejam normalizados.
 */
export function prepareFurniturePayload(data: any) {
  const customer = data.customer || data.mod_crm_customers || data;

  // Reúne campos de endereço de qualquer shape (atômico OU achatado vindo da listagem)
  let rawZip = customer.zip_code ?? customer.cep ?? data.customer_cep;
  let neighborhood = customer.neighborhood ?? customer.bairro ?? data.customer_bairro;
  let city = customer.city ?? customer.cidade ?? data.customer_cidade;
  let state = customer.state ?? customer.uf ?? data.customer_state;

  // Sanitização: Se campos atômicos vierem com o endereço completo (comum em listagens mal mapeadas)
  if (typeof rawZip === 'string' && rawZip.length > 15) rawZip = undefined;
  if (typeof neighborhood === 'string' && neighborhood.length > 50) neighborhood = undefined;
  if (typeof city === 'string' && city.length > 50) city = undefined;

  // Se campos atômicos estão vazios, tenta extrair do full_address (se seguir o padrão "Logradouro - Bairro - Cidade/UF")
  const full = (customer.full_address ?? data.customer_address ?? customer.address ?? '').trim();
  if (full && (!neighborhood || !city || !rawZip)) {
    const parts = full.split(' - ').map(p => p.trim());
    if (parts.length >= 2 && !neighborhood) neighborhood = parts[1];
    if (parts.length >= 3 && !city) {
      const cityState = parts[2].split('/');
      city = cityState[0].trim();
      if (!state && cityState[1]) state = cityState[1].trim();
    }
    if (parts.length >= 4 && !rawZip) {
      rawZip = parts[3].replace('CEP:', '').trim();
    }
  }

  const addressSource: CustomerAddressData = {
    street_type: customer.street_type ?? data.customer_street_type,
    street_name: customer.street_name ?? data.customer_street_name,
    number: customer.number ?? data.customer_number,
    complement: customer.complement ?? data.customer_complement,
    neighborhood: neighborhood,
    city: city,
    state: state,
    zip_code: rawZip,
    reference: customer.reference ?? data.customer_reference,
    full_address: full,
    address: full,
  };

  const streetLine = stripDuplicatePrefix(formatStreetLine(addressSource));
  const formattedFullAddress = stripDuplicatePrefix(formatCustomerAddress(addressSource));

  // Consolida itens de múltiplas fontes possíveis
  const rawItems = data.quote_items || data.mod_crm_quote_items || data.items || data.os_items || [];
  const uniqueItems = Array.isArray(rawItems) ? rawItems : [];

  const normalizedItems = uniqueItems.map((it: any) => {
    const n = normalizeFurnitureQuoteItem(it);
    return {
      product_name: n.product_name,
      quantity: n.quantity,
      unit_price: n.unit_price,
      total_price: n.total_price,
      unit: n.unit || 'un',
      description: n.description || '',
      measurement: composeFurniturePDFMeasurement(it, n.measurement),
      code: n.product_code || '',
    };
  });

  const total = Number(data.total || data.amount_total || 0);
  const discount = Number(data.discount_amount || data.amount_discount || data.discount || 0);
  const subtotal = Number(data.subtotal || data.gross_amount || data.amount_total || (total + discount));

  const documentNumber = data.number || data.quote_number || data.document_number || data.id?.slice(0, 8).toUpperCase() || '---';

  return {
    id: data.id || '',
    number: documentNumber,
    quotation_number: documentNumber,
    customer_name: customer.name || customer.customer_name || customer.razao_social || 'Cliente',
    customer_email: customer.email || customer.customer_email,
    customer_phone: customer.phone || customer.customer_phone,
    // Novos campos separados conforme exigência da Sprint 1
    streetLine: streetLine,
    zipCode: addressSource.zip_code,
    neighborhood: addressSource.neighborhood,
    city: addressSource.city,
    state: addressSource.state,
    complement: addressSource.complement,
    reference: addressSource.reference,
    // Legados (mantidos para compatibilidade, mas agora apontam para os sanitizados)
    customer_address: streetLine,
    customer_full_address: formattedFullAddress,
    customer_bairro: addressSource.neighborhood,
    customer_cep: addressSource.zip_code,
    customer_cidade: addressSource.city,
    customer_state: addressSource.state,
    customer_document: customer.document || customer.cpf_cnpj || data.customer_document,
    customer_reference: addressSource.reference,
    created_at: data.created_at || new Date().toISOString(),
    total,
    subtotal,
    discount,
    payment_terms: data.payment_terms || data.payment?.terms,
    valid_until: data.valid_until || data.valid_date,
    delivery_forecast: data.delivery_forecast || data.delivery_date || data.expected_finish_date,
    seller_name: data.seller_name || (data.profiles ? `${data.profiles.first_name || ''} ${data.profiles.last_name || ''}`.trim() : null) || data.created_by_name || 'Vendedor',
    items: normalizedItems,
    quote_items: normalizedItems,
    company_name: data.company_name || 'Barão dos Móveis',
    company_cnpj: data.company_cnpj,
    company_address: data.company_address,
    company_phone: data.company_phone,
    observations: [
      data.payment_terms || data.payment?.terms,
      data.observations || data.notes || data.payment?.notes,
      data.delivery_forecast ? `DATA DE ENTREGA: ${new Date(data.delivery_forecast).toLocaleDateString('pt-BR')}${data.delivery_notes ? ' (' + data.delivery_notes + ')' : ''}` : ''
    ].filter(Boolean).join('\n'),
  };
}

export async function prepareFurniturePayloadForCurrentUser(data: any) {
  const currentSellerName = await resolveCurrentUserSellerName();
  return prepareFurniturePayload({
    ...data,
    seller_name: resolveFurnitureSellerName(
      data?.seller_name,
      getProfileSellerName(data?.profiles),
      data?.created_by_name,
      currentSellerName,
    ),
  });
}

/**
 * Busca dados e gera o payload completo para Orçamento/Pedido
 */
export async function generatePayloadFromQuoteId(quoteId: string) {
  const { data: proposalRes, error: proposalError } = await supabase
      .from('vw_mod_crm_proposals')
      .select('*, mod_crm_customers(*), profiles:vw_core_profiles!salesperson_end_user_id(first_name, last_name, email)')
      .eq('id', quoteId)
      .single();

  if (proposalError) throw proposalError;

  const { data: itemsRes, error: itemsError } = await supabase
      .from('mod_crm_quote_items')
      .select('*')
      .eq('quote_id', quoteId);

  if (itemsError) throw itemsError;
  
  const sellerName = getProfileSellerName(proposalRes.profiles);

  // Resolve payment terms if it's a UUID (legacy or fallback)
  let resolvedPaymentTerms = proposalRes.payment_terms;
  if (resolvedPaymentTerms && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(resolvedPaymentTerms)) {
    const { data: rule } = await supabase
      .from('vw_mod_finance_payment_rules')
      .select('name, display_name')
      .eq('id', resolvedPaymentTerms)
      .maybeSingle();
    if (rule) {
      resolvedPaymentTerms = rule.display_name || rule.name;
    }
  }

  const payloadData = {
    ...proposalRes,
    payment_terms: resolvedPaymentTerms,
    customer: proposalRes.mod_crm_customers,
    quote_items: itemsRes || [],
    seller_name: resolveFurnitureSellerName(sellerName, await resolveCurrentUserSellerName())
  };

  return prepareFurniturePayload(payloadData);
}

/**
 * Busca dados e gera o payload completo para Ordem de Serviço (OS)
 */
export async function generatePayloadFromOSId(osId: string) {
  const { data: os, error: osError } = await supabase
    .from('mod_producao_ordens_servico')
    .select('*, customer:mod_customer_id(*), items:mod_producao_os_itens(*), profiles:vw_core_profiles!salesperson_end_user_id(first_name, last_name, email)')
    .eq('id', osId)
    .single();

  if (osError) throw osError;

  const orderSellerName = getProfileSellerName((os as any).profiles);
  const quoteId = (os as any).crm_quote_id ?? (os as any).mod_quote_id ?? (os as any).quote_id;
  let quoteSellerName: string | null = null;

  // Pedidos antigos podem não ter o vendedor snapshot na OS. Nesses casos,
  // preservamos o vendedor gravado no orçamento de origem antes de usar o usuário atual.
  if (!orderSellerName && quoteId) {
    const { data: quote } = await supabase
      .from('vw_mod_crm_proposals')
      .select('profiles:vw_core_profiles!salesperson_end_user_id(first_name, last_name, email)')
      .eq('id', quoteId)
      .maybeSingle();
    quoteSellerName = getProfileSellerName(quote?.profiles);
  }

  // Resolve payment terms for OS too
  let resolvedPaymentTerms = os.payment_terms;
  if (resolvedPaymentTerms && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(resolvedPaymentTerms)) {
    const { data: rule } = await supabase
      .from('vw_mod_finance_payment_rules')
      .select('name, display_name')
      .eq('id', resolvedPaymentTerms)
      .maybeSingle();
    if (rule) {
      resolvedPaymentTerms = rule.display_name || rule.name;
    }
  }

  const payloadData = {
    ...os,
    payment_terms: resolvedPaymentTerms,
    customer: os.customer,
    quote_items: os.items || [],
    seller_name: resolveFurnitureSellerName(
      orderSellerName,
      quoteSellerName,
      await resolveCurrentUserSellerName(),
    ),
    number: os.id.slice(0, 8).toUpperCase(),
    created_at: os.created_at,
    delivery_forecast: os.expected_finish_date,
  };

  return prepareFurniturePayload(payloadData);
}

export const FurniturePDFService = {
  formatCustomerAddress,
  prepareFurniturePayload,
  prepareFurniturePayloadForCurrentUser,
  resolveCurrentUserSellerName,
  resolveFurnitureSellerName,
  getProfileSellerName,
  generatePayload: generatePayloadFromQuoteId,
  generateOSPayload: generatePayloadFromOSId
};
