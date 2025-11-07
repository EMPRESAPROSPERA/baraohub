import { ProposalDeal } from '../models/ProposalDeal';
import { StandardDeal } from '../models/StandardDeal';
import { Client, PersonalData, ContactData, FinancialData, ProposalDetails } from '../models/Client';
import { DealFactory } from './DealFactory';
import { supabase } from '@/integrations/supabase/client';
import { debug } from '@/core/modules/debug-control';
// UUID será gerado pelo banco de dados por enquanto
// import { v4 as uuidv4 } from 'uuid';

// 🏭 FACTORY ESPECIALIZADA PARA MIGRAÇÃO AUTOMÁTICA

export class ProposalDealFactory {
  private static readonly VENDAS_ADM_FUNNEL_ID = '4086e01a-3316-414e-8cf7-491695e8fa9f';

  // 🔄 Criar proposta a partir de negócio ganho
  static async createFromStandardDeal(standardDeal: StandardDeal): Promise<ProposalDeal> {
    try {
      debug.dealContext('🔄 Criando proposta a partir de negócio ganho', { 
        dealId: standardDeal.getId(),
        stage: standardDeal.getStage(),
        funnelId: standardDeal.getFunnelId()
      });

      // 1. Buscar dados completos da empresa
      const company = standardDeal.getCompany();
      const companyData = await this.fetchCompanyDetails(company.getId());
      
      // 2. Buscar funil VENDAS ADM do usuário ou criar
      const vendasFunnel = await this.ensureVendasAdmFunnel(standardDeal.getCreatedBy());
      
      // 3. Mapear dados da empresa para cliente
      const client = this.mapCompanyToClient(companyData);
      
      // 4. Criar detalhes da proposta
      const proposalDetails = this.createProposalDetailsFromDeal(standardDeal);
      
      // 5. Criar a proposta
      const proposalDeal = ProposalDeal.create({
        id: crypto.randomUUID(),
        title: `${standardDeal.getTitle()} - Proposta`,
        stage: 'Lead', // Stage inicial no funil VENDAS ADM
        funnelId: vendasFunnel.id,
        assignedTo: standardDeal.getAssignedTo(),
        createdBy: standardDeal.getCreatedBy(),
        createdAt: new Date(),
        updatedAt: new Date(),
        client,
        proposalDetails,
        originDealId: standardDeal.getId()
      });
      
      // 6. Salvar no repositório
      const DealRepositoryModule = await import('../repositories/DealRepository');
      const repository = DealRepositoryModule.DealRepository.getInstance();
      await repository.save(proposalDeal);
      
      debug.dealContext('✅ Proposta criada com sucesso', { 
        proposalId: proposalDeal.getId(),
        originalDealId: standardDeal.getId(),
        stage: proposalDeal.getStage()
      });
      
      return proposalDeal;
      
    } catch (error) {
      debug.dealContext('❌ Erro ao criar proposta a partir de negócio ganho', error);
      throw error;
    }
  }

  // 🔄 Migrar negócios para propostas
  static async migrateMultipleStandardDeals(standardDeals: StandardDeal[]): Promise<ProposalDeal[]> {
    try {
      debug.dealContext('🔄 Migrando negócios para propostas', { 
        totalDeals: standardDeals.length,
        timestamp: new Date().toISOString()
      });
    
      const results: ProposalDeal[] = [];
      const errors: string[] = [];
      
      for (const deal of standardDeals) {
        try {
          const proposal = await this.createFromStandardDeal(deal);
          results.push(proposal);
        } catch (error) {
          debug.dealContext(`❌ Erro ao migrar deal ${deal.getId()}`, error);
          errors.push(`Deal ${deal.getId()}: ${error.message}`);
        }
      }
      
      if (errors.length > 0) {
        debug.dealContext(`⚠️ ${errors.length} erros durante migração`, errors);
      }
      
      debug.dealContext('✅ Migração concluída', { 
        totalDeals: standardDeals.length,
        successfulMigrations: results.length,
        failedMigrations: standardDeals.length - results.length
      });
      
      return results;
    } catch (error) {
      debug.dealContext('❌ Erro geral na migração de negócios', { error, totalDeals: standardDeals.length });
      throw error;
    }
  }

