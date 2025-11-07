import { Deal, DealType } from '../models/Deal';
import { StandardDeal } from '../models/StandardDeal';
import { ProposalDeal } from '../models/ProposalDeal';
import { DealRepository } from '../repositories/DealRepository';
import { DealFactory } from '../factories/DealFactory';
import { ProposalDealFactory } from '../factories/ProposalDealFactory';

// 🔧 INTERFACES PARA O SERVIÇO

export interface CreateDealRequest {
  type: DealType;
  title: string;
  stage: string;
  funnelId: string;
  assignedTo: string;
  createdBy: string;
  
  // Para StandardDeal
  companyId?: string;
  value?: number;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  
  // Para ProposalDeal
  clientData?: any;
  proposalData?: any;
}

export interface UpdateDealRequest {
  title?: string;
  stage?: string;
  assignedTo?: string;
  value?: number;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  
  // Campos específicos para propostas
  observations?: string;
  estimatedValue?: number;
}

export interface DealQueryOptions {
  funnelId?: string;
  assignedTo?: string;
  createdBy?: string;
  type?: DealType;
  stage?: string;
  limit?: number;
  offset?: number;
  orderBy?: 'created_at' | 'updated_at' | 'title' | 'value';
  orderDirection?: 'asc' | 'desc';
}

export interface DealStats {
  total: number;
  byType: Record<DealType, number>;
  byStage: Record<string, number>;
  totalValue: number;
  avgValue: number;
}

// 🎯 SERVIÇO PRINCIPAL UNIFICADO
export class DealService {
  private static instance: DealService;
  private repository: DealRepository;

  private constructor() {
    this.repository = DealRepository.getInstance();
  }

  static getInstance(): DealService {
    if (!DealService.instance) {
      DealService.instance = new DealService();
    }
    return DealService.instance;
  }

  // ✅ OPERAÇÕES BÁSICAS

  async findById(id: string): Promise<Deal | null> {
    console.log('🔍 DealService: Buscando deal por ID:', id);
    return this.repository.findById(id);
  }

  async findByFunnel(funnelId: string, options?: DealQueryOptions): Promise<Deal[]> {
    console.log('🔍 DealService: Buscando deals por funil:', funnelId);
    console.log('🔍 DEBUG - DealService.findByFunnel - Input:', {
      funnelId,
      tipo: typeof funnelId,
      options
    });
    
    if (!funnelId || funnelId.trim() === '' || funnelId === 'all') {
      console.log('⚠️ Funil não selecionado, retornando array vazio');
      return [];
    }

    console.log('🔍 DEBUG - Chamando repository.findByFunnel...');
    const deals = await this.repository.findByFunnel(funnelId);
    console.log('🔍 DEBUG - Repository retornou:', {
      count: deals?.length || 0,
      deals: deals,
      first_deal_type: deals?.[0]?.constructor?.name
    });
    
    const filteredDeals = this.applyFilters(deals, options);
    console.log('🔍 DEBUG - Após aplicar filtros:', {
      count: filteredDeals?.length || 0,
      filtered_deals: filteredDeals
    });
    
    return filteredDeals;
  }

  async findByUser(userId: string, options?: DealQueryOptions): Promise<Deal[]> {
    console.log('🔍 DealService: Buscando deals por usuário:', userId);
    
    const [assignedDeals, createdDeals] = await Promise.all([
      this.repository.findByAssignedTo(userId),
      this.repository.findByCreatedBy(userId)
    ]);

    // Remover duplicatas e aplicar filtros
    const uniqueDeals = this.removeDuplicates([...assignedDeals, ...createdDeals]);
    return this.applyFilters(uniqueDeals, options);
  }

  async create(request: CreateDealRequest): Promise<Deal> {
    console.log('🚀 DealService: Criando deal:', request);

    // Validar requisição
    this.validateCreateRequest(request);

    let deal: Deal;

    if (request.type === DealType.STANDARD) {
      // Buscar empresa
      const { supabase } = await import('@/integrations/supabase/client');
      const { data: company } = await supabase
        .from('mod_comercial_crm_companies')
        .select('*')
        .eq('id', request.companyId)
        .single();

      if (!company) {
        throw new Error('Empresa não encontrada');
      }

      deal = DealFactory.createStandardDeal({
        title: request.title,
        stage: request.stage,
        funnelId: request.funnelId,
        assignedTo: request.assignedTo,
        createdBy: request.createdBy,
        company: this.mapToCompany(company),
        value: request.value || 0,
        priority: request.priority || 'medium'
      });
    } else {
      deal = DealFactory.createProposalDeal({
        title: request.title,
        stage: request.stage,
        funnelId: request.funnelId,
        assignedTo: request.assignedTo,
        createdBy: request.createdBy,
        clientType: request.clientData.type,
        personalData: request.clientData.personalData,
        contactData: request.clientData.contactData,
        financialData: request.clientData.financialData,
        proposalDetails: request.proposalData
      });
    }

    await this.repository.save(deal);
    console.log('✅ Deal criado com sucesso:', deal.getId());
    return deal;
  }

  async update(id: string, request: UpdateDealRequest): Promise<Deal> {
    console.log('🔄 DealService: Atualizando deal:', id, request);

    console.log('🔍 DEBUG - Buscando deal por ID...');
    const deal = await this.repository.findById(id);
    console.log('🔍 DEBUG - Deal encontrado:', deal);
    console.log('🔍 DEBUG - Deal type:', typeof deal);
    console.log('🔍 DEBUG - Deal constructor:', deal?.constructor?.name);
    
    if (!deal) {
      throw new Error('Deal não encontrado');
    }

    console.log('🔍 DEBUG - Aplicando atualizações...');
    // Aplicar atualizações baseadas no tipo
    if (request.title !== undefined) {
      console.log('🔍 DEBUG - Atualizando title para:', request.title);
      deal.updateTitle(request.title);
    }

    if (request.stage !== undefined) {
      console.log('🔍 DEBUG - Atualizando stage para:', request.stage);
      await deal.updateStage(request.stage);
    }

    if (request.assignedTo !== undefined) {
      console.log('🔍 DEBUG - Atualizando assignedTo para:', request.assignedTo);
      await deal.assignTo(request.assignedTo);
    }

    // Atualizações específicas por tipo
    if (deal instanceof StandardDeal) {
      if (request.value !== undefined) {
        deal.updateValue(request.value);
      }
    } else if (deal instanceof ProposalDeal) {
      if (request.observations !== undefined) {
        deal.updateObservations(request.observations);
      }
      if (request.estimatedValue !== undefined) {
        deal.updateEstimatedValue(request.estimatedValue);
      }
      if (request.priority !== undefined) {
        deal.updatePriority(request.priority);
      }
    }

    console.log('🔍 DEBUG - Salvando deal atualizado...');
    await this.repository.save(deal);
    console.log('✅ Deal atualizado com sucesso');
    console.log('🔍 DEBUG - Deal final a ser retornado:', deal);
    console.log('🔍 DEBUG - Deal final type:', typeof deal);
    console.log('🔍 DEBUG - Deal final constructor:', deal?.constructor?.name);
    return deal;
  }

  async delete(id: string): Promise<void> {
    console.log('🗑️ DealService: Deletando deal:', id);
    
    const deal = await this.repository.findById(id);
    if (!deal) {
      throw new Error('Deal não encontrado');
    }

    await this.repository.delete(id);
    console.log('✅ Deal deletado com sucesso');
  }

  // ✅ OPERAÇÕES ESPECIALIZADAS

  async createProposalFromForm(formData: any, userId: string): Promise<ProposalDeal> {
    console.log('📝 DealService: Criando proposta a partir de formulário');
    
    const proposal = DealFactory.createFromFormData(formData, userId);
    await this.repository.save(proposal);
    
    return proposal;
  }

  async migrateStandardDealToProposal(standardDealId: string): Promise<ProposalDeal> {
    console.log('🔄 DealService: Migrando deal padrão para proposta:', standardDealId);
    
    const standardDeal = await this.repository.findById(standardDealId);
    if (!standardDeal || !(standardDeal instanceof StandardDeal)) {
      throw new Error('Deal padrão não encontrado');
    }

    return ProposalDealFactory.createFromStandardDeal(standardDeal);
  }

  async findProposalsFromDeal(originalDealId: string): Promise<ProposalDeal[]> {
    console.log('🔍 DealService: Buscando propostas originadas de deal:', originalDealId);
    return ProposalDealFactory.findProposalsFromDeal(originalDealId);
  }

  // ✅ OPERAÇÕES EM LOTE

  async bulkUpdateStage(dealIds: string[], newStage: string): Promise<Deal[]> {
    console.log('🔄 DealService: Atualizando stage em lote:', dealIds.length, 'deals');
    
    const deals = await Promise.all(
      dealIds.map(id => this.repository.findById(id))
    );

    const validDeals = deals.filter(deal => deal !== null) as Deal[];
    
    await Promise.all(
      validDeals.map(deal => deal.updateStage(newStage))
    );

    await Promise.all(
      validDeals.map(deal => this.repository.save(deal))
    );

    return validDeals;
  }

  async bulkAssign(dealIds: string[], assignedTo: string): Promise<Deal[]> {
    console.log('👤 DealService: Atribuindo deals em lote:', dealIds.length, 'deals');
    
    const deals = await Promise.all(
      dealIds.map(id => this.repository.findById(id))
    );

    const validDeals = deals.filter(deal => deal !== null) as Deal[];
    
    await Promise.all(
      validDeals.map(deal => deal.assignTo(assignedTo))
    );

    await Promise.all(
      validDeals.map(deal => this.repository.save(deal))
    );

    return validDeals;
  }

  // ✅ RELATÓRIOS E ANALYTICS

