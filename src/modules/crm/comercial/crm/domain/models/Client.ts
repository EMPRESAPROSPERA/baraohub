// 🔷 VALUE OBJECTS para dados do cliente

export interface PersonalData {
  // Pessoa Física
  fullName?: string;
  cpf?: string;
  rg?: string;
  birthDate?: Date;
  birthPlace?: string;
  nationality?: string;
  motherName?: string;
  maritalStatus?: string;
  profession?: string;
  rgIssueDate?: Date;
  
  // Pessoa Jurídica
  companyName?: string;
  tradingName?: string;
  cnpj?: string;
  stateRegistration?: string;
  municipalRegistration?: string;
  companyType?: string;
  foundingDate?: Date;
}

export interface ContactData {
  // Emails
  personalEmail?: string;
  companyEmail?: string;
  
  // Telefones
  mobilePhone?: string;
  landlinePhone?: string;
  commercialPhone?: string;
  whatsapp?: string;
  
  // Endereço
  zipCode?: string;
  address?: string;
  addressNumber?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  country?: string;
}

export interface FinancialData {
  // Pessoa Física
  monthlyIncome?: number;
  
  // Pessoa Jurídica
  monthlyRevenue?: number;
  
  // Dados bancários
  bank?: string;
  bankBranch?: string;
  bankAccount?: string;
  accountType?: 'checking' | 'savings';
  
  // Outros
  creditScore?: number;
  hasRestrictions?: boolean;
  restrictions?: string[];
}

export interface ProposalDetails {
  product?: string;
  category?: string;
  observations?: string;
  lastConsultant?: string;
  consultantNotes?: string[];
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  source?: string;
  partnerName?: string;
  referralSource?: string;
  estimatedValue?: number;
  proposalDate?: Date;
  expirationDate?: Date;
  status?: 'active' | 'expired' | 'converted' | 'cancelled';
}

// 🔷 CLASSE PRINCIPAL: Client (Value Object)
export class Client {
  constructor(
    private readonly type: 'individual' | 'company',
    private readonly personalData: PersonalData,
    private readonly contactData: ContactData,
    private readonly financialData: FinancialData
  ) {
    this.validate();
  }

  // ✅ Factory methods
  static create(
    type: 'individual' | 'company',
    personalData: PersonalData,
    contactData: ContactData,
    financialData: FinancialData
  ): Client {
    return new Client(type, personalData, contactData, financialData);
  }

  static createIndividual(params: {
    personalData: PersonalData;
    contactData: ContactData;
    financialData: FinancialData;
  }): Client {
    return new Client('individual', params.personalData, params.contactData, params.financialData);
  }

  static createCompany(params: {
    personalData: PersonalData;
    contactData: ContactData;
    financialData: FinancialData;
  }): Client {
    return new Client('company', params.personalData, params.contactData, params.financialData);
  }

  static fromDadosPropostaCliente(data: any): Client {
    const type = data.tipo_pessoa === 'juridica' ? 'company' : 'individual';
    
    const personalData: PersonalData = {
      fullName: data.nome,
      cpf: data.cpf,
      rg: data.rg,
      birthDate: data.data_nascimento ? new Date(data.data_nascimento) : undefined,
      birthPlace: data.local_nascimento,
      nationality: data.nacionalidade,
      motherName: data.nome_mae,
      maritalStatus: data.estado_civil,
      profession: data.profissao,
      rgIssueDate: data.data_emissao_rg ? new Date(data.data_emissao_rg) : undefined,
      
      companyName: data.razao_social,
      tradingName: data.nome_fantasia,
      cnpj: data.cnpj,
      stateRegistration: data.inscricao_estadual,
      municipalRegistration: data.inscricao_municipal,
      companyType: data.tipo_empresa,
      foundingDate: data.data_abertura ? new Date(data.data_abertura) : undefined
    };

    const contactData: ContactData = {
      personalEmail: data.email,
      companyEmail: data.email_empresa,
      mobilePhone: data.cel,
      landlinePhone: data.tel_fixo,
      commercialPhone: data.telefone_comercial,
      whatsapp: data.whatsapp,
      zipCode: data.cep,
      address: data.endereco,
      addressNumber: data.numero,
      complement: data.complemento,
      neighborhood: data.bairro,
      city: data.cidade,
      state: data.estado,
      country: data.pais
    };

    const financialData: FinancialData = {
      monthlyIncome: data.renda_mensal,
      monthlyRevenue: data.receita_mensal,
      bank: data.banco,
      bankBranch: data.agencia,
      bankAccount: data.conta,
      accountType: data.tipo_conta
    };

    return new Client(type, personalData, contactData, financialData);
  }

  // ✅ Getters principais
  getType(): 'individual' | 'company' {
    return this.type;
  }

  isCompany(): boolean {
    return this.type === 'company';
  }

  isIndividual(): boolean {
    return this.type === 'individual';
  }

  // ✅ Dados principais
  getPrimaryName(): string {
    return this.isCompany() 
      ? this.personalData.companyName || this.personalData.tradingName || 'Empresa sem nome'
      : this.personalData.fullName || 'Pessoa sem nome';
  }

  getPrimaryDocument(): string {
    return this.isCompany() 
      ? this.personalData.cnpj || ''
      : this.personalData.cpf || '';
  }

  getPrimaryEmail(): string {
    return this.isCompany()
      ? this.contactData.companyEmail || this.contactData.personalEmail || ''
      : this.contactData.personalEmail || this.contactData.companyEmail || '';
  }

  getPrimaryPhone(): string {
    return this.contactData.mobilePhone || 
           this.contactData.commercialPhone || 
           this.contactData.landlinePhone || 
           this.contactData.whatsapp || '';
  }

  getMonthlyIncome(): number {
    return this.isCompany() 
      ? this.financialData.monthlyRevenue || 0
      : this.financialData.monthlyIncome || 0;
  }

  // ✅ Endereço formatado
  getFormattedAddress(): string {
    const { address, addressNumber, complement, neighborhood, city, state } = this.contactData;
    
    const parts = [
      address,
      addressNumber,
      complement,
      neighborhood,
      `${city}/${state}`
    ].filter(Boolean);
    
    return parts.join(', ');
  }

  // ✅ Validação
  isValid(): boolean {
    try {
      this.validate();
      return true;
    } catch {
      return false;
    }
  }

  // ✅ Serialização para banco
  toRepository(): {
    client_data: object;
    type: 'individual' | 'company';
  } {
    return {
      type: this.type,
      client_data: {
        type: this.type,
        personal_data: this.personalData,
        contact_data: this.contactData,
        financial_data: this.financialData
      }
    };
  }

  // ✅ Para formulários
  toFormData(): any {
    const base = {
      tipo_pessoa: this.type === 'company' ? 'juridica' : 'fisica',
      
      // Contato
      email: this.contactData.personalEmail,
      email_empresa: this.contactData.companyEmail,
      cel: this.contactData.mobilePhone,
      tel_fixo: this.contactData.landlinePhone,
      telefone_comercial: this.contactData.commercialPhone,
      
      // Endereço
      cep: this.contactData.zipCode,
      endereco: this.contactData.address,
      numero: this.contactData.addressNumber,
      complemento: this.contactData.complement,
      bairro: this.contactData.neighborhood,
      cidade: this.contactData.city,
      estado: this.contactData.state,
      
      // Financeiro
      banco: this.financialData.bank,
      agencia: this.financialData.bankBranch,
      conta: this.financialData.bankAccount,
    };

    if (this.isCompany()) {
      return {
        ...base,
        razao_social: this.personalData.companyName,
        nome_fantasia: this.personalData.tradingName,
        cnpj: this.personalData.cnpj,
        inscricao_estadual: this.personalData.stateRegistration,
        receita_mensal: this.financialData.monthlyRevenue
      };
    } else {
      return {
        ...base,
        nome: this.personalData.fullName,
        cpf: this.personalData.cpf,
        rg: this.personalData.rg,
        data_nascimento: this.personalData.birthDate?.toISOString(),
        profissao: this.personalData.profession,
        estado_civil: this.personalData.maritalStatus,
        renda_mensal: this.financialData.monthlyIncome
      };
    }
  }

  // ✅ Validação privada
  private validate(): void {
    if (!this.personalData || !this.contactData || !this.financialData) {
      throw new Error('Dados do cliente incompletos');
    }

    if (this.isCompany()) {
      if (!this.personalData.companyName && !this.personalData.tradingName) {
        throw new Error('Nome da empresa é obrigatório');
      }
    } else {
      if (!this.personalData.fullName) {
        throw new Error('Nome da pessoa é obrigatório');
      }
    }
  }

  // ✅ Getters para dados específicos
  getPersonalData(): PersonalData {
    return { ...this.personalData };
  }

  getContactData(): ContactData {
    return { ...this.contactData };
  }

  getFinancialData(): FinancialData {
    return { ...this.financialData };
  }
}
