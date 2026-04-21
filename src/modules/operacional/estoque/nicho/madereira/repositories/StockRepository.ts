import { api, HAS_BACKEND } from "@/services/api";
import { supabase } from "@/integrations/supabase/client";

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
  async getCatalogItems(companyId: string, filters: StockFilters) {
    if (HAS_BACKEND) {
      const { data } = await api.get('/products', { params: { ...filters, companyId } });
      return { items: data.items, count: data.total };
    }

    let query = supabase
      .from('vw_mod_stock_catalog_items')
      .select('*', { count: 'exact' })
      .eq('hub_company_id', companyId);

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
    query = query.range(from, from + pageSize - 1).order('name');

    const { data, error, count } = await query;
    if (error) throw error;
    return { items: data || [], count: count || 0 };
  }

  async getDashboardStats(companyId: string) {
    if (HAS_BACKEND) {
      const { data } = await api.get('/stock/stats', { params: { companyId } });
      return data;
    }

    const { data: items, error } = await supabase
      .from('vw_mod_stock_catalog_items')
      .select('id, cost_price, sell_price, current_stock, min_stock')
      .eq('hub_company_id', companyId);

    if (error) throw error;

    return {
      totalProducts: items?.length || 0,
      totalCost: items?.reduce((s, i) => s + ((i.cost_price || 0) * (i.current_stock || 0)), 0) || 0,
      totalSell: items?.reduce((s, i) => s + ((i.sell_price || 0) * (i.current_stock || 0)), 0) || 0,
      criticalProducts: items?.filter(i => (i.current_stock || 0) <= (i.min_stock || 0)).length || 0,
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
    if ('inventory_type' in payload) delete payload.inventory_type;

    if (HAS_BACKEND) {
      if (editingId) {
        const { data: response } = await api.patch(`/products/${editingId}`, payload);
        return response;
      }
      const { data: response } = await api.post('/products', payload);
      return response;
    }

    // Supabase fallback: separar categorias (N:N) e blindar contra qualquer campo não físico
    const {
      categories,
      category_id: _category_id,
      categoryIds: _categoryIds,
      costPrice: _costPrice,
      sellPrice: _sellPrice,
      minStock: _minStock,
      currentStock: _currentStock,
      species_catalog: _species_catalog,
      stock_balances: _stock_balances,
      units: _units,
      catalog_fiscal_data: _catalog_fiscal_data,
      item_tags: _item_tags,
      item_categories: _item_categories,
      sku_readable: _sku_readable,
      sku_hash: _sku_hash,
      commercial_unit: _commercial_unit,
      effective_stock_quantity: _effective_stock_quantity,
      dimension_stock_sum: _dimension_stock_sum,
      has_stock_ordering: _has_stock_ordering,
      created_at: _created_at,
      updated_at: _updated_at,
      ...catalogPayload
    } = payload as Record<string, unknown> & {
      categories?: unknown; category_id?: unknown; categoryIds?: unknown;
      costPrice?: unknown; sellPrice?: unknown; minStock?: unknown; currentStock?: unknown;
      species_catalog?: unknown; stock_balances?: unknown; units?: unknown;
      catalog_fiscal_data?: unknown; item_tags?: unknown; item_categories?: unknown;
      sku_readable?: unknown; sku_hash?: unknown; commercial_unit?: unknown;
      effective_stock_quantity?: unknown; dimension_stock_sum?: unknown; has_stock_ordering?: unknown;
      created_at?: unknown; updated_at?: unknown;
    };
    void _category_id; void _categoryIds; void _costPrice; void _sellPrice; void _minStock; void _currentStock;
    void _species_catalog; void _stock_balances; void _units; void _catalog_fiscal_data;
    void _item_tags; void _item_categories; void _sku_readable; void _sku_hash; void _commercial_unit;
    void _effective_stock_quantity; void _dimension_stock_sum; void _has_stock_ordering;
    void _created_at; void _updated_at;
    const categoryIds: string[] = Array.isArray(categories)
      ? (categories as unknown[]).filter((c): c is string => typeof c === 'string' && !!c)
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

    const { data, error } = await supabase
      .from('vw_mod_stock_catalog_items')
      .select('*')
      .eq('id', productId)
      .eq('hub_company_id', companyId)
      .single();

    if (error) throw error;
    return data;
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
