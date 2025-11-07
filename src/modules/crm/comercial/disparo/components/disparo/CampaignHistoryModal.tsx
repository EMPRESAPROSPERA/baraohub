
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Clock, Users, Send, AlertCircle, CheckCircle, RefreshCw, Eye } from 'lucide-react';
import { useCampaignHistory } from '../../hooks/useCampaignHistory';
import { useMassCampaigns } from '../../hooks/useMassCampaigns';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface CampaignHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDispatchCampaign?: (campaignId: string) => void;
}

export const CampaignHistoryModal: React.FC<CampaignHistoryModalProps> = ({
  isOpen,
  onClose,
  onDispatchCampaign
}) => {
  const { data: campaigns, isLoading: campaignsLoading } = useMassCampaigns();
  const { data: history, isLoading: historyLoading } = useCampaignHistory();

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      'sent': { label: 'Enviado', variant: 'default' as const, icon: CheckCircle },
      'delivered': { label: 'Entregue', variant: 'secondary' as const, icon: CheckCircle },
      'failed': { label: 'Falhou', variant: 'destructive' as const, icon: AlertCircle },
      'pending': { label: 'Pendente', variant: 'outline' as const, icon: Clock }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    const Icon = config.icon;
    
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const getCampaignStatusBadge = (campaign: any) => {
    if (campaign.total_dispatches > 0) {
      return <Badge variant="secondary">Disparada ({campaign.total_dispatches}x)</Badge>;
    }
    return <Badge variant="outline">Rascunho</Badge>;
  };

  if (campaignsLoading || historyLoading) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Histórico de Campanhas</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center p-8">
            <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
            <span className="ml-2">Carregando...</span>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>?? Histórico de Campanhas</DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh]">
          <div className="space-y-6">
            {/* Campanhas Criadas */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Campanhas Criadas</h3>
              
              {campaigns && campaigns.length > 0 ? (
                <div className="grid gap-4">
                  {campaigns.map((campaign) => (
                    <Card key={campaign.id} className="border-l-4 border-l-blue-500">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">{campaign.name}</CardTitle>
                          {getCampaignStatusBadge(campaign)}
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <span className="text-muted-foreground dark:text-muted-foreground/70">Criado em:</span>
                            <p className="font-medium">
                              {format(new Date(campaign.created_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                            </p>
                          </div>
                          
                          <div>
                            <span className="text-muted-foreground dark:text-muted-foreground/70">Etapa:</span>
                            <p className="font-medium">{campaign.stage}</p>
                          </div>
                          
                          <div>
                            <span className="text-muted-foreground dark:text-muted-foreground/70">Status:</span>
                            <p className="font-medium">{campaign.status}</p>
                          </div>
                          
                          <div>
                            <span className="text-muted-foreground dark:text-muted-foreground/70">Último Disparo:</span>
                            <p className="font-medium">
                              {campaign.last_dispatched_at 
                                ? format(new Date(campaign.last_dispatched_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })
                                : 'Nunca'
                              }
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between pt-2">
                          <div className="flex items-center gap-4 text-sm text-muted-foreground dark:text-muted-foreground/80">
                            <span className="flex items-center gap-1">
                              <Send className="h-4 w-4" />
                              {campaign.total_dispatches || 0} disparos
                            </span>
                            
                            {campaign.image_url && (
                              <span className="flex items-center gap-1">
                                ?? Imagem
                              </span>
                            )}
                            
                            {campaign.video_url && (
                              <span className="flex items-center gap-1">
                                ?? Vídeo
                              </span>
                            )}
                          </div>
                          
                          {onDispatchCampaign && (
                            <Button
                              size="sm"
                              onClick={() => onDispatchCampaign(campaign.id)}
                              className="flex items-center gap-1"
                            >
                              <Send className="h-3 w-3" />
                              Disparar Novamente
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card className="p-6 text-center text-muted-foreground dark:text-muted-foreground/70">
                  <p>Nenhuma campanha criada ainda.</p>
                </Card>
              )}
            </div>

            {/* Histórico de Disparos */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Histórico de Disparos</h3>
              
              {history && history.length > 0 ? (
                <div className="space-y-4">
                  {history.map((dispatch) => {
                    const campaign = campaigns?.find(c => c.id === dispatch.campaign_id);
                    
                    return (
                      <Card key={dispatch.id} className="border-l-4 border-l-green-500">
                        <CardContent className="pt-4">
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="font-medium">
                              {campaign?.name || 'Campanha não encontrada'}
                            </h4>
                            {getStatusBadge(dispatch.status)}
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-muted-foreground dark:text-muted-foreground/70">Disparado em:</span>
                              <p className="font-medium">
                                {format(new Date(dispatch.dispatched_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                              </p>
                            </div>
                            
                            <div>
                              <span className="text-muted-foreground dark:text-muted-foreground/70 flex items-center gap-1">
                                <Users className="h-3 w-3" />
                                Leads:
                              </span>
                              <p className="font-medium">{dispatch.leads_count}</p>
                            </div>
                            
                            <div>
                              <span className="text-muted-foreground dark:text-muted-foreground/70">Webhook:</span>
                              <p className="font-medium text-xs truncate">
                                {new URL(dispatch.webhook_url).hostname}
                              </p>
                            </div>
                            
                            <div>
                              <span className="text-muted-foreground dark:text-muted-foreground/70">Status:</span>
                              <p className="font-medium">{dispatch.status}</p>
                            </div>
                          </div>
                          
                          {dispatch.error_message && (
                            <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded">
                              <p className="text-sm text-red-700">
                                <strong>Erro:</strong> {dispatch.error_message}
                              </p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <Card className="p-6 text-center text-muted-foreground dark:text-muted-foreground/70">
                  <p>Nenhum disparo realizado ainda.</p>
                </Card>
              )}
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
