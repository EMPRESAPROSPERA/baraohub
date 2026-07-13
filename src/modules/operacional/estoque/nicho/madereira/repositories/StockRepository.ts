import { HAS_BACKEND, api } from "@/services/api";
import { supabase } from "@/integrations/supabase/client";
import { CATALOG_VIRTUAL_FIELDS } from "@/modules/operacional/catalogo/comum/constants/virtualFields";
import {
  filterAndPaginateCatalogProducts,
} from "@/modules/operacional/catalogo/nicho/madereira/utils/productOperationalGuards";

const CATALOG_VISIBILITY_SCAN_LIMIT = 1000;
const CATALOG_HYDRATION_BATCH_SIZE = 100;

export interface StockFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  essence?: string;
  caliber?: string;
  categoryId?: string | string[];
  unit?: string;
  onlyDof?: boolean;
  tags?: string;
  qrCode?: string;
  onlyOperational?: boolean;
  onlySellable?: boolean;
}

export interface StockMovementEntry {
  product_id: string;
  quantity: number;
  movement_type: 'entrada' | 'saida';
  length?: number;
  width?: number;
  thickness?: number;
  reason?: string;
  order_reference?: string;
  cost_center?: string;
  location?: string;
  unit_price?: number;
  total_amount?: number;
  movement_date?: string;
  predicted_quantity?: number;
  realized_quantity?: number;
  variance?: number;
}

export type StockMovement = StockMovementEntry;

/**
 * Stock Repository (Conector de Estoque)
 * 
 * Suporta dois modos:
 * - API Backend (quando VITE_API_URL configurada)
 * - Supabase direto (fallback quando backend não disponível)
 */
export class StockRepository {
  private async hydrateCatalogOperationalFields(companyId: string, items: Record<string, unknown>[]) {
    const ids = items.map((item) => String(item.id || '')).filter(Boolean);
    if (ids.length === 0) return items;

    const operationalRows: Record<string, unknown>[] = [];
    for (let index = 0; index < ids.length; index += CATALOG_HYDRATION_BATCH_SIZE) {
      const batchIds = ids.slice(index, index + CATALOG_HYDRATION_BATCH_SIZE);
      const { data, error } = await supabase
        .schema('mod_stock')
        .from('catalog_items')
        .select('id,status,is_active,sale_price')
        .eq('hub_company_id', companyId)
        .in('id', batchIds);

      if (error) {
        console.warn('[StockRepository] Falha ao hidratar status operacional do catálogo:', error.message);
        continue;
      }
      operationalRows.push(...((data || []) as Record<string, unknown>[]));
    }

    const byId = new Map(operationalRows.map((row) => [String(row.id), row]));
    return items.map((item) => ({
      ...item,
      ...(byId.get(String(item.id)) || {}),
    }));
  }

  async getCatalogItems(companyId: string, filters: StockFilters) {
    // [P0 FIX] Bypass HAS_BACKEND para catálogo: API NestJS externa (nexus-api) está
    // legada/offline. Fonte oficial é Supabase (vw_mod_stock_catalog_items).
    // Não remover este bypass sem validar que o backend NestJS está ativo e populado.
    // if (HAS_BACKEND) {
    //   const { data } = await api.get('/products', { params: { ...filters, companyId } });
    //   return { items: data.items, count: data.total };
    // }

    let query = supabase
      .from('vw_mod_stock_catalog_items')
      .select('*', { count: 'exact' })
      .eq('hub_company_id', companyId)
      .eq('is_active', true);

    if (filters.search) {
      query = query.or(`name.ilike.%${filters.search}%,sku.ilike.%${filters.search}%`);
    }
    if (filters.categoryId) {
      const ids = Array.isArray(filters.categoryId) ? filters.categoryId : [filters.categoryId];
      query = query.in('category_id', ids);
    }

    const page = filters.page || 1;
    const pageSize = filters.pageSize || 50;
    const from = (page - 1) * pageSize;
    const usesOperationalVisibility = filters.onlySellable || filters.onlyOperational;
    query = usesOperationalVisibility
      ? query.range(0, CATALOG_VISIBILITY_SCAN_LIMIT - 1).order('name')
      : query.range(from, from + pageSize - 1).order('name');

    const { data, error, count } = await query;
    if (error) throw error;

    let items = await this.hydrateCatalogOperationalFields(companyId, (data || []) as Record<string, unknown>[]);
    if (usesOperationalVisibility) {
      return filterAndPaginateCatalogProducts(items, filters, page, pageSize);
    }

    return { items, count: count || 0 };
  }

