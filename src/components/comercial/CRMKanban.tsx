import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Users, Download, Trash2, Plus } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useCompanyScope } from '@/hooks/useCompanyScope';
import LeadTransferModal from './LeadTransferModal';
import FunnelManager from './FunnelManager';

interface Lead {
  id: string;
  name: string;
  phone: string;
  stage: string;
  value: number;
  priority: 'low' | 'medium' | 'high';
  created_at: string;
  notes?: string;
}

interface Stage {
  id: string;
  name: string;
  color: string;
  order: number;
}

const CRMKanban: React.FC = () => {
  const [selectedFunnel, setSelectedFunnel] = useState('');
  const [showFunnelManager, setShowFunnelManager] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isCreateLeadDialogOpen, setIsCreateLeadDialogOpen] = useState(false);
  const [newLeadStage, setNewLeadStage] = useState<string>('lead');
  const [newLeadForm, setNewLeadForm] = useState({
    name: '',
    phone: '',
    email: '',
    value: 0,
    priority: 'medium' as 'low' | 'medium' | 'high',
    notes: ''
  });
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const stages: Stage[] = [
    { id: 'lead', name: 'Lead', color: '#3b82f6', order: 1 },
    { id: 'qualified', name: 'Qualificado', color: '#f59e0b', order: 2 },
    { id: 'proposal', name: 'Proposta', color: '#8b5cf6', order: 3 },
    { id: 'negotiation', name: 'Negociação', color: '#f97316', order: 4 },
    { id: 'won', name: 'Ganho', color: '#10b981', order: 5 }
  ];

  // Buscar funis
  const { data: funnels = [] } = useQuery({
    queryKey: ['sales-funnels'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mod_comercial_crm_funnels')
        .select('*')
        .eq('is_active', true);
      
      if (error) throw error;
      return data;
    }
  });

  // Buscar leads
  const { data: leads = [] } = useQuery({
    queryKey: ['commercial-leads'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('commercial_leads')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    }
  });

  // Criar novo lead
  const createLeadMutation = useMutation({
    mutationFn: async (leadData: typeof newLeadForm & { stage: string }) => {
      if (!companyId) throw new Error('Empresa não encontrada');

      const { error } = await supabase
        .from('commercial_leads')
        .insert({
          company_id: companyId,
          name: leadData.name,
          phone: leadData.phone,
          email: leadData.email || null,
          value: leadData.value || 0,
          priority: leadData.priority,
          notes: leadData.notes || null,
          stage: leadData.stage,
          source: 'manual'
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['commercial-leads'] });
      toast({
        title: "Lead criado",
        description: "Novo lead criado com sucesso!"
      });
      setIsCreateLeadDialogOpen(false);
      setNewLeadForm({
        name: '',
        phone: '',
        email: '',
        value: 0,
        priority: 'medium',
        notes: ''
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao criar lead",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Mutação para mover lead
  const moveLeadMutation = useMutation({
    mutationFn: async ({ leadId, newStage }: { leadId: string; newStage: string }) => {
      const { error } = await supabase
        .from('commercial_leads')
        .update({ stage: newStage })
        .eq('id', leadId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['commercial-leads'] });
      toast({
        title: "Lead atualizado",
        description: "O lead foi movido para a nova etapa."
      });
    }
  });

  const getLeadsByStage = (stageId: string) => {
    return leads.filter(lead => lead.stage === stageId);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const handleDragStart = (e: React.DragEvent, leadId: string) => {
    e.dataTransfer.setData('text/plain', leadId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, stageId: string) => {
    e.preventDefault();
    const leadId = e.dataTransfer.getData('text/plain');
    moveLeadMutation.mutate({ leadId, newStage: stageId });
  };

  return (
    <div className="h-full bg-background p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">CRM - Múltiplos Funis</h1>
        <p className="text-muted-foreground mb-4">Gerencie seus funis de vendas e oportunidades</p>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Funil:</span>
              <Select value={selectedFunnel} onValueChange={setSelectedFunnel}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="FUNIL SITE" />
                </SelectTrigger>
                <SelectContent>
                  {funnels.map((funnel) => (
                    <SelectItem key={funnel.id} value={funnel.id}>
                      {funnel.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Badge variant="outline" className="bg-blue-50 text-blue-700">
              Corporativo
            </Badge>
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <Users className="h-4 w-4 mr-2" />
              Selecionar
            </Button>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Baixar Modelo
            </Button>
            <Button variant="outline" size="sm">
              <Trash2 className="h-4 w-4 mr-2" />
              Limpar Órfãs
            </Button>
          </div>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="flex gap-6 h-[calc(100vh-200px)] overflow-x-auto">
        {stages.map((stage) => {
          const stageLeads = getLeadsByStage(stage.id);
          return (
            <div
              key={stage.id}
              className="flex-shrink-0 w-80"
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, stage.id)}
            >
              <Card className="h-full">
                <CardHeader className="pb-3" style={{ borderLeftColor: stage.color, borderLeftWidth: '4px' }}>
                  <CardTitle className="flex items-center justify-between text-sm">
                    <span>{stage.name}</span>
                    <Badge variant="secondary" className="rounded-full">
                      {stageLeads.length}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3">
                  <ScrollArea className="h-[calc(100vh-320px)]">
                    <div className="space-y-3">
                      {stageLeads.map((lead) => (
                        <Card
                          key={lead.id}
                          className="p-3 cursor-move hover:shadow-md transition-shadow"
                          draggable
                          onDragStart={(e) => handleDragStart(e, lead.id)}
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between">
                              <h4 className="font-medium text-sm">
                                {lead.name || 'Nome não informado'}
                              </h4>
                              <div
                                className={`w-2 h-2 rounded-full ${getPriorityColor(lead.priority)}`}
                                title={`Prioridade: ${lead.priority}`}
                              />
                            </div>
                            
                            <p className="text-xs text-muted-foreground">
                              {lead.phone}
                            </p>
                            
                            {lead.value > 0 && (
                              <p className="text-sm font-medium text-green-600">
                                {formatCurrency(lead.value)}
                              </p>
                            )}
                            
                            {lead.notes && (
                              <p className="text-xs text-muted-foreground line-clamp-2">
                                {lead.notes}
                              </p>
                            )}
                            
                            <div className="flex items-center justify-between pt-2 border-t">
                              <span className="text-xs text-muted-foreground">
                                {new Date(lead.created_at).toLocaleDateString('pt-BR')}
                              </span>
                              <Badge variant="outline" className="text-xs">
                                WhatsApp
                              </Badge>
                            </div>
                          </div>
                        </Card>
                      ))}
                      
                      {stageLeads.length === 0 && (
                        <div className="text-center py-8 text-muted-foreground">
                          <p className="text-sm">Nenhum lead nesta etapa</p>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                  
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="w-full mt-3 border-dashed border-2"
                    onClick={() => {
                      setNewLeadStage(stage.id);
                      setIsCreateLeadDialogOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Adicionar Lead
                  </Button>
                </CardContent>
              </Card>
            </div>
          );
        })}
      </div>

      {/* Dialog para criar novo lead */}
      <Dialog open={isCreateLeadDialogOpen} onOpenChange={setIsCreateLeadDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Criar Novo Lead</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome *</Label>
              <Input
                value={newLeadForm.name}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, name: e.target.value })}
                placeholder="Nome do lead"
              />
            </div>

            <div>
              <Label>Telefone *</Label>
              <Input
                value={newLeadForm.phone}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, phone: e.target.value })}
                placeholder="(11) 99999-9999"
              />
            </div>

            <div>
              <Label>E-mail</Label>
              <Input
                type="email"
                value={newLeadForm.email}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, email: e.target.value })}
                placeholder="email@exemplo.com"
              />
            </div>

            <div>
              <Label>Valor Estimado</Label>
              <Input
                type="number"
                value={newLeadForm.value}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, value: parseFloat(e.target.value) || 0 })}
                placeholder="0.00"
                step="0.01"
              />
            </div>

            <div>
              <Label>Prioridade</Label>
              <Select
                value={newLeadForm.priority}
                onValueChange={(value: 'low' | 'medium' | 'high') => 
                  setNewLeadForm({ ...newLeadForm, priority: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Baixa</SelectItem>
                  <SelectItem value="medium">Média</SelectItem>
                  <SelectItem value="high">Alta</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Observações</Label>
              <Textarea
                value={newLeadForm.notes}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, notes: e.target.value })}
                placeholder="Informações adicionais sobre o lead"
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setIsCreateLeadDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                onClick={() => {
                  if (!newLeadForm.name || !newLeadForm.phone) {
                    toast({
                      title: "Campos obrigatórios",
                      description: "Nome e telefone são obrigatórios",
                      variant: "destructive"
                    });
                    return;
                  }
                  createLeadMutation.mutate({ ...newLeadForm, stage: newLeadStage });
                }}
                disabled={createLeadMutation.isPending}
              >
                {createLeadMutation.isPending ? 'Criando...' : 'Criar Lead'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CRMKanban;