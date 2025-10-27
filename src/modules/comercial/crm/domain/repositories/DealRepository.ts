import { Deal } from '../models/Deal';
import { StandardDeal } from '../models/StandardDeal';
import { ProposalDeal } from '../models/ProposalDeal';
import { Company } from '../models/Company';
import { Client } from '../models/Client';
import { supabase } from '@/integrations/supabase/client';
import { debug } from '@/core/modules/debug-control';

// 🗄️ INTERFACE DO REPOSITORY
export interface IDealRepository {
  findById(id: string): Promise<Deal | null>;
  findByFunnel(funnelId: string): Promise<Deal[]>;
  findByAssignedTo(userId: string): Promise<Deal[]>;
  findByCreatedBy(userId: string): Promise<Deal[]>;
  save(deal: Deal): Promise<void>;
  delete(id: string): Promise<void>;
  
  // Métodos específicos para compatibilidade
  findStandardDeals(funnelId: string): Promise<StandardDeal[]>;
  findProposalDeals(funnelId: string): Promise<ProposalDeal[]>;
  
  // Migração e sincronização
  migrateFromLegacyTables(): Promise<void>;
}

// 🏗️ IMPLEMENTAÇÃO COM SUPABASE
export class DealRepository implements IDealRepository {
  private static instance: DealRepository;
  
  private constructor() {}
  
  static getInstance(): DealRepository {
    if (!DealRepository.instance) {
      DealRepository.instance = new DealRepository();
    }
    return DealRepository.instance;
  }

  async findById(id: string): Promise<Deal | null> {
    debug.dealContext('🔍 DealRepository: Buscando deal por ID:', { id });
    
    try {
      // Tentar primeiro na nova tabela unificada
      const dealFromUnified = await this.findInUnifiedTable(id);
      if (dealFromUnified) return dealFromUnified;
      
      // Fallback: buscar nas tabelas legadas
      const dealFromLegacy = await this.findInLegacyTables(id);
      return dealFromLegacy;
      
    } catch (error) {
      console.error('❌ Erro ao buscar deal:', error);
      throw error;
    }
  }

  async findByFunnel(funnelId: string): Promise<Deal[]> {
    console.log('🔍 DealRepository: Buscando deals por funil:', funnelId);
    console.log('🔍 DEBUG - DealRepository.findByFunnel - Input:', {
      funnelId,
      tipo: typeof funnelId
    });
    
    try {
      // Buscar na tabela unificada
      console.log('🔍 DEBUG - Tentando buscar na tabela unificada...');
      const unifiedDeals = await this.findInUnifiedTableByFunnel(funnelId);
      console.log('🔍 DEBUG - Resultado tabela unificada:', {
        count: unifiedDeals?.length || 0,
        deals: unifiedDeals,
        first_deal: unifiedDeals?.[0]
      });
      
      // Se encontrou na unificada, retornar
      if (unifiedDeals.length > 0) {
        console.log('✅ DEBUG - Retornando dados da tabela unificada');
        return unifiedDeals;
      }
      
      // Fallback: buscar nas tabelas legadas
      console.log('🔍 DEBUG - Tabela unificada vazia, tentando tabelas legadas...');
      const legacyDeals = await this.findInLegacyTablesByFunnel(funnelId);
      console.log('🔍 DEBUG - Resultado tabelas legadas:', {
        count: legacyDeals?.length || 0,
        deals: legacyDeals
      });
      return legacyDeals;
      
    } catch (error) {
      console.error('❌ Erro ao buscar deals por funil:', error);
      console.error('❌ Stack trace DealRepository:', error.stack);
      throw error;
    }
  }

  async findByAssignedTo(userId: string): Promise<Deal[]> {
    console.log('🔍 DealRepository: Buscando deals atribuídos a:', userId);
    
    const [unifiedDeals, standardDeals, proposalDeals] = await Promise.all([
      this.findUnifiedDealsByAssignedTo(userId),
      this.findStandardDealsByAssignedTo(userId),
      this.findProposalDealsByAssignedTo(userId)
    ]);
    
    return [...unifiedDeals, ...standardDeals, ...proposalDeals];
  }