  async getDashboardStats(companyId: string) {
    if (HAS_BACKEND) {
      const { data } = await api.get('/stock/stats', { params: { companyId } });
      return data;
    }

    const { data: items, error } = await supabase
      .from('vw_mod_stock_catalog_items')
      .select('id, cost_price, sale_price, stock_quantity, min_stock, is_active')
      .eq('hub_company_id', companyId)
      .eq('is_active', true);

    if (error) throw error;

    return {
      totalProducts: items?.length || 0,
      totalCost: items?.reduce((s, i: any) => s + (Number(i.cost_price) || 0) * (Number(i.stock_quantity) || 0), 0) || 0,
      totalSell: items?.reduce((s, i: any) => s + (Number(i.sale_price) || 0) * (Number(i.stock_quantity) || 0), 0) || 0,
      criticalProducts: items?.filter((i: any) => (Number(i.stock_quantity) || 0) <= (Number(i.min_stock) || 0)).length || 0,
    };
  }

  async getAllBalances(companyId: string) {
    if (HAS_BACKEND) {
      const { data } = await api.get('/stock/balances', { params: { companyId } });
      return data || [];
    }

    const { data, error } = await supabase
      .from('vw_mod_stock_balances')
      .select('*')
      .eq('hub_company_id', companyId);

    if (error) throw error;
    return data || [];
  }

  async getProductDimensionBalances(companyId: string, productId: string) {
    if (HAS_BACKEND) {
      const { data } = await api.get(`/stock/balances/${productId}`, { params: { companyId } });
      return data || [];
    }

    const { data, error } = await supabase
      .from('vw_mod_stock_dimension_balances')
      .select('*')
      .eq('hub_company_id', companyId)
      .eq('product_id', productId);

    if (error) throw error;
    return data || [];
  }

