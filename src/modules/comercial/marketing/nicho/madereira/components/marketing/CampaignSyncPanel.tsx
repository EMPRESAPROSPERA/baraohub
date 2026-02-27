
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  Database, 
  ExternalLink,
  RefreshCw,
  Settings,
  TrendingUp,
  Zap
} from 'lucide-react';
import { useCampaigns, useSyncCampaignData } from '../../hooks/useCampaigns';
import { useApiCredentials } from '../../hooks/useApiCredentials';
import { useToast } from "@/core/ui/hooks/useToast";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { ApiCredentialsDialog } from './ApiCredentialsDialog';

const getSyncStatusIcon = (status: string) => {
  switch (status) {
    case 'success':
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    case 'syncing':
      return <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />;
    case 'error':
      return <AlertCircle className="h-4 w-4 text-red-500" />;
    default:
      return <Clock className="h-4 w-4 text-orange-500" />;
  }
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

export function CampaignSyncPanel() {
  const [syncingCampaigns, setSyncingCampaigns] = useState<Set<string>>(new Set());
  const { data: campaigns, isLoading } = useCampaigns();
  const { getCredentials } = useApiCredentials();
  const syncCampaign = useSyncCampaignData();
  const { toast } = useToast();

  const metaCredentials = getCredentials('meta');
  const googleCredentials = getCredentials('google');

  const handleSyncCampaign = async (campaignId: string, platform: 'meta' | 'google') => {
    const credentials = platform === 'meta' ? metaCredentials : googleCredentials;
    
    if (!credentials) {
      toast({
        title: "Credenciais não configuradas",
        description: `Configure as credenciais do ${platform === 'meta' ? 'Meta' : 'Google'} antes de sincronizar.`,
        variant: "destructive"
      });
      return;
    }

    setSyncingCampaigns(prev => new Set(prev).add(campaignId));

    try {
      await syncCampaign.mutateAsync({
        campaignId,
        platform,
        credentials: credentials.credentials
      });
    } catch (error) {
      console.error('Erro na sincronização:', error);
    } finally {
      setSyncingCampaigns(prev => {
        const newSet = new Set(prev);
        newSet.delete(campaignId);
        return newSet;
      });
    }
  };

  const handleSyncAllCampaigns = async () => {
    const metaCampaigns = campaigns?.filter(c => c.channel === 'meta') || [];
    const googleCampaigns = campaigns?.filter(c => c.channel === 'google') || [];

    // Sincronizar campanhas Meta
    if (metaCredentials && metaCampaigns.length > 0) {
      for (const campaign of metaCampaigns) {
        await handleSyncCampaign(campaign.id, 'meta');
      }
    }

    // Sincronizar campanhas Google
    if (googleCredentials && googleCampaigns.length > 0) {
      for (const campaign of googleCampaigns) {
        await handleSyncCampaign(campaign.id, 'google');
      }
    }
  };

  const getLastSyncTime = (lastSyncAt?: string) => {
    if (!lastSyncAt) return 'Nunca sincronizado';
    
    const date = new Date(lastSyncAt);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Agora mesmo';
    if (diffInMinutes < 60) return `${diffInMinutes} min atrás`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h atrás`;
    return `${Math.floor(diffInMinutes / 1440)} dias atrás`;
  };

  const metaCampaigns = campaigns?.filter(c => c.channel === 'meta') || [];
  const googleCampaigns = campaigns?.filter(c => c.channel === 'google') || [];
  const totalCampaigns = campaigns?.length || 0;
  const syncedCampaigns = campaigns?.filter(c => c.sync_status === 'success').length || 0;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/3" />
          <div className="h-32 bg-muted rounded" />
          <div className="h-48 bg-muted rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Status geral da sincronização */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Campanhas</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCampaigns}</div>
            <p className="text-xs text-muted-foreground">
              Campanhas cadastradas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sincronizadas</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{syncedCampaigns}</div>
            <p className="text-xs text-muted-foreground">
              {totalCampaigns > 0 ? `${Math.round((syncedCampaigns / totalCampaigns) * 100)}%` : '0%'} do total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">APIs Configuradas</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(metaCredentials ? 1 : 0) + (googleCredentials ? 1 : 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              Meta e Google Ads
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Alertas de configuração */}
      {(!metaCredentials || !googleCredentials) && (
        <Alert>
          <Settings className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>
              {!metaCredentials && !googleCredentials ? 
                'Configure as credenciais do Meta e Google Ads para sincronizar campanhas.' :
                !metaCredentials ? 
                'Configure as credenciais do Meta Ads para sincronizar campanhas do Facebook/Instagram.' :
                'Configure as credenciais do Google Ads para sincronizar campanhas do Google.'
              }
            </span>
            <ApiCredentialsDialog />
          </AlertDescription>
        </Alert>
      )}

      {/* Controles de sincronização */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Sincronização de Campanhas</CardTitle>
              <CardDescription>
                Mantenha seus dados de campanha atualizados com as plataformas publicitárias
              </CardDescription>
            </div>
            <Button 
              onClick={handleSyncAllCampaigns}
              disabled={(!metaCredentials && !googleCredentials) || syncCampaign.isPending}
              className="gap-2"
            >
              <Zap className="h-4 w-4" />
              Sincronizar Todas
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {totalCampaigns === 0 ? (
            <div className="text-center py-8">
              <Database className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhuma campanha encontrada</h3>
              <p className="text-muted-foreground">
                Crie campanhas na aba "Campanhas & Criativos" para poder sincronizá-las.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Campanhas Meta */}
              {metaCampaigns.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-blue-500" />
                    Meta Ads ({metaCampaigns.length})
                  </h4>
                  <div className="space-y-2">
                    {metaCampaigns.map((campaign) => (
                      <div key={campaign.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          {getSyncStatusIcon(campaign.sync_status)}
                          <div>
                            <p className="font-medium">{campaign.name}</p>
                            <p className="text-sm text-muted-foreground">
                              Última sincronização: {getLastSyncTime(campaign.last_sync_at)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {getSyncStatusBadge(campaign.sync_status)}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleSyncCampaign(campaign.id, 'meta')}
                            disabled={!metaCredentials || syncingCampaigns.has(campaign.id)}
                            className="gap-1"
                          >
                            {syncingCampaigns.has(campaign.id) ? (
                              <RefreshCw className="h-3 w-3 animate-spin" />
                            ) : (
                              <RefreshCw className="h-3 w-3" />
                            )}
                            Sincronizar
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Campanhas Google */}
              {googleCampaigns.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-green-500" />
                    Google Ads ({googleCampaigns.length})
                  </h4>
                  <div className="space-y-2">
                    {googleCampaigns.map((campaign) => (
                      <div key={campaign.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          {getSyncStatusIcon(campaign.sync_status)}
                          <div>
                            <p className="font-medium">{campaign.name}</p>
                            <p className="text-sm text-muted-foreground">
                              Última sincronização: {getLastSyncTime(campaign.last_sync_at)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {getSyncStatusBadge(campaign.sync_status)}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleSyncCampaign(campaign.id, 'google')}
                            disabled={!googleCredentials || syncingCampaigns.has(campaign.id)}
                            className="gap-1"
                          >
                            {syncingCampaigns.has(campaign.id) ? (
                              <RefreshCw className="h-3 w-3 animate-spin" />
                            ) : (
                              <RefreshCw className="h-3 w-3" />
                            )}
                            Sincronizar
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Informações sobre sincronização automática */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Sincronização Automática
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span>Status da sincronização automática:</span>
              <Badge variant="default">Ativo</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Frequência:</span>
              <span className="text-sm text-muted-foreground">A cada 1 hora</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Próxima sincronização:</span>
              <span className="text-sm text-muted-foreground">
                {new Date(Date.now() + 60 * 60 * 1000).toLocaleTimeString('pt-BR')}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
