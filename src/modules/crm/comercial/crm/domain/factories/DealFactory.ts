import { StandardDeal } from '../models/StandardDeal';
import { ProposalDeal } from '../models/ProposalDeal';
import { Client, PersonalData, ContactData, FinancialData, ProposalDetails } from '../models/Client';
import { Company } from '../models/Company';
// Usar crypto.randomUUID() em vez de biblioteca externa

// 🏭 INTERFACES PARA CRIAÇÃO

export interface CreateStandardDealParams {
  title: string;
  stage: string;
  funnelId: string;
  assignedTo: string;
  createdBy: string;
  company: Company;
  value?: number;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  estimatedCloseDate?: Date;
  tags?: string[];
}

export interface CreateProposalDealParams {
  title: string;
  stage: string;
  funnelId: string;
  assignedTo: string;
  createdBy: string;
  clientType: 'individual' | 'company';
  personalData: PersonalData;
  contactData: ContactData;
  financialData: FinancialData;
  proposalDetails?: Partial<ProposalDetails>;
  originDealId?: string;
}

export interface CreateIndividualProposalParams {
  // Dados obrigatórios
  fullName: string;
  cpf: string;
  email: string;
  mobilePhone: string;
  assignedTo: string;
  createdBy: string;
  
  // Dados opcionais
  rg?: string;
  birthDate?: Date;
  profession?: string;
  maritalStatus?: string;
  monthlyIncome?: number;
  
  // Endereço
  zipCode?: string;
  address?: string;
  city?: string;
  state?: string;
  
  // Proposta
  funnelId?: string;
  stage?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  observations?: string;
  estimatedValue?: number;
}

export interface CreateCompanyProposalParams {
  // Dados obrigatórios
  companyName: string;
  cnpj: string;
  companyEmail: string;
  commercialPhone: string;
  assignedTo: string;
  createdBy: string;
  
  // Dados opcionais
  tradingName?: string;
  stateRegistration?: string;
  monthlyRevenue?: number;
  
  // Endereço
  zipCode?: string;
  address?: string;
  city?: string;
  state?: string;
  
  // Proposta
  funnelId?: string;
  stage?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  observations?: string;
  estimatedValue?: number;
}

// 🏭 FACTORY PRINCIPAL
export class DealFactory {
  private static readonly VENDAS_ADM_FUNNEL_ID = '4086e01a-3316-414e-8cf7-491695e8fa9f';

  // ✅ Criar negócio padrão
  static createStandardDeal(params: CreateStandardDealParams): StandardDeal {
    const now = new Date();
    
    return StandardDeal.create({
      id: crypto.randomUUID(),
      title: params.title,
      stage: params.stage,
      funnelId: params.funnelId,
      assignedTo: params.assignedTo,
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now,
      company: params.company,
      value: params.value || 0,
      priority: params.priority || 'medium',
      estimatedCloseDate: params.estimatedCloseDate,
      tags: params.tags || []
    });
  }

  // ✅ Criar proposta completa
  static createProposalDeal(params: CreateProposalDealParams): ProposalDeal {
    const now = new Date();
    
    const client = Client.create(
      params.clientType,
      params.personalData,
      params.contactData,
      params.financialData
    );
    
    const proposalDetails: ProposalDetails = {
      priority: 'medium',
      status: 'active',
      source: 'direct',
      ...params.proposalDetails
    };
    
    return ProposalDeal.create({
      id: crypto.randomUUID(),
      title: params.title,
      stage: params.stage,
      funnelId: params.funnelId,
      assignedTo: params.assignedTo,
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now,
      client,
      proposalDetails,
      originDealId: params.originDealId
    });
  }

  // ✅ Criar proposta para pessoa física (interface simplificada)
  static createIndividualProposal(params: CreateIndividualProposalParams): ProposalDeal {
    const personalData: PersonalData = {
      fullName: params.fullName,
      cpf: params.cpf,
      rg: params.rg,
      birthDate: params.birthDate,
      profession: params.profession,
      maritalStatus: params.maritalStatus
    };

    const contactData: ContactData = {
      personalEmail: params.email,
      mobilePhone: params.mobilePhone,
      zipCode: params.zipCode,
      address: params.address,
      city: params.city,
      state: params.state
    };

    const financialData: FinancialData = {
      monthlyIncome: params.monthlyIncome || 0
    };

    const proposalDetails: ProposalDetails = {
      priority: params.priority || 'medium',
      observations: params.observations,
      estimatedValue: params.estimatedValue,
      status: 'active',
      source: 'direct'
    };

    return this.createProposalDeal({
      title: `Proposta - ${params.fullName}`,
      stage: params.stage || 'Lead',
      funnelId: params.funnelId || this.VENDAS_ADM_FUNNEL_ID,
      assignedTo: params.assignedTo,
      createdBy: params.createdBy,
      clientType: 'individual',
      personalData,
      contactData,
      financialData,
      proposalDetails
    });
  }

