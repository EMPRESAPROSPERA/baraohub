import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Switch } from "@/core/ui/library/switch";
import { Badge } from "@/core/ui/library/badge";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { MessageCircle, Settings, Phone, CheckCircle, AlertCircle, Activity, Trash2, Copy } from 'lucide-react';
import { useWhatsAppIntegration } from '@/integrations/evolution';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/core/ui/library/dialog';

// Gerar URL do webhook automaticamente baseada na configuração do Supabase
const getWebhookUrl = () => {
  const supabaseUrl = "https://apuamoerskotzllteudx.supabase.co";
  return `${supabaseUrl}/functions/v1/whatsapp-webhook`;
};

export const WhatsAppIntegrationConfig = () => {
  const { integrations, isLoading, saveIntegration, testConnection, deleteIntegration } = useWhatsAppIntegration();

  const [selectedId, setSelectedId] = useState('');
  const [isConnecting, setIsConnecting] = useState<string | null>(null); // Track which integration is being connected
  const [connectionLogs, setConnectionLogs] = useState<Record<string, { error: string; timestamp: Date }>>({});
  const [isNewIntegrationModalOpen, setIsNewIntegrationModalOpen] = useState(false);
  
  // Escutar evento para nova instância vindo do header
  useEffect(() => {
    const handleNewInstanceEvent = (event: CustomEvent) => {
      if (event.detail?.action === 'new') {
        setIsNewIntegrationModalOpen(true);
      }
    };

    window.addEventListener('whatsapp-new-instance', handleNewInstanceEvent as EventListener);
    return () => {
      window.removeEventListener('whatsapp-new-instance', handleNewInstanceEvent as EventListener);
    };
  }, []);

  const [config, setConfig] = useState({
    instance_name: '',
    api_key: '',
    api_url: 'https://api.chatprospero.com.br',
    webhook_url: getWebhookUrl(),
    auto_reply: false,
    auto_reply_message: 'Olá! Recebemos sua mensagem e retornaremos em breve.',
    business_hours_enabled: false,
    business_hours_start: '09:00',
    business_hours_end: '18:00',
    is_connected: false,
  });
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'testing' | 'connected' | 'error'>('idle');

  // Sincronizar configuração com dados da integração selecionada
  useEffect(() => {
    const integration = integrations?.find(i => i.id === selectedId);
    if (integration) {
      setConfig({
        instance_name: integration.instance_name || '',
        api_key: integration.api_key || '',
        api_url: integration.api_url || 'https://api.chatprospero.com.br',
        webhook_url: getWebhookUrl(), // Sempre usar a URL automática do Supabase
        auto_reply: integration.auto_reply || false,
        auto_reply_message: integration.auto_reply_message || 'Olá! Recebemos sua mensagem e retornaremos em breve.',
        business_hours_enabled: integration.business_hours_enabled || false,
        business_hours_start: integration.business_hours_start || '09:00',
        business_hours_end: integration.business_hours_end || '18:00',
        is_connected: integration.is_connected || false,
      });
    }
  }, [selectedId, integrations]);

  // Função para atualizar configuração
  const updateConfig = (field: string, value: any) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  // Função para copiar URL do webhook
  const copyWebhookUrl = async () => {
    try {
      await navigator.clipboard.writeText(config.webhook_url);
      toast.success('URL do webhook copiada para a área de transferência!');
    } catch (error) {
      toast.error('Erro ao copiar URL do webhook');
    }
  };

  // Função para salvar configuração
  const handleSave = async () => {
    if (!config.api_key || !config.instance_name) {
      toast.error('Preencha API Key e Instance Name primeiro');
      return;
    }

    try {
      // Limpar URL da API (remover trailing slash se houver)
      const cleanApiUrl = config.api_url.replace(/\/$/, '');
      
      const configToSave = {
        ...config,
        api_url: cleanApiUrl,
        webhook_url: config.webhook_url || getWebhookUrl(), // Usar URL padrão se não fornecida
      };
      
      const savedIntegration = await saveIntegration.mutateAsync(configToSave);
      
      // Se foi uma nova integração, atualizar a seleção para o ID real
      if (selectedId === 'new' && savedIntegration?.id) {
        setSelectedId(savedIntegration.id);
        console.log('✅ Nova integração criada com ID:', savedIntegration.id);
      }
      
      setConfig({ ...config, api_url: cleanApiUrl });
      toast.success(selectedId === 'new' ? 'Nova integração criada com sucesso!' : 'Configurações salvas com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast.error('Erro ao salvar configurações');
    }
  };

  const handleTestConnection = async () => {
    if (!config.api_key || !config.instance_name) {
      toast.error('Preencha API Key e Instance Name primeiro');
      return;
    }

    setConnectionStatus('testing');
    try {
      const result = await testConnection.mutateAsync(selectedId);

      if (result?.connected) {
        setConnectionStatus('connected');
        toast.success('Conexão testada com sucesso!');
        setConnectionLogs(prev => ({ ...prev, [selectedId]: { error: '', timestamp: new Date() } }));
      } else {
        setConnectionStatus('error');
        toast.error(`Erro na conexão: ${result?.message || 'Erro desconhecido'}`);
        setConnectionLogs(prev => ({ 
          ...prev, 
          [selectedId]: { 
            error: result?.message || 'Erro desconhecido', 
            timestamp: new Date() 
          } 
        }));
      }
    } catch (error) {
      setConnectionStatus('error');
      toast.error('Erro ao testar conexão');
      setConnectionLogs(prev => ({ 
        ...prev, 
        [selectedId]: { 
          error: 'Erro ao executar teste', 
          timestamp: new Date() 
        } 
      }));
    }
  };

  const handleConnect = async (integrationId: string) => {
    setIsConnecting(integrationId);
    try {
      const result = await testConnection.mutateAsync(integrationId);

      if (result?.connected) {
        toast.success('Conexão estabelecida com sucesso!');
        setConnectionLogs(prev => ({ ...prev, [integrationId]: { error: '', timestamp: new Date() } }));
        // Atualizar a lista de integrações
        window.location.reload(); // Solução temporária - ideal seria invalidar a query
      } else {
        toast.error(`Erro na conexão: ${result?.message || 'Erro desconhecido'}`);
        setConnectionLogs(prev => ({ 
          ...prev, 
          [integrationId]: { 
            error: result?.message || 'Erro desconhecido', 
            timestamp: new Date() 
          } 
        }));
      }
    } catch (error) {
      toast.error('Erro ao conectar');
      setConnectionLogs(prev => ({ 
        ...prev, 
        [integrationId]: { 
          error: 'Erro ao executar conexão', 
          timestamp: new Date() 
        } 
      }));
    } finally {
      setIsConnecting(null);
    }
  };

  const handleDisconnect = async (integrationId: string) => {
    try {
      // Aqui você implementaria a lógica para desconectar
      // Por enquanto, apenas mostra uma mensagem
      toast.info('Funcionalidade de desconexão será implementada em breve');
    } catch (error) {
      toast.error('Erro ao desconectar');
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 animate-spin" />
          <span>Carregando configurações...</span>
        </div>
      </div>
    );
  }

  const isConnected = config.is_connected || connectionStatus === 'connected';

  return (
    <div className="space-y-6">
      {/* Lista de Instâncias */}
      <Card>
        <CardContent className="p-6">
          {integrations && integrations.length > 0 ? (
            <div className="space-y-4">
              {integrations.map((integration) => (
                <div key={integration.id}>
                  <div className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">{integration.instance_name}</h3>
                        <p className="text-sm text-gray-600">{integration.api_url}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge 
                          variant={integration.is_connected ? "default" : connectionLogs[integration.id] ? "destructive" : "secondary"}
                          className={
                            integration.is_connected 
                              ? "mp-bg-success" 
                              : connectionLogs[integration.id] 
                                ? "bg-red-500" 
                                : "mp-bg-warning"
                          }
                        >
                          {integration.is_connected ? (
                            <>
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Conectado
                            </>
                          ) : connectionLogs[integration.id] ? (
                            <>
                              <AlertCircle className="h-3 w-3 mr-1" />
                              Erro de Conexão
                            </>
                          ) : (
                            <>
                              <AlertCircle className="h-3 w-3 mr-1" />
                              Desconectado
                            </>
                          )}
                        </Badge>
                        
                        {connectionLogs[integration.id] && (
                          <p className="text-xs text-red-600 max-w-48 text-right">
                            {connectionLogs[integration.id].error}
                          </p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex gap-2 flex-wrap">
                      <Button
                        size="sm"
                        onClick={() => setSelectedId(selectedId === integration.id ? '' : integration.id)}
                        variant={selectedId === integration.id ? "default" : "outline"}
                      >
                        <Settings className="h-4 w-4 mr-1" />
                        {selectedId === integration.id ? 'Fechar' : 'Configurar'}
                      </Button>
                      
                      {integration.is_connected ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDisconnect(integration.id)}
                        >
                          <AlertCircle className="h-4 w-4 mr-1" />
                          Desconectar
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleConnect(integration.id)}
                          disabled={isConnecting === integration.id || testConnection.isPending}
                        >
                          {isConnecting === integration.id ? (
                            <>
                              <Activity className="h-4 w-4 mr-1 animate-spin" />
                              Testando...
                            </>
                          ) : (
                            <>
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Conectar
                            </>
                          )}
                        </Button>
                      )}
                      
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleTestConnection()}
                        disabled={testConnection.isPending}
                      >
                        {testConnection.isPending ? (
                          <>
                            <Activity className="h-4 w-4 mr-1 animate-spin" />
                            Testando...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Testar Conexão
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">Nenhuma integração configurada ainda.</p>
              <Button onClick={() => setIsNewIntegrationModalOpen(true)} className="mt-2">
                Adicionar Nova Integração
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Seção: Configuração da Instância */}
      {selectedId && selectedId !== 'new' && (
        <Card>
          <div className="space-y-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Configuração da Instância
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="api_key">API Key *</Label>
                  <Input
                    id="api_key"
                    type="password"
                    placeholder="Sua API Key da Evolution API"
                    value={config.api_key}
                    onChange={(e) => updateConfig('api_key', e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="instance_name">Nome da Instância *</Label>
                  <Input
                    id="instance_name"
                    placeholder="Nome da sua instância WhatsApp"
                    value={config.instance_name}
                    onChange={(e) => updateConfig('instance_name', e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="api_url">URL da Evolution API</Label>
                <Input
                  id="api_url"
                  placeholder="https://api.chatprospero.com.br"
                  value={config.api_url}
                  onChange={(e) => updateConfig('api_url', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="webhook_url">Webhook URL (Automático)</Label>
                <div className="flex gap-2">
                  <Input
                    id="webhook_url"
                    value={config.webhook_url}
                    readOnly
                    className="bg-gray-50 cursor-default"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={copyWebhookUrl}
                    className="flex items-center gap-1"
                  >
                    <Copy className="h-4 w-4" />
                    Copiar
                  </Button>
                </div>
                <p className="text-xs text-blue-600">
                  💡 Esta URL é gerada automaticamente baseada na configuração do Supabase
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="auto_reply"
                    checked={config.auto_reply}
                    onCheckedChange={(checked) => updateConfig('auto_reply', checked)}
                  />
                  <Label htmlFor="auto_reply">Ativar resposta automática</Label>
                </div>

                {config.auto_reply && (
                  <div className="space-y-2">
                    <Label htmlFor="auto_reply_message">Mensagem de Resposta Automática</Label>
                    <Input
                      id="auto_reply_message"
                      placeholder="Mensagem automática para novas conversas"
                      value={config.auto_reply_message}
                      onChange={(e) => updateConfig('auto_reply_message', e.target.value)}
                    />
                  </div>
                )}

                <div className="flex items-center space-x-2">
                  <Switch
                    id="business_hours"
                    checked={config.business_hours_enabled}
                    onCheckedChange={(checked) => updateConfig('business_hours_enabled', checked)}
                  />
                  <Label htmlFor="business_hours">Ativar horário comercial</Label>
                </div>

                {config.business_hours_enabled && (
                  <div className="grid grid-cols-2 gap-4 pl-4 border-l-2 mp-border-primary">
                    <div className="space-y-2">
                      <Label htmlFor="business_hours_start">Horário de Início</Label>
                      <Input
                        id="business_hours_start"
                        type="time"
                        value={config.business_hours_start}
                        onChange={(e) => updateConfig('business_hours_start', e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="business_hours_end">Horário de Fim</Label>
                      <Input
                        id="business_hours_end"
                        type="time"
                        value={config.business_hours_end}
                        onChange={(e) => updateConfig('business_hours_end', e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-4 flex-wrap">
                <Button 
                  onClick={handleSave}
                  disabled={saveIntegration.isPending || !config.api_key || !config.instance_name}
                  className="mp-gradient-button"
                >
                  {saveIntegration.isPending ? 'Salvando...' : 'Salvar Configurações'}
                </Button>

                <Button 
                  onClick={handleTestConnection}
                  variant="outline"
                  disabled={testConnection.isPending || !config.api_key || !config.instance_name}
                >
                  {testConnection.isPending ? (
                    <>
                      <Activity className="h-4 w-4 mr-2 animate-spin" />
                      Testando...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Testar Conexão
                    </>
                  )}
                </Button>

                <Button 
                  onClick={() => {
                    if (confirm('Tem certeza que deseja excluir esta integração?')) {
                      deleteIntegration.mutate(selectedId);
                      setSelectedId('');
                    }
                  }}
                  variant="destructive"
                  disabled={deleteIntegration.isPending}
                >
                  {deleteIntegration.isPending ? (
                    <>
                      <Activity className="h-4 w-4 mr-2 animate-spin" />
                      Excluindo...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Excluir Integração
                    </>
                  )}
                </Button>
              </div>

              {/* Status da Conexão */}
              {connectionStatus !== 'idle' && (
                <div className={`p-3 rounded-lg ${
                  connectionStatus === 'connected' 
                    ? 'bg-green-50 border border-green-200' 
                    : 'bg-red-50 border border-red-200'
                }`}>
                  <div className="flex items-center gap-2">
                    {connectionStatus === 'connected' ? (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-red-600" />
                    )}
                    <span className={`text-sm ${
                      connectionStatus === 'connected' ? 'text-green-800' : 'text-red-800'
                    }`}>
                      {connectionStatus === 'connected' 
                        ? 'Conexão estabelecida com sucesso!' 
                        : 'Erro na conexão. Verifique as configurações.'
                      }
                    </span>
                  </div>
                </div>
              )}

              {/* Logs de Conexão */}
              {connectionLogs[selectedId] && connectionLogs[selectedId].error && (
                <div className="bg-blue-50 p-3 rounded-lg">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-blue-600" />
                    <span className="text-sm text-blue-800">
                      Último erro: {connectionLogs[selectedId].error}
                    </span>
                  </div>
                  <p className="text-xs text-blue-600 mt-1">
                    Ocorreu em: {connectionLogs[selectedId].timestamp.toLocaleString()}
                  </p>
                </div>
              )}
            </CardContent>
          </div>
        </Card>
      )}

      {/* Modal para Nova Integração */}
      <Dialog open={isNewIntegrationModalOpen} onOpenChange={setIsNewIntegrationModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>➕ Nova Integração Evolution API</DialogTitle>
            <DialogDescription>
              Preencha os dados para criar uma nova integração Evolution API
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="modal-api-key">API Key *</Label>
                <Input
                  id="modal-api-key"
                  type="password"
                  placeholder="Sua API Key da Evolution API"
                  value={config.api_key}
                  onChange={(e) => updateConfig('api_key', e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="modal-instance-name">Nome da Instância *</Label>
                <Input
                  id="modal-instance-name"
                  placeholder="Nome da sua instância WhatsApp"
                  value={config.instance_name}
                  onChange={(e) => updateConfig('instance_name', e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="modal-api-url">URL da Evolution API</Label>
              <Input
                id="modal-api-url"
                placeholder="https://api.chatprospero.com.br"
                value={config.api_url}
                onChange={(e) => updateConfig('api_url', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="modal-webhook-url">Webhook URL (Automático)</Label>
              <div className="flex gap-2">
                <Input
                  id="modal-webhook-url"
                  value={config.webhook_url}
                  readOnly
                  className="bg-gray-50 cursor-default"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={copyWebhookUrl}
                  className="flex items-center gap-1"
                >
                  <Copy className="h-4 w-4" />
                  Copiar
                </Button>
              </div>
              <p className="text-xs text-blue-600">
                💡 Esta URL é gerada automaticamente baseada na configuração do Supabase
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsNewIntegrationModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button 
              onClick={() => {
                handleSave();
                setIsNewIntegrationModalOpen(false);
              }}
              disabled={saveIntegration.isPending || !config.api_key || !config.instance_name}
            >
              {saveIntegration.isPending ? 'Criando...' : 'Criar Nova Integração'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
