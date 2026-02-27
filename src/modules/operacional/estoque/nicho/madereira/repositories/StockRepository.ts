
import { api } from "@/services/api";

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
  predicted_quantity?: number;
  realized_quantity?: number;
  variance?: number;
}

export type StockMovement = StockMovementEntry;

/**
 * Stock Repository (Conector de Estoque)
 * 
 * Centraliza toda a lógica de acesso a dados do módulo de Estoque/Madeireira.
 * Nomes de tabelas e queries complexas residem APENAS aqui.
 * 
 * MIGRADO: Agora utiliza o Backend NestJS API em vez de Supabase direto.
 */
export class StockRepository {
  /**
   * Busca itens do catálogo com filtros avançados.
   */
  async getCatalogItems(companyId: string, filters: StockFilters) {
    const { data } = await api.get('/products', {
      params: {
        ...filters,
        companyId
      }
    });

    // O Backend já retorna os itens hidratados e formatados
    return {
      items: data.items,
      count: data.total
    };
  }

  /**
   * Obtém estatísticas do dashboard de estoque.
   */
  async getDashboardStats(companyId: string) {
    const { data } = await api.get('/stock/stats', {
      params: { companyId }
    });
    return data;
  }

  /**
   * Busca todos os saldos por dimensão (comprimento) da empresa.
   */
  async getAllBalances(companyId: string) {
    const { data } = await api.get('/stock/balances', {
      params: { companyId }
    });
    return data || [];
  }

  /**
   * Busca os saldos por dimensão (comprimento) de um produto.
   */
  async getProductDimensionBalances(companyId: string, productId: string) {
    const { data } = await api.get(`/stock/balances/${productId}`, {
      params: { companyId }
    });
    return data || [];
  }

  /**
   * Cria ou Atualiza um Produto.
   */
  async upsertProduct(companyId: string, data: unknown, editingId?: string) {
    const payload = {
      ...data,
      hub_company_id: companyId
    };

    if ('inventory_type' in payload) {
      delete payload.inventory_type;
    }

    if (editingId) {
      const { data: response } = await api.patch(`/products/${editingId}`, payload);
      return response;
    } else {
      const { data: response } = await api.post('/products', payload);
      return response;
    }
  }

  /**
   * Registra uma nova movimentação de estoque.
   */
  async createMovement(companyId: string, userId: string, data: StockMovementEntry) {
    const { data: response } = await api.post('/stock/movements', data, {
      params: { companyId }
    });
    return response;
  }

  /**
   * Busca um produto por ID (Hidratação completa).
   */
  async getProductById(productId: string, companyId: string) {
    const { data } = await api.get(`/products/${productId}`, {
      params: { companyId }
    });
    return data;
  }

  /**
   * Busca histórico de movimentações.
   */
  async getStockMovements(companyId: string, filters: unknown = {}) {
    const { data } = await api.get('/stock/movements', {
      params: {
        ...filters,
        companyId
      }
    });
    return data;
  }

  /**
   * Realiza ajuste de inventário.
   */
  async adjustStock(
    productId: string, 
    newQuantity: number, 
    lengths: unknown = [], 
    reason: string = 'Inventário',
    companyId: string,
    dofId?: string
  ) {
    const { data } = await api.post('/stock/adjust', {
      productId,
      newQuantity,
      reason,
      lengths, // Array de { length, quantity }
      dofId
    }, {
      params: { companyId }
    });
    return data;
  }

  /**
   * Busca o detalhamento de estoque por DOF para toda a empresa.
   */
  async getCompanyDofBreakdown(companyId: string) {
    const { data } = await api.get('/stock/dof-breakdown', {
      params: { companyId }
    });
    return data || [];
  }

  /**
   * Busca saldos detalhados por comprimento (Alias para getProductDimensionBalances).
   */
  async getBalancesByLength(companyId: string, productId: string, includeZeros: boolean = false) {
    return this.getProductDimensionBalances(companyId, productId);
  }
}

// Export singleton instance
export const stockRepository = new StockRepository();