  // ✅ Criar proposta para pessoa jurídica (interface simplificada)
  static createCompanyProposal(params: CreateCompanyProposalParams): ProposalDeal {
    const personalData: PersonalData = {
      companyName: params.companyName,
      tradingName: params.tradingName,
      cnpj: params.cnpj,
      stateRegistration: params.stateRegistration
    };

    const contactData: ContactData = {
      companyEmail: params.companyEmail,
      commercialPhone: params.commercialPhone,
      zipCode: params.zipCode,
      address: params.address,
      city: params.city,
      state: params.state
    };

    const financialData: FinancialData = {
      monthlyRevenue: params.monthlyRevenue || 0
    };

    const proposalDetails: ProposalDetails = {
      priority: params.priority || 'medium',
      observations: params.observations,
      estimatedValue: params.estimatedValue,
      status: 'active',
      source: 'direct'
    };

    return this.createProposalDeal({
      title: `Proposta - ${params.companyName}`,
      stage: params.stage || 'Lead',
      funnelId: params.funnelId || this.VENDAS_ADM_FUNNEL_ID,
      assignedTo: params.assignedTo,
      createdBy: params.createdBy,
      clientType: 'company',
      personalData,
      contactData,
      financialData,
      proposalDetails
    });
  }

  // ✅ Criar a partir de dados do formulário web
  static createFromFormData(formData: any, userId: string): ProposalDeal {
    const isCompany = formData.tipo_pessoa === 'juridica';
    
    if (isCompany) {
      return this.createCompanyProposal({
        companyName: formData.razao_social,
        tradingName: formData.nome_fantasia,
        cnpj: formData.cnpj,
        companyEmail: formData.email_empresa,
        commercialPhone: formData.telefone_comercial,
        stateRegistration: formData.inscricao_estadual,
        monthlyRevenue: formData.receita_mensal,
        zipCode: formData.cep,
        address: formData.endereco,
        city: formData.cidade,
        state: formData.estado,
        assignedTo: userId,
        createdBy: userId,
        observations: formData.observacoes,
        estimatedValue: formData.valor_estimado
      });
    } else {
      return this.createIndividualProposal({
        fullName: formData.nome,
        cpf: formData.cpf,
        rg: formData.rg,
        email: formData.email,
        mobilePhone: formData.cel,
        birthDate: formData.data_nascimento ? new Date(formData.data_nascimento) : undefined,
        profession: formData.profissao,
        maritalStatus: formData.estado_civil,
        monthlyIncome: formData.renda_mensal,
        zipCode: formData.cep,
        address: formData.endereco,
        city: formData.cidade,
        state: formData.estado,
        assignedTo: userId,
        createdBy: userId,
        observations: formData.observacoes,
        estimatedValue: formData.valor_estimado
      });
    }
  }

  // ✅ Criar a partir de dados de tabelas legadas
  static createFromNegocio(negocioData: any): StandardDeal {
    const now = new Date();
    
    // Mapear Company (simplificado para exemplo)
    const company = {
      getId: () => negocioData.company_id,
      getName: () => negocioData.companies?.name || 'Empresa',
      getType: () => negocioData.companies?.type || 'individual'
    } as Company;

    return StandardDeal.create({
      id: negocioData.id,
      title: negocioData.title,
      stage: negocioData.stage,
      funnelId: negocioData.funnel_id,
      assignedTo: negocioData.assigned_to,
      createdBy: negocioData.created_by,
      createdAt: new Date(negocioData.created_at),
      updatedAt: new Date(negocioData.updated_at || negocioData.created_at),
      company,
      value: negocioData.value || 0,
      priority: negocioData.priority || 'medium'
    });
  }

  static createFromDadosPropostaCliente(propostaData: any): ProposalDeal {
    return ProposalDeal.fromDadosPropostaCliente(propostaData);
  }

  // ✅ Utilitários de validação
  static validateStandardDealParams(params: CreateStandardDealParams): string[] {
    const errors: string[] = [];
    
    if (!params.title?.trim()) errors.push('Título é obrigatório');
    if (!params.stage?.trim()) errors.push('Stage é obrigatório');
    if (!params.funnelId?.trim()) errors.push('Funil é obrigatório');
    if (!params.assignedTo?.trim()) errors.push('Responsável é obrigatório');
    if (!params.createdBy?.trim()) errors.push('Criador é obrigatório');
    if (!params.company) errors.push('Empresa é obrigatória');
    
    return errors;
  }

  static validateProposalDealParams(params: CreateProposalDealParams): string[] {
    const errors: string[] = [];
    
    if (!params.title?.trim()) errors.push('Título é obrigatório');
    if (!params.stage?.trim()) errors.push('Stage é obrigatório');
    if (!params.funnelId?.trim()) errors.push('Funil é obrigatório');
    if (!params.assignedTo?.trim()) errors.push('Responsável é obrigatório');
    if (!params.createdBy?.trim()) errors.push('Criador é obrigatório');
    if (!params.clientType) errors.push('Tipo de cliente é obrigatório');
    
    // Validações específicas por tipo
    if (params.clientType === 'individual') {
      if (!params.personalData.fullName?.trim()) errors.push('Nome é obrigatório');
      if (!params.personalData.cpf?.trim()) errors.push('CPF é obrigatório');
    } else {
      if (!params.personalData.companyName?.trim()) errors.push('Razão social é obrigatória');
      if (!params.personalData.cnpj?.trim()) errors.push('CNPJ é obrigatório');
    }
    
    if (!params.contactData.personalEmail?.trim() && !params.contactData.companyEmail?.trim()) {
      errors.push('Email é obrigatório');
    }
    
    return errors;
  }
}
