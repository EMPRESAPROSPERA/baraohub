import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Radar, CheckCircle2, AlertCircle, Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const TrackingSettings = () => {
  const { toast } = useToast();

  const trackingStatus = [
    {
      name: "Meta Pixel",
      status: "connected",
      id: "123456789",
      description: "Rastreando eventos de conversão",
    },
    {
      name: "Google Analytics",
      status: "disconnected",
      id: null,
      description: "Configure para rastrear visitantes",
    },
    {
      name: "Google Ads Conversion",
      status: "connected",
      id: "AW-987654321",
      description: "Rastreando conversões de anúncios",
    },
    {
      name: "TikTok Pixel",
      status: "disconnected",
      id: null,
      description: "Configure para campanhas no TikTok",
    },
  ];

  const handleSave = () => {
    toast({
      title: "Configurações salvas",
      description: "Suas configurações de rastreamento foram atualizadas.",
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Radar className="h-5 w-5" />
            Rastreamento & Integrações
          </CardTitle>
          <CardDescription>
            Configure pixels, analytics e integrações de anúncios para rastrear tudo com precisão
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid gap-4">
        {trackingStatus.map((tracking) => (
          <Card key={tracking.name}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <CardTitle className="text-base flex items-center gap-2">
                    {tracking.name}
                    {tracking.status === 'connected' ? (
                      <Badge variant="default" className="bg-green-600">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Conectado
                      </Badge>
                    ) : (
                      <Badge variant="secondary">
                        <AlertCircle className="h-3 w-3 mr-1" />
                        Não configurado
                      </Badge>
                    )}
                  </CardTitle>
                  <CardDescription>{tracking.description}</CardDescription>
                </div>
                <Button variant="outline" size="sm">
                  <Settings className="h-4 w-4 mr-2" />
                  Configurar
                </Button>
              </div>
            </CardHeader>
            {tracking.id && (
              <CardContent>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">ID do Pixel</Label>
                  <Input value={tracking.id} readOnly className="font-mono text-sm" />
                </div>
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Meta Ads (Facebook & Instagram)</CardTitle>
          <CardDescription>Configure sua integração com Meta Ads</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="meta-pixel">Meta Pixel ID</Label>
            <Input id="meta-pixel" placeholder="123456789" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="meta-token">Token de Acesso</Label>
            <Input id="meta-token" type="password" placeholder="••••••••" />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Sincronização Automática</Label>
              <p className="text-sm text-muted-foreground">
                Importar dados de campanhas automaticamente
              </p>
            </div>
            <Switch />
          </div>

          <Button onClick={handleSave} className="w-full">Salvar Configurações</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Google Ads</CardTitle>
          <CardDescription>Configure sua integração com Google Ads</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="google-conversion">Google Ads Conversion ID</Label>
            <Input id="google-conversion" placeholder="AW-123456789" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="google-label">Conversion Label</Label>
            <Input id="google-label" placeholder="AbC-D_efG-h12_34-567" />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Enhanced Conversions</Label>
              <p className="text-sm text-muted-foreground">
                Rastreamento aprimorado de conversões
              </p>
            </div>
            <Switch />
          </div>

          <Button onClick={handleSave} className="w-full">Salvar Configurações</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Google Analytics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ga-id">Measurement ID (GA4)</Label>
            <Input id="ga-id" placeholder="G-XXXXXXXXXX" />
          </div>

          <Button onClick={handleSave} className="w-full">Salvar Configurações</Button>
        </CardContent>
      </Card>

      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="text-base">💡 Dica de Segurança</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2">
          <p>
            <strong>Nunca compartilhe</strong> seus tokens de acesso ou credenciais de API. 
            Todos os dados são criptografados e armazenados com segurança.
          </p>
          <p className="text-muted-foreground">
            Para revogar o acesso a qualquer integração, use o botão "Desconectar" 
            ou acesse as configurações da plataforma original.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default TrackingSettings;