  async upsertProduct(companyId: string, productData: Record<string, unknown>, editingId?: string) {
    const payload: Record<string, unknown> = { ...productData, hub_company_id: companyId };
    

    if (HAS_BACKEND) {
      if (editingId) {
        const { data: response } = await api.patch(`/products/${editingId}`, payload);
        return response;
      }
      const { data: response } = await api.post('/products', payload);
      return response;
    }

    // Supabase fallback: separar categorias (N:N) e blindar contra qualquer campo não físico
    // usando a fonte única CATALOG_VIRTUAL_FIELDS (ver constants/virtualFields.ts).
    const rawCategories = (payload as Record<string, unknown>).categories;
    const rawMeasurements = (payload as Record<string, unknown>).measurements;
    const catalogPayload: Record<string, unknown> = { ...payload };
    for (const field of CATALOG_VIRTUAL_FIELDS) {
      delete catalogPayload[field];
    }
    // 'categories' não está em VIRTUAL_FIELDS porque o hook injeta como N:N — remover aqui também
    delete catalogPayload.categories;

    const categoryIds: string[] = Array.isArray(rawCategories)
      ? (rawCategories as unknown[]).filter((c): c is string => typeof c === 'string' && !!c)
      : [];

    let result: Record<string, unknown> & { id?: string };
    if (editingId) {
      const { data, error } = await supabase
        .schema('mod_stock')
        .from('catalog_items')
        .update(catalogPayload)
        .eq('id', editingId)
        .select()
        .single();
      if (error) throw error;
      result = data;
    } else {
      const { data, error } = await supabase
        .schema('mod_stock')
        .from('catalog_items')
        .insert(catalogPayload)
        .select()
        .single();
      if (error) throw error;
      result = data;
    }

    // Sync N:N em mod_stock.catalog_item_categories
    // Helper para diagnosticar discrepâncias de schema entre deployments
    // (ex.: tabela antiga `item_categories` ainda referenciada, ou nova `catalog_item_categories` ausente do schema cache).
    const describeCategoriesError = (
      op: 'DELETE' | 'INSERT',
      err: { message?: string; code?: string; details?: string; hint?: string }
    ) => {
      const raw = err?.message || '';
      const isMissing = /not find the table|does not exist|schema cache/i.test(raw);
      const mentionsLegacy = /item_categories(?!_)/i.test(raw) && !/catalog_item_categories/i.test(raw);
      const prefix = `[StockRepository:${op} mod_stock.catalog_item_categories]`;
      if (isMissing && mentionsLegacy) {
        return `${prefix} Schema desatualizado: deployment ainda referencia 'mod_stock.item_categories' (tabela antiga). Esperado: 'mod_stock.catalog_item_categories'. Original: ${raw}`;
      }
      if (isMissing) {
        return `${prefix} Tabela 'mod_stock.catalog_item_categories' não encontrada no schema cache do PostgREST. Verifique se a migração foi aplicada neste ambiente e recarregue o schema (NOTIFY pgrst, 'reload schema'). Original: ${raw}`;
      }
      return `${prefix} Falha ao sincronizar categorias. code=${err?.code ?? 'n/a'} details=${err?.details ?? 'n/a'} hint=${err?.hint ?? 'n/a'} message=${raw}`;
    };

    const itemId = editingId ?? result?.id;
    if (itemId) {
      const { error: delErr } = await supabase
        .schema('mod_stock')
        .from('catalog_item_categories')
        .delete()
        .eq('catalog_item_id', itemId);
      if (delErr) throw new Error(describeCategoriesError('DELETE', delErr));

      if (categoryIds.length > 0) {
        const rows = categoryIds.map((cid) => ({
          catalog_item_id: itemId,
          category_id: cid,
        }));
        const { error: insErr } = await supabase
          .schema('mod_stock')
          .from('catalog_item_categories')
          .insert(rows);
        if (insErr) throw new Error(describeCategoriesError('INSERT', insErr));
      }
    }

    // Sync N:N em mod_stock.catalog_item_measurements (STOCK / PRICING / LOGISTICS)
    if (itemId) {
      const measurements = Array.isArray(rawMeasurements) ? (rawMeasurements as unknown[]) : [];
      const { error: delMErr } = await supabase
        .schema('mod_stock')
        .from('catalog_item_measurements' as any)
        .delete()
        .eq('catalog_item_id', itemId);
      if (delMErr) throw new Error(`[StockRepository:DELETE catalog_item_measurements] ${delMErr.message}`);

      const isUuid = (v: unknown) =>
        typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

      const validRows = measurements
        .map((raw) => {
          const m = raw as Record<string, unknown>;
          if (!m || !m.role || !m.uomCode || String(m.uomCode).trim() === '') return null;
          const role = String(m.role).toUpperCase();
          const metric = String(m.metric || 'DEFAULT').toUpperCase();
          if (!['STOCK', 'PRICING', 'LOGISTICS'].includes(role)) return null;
          if (!['DEFAULT', 'WEIGHT', 'VOLUME', 'OTHER'].includes(metric)) return null;
          return {
            hub_company_id: companyId,
            catalog_item_id: itemId,
            role,
            metric,
            schema_id: isUuid(m.schemaId) ? (m.schemaId as string) : null,
            uom_code: String(m.uomCode).trim(),
            dim_1: m.dim_1 != null ? Number(m.dim_1) : m.dim1 != null ? Number(m.dim1) : null,
            dim_2: m.dim_2 != null ? Number(m.dim_2) : m.dim2 != null ? Number(m.dim2) : null,
            dim_3: m.dim_3 != null ? Number(m.dim_3) : m.dim3 != null ? Number(m.dim3) : null,
          };
        })
        .filter(Boolean) as Array<Record<string, unknown>>;

      if (validRows.length > 0) {
        const { error: insMErr } = await supabase
          .schema('mod_stock')
          .from('catalog_item_measurements' as any)
          .insert(validRows as any);
        if (insMErr) throw new Error(`[StockRepository:INSERT catalog_item_measurements] ${insMErr.message}`);
      }
    }

    return result;
  }

