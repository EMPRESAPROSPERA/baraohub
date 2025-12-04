import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { Switch } from "@/core/ui/library/switch";
import { Separator } from "@/core/ui/library/separator";
import { useToast } from "@/core/ui/hooks/useToast";
import { TrendingUp, DollarSign, MousePointer, Eye, Settings } from "lucide-react";

interface MetaAdsProps {
  isConnected: boolean;
  onConnect: (accessToken: string) => void;
  onDisconnect: () => void;
}

const MetaAdsIntegration = ({ isConnected, onConnect, onDisconnect }: MetaAdsProps) => {
  const { toast } = useToast();
  const [accessToken, setAccessToken] = useState("");
  const [autoSync, setAutoSync] = useState(true);
  
  // Mock campaign data - in production this would come from Meta Ads API
  const campaigns = [
    {
      id: "1",
      name: "Campanha Black Friday 2024",
      status: "active",
      impressions: 125000,
      clicks: 3200,
      conversions: 85,
      spend: 2450.00,
      ctr: 2.56,
      cpc: 0.77,
      roas: 4.2
    },
    {
      id: "2", 
      name: "Móveis de Escritório - Vendas",
      status: "active",
      impressions: 89000,
      clicks: 1890,
      conversions: 42,
      spend: 1650.00,
      ctr: 2.12,
      cpc: 0.87,
      roas: 3.8
    }
  ];

  const handleConnect = () => {
    if (!accessToken.trim()) {
      toast({
        title: "Token obrigatório",
        description: "Por favor, insira o token de acesso do Meta Ads",
        variant: "destructive"
      });
      return;
    }
    
    onConnect(accessToken);
    toast({
      title: "Meta Ads conectado",
      description: "Integração configurada com sucesso!"
    });
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  if (!isConnected) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500 flex items-center justify-center">
              <span className="text-white font-bold text-sm">Meta</span>
            </div>
            <div>
              <CardTitle>Meta Ads</CardTitle>
              <CardDescription>Conecte sua conta do Meta Ads para visualizar métricas</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="meta-token">Token de Acesso</Label>
            <Input
              id="meta-token"
              type="password"
              placeholder="Insira seu token do Meta Ads"
              value={accessToken}
              onChange={(e) => setAccessToken(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Obtenha seu token no Meta Business Manager
            </p>
          </div>
          <Button onClick={handleConnect} className="w-full">
            Conectar Meta Ads
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-500 flex items-center justify-center">
                <span className="text-white font-bold text-sm">Meta</span>
              </div>
              <div>
                <CardTitle>Meta Ads</CardTitle>
                <CardDescription>Integração ativa</CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center space-x-2">
                <Switch checked={autoSync} onCheckedChange={setAutoSync} />
                <Label>Sincronização automática</Label>
              </div>
              <Button variant="outline" size="sm" onClick={onDisconnect}>
                <Settings className="w-4 h-4 mr-2" />
                Desconectar
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Campaign Performance Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Gasto</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(campaigns.reduce((sum, c) => sum + c.spend, 0))}
            </div>
            <p className="text-xs text-muted-foreground">
              Últimos 30 dias
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Impressões</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {campaigns.reduce((sum, c) => sum + c.impressions, 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Total de visualizações
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cliques</CardTitle>
            <MousePointer className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {campaigns.reduce((sum, c) => sum + c.clicks, 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              CTR médio: {(campaigns.reduce((sum, c) => sum + c.ctr, 0) / campaigns.length).toFixed(2)}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ROAS</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(campaigns.reduce((sum, c) => sum + c.roas, 0) / campaigns.length).toFixed(1)}x
            </div>
            <p className="text-xs text-muted-foreground">
              Retorno sobre investimento
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Campaign Details */}
      <Card>
        <CardHeader>
          <CardTitle>Campanhas Ativas</CardTitle>
          <CardDescription>Performance detalhada das suas campanhas</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {campaigns.map((campaign) => (
              <div key={campaign.id} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="font-semibold">{campaign.name}</h4>
                    <Badge variant={campaign.status === 'active' ? 'default' : 'secondary'}>
                      {campaign.status === 'active' ? 'Ativa' : 'Pausada'}
                    </Badge>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Gasto Total</p>
                    <p className="text-lg font-bold">{formatCurrency(campaign.spend)}</p>
                  </div>
                </div>
                
                <Separator className="my-3" />
                
                <div className="grid grid-cols-2 md:grid-cols-6 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Impressões</p>
                    <p className="font-semibold">{campaign.impressions.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Cliques</p>
                    <p className="font-semibold">{campaign.clicks.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">CTR</p>
                    <p className="font-semibold">{campaign.ctr}%</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">CPC</p>
                    <p className="font-semibold">{formatCurrency(campaign.cpc)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Conversões</p>
                    <p className="font-semibold">{campaign.conversions}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">ROAS</p>
                    <p className="font-semibold">{campaign.roas}x</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MetaAdsIntegration;