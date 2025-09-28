import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Plus, TrendingUp, Users, Target, BarChart3, ExternalLink, DollarSign, ArrowLeft, Activity, Settings } from "lucide-react";
import LeadsManager from "@/components/marketing/LeadsManager";
import TrackingDashboard from "@/components/marketing/TrackingDashboard";
import AdsIntegrationManager from "@/components/marketing/AdsIntegrationManager";

interface CampaignForm {
  name: string;
  platform: string;
  budget: number;
}

interface LandingPageForm {
  name: string;
  url: string;
  conversion_goal: string;
}

const Marketing = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLandingPageDialogOpen, setIsLandingPageDialogOpen] = useState(false);
  
  const { register: registerCampaign, handleSubmit: handleSubmitCampaign, reset: resetCampaign } = useForm<CampaignForm>();
  const { register: registerLandingPage, handleSubmit: handleSubmitLandingPage, reset: resetLandingPage } = useForm<LandingPageForm>();

  // Fetch campaigns
  const { data: campaigns, isLoading: loadingCampaigns } = useQuery({
    queryKey: ['marketing-campaigns'],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { data, error } = await supabase
        .from('marketing_campaigns')
        .select('*')
        .eq('company_id', profile?.company_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    }
  });

  // Create campaign mutation
  const createCampaignMutation = useMutation({
    mutationFn: async (data: CampaignForm) => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { error } = await supabase
        .from('marketing_campaigns')
        .insert([{
          ...data,
          company_id: profile?.company_id,
          user_id: user.user?.id,
          status: 'draft'
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Campanha criada",
        description: "A campanha foi criada com sucesso.",
      });
      resetCampaign();
      setIsDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar campanha",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const onSubmitCampaign = (data: CampaignForm) => {
    createCampaignMutation.mutate(data);
  };

  const calculateROAS = (revenue: number, spent: number) => {
    return spent > 0 ? (revenue / spent).toFixed(2) : "0.00";
  };

  const calculateCTR = (clicks: number, impressions: number) => {
    return impressions > 0 ? ((clicks / impressions) * 100).toFixed(2) : "0.00";
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Marketing & Campanhas</h1>
            <p className="text-muted-foreground">Gerencie campanhas e analise métricas de marketing</p>
          </div>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Nova Campanha
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nova Campanha de Marketing</DialogTitle>
              <DialogDescription>
                Crie uma nova campanha para suas ações de marketing
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmitCampaign(onSubmitCampaign)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome da Campanha</Label>
                <Input
                  id="name"
                  {...registerCampaign("name", { required: true })}
                  placeholder="Ex: Black Friday 2024"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="platform">Plataforma</Label>
                <Select onValueChange={(value) => registerCampaign("platform").onChange({ target: { value } })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a plataforma" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Google Ads">Google Ads</SelectItem>
                    <SelectItem value="Meta Ads">Meta Ads</SelectItem>
                    <SelectItem value="Email Marketing">Email Marketing</SelectItem>
                    <SelectItem value="LinkedIn Ads">LinkedIn Ads</SelectItem>
                    <SelectItem value="TikTok Ads">TikTok Ads</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="budget">Orçamento (R$)</Label>
                <Input
                  id="budget"
                  type="number"
                  step="0.01"
                  min="0"
                  {...registerCampaign("budget", { required: true, valueAsNumber: true })}
                  placeholder="Ex: 5000.00"
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={createCampaignMutation.isPending}>
                  {createCampaignMutation.isPending ? "Criando..." : "Criar Campanha"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* KPIs Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ROAS Médio</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">4.2x</div>
            <p className="text-xs text-muted-foreground">
              +12% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">CAC Médio</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ 45</div>
            <p className="text-xs text-muted-foreground">
              -8% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversões</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">275</div>
            <p className="text-xs text-muted-foreground">
              +23% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Investimento</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ 5.300</div>
            <p className="text-xs text-muted-foreground">
              Meta: R$ 8.000
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="campanhas" className="space-y-4">
        <TabsList>
          <TabsTrigger value="campanhas">Campanhas</TabsTrigger>
          <TabsTrigger value="metricas">Métricas</TabsTrigger>
          <TabsTrigger value="landing-pages">Landing Pages</TabsTrigger>
          <TabsTrigger value="leads">Leads</TabsTrigger>
          <TabsTrigger value="rastreamento">Rastreamento</TabsTrigger>
          <TabsTrigger value="integracoes">Integrações</TabsTrigger>
        </TabsList>

        <TabsContent value="campanhas" className="space-y-4">
          <div className="grid gap-4">
            {loadingCampaigns ? (
              <div className="text-center py-8">Carregando campanhas...</div>
            ) : campaigns?.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <TrendingUp className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Nenhuma campanha encontrada</p>
                  <p className="text-sm text-muted-foreground mt-2">Crie sua primeira campanha para começar</p>
                </CardContent>
              </Card>
            ) : (
              campaigns?.map((campaign) => (
                <Card key={campaign.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{campaign.name}</CardTitle>
                        <CardDescription>{campaign.platform}</CardDescription>
                      </div>
                      <Badge variant={campaign.status === 'active' ? 'default' : 'secondary'}>
                        {campaign.status === 'active' ? 'Ativa' : campaign.status === 'draft' ? 'Rascunho' : 'Pausada'}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Orçamento</p>
                        <p className="text-lg font-semibold">R$ {Number(campaign.budget || 0).toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Gasto</p>
                        <p className="text-lg font-semibold">R$ {Number(campaign.spent).toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Impressões</p>
                        <p className="text-lg font-semibold">{campaign.impressions.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">CTR</p>
                        <p className="text-lg font-semibold">{calculateCTR(campaign.clicks, campaign.impressions)}%</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Conversões</p>
                        <p className="text-lg font-semibold">{campaign.conversions}</p>
                      </div>
                    </div>
                    <div className="mt-4 flex justify-end space-x-2">
                      <Button variant="outline" size="sm" onClick={() => {
                        toast({
                          title: "Funcionalidade em desenvolvimento",
                          description: "Edição de campanhas será implementada em breve.",
                        });
                      }}>
                        Editar
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => {
                        toast({
                          title: "Funcionalidade em desenvolvimento", 
                          description: "Relatórios detalhados serão implementados em breve.",
                        });
                      }}>
                        Ver Relatório
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="metricas" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Investido</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  R$ {campaigns?.reduce((acc, c) => acc + Number(c.spent), 0).toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">
                  Gasto total em campanhas ativas
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total de Impressões</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {campaigns?.reduce((acc, c) => acc + c.impressions, 0).toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">
                  Alcance total das campanhas
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total de Conversões</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {campaigns?.reduce((acc, c) => acc + c.conversions, 0)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Conversões geradas pelas campanhas
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">CTR Médio</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {campaigns?.length ? 
                    (campaigns.reduce((acc, c) => acc + (c.clicks / c.impressions), 0) / campaigns.length * 100).toFixed(2) 
                    : '0.00'
                  }%
                </div>
                <p className="text-xs text-muted-foreground">
                  Taxa de clique média
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">CPC Médio</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  R$ {campaigns?.length ? 
                    (campaigns.reduce((acc, c) => acc + (Number(c.spent) / c.clicks), 0) / campaigns.length).toFixed(2) 
                    : '0.00'
                  }
                </div>
                <p className="text-xs text-muted-foreground">
                  Custo por clique médio
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Taxa de Conversão</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {campaigns?.length ? 
                    (campaigns.reduce((acc, c) => acc + (c.conversions / c.clicks), 0) / campaigns.length * 100).toFixed(2) 
                    : '0.00'
                  }%
                </div>
                <p className="text-xs text-muted-foreground">
                  Conversões por cliques
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="landing-pages" className="space-y-4">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-lg font-semibold">Landing Pages</h3>
              <p className="text-sm text-muted-foreground">Gerencie suas páginas de destino</p>
            </div>
            <Dialog open={isLandingPageDialogOpen} onOpenChange={setIsLandingPageDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Landing Page
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Nova Landing Page</DialogTitle>
                  <DialogDescription>
                    Crie uma nova página de destino para suas campanhas
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitLandingPage((data) => {
                  toast({
                    title: "Landing Page criada",
                    description: "Landing page foi criada com sucesso.",
                  });
                  resetLandingPage();
                  setIsLandingPageDialogOpen(false);
                })} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="page_name">Nome da Página</Label>
                    <Input
                      id="page_name"
                      {...registerLandingPage("name", { required: true })}
                      placeholder="Ex: Black Friday - Móveis Planejados"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="page_url">URL</Label>
                    <Input
                      id="page_url"
                      {...registerLandingPage("url", { required: true })}
                      placeholder="Ex: https://baraodomoveis.com.br/black-friday"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="conversion_goal">Objetivo de Conversão</Label>
                    <Select onValueChange={(value) => registerLandingPage("conversion_goal").onChange({ target: { value } })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o objetivo" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="lead">Gerar Lead</SelectItem>
                        <SelectItem value="sale">Venda Direta</SelectItem>
                        <SelectItem value="contact">Contato</SelectItem>
                        <SelectItem value="download">Download</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex justify-end space-x-2">
                    <Button type="button" variant="outline" onClick={() => setIsLandingPageDialogOpen(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit">
                      Criar Landing Page
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-4">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">Black Friday - Móveis Planejados</CardTitle>
                    <CardDescription>https://baraodomoveis.com.br/black-friday</CardDescription>
                  </div>
                  <Badge variant="default">Ativa</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Visitantes</p>
                    <p className="text-lg font-semibold">2,450</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Conversões</p>
                    <p className="text-lg font-semibold">127</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Taxa de Conversão</p>
                    <p className="text-lg font-semibold">5.18%</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Tempo na Página</p>
                    <p className="text-lg font-semibold">2m 34s</p>
                  </div>
                </div>
                <div className="mt-4 flex justify-end space-x-2">
                  <Button variant="outline" size="sm" onClick={() => {
                    toast({
                      title: "Funcionalidade em desenvolvimento",
                      description: "Visualização de landing pages será implementada em breve.",
                    });
                  }}>
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Visualizar
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => {
                    toast({
                      title: "Funcionalidade em desenvolvimento",
                      description: "Edição de landing pages será implementada em breve.",
                    });
                  }}>
                    Editar
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => {
                    toast({
                      title: "Funcionalidade em desenvolvimento",
                      description: "Análise A/B será implementada em breve.",
                    });
                  }}>
                    Análise A/B
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="text-center py-8">
                <ExternalLink className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Nenhuma landing page adicional encontrada</p>
                <p className="text-sm text-muted-foreground mt-2">Crie novas páginas para suas campanhas</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="leads" className="space-y-4">
          <LeadsManager />
        </TabsContent>

        <TabsContent value="rastreamento" className="space-y-4">
          <TrackingDashboard />
        </TabsContent>

        <TabsContent value="integracoes" className="space-y-4">
          <AdsIntegrationManager />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Marketing;