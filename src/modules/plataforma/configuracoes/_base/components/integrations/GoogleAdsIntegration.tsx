import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { Switch } from "@/core/ui/library/switch";
import { Separator } from "@/core/ui/library/separator";
import { useToast } from "@/core/ui/hooks/useToast";
import { TrendingUp, DollarSign, MousePointer, Eye, Settings, Search } from "lucide-react";

interface GoogleAdsProps {
  isConnected: boolean;
  onConnect: (clientId: string, clientSecret: string) => void;
  onDisconnect: () => void;
}

const GoogleAdsIntegration = ({ isConnected, onConnect, onDisconnect }: GoogleAdsProps) => {
  const { toast } = useToast();
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [autoSync, setAutoSync] = useState(true);
  
  // Mock campaign data - in production this would come from Google Ads API
  const campaigns = [
    {
      id: "1",
      name: "Móveis Escritório - Pesquisa",
      type: "Search",
      status: "active",
      impressions: 98500,
      clicks: 2850,
      conversions: 67,
      spend: 1980.50,
      ctr: 2.89,
      cpc: 0.69,
      conversionRate: 2.35,
      qualityScore: 8.2
    },
    {
      id: "2", 
      name: "Display - Móveis Planejados",
      type: "Display",
      status: "active",
      impressions: 156000,
      clicks: 1240,
      conversions: 28,
      spend: 890.00,
      ctr: 0.79,
      cpc: 0.72,
      conversionRate: 2.26,
      qualityScore: 7.8
    }
  ];

  const keywords = [
    { keyword: "mesa escritório", impressions: 25400, clicks: 580, ctr: 2.28, position: 2.1 },
    { keyword: "cadeira ergonômica", impressions: 18900, clicks: 420, ctr: 2.22, position: 1.8 },
    { keyword: "móveis planejados", impressions: 32100, clicks: 690, ctr: 2.15, position: 2.3 }
  ];

  const handleConnect = () => {
    if (!clientId.trim() || !clientSecret.trim()) {
      toast({
        title: "Credenciais obrigatórias",
        description: "Por favor, insira o Client ID e Client Secret",
        variant: "destructive"
      });
      return;
    }
    
    onConnect(clientId, clientSecret);
    toast({
      title: "Google Ads conectado",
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
            <div className="w-10 h-10 rounded-lg bg-red-500 flex items-center justify-center">
              <span className="text-white font-bold text-xs">Google</span>
            </div>
            <div>
              <CardTitle>Google Ads</CardTitle>
              <CardDescription>Conecte sua conta do Google Ads para visualizar métricas</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="google-client-id">Client ID</Label>
            <Input
              id="google-client-id"
              placeholder="Insira seu Client ID"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="google-client-secret">Client Secret</Label>
            <Input
              id="google-client-secret"
              type="password"
              placeholder="Insira seu Client Secret"
              value={clientSecret}
              onChange={(e) => setClientSecret(e.target.value)}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Obtenha suas credenciais no Google Cloud Console
          </p>
          <Button onClick={handleConnect} className="w-full">
            Conectar Google Ads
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
              <div className="w-10 h-10 rounded-lg bg-red-500 flex items-center justify-center">
                <span className="text-white font-bold text-xs">Google</span>
              </div>
              <div>
                <CardTitle>Google Ads</CardTitle>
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
            <CardTitle className="text-sm font-medium">Quality Score</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(campaigns.reduce((sum, c) => sum + c.qualityScore, 0) / campaigns.length).toFixed(1)}
            </div>
            <p className="text-xs text-muted-foreground">
              Score médio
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
                    <div className="flex gap-2 mt-1">
                      <Badge variant={campaign.status === 'active' ? 'default' : 'secondary'}>
                        {campaign.status === 'active' ? 'Ativa' : 'Pausada'}
                      </Badge>
                      <Badge variant="outline">{campaign.type}</Badge>
                    </div>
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
                    <p className="text-muted-foreground">Taxa Conv.</p>
                    <p className="font-semibold">{campaign.conversionRate}%</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Keywords Performance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="w-5 h-5" />
            Performance de Palavras-chave
          </CardTitle>
          <CardDescription>Top palavras-chave em campanhas de pesquisa</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {keywords.map((keyword, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex-1">
                  <p className="font-semibold">{keyword.keyword}</p>
                  <p className="text-sm text-muted-foreground">
                    Posição média: {keyword.position}
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-6 text-sm text-center">
                  <div>
                    <p className="text-muted-foreground">Impressões</p>
                    <p className="font-semibold">{keyword.impressions.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Cliques</p>
                    <p className="font-semibold">{keyword.clicks.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">CTR</p>
                    <p className="font-semibold">{keyword.ctr}%</p>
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

export default GoogleAdsIntegration;