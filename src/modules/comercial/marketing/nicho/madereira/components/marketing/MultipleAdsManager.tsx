import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { 
  AlertCircle, 
  BarChart3, 
  CheckCircle, 
  Clock, 
  Copy, 
  Edit, 
  Eye, 
  FileText,
  Filter,
  Palette,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
  Users
} from 'lucide-react';
import { useCampaignCreatives, useCreateCampaignCreative, useDeleteCampaignCreative, useUpdateCampaignCreative } from '@/modules/comercial/marketing/nicho/madereira/hooks/useCampaignCreatives';
import { CampaignCreative } from "../../types/creative";
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { AdCreativeCard } from './AdCreativeCard';
import { CreateAdModal } from './CreateAdModal';
import { AdPerformanceModal } from './AdPerformanceModal';
import { CreativeKanbanBoard } from './CreativeKanbanBoard';
import { WorkflowStatusBadge } from './WorkflowStatusBadge';
import { WorkflowStatus, getWorkflowStatusConfig } from '../../utils/workflowStatusUtils';
import { useToast } from "@/core/ui/hooks/useToast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/core/ui/library/alert-dialog";

interface MultipleAdsManagerProps {
  campaignId: string;
  campaignName: string;
}

export function MultipleAdsManager({ campaignId, campaignName }: MultipleAdsManagerProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [workflowStatusFilter, setWorkflowStatusFilter] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedAdForPerformance, setSelectedAdForPerformance] = useState<string | null>(null);
  const [selectedAds, setSelectedAds] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'kanban'>('grid');

  const { user } = useAuth();
  const { toast } = useToast();
  const { data: creatives, isLoading } = useCampaignCreatives(campaignId);
  const createCreative = useCreateCampaignCreative();
  const updateCreative = useUpdateCampaignCreative();
  const deleteCreative = useDeleteCampaignCreative();

  // Função para verificar se o anúncio está publicado via UTM
  const isPublishedViaUTM = (creative: CampaignCreative) => {
    return creative.publication_status === 'publicado' || 
           creative.publication_status === 'publicado_meta' ||
           (creative.meta_ad_id && creative.meta_creative_id);
  };

  // Função para lidar com o clique em "Visualizar" no Grid
  const handleViewCreative = (creative: CampaignCreative) => {
    if (isPublishedViaUTM(creative)) {
      setSelectedAdForPerformance(creative.id);
    } else {
      toast({
        title: "Anúncio não publicado",
        description: "Este anúncio ainda não foi publicado. Publique-o primeiro para visualizar a performance.",
        variant: "default",
      });
    }
  };

  const filteredCreatives = creatives?.filter(creative => {
    const matchesSearch = creative.ad_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         creative.copy_text?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesWorkflowStatus = workflowStatusFilter === 'all' || 
                                 creative.workflow_status === workflowStatusFilter;
    
    return matchesSearch && matchesWorkflowStatus;
  }) || [];

  // Calcular estatísticas por status
  const statusStats = creatives?.reduce((acc, creative) => {
    acc[creative.workflow_status as WorkflowStatus] = (acc[creative.workflow_status as WorkflowStatus] || 0) + 1;
    return acc;
  }, {} as Record<WorkflowStatus, number>) || {};

  const handleDuplicateAd = async (creative: CampaignCreative) => {
    if (!user?.id) return;
    
    await createCreative.mutateAsync({
      campaign_id: campaignId,
      user_id: user.id,
      copy_text: creative.copy_text,
      media_url: creative.media_url,
      ad_name: `${creative.ad_name} (Cópia)`,
      ad_number: 0, // Será calculado automaticamente
      workflow_status: 'planejamento',
      priority: creative.priority,
      is_active: false,
      performance_data: {},
      briefing_link: creative.briefing_link,
      comentarios: creative.comentarios,
      referencia_images: creative.referencia_images || [],
      arquivos_briefing: creative.arquivos_briefing || [],
      aprovado_por: null,
      data_aprovacao: null,
      // Novos campos obrigatórios
      pdf_planejamento_url: creative.pdf_planejamento_url,
      notas_estrategicas: creative.notas_estrategicas,
      publico_alvo: creative.publico_alvo,
      copy_status: 'rascunho',
      midia_status: 'rascunho',
      legenda_post: creative.legenda_post,
      referencias_links: creative.referencias_links,
      // Meta-related fields
      meta_campaign_id: null,
      meta_adset_id: null,
      meta_creative_id: null,
      publication_status: 'nao_publicado',
      published_to_meta_at: null,
      approved_at: null,
      published_at: null,
      meta_ad_id: null
    });
  };

  const handleToggleActive = async (creativeId: string, isActive: boolean) => {
    await updateCreative.mutateAsync({
      id: creativeId,
      is_active: !isActive
    });
  };

  const handleDeleteAd = async (creativeId: string) => {
    await deleteCreative.mutateAsync(creativeId);
  };

  const handleBatchAction = async (action: string) => {
    if (selectedAds.length === 0) return;

    for (const adId of selectedAds) {
      switch (action) {
        case 'activate':
          await updateCreative.mutateAsync({ id: adId, is_active: true });
          break;
        case 'pause':
          await updateCreative.mutateAsync({ id: adId, is_active: false });
          break;
        case 'approve_copy':
          await updateCreative.mutateAsync({ id: adId, copy_status: 'finalizado' });
          break;
        case 'approve_media':
          await updateCreative.mutateAsync({ id: adId, midia_status: 'finalizado' });
          break;
      }
    }
    setSelectedAds([]);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/3" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-64 bg-muted rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header com controles */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold">Anúncios da Campanha</h2>
          <p className="text-muted-foreground">{campaignName}</p>
          <p className="text-sm text-muted-foreground">
            {filteredCreatives.length} de {creatives?.length || 0} anúncios • 
            Máximo: 30 anúncios por campanha
          </p>
        </div>
        
        <div className="flex gap-2">
          <div className="flex border rounded-lg p-1">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('grid')}
            >
              <BarChart3 className="h-4 w-4 mr-1" />
              Grid
            </Button>
            <Button
              variant={viewMode === 'kanban' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('kanban')}
            >
              <Palette className="h-4 w-4 mr-1" />
              Kanban
            </Button>
          </div>
          
          {selectedAds.length > 0 && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => handleBatchAction('activate')}>
                <Play className="h-4 w-4 mr-1" />
                Ativar ({selectedAds.length})
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleBatchAction('pause')}>
                <Pause className="h-4 w-4 mr-1" />
                Pausar
              </Button>
            </div>
          )}
          
          <Button 
            onClick={() => setShowCreateModal(true)} 
            disabled={(creatives?.length || 0) >= 30}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            Novo Anúncio ({(creatives?.length || 0)}/30)
          </Button>
        </div>
      </div>

      {/* Estatísticas por Status */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        {(['planejamento', 'pronto_para_desenvolvimento', 'em_desenvolvimento', 'pronto_para_aprovacao', 'aprovado_marketing', 'publicado'] as WorkflowStatus[]).map(status => {
          const count = statusStats[status] || 0;
          const config = getWorkflowStatusConfig(status);
          return (
            <Card key={status} className="p-3">
              <div className="text-center space-y-2">
                <div className="flex items-center justify-center">
                  <config.icon className={`h-5 w-5 ${config.color}`} />
                </div>
                <div className="text-2xl font-bold">{count}</div>
                <div className="text-xs text-muted-foreground">{config.label}</div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Modo Kanban */}
      {viewMode === 'kanban' ? (
        <CreativeKanbanBoard 
          campaignId={campaignId} 
          campaignName={campaignName} 
        />
      ) : (
        <>
          {/* Filtros e busca */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Buscar anúncios..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Tabs value={workflowStatusFilter} onValueChange={setWorkflowStatusFilter} className="w-auto">
              <TabsList>
                <TabsTrigger value="all">Todos</TabsTrigger>
                <TabsTrigger value="planejamento">Planejamento</TabsTrigger>
                <TabsTrigger value="pronto_para_desenvolvimento">Pronto Dev</TabsTrigger>
                <TabsTrigger value="em_desenvolvimento">Em Dev</TabsTrigger>
                <TabsTrigger value="pronto_para_aprovacao">Pronto Aprov</TabsTrigger>
                <TabsTrigger value="aprovado_marketing">Aprovado</TabsTrigger>
                <TabsTrigger value="publicado">Publicado</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Grid de anúncios */}
          {filteredCreatives.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Users className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum anúncio encontrado</h3>
                <p className="text-muted-foreground text-center mb-4">
                  {searchTerm || workflowStatusFilter !== 'all' 
                    ? 'Tente ajustar os filtros de busca.' 
                    : 'Crie seu primeiro anúncio para começar.'}
                </p>
                {!searchTerm && workflowStatusFilter === 'all' && (
                  <Button onClick={() => setShowCreateModal(true)} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Criar Primeiro Anúncio
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCreatives.map((creative) => (
                <AdCreativeCard
                  key={creative.id}
                  creative={creative}
                  onView={() => handleViewCreative(creative)}
                  onRefresh={() => {}}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Modais */}
      {showCreateModal && (
        <CreateAdModal
          campaignId={campaignId}
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {selectedAdForPerformance && (
        <AdPerformanceModal
          creativeId={selectedAdForPerformance}
          onClose={() => setSelectedAdForPerformance(null)}
        />
      )}
    </div>
  );
}
