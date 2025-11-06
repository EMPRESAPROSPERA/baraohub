import { Deal, DealType, DealDisplayData, RepositoryData } from './Deal';
import { Client, ProposalDetails } from './Client';
import { DealRepository } from '../repositories/DealRepository';

// 🟡 PROPOSTAS VENDAS ADM
export class ProposalDeal extends Deal {
  private constructor(
    id: string,
    title: string,
    stage: string,
    funnelId: string,
    assignedTo: string,
    createdBy: string,
    createdAt: Date,
    updatedAt: Date,
    private readonly client: Client,
    private proposalDetails: ProposalDetails,
    private readonly originDealId?: string
  ) {
    super(id, title, stage, funnelId, assignedTo, createdBy, createdAt, updatedAt);
  }

  // ✅ Factory method
  static create(params: {
    id: string;
    title: string;
    stage: string;
    funnelId: string;
    assignedTo: string;
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
    client: Client;
    proposalDetails: ProposalDetails;
    originDealId?: string;
  }): ProposalDeal {
    return new ProposalDeal(
      params.id,
      params.title,
      params.stage,
      params.funnelId,
      params.assignedTo,
      params.createdBy,
      params.createdAt,
      params.updatedAt,
      params.client,
      params.proposalDetails,
      params.originDealId
    );
  }

  // ✅ Factory para dados existentes do Supabase
  static fromDadosPropostaCliente(data: any): ProposalDeal {
    const client = Client.fromDadosPropostaCliente(data);
    
    const proposalDetails: ProposalDetails = {
      lastConsultant: data.ultima_saida_consultor,
      observations: data.observacoes,
      source: data.origem || 'direct',
      priority: 'medium',
      status: 'active'
    };

    // Para dados da tabela dados_proposta_cliente, assumir funil VENDAS ADM
    const VENDAS_ADM_FUNNEL_ID = '4086e01a-3316-414e-8cf7-491695e8fa9f';

    return new ProposalDeal(
      data.id,
      client.getPrimaryName(),
      data.stage || 'Lead', // ✅ CORREÇÃO: Usar stage da tabela ou 'Lead' como padrão
      VENDAS_ADM_FUNNEL_ID,
      data.user_id,
      data.user_id,
      new Date(data.created_at),
      new Date(data.updated_at || data.created_at),
      client,
      proposalDetails
    );
  }

  // ✅ Implementações abstratas
  getType(): DealType {
    return DealType.PROPOSAL;
  }

  calculateValue(): number {
    return this.proposalDetails.estimatedValue || this.client.getMonthlyIncome() || 0;
  }

  async updateStage(newStage: string): Promise<void> {
    const repository = DealRepository.getInstance();
    
    this.stage = newStage;
    this.updatedAt = new Date();
    
    // Atualizar consultor responsável no histórico
    this.proposalDetails.lastConsultant = this.assignedTo;
    
    await repository.save(this);
  }

  async assignTo(userId: string): Promise<void> {
    const repository = DealRepository.getInstance();
    
    const previousConsultant = this.assignedTo;
    this.assignedTo = userId;
    this.updatedAt = new Date();
    
    // Adicionar nota sobre mudança de consultor
    if (previousConsultant !== userId) {
      this.addConsultantNote(`Transferido para novo consultor em ${new Date().toLocaleDateString()}`);
      this.proposalDetails.lastConsultant = userId;
    }
    
    await repository.save(this);
  }

  getDisplayData(): DealDisplayData {
    return {
      id: this.getId(),
      title: this.getTitle(),
      stage: this.getStage(),
      value: this.calculateValue(),
      priority: this.proposalDetails.priority,
      assignedTo: this.getAssignedTo(),
      type: this.getType(),
      clientName: this.client.getPrimaryName(),
      clientType: this.client.getType()
    };
  }

  toRepository(): RepositoryData {
    return {
      id: this.getId(),
      type: this.getType(),
      title: this.getTitle(),
      stage: this.getStage(),
      funnel_id: this.getFunnelId(),
      assigned_to: this.getAssignedTo(),
      created_by: this.getCreatedBy(),
      created_at: this.getCreatedAt().toISOString(),  // ✅ Converter para ISO string
      updated_at: this.getUpdatedAt().toISOString(),  // ✅ Converter para ISO string
      client_data: this.client.toRepository().client_data,
      proposal_data: this.proposalDetails,
      origin_deal_id: this.originDealId
    };
  }

