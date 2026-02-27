import { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { AlertTriangle, DollarSign, Lightbulb, Megaphone, Target, TrendingDown, TrendingUp, Users } from "lucide-react";
import { Badge } from "@/core/ui/library/badge";
import { Progress } from "@/core/ui/library/progress";
import { useMarketingCampaigns } from "@/modules/comercial/marketing/nicho/madereira/hooks/useMarketingCampaigns";

const MarketingDashboard = () => {
  const { data: campaigns = [] } = useMarketingCampaigns();

  // Cálculos de métricas memoizados
  const metrics = useMemo(() => {
    const totalSpent = campaigns.reduce((acc, c) => acc + Number(c.spent), 0);
    const totalConversions = campaigns.reduce((acc, c) => acc + c.conversions, 0);
    const totalImpressions = campaigns.reduce((acc, c) => acc + c.impressions, 0);
    const totalClicks = campaigns.reduce((acc, c) => acc + c.clicks, 0);
    
    const avgROAS = totalSpent > 0 ? (totalConversions * 150 / totalSpent) : 0;
    const avgCAC = totalConversions > 0 ? (totalSpent / totalConversions) : 0;
    const ctr = totalImpressions > 0 ? (totalClicks / totalImpressions * 100) : 0;
    
    const targetBudget = 8000;
    const budgetProgress = (totalSpent / targetBudget) * 100;

    return {
      totalSpent,
      totalConversions,
      totalImpressions,
      totalClicks,
      avgROAS,
      avgCAC,
      ctr,
      targetBudget,
      budgetProgress
    };
  }, [campaigns]);

  // Determinar cor do ROAS (pura, não precisa memo)
  const getROASColor = (roas: number) => {
    if (roas >= 2.0) return "text-green-600";
    if (roas >= 1.0) return "text-orange-600";
    return "text-red-600";
  };

  // Melhor campanha memoizada
  const bestCampaign = useMemo(() => {
    if (campaigns.length === 0) return null;
    return campaigns.reduce((best, current) => {
      const currentROAS = Number(current.spent) > 0 ? (current.conversions * 150 / Number(current.spent)) : 0;
      const bestROAS = Number(best.spent) > 0 ? (best.conversions * 150 / Number(best.spent)) : 0;
      return currentROAS > bestROAS ? current : best;
    });
  }, [campaigns]);

  // Campanhas sem conversão memoizadas
  const activeCampaignsWithoutConversions = useMemo(() => 
    campaigns.filter(c => c.status === 'active' && c.conversions === 0),
    [campaigns]
  );

  return (
    <div className="space-y-6">
      {/* Indicadores Principais */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ROAS Médio</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getROASColor(metrics.avgROAS)}`}>
              {metrics.avgROAS.toFixed(2)}x
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              {metrics.avgROAS >= 2.0 ? (
                <><TrendingUp className="h-3 w-3 text-green-600" /> Excelente!</>
              ) : metrics.avgROAS >= 1.0 ? (
                <><TrendingUp className="h-3 w-3 text-orange-600" /> Atenção</>
              ) : (
                <><TrendingDown className="h-3 w-3 text-red-600" /> Crítico</>
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">CAC Médio</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {metrics.avgCAC.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              {metrics.avgCAC < 50 ? (
                <span className="text-green-600">Abaixo da meta!</span>
              ) : (
                <span className="text-orange-600">Meta: R$ 50</span>
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversões</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalConversions}</div>
            <p className="text-xs text-muted-foreground">
              CTR: {metrics.ctr.toFixed(2)}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Investimento</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {metrics.totalSpent.toLocaleString()}</div>
            <Progress value={metrics.budgetProgress} className="mt-2 h-2" />
            <p className="text-xs text-muted-foreground mt-1">
              Meta: R$ {metrics.targetBudget.toLocaleString()}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Leads Gerados</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalConversions}</div>
            <p className="text-xs text-muted-foreground">
              Principal: {bestCampaign?.platform || 'N/A'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Melhor Campanha</CardTitle>
            <Megaphone className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold truncate">
              {bestCampaign?.name || 'Nenhuma'}
            </div>
            <p className="text-xs text-muted-foreground">
              {bestCampaign ? `${bestCampaign.conversions} conversões` : 'Crie sua primeira campanha'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Insights da IA */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-primary" />
            Insights da IA
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {bestCampaign && metrics.avgROAS >= 2.0 ? (
            <div className="flex gap-2">
              <Badge variant="default" className="shrink-0">Destaque</Badge>
              <p className="text-sm">
                Sua campanha <strong>"{bestCampaign.name}"</strong> teve ROAS acima da média. 
                Sugestão: replique o modelo visual e copy dela em novas campanhas.
              </p>
            </div>
          ) : null}
          
          {metrics.avgCAC > 50 && (
            <div className="flex gap-2">
              <Badge variant="secondary" className="shrink-0">Atenção</Badge>
              <p className="text-sm">
                Seu CAC está {((metrics.avgCAC - 50) / 50 * 100).toFixed(0)}% acima da meta (R$ 50). 
                Sugestão: teste criativos com fundos mais claros e CTAs mais diretos.
              </p>
            </div>
          )}

          {metrics.ctr < 2 && metrics.totalImpressions > 0 && (
            <div className="flex gap-2">
              <Badge variant="secondary" className="shrink-0">Dica</Badge>
              <p className="text-sm">
                Seu CTR está baixo ({metrics.ctr.toFixed(2)}%). Tente usar títulos mais chamativos e 
                incluir números ou perguntas no copy.
              </p>
            </div>
          )}

          {campaigns.length === 0 && (
            <div className="flex gap-2">
              <Badge variant="outline" className="shrink-0">Início</Badge>
              <p className="text-sm">
                Crie sua primeira campanha e comece a rastrear seus resultados. 
                A IA irá gerar insights personalizados baseados no seu desempenho.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Alertas Automáticos */}
      <Card className="border-orange-200 bg-orange-50/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-orange-700">
            <AlertTriangle className="h-5 w-5" />
            Alertas e Recomendações
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {activeCampaignsWithoutConversions.length > 0 ? (
            <div className="flex items-start gap-2 text-sm">
              <AlertTriangle className="h-4 w-4 text-orange-600 mt-0.5" />
              <p>
                Você tem <strong>{activeCampaignsWithoutConversions.length} campanha(s) ativa(s)</strong> sem conversões. 
                Revise o copy, criativo ou público-alvo.
              </p>
            </div>
          ) : null}

          {metrics.totalSpent > metrics.targetBudget * 0.8 && (
            <div className="flex items-start gap-2 text-sm">
              <AlertTriangle className="h-4 w-4 text-orange-600 mt-0.5" />
              <p>
                Você já gastou <strong>{metrics.budgetProgress.toFixed(0)}%</strong> do seu orçamento mensal. 
                Monitore seus investimentos.
              </p>
            </div>
          )}

          {campaigns.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhum alerta no momento. Crie campanhas para começar a receber alertas inteligentes.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MarketingDashboard;