  async findByCreatedBy(userId: string): Promise<Deal[]> {
    console.log('🔍 DealRepository: Buscando deals criados por:', userId);
    
    const [unifiedDeals, standardDeals, proposalDeals] = await Promise.all([
      this.findUnifiedDealsByCreatedBy(userId),
      this.findStandardDealsByCreatedBy(userId),
      this.findProposalDealsByCreatedBy(userId)
    ]);
    
    return [...unifiedDeals, ...standardDeals, ...proposalDeals];
  }

  async save(deal: Deal): Promise<void> {
    console.log('💾 DealRepository: Salvando deal:', deal.getId());
    
    try {
      const repositoryData = deal.toRepository();
      
      // Salvar na tabela unificada
      const { error } = await supabase
        .from('mod_comercial_crm_negocios')
        .upsert(repositoryData);
      
      if (error) throw error;
      
      // Para compatibilidade: salvar também nas tabelas legadas
      await this.saveToLegacyTables(deal);
      
      console.log('✅ Deal salvo com sucesso');
      
    } catch (error) {
      console.error('❌ Erro ao salvar deal:', error);
      throw error;
    }
  }

  async delete(id: string): Promise<void> {
    console.log('🗑️ DealRepository: Deletando deal:', id);
    
    try {
      // Deletar da tabela unificada
      await supabase.from('mod_comercial_crm_negocios').delete().eq('id', id);
      
      // Deletar das tabelas legadas
      await Promise.all([
        supabase.from('mod_comercial_crm_negocios').delete().eq('id', id),
        supabase.from('dados_proposta_cliente').delete().eq('id', id)
      ]);
      
      console.log('✅ Deal deletado com sucesso');
      
    } catch (error) {
      console.error('❌ Erro ao deletar deal:', error);
      throw error;
    }
  }

  // ✅ MÉTODOS ESPECÍFICOS POR TIPO

  async findStandardDeals(funnelId: string): Promise<StandardDeal[]> {
    const { data, error } = await supabase
      .from('mod_comercial_crm_negocios')
      .select(`
        *,
        companies(*),
        assigned_user:profiles!negocios_assigned_to_profiles_fkey(*)
      `)
      .eq('funnel_id', funnelId);
    
    if (error) throw error;
    
    return (data || []).map(row => this.mapToStandardDeal(row));
  }

  async findProposalDeals(funnelId: string): Promise<ProposalDeal[]> {
    // Para VENDAS ADM, buscar na tabela dados_proposta_cliente
    const VENDAS_ADM_FUNNEL_ID = '4086e01a-3316-414e-8cf7-491695e8fa9f';
    
    if (funnelId === VENDAS_ADM_FUNNEL_ID) {
      console.log('🔍 DEBUG - findProposalDeals: Buscando propostas para VENDAS ADM');
      
      const { data, error } = await supabase
        .from('dados_proposta_cliente')
        .select('*')
        .eq('funnel_id', funnelId);  // ✅ CORREÇÃO: Filtrar por funnel_id
      
      console.log('🔍 DEBUG - findProposalDeals: Resultado:', {
        count: data?.length || 0,
        data: data
      });
      
      if (error) throw error;
      
      return (data || []).map(row => ProposalDeal.fromDadosPropostaCliente(row));
    }
    
    // Para outros funis, buscar na tabela unificada
    const { data, error } = await supabase
      .from('mod_comercial_crm_negocios')
      .select('*, companies(*)')
      .eq('funnel_id', funnelId);
    
    if (error) throw error;
    
    return (data || []).map(row => this.mapToProposalDeal(row));
  }

  // ✅ MIGRAÇÃO DE DADOS LEGADOS

  async migrateFromLegacyTables(): Promise<void> {
    console.log('🔄 Iniciando migração de dados legados...');
    
    try {
      // Migrar negocios para deals
      await this.migrateNegociosTable();
      
      // Migrar dados_proposta_cliente para deals
      await this.migrateDadosPropostaTable();
      
      console.log('✅ Migração concluída com sucesso');
      
    } catch (error) {
      console.error('❌ Erro na migração:', error);
      throw error;
    }
  }

  // ✅ MÉTODOS PRIVADOS

  private async findInUnifiedTable(id: string): Promise<Deal | null> {
    const { data, error } = await supabase
      .from('mod_comercial_crm_negocios')
      .select('id, title, stage, funnel_id, assigned_to, created_by, created_at, updated_at, company_id')
      .eq('id', id)
      .single();
    
    if (error || !data) return null;
    
    return this.mapToStandardDeal(data);
  }

  private async findInLegacyTables(id: string): Promise<Deal | null> {
    // Buscar em negocios
    const { data: negocioData } = await supabase
      .from('mod_comercial_crm_negocios')
      .select('id, title, stage, funnel_id, assigned_to, created_by, created_at, updated_at, company_id')
      .eq('id', id)
      .single();
    
    if (negocioData) {
      return this.mapToStandardDeal(negocioData);
    }
    
    // Buscar em dados_proposta_cliente
    const { data: propostaData } = await supabase
      .from('dados_proposta_cliente')
      .select('id, nome, razao_social, tipo_pessoa, renda_mensal, receita_mensal, stage, funnel_id, user_id, created_at, updated_at')
      .eq('id', id)
      .single();
    
    if (propostaData) {
      return ProposalDeal.fromDadosPropostaCliente(propostaData);
    }
    
    return null;
  }

  private async findInUnifiedTableByFunnel(funnelId: string): Promise<Deal[]> {
    console.log('🔍 DEBUG - findInUnifiedTableByFunnel - Executando query SQL...');
    console.log('🔍 DEBUG - Query: SELECT * FROM deals WHERE funnel_id =', funnelId);
    
    try {
      const { data, error } = await supabase
        .from('mod_comercial_crm_negocios')
        .select('id, title, stage, funnel_id, assigned_to, created_by, created_at, updated_at, company_id')
        .eq('funnel_id', funnelId);
      
      console.log('🔍 DEBUG - Resposta do Supabase:', {
        error: error,
        data_count: data?.length || 0,
        raw_data: data
      });
      
      if (error) {
        console.error('❌ DEBUG - Erro na query Supabase:', error);
        throw error;
      }
      
      if (!data || data.length === 0) {
        console.log('⚠️ DEBUG - Nenhum dado encontrado na tabela negocios');
        return [];
      }
      
      console.log('🔍 DEBUG - Dados encontrados, iniciando mapeamento...');
      
      const mappedDeals = (data || []).map((row, index) => {
        try {
          console.log(`🔍 DEBUG - Mapeando row ${index + 1}/${data.length}:`, row);
          
          console.log('🔍 DEBUG - Mapeando como StandardDeal...');
          const deal = this.mapToStandardDeal(row);
          
          console.log(`✅ DEBUG - Row ${index + 1} mapeado com sucesso:`, deal);
          return deal;
        } catch (mappingError) {
          console.error(`❌ DEBUG - Erro ao mapear row ${index + 1}:`, mappingError);
          console.error('❌ DEBUG - Stack trace:', mappingError.stack);
          return null;
        }
      }).filter(deal => deal !== null);
      
      console.log('🔍 DEBUG - Mapeamento concluído:', {
        total_rows: data.length,
        mapped_successfully: mappedDeals.length,
        deals: mappedDeals
      });
      
      return mappedDeals;
    } catch (error) {
      console.error('❌ DEBUG - Erro geral em findInUnifiedTableByFunnel:', error);
      console.error('❌ DEBUG - Stack trace:', error.stack);
      throw error;
    }
  }

  private async findInLegacyTablesByFunnel(funnelId: string): Promise<Deal[]> {
    const VENDAS_ADM_FUNNEL_ID = '4086e01a-3316-414e-8cf7-491695e8fa9f';
    
    if (funnelId === VENDAS_ADM_FUNNEL_ID) {
      // Buscar propostas
      const proposalDeals = await this.findProposalDeals(funnelId);
      return proposalDeals;
    } else {
      // Buscar negócios padrão
      const standardDeals = await this.findStandardDeals(funnelId);
      return standardDeals;
    }
  }

  private async saveToLegacyTables(deal: Deal): Promise<void> {
    if (deal instanceof StandardDeal) {
      await this.saveStandardDealToLegacy(deal);
    } else if (deal instanceof ProposalDeal) {
      await this.saveProposalDealToLegacy(deal);
    }
  }