  // ✅ Conversão para formato dados_proposta_cliente (para compatibilidade)
  toDadosPropostaCliente(): any {
    const clientFormData = this.client.toFormData();
    
    return {
      id: this.getId(),
      ...clientFormData,
      stage: this.getStage(), // ✅ CORREÇÃO: Incluir stage
      funnel_id: this.getFunnelId(), // ✅ CORREÇÃO: Incluir funnel_id
      ultima_saida_consultor: this.proposalDetails.lastConsultant,
      observacoes: this.proposalDetails.observations,
      user_id: this.getCreatedBy(),
      created_at: this.getCreatedAt().toISOString(),
      updated_at: this.getUpdatedAt().toISOString()
    };
  }

  // ✅ Hook específico para propostas
  protected async onStageChanged(newStage: string): Promise<void> {
    console.log(`📋 Proposta ${this.getId()} mudou para stage: ${newStage}`);
    
    // Adicionar nota automática sobre mudança de stage
    this.addConsultantNote(`Stage alterada para "${newStage}" em ${new Date().toLocaleDateString()}`);
    
    // Notificar consultor se necessário
    if (this.isImportantStage(newStage)) {
      await this.notifyConsultant(newStage);
    }
    
    // Atualizar status da proposta baseado no stage
    this.updateProposalStatus(newStage);
  }

  // ✅ Getters específicos
  getClient(): Client {
    return this.client;
  }

  getProposalDetails(): ProposalDetails {
    return { ...this.proposalDetails };
  }

  getOriginDealId(): string | undefined {
    return this.originDealId;
  }

  // ✅ Métodos de negócio específicos para propostas
  addConsultantNote(note: string): void {
    if (!this.proposalDetails.consultantNotes) {
      this.proposalDetails.consultantNotes = [];
    }
    
    const timestamp = new Date().toISOString();
    this.proposalDetails.consultantNotes.push(`[${timestamp}] ${note}`);
    this.updatedAt = new Date();
  }

  updateObservations(observations: string): void {
    this.proposalDetails.observations = observations;
    this.updatedAt = new Date();
  }

  updateEstimatedValue(value: number): void {
    this.proposalDetails.estimatedValue = value;
    this.updatedAt = new Date();
  }

  updatePriority(priority: 'low' | 'medium' | 'high' | 'urgent'): void {
    this.proposalDetails.priority = priority;
    this.updatedAt = new Date();
  }

  isFromMigration(): boolean {
    return !!this.originDealId;
  }

  isExpired(): boolean {
    if (!this.proposalDetails.expirationDate) return false;
    return new Date() > this.proposalDetails.expirationDate;
  }

  getDaysUntilExpiration(): number | null {
    if (!this.proposalDetails.expirationDate) return null;
    const today = new Date();
    const diffTime = this.proposalDetails.expirationDate.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  getConsultantNotes(): string[] {
    return [...(this.proposalDetails.consultantNotes || [])];
  }

  // ✅ Métodos auxiliares privados
  private isImportantStage(stage: string): boolean {
    const importantStages = ['Proposta', 'Negociação', 'Fechado', 'Perdido'];
    return importantStages.some(s => 
      stage.toLowerCase().includes(s.toLowerCase())
    );
  }

  private async notifyConsultant(newStage: string): Promise<void> {
    // Implementar notificação específica para consultores
    console.log(`📧 Notificando consultor ${this.getAssignedTo()} sobre mudança para ${newStage}`);
  }

  private updateProposalStatus(stage: string): void {
    const stageLower = stage.toLowerCase();
    
    if (stageLower.includes('fechado') || stageLower.includes('vendido')) {
      this.proposalDetails.status = 'converted';
    } else if (stageLower.includes('perdido') || stageLower.includes('cancelado')) {
      this.proposalDetails.status = 'cancelled';
    } else if (this.isExpired()) {
      this.proposalDetails.status = 'expired';
    } else {
      this.proposalDetails.status = 'active';
    }
  }

  // ✅ Validações específicas para propostas
  canBeConvertedToSale(): boolean {
    return this.proposalDetails.status === 'active' && 
           !this.isExpired() && 
           this.client.isValid();
  }

  getClientSummary(): string {
    const client = this.client;
    const type = client.isCompany() ? 'Empresa' : 'Pessoa Física';
    const document = client.getPrimaryDocument();
    const income = client.getMonthlyIncome();
    
    return `${type}: ${client.getPrimaryName()}\n` +
           `Documento: ${document}\n` +
           `Renda/Receita: R$ ${income.toLocaleString('pt-BR')}`;
  }
}