  async createMovement(companyId: string, userId: string, movData: StockMovementEntry) {
    if (HAS_BACKEND) {
      const { data: response } = await api.post('/stock/movements', movData, { params: { companyId } });
      return response;
    }

    const { data, error } = await supabase
      .from('vw_mod_stock_movements')
      .insert({
        hub_company_id: companyId,
        user_id: userId,
        product_id: movData.product_id,
        movement_type: movData.movement_type,
        quantity: movData.quantity,
        reason: movData.reason || null,
        order_reference: movData.order_reference || null,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async getProductById(productId: string, companyId: string) {
    if (HAS_BACKEND) {
      const { data } = await api.get(`/products/${productId}`, { params: { companyId } });
      return data;
    }

    const { data: base, error } = await supabase
      .from('vw_mod_stock_catalog_items')
      .select('*')
      .eq('id', productId)
      .eq('hub_company_id', companyId)
      .single();

    if (error) throw error;
    if (!base) return null;

    // Hidratar N:N de categorias para o wizard
    const { data: catLinks } = await (supabase as any)
      .schema('mod_stock')
      .from('catalog_item_categories')
      .select('category_id')
      .eq('catalog_item_id', productId);

    const categoryIds = (catLinks || [])
      .map((r: any) => r.category_id)
      .filter(Boolean);

    // Hidratar measurements (STOCK / PRICING / LOGISTICS) reais do banco
    const { data: measRows } = await (supabase as any)
      .schema('mod_stock')
      .from('catalog_item_measurements')
      .select('role, metric, schema_id, uom_code, dim_1, dim_2, dim_3')
      .eq('catalog_item_id', productId);

    const measurements = (measRows || []).map((r: any) => ({
      role: r.role,
      metric: r.metric,
      schemaId: r.schema_id ?? 'general',
      uomCode: r.uom_code,
      dim_1: r.dim_1,
      dim_2: r.dim_2,
      dim_3: r.dim_3,
    }));

    // Hidratar campos físicos que a view vw_mod_stock_catalog_items não expõe
    // (status, material, weight_kg, volume_l, sales_unit_id, stock_unit_id) lendo
    // direto da tabela base. Sem isso o wizard reabre vazio mesmo com dados gravados.
    const { data: extra } = await (supabase as any)
      .schema('mod_stock')
      .from('catalog_items')
      .select('status, material, weight_kg, volume_l, sales_unit_id, stock_unit_id')
      .eq('id', productId)
      .maybeSingle();

    return {
      ...base,
      ...(extra || {}),
      categoryIds,
      categories: categoryIds,
      sku_readable: (base as any).sku,
      tags: [],
      measurements,
    };
  }

  async getStockMovements(companyId: string, filters: Record<string, unknown> = {}) {
    if (HAS_BACKEND) {
      const { data } = await api.get('/stock/movements', { params: { ...filters, companyId } });
      return data;
    }

    const { data, error } = await supabase
      .from('vw_mod_stock_movements')
      .select('*')
      .eq('hub_company_id', companyId)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) throw error;
    return { items: data || [], total: data?.length || 0 };
  }

  async adjustStock(
    productId: string,
    newQuantity: number,
    lengths: unknown = [],
    reason: string = 'Inventário',
    companyId: string,
    dofId?: string
  ) {
    if (HAS_BACKEND) {
      const { data } = await api.post('/stock/adjust', {
        productId, newQuantity, reason, lengths, dofId
      }, { params: { companyId } });
      return data;
    }

    // Fallback: create adjustment movement
    const { data: current } = await supabase
      .from('vw_mod_stock_catalog_items')
      .select('current_stock')
      .eq('id', productId)
      .single();

    const currentQty = current?.current_stock || 0;
    const diff = newQuantity - currentQty;

    if (diff !== 0) {
      const { data, error } = await supabase
        .from('vw_mod_stock_movements')
        .insert({
          hub_company_id: companyId,
          product_id: productId,
          movement_type: diff > 0 ? 'entrada' : 'saida',
          quantity: Math.abs(diff),
          reason: reason,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    }

    return { success: true, message: 'No adjustment needed' };
  }

  async getCompanyDofBreakdown(companyId: string) {
    if (HAS_BACKEND) {
      const { data } = await api.get('/stock/dof-breakdown', { params: { companyId } });
      return data || [];
    }

    const { data, error } = await supabase
      .from('vw_mod_stock_dof_lotes')
      .select('*')
      .eq('hub_company_id', companyId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  async getBalancesByLength(companyId: string, productId: string, _includeZeros: boolean = false) {
    return this.getProductDimensionBalances(companyId, productId);
  }
}

export const stockRepository = new StockRepository();