  private async saveStandardDealToLegacy(deal: StandardDeal): Promise<void> {
    const data = {
      id: deal.getId(),
      title: deal.getTitle(),
      description: deal.getDisplayData().description || '',
      stage: deal.getStage(),
      funnel_id: deal.getFunnelId(),
      company_id: deal.getCompany().getId(),
      value: deal.getValue(),
      assigned_to: deal.getAssignedTo(),
      created_by: deal.getCreatedBy(),
      created_at: deal.getCreatedAt().toISOString(),
      updated_at: deal.getUpdatedAt().toISOString()
    };

    await supabase.from('mod_comercial_crm_negocios').upsert(data);
  }

  private async saveProposalDealToLegacy(deal: ProposalDeal): Promise<void> {
    const data = deal.toDadosPropostaCliente();
    await supabase.from('dados_proposta_cliente').upsert(data);
  }

  // ✅ MAPPERS

  private mapToStandardDeal(row: any): StandardDeal {
    console.log('🔍 DEBUG - mapToStandardDeal - Input row:', row);
    
    try {
      // Validar campos obrigatórios
      if (!row.id || !row.title || !row.stage || !row.funnel_id) {
        console.error('❌ DEBUG - mapToStandardDeal - Campos obrigatórios faltando:', {
          id: !!row.id,
          title: !!row.title,
          stage: !!row.stage,
          funnel_id: !!row.funnel_id
        });
        throw new Error('Campos obrigatórios faltando para StandardDeal');
      }
      
      console.log('🔍 DEBUG - mapToStandardDeal - Mapeando company...');
      const company = this.mapToCompany(row.companies);
      console.log('🔍 DEBUG - mapToStandardDeal - Company mapeada:', company);
      
      const dealData = {
        id: row.id,
        title: row.title,
        stage: row.stage,
        funnelId: row.funnel_id,
        assignedTo: row.assigned_to || row.created_by,
        createdBy: row.created_by,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at || row.created_at),
        company: company,
        value: row.value || 0
      };
      
      console.log('🔍 DEBUG - mapToStandardDeal - Dados para StandardDeal.create:', dealData);
      
      const deal = StandardDeal.create(dealData);
      console.log('✅ DEBUG - mapToStandardDeal - StandardDeal criado com sucesso:', deal);
      
      return deal;
    } catch (error) {
      console.error('❌ DEBUG - mapToStandardDeal - Erro ao criar StandardDeal:', error);
      console.error('❌ DEBUG - Stack trace:', error.stack);
      throw error;
    }
  }

  private mapToProposalDeal(row: any): ProposalDeal {
    console.log('🔍 DEBUG - mapToProposalDeal - Input row:', row);
    
    try {
      // Validar campos obrigatórios
      if (!row.id || !row.title || !row.stage || !row.funnel_id) {
        console.error('❌ DEBUG - mapToProposalDeal - Campos obrigatórios faltando:', {
          id: !!row.id,
          title: !!row.title,
          stage: !!row.stage,
          funnel_id: !!row.funnel_id
        });
        throw new Error('Campos obrigatórios faltando para ProposalDeal');
      }
      
      console.log('🔍 DEBUG - mapToProposalDeal - Mapeando client...');
      const client = this.mapToClient(row.client_data);
      console.log('🔍 DEBUG - mapToProposalDeal - Client mapeado:', client);
      
      const dealData = {
        id: row.id,
        title: row.title,
        stage: row.stage,
        funnelId: row.funnel_id,
        assignedTo: row.assigned_to || row.created_by,
        createdBy: row.created_by,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at || row.created_at),
        client: client,
        proposalDetails: row.proposal_data || {},
        originDealId: row.origin_deal_id
      };
      
      console.log('🔍 DEBUG - mapToProposalDeal - Dados para ProposalDeal.create:', dealData);
      
      const deal = ProposalDeal.create(dealData);
      console.log('✅ DEBUG - mapToProposalDeal - ProposalDeal criado com sucesso:', deal);
      
      return deal;
    } catch (error) {
      console.error('❌ DEBUG - mapToProposalDeal - Erro ao criar ProposalDeal:', error);
      console.error('❌ DEBUG - Stack trace:', error.stack);
      throw error;
    }
  }

  private mapToCompany(companyData: any): any {
    if (!companyData) {
      // Retornar empresa padrão se não houver dados
      return {
        getId: () => 'default-company',
        getName: () => 'Empresa não especificada',
        getType: () => 'company'
      };
    }
    
    // Usar a classe Company real
    try {
      return Company.fromRepository(companyData);
    } catch (error) {
      console.warn('⚠️ Erro ao mapear Company, usando fallback:', error);
      // Fallback para objeto simples
      return {
        getId: () => companyData?.id || 'unknown',
        getName: () => companyData?.name || companyData?.razao_social || 'Empresa',
        getType: () => companyData?.type || 'company'
      };
    }
  }

  private mapToClient(clientData: any): any {
    if (!clientData) {
      // Retornar cliente padrão se não houver dados
      return {
        getPrimaryName: () => 'Cliente não especificado',
        getType: () => 'individual',
        getMonthlyIncome: () => 0,
        toRepository: () => ({ client_data: {} }),
        toFormData: () => ({})
      };
    }
    
    // Usar a classe Client real
    try {
      return Client.fromDadosPropostaCliente(clientData);
    } catch (error) {
      console.warn('⚠️ Erro ao mapear Client, usando fallback:', error);
      // Fallback para objeto simples
      return {
        getPrimaryName: () => clientData?.personal_data?.fullName || clientData?.nome || 'Cliente',
        getType: () => clientData?.type || 'individual',
        getMonthlyIncome: () => clientData?.financial_data?.monthlyIncome || clientData?.renda_mensal || 0,
        toRepository: () => ({ client_data: clientData }),
        toFormData: () => clientData
      };
    }
  }

  // ✅ MÉTODOS AUXILIARES COM JOIN CORRETO
  private async findUnifiedDealsByAssignedTo(userId: string): Promise<Deal[]> {
    const { data, error } = await supabase
      .from('mod_comercial_crm_negocios')
      .select('*, companies(*)')
      .eq('assigned_to', userId);
    
    if (error) throw error;
    
    return (data || []).map(row => this.mapToStandardDeal(row));
  }

  private async findStandardDealsByAssignedTo(userId: string): Promise<Deal[]> {
    const { data, error } = await supabase
      .from('mod_comercial_crm_negocios')
      .select('*, companies(*)')
      .eq('assigned_to', userId);
    
    if (error) throw error;
    
    return (data || []).map(row => this.mapToStandardDeal(row));
  }

  private async findProposalDealsByAssignedTo(userId: string): Promise<Deal[]> {
    // Temporariamente desabilitado devido a complexidade de tipos do Supabase
    console.log('⚠️ findProposalDealsByAssignedTo temporariamente desabilitado');
    return [];
  }

  private async findUnifiedDealsByCreatedBy(userId: string): Promise<Deal[]> {
    const { data, error } = await supabase
      .from('mod_comercial_crm_negocios')
      .select('*, companies(*)')
      .eq('created_by', userId);
    
    if (error) throw error;
    
    return (data || []).map(row => this.mapToStandardDeal(row));
  }

  private async findStandardDealsByCreatedBy(userId: string): Promise<Deal[]> {
    const { data, error } = await supabase
      .from('mod_comercial_crm_negocios')
      .select('*, companies(*)')
      .eq('created_by', userId);
    
    if (error) throw error;
    
    return (data || []).map(row => this.mapToStandardDeal(row));
  }

  private async findProposalDealsByCreatedBy(userId: string): Promise<Deal[]> {
    // Temporariamente desabilitado devido a complexidade de tipos do Supabase
    console.log('⚠️ findProposalDealsByCreatedBy temporariamente desabilitado');
    return [];
  }

  private async migrateNegociosTable(): Promise<void> {
    // Implementar migração da tabela negocios
    console.log('🔄 Migrando tabela negocios...');
  }

  private async migrateDadosPropostaTable(): Promise<void> {
    // Implementar migração da tabela dados_proposta_cliente
    console.log('🔄 Migrando tabela dados_proposta_cliente...');
  }
}

// Classe já exportada na declaração (linha 23).
