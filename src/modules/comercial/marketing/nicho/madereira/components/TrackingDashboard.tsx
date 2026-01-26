import { useState, useMemo, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { 
  TrendingUp, 
  MousePointer, 
  Eye, 
  Target, 
  Activity,
  ExternalLink,
  Copy,
  Settings
} from "lucide-react";

interface TrackingEvent {
  id: string;
  event_type: string;
  source: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  page_url?: string;
  conversion_value: number;
  created_at: string;
  lead_id?: string;
}

interface LandingPage {
  id: string;
  name: string;
  url: string;
  conversion_goal: string;
  total_visits: number;
  total_conversions: number;
  conversion_rate: number;
  status: string;
  tracking_code?: string;
  meta_ads_pixel_id?: string;
  google_ads_conversion_id?: string;
}

const TrackingDashboard = () => {
  const { toast } = useToast();
  const [trackingCode, setTrackingCode] = useState("");

  // Fetch tracking events
  const { data: trackingEvents } = useQuery({
    queryKey: ['marketing-tracking-events'],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('vw_core_profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { data, error } = await supabase
        .from('marketing_tracking_events')
        .select('*')
        .eq('hub_company_id', profile?.company_id)
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      return data || [];
    },
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  // Fetch landing pages
  const { data: landingPages } = useQuery({
    queryKey: ['marketing-landing-pages'],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('vw_core_profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { data, error } = await supabase
        .from('marketing_landing_pages')
        .select('*')
        .eq('hub_company_id', profile?.company_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  // Calculate metrics with memoization
  const totalClicks = useMemo(() => trackingEvents?.filter(e => e.event_type === 'click').length || 0, [trackingEvents]);
  const totalConversions = useMemo(() => trackingEvents?.filter(e => e.event_type === 'conversion').length || 0, [trackingEvents]);
  const totalPageViews = useMemo(() => trackingEvents?.filter(e => e.event_type === 'page_view').length || 0, [trackingEvents]);
  const totalRevenue = useMemo(() => trackingEvents?.reduce((sum, e) => sum + Number(e.conversion_value), 0) || 0, [trackingEvents]);

  const generateTrackingCode = useCallback((landingPageId: string) => {
    const baseUrl = window.location.origin;
    return `
<!-- Barao Hub Marketing Tracking -->
<script>
(function() {
  var trackEvent = function(eventType, data) {
    fetch('${baseUrl}/api/track', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        event_type: eventType,
        landing_page_id: '${landingPageId}',
        page_url: window.location.href,
        referrer: document.referrer,
        user_agent: navigator.userAgent,
        timestamp: new Date().toISOString(),
        ...data
      })
    });
  };

  // Track page view
  trackEvent('page_view');

  // Track form submissions
  document.addEventListener('submit', function(e) {
    var form = e.target;
    if (form.querySelector('input[type="email"]')) {
      var email = form.querySelector('input[type="email"]').value;
      var name = form.querySelector('input[name="name"], input[name="nome"]')?.value || '';
      var phone = form.querySelector('input[name="phone"], input[name="telefone"]')?.value || '';
      
      trackEvent('form_submit', {
        email: email,
        name: name,
        phone: phone
      });
    }
  });

  // Track button clicks (with utm parameters)
  document.addEventListener('click', function(e) {
    if (e.target.tagName === 'BUTTON' || e.target.closest('button')) {
      var urlParams = new URLSearchParams(window.location.search);
      trackEvent('click', {
        utm_source: urlParams.get('utm_source'),
        utm_medium: urlParams.get('utm_medium'),
        utm_campaign: urlParams.get('utm_campaign'),
        utm_content: urlParams.get('utm_content'),
        utm_term: urlParams.get('utm_term')
      });
    }
  });
})();
</script>
<!-- End Barao Hub Marketing Tracking -->`;
  }, []);

  const copyToClipboard = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Código copiado",
      description: "O código de rastreamento foi copiado para a área de transferência.",
    });
  }, [toast]);

  const getEventTypeLabel = useCallback((type: string) => {
    switch (type) {
      case 'page_view': return 'Visualização';
      case 'click': return 'Clique';
      case 'form_submit': return 'Formulário';
      case 'conversion': return 'Conversão';
      default: return type;
    }
  }, []);

  const getEventTypeBadgeVariant = useCallback((type: string) => {
    switch (type) {
      case 'page_view': return 'secondary';
      case 'click': return 'outline';
      case 'form_submit': return 'default';
      case 'conversion': return 'default';
      default: return 'secondary';
    }
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Dashboard de Rastreamento</h2>
        <p className="text-muted-foreground">Monitore cliques, conversões e performance das campanhas</p>
      </div>

      {/* Tracking Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Visualizações</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPageViews.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Total de page views
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cliques</CardTitle>
            <MousePointer className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalClicks.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Cliques em botões/links
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversões</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalConversions.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Formulários enviados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receita Rastreada</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground">
              Valor das conversões
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="events" className="space-y-4">
        <TabsList>
          <TabsTrigger value="events">Eventos de Rastreamento</TabsTrigger>
          <TabsTrigger value="landing-pages">Landing Pages</TabsTrigger>
          <TabsTrigger value="integration">Configuração</TabsTrigger>
        </TabsList>

        <TabsContent value="events" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Eventos Recentes</CardTitle>
              <CardDescription>
                Últimas 100 interações rastreadas nas campanhas e landing pages
              </CardDescription>
            </CardHeader>
            <CardContent>
              {trackingEvents?.length === 0 ? (
                <div className="text-center py-8">
                  <Activity className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Nenhum evento rastreado ainda</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Configure o código de rastreamento nas suas landing pages
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Fonte</TableHead>
                      <TableHead>UTM Campaign</TableHead>
                      <TableHead>UTM Source</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Data</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {trackingEvents?.map((event) => (
                      <TableRow key={event.id}>
                        <TableCell>
                          <Badge variant={getEventTypeBadgeVariant(event.event_type)}>
                            {getEventTypeLabel(event.event_type)}
                          </Badge>
                        </TableCell>
                        <TableCell>{event.source}</TableCell>
                        <TableCell>{event.utm_campaign || '-'}</TableCell>
                        <TableCell>{event.utm_source || '-'}</TableCell>
                        <TableCell>
                          {event.conversion_value > 0 ? 
                            `R$ ${Number(event.conversion_value).toFixed(2)}` : 
                            '-'
                          }
                        </TableCell>
                        <TableCell>
                          {new Date(event.created_at).toLocaleDateString('pt-BR')} {' '}
                          {new Date(event.created_at).toLocaleTimeString('pt-BR')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="landing-pages" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Performance das Landing Pages</CardTitle>
              <CardDescription>
                Métricas de conversão das suas landing pages cadastradas
              </CardDescription>
            </CardHeader>
            <CardContent>
              {landingPages?.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Nenhuma landing page cadastrada</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Crie landing pages na aba de campanhas para começar o rastreamento
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {landingPages?.map((page) => (
                    <Card key={page.id}>
                      <CardContent className="pt-6">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h4 className="font-semibold">{page.name}</h4>
                            <p className="text-sm text-muted-foreground">{page.conversion_goal}</p>
                            <div className="flex items-center gap-2 mt-2">
                              <ExternalLink className="h-3 w-3" />
                              <a 
                                href={page.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-sm text-blue-600 hover:underline"
                              >
                                {page.url}
                              </a>
                            </div>
                          </div>
                          <Badge variant={page.status === 'active' ? 'default' : 'secondary'}>
                            {page.status === 'active' ? 'Ativa' : 'Inativa'}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-3 gap-4 mb-4">
                          <div>
                            <p className="text-sm text-muted-foreground">Visitas</p>
                            <p className="text-lg font-semibold">{page.total_visits}</p>
                          </div>
                          <div>
                            <p className="text-sm text-muted-foreground">Conversões</p>
                            <p className="text-lg font-semibold">{page.total_conversions}</p>
                          </div>
                          <div>
                            <p className="text-sm text-muted-foreground">Taxa de Conversão</p>
                            <p className="text-lg font-semibold">{page.conversion_rate.toFixed(2)}%</p>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label>Código de Rastreamento</Label>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => copyToClipboard(generateTrackingCode(page.id))}
                            >
                              <Copy className="h-4 w-4 mr-2" />
                              Copiar Código
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                toast({
                                  title: "Configuração de Pixels",
                                  description: "Configure os pixels do Meta e Google Ads nas configurações.",
                                });
                              }}
                            >
                              <Settings className="h-4 w-4 mr-2" />
                              Configurar Pixels
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integration" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuração de Rastreamento</CardTitle>
              <CardDescription>
                Configure pixels e códigos de rastreamento para suas campanhas
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h4 className="font-semibold mb-2">Google Analytics</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Para rastreamento completo, configure o Google Analytics nas suas landing pages
                </p>
                <div className="space-y-2">
                  <Label htmlFor="ga-code">Google Analytics Measurement ID</Label>
                  <Input
                    id="ga-code"
                    placeholder="G-XXXXXXXXXX"
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Meta Pixel</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Configure o Meta Pixel para rastrear conversões do Facebook e Instagram
                </p>
                <Button variant="outline">
                  Configurar Meta Pixel
                </Button>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Google Ads Conversions</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Configure o rastreamento de conversões do Google Ads
                </p>
                <Button variant="outline">
                  Configurar Google Ads
                </Button>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Código de Rastreamento Universal</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Copie este código e adicione em todas as suas landing pages para rastreamento automático
                </p>
                <div className="bg-muted p-4 rounded-lg">
                  <code className="text-xs">
                    {generateTrackingCode('universal')}
                  </code>
                </div>
                <Button 
                  variant="outline" 
                  className="mt-2"
                  onClick={() => copyToClipboard(generateTrackingCode('universal'))}
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copiar Código Universal
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default TrackingDashboard;