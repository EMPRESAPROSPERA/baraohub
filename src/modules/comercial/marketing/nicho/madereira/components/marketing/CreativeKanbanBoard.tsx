
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  Edit, 
  Eye,
  MoreHorizontal,
  Plus,
  Settings
} from 'lucide-react';
import { AdCreativeCard } from './AdCreativeCard';
import { CreateAdModal } from './CreateAdModal';
import { CreativeDetailModal } from './CreativeDetailModal';
import { useCampaignCreatives, useUpdateCampaignCreative } from '@/modules/comercial/marketing/nicho/madereira/hooks/useCampaignCreatives';
import { WorkflowStatus, getWorkflowStatusConfig } from '../../utils/workflowStatusUtils';
import { toast } from 'sonner';

interface CreativeKanbanBoardProps {
  campaignId: string;
  campaignName: string;
}

const workflowStages: WorkflowStatus[] = [
  'planejamento',
  'pronto_para_desenvolvimento', 
  'em_desenvolvimento',
  'pronto_para_aprovacao',
  'aprovado_marketing',
  'publicado'
];

export function CreativeKanbanBoard({ campaignId, campaignName }: CreativeKanbanBoardProps) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedCreative, setSelectedCreative] = useState<unknown>(null);
  const [draggedCreative, setDraggedCreative] = useState<unknown>(null);

  const { data: creatives, isLoading } = useCampaignCreatives(campaignId);
  const updateCreative = useUpdateCampaignCreative();

  const getCreativesByStatus = (status: WorkflowStatus) => {
    return creatives?.filter(creative => creative.workflow_status === status) || [];
  };

  const handleDragStart = (e: React.DragEvent, creative: unknown) => {
    console.log('🎯 [KANBAN DRAG] Iniciando drag:', creative.id, creative.ad_name);
    console.log('🎯 [KANBAN DRAG] Status atual:', creative.workflow_status);
    setDraggedCreative(creative);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e: React.DragEvent, newStatus: WorkflowStatus) => {
    e.preventDefault();
    
    console.log('🎯 [KANBAN DROP] Drop iniciado');
    console.log('🎯 [KANBAN DROP] Dragged creative:', draggedCreative?.id);
    console.log('🎯 [KANBAN DROP] New status:', newStatus);
    console.log('🎯 [KANBAN DROP] Current status:', draggedCreative?.workflow_status);
    
    if (!draggedCreative || draggedCreative.workflow_status === newStatus) {
      console.log('🎯 [KANBAN DROP] Cancelando: sem creative ou mesmo status');
      setDraggedCreative(null);
      return;
    }

    // Validação: só pode ir para aprovação se tiver copy e mídia
    if (newStatus === 'pronto_para_aprovacao') {
      if (!draggedCreative.copy_text || !draggedCreative.media_url) {
        console.log('🎯 [KANBAN DROP] Cancelando: falta copy ou mídia para aprovação');
        toast.error('É necessário ter copy e mídia para enviar para aprovação');
        setDraggedCreative(null);
        return;
      }
    }

    try {
      console.log('🎯 [KANBAN DROP] Executando mutation...');
      
      const updateData = {
        id: draggedCreative.id,
        workflow_status: newStatus,
        updated_at: new Date().toISOString()
      };
      
      console.log('🎯 [KANBAN DROP] Update data:', updateData);
      
      const result = await updateCreative.mutateAsync(updateData);
      
      console.log('🎯 [KANBAN DROP] Mutation result:', result);
      console.log('✅ [KANBAN DROP] Status atualizado com sucesso!');
      
      toast.success(`Criativo movido para ${getWorkflowStatusConfig(newStatus).label}`);
    } catch (error) {
      console.error('❌ [KANBAN DROP] Erro na mutation:', error);
      console.error('❌ [KANBAN DROP] Error details:', error);
      console.error('❌ [KANBAN DROP] Error message:', error?.message);
      toast.error('Erro ao mover criativo');
    } finally {
      setDraggedCreative(null);
    }
  };

  const getColumnIcon = (status: WorkflowStatus) => {
    const config = getWorkflowStatusConfig(status);
    return <config.icon className={`h-5 w-5 ${config.color}`} />;
  };

  const getColumnCount = (status: WorkflowStatus) => {
    return getCreativesByStatus(status).length;
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-96 bg-muted rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Fluxo de Aprovação</h2>
          <p className="text-sm text-muted-foreground">{campaignName}</p>
        </div>
        <Button onClick={() => setShowCreateModal(true)} className="gap-2 h-9 text-xs bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
          <Plus className="h-3.5 w-3.5" />
          Novo Criativo
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {workflowStages.map((status) => (
          <Card 
            key={status}
            className="min-h-[calc(100vh-14rem)] relative bg-gradient-to-br from-white to-muted/30 dark:to-muted/20/50 shadow-md border border-border/60 dark:border-border/40 hover:shadow-lg transition-all duration-200"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, status)}
          >
            <CardHeader className="py-2 px-3 pb-1.5 bg-gradient-to-r from-muted/30 dark:from-muted/20/50 to-white border-b border-border/60 dark:border-border/40">
              <CardTitle className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  {getColumnIcon(status)}
                  <span className="truncate font-semibold text-foreground dark:text-foreground">{getWorkflowStatusConfig(status).label}</span>
                </div>
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0.5 bg-gradient-to-r from-blue-50 to-purple-50 border border-border/60 dark:border-border/40">
                  {getColumnCount(status)}
                </Badge>
              </CardTitle>
            </CardHeader>
            
            <CardContent className="space-y-2 pt-2 px-2 pb-1.5">
              {getCreativesByStatus(status).map((creative) => (
                <div
                  key={creative.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, creative)}
                  className="cursor-move"
                >
                  <Card className="border-2 border-dashed border-transparent hover:border-primary/30 transition-colors">
                    <CardContent className="p-3">
                      <div className="space-y-2">
                        <div className="flex justify-between items-start">
                          <h4 className="font-medium text-xs truncate">{creative.ad_name}</h4>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => setSelectedCreative(creative)}
                            className="h-6 w-6 p-0"
                          >
                            <Eye className="h-3 w-3" />
                          </Button>
                        </div>
                        
                        {creative.media_url && (
                          <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                            <img 
                              src={creative.media_url} 
                              alt={creative.ad_name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            {creative.copy_text ? (
                              <CheckCircle className="h-3 w-3 text-green-500" />
                            ) : (
                              <AlertCircle className="h-3 w-3 text-orange-500" />
                            )}
                            <span className="text-[10px] text-muted-foreground">Copy</span>
                          </div>
                          
                          <div className="flex items-center gap-1.5">
                            {creative.media_url ? (
                              <CheckCircle className="h-3 w-3 text-green-500" />
                            ) : (
                              <AlertCircle className="h-3 w-3 text-orange-500" />
                            )}
                            <span className="text-[10px] text-muted-foreground">Mídia</span>
                          </div>
                        </div>
                        
                        {creative.aprovado_por && (
                          <div className="text-[10px] text-muted-foreground">
                            Aprovado por {creative.aprovado_por}
                          </div>
                        )}
                        
                        <div className="text-[10px] text-muted-foreground">
                          {new Date(creative.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ))}
              
              {/* Zona de drop visual */}
              <div className="h-16 border-2 border-dashed border-muted-foreground/25 rounded-lg flex items-center justify-center text-muted-foreground text-xs">
                Arraste criativos aqui
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Modais */}
      {showCreateModal && (
        <CreateAdModal
          campaignId={campaignId}
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {selectedCreative && (
        <CreativeDetailModal
          creative={selectedCreative}
          isOpen={!!selectedCreative}
          onClose={() => setSelectedCreative(null)}
        />
      )}
    </div>
  );
}