  // ✅ CRIAÇÃO DIRETA NO VENDAS ADM (sem negócio origem)
  static async createDirectProposal(params: {
    clientType: 'individual' | 'company';
    clientData: any;
    assignedTo: string;
    createdBy: string;
    stage?: string;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    observations?: string;
  }): Promise<ProposalDeal> {
    
    // Garantir que o funil VENDAS ADM existe
    const vendasFunnel = await this.ensureVendasAdmFunnel(params.createdBy);
    
    // Usar DealFactory para criar proposta
    if (params.clientType === 'individual') {
      return DealFactory.createIndividualProposal({
        fullName: params.clientData.nome,
        cpf: params.clientData.cpf,
        email: params.clientData.email,
        mobilePhone: params.clientData.cel,
        rg: params.clientData.rg,
        profession: params.clientData.profissao,
        monthlyIncome: params.clientData.renda_mensal,
        assignedTo: params.assignedTo,
        createdBy: params.createdBy,
        funnelId: vendasFunnel.id,
        stage: params.stage || 'Lead',
        priority: params.priority,
        observations: params.observations
      });
    } else {
      return DealFactory.createCompanyProposal({
        companyName: params.clientData.razao_social,
        cnpj: params.clientData.cnpj,
        companyEmail: params.clientData.email_empresa,
        commercialPhone: params.clientData.telefone_comercial,
        tradingName: params.clientData.nome_fantasia,
        monthlyRevenue: params.clientData.receita_mensal,
        assignedTo: params.assignedTo,
        createdBy: params.createdBy,
        funnelId: vendasFunnel.id,
        stage: params.stage || 'Lead',
        priority: params.priority,
        observations: params.observations
      });
    }
  }

  // ✅ MÉTODOS PRIVADOS

  private static async fetchCompanyDetails(companyId: string): Promise<any> {
    const { data: company, error } = await supabase
      .from('mod_comercial_crm_companies')
      .select('*')
      .eq('id', companyId)
      .single();
    
    if (error || !company) {
      throw new Error(`Empresa não encontrada: ${companyId}`);
    }
    
    return company;
  }

  private static async ensureVendasAdmFunnel(userId: string): Promise<any> {
    // Buscar funil VENDAS ADM existente
    let { data: funnel, error } = await supabase
      .from('sales_funnels')
      .select('*')
      .eq('name', 'Vendas ADM')
      .eq('user_id', userId)
      .single();
    
    // Se não existe, criar
    if (error || !funnel) {
      debug.dealContext('📋 Criando funil Vendas ADM para usuário', { 
        userId,
        timestamp: new Date().toISOString()
      });
      
      const { data: newFunnel, error: createError } = await supabase
        .from('mod_comercial_crm_funnels')
        .insert({
          name: 'Vendas ADM',
          description: 'Funil de vendas administrativo para propostas detalhadas',
          user_id: userId,
          is_active: true,
          type: 'sales'
        })
        .select()
        .single();
      
      if (createError) throw createError;
      funnel = newFunnel;
      
      // Criar estágios padrão
      await this.createDefaultStages(funnel.id);
    }
    
    return funnel;
  }

  private static async createDefaultStages(funnelId: string): Promise<void> {
    const defaultStages = [
      { name: 'Lead', position: 0, color: '#3B82F6' },
      { name: 'Qualificado', position: 1, color: '#8B5CF6' },
      { name: 'Proposta', position: 2, color: '#F59E0B' },
      { name: 'Negociação', position: 3, color: '#EF4444' },
      { name: 'Fechado', position: 4, color: '#10B981' },
      { name: 'Perdido', position: 5, color: '#6B7280' }
    ];

    const stagesData = defaultStages.map(stage => ({
      funnel_id: funnelId,
      name: stage.name,
      position: stage.position,
      color: stage.color,
      is_active: true
    }));

    const { error } = await supabase
      .from('funnel_stages')
      .insert(stagesData);

    if (error) {
      debug.dealContext('❌ Erro ao criar stages padrão', error);
      throw error;
    }
  }

