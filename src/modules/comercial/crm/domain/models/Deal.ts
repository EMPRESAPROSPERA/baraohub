// 🔷 CLASSE ABSTRATA BASE: Deal
export abstract class Deal {
  protected constructor(
    protected readonly id: string,
    protected title: string,
    protected stage: string,
    protected readonly funnelId: string,
    protected assignedTo: string,
    protected readonly createdBy: string,
    protected readonly createdAt: Date,
    protected updatedAt: Date
  ) {}

  // ✅ Getters públicos
  getId(): string { return this.id; }
  getTitle(): string { return this.title; }
  getStage(): string { return this.stage; }
  getFunnelId(): string { return this.funnelId; }
  getAssignedTo(): string { return this.assignedTo; }
  getCreatedBy(): string { return this.createdBy; }
  getCreatedAt(): Date { return this.createdAt; }
  getUpdatedAt(): Date { return this.updatedAt; }
  
  // ✅ Métodos abstratos - cada tipo implementa sua lógica
  abstract getType(): DealType;
  abstract calculateValue(): number;
  abstract updateStage(newStage: string): Promise<void>;
  abstract assignTo(userId: string): Promise<void>;
  abstract getDisplayData(): DealDisplayData;
  abstract toRepository(): RepositoryData;

  // ✅ Template Method Pattern - comportamento comum
  async moveToNextStage(): Promise<void> {
    const nextStage = await this.getNextStage();
    if (nextStage) {
      await this.updateStage(nextStage);
      await this.onStageChanged(nextStage);
    }
  }

  async moveToPreviousStage(): Promise<void> {
    const previousStage = await this.getPreviousStage();
    if (previousStage) {
      await this.updateStage(previousStage);
      await this.onStageChanged(previousStage);
    }
  }

  // ✅ Hook para comportamentos específicos após mudança de stage
  protected abstract onStageChanged(newStage: string): Promise<void>;

  // ✅ Métodos auxiliares
  private async getNextStage(): Promise<string | null> {
    // Buscar próximo stage do funil
    const stages = await this.getFunnelStages();
    const currentIndex = stages.findIndex(s => s.name === this.stage);
    return currentIndex < stages.length - 1 ? stages[currentIndex + 1].name : null;
  }

  private async getPreviousStage(): Promise<string | null> {
    const stages = await this.getFunnelStages();
    const currentIndex = stages.findIndex(s => s.name === this.stage);
    return currentIndex > 0 ? stages[currentIndex - 1].name : null;
  }

  private async getFunnelStages(): Promise<FunnelStage[]> {
    // Implementar busca de stages do funil
    const { supabase } = await import('@/integrations/supabase/client');
    const { data } = await supabase
      .from('funnel_stages')
      .select('name, position')
      .eq('funnel_id', this.funnelId)
      .order('position');
    
    return data || [];
  }

  // ✅ Métodos de negócio comuns
  isAssignedTo(userId: string): boolean {
    return this.assignedTo === userId;
  }

  isCreatedBy(userId: string): boolean {
    return this.createdBy === userId;
  }

  canBeEditedBy(userId: string): boolean {
    return this.isAssignedTo(userId) || this.isCreatedBy(userId);
  }

  updateTitle(newTitle: string): void {
    this.title = newTitle;
    this.updatedAt = new Date();
  }
}

// ✅ Enums e Types
export enum DealType {
  STANDARD = 'standard',
  PROPOSAL = 'proposal'
}

export interface DealDisplayData {
  id: string;
  title: string;
  stage: string;
  value: number;
  priority?: string;
  assignedTo: string;
  type: DealType;
  clientName?: string;
  clientType?: 'individual' | 'company';
  description?: string; // Add missing field
}

export interface RepositoryData {
  id: string;
  type: DealType;
  title: string;
  stage: string;
  funnel_id: string;
  assigned_to: string;
  created_by: string;
  created_at: string;  // ✅ ISO string para Supabase
  updated_at: string;  // ✅ ISO string para Supabase
  company_id?: string;
  value?: number;
  client_data?: object;
  proposal_data?: object;
  origin_deal_id?: string;
}

interface FunnelStage {
  name: string;
  position: number;
}
