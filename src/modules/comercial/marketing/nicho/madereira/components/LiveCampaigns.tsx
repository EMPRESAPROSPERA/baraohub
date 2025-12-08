import { useMemo, useCallback, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Progress } from "@/core/ui/library/progress";
import { Megaphone, Play, Pause, Settings, TrendingUp, Plus } from "lucide-react";
import { useMarketingCampaigns } from "@/modules/comercial/marketing/nicho/madereira/hooks/useMarketingCampaigns";
import { MarketingCampaignForm } from "./marketing/MarketingCampaignForm";

const LiveCampaigns = () => {
  const { data: allCampaigns = [] } = useMarketingCampaigns();
  const [showCreateForm, setShowCreateForm] = useState(false);
  
  // Filtrar apenas campanhas ativas - memoizado
  const campaigns = useMemo(() => 
    allCampaigns.filter(c => c.status === 'active'),
    [allCampaigns]
  );

  // Cálculos memoizados por campanha
  const campaignMetrics = useMemo(() => 
    campaigns.map(campaign => ({
      id: campaign.id,
      budgetUsed: (Number(campaign.spent) / Number(campaign.budget || 1)) * 100,
      roas: Number(campaign.spent) > 0 ? (campaign.conversions * 150 / Number(campaign.spent)) : 0,
      ctr: campaign.impressions > 0 ? ((campaign.clicks / campaign.impressions) * 100) : 0
    })),
    [campaigns]
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Megaphone className="h-5 w-5" />
                Campanhas em Execução
              </CardTitle>
              <CardDescription>
                Acompanhe e ajuste suas campanhas ativas em tempo real
              </CardDescription>
            </div>
            <Button onClick={() => setShowCreateForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Nova Campanha
            </Button>
          </div>
        </CardHeader>
      </Card>

      {campaigns.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Megaphone className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhuma campanha ativa no momento</p>
            <p className="text-sm text-muted-foreground mt-2">
              Crie e ative sua primeira campanha para começar
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {campaigns.map((campaign, index) => {
            const metrics = campaignMetrics[index];
            
            return (
              <Card key={campaign.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{campaign.name}</CardTitle>
                      <div className="flex gap-2">
                        <Badge variant="default">
                          <Play className="h-3 w-3 mr-1" />
                          Ativa
                        </Badge>
                        <Badge variant="outline">{campaign.platform}</Badge>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm">
                        <Pause className="h-4 w-4 mr-2" />
                        Pausar
                      </Button>
                      <Button variant="outline" size="sm">
                        <Settings className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <div className="text-sm text-muted-foreground">Gasto</div>
                      <div className="text-lg font-bold">
                        R$ {Number(campaign.spent).toLocaleString()}
                      </div>
                      <Progress value={metrics.budgetUsed} className="mt-1 h-1" />
                      <div className="text-xs text-muted-foreground mt-1">
                        {metrics.budgetUsed.toFixed(0)}% do orçamento
                      </div>
                    </div>

                    <div>
                      <div className="text-sm text-muted-foreground">ROAS</div>
                      <div className={`text-lg font-bold ${metrics.roas >= 2 ? 'text-green-600' : metrics.roas >= 1 ? 'text-orange-600' : 'text-red-600'}`}>
                        {metrics.roas.toFixed(2)}x
                      </div>
                    </div>

                    <div>
                      <div className="text-sm text-muted-foreground">Conversões</div>
                      <div className="text-lg font-bold">{campaign.conversions}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <TrendingUp className="h-3 w-3" />
                        +12% esta semana
                      </div>
                    </div>

                    <div>
                      <div className="text-sm text-muted-foreground">CTR</div>
                      <div className="text-lg font-bold">
                        {metrics.ctr.toFixed(2)}%
                      </div>
                    </div>
                  </div>

                  {metrics.roas < 1.5 && (
                    <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                      <div className="text-sm font-medium text-orange-800">
                        ⚠️ ROAS abaixo da meta
                      </div>
                      <p className="text-xs text-orange-600 mt-1">
                        Sugestão da IA: Teste um novo criativo ou ajuste o público-alvo para melhorar os resultados.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <MarketingCampaignForm 
        isOpen={showCreateForm}
        onClose={() => setShowCreateForm(false)}
      />
    </div>
  );
};

export default LiveCampaigns;
