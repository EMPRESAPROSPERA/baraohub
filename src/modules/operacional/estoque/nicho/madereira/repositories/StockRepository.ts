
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
    BALANCES_BY_LENGTH: TABLES.BALANCES_BY_LENGTH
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

    if (essence && essence !== 'all') {
       query = query.ilike('material', `%${essence}%`); 
    }
    
    if (caliber) query = query.ilike('name', `%${caliber}%`); 

    if (categoryId) {
      if (Array.isArray(categoryId)) {
           query = query.in('category_id', categoryId);
      } else {
           query = query.eq('category_id', categoryId);
      }
    }
    if (unit) query = query.eq('unit_of_measure', unit);
    if (tags) {
       const term = tags.replace(/'/g, "''").trim();
       // Busca na array de tags OU na descrição OU no nome (fallback caso não usem tags)
       query = query.or(`tags.cs.{${term}},description.ilike.%${term}%,name.ilike.%${term}%`);
    }
    
    // 3. Paginação
    if (pageSize > 0) {
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);
    }
    
    // 4. Executar Query Principal
    const { data: items, error, count } = await query.order('name');

    if (error) throw error;
    if (!items || items.length === 0) return { items: [], count: count || 0 };

    const itemIds = items.map(i => i.id);
    const categoryIds = [...new Set(items.map(i => i.category_id).filter(Boolean))];

    // 5. Hydration (Buscar Relacionamentos)
    // Isso abstrai a complexidade do Frontend
    const [stockBalancesRes, fiscalDataRes, categoriesRes] = await Promise.all([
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
        .eq('hub_company_id', companyId) 
    ]);

    // 6. Map & Merge
    const stockMap = new Map((stockBalancesRes.data || []).map(s => [s.product_id, s]));
    const fiscalMap = new Map((fiscalDataRes.data || []).map(f => [f.product_id, f]));
    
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

      return {
        ...item,
        current_quantity: stockMap.get(item.id)?.quantity || 0,
        sellPrice: item.sale_price || 0,
        costPrice: item.cost_price || 0,
        category_name: getCategoryPath(item.category_id), // Now returns full path e.g. "Madeiras > Compensados"
        dof_required: fiscal?.dof_required || false,
        ncm: fiscal?.ncm || '',
        is_wood: item.is_wood,
        dimension_schema: (category as any)?.dimension_schema || 'general'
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
        material: data.material,
        madeira_id: data.madeira_id,
        processing_type: data.processing_type,
        unit_of_measure: data.unit_of_measure,
        height: data.height ? parseFloat(data.height) : null,
        width: data.width ? parseFloat(data.width) : null,
        length: data.length ? parseFloat(data.length) : null,
        net_weight: data.net_weight ? parseFloat(data.net_weight) : null,
        gross_weight: data.gross_weight ? parseFloat(data.gross_weight) : null,
        supplier_code: data.supplier_code,
        is_active: data.is_active,
        tags: data.tags,
        category_id: data.category_id,
        planing_surcharge_percent: data.planing_surcharge_percent,
        is_wood: data.is_wood
        // qr_code: data.qr_code // Removido pois não existe na view de escrita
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
