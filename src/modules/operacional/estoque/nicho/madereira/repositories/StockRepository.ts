
import { BaseRepository } from "@/core/repositories/BaseRepository";
import { TABLES } from "@/core/utils/supabase-tables";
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
}

export interface StockMovementEntry {
  product_id: string;
  quantity: number;
  movement_type: 'entrada' | 'saida';
  // Dimensions
  length?: number;
  width?: number;
  thickness?: number;
  // Metadata
  reason?: string;
  order_reference?: string;
  cost_center?: string;
  location?: string;
  unit_price?: number;
  total_amount?: number;
  movement_date?: string;
}

/**
 * Stock Repository (Conector de Estoque)
 * 
 * Centraliza toda a lógica de acesso a dados do módulo de Estoque/Madeireira.
 * Nomes de tabelas e queries complexas residem APENAS aqui.
 */
export class StockRepository extends BaseRepository {
  // Connector Configuration: Single Source of Truth for Table Names in this Module
  private static RESOURCES = {
    PRODUCTS: TABLES.CATALOG_ITEMS, // 'stock_products' via alias if needed
    STOCK_BALANCES: TABLES.STOCK_BALANCES,
    FISCAL: TABLES.CATALOG_FISCAL,
    CATEGORIES: TABLES.CATEGORIES,
    MOVEMENTS: TABLES.STOCK_MOVEMENTS,
    BALANCES_BY_LENGTH: TABLES.BALANCES_BY_LENGTH,
    SPECIES: TABLES.SPECIES_CATALOG,
    DOF_ITEMS: TABLES.DOF_CARGAS_ERP,
    DOF_LOTES: TABLES.DOF_LOTES
  };

  constructor() {
    super(StockRepository.RESOURCES.PRODUCTS);
  }

  /**
   * Busca itens do catálogo com filtros avançados e dados relacionados preenchidos.
   */
  async getCatalogItems(companyId: string, filters: StockFilters) {
    const { 
      page = 1, 
      pageSize = 50, 
      search = '', 
      essence = '',
      caliber = '',
      categoryId = '',
      unit = '',
      onlyDof = false,
      tags = ''
    } = filters;

    // 1. Query Base
    let query = this.client
      .from(this.table)
      .select('*', { count: 'exact' })
      .eq('hub_company_id', companyId)
      .eq('is_active', true);

    // 2. Aplicar Filtros
    if (search) {
      const term = search.replace(/'/g, "''");
      query = query.or(`name.ilike.%${term}%,sku.ilike.%${term}%`);
    }

    // Material filter removed to avoid errors until M2M join logic is implemented in repository
    
    if (caliber) query = query.ilike('name', `%${caliber}%`); 

    // Category and Unit filtering needs to be adapted for M2M/Normalized. 
    // Temporarily disabling direct column filters to avoid SQL errors.
    if (tags) {
       const term = tags.replace(/'/g, "''").trim();
       query = query.or(`description.ilike.%${term}%,name.ilike.%${term}%`);
    }
    
    // 3. Paginação
    if (pageSize > 0) {
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);
    }
    
    // 4. Executar Query Principal
    const { data: items, error, count } = await query
      .order('has_stock_ordering', { ascending: false })
      .order('name', { ascending: true })
      .order('id', { ascending: true });

    if (error) throw error;
    if (!items || items.length === 0) return { items: [], count: count || 0 };

    const itemIds = items.map(i => i.id);
    const categoryIds = [...new Set(items.map(i => i.category_id).filter(Boolean))];

    // 5. Hydration (Buscar Relacionamentos)
    // Isso abstrai a complexidade do Frontend
    const [stockBalancesRes, fiscalDataRes, categoriesRes, dimensionBalancesRes, speciesRes, dofItemsRes] = await Promise.all([
      this.client
        .from(StockRepository.RESOURCES.STOCK_BALANCES)
        .select('product_id, quantity')
        .in('product_id', itemIds),
      this.client
        .from(StockRepository.RESOURCES.FISCAL)
        .select('product_id, dof_required, ncm')
        .in('product_id', itemIds),
      // Fetch ALL categories to build full hierarchy path
      // This is efficient enough as category trees are rarely > 500 items
      this.client
        .from(StockRepository.RESOURCES.CATEGORIES)
        .select('id, name, parent_id, dimension_schema')
        .eq('hub_company_id', companyId),
      // 5.4 Fetch Dimension Balances (Hydration fix for Catalog Display)
      this.client
        .from(StockRepository.RESOURCES.BALANCES_BY_LENGTH)
        .select('product_id, length, quantity')
        .in('product_id', itemIds)
        .gt('quantity', 0),
      // 5.5 Fetch Species Names (New)
      this.client
        .from(StockRepository.RESOURCES.SPECIES)
        .select('id, popular_name')
        .in('id', items.map(i => i.species_id).filter(Boolean)),
      // 5.6 Fetch Related DOF Items (to get default DOF Number)
      this.client
        .from(StockRepository.RESOURCES.DOF_ITEMS)
        .select('product_id, dof_lote_id')
        .in('product_id', itemIds)
        .order('created_at', { ascending: false }) // Get latest
    ]);

    // 5.7 Fetch DOF Lotes Details
    const dofItems = (dofItemsRes as any)?.data || [];
    const dofLoteIds = [...new Set(dofItems.map((d: any) => d.dof_lote_id).filter(Boolean))];
    
    const { data: dofLotes } = await this.client
        .from(StockRepository.RESOURCES.DOF_LOTES)
        .select('id, dof_number')
        .in('id', dofLoteIds);

    const dofLoteMap = new Map((dofLotes || []).map((l: any) => [l.id, l.dof_number]));
    
    // Map product_id -> default dof_number (via latest dof_item)
    const productDofMap = new Map<string, string>();
    dofItems.forEach((item: any) => {
        if (!productDofMap.has(item.product_id) && item.dof_lote_id) {
            const dofNum = dofLoteMap.get(item.dof_lote_id);
            if (dofNum) productDofMap.set(item.product_id, dofNum);
        }
    });

    // 6. Map & Merge
    // const stockMap = new Map((stockBalancesRes.data || []).map(s => [s.product_id, s])); // Replaced by destructuring
    const stockData = stockBalancesRes.data || [];
    const stockMap = new Map(stockData.map(s => [s.product_id, s.quantity]));
    
    const fiscalMap = new Map((fiscalDataRes.data || []).map(f => [f.product_id, f]));
    const speciesMap = new Map((speciesRes?.data || []).map(s => [s.id, s.popular_name]));

    // Dimension Map & Quantity Sum (Fix for "No Stock")
    const dimensionsMap = new Map<string, number[]>();
    const dimensionsQuantityMap = new Map<string, number>();

    (dimensionBalancesRes?.data || []).forEach((d: any) => {
        // Collect Lengths
        if (!dimensionsMap.has(d.product_id)) {
            dimensionsMap.set(d.product_id, []);
        }
        dimensionsMap.get(d.product_id)?.push(d.length);
        
        // Sum Quantities (Fix: If main stock table fails, try to use dimension sum)
        const currentSum = dimensionsQuantityMap.get(d.product_id) || 0;
        dimensionsQuantityMap.set(d.product_id, currentSum + d.quantity);
    });
    
    // Build Category Path Map
    const allCategories = categoriesRes.data || [];
    const categoryMap = new Map(allCategories.map(c => [c.id, c]));
    
    const getCategoryPath = (id: string | null): string => {
        if (!id) return '';
        const cat = categoryMap.get(id);
        if (!cat) return '';
        
        const parentPath = getCategoryPath(cat.parent_id);
        return parentPath ? `${parentPath} > ${cat.name}` : cat.name;
    };

    const populatedItems = items.map((item: any) => {
      const fiscal = fiscalMap.get(item.id);
      if (onlyDof && !fiscal?.dof_required) return null; 
      
      const category = categoryMap.get(item.category_id);
      
      // Quantity Calculation: Max(MainStock, SumDimensions) to ensure we show stock if dimensions exist
      const mainStockQty = stockMap.get(item.id) || 0;
      const dimStockQty = dimensionsQuantityMap.get(item.id) || 0;
      const finalQuantity = Math.max(mainStockQty, dimStockQty);

      return {
        ...item,
        current_quantity: finalQuantity,
        stockQuantity: finalQuantity, // Frontend alias
        sellPrice: item.sale_price || 0,
        costPrice: item.cost_price || 0,
        category_name: getCategoryPath(item.category_id), // Now returns full path e.g. "Madeiras > Compensados"
        essence_name: speciesMap.get(item.species_id) || '',
        material_name: item.material || '', // Legacy
        dof_required: fiscal?.dof_required || false,
        ncm: fiscal?.ncm || '',
        is_wood: item.is_wood,
        dimension_schema: (category as any)?.dimension_schema || 'general',
        available_dimensions: (dimensionsMap.get(item.id) || []).sort((a: number, b: number) => a - b),
        dof_number: productDofMap.get(item.id) || null
      };
    }).filter(Boolean);

    return { items: populatedItems, count: count || 0 };
  }

  /**
   * Obtém estatísticas reais do estoque (ignorando paginação).
   */
  async getDashboardStats(companyId: string) {
    // 1. Total de Produtos
    const { count: totalProducts } = await this.client
      .from(StockRepository.RESOURCES.PRODUCTS)
      .select('*', { count: 'exact', head: true })
      .eq('hub_company_id', companyId);

    // 2. Valor Total e Valor de Custo
    // Busca dados financeiros básicos dos produtos ativos
    const { data: financialData } = await this.client
        .from(StockRepository.RESOURCES.PRODUCTS)
        .select('cost_price, sale_price, id') // using correct col names: cost_price, sale_price
        .eq('hub_company_id', companyId);

    // Precisa buscar estoque também (em outra tabela ou view)
    // Se a view products já trouxesse o estoque atual seria mais fácil, mas aqui temos que fazer join manual 
    // ou assumir que catalog_items não tem 'current_quantity' persistido.
    // Na migration anterior, não adicionei current_quantity na tabela, ele é calculado.
    // O jeito certo então é buscar os saldos.
    
    // Melhor abordagem: Buscar StockBalances e juntar com preços.
    const { data: stocks } = await this.client
        .from(StockRepository.RESOURCES.STOCK_BALANCES)
        .select('product_id, quantity');
        
    const stockMap = new Map(stocks?.map(s => [s.product_id, s.quantity]) || []);
    
    let totalCost = 0;
    let totalSell = 0;
    
    if (financialData) {
        financialData.forEach(p => {
            const qty = stockMap.get(p.id) || 0;
            if (qty > 0) {
                totalCost += (p.cost_price || 0) * qty;
                totalSell += (p.sale_price || 0) * qty;
            }
        });
    }

    // Critical Products: Count items where qty <= min_stock
    // Note: min_stock is in catalog_items. 
    // We can do this in the loop above.
    // But we need min_stock in the select.
    const { data: productLimits } = await this.client
        .from(StockRepository.RESOURCES.PRODUCTS)
        .select('id, min_stock')
        .eq('hub_company_id', companyId);
        
    let criticalCount = 0;
    if (productLimits) {
        productLimits.forEach(p => {
             const qty = stockMap.get(p.id) || 0;
             // Se min_stock é null ou 0, assumimos padrão 5
             const limit = p.min_stock ?? 5;
             if (qty <= limit) criticalCount++;
        });
    }

    return {
        totalProducts: totalProducts || 0,
        totalCost,
        totalSell,
        criticalProducts: criticalCount
    };
  }

  /**
   * Busca os saldos por dimensão (comprimento) de um produto.
   * Utilizado para exibir opções de tamanho no orçamento.
   */
  async getProductDimensionBalances(companyId: string, productId: string) {
    const { data, error } = await this.client
      .from(StockRepository.RESOURCES.BALANCES_BY_LENGTH)
      .select('length, quantity, width, thickness')
      .eq('hub_company_id', companyId)
      .eq('product_id', productId)
      .gt('quantity', 0) // Apenas itens com saldo
      .order('length', { ascending: true });

    if (error) {
      console.error('[StockRepository] Erro ao buscar saldos por dimensão:', error);
      return [];
    }

    return data || [];
  }

  /**
   * Cria ou Atualiza um Produto
   * Centraliza a lógica de inserção e atualização de dados fiscais.
   */
  async upsertProduct(companyId: string, data: any, editingId?: string) {
      const payload: any = {
        hub_company_id: companyId,
        name: data.name,
        sku: data.sku,
        description: data.description,
        sale_price: data.sale_price ? parseFloat(data.sale_price) : 0,
        cost_price: data.cost_price ? parseFloat(data.cost_price) : 0,
        supplier_code: data.supplier_code,
        is_active: data.is_active,
        height: data.height ? parseFloat(data.height) : null,
        width: data.width ? parseFloat(data.width) : null,
        length: data.length ? parseFloat(data.length) : null,
        net_weight: data.net_weight ? parseFloat(data.net_weight) : null,
        gross_weight: data.gross_weight ? parseFloat(data.gross_weight) : null,
        planing_surcharge_percent: data.planing_surcharge_percent,
        is_wood: data.is_wood
      };

      let result;
      
      if (editingId) {
         // Update
         const { data: updateRes, error: updateError } = await this.client
           .from(this.table)
           .update(payload)
           .eq('id', editingId)
           .select()
           .single();
         
         if (updateError) throw updateError;
         result = updateRes;
      } else {
         // Insert
         const { data: insertRes, error: insertError } = await this.client
           .from(this.table)
           .insert([payload])
           .select()
           .single();
         
         if (insertError) throw insertError;
         result = insertRes;
      }
      
      // Update Fiscal Extension (Side Effect managed by Repository)
      if (data.ncm && result) { 
          const { error: fiscalError } = await this.client
            .from(StockRepository.RESOURCES.FISCAL)
            .upsert({ 
                id: result.id, 
                ncm: data.ncm,
                dof_required: data.dof_required
            });
          
          if (fiscalError) {
              console.error("[StockRepository] Erro ao salvar dados fiscais", fiscalError);
              // We log but don't fail the whole operation if fiscal update fails? 
              // Or should we throw? For now, logging to match previous behavior.
          }
      }

      return result;
  }
  /**
   * Registra uma movimentação de estoque
   */
  async createMovement(companyId: string, userId: string, data: StockMovementEntry) {
      const payload = {
          hub_company_id: companyId,
          user_id: userId,
          product_id: data.product_id,
          movement_type: data.movement_type,
          quantity: data.quantity,
          
          // Dimensions
          length: data.length || 0,
          width: data.width || 0,
          thickness: data.thickness || 0,
          
          // Metadata
          reason: data.reason,
          order_reference: data.order_reference,
          cost_center: data.cost_center,
          location: data.location,
          unit_price: data.unit_price,
          total_amount: data.total_amount,
          created_at: data.movement_date || new Date().toISOString()
      };

      const { error } = await this.client
          .from(StockRepository.RESOURCES.MOVEMENTS)
          .insert([payload]);

      if (error) throw error;
  }

  /**
   * Busca saldos detalhados por comprimento
   */
  async getBalancesByLength(companyId: string, productId: string, includeZeros: boolean = false) {
      let query = this.client
          .from(StockRepository.RESOURCES.BALANCES_BY_LENGTH)
          .select('*')
          .eq('product_id', productId);
      
      if (!includeZeros) {
          query = query.gt('quantity', 0);
      }

      const { data, error } = await query.order('length');
          
      if (error) throw error;
      return data || [];
  }
}

// Export singleton instance or class
export const stockRepository = new StockRepository();
