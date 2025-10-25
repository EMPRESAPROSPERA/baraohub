// 🏢 CLASSE: Company (Value Object)
export interface CompanyData {
  id: string;
  name: string;
  tradingName?: string;
  type: 'individual' | 'company';
  cnpj?: string;
  cpf?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  industry?: string;
  size?: 'small' | 'medium' | 'large';
  foundedDate?: Date;
  status: 'active' | 'inactive' | 'pending';
}

export class Company {
  private constructor(
    private readonly data: CompanyData
  ) {}

  // ✅ Factory methods
  static create(data: CompanyData): Company {
    return new Company(data);
  }

  static fromRepository(row: any): Company {
    return new Company({
      id: row.id,
      name: row.name || row.razao_social || 'Empresa sem nome',
      tradingName: row.trading_name || row.nome_fantasia,
      type: row.type || 'company',
      cnpj: row.cnpj,
      cpf: row.cpf,
      email: row.email,
      phone: row.phone || row.telefone,
      address: row.address || row.endereco,
      city: row.city || row.cidade,
      state: row.state || row.estado,
      zipCode: row.zip_code || row.cep,
      industry: row.industry || row.ramo_atividade,
      size: row.size || 'medium',
      foundedDate: row.founded_date ? new Date(row.founded_date) : undefined,
      status: row.status || 'active'
    });
  }

  // ✅ Getters
  getId(): string {
    return this.data.id;
  }

  getName(): string {
    return this.data.name;
  }

  getTradingName(): string | undefined {
    return this.data.tradingName;
  }

  getType(): 'individual' | 'company' {
    return this.data.type;
  }

  getCnpj(): string | undefined {
    return this.data.cnpj;
  }

  getCpf(): string | undefined {
    return this.data.cpf;
  }

  getEmail(): string | undefined {
    return this.data.email;
  }

  getPhone(): string | undefined {
    return this.data.phone;
  }

  getAddress(): string | undefined {
    return this.data.address;
  }

  getCity(): string | undefined {
    return this.data.city;
  }

  getState(): string | undefined {
    return this.data.state;
  }

  getZipCode(): string | undefined {
    return this.data.zipCode;
  }

  getIndustry(): string | undefined {
    return this.data.industry;
  }

  getSize(): 'small' | 'medium' | 'large' {
    return this.data.size;
  }

  getFoundedDate(): Date | undefined {
    return this.data.foundedDate;
  }

  getStatus(): 'active' | 'inactive' | 'pending' {
    return this.data.status;
  }

  // ✅ Métodos de negócio
  isActive(): boolean {
    return this.data.status === 'active';
  }

  isCompany(): boolean {
    return this.data.type === 'company';
  }

  isIndividual(): boolean {
    return this.data.type === 'individual';
  }

  getDisplayName(): string {
    return this.data.tradingName || this.data.name;
  }

  getDocument(): string {
    return this.data.cnpj || this.data.cpf || '';
  }

  // ✅ Conversão para repository
  toRepository(): any {
    return {
      id: this.data.id,
      name: this.data.name,
      trading_name: this.data.tradingName,
      type: this.data.type,
      cnpj: this.data.cnpj,
      cpf: this.data.cpf,
      email: this.data.email,
      phone: this.data.phone,
      address: this.data.address,
      city: this.data.city,
      state: this.data.state,
      zip_code: this.data.zipCode,
      industry: this.data.industry,
      size: this.data.size,
      founded_date: this.data.foundedDate?.toISOString(),
      status: this.data.status
    };
  }

  // ✅ Conversão para form data
  toFormData(): any {
    return {
      ...this.data,
      foundedDate: this.data.foundedDate?.toISOString()
    };
  }

  // ✅ Validação
  isValid(): boolean {
    return !!(
      this.data.id &&
      this.data.name &&
      this.data.status
    );
  }

  // ✅ Clone com modificações
  clone(updates: Partial<CompanyData>): Company {
    return new Company({
      ...this.data,
      ...updates
    });
  }
}
