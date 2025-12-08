/**
 * Kanban Board de Criativos - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Plus } from 'lucide-react';
import { useCampaignCreatives, useUpdateCampaignCreative, CampaignCreative } from '../../hooks/useCampaignCreatives';
import { getWorkflowStatusConfig, WorkflowStatus } from '../../utils/workflowStatusUtils';
import { useToast } from '@/core/ui/hooks/useToast';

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
  const [draggedCreative, setDraggedCreative] = useState<CampaignCreative | null>(null);
  const { toast } = useToast();

  const { data: creatives, isLoading } = useCampaignCreatives(campaignId);
  const updateCreative = useUpdateCampaignCreative();

  const getCreativesByStatus = (status: WorkflowStatus) => {
    return creatives?.filter(creative => creative.workflow_status === status) || [];
  };

  const handleDragStart = (e: React.DragEvent, creative: CampaignCreative) => {
    setDraggedCreative(creative);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e: React.DragEvent, newStatus: WorkflowStatus) => {
    e.preventDefault();
    
    if (!draggedCreative || draggedCreative.workflow_status === newStatus) {
      setDraggedCreative(null);
      return;
    }

    // Validação: só pode ir para aprovação se tiver copy e mídia
    if (newStatus === 'pronto_para_aprovacao') {
      if (!draggedCreative.copy_text || !draggedCreative.media_url) {
        toast({
          title: "Erro",
          description: "É necessário ter copy e mídia para enviar para aprovação",
          variant: "destructive",
        });
        setDraggedCreative(null);
        return;
      }
    }

    try {
      await updateCreative.mutateAsync({
        id: draggedCreative.id,
        workflow_status: newStatus,
      });
      
      toast({
        title: "Sucesso",
        description: "Status do criativo atualizado!",
      });
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar status do criativo",
        variant: "destructive",
      });
    } finally {
      setDraggedCreative(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-[--color-muted-foreground]">Carregando criativos...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-[--color-foreground]">
          Criativos - {campaignName}
        </h2>
        <Button size="sm" className="bg-[--color-primary] text-white">
          <Plus className="h-4 w-4 mr-2" />
          Novo Criativo
        </Button>
      </div>

      {/* Kanban Board */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {workflowStages.map((stage) => {
          const stageConfig = getWorkflowStatusConfig(stage);
          const stageCreatives = getCreativesByStatus(stage);

          return (
            <div
              key={stage}
              className="flex-shrink-0 w-80"
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, stage)}
            >
              <Card className="h-full bg-[--color-card] border-[--color-border]">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold text-[--color-foreground]">
                      {stageConfig.label}
                    </CardTitle>
                    <Badge 
                      variant="secondary" 
                      className="text-xs"
                      style={{ backgroundColor: `${stageConfig.color}20`, color: stageConfig.color }}
                    >
                      {stageCreatives.length}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 max-h-[600px] overflow-y-auto">
                  {stageCreatives.map((creative) => (
                    <div
                      key={creative.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, creative)}
                      className="p-3 rounded-lg border border-[--color-border] bg-[--color-background] cursor-move hover:shadow-md transition-shadow"
                    >
                      <div className="font-medium text-sm text-[--color-foreground] mb-1">
                        {creative.ad_name}
                      </div>
                      {creative.copy_text && (
                        <p className="text-xs text-[--color-muted-foreground] line-clamp-2 mb-2">
                          {creative.copy_text}
                        </p>
                      )}
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          #{creative.ad_number}
                        </Badge>
                        {creative.is_active && (
                          <Badge variant="default" className="text-xs bg-[--color-success]">
                            Ativo
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                  
                  {stageCreatives.length === 0 && (
                    <div className="text-center py-8 text-sm text-[--color-muted-foreground]">
                      Arraste criativos aqui
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          );
        })}
      </div>
    </div>
  );
}

