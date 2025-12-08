
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { 
  Plus, 
  Search, 
  Filter, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Target, 
  Eye,
  Edit,
  Trash2,
  Palette,
  ExternalLink,
  AlertCircle
} from 'lucide-react';
import { useCampaigns, useDeleteCampaign, type CampaignFilters } from '../../hooks/useCampaigns';
import { MarketingCampaignForm } from './MarketingCampaignForm';
import { CampaignMetrics } from './CampaignMetrics';
import { useNavigate } from 'react-router-dom';
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { formatCurrency } from '../../utils/formatters';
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

const getChannelBadge = (channel: string) => {
  const channelConfig = {
    meta: { label: 'Meta Ads', variant: 'default' as const, color: 'bg-blue-500' },
    google: { label: 'Google Ads', variant: 'secondary' as const, color: 'bg-green-500' },
    organic: { label: 'WhatsApp/Orgânico', variant: 'outline' as const, color: 'bg-emerald-500' }
  };
  
  const config = channelConfig[channel as keyof typeof channelConfig] || channelConfig.organic;
  
  return (
    <Badge variant={config.variant} className="gap-1">
      <div className={`w-2 h-2 rounded-full ${config.color}`} />
      {config.label}
    </Badge>
  );
};

const getSyncStatusBadge = (status: string) => {
  const statusConfig = {
    pending: { label: 'Pendente', variant: 'secondary' as const },
    syncing: { label: 'Sincronizando...', variant: 'default' as const },
    success: { label: 'Sincronizado', variant: 'default' as const },
    error: { label: 'Erro', variant: 'destructive' as const }
  };
  
  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
  
  return <Badge variant={config.variant}>{config.label}</Badge>;
};

export function MarketingCampaignsManager() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<CampaignFilters>({});
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedCampaignForMetrics, setSelectedCampaignForMetrics] = useState<string | null>(null);

  const { data: campaigns, isLoading, error } = useCampaigns(filters);
  const deleteCampaign = useDeleteCampaign();

  const filteredCampaigns = campaigns?.filter(campaign =>
    campaign.name.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const handleEditCampaign = (campaignId: string) => {
    // TODO: Implementar edição de campanha
    console.log('Editar campanha:', campaignId);
  };

  const handleDeleteCampaign = async (campaignId: string) => {
    try {
      await deleteCampaign.mutateAsync(campaignId);
    } catch (error) {
      console.error('Erro ao deletar campanha:', error);
    }
  };

  const handleManageCreatives = (campaignId: string, campaignName: string) => {
    navigate(`/marketing?campaignId=${campaignId}&campaignName=${encodeURIComponent(campaignName)}`);
  };

  const calculateProgress = (actual: number, goal: number) => {
    return goal > 0 ? (actual / goal) * 100 : 0;
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-1/3 mb-4" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-48 bg-muted rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Erro ao carregar campanhas. Tente novamente mais tarde.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header com controles */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between">
        <div className="flex flex-1 gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Buscar campanhas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <Select value={filters.channel || 'all'} onValueChange={(value) => setFilters({ ...filters, channel: value === 'all' ? undefined : value })}>
            <SelectTrigger className="w-40">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Canal" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os canais</SelectItem>
              <SelectItem value="meta">Meta Ads</SelectItem>
              <SelectItem value="google">Google Ads</SelectItem>
              <SelectItem value="organic">WhatsApp/Orgânico</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button onClick={() => setShowCreateForm(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Nova Campanha
        </Button>
      </div>

      {/* Lista de campanhas */}
      {filteredCampaigns.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Target className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhuma campanha encontrada</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchTerm ? 'Tente ajustar os filtros de busca.' : 'Crie sua primeira campanha para começar.'}
            </p>
            {!searchTerm && (
              <Button onClick={() => setShowCreateForm(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                Criar Primeira Campanha
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCampaigns.map((campaign) => {
            const leadProgress = calculateProgress(campaign.actual_leads, campaign.lead_goal);
            const isOverBudget = campaign.actual_cost > campaign.investment;
            
            return (
              <Card key={campaign.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg line-clamp-2">{campaign.name}</CardTitle>
                      <div className="flex items-center gap-2 mt-2">
                        {getChannelBadge(campaign.channel)}
                        {getSyncStatusBadge(campaign.sync_status)}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  {/* Métricas principais */}
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Meta de Leads</p>
                      <p className="font-semibold">{campaign.lead_goal.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Leads Atuais</p>
                      <div className="flex items-center gap-1">
                        <p className="font-semibold">{campaign.actual_leads.toLocaleString()}</p>
                        {leadProgress >= 100 ? (
                          <TrendingUp className="h-3 w-3 text-green-500" />
                        ) : (
                          <TrendingDown className="h-3 w-3 text-orange-500" />
                        )}
                      </div>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Investimento</p>
                      <p className="font-semibold">{formatCurrency(campaign.investment)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Gasto Atual</p>
                      <p className={`font-semibold ${isOverBudget ? 'text-red-500' : 'text-green-600'}`}>
                        {formatCurrency(campaign.actual_cost)}
                      </p>
                    </div>
                  </div>

                  {/* Barra de progresso */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Progresso de Leads</span>
                      <span>{leadProgress.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full transition-all ${
                          leadProgress >= 100 ? 'bg-green-500' : 
                          leadProgress >= 70 ? 'bg-blue-500' : 
                          'bg-orange-500'
                        }`}
                        style={{ width: `${Math.min(leadProgress, 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Botões de ação */}
                  <div className="flex gap-2 pt-2">
                    <Button 
                      variant="default" 
                      size="sm" 
                      onClick={() => handleManageCreatives(campaign.id, campaign.name)}
                      className="flex-1 gap-1"
                    >
                      <Palette className="h-3 w-3" />
                      Criativos
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setSelectedCampaignForMetrics(campaign.id)}
                    >
                      <Eye className="h-3 w-3" />
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleEditCampaign(campaign.id)}
                    >
                      <Edit className="h-3 w-3" />
                    </Button>
                    
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                          <AlertDialogDescription>
                            Tem certeza que deseja excluir a campanha "{campaign.name}"? Esta ação não pode ser desfeita.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction 
                            onClick={() => handleDeleteCampaign(campaign.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Excluir
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modais */}
      {showCreateForm && (
        <MarketingCampaignForm 
          isOpen={showCreateForm}
          onClose={() => setShowCreateForm(false)}
        />
      )}

      {selectedCampaignForMetrics && (
        <CampaignMetrics 
          campaignId={selectedCampaignForMetrics}
          onClose={() => setSelectedCampaignForMetrics(null)}
        />
      )}
    </div>
  );
}
