import { Deal, DealType, DealDisplayData, RepositoryData } from './Deal';
import { Company } from './Company';
import { DealRepository } from '../repositories/DealRepository';
import { ProposalDealFactory } from '../factories/ProposalDealFactory';

// 🔵 NEGÓCIOS PADRÃO (ex: Consórcio, Imóveis)
export class StandardDeal extends Deal {
  private constructor(
    id: string,
    title: string,
    stage: string,
    funnelId: string,
    assignedTo: string,
    createdBy: string,
    createdAt: Date,
    updatedAt: Date,
    private readonly company: Company,
    private value: number,
    private readonly priority: 'low' | 'medium' | 'high' | 'urgent' = 'medium',
    private readonly estimatedCloseDate?: Date,
    private readonly actualCloseDate?: Date,
    private readonly tags: string[] = []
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
    company: Company;
    value: number;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    estimatedCloseDate?: Date;
    actualCloseDate?: Date;
    tags?: string[];
  }): StandardDeal {
    return new StandardDeal(
      params.id,
      params.title,
      params.stage,
      params.funnelId,
      params.assignedTo,
      params.createdBy,
      params.createdAt,
      params.updatedAt,
      params.company,
      params.value,
      params.priority,
      params.estimatedCloseDate,
      params.actualCloseDate,
      params.tags
    );
  }

  // ✅ Implementações abstratas
  getType(): DealType {
    return DealType.STANDARD;
  }

  calculateValue(): number {
    return this.value;
  }

  async updateStage(newStage: string): Promise<void> {
    const repository = DealRepository.getInstance();
    
    this.stage = newStage;
    this.updatedAt = new Date();
    
    // Se chegou no fechamento, definir data
    if (this.isWinningStage(newStage)) {
      // Can't assign to readonly property, use a setter or different approach
      (this as any).actualCloseDate = new Date();
    }
    
    await repository.save(this);
  }

  async assignTo(userId: string): Promise<void> {
    const repository = DealRepository.getInstance();
    
    this.assignedTo = userId;
    this.updatedAt = new Date();
    
    await repository.save(this);
  }

  getDisplayData(): DealDisplayData {
    return {
      id: this.getId(),
      title: this.getTitle(),
      stage: this.getStage(),
      value: this.calculateValue(),
      priority: this.priority,
      assignedTo: this.getAssignedTo(),
      type: this.getType(),
      clientName: this.company.getName(),
      clientType: this.company.getType() === 'company' ? 'company' : 'individual'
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
      company_id: this.company.getId(),
      value: this.value
    };
  }

  // ✅ Hook específico para negócios padrão
  protected async onStageChanged(newStage: string): Promise<void> {
    // 🚀 AUTOMAÇÃO: Se chegou em stage de vitória, criar ProposalDeal
    if (this.isWinningStage(newStage)) {
      console.log(`🎉 Deal ${this.getId()} chegou em ${newStage}, criando proposta...`);
      
      try {
        const proposalDeal = await ProposalDealFactory.createFromStandardDeal(this);
        console.log(`✅ Proposta criada: ${proposalDeal.getId()}`);
        
        // Opcional: Notificar usuário
        await this.notifyProposalCreated(proposalDeal);
      } catch (error) {
        console.error(`❌ Erro ao criar proposta para deal ${this.getId()}:`, error);
      }
    }
  }

  // ✅ Getters específicos
  getCompany(): Company {
    return this.company;
  }

  getValue(): number {
    return this.value;
  }

  getPriority(): string {
    return this.priority;
  }

  getEstimatedCloseDate(): Date | undefined {
    return this.estimatedCloseDate;
  }

  getActualCloseDate(): Date | undefined {
    return this.actualCloseDate;
  }

  getTags(): string[] {
    return [...this.tags];
  }

  // ✅ Métodos de negócio específicos
  updateValue(newValue: number): void {
    this.value = newValue;
    this.updatedAt = new Date();
  }

  addTag(tag: string): void {
    if (!this.tags.includes(tag)) {
      this.tags.push(tag);
      this.updatedAt = new Date();
    }
  }

  removeTag(tag: string): void {
    const index = this.tags.indexOf(tag);
    if (index > -1) {
      this.tags.splice(index, 1);
      this.updatedAt = new Date();
    }
  }

  isOverdue(): boolean {
    if (!this.estimatedCloseDate) return false;
    return new Date() > this.estimatedCloseDate && !this.actualCloseDate;
  }

  getDaysUntilClose(): number | null {
    if (!this.estimatedCloseDate) return null;
    const today = new Date();
    const diffTime = this.estimatedCloseDate.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  // ✅ Métodos auxiliares privados
  private isWinningStage(stage: string): boolean {
    const winningStages = ['Ganhou', 'Ganho', 'Won', 'Fechado', 'Vendido'];
    return winningStages.some(ws => 
      stage.toLowerCase().includes(ws.toLowerCase())
    );
  }

  private async notifyProposalCreated(proposalDeal: any): Promise<void> {
    // Implementar notificação (email, push, etc.)
    console.log(`📧 Notificando criação de proposta para usuário ${this.getAssignedTo()}`);
  }
}
