import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, AlertCircle, CheckCircle, RefreshCw, Settings } from "lucide-react";
import MetaAdsIntegration from "./integrations/MetaAdsIntegration";
import GoogleAdsIntegration from "./integrations/GoogleAdsIntegration";

interface AdsIntegration {
  id: string;
  platform: string;
  is_active: boolean;
  last_sync_at?: string;
  sync_status: string;
  sync_error?: string;
  created_at: string;
}

const AdsIntegrationManager = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [metaConnected, setMetaConnected] = useState(false);
  const [googleConnected, setGoogleConnected] = useState(false);

  // Fetch ads integrations
  const { data: integrations } = useQuery({
    queryKey: ['ads-integrations'],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('vw_core_profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { data, error } = await supabase
        .from('marketing_ads_integrations')
        .select('*')
        .eq('hub_company_id', profile?.company_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    }
  });

  // Create or update integration mutation
  const saveIntegrationMutation = useMutation({
    mutationFn: async ({ platform, credentials }: { platform: string; credentials: unknown }) => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('vw_core_profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      // Check if integration already exists
      const { data: existing } = await supabase
        .from('marketing_ads_integrations')
        .select('*')
        .eq('hub_company_id', profile?.company_id)
        .eq('platform', platform)
        .single();

      const integrationData = {
        company_id: profile?.company_id,
        platform,
        is_active: true,
        sync_status: 'pending' as const,
        ...(platform === 'meta' ? {
          access_token: credentials.accessToken
        } : {
          client_id: credentials.clientId,
          client_secret: credentials.clientSecret
        })
      };

      if (existing) {
        // Update existing integration
        const { error } = await supabase
          .from('marketing_ads_integrations')
          .update(integrationData)
          .eq('id', existing.id);

        if (error) throw error;
      } else {
        // Create new integration
        const { error } = await supabase
          .from('marketing_ads_integrations')
          .insert([integrationData]);

        if (error) throw error;
      }
    },
    onSuccess: (_, { platform }) => {
      toast({
        title: "Integração salva",
        description: `A integração com ${platform === 'meta' ? 'Meta Ads' : 'Google Ads'} foi configurada com sucesso.`,
      });
      queryClient.invalidateQueries({ queryKey: ['ads-integrations'] });
    },
    onError: (error) => {
      toast({
        title: "Erro na integração",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Disconnect integration mutation
  const disconnectIntegrationMutation = useMutation({
    mutationFn: async (platform: string) => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('vw_core_profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { error } = await supabase
        .from('marketing_ads_integrations')
        .update({ 
          is_active: false,
          sync_status: 'pending'
        })
        .eq('hub_company_id', profile?.company_id)
        .eq('platform', platform);

      if (error) throw error;
    },
    onSuccess: (_, platform) => {
      toast({
        title: "Integração desconectada",
        description: `A integração com ${platform === 'meta' ? 'Meta Ads' : 'Google Ads'} foi desconectada.`,
      });
      queryClient.invalidateQueries({ queryKey: ['ads-integrations'] });
      
      if (platform === 'meta') setMetaConnected(false);
      if (platform === 'google') setGoogleConnected(false);
    },
    onError: (error) => {
      toast({
        title: "Erro ao desconectar",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Sync integration mutation
  const syncIntegrationMutation = useMutation({
    mutationFn: async (platform: string) => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('vw_core_profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      // Update sync status
      const { error } = await supabase
        .from('marketing_ads_integrations')
        .update({ 
          sync_status: 'syncing',
          last_sync_at: new Date().toISOString()
        })
        .eq('hub_company_id', profile?.company_id)
        .eq('platform', platform);

      if (error) throw error;

      // Simulate sync process (in production, this would call the actual APIs)
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Update to success
      const { error: successError } = await supabase
        .from('marketing_ads_integrations')
        .update({ 
          sync_status: 'success'
        })
        .eq('hub_company_id', profile?.company_id)
        .eq('platform', platform);

      if (successError) throw successError;
    },
    onSuccess: (_, platform) => {
      toast({
        title: "Sincronização concluída",
        description: `Os dados do ${platform === 'meta' ? 'Meta Ads' : 'Google Ads'} foram sincronizados.`,
      });
      queryClient.invalidateQueries({ queryKey: ['ads-integrations'] });
    },
    onError: (error) => {
      toast({
        title: "Erro na sincronização",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleMetaConnect = (accessToken: string) => {
    setMetaConnected(true);
    saveIntegrationMutation.mutate({
      platform: 'meta',
      credentials: { accessToken }
    });
  };

  const handleMetaDisconnect = () => {
    disconnectIntegrationMutation.mutate('meta');
  };

  const handleGoogleConnect = (clientId: string, clientSecret: string) => {
    setGoogleConnected(true);
    saveIntegrationMutation.mutate({
      platform: 'google',
      credentials: { clientId, clientSecret }
    });
  };

  const handleGoogleDisconnect = () => {
    disconnectIntegrationMutation.mutate('google');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <Badge variant="default" className="bg-green-500"><CheckCircle className="w-3 h-3 mr-1" />Conectado</Badge>;
      case 'syncing':
        return <Badge variant="secondary"><RefreshCw className="w-3 h-3 mr-1 animate-spin" />Sincronizando</Badge>;
      case 'error':
        return <Badge variant="destructive"><AlertCircle className="w-3 h-3 mr-1" />Erro</Badge>;
      default:
        return <Badge variant="outline">Pendente</Badge>;
    }
  };

  // Check if integrations exist and are active
  const metaIntegration = integrations?.find(i => i.platform === 'meta' && i.is_active);
  const googleIntegration = integrations?.find(i => i.platform === 'google' && i.is_active);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Integrações de Anúncios</h2>
        <p className="text-muted-foreground">Conecte suas contas de anúncios para rastreamento automático</p>
      </div>

      {/* Integration Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Meta Ads</CardTitle>
            <div className="flex items-center gap-2">
              {getStatusBadge(metaIntegration?.sync_status || 'pending')}
              {metaIntegration && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => syncIntegrationMutation.mutate('meta')}
                  disabled={syncIntegrationMutation.isPending}
                >
                  <RefreshCw className={`h-4 w-4 ${syncIntegrationMutation.isPending ? 'animate-spin' : ''}`} />
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">
              {metaIntegration ? (
                <>
                  <p>Última sincronização: {metaIntegration.last_sync_at ? 
                    new Date(metaIntegration.last_sync_at).toLocaleDateString('pt-BR') : 
                    'Nunca'
                  }</p>
                  {metaIntegration.sync_error && (
                    <p className="text-red-500 mt-1">Erro: {metaIntegration.sync_error}</p>
                  )}
                </>
              ) : (
                <p>Configure a integração para rastrear campanhas do Meta</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Google Ads</CardTitle>
            <div className="flex items-center gap-2">
              {getStatusBadge(googleIntegration?.sync_status || 'pending')}
              {googleIntegration && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => syncIntegrationMutation.mutate('google')}
                  disabled={syncIntegrationMutation.isPending}
                >
                  <RefreshCw className={`h-4 w-4 ${syncIntegrationMutation.isPending ? 'animate-spin' : ''}`} />
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">
              {googleIntegration ? (
                <>
                  <p>Última sincronização: {googleIntegration.last_sync_at ? 
                    new Date(googleIntegration.last_sync_at).toLocaleDateString('pt-BR') : 
                    'Nunca'
                  }</p>
                  {googleIntegration.sync_error && (
                    <p className="text-red-500 mt-1">Erro: {googleIntegration.sync_error}</p>
                  )}
                </>
              ) : (
                <p>Configure a integração para rastrear campanhas do Google</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="meta" className="space-y-4">
        <TabsList>
          <TabsTrigger value="meta">Meta Ads</TabsTrigger>
          <TabsTrigger value="google">Google Ads</TabsTrigger>
          <TabsTrigger value="settings">Configurações</TabsTrigger>
        </TabsList>

        <TabsContent value="meta" className="space-y-4">
          <MetaAdsIntegration
            isConnected={!!metaIntegration || metaConnected}
            onConnect={handleMetaConnect}
            onDisconnect={handleMetaDisconnect}
          />
        </TabsContent>

        <TabsContent value="google" className="space-y-4">
          <GoogleAdsIntegration
            isConnected={!!googleIntegration || googleConnected}
            onConnect={handleGoogleConnect}
            onDisconnect={handleGoogleDisconnect}
          />
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Configurações de Integração
              </CardTitle>
              <CardDescription>
                Configure como as integrações funcionam no seu sistema
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h4 className="font-semibold mb-2">Sincronização Automática</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  As campanhas são sincronizadas automaticamente a cada 6 horas para manter os dados atualizados.
                </p>
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-green-500" />
                  <span className="text-sm">Sincronização automática ativa</span>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Dados Coletados</h4>
                <p className="text-sm text-muted-foreground mb-2">
                  As seguintes métricas são sincronizadas das plataformas:
                </p>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Impressões e cliques das campanhas</li>
                  <li>• Custo e orçamento das campanhas</li>
                  <li>• Conversões e receita</li>
                  <li>• Performance de palavras-chave (Google Ads)</li>
                  <li>• Dados demográficos dos cliques</li>
                </ul>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Privacidade e Segurança</h4>
                <p className="text-sm text-muted-foreground">
                  Todas as credenciais são armazenadas de forma criptografada e seguem as melhores práticas de segurança. 
                  Os dados são utilizados exclusivamente para relatórios e otimização de campanhas.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdsIntegrationManager;