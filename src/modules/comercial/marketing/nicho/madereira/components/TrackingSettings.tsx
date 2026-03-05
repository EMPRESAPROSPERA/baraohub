import { useCallback, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Switch } from "@/core/ui/library/switch";
import { Badge } from "@/core/ui/library/badge";
import { AlertCircle, CheckCircle2, Radar, Settings } from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

const TrackingSettings = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  const { data: savedConfigs } = useQuery({
    queryKey: ['tracking-configs', companyId],
    queryFn: async () => {
      if (!companyId) return null;

      // ✅ CORRIGIDO: integration_configs usa company_id
      const { data } = await supabase
        .from('vw_mod_comercial_atendimento_integracao_configs')
        .select('*')
        .eq('company_id', companyId)
        .eq('integration_type', 'tracking')
        .single();

      return data;
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const configs = useMemo(() => {
    const configData = savedConfigs?.config_data as unknown;
    return configData || {
      meta_pixel: '',
      meta_token: '',
      meta_auto_sync: false,
      google_conversion: '',
      google_label: '',
      google_enhanced: false,
      ga_id: ''
    };
  }, [savedConfigs]);

  const saveMutation = useMutation({
    mutationFn: async (configData: unknown) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Não autenticado');

      const { data: profile } = await supabase
        .from('vw_core_profiles')
        .select('company_id')
        .eq('user_id', user.id)
        .single();

      if (!profile) throw new Error('Perfil não encontrado');

      const { data: existing } = await supabase
        .from('vw_mod_comercial_atendimento_integracao_configs')
        .select('id')
        .eq('company_id', profile.company_id)
        .eq('integration_type', 'tracking')
        .maybeSingle();

      let result;
      if (existing) {
        result = await supabase
          .from('vw_mod_comercial_atendimento_integracao_configs')
          .update({
            config_data: configData,
            is_active: true
          })
          .eq('id', existing.id)
          .select()
          .single();
      } else {
        result = await supabase
          .from('vw_mod_comercial_atendimento_integracao_configs')
          .insert({
            company_id: profile.company_id,
            integration_type: 'tracking',
            config_data: configData,
            is_active: true
          })
          .select()
          .single();
      }

      if (result.error) throw result.error;
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tracking-configs'] });
      toast({
        title: "Configurações salvas",
        description: "Suas configurações de rastreamento foram atualizadas.",
      });
    },
    onError: (error) => {
      console.error('Erro ao salvar:', error);
      toast({
        title: "Erro",
        description: "Não foi possível salvar as configurações.",
        variant: "destructive"
      });
    }
  });

  const handleSave = useCallback((newConfigs: unknown) => {
    saveMutation.mutate(newConfigs);
  }, [saveMutation]);

  const updateConfig = useCallback((updates: unknown) => {
    const newConfigs = { ...configs, ...updates };
    handleSave(newConfigs);
  }, [configs, handleSave]);

  const trackingStatus = useMemo(() => [
    {
      name: "Meta Pixel",
      status: configs.meta_pixel ? "connected" : "disconnected",
      id: configs.meta_pixel || null,
      description: configs.meta_pixel ? "Rastreando eventos de conversão" : "Configure para rastrear conversões",
    },
    {
      name: "Google Analytics",
      status: configs.ga_id ? "connected" : "disconnected",
      id: configs.ga_id || null,
      description: configs.ga_id ? "Rastreando visitantes" : "Configure para rastrear visitantes",
    },
    {
      name: "Google Ads Conversion",
      status: configs.google_conversion ? "connected" : "disconnected",
      id: configs.google_conversion || null,
      description: configs.google_conversion ? "Rastreando conversões de anúncios" : "Configure para rastrear conversões",
    },
  ], [configs]);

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
            <Input 
              id="meta-pixel" 
              placeholder="123456789"
              value={configs.meta_pixel}
              onChange={(e) => updateConfig({ meta_pixel: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="meta-token">Token de Acesso</Label>
            <Input 
              id="meta-token" 
              type="password" 
              placeholder="••••••••"
              value={configs.meta_token}
              onChange={(e) => updateConfig({ meta_token: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Sincronização Automática</Label>
              <p className="text-sm text-muted-foreground">
                Importar dados de campanhas automaticamente
              </p>
            </div>
            <Switch 
              checked={configs.meta_auto_sync}
              onCheckedChange={(checked) => updateConfig({ meta_auto_sync: checked })}
            />
          </div>

          <Button onClick={() => handleSave(configs)} className="w-full" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? 'Salvando...' : 'Salvar Configurações'}
          </Button>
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
            <Input 
              id="google-conversion" 
              placeholder="AW-123456789"
              value={configs.google_conversion}
              onChange={(e) => updateConfig({ google_conversion: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="google-label">Conversion Label</Label>
            <Input 
              id="google-label" 
              placeholder="AbC-D_efG-h12_34-567"
              value={configs.google_label}
              onChange={(e) => updateConfig({ google_label: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Enhanced Conversions</Label>
              <p className="text-sm text-muted-foreground">
                Rastreamento aprimorado de conversões
              </p>
            </div>
            <Switch 
              checked={configs.google_enhanced}
              onCheckedChange={(checked) => updateConfig({ google_enhanced: checked })}
            />
          </div>

          <Button onClick={() => handleSave(configs)} className="w-full" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? 'Salvando...' : 'Salvar Configurações'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Google Analytics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ga-id">Measurement ID (GA4)</Label>
            <Input 
              id="ga-id" 
              placeholder="G-XXXXXXXXXX"
              value={configs.ga_id}
              onChange={(e) => updateConfig({ ga_id: e.target.value })}
            />
          </div>

          <Button onClick={() => handleSave(configs)} className="w-full" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? 'Salvando...' : 'Salvar Configurações'}
          </Button>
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
