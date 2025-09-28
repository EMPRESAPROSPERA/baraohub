import React, { useState } from 'react';
import { PageLayout } from '@/components/layout/PageLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { 
  Settings, 
  Webhook, 
  BarChart3, 
  Save, 
  TestTube, 
  Check, 
  X,
  ArrowLeft,
  Plus,
  Edit,
  Trash2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompany, CompanyProvider } from '@/contexts/CompanyContext';
import FunnelManager from '@/components/comercial/FunnelManager';

const ConfiguracoesComercialContent: React.FC = () => {

interface WebhookConfig {
  id?: string;
  name: string;
  url: string;
  events: string[];
  is_active: boolean;
  secret?: string;
}

interface CRMSettings {
  default_lead_source: string;
  auto_assign_leads: boolean;
  lead_scoring_enabled: boolean;
  email_notifications: boolean;
  sms_notifications: boolean;
  webhook_on_stage_change: boolean;
}

const ConfiguracoesComercial: React.FC = () => {
  const [activeTab, setActiveTab] = useState('crm');
  const [webhookForm, setWebhookForm] = useState<WebhookConfig>({
    name: '',
    url: '',
    events: [],
    is_active: true
  });
  const [crmSettings, setCrmSettings] = useState<CRMSettings>({
    default_lead_source: 'whatsapp',
    auto_assign_leads: false,
    lead_scoring_enabled: true,
    email_notifications: true,
    sms_notifications: false,
    webhook_on_stage_change: true
  });
  
  const { company } = useCompany();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Buscar configurações existentes
  const { data: existingWebhooks } = useQuery({
    queryKey: ['webhooks-config'],
    queryFn: async () => {
      // Simulando dados por enquanto - pode ser implementado com Supabase depois
      return [
        {
          id: '1',
          name: 'N8N Webhook Principal',
          url: 'https://webhook.n8n.cloud/webhook/comercial',
          events: ['lead_created', 'stage_changed', 'message_received'],
          is_active: true
        }
      ] as WebhookConfig[];
    }
  });

  // Mutation para salvar configurações
  const saveConfigMutation = useMutation({
    mutationFn: async (config: any) => {
      // Simular salvamento - implementar com Supabase depois
      console.log('Salvando configurações:', config);
      return config;
    },
    onSuccess: () => {
      toast({ title: 'Configurações salvas com sucesso!' });
    }
  });

  const testWebhook = async (webhookUrl: string) => {
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        mode: 'no-cors',
        body: JSON.stringify({
          event: 'test',
          data: { message: 'Teste de webhook do sistema comercial' },
          timestamp: new Date().toISOString()
        })
      });
      
      toast({ 
        title: 'Webhook testado!', 
        description: 'Verifique os logs do seu webhook para confirmar o recebimento.' 
      });
    } catch (error) {
      toast({ 
        title: 'Erro no teste', 
        description: 'Não foi possível testar o webhook.',
        variant: 'destructive' 
      });
    }
  };

  const availableEvents = [
    { id: 'lead_created', label: 'Lead Criado' },
    { id: 'lead_updated', label: 'Lead Atualizado' },
    { id: 'stage_changed', label: 'Etapa Alterada' },
    { id: 'message_received', label: 'Mensagem Recebida' },
    { id: 'message_sent', label: 'Mensagem Enviada' },
    { id: 'quotation_created', label: 'Orçamento Criado' },
    { id: 'quotation_approved', label: 'Orçamento Aprovado' },
    { id: 'deal_won', label: 'Venda Fechada' },
    { id: 'deal_lost', label: 'Venda Perdida' }
  ];

  return (
      <PageLayout title="Configurações Comerciais">
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="outline" onClick={() => window.history.back()}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            <div>
              <h1 className="text-2xl font-bold">Configurações Comerciais</h1>
              <p className="text-muted-foreground">{company?.name}</p>
            </div>
          </div>
          <Button onClick={() => saveConfigMutation.mutate({ crmSettings, webhooks: existingWebhooks })}>
            <Save className="h-4 w-4 mr-2" />
            Salvar Todas
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="crm">
              <BarChart3 className="h-4 w-4 mr-2" />
              CRM & Vendas
            </TabsTrigger>
            <TabsTrigger value="webhooks">
              <Webhook className="h-4 w-4 mr-2" />
              Webhooks
            </TabsTrigger>
            <TabsTrigger value="funis">
              <Settings className="h-4 w-4 mr-2" />
              Funis
            </TabsTrigger>
            <TabsTrigger value="integracao">
              <Settings className="h-4 w-4 mr-2" />
              Integrações
            </TabsTrigger>
          </TabsList>

          {/* Configurações CRM */}
          <TabsContent value="crm" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Configurações do CRM</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="default_source">Fonte Padrão de Leads</Label>
                    <select 
                      id="default_source"
                      className="w-full mt-1 p-2 border rounded-md"
                      value={crmSettings.default_lead_source}
                      onChange={(e) => setCrmSettings(prev => ({ ...prev, default_lead_source: e.target.value }))}
                    >
                      <option value="whatsapp">WhatsApp</option>
                      <option value="website">Website</option>
                      <option value="facebook">Facebook</option>
                      <option value="instagram">Instagram</option>
                      <option value="google">Google Ads</option>
                      <option value="referral">Indicação</option>
                    </select>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="auto_assign">Atribuição Automática de Leads</Label>
                      <Switch
                        id="auto_assign"
                        checked={crmSettings.auto_assign_leads}
                        onCheckedChange={(checked) => setCrmSettings(prev => ({ ...prev, auto_assign_leads: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label htmlFor="lead_scoring">Pontuação de Leads</Label>
                      <Switch
                        id="lead_scoring"
                        checked={crmSettings.lead_scoring_enabled}
                        onCheckedChange={(checked) => setCrmSettings(prev => ({ ...prev, lead_scoring_enabled: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label htmlFor="email_notif">Notificações por Email</Label>
                      <Switch
                        id="email_notif"
                        checked={crmSettings.email_notifications}
                        onCheckedChange={(checked) => setCrmSettings(prev => ({ ...prev, email_notifications: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label htmlFor="sms_notif">Notificações por SMS</Label>
                      <Switch
                        id="sms_notif"
                        checked={crmSettings.sms_notifications}
                        onCheckedChange={(checked) => setCrmSettings(prev => ({ ...prev, sms_notifications: checked }))}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label htmlFor="webhook_stage">Webhook ao Mudar Etapa</Label>
                      <Switch
                        id="webhook_stage"
                        checked={crmSettings.webhook_on_stage_change}
                        onCheckedChange={(checked) => setCrmSettings(prev => ({ ...prev, webhook_on_stage_change: checked }))}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Configurações de Webhooks */}
          <TabsContent value="webhooks" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Adicionar Webhook</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="webhook_name">Nome do Webhook</Label>
                    <Input
                      id="webhook_name"
                      value={webhookForm.name}
                      onChange={(e) => setWebhookForm(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Ex: N8N Production"
                    />
                  </div>

                  <div>
                    <Label htmlFor="webhook_url">URL do Webhook</Label>
                    <Input
                      id="webhook_url"
                      value={webhookForm.url}
                      onChange={(e) => setWebhookForm(prev => ({ ...prev, url: e.target.value }))}
                      placeholder="https://webhook.site/your-webhook"
                    />
                  </div>

                  <div>
                    <Label>Eventos</Label>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {availableEvents.map((event) => (
                        <div key={event.id} className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id={event.id}
                            checked={webhookForm.events.includes(event.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setWebhookForm(prev => ({ ...prev, events: [...prev.events, event.id] }));
                              } else {
                                setWebhookForm(prev => ({ ...prev, events: prev.events.filter(ev => ev !== event.id) }));
                              }
                            }}
                          />
                          <Label htmlFor={event.id} className="text-sm">{event.label}</Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="webhook_active">Ativo</Label>
                    <Switch
                      id="webhook_active"
                      checked={webhookForm.is_active}
                      onCheckedChange={(checked) => setWebhookForm(prev => ({ ...prev, is_active: checked }))}
                    />
                  </div>

                  <div className="flex space-x-2">
                    <Button 
                      onClick={() => console.log('Salvar webhook:', webhookForm)}
                      className="flex-1"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Adicionar
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => testWebhook(webhookForm.url)}
                      disabled={!webhookForm.url}
                    >
                      <TestTube className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Webhooks Configurados</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {existingWebhooks?.map((webhook) => (
                      <div key={webhook.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium">{webhook.name}</h4>
                          <div className="flex items-center space-x-2">
                            <Badge variant={webhook.is_active ? "default" : "secondary"}>
                              {webhook.is_active ? <Check className="h-3 w-3 mr-1" /> : <X className="h-3 w-3 mr-1" />}
                              {webhook.is_active ? 'Ativo' : 'Inativo'}
                            </Badge>
                            <Button size="sm" variant="ghost">
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button size="sm" variant="ghost">
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{webhook.url}</p>
                        <div className="flex flex-wrap gap-1">
                          {webhook.events.map((event) => (
                            <Badge key={event} variant="outline" className="text-xs">
                              {availableEvents.find(e => e.id === event)?.label || event}
                            </Badge>
                          ))}
                        </div>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="mt-2"
                          onClick={() => testWebhook(webhook.url)}
                        >
                          <TestTube className="h-3 w-3 mr-1" />
                          Testar
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Gestão de Funis */}
          <TabsContent value="funis">
            <FunnelManager />
          </TabsContent>

          {/* Integrações */}
          <TabsContent value="integracao" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Evolution API</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="evolution_url">URL da Evolution API</Label>
                    <Input
                      id="evolution_url"
                      placeholder="https://evolution.minhaapi.com"
                    />
                  </div>
                  <div>
                    <Label htmlFor="evolution_token">Token da API</Label>
                    <Input
                      id="evolution_token"
                      type="password"
                      placeholder="Seu token da Evolution API"
                    />
                  </div>
                  <div>
                    <Label htmlFor="evolution_instance">Nome da Instância</Label>
                    <Input
                      id="evolution_instance"
                      placeholder="nome-da-instancia"
                    />
                  </div>
                  <Button className="w-full">
                    <Save className="h-4 w-4 mr-2" />
                    Salvar Configuração
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>N8N Integration</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="n8n_url">URL do N8N</Label>
                    <Input
                      id="n8n_url"
                      placeholder="https://n8n.minhaempresa.com"
                    />
                  </div>
                  <div>
                    <Label htmlFor="n8n_api_key">API Key</Label>
                    <Input
                      id="n8n_api_key"
                      type="password"
                      placeholder="Sua chave da API N8N"
                    />
                  </div>
                  <Button className="w-full">
                    <Save className="h-4 w-4 mr-2" />
                    Conectar N8N
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
      </PageLayout>
  );
};

const ConfiguracoesComercial: React.FC = () => {
  return (
    <CompanyProvider>
      <ConfiguracoesComercialContent />
    </CompanyProvider>
  );
};

export default ConfiguracoesComercial;