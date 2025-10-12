import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Users, Target, DollarSign, Megaphone, AlertTriangle, Lightbulb } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const MarketingDashboard = () => {
  const { data: campaigns = [] } = useQuery({
    queryKey: ['marketing-campaigns'],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { data } = await supabase
        .from('marketing_campaigns')
        .select('*')
        .eq('company_id', profile?.company_id)
        .order('created_at', { ascending: false });

      return data || [];
    }
  });

  // Cálculos de métricas
  const totalSpent = campaigns.reduce((acc, c) => acc + Number(c.spent), 0);
  const totalConversions = campaigns.reduce((acc, c) => acc + c.conversions, 0);
  const totalImpressions = campaigns.reduce((acc, c) => acc + c.impressions, 0);
  const totalClicks = campaigns.reduce((acc, c) => acc + c.clicks, 0);
  
  const avgROAS = totalSpent > 0 ? (totalConversions * 150 / totalSpent) : 0; // Estimativa R$150 por conversão
  const avgCAC = totalConversions > 0 ? (totalSpent / totalConversions) : 0;
  const ctr = totalImpressions > 0 ? (totalClicks / totalImpressions * 100) : 0;
  
  const targetBudget = 8000;
  const budgetProgress = (totalSpent / targetBudget) * 100;

  // Determinar cor do ROAS
  const getROASColor = (roas: number) => {
    if (roas >= 2.0) return "text-green-600";
    if (roas >= 1.0) return "text-orange-600";
    return "text-red-600";
  };

  // Melhor campanha
  const bestCampaign = campaigns.length > 0 
    ? campaigns.reduce((best, current) => {
        const currentROAS = Number(current.spent) > 0 ? (current.conversions * 150 / Number(current.spent)) : 0;
        const bestROAS = Number(best.spent) > 0 ? (best.conversions * 150 / Number(best.spent)) : 0;
        return currentROAS > bestROAS ? current : best;
      })
    : null;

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
            <div className={`text-2xl font-bold ${getROASColor(avgROAS)}`}>
              {avgROAS.toFixed(2)}x
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              {avgROAS >= 2.0 ? (
                <><TrendingUp className="h-3 w-3 text-green-600" /> Excelente!</>
              ) : avgROAS >= 1.0 ? (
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
            <div className="text-2xl font-bold">R$ {avgCAC.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              {avgCAC < 50 ? (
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
            <div className="text-2xl font-bold">{totalConversions}</div>
            <p className="text-xs text-muted-foreground">
              CTR: {ctr.toFixed(2)}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Investimento</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {totalSpent.toLocaleString()}</div>
            <Progress value={budgetProgress} className="mt-2 h-2" />
            <p className="text-xs text-muted-foreground mt-1">
              Meta: R$ {targetBudget.toLocaleString()}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Leads Gerados</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalConversions}</div>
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
          {bestCampaign && avgROAS >= 2.0 ? (
            <div className="flex gap-2">
              <Badge variant="default" className="shrink-0">Destaque</Badge>
              <p className="text-sm">
                Sua campanha <strong>"{bestCampaign.name}"</strong> teve ROAS acima da média. 
                Sugestão: replique o modelo visual e copy dela em novas campanhas.
              </p>
            </div>
          ) : null}
          
          {avgCAC > 50 && (
            <div className="flex gap-2">
              <Badge variant="secondary" className="shrink-0">Atenção</Badge>
              <p className="text-sm">
                Seu CAC está {((avgCAC - 50) / 50 * 100).toFixed(0)}% acima da meta (R$ 50). 
                Sugestão: teste criativos com fundos mais claros e CTAs mais diretos.
              </p>
            </div>
          )}

          {ctr < 2 && totalImpressions > 0 && (
            <div className="flex gap-2">
              <Badge variant="secondary" className="shrink-0">Dica</Badge>
              <p className="text-sm">
                Seu CTR está baixo ({ctr.toFixed(2)}%). Tente usar títulos mais chamativos e 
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
          {campaigns.filter(c => c.status === 'active' && c.conversions === 0).length > 0 ? (
            <div className="flex items-start gap-2 text-sm">
              <AlertTriangle className="h-4 w-4 text-orange-600 mt-0.5" />
              <p>
                Você tem <strong>{campaigns.filter(c => c.status === 'active' && c.conversions === 0).length} campanha(s) ativa(s)</strong> sem conversões. 
                Revise o copy, criativo ou público-alvo.
              </p>
            </div>
          ) : null}

          {totalSpent > targetBudget * 0.8 && (
            <div className="flex items-start gap-2 text-sm">
              <AlertTriangle className="h-4 w-4 text-orange-600 mt-0.5" />
              <p>
                Você já gastou <strong>{budgetProgress.toFixed(0)}%</strong> do seu orçamento mensal. 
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