  private static mapCompanyToClient(companyData: any): Client {
    const isCompany = companyData.type === 'corporate';
    
    const personalData: PersonalData = isCompany ? {
      companyName: companyData.name,
      tradingName: companyData.trading_name,
      cnpj: companyData.document,
      stateRegistration: companyData.state_registration
    } : {
      fullName: companyData.name,
      cpf: companyData.document
    };

    const contactData: ContactData = {
      personalEmail: isCompany ? undefined : companyData.email,
      companyEmail: isCompany ? companyData.email : undefined,
      mobilePhone: companyData.phone,
      commercialPhone: companyData.commercial_phone,
      zipCode: companyData.zip_code,
      address: companyData.address,
      city: companyData.city,
      state: companyData.state,
      country: companyData.country
    };

    const financialData: FinancialData = {
      monthlyIncome: isCompany ? undefined : companyData.monthly_income,
      monthlyRevenue: isCompany ? companyData.monthly_revenue : undefined,
      creditScore: companyData.credit_score
    };

    return new Client(
      isCompany ? 'company' : 'individual',
      personalData,
      contactData,
      financialData
    );
  }

  private static createProposalDetailsFromDeal(standardDeal: StandardDeal): ProposalDetails {
    return {
      estimatedValue: standardDeal.getValue(),
      priority: standardDeal.getPriority() as any,
      source: 'automatic_migration',
      status: 'active',
      proposalDate: new Date(),
      consultantNotes: [
        `Migrado automaticamente do negócio: ${standardDeal.getTitle()}`,
        `Negócio original fechado em: ${new Date().toLocaleDateString('pt-BR')}`
      ]
    };
  }

  // ✅ UTILITÁRIOS PARA VALIDAÇÃO

  static async validateMigration(standardDeal: StandardDeal): Promise<{
    canMigrate: boolean;
    errors: string[];
    warnings: string[];
  }> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validar se já foi migrado
    // TODO: Descomentar após executar a migração da tabela deals
    // const { data: existingProposal } = await supabase
    //   .from('mod_comercial_crm_deals')
    //   .select('id')
    //   .eq('origin_deal_id', standardDeal.getId())
    //   .eq('type', 'proposal')
    //   .single();
    const existingProposal = null; // Temporário até migração

    if (existingProposal) {
      errors.push('Negócio já foi migrado para proposta');
    }

    // Validar dados da empresa
    try {
      const company = standardDeal.getCompany();
      if (!company.getId()) {
        errors.push('Negócio não possui empresa associada');
      }
    } catch (error) {
      errors.push('Erro ao acessar dados da empresa');
    }

    // Validar se usuário tem permissão
    if (!standardDeal.getAssignedTo()) {
      warnings.push('Negócio não possui responsável definido');
    }

    return {
      canMigrate: errors.length === 0,
      errors,
      warnings
    };
  }

  static async findProposalsFromDeal(originalDealId: string): Promise<ProposalDeal[]> {
    // TODO: Descomentar após executar a migração da tabela deals
    // const { data, error } = await supabase
    //   .from('mod_comercial_crm_deals')
    //   .select('*')
    //   .eq('origin_deal_id', originalDealId)
    //   .eq('type', 'proposal');
    const data = null;
    const error = null;

    if (error) throw error;

    const DealRepositoryModule = await import('../repositories/DealRepository');
    const repository = DealRepositoryModule.DealRepository.getInstance();

    return Promise.all(
      (data || []).map(async (row) => {
        const deal = await repository.findById(row.id);
        return deal as ProposalDeal;
      })
    );
  }
}