  async getStats(options?: DealQueryOptions): Promise<DealStats> {
    console.log('📊 DealService: Calculando estatísticas');
    
    // Buscar todos os deals baseado nos filtros
    let deals: Deal[] = [];
    
    if (options?.funnelId) {
      deals = await this.findByFunnel(options.funnelId, options);
    } else if (options?.assignedTo) {
      deals = await this.findByUser(options.assignedTo, options);
    } else {
      // Implementar busca geral se necessário
      deals = [];
    }

    const byType: Record<DealType, number> = {
      [DealType.STANDARD]: 0,
      [DealType.PROPOSAL]: 0
    };

    const byStage: Record<string, number> = {};
    let totalValue = 0;

    deals.forEach(deal => {
      byType[deal.getType()]++;
      
      const stage = deal.getStage();
      byStage[stage] = (byStage[stage] || 0) + 1;
      
      totalValue += deal.calculateValue();
    });

    return {
      total: deals.length,
      byType,
      byStage,
      totalValue,
      avgValue: deals.length > 0 ? totalValue / deals.length : 0
    };
  }

  async getRecentActivity(userId: string, limit: number = 10): Promise<Deal[]> {
    console.log('📈 DealService: Buscando atividade recente:', userId);
    
    const deals = await this.findByUser(userId, {
      orderBy: 'updated_at',
      orderDirection: 'desc',
      limit
    });

    return deals;
  }

  // ✅ MÉTODOS AUXILIARES PRIVADOS

  private validateCreateRequest(request: CreateDealRequest): void {
    if (!request.title?.trim()) throw new Error('Título é obrigatório');
    if (!request.stage?.trim()) throw new Error('Stage é obrigatório');
    if (!request.funnelId?.trim()) throw new Error('Funil é obrigatório');
    if (!request.assignedTo?.trim()) throw new Error('Responsável é obrigatório');
    if (!request.createdBy?.trim()) throw new Error('Criador é obrigatório');

    if (request.type === DealType.STANDARD) {
      if (!request.companyId?.trim()) throw new Error('Empresa é obrigatória para deals padrão');
    } else if (request.type === DealType.PROPOSAL) {
      if (!request.clientData) throw new Error('Dados do cliente são obrigatórios para propostas');
    }
  }

  private applyFilters(deals: Deal[], options?: DealQueryOptions): Deal[] {
    if (!options) return deals;

    let filtered = deals;

    if (options.type) {
      filtered = filtered.filter(deal => deal.getType() === options.type);
    }

    if (options.stage) {
      filtered = filtered.filter(deal => deal.getStage() === options.stage);
    }

    // Ordenação
    if (options.orderBy) {
      filtered.sort((a, b) => {
        let aValue: any, bValue: any;

        switch (options.orderBy) {
          case 'created_at':
            aValue = a.getCreatedAt();
            bValue = b.getCreatedAt();
            break;
          case 'updated_at':
            aValue = a.getUpdatedAt();
            bValue = b.getUpdatedAt();
            break;
          case 'title':
            aValue = a.getTitle();
            bValue = b.getTitle();
            break;
          case 'value':
            aValue = a.calculateValue();
            bValue = b.calculateValue();
            break;
          default:
            return 0;
        }

        if (aValue < bValue) return options.orderDirection === 'desc' ? 1 : -1;
        if (aValue > bValue) return options.orderDirection === 'desc' ? -1 : 1;
        return 0;
      });
    }

    // Paginação
    if (options.offset || options.limit) {
      const start = options.offset || 0;
      const end = options.limit ? start + options.limit : undefined;
      filtered = filtered.slice(start, end);
    }

    return filtered;
  }

  private removeDuplicates(deals: Deal[]): Deal[] {
    const uniqueMap = new Map<string, Deal>();
    deals.forEach(deal => {
      uniqueMap.set(deal.getId(), deal);
    });
    return Array.from(uniqueMap.values());
  }

  private mapToCompany(companyData: any): any {
    // Implementar mapeamento completo baseado na interface Company
    return {
      getId: () => companyData.id,
      getName: () => companyData.name,
      getType: () => companyData.type || 'individual',
      getEmail: () => companyData.email,
      getPhone: () => companyData.phone,
      getDocument: () => companyData.document
    };
  }

  // ✅ UTILITÁRIOS PARA COMPATIBILIDADE

  // Método para manter compatibilidade com código existente
  async findByFunnelLegacy(funnelId: string): Promise<any[]> {
    const deals = await this.findByFunnel(funnelId);
    
    // Converter para formato esperado pelo código legado
    return deals.map(deal => ({
      ...deal.getDisplayData(),
      // Campos extras para compatibilidade
      user_id: deal.getCreatedBy(),
      companies: deal instanceof StandardDeal ? {
        id: (deal as any).getCompany().getId(),
        name: (deal as any).getCompany().getName(),
        type: (deal as any).getCompany().getType()
      } : undefined,
      assigned_user: {
        id: deal.getAssignedTo()
      }
    }));
  }
}

// ✅ SINGLETON INSTANCE EXPORT
export const dealService = DealService.getInstance();
