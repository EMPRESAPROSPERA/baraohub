
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from "@/core/ui/library/skeleton";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { 
  BarChart3, 
  Calendar, 
  DollarSign, 
  Target, 
  TrendingDown,
  TrendingUp,
  Users
} from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

interface CampaignMetricsProps {
  campaignId: string | null;
  onClose: () => void;
}

export const CampaignMetrics: React.FC<CampaignMetricsProps> = ({ campaignId, onClose }) => {
  const { data: campaign, isLoading, error } = useQuery({
    queryKey: ['campaign-metrics', campaignId],
    queryFn: async () => {
      if (!campaignId) return null;
      
      const { data, error } = await supabase
        .schema('mod_marketing')
        .from('campaigns')
        .select('*')
        .eq('id', campaignId)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!campaignId,
  });

  if (!campaignId) return null;

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="space-y-4">
          <Skeleton className="h-8 w-[200px]" />
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <Alert variant="destructive">
          <AlertDescription>
            Erro ao carregar métricas da campanha.
          </AlertDescription>
        </Alert>
      );
    }

    if (!campaign) {
      return (
        <Alert>
          <AlertDescription>
            Campanha não encontrada.
          </AlertDescription>
        </Alert>
      );
    }

    const roi = campaign.investment > 0 ? 
      ((campaign.actual_cost - campaign.investment) / campaign.investment) * 100 : 0;
    const cpl = campaign.actual_leads > 0 ? 
      campaign.actual_cost / campaign.actual_leads : 0;
    const conversionRate = campaign.lead_goal > 0 ? 
      (campaign.actual_leads / campaign.lead_goal) * 100 : 0;

    return (
      <div className="space-y-6">
        {/* Header Info */}
        <div className="text-center">
          <h3 className="text-xl font-semibold">{campaign.name}</h3>
          <p className="text-muted-foreground">Métricas detalhadas da campanha</p>
        </div>

        {/* Main Metrics */}
        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Meta de Leads
              </CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{campaign.lead_goal.toLocaleString('pt-BR')}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Leads Reais
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center gap-2">
                {campaign.actual_leads.toLocaleString('pt-BR')}
                {campaign.actual_leads >= campaign.lead_goal ? (
                  <TrendingUp className="h-4 w-4 text-green-500" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-red-500" />
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {conversionRate.toFixed(1)}% da meta
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Investimento
              </CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(campaign.investment)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                CPL (Custo por Lead)
              </CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                R$ {cpl.toFixed(2)}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Performance Indicators */}
        <div className="space-y-4">
          <h4 className="text-lg font-semibold">Indicadores de Performance</h4>
          
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span>ROI (Retorno sobre Investimento)</span>
              <Badge variant={roi > 0 ? "default" : "destructive"}>
                {roi.toFixed(1)}%
              </Badge>
            </div>
            
            <div className="flex justify-between items-center">
              <span>Taxa de Conversão</span>
              <Badge variant={conversionRate >= 100 ? "default" : "secondary"}>
                {conversionRate.toFixed(1)}%
              </Badge>
            </div>
            
            <div className="flex justify-between items-center">
              <span>Canal</span>
              <Badge variant="outline">
                {campaign.channel === 'meta' ? 'Meta Ads' : 
                 campaign.channel === 'google' ? 'Google Ads' : 'Orgânico'}
              </Badge>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Progresso da Meta</span>
            <span>{conversionRate.toFixed(1)}%</span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div 
              className="bg-primary h-2 rounded-full transition-all duration-300"
              style={{ 
                width: `${Math.min(conversionRate, 100)}%` 
              }}
            />
          </div>
        </div>

        {/* Date Info */}
        {(campaign.start_date || campaign.end_date) && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Período da Campanha
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground">
                {campaign.start_date && (
                  <p>Início: {new Date(campaign.start_date).toLocaleDateString('pt-BR')}</p>
                )}
                {campaign.end_date && (
                  <p>Fim: {new Date(campaign.end_date).toLocaleDateString('pt-BR')}</p>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    );
  };

  return (
    <Dialog open={!!campaignId} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Métricas da Campanha</DialogTitle>
        </DialogHeader>
        {renderContent()}
      </DialogContent>
    </Dialog>
  );
};
