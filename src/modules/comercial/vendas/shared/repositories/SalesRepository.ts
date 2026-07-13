import { PaginatedResponse, PaginationParams } from "@/core/types/api";
import { api, HAS_BACKEND } from "@/services/api";
import { supabase } from "@/integrations/supabase/client";

export interface SalesItem {
  id?: string;
  quote_id?: string;
  product_id?: string;
  product_name: string;
  product_code: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  unit: string;
  description?: string;
  dof_lote_id?: string;
  dof_number?: string | null;
  dof_color_tag?: string | null;
  calc_snapshot?: unknown;
}

export interface Quotation {
  id: string;
  number: string;
  customer_id: string;
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  status: string;
  total: number;
  amount_net?: number;
  gross_amount?: number;
  discount_amount?: number;
  notes?: string;
  quote_type: string;
  payment_terms?: string;
  payment_method_id?: string;
  valid_until?: string;
  delivery_forecast?: string;
  salesperson_id?: string;
  created_at: string;
  quote_items: SalesItem[];
}

/**
 * Builds the insert payload for mod_crm_quote_items.
 * Persists rich item metadata (measurement, dimensions, essence, manual description)
 * inside the JSON `description` field so it can be rehydrated when the quote is reopened.
 * The actual table only exposes columns: product_id, product_code, product_name,
 * quantity, unit_price, total_price, unit, description, dof_lote_id, calc_snapshot.
 */
export function buildItemInsertPayload(item: unknown, quoteId: string): Record<string, unknown> {
  const it = item as Record<string, unknown>;

  // Derive measurement string from explicit field or width/height/length composition.
  const explicitMeasure =
    (it.measurement as string | undefined) ||
    (it.medida as string | undefined) ||
    (it.dimensions as string | undefined);
  const w = it.width;
  const h = it.height;
  const t = it.thickness;
  const l = it.length ?? it.depth ?? it.profundidade;
  const composedMeasure = [w, h, l]
    .filter((p) => p !== undefined && p !== null && String(p).trim() !== '')
    .join(' x ');
  const measurement = explicitMeasure || composedMeasure || undefined;

  // Preserve any pre-existing JSON if the caller already serialized it.
  let baseDescription: Record<string, unknown> = {};
  if (typeof it.description === 'string') {
    const trimmed = (it.description as string).trim();
    if (trimmed.startsWith('{')) {
      try { baseDescription = JSON.parse(trimmed) as Record<string, unknown>; } catch { /* keep raw */ }
    } else if (trimmed) {
      baseDescription.description_manual = trimmed;
    }
  } else if (it.description && typeof it.description === 'object') {
    baseDescription = { ...(it.description as Record<string, unknown>) };
  }

  const enrichedDescription: Record<string, unknown> = {
    ...baseDescription,
    measurement: measurement ?? baseDescription.measurement,
    width: w ?? baseDescription.width,
    height: h ?? baseDescription.height,
    thickness: t ?? baseDescription.thickness,
    length: l ?? baseDescription.length,
    volume_m3: it.volume_m3 ?? baseDescription.volume_m3,
    essence: it.essence ?? baseDescription.essence,
    caliber: it.caliber ?? baseDescription.caliber,
    category: it.categoryName ?? it.category_name ?? it.category ?? baseDescription.category,
    description_manual: it.description_manual ?? baseDescription.description_manual,
    furniture_finish: it.furniture_finish ?? baseDescription.furniture_finish ?? it.description_manual ?? baseDescription.description_manual,
    is_custom_manual: it.is_custom_manual ?? baseDescription.is_custom_manual,
    productName: it.productName ?? it.product_name ?? baseDescription.productName,
    dof_number: it.dof_number ?? baseDescription.dof_number,
    dof_color_tag: it.dof_color_tag ?? baseDescription.dof_color_tag,
    furniture_dimensions: it.furniture_dimensions ?? baseDescription.furniture_dimensions ?? (
      (w || h || l) ? { width: w, height: h, depth: l } : undefined
    ),
  };

  // Strip undefined keys for cleanliness.
  Object.keys(enrichedDescription).forEach((k) => {
    if (enrichedDescription[k] === undefined) delete enrichedDescription[k];
  });

  return {
    quote_id: quoteId,
    product_id: it.product_id || it.productId || it.id || null,
    product_name:
      it.product_name ||
      it.name ||
      (it as { productName?: string }).productName ||
      it.product_code ||
      it.sku ||
      it.code ||
      'Produto sem nome',
    // The view `vw_mod_crm_quote_items` exposes the physical column `product_sku`
    // through the alias `product_code`. INSERTs must use the alias name.
    product_code: it.product_code || it.sku || it.code || null,
    quantity: it.quantity || 1,
    unit_price: it.unit_price ?? it.price ?? 0,
    total_price: it.total_price ?? it.total ?? 0,
    unit: it.unit || 'UN',
    description: JSON.stringify(enrichedDescription),
    dof_lote_id: it.dof_lote_id || null,
    calc_snapshot: it.calc_snapshot ?? enrichedDescription,
  };
}

function parseItemDescription(description: unknown): Record<string, unknown> {
  if (description && typeof description === 'object') {
    return description as Record<string, unknown>;
  }

  if (typeof description !== 'string') {
    return {};
  }

  const trimmed = description.trim();
  if (!trimmed.startsWith('{')) {
    return {};
  }

  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function mapQuoteItem(item: Record<string, any>): SalesItem {
  const description = parseItemDescription(item.description);

  return {
    id: item.id,
    quote_id: item.quote_id,
    product_id: item.product_id,
    product_name: item.product_name,
    product_code: item.product_code,
    quantity: item.quantity,
    unit_price: item.unit_price,
    total_price: item.total_price,
    unit: item.unit,
    description: item.description,
    dof_lote_id: item.dof_lote_id,
    dof_number: item.dof_number ?? description.dof_number as string | null | undefined,
    dof_color_tag: item.dof_color_tag ?? description.dof_color_tag as string | null | undefined,
    calc_snapshot: item.calc_snapshot,
  };
}

/**
 * Fallback Supabase para quando o backend NestJS não está configurado.
 * Usa as views públicas vw_mod_crm_proposals + vw_mod_crm_quote_items + vw_mod_crm_customers.
 */
export class SupabaseSalesFallback {
  static async list(params: PaginationParams & { type?: string; search?: string; companyId?: string }): Promise<PaginatedResponse<Quotation>> {
    const { page = 1, pageSize = 100, companyId, type, search } = params;

    // 1. Query proposals
    let query = supabase
      .from('vw_mod_crm_proposals')
      .select('*', { count: 'exact' });

    if (companyId) query = query.eq('hub_company_id', companyId);
    if (type) query = query.eq('quote_type', type);
    if (search) query = query.or(`quote_number.ilike.%${search}%,notes.ilike.%${search}%`);

    const offset = (page - 1) * pageSize;
    query = query.order('created_at', { ascending: false }).range(offset, offset + pageSize - 1);

    const { data: proposals, error, count } = await query;
    if (error) throw error;
    if (!proposals || proposals.length === 0) {
      return { items: [], total: 0, page, pageSize };
    }

    // 2. Get customer data for all proposals (inclui endereço — necessário para listagem/pedido Móveis)
    const customerIds = [...new Set(proposals.map(p => p.customer_id).filter(Boolean))];
    let customersMap: Record<string, {
      name: string; phone?: string; email?: string;
      full_address?: string; street_name?: string; number?: string;
      neighborhood?: string; city?: string; state?: string; zip_code?: string;
    }> = {};
    if (customerIds.length > 0) {
      const { data: customers } = await supabase
        .from('vw_mod_crm_customers')
        .select('id, name, phone, email, full_address, street_name, number, neighborhood, city, state, zip_code')
        .in('id', customerIds);
      if (customers) {
        customersMap = Object.fromEntries(customers.map((c: any) => [c.id, {
          name: c.name, phone: c.phone, email: c.email,
          full_address: c.full_address, street_name: c.street_name, number: c.number,
          neighborhood: c.neighborhood, city: c.city, state: c.state, zip_code: c.zip_code,
        }]));
      }
    }

    // 3. Get quote items for all proposals
    const quoteIds = proposals.map(p => p.id);
    const { data: allItems } = await supabase
      .from('vw_mod_crm_quote_items')
      .select('*')
      .in('quote_id', quoteIds);
    const itemsByQuote: Record<string, SalesItem[]> = {};
    (allItems || []).forEach(item => {
      if (!itemsByQuote[item.quote_id]) itemsByQuote[item.quote_id] = [];
      itemsByQuote[item.quote_id].push(mapQuoteItem(item));
    });

    // 4. Map to Quotation interface
    const items: Quotation[] = proposals.map(p => {
      const customer = customersMap[p.customer_id] || ({} as any);
      return {
        id: p.id,
        number: p.quote_number || p.id.substring(0, 8).toUpperCase(),
        customer_id: p.customer_id,
        customer_name: customer.name || 'Cliente',
        customer_phone: customer.phone,
        customer_email: customer.email,
        customer_address: customer.full_address || (customer.street_name ? `${customer.street_name}${customer.number ? ', ' + customer.number : ''}` : undefined),
        customer_bairro: customer.neighborhood,
        customer_cep: customer.zip_code,
        customer_cidade: customer.city,
        customer_state: customer.state,
        status: p.status || 'draft',
        total: p.quote_type === 'furniture'
          ? (p.amount_total ?? p.amount_net ?? p.total ?? 0)
          : (p.amount_net ?? p.amount_total ?? p.total ?? 0),
        amount_net: p.amount_net ?? ((p.amount_total ?? 0) - (p.amount_discount ?? 0)),
        gross_amount: p.amount_total,
        discount_amount: p.amount_discount,
        notes: p.notes,
        quote_type: p.quote_type || 'furniture',
        payment_terms: p.payment_terms,
        payment_method_id: p.payment_method_id,
        valid_until: p.valid_until,
        delivery_forecast: p.delivery_forecast,
        salesperson_id: p.salesperson_end_user_id,
        created_at: p.created_at,
        quote_items: itemsByQuote[p.id] || [],
      };
    });

    return { items, total: count || items.length, page, pageSize };
  }

  static async getById(id: string, companyId?: string): Promise<Quotation> {
    let query = supabase.from('vw_mod_crm_proposals').select('*').eq('id', id);
    if (companyId) query = query.eq('hub_company_id', companyId);
    const { data: p, error } = await query.single();
    if (error) throw error;

    // Customer — busca todos os campos de endereço expostos pela view para o PDF
    let customer: Record<string, any> = { name: 'Cliente' };
    if (p.customer_id) {
      const { data: c } = await supabase
        .from('vw_mod_crm_customers')
        .select('name, phone, email, address, full_address, city, state, zip_code, neighborhood, street_type, street_name, number, complement, reference, document')
        .eq('id', p.customer_id)
        .maybeSingle();
      if (c) customer = c as Record<string, any>;
    }

    // Items
    const { data: items } = await supabase.from('vw_mod_crm_quote_items').select('*').eq('quote_id', id);

    return {
      id: p.id,
      number: p.quote_number || p.id.substring(0, 8).toUpperCase(),
      customer_id: p.customer_id,
      customer_name: (customer.name as string) || 'Cliente',
      customer_phone: customer.phone as string | undefined,
      customer_email: customer.email as string | undefined,
      customer_address: (customer.full_address as string | undefined) || (customer.address as string | undefined),
      customer_bairro: customer.neighborhood as string | undefined,
      customer_cep: customer.zip_code as string | undefined,
      customer_cidade: customer.city as string | undefined,
      customer_state: customer.state as string | undefined,
      customer_document: customer.document as string | undefined,
      customer_reference: customer.reference as string | undefined,
      status: p.status || 'draft',
      total: p.quote_type === 'furniture'
        ? (p.amount_total ?? p.amount_net ?? p.total ?? 0)
        : (p.amount_net ?? p.amount_total ?? p.total ?? 0),
      amount_net: p.amount_net ?? ((p.amount_total ?? 0) - (p.amount_discount ?? 0)),
      gross_amount: p.amount_total,
      discount_amount: p.amount_discount,
      notes: p.notes,
      quote_type: p.quote_type || 'furniture',
      payment_terms: p.payment_terms,
      payment_method_id: p.payment_method_id,
      valid_until: p.valid_until,
      created_at: p.created_at,
      quote_items: (items || []).map(i => mapQuoteItem(i)),
    };
  }

  static async create(payload: Partial<Quotation>, companyId?: string): Promise<Quotation> {
    // Generate quote number
    const timestamp = Date.now().toString(36).toUpperCase();
    const quoteNumber = `ORC-${new Date().getFullYear()}-${timestamp}`;

    const explicitAmountNet = (payload as Record<string, unknown>).amount_net;
    const amountTotal = Number(payload.total || 0);
    const amountDiscount = Number(payload.discount_amount || 0);

    const insertData: Record<string, unknown> = {
      hub_company_id: companyId,
      customer_id: payload.customer_id || null,
      quote_number: quoteNumber,
      status: payload.status || 'draft',
      amount_total: amountTotal,
      amount_discount: amountDiscount,
      amount_net: explicitAmountNet !== undefined
        ? Number(explicitAmountNet)
        : payload.quote_type === 'furniture'
          ? amountTotal
          : amountTotal - amountDiscount,
      notes: payload.notes || null,
      payment_terms: payload.payment_terms || null,
      payment_method_id: payload.payment_method_id || null,
      salesperson_end_user_id: payload.salesperson_id || null,
      valid_until: payload.valid_until || null,
      delivery_forecast: payload.delivery_forecast || null,
      quote_type: payload.quote_type || 'furniture',
    };

    // 🔍 LOG DIAGNÓSTICO (auditoria pré-go-live MOVEIS):
    // Confirma o valor exato sendo enviado ao Supabase. Remover após validação.
    console.log('[SalesRepository.create] 📝 Inserindo orçamento:', {
      quote_number: quoteNumber,
      hub_company_id: companyId,
      customer_id: insertData.customer_id,
      amount_total: insertData.amount_total,
      payload_total: payload.total,
      quote_type: insertData.quote_type,
    });

    const { data, error } = await supabase
      .from('vw_mod_crm_proposals')
      .insert(insertData)
      .select()
      .single();
    if (error) {
      console.error('[SalesRepository.create] ❌ Erro:', error);
      throw error;
    }

    // Insert items if provided
    const items = (payload as Record<string, unknown>).items as unknown[] || payload.quote_items || [];
    if (items.length > 0 && data.id) {
      const itemsToInsert = items.map((item: unknown) => buildItemInsertPayload(item, data.id));

      const { error: itemsError } = await supabase
        .from('vw_mod_crm_quote_items')
        .insert(itemsToInsert);
      if (itemsError) {
        console.error('[SalesRepository Fallback] Error inserting items:', itemsError);
        throw itemsError;
      }
    }

    if (data.quote_type === 'wood') {
      return SupabaseSalesFallback.getById(data.id, companyId);
    }

    return {
      id: data.id,
      number: data.quote_number || quoteNumber,
      customer_id: payload.customer_id || '',
      customer_name: payload.customer_name || 'Cliente',
      status: data.status || 'draft',
      total: data.quote_type === 'furniture'
        ? (data.amount_total ?? data.amount_net ?? 0)
        : (data.amount_net ?? data.amount_total ?? 0),
      quote_type: data.quote_type || 'furniture',
      created_at: data.created_at,
      quote_items: [],
    } as Quotation;
  }

  static async update(id: string, payload: Partial<Quotation>, companyId?: string): Promise<Quotation> {
    const updateData: Record<string, unknown> = {};
    if (payload.customer_id !== undefined) updateData.customer_id = payload.customer_id;
    if (payload.status !== undefined) updateData.status = payload.status;
    if (payload.total !== undefined) updateData.amount_total = payload.total;
    if (payload.discount_amount !== undefined) updateData.amount_discount = payload.discount_amount;
    if (payload.notes !== undefined) updateData.notes = payload.notes;
    if (payload.payment_terms !== undefined) updateData.payment_terms = payload.payment_terms;
    if (payload.payment_method_id !== undefined) updateData.payment_method_id = payload.payment_method_id;
    if (payload.salesperson_id !== undefined) updateData.salesperson_end_user_id = payload.salesperson_id;
    if (payload.valid_until !== undefined) updateData.valid_until = payload.valid_until;
    if (payload.delivery_forecast !== undefined) updateData.delivery_forecast = payload.delivery_forecast;
    const hasExplicitAmountNet = (payload as Record<string, unknown>).amount_net !== undefined;
    if (hasExplicitAmountNet) updateData.amount_net = (payload as Record<string, unknown>).amount_net;

    // Calculate amount_net if total and discount are provided
    if (!hasExplicitAmountNet && (updateData.amount_total !== undefined || updateData.amount_discount !== undefined)) {
      const total = (updateData.amount_total as number) ?? payload.total ?? 0;
      const discount = (updateData.amount_discount as number) ?? payload.discount_amount ?? 0;
      updateData.amount_net = payload.quote_type === 'furniture' ? total : total - discount;
    }

    updateData.updated_at = new Date().toISOString();

    let query = supabase.from('vw_mod_crm_proposals').update(updateData).eq('id', id);
    if (companyId) query = query.eq('hub_company_id', companyId);
    const { data, error } = await query.select().single();
    if (error) throw error;

    // Handle items if provided
    const items = (payload as Record<string, unknown>).items as unknown[] || payload.quote_items;
    if (items && items.length > 0) {
      // Delete existing items and re-insert
      await supabase.from('vw_mod_crm_quote_items').delete().eq('quote_id', id);

      const itemsToInsert = items.map((item: unknown) => buildItemInsertPayload(item, id));

      const { error: itemsError } = await supabase
        .from('vw_mod_crm_quote_items')
        .insert(itemsToInsert);
      if (itemsError) {
        console.error('[SalesRepository Fallback] Error updating items:', itemsError);
        throw itemsError;
      }
    }

    if (data.quote_type === 'wood') {
      return SupabaseSalesFallback.getById(data.id, companyId);
    }

    return {
      id: data.id,
      number: data.quote_number,
      customer_id: data.customer_id,
      customer_name: payload.customer_name || '',
      status: data.status,
      total: data.quote_type === 'furniture'
        ? (data.amount_total ?? data.amount_net ?? 0)
        : (data.amount_net ?? data.amount_total ?? 0),
      quote_type: data.quote_type || 'furniture',
      created_at: data.created_at,
      quote_items: [],
    } as Quotation;
  }

  static async delete(id: string, companyId?: string): Promise<{ success: boolean }> {
    // Delete items first
    await supabase.from('vw_mod_crm_quote_items').delete().eq('quote_id', id);

    // Delete proposal
    let query = supabase.from('vw_mod_crm_proposals').delete().eq('id', id);
    if (companyId) query = query.eq('hub_company_id', companyId);
    const { error } = await query;
    if (error) throw error;
    return { success: true };
  }
}

export class SalesRepository {
  private static readonly ENDPOINT = '/sales';

  static async list(params: PaginationParams & { type?: string; search?: string; companyId?: string }): Promise<PaginatedResponse<Quotation>> {
    // Madeiras: manter a listagem de orçamentos de madeira ancorada nas views
    // públicas do Supabase. O backend comercial pode estar configurado para outro
    // contexto/nicho e retornar vazio mesmo com registros existentes no banco.
    if (!HAS_BACKEND || params.type === 'wood') {
      console.log('[SalesRepository] 🔄 Usando fallback Supabase direto (backend não configurado)');
      return SupabaseSalesFallback.list(params);
    }
    const { data } = await api.get<PaginatedResponse<Quotation>>(this.ENDPOINT, { params });
    return data;
  }

  static async getById(id: string, companyId?: string): Promise<Quotation> {
    if (!HAS_BACKEND) return SupabaseSalesFallback.getById(id, companyId);
    const { data } = await api.get<Quotation>(`${this.ENDPOINT}/${id}`, { params: { companyId } });
    return data;
  }

  static async create(payload: Partial<Quotation>, companyId?: string): Promise<Quotation> {
    if (!HAS_BACKEND) {
      console.log('[SalesRepository] 🔄 Criando orçamento via Supabase direto');
      return SupabaseSalesFallback.create(payload, companyId);
    }
    const { data } = await api.post<Quotation>(this.ENDPOINT, payload, { params: { companyId } });
    return data;
  }

  static async update(id: string, payload: Partial<Quotation>, companyId?: string): Promise<Quotation> {
    if (!HAS_BACKEND) {
      console.log('[SalesRepository] 🔄 Atualizando orçamento via Supabase direto');
      return SupabaseSalesFallback.update(id, payload, companyId);
    }
    const { data } = await api.patch<Quotation>(`${this.ENDPOINT}/${id}`, payload, { params: { companyId } });
    return data;
  }

  static async delete(id: string, companyId?: string): Promise<{ success: boolean }> {
    if (!HAS_BACKEND) {
      console.log('[SalesRepository] 🔄 Excluindo orçamento via Supabase direto');
      return SupabaseSalesFallback.delete(id, companyId);
    }
    const { data } = await api.delete(`${this.ENDPOINT}/${id}`, { params: { companyId } });
    return data;
  }
}
