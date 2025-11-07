import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Badge } from "@/core/ui/library/badge";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { AlertCircle, CheckCircle, Info, XCircle, Settings, MessageSquare, MessageCircle, Smartphone, Activity, Database, Wifi, WifiOff, RefreshCw, ExternalLink, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

import { useEvolutionAPI } from '../hooks/useEvolutionAPI';
import { useWhatsAppIntegration, type WhatsAppIntegration } from '../hooks/useWhatsAppIntegration';
import { useWhatsAppRealtime } from '../hooks/useWhatsAppRealtime';
import { useConversations } from "@/modules/comercial/atendimento/hooks/useConversations";
import { validateMessage } from '../lib/utils';
import { WhatsAppSyncButton } from '@/modules/comercial/atendimento/components/integration/WhatsAppSyncButton';
import { useActiveInstance } from '../contexts/ActiveInstanceContext';

/* ===========================
   Narrowing helpers (tipagem)
   =========================== */
type EvolutionAPIStatusObj = {
  isConfigured?: boolean;
  isConnected?: boolean;
  isOperating?: boolean;
  lastCheck?: string | Date | null;
};

const isStatusObj = (v: unknown): v is EvolutionAPIStatusObj =>
  typeof v === 'object' && v !== null;

function getStatusFlags(status: unknown) {
  if (isStatusObj(status)) {
    return {
      configured: !!status.isConfigured,
      connected: !!status.isConnected,
      operating: !!status.isOperating,
      lastCheck: status.lastCheck ?? null,
    };
  }
  // fallback para estados string
  switch (status) {
    case 'connected':
      return { configured: true, connected: true, operating: true, lastCheck: null };
    case 'loading':
      return { configured: false, connected: false, operating: false, lastCheck: null };
    case 'idle':
    case 'error':
    default:
      return { configured: false, connected: false, operating: false, lastCheck: null };
  }
}

/**
 * Enhanced Evolution API Management Panel
 * Trabalha com instâncias já existentes no sistema
 */
export const EvolutionAPIPanelEnhanced: React.FC = () => {
  const [messageText, setMessageText] = useState('');
  const [messageNumber, setMessageNumber] = useState('');
  const [messageDelay, setMessageDelay] = useState(1200);
  const [isFixing, setIsFixing] = useState(false);

  const evolution = useEvolutionAPI();
  const integration = useWhatsAppIntegration();
  const realtime = useWhatsAppRealtime();
  const { data: conversations, isLoading: conversationsLoading } = useConversations();
  
  // Usar contexto global para instância ativa
  const { activeInstance, setActiveInstance } = useActiveInstance();
  const selectedInstance = activeInstance;

  // Flags derivados do status (tipagem segura)
  const { configured, connected, operating, lastCheck } = getStatusFlags(evolution.status);
  const lastCheckText = lastCheck
    ? (typeof lastCheck === 'string'
        ? new Date(lastCheck).toLocaleString()
        : lastCheck.toLocaleString())
    : null;

  // Configuração baseada na instância selecionada
  const [instanceConfig, setInstanceConfig] = useState({
    apiUrl: '',
    apiKey: '',
    instanceName: '',
    webhookUrl: ''
  });

  // Logs específicos da instância selecionada
  const [instanceLogs, setInstanceLogs] = useState<any[]>([]);

  // Selecionar primeira instância por padrão
  useEffect(() => {
    if (integration.integrations && integration.integrations.length > 0 && !selectedInstance) {
      // Priorizar instâncias conectadas
      const connectedInstance = integration.integrations.find(i => i.is_connected);
      const firstInstance = connectedInstance || integration.integrations[0];
      setActiveInstance(firstInstance);
    }
  }, [integration.integrations, selectedInstance, setActiveInstance]);

  // Atualizar configuração quando instância mudar
  useEffect(() => {
    if (selectedInstance) {
      setInstanceConfig({
        apiUrl: selectedInstance.api_url || '',
        apiKey: selectedInstance.api_key || '',
        instanceName: selectedInstance.instance_name || '',
        webhookUrl: selectedInstance.webhook_url || ''
      });
      
      // Filtrar logs para esta instância
      const filteredLogs = evolution.logs?.filter(log => 
        log.data?.instance === selectedInstance.instance_name ||
        log.message.includes(selectedInstance.instance_name)
      ) || [];
      setInstanceLogs(filteredLogs);
    }
  }, [selectedInstance, evolution.logs]);

  // SOLUÇÃO CRÍTICA: Reconfigurar Evolution API quando instância mudar
  useEffect(() => {
    const configureAPI = async () => {
      if (selectedInstance && selectedInstance.api_url && selectedInstance.api_key && selectedInstance.instance_name) {
        const newConfig = {
          apiUrl: selectedInstance.api_url,
          apiKey: selectedInstance.api_key,
          instanceName: selectedInstance.instance_name
        };
        
        console.log('?? Reconfigurando Evolution API para instância:', selectedInstance.instance_name);
        
        try {
        await evolution.setConfig?.(newConfig);
        evolution.addLog?.('success', `API Evolution reconfigurada para instância: ${selectedInstance.instance_name}`);
        console.log('? Evolution API reconfigurada com sucesso para:', selectedInstance.instance_name);
      } catch (error) {
        evolution.addLog?.('error', `Erro ao reconfigurar API Evolution: ${error}`);
          console.error('? Erro ao reconfigurar Evolution API:', error);
        }
      }
    };
    
    configureAPI();
  }, [selectedInstance, evolution]);

  const handleInstanceSelect = (instanceId: string) => {
    const instance = integration.integrations?.find(i => i.id === instanceId);
    if (instance) {
      setActiveInstance(instance);
      console.log('?? Instância selecionada manualmente:', instance.instance_name);
    }
  };

  const handleConfigUpdate = async () => {
    if (!selectedInstance) return;

    try {
      await integration.saveIntegration.mutateAsync({
        ...selectedInstance,
        api_url: instanceConfig.apiUrl,
        api_key: instanceConfig.apiKey,
        instance_name: instanceConfig.instanceName,
        webhook_url: instanceConfig.webhookUrl
      });
      
      evolution.addLog?.('success', `Configuração da instância ${selectedInstance.instance_name} atualizada`);
    } catch (error) {
      evolution.addLog?.('error', `Erro ao atualizar configuração: ${error}`);
    }
  };

  const handleTestConnection = async () => {
    if (!selectedInstance) {
      evolution.addLog?.('error', 'Nenhuma instância selecionada para teste');
      return;
    }

    try {
      // Usar a configuração da instância selecionada
      const tempConfig = {
        apiUrl: instanceConfig.apiUrl || selectedInstance.api_url,
        apiKey: instanceConfig.apiKey || selectedInstance.api_key,
        instanceName: instanceConfig.instanceName || selectedInstance.instance_name
      };
      
      evolution.addLog?.('info', `Testando conexão da instância: ${tempConfig.instanceName}`);
      console.log('?? Testando conexão com configuração:', { instanceName: tempConfig.instanceName, apiUrl: tempConfig.apiUrl });
      
      await evolution.setConfig?.(tempConfig);
      const result = await evolution.testConnection?.();
      
      if (result?.success) {
        evolution.addLog?.('success', `Conexão testada com sucesso para ${tempConfig.instanceName}`);
      } else {
        evolution.addLog?.('error', `Teste de conexão falhou: ${result?.error || 'Erro desconhecido'}`);
      }
    } catch (error) {
      evolution.addLog?.('error', `Erro no teste de conexão: ${error}`);
      console.error('? Erro no teste de conexão:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!selectedInstance) {
      evolution.addLog?.('error', 'Nenhuma instância selecionada');
      return;
    }

    // Garantir que a API está configurada com a instância atual
    if (!configured) {
      evolution.addLog?.('warning', 'Reconfigurando API antes do envio...');
      const newConfig = {
        apiUrl: selectedInstance.api_url,
        apiKey: selectedInstance.api_key,
        instanceName: selectedInstance.instance_name
      };
      
      try {
        await evolution.setConfig?.(newConfig);
        evolution.addLog?.('info', 'API reconfigurada para envio');
      } catch (error) {
        evolution.addLog?.('error', `Erro ao reconfigurar API: ${error}`);
        return;
      }
    }

    const message = {
      number: messageNumber,
      text: messageText,
      delay: messageDelay,
      instance: selectedInstance.instance_name
    };

    const validation = validateMessage(message);
    if (!validation.valid) {
      evolution.addLog?.('error', `Mensagem inválida: ${validation.errors.join(', ')}`);
      return;
    }

    try {
      evolution.addLog?.('info', `Enviando mensagem via ${selectedInstance.instance_name} para ${messageNumber}`);
      const response = await evolution.sendMessage(message);
      
      if (response.success) {
        evolution.addLog?.('success', `Mensagem enviada via ${selectedInstance.instance_name}`);
        setMessageText('');
        setMessageNumber('');
      } else {
        evolution.addLog?.('error', `Falha no envio: ${response.error || 'Erro desconhecido'}`);
      }
    } catch (error) {
      evolution.addLog?.('error', `Erro ao enviar mensagem: ${error}`);
    }
  };

  const getStatusColor = (type: string) => {
    switch (type) {
      case 'success': return 'text-green-500';
      case 'error': return 'text-red-500';
      case 'warning': return 'text-yellow-500';
      default: return 'text-blue-500';
    }
  };

  const getStatusIcon = (type: string) => {
    switch (type) {
      case 'success': return <CheckCircle className="w-4 h-4" />;
      case 'error': return <XCircle className="w-4 h-4" />;
      case 'warning': return <AlertCircle className="w-4 h-4" />;
      default: return <Info className="w-4 h-4" />;
    }
  };

  if (integration.isLoading) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="flex items-center justify-center gap-2">
            <Activity className="h-4 w-4 animate-spin" />
            <span>Carregando instâncias...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!integration.integrations || integration.integrations.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-yellow-500" />
            Nenhuma Instância Encontrada
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground dark:text-muted-foreground/80 mb-4">
            Não há instâncias WhatsApp configuradas no sistema.
          </p>
          <Button onClick={() => window.location.href = '/integrations-settings'}>
            Configurar Instâncias
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Seletor de Instância */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="w-5 h-5" />
            Gerenciamento de Instâncias WhatsApp
          </CardTitle>
          <CardDescription>
            Selecione uma instância para gerenciar e monitorar
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <Label htmlFor="instance-select">Instância Ativa:</Label>
              <Select value={selectedInstance?.id || ''} onValueChange={handleInstanceSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma instância" />
                </SelectTrigger>
                <SelectContent>
                  {integration.integrations.map((instance) => (
                    <SelectItem key={instance.id} value={instance.id!}>
                      {instance.instance_name} - {instance.is_connected ? 'Online' : 'Offline'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {selectedInstance && (
              <div className="flex items-center gap-2">
                <Badge variant={selectedInstance.is_connected ? 'default' : 'destructive'}>
                  {selectedInstance.is_connected ? 'Online' : 'Offline'}
                </Badge>
                <Badge variant="outline">
                  {selectedInstance.instance_name}
                </Badge>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Painel de Gerenciamento */}
      {selectedInstance && (
        <Card>
          <CardContent className="p-0">
            <Tabs defaultValue="status" className="w-full">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="status" className="flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  Status
                </TabsTrigger>
                <TabsTrigger value="config" className="flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  Configuração
                </TabsTrigger>
                <TabsTrigger value="connection" className="flex items-center gap-2">
                  <Wifi className="w-4 h-4" />
                  Conexão
                </TabsTrigger>
                <TabsTrigger value="messages" className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Mensagens
                </TabsTrigger>
                <TabsTrigger value="logs" className="flex items-center gap-2">
                  <Database className="w-4 h-4" />
                  Logs
                </TabsTrigger>
              </TabsList>

              {/* Status Tab */}
              <TabsContent value="status" className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Informações da Instância</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground dark:text-muted-foreground/80">Nome:</span>
                        <span className="font-medium">{selectedInstance.instance_name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground dark:text-muted-foreground/80">Status:</span>
                        <Badge variant={selectedInstance.is_connected ? 'default' : 'destructive'}>
                          {selectedInstance.is_connected ? 'Conectada' : 'Desconectada'}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground dark:text-muted-foreground/80">URL da API:</span>
                        <span className="text-sm">{selectedInstance.api_url || 'Não configurada'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground dark:text-muted-foreground/80">Última Atividade:</span>
                        <span className="text-sm">
                          {selectedInstance.updated_at ? 
                            new Date(selectedInstance.updated_at).toLocaleString() : 
                            'Nunca'
                          }
                        </span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Configurações</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground dark:text-muted-foreground/80">Auto Resposta:</span>
                        <Badge variant={selectedInstance.auto_reply ? 'default' : 'secondary'}>
                          {selectedInstance.auto_reply ? 'Ativa' : 'Inativa'}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground dark:text-muted-foreground/80">Webhook URL:</span>
                        <span className="text-xs">{selectedInstance.webhook_url ? '? Configurado' : '? Não configurado'}</span>
                      </div>
                      {selectedInstance.business_hours_start && selectedInstance.business_hours_end && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground dark:text-muted-foreground/80">Horário Comercial:</span>
                          <Badge variant="outline">Ativo</Badge>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-muted-foreground dark:text-muted-foreground/80">Mensagens Agendadas:</span>
                        <Badge variant="outline">0 pendentes</Badge>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Ações Rápidas */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Ações Rápidas</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={handleTestConnection}
                        disabled={evolution.isLoading}
                        className="flex items-center gap-2"
                      >
                        <Wifi className="h-4 w-4" />
                        Testar Conexão
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => evolution.getQRCode?.(selectedInstance.instance_name)}
                        disabled={evolution.isLoading}
                        className="flex items-center gap-2"
                      >
                        <Smartphone className="h-4 w-4" />
                        Obter QR Code
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => window.location.reload()}
                        className="flex items-center gap-2"
                      >
                        <RefreshCw className="h-4 w-4" />
                        Atualizar Dados
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Configuration Tab */}
              <TabsContent value="config" className="p-6 space-y-4">
                <div className="space-y-6">
                  {/* Configurações da API */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Configuração da API Evolution</CardTitle>
                      <CardDescription>
                        Configure os parâmetros de conexão com a API da instância {selectedInstance.instance_name}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="apiUrl">URL da API *</Label>
                          <Input
                            id="apiUrl"
                            value={instanceConfig.apiUrl}
                            onChange={(e) => setInstanceConfig(prev => ({ ...prev, apiUrl: e.target.value }))}
                            placeholder="https://api.evolutionapi.com"
                            className={!instanceConfig.apiUrl ? 'border-yellow-300 bg-yellow-50' : ''}
                          />
                          <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 mt-1">URL base da API Evolution</p>
                        </div>
                        <div>
                          <Label htmlFor="instanceName">Nome da Instância *</Label>
                          <Input
                            id="instanceName"
                            value={instanceConfig.instanceName}
                            onChange={(e) => setInstanceConfig(prev => ({ ...prev, instanceName: e.target.value }))}
                            placeholder="minha-instancia"
                            className={!instanceConfig.instanceName ? 'border-yellow-300 bg-yellow-50' : ''}
                          />
                          <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 mt-1">Nome único da instância</p>
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="apiKey">Chave da API *</Label>
                        <Input
                          id="apiKey"
                          type="password"
                          value={instanceConfig.apiKey}
                          onChange={(e) => setInstanceConfig(prev => ({ ...prev, apiKey: e.target.value }))}
                          placeholder="sua-chave-api"
                          className={!instanceConfig.apiKey ? 'border-yellow-300 bg-yellow-50' : ''}
                        />
                        <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 mt-1">Chave de autenticação da API</p>
                      </div>
                      <div>
                        <Label htmlFor="webhookUrl">URL do Webhook</Label>
                        <Input
                          id="webhookUrl"
                          value={instanceConfig.webhookUrl}
                          onChange={(e) => setInstanceConfig(prev => ({ ...prev, webhookUrl: e.target.value }))}
                          placeholder="https://seu-sistema.com/webhook"
                        />
                        <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 mt-1">URL para receber eventos do WhatsApp</p>
                      </div>
                      
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <p className="text-sm text-blue-800">
                          <strong>Importante:</strong> Após salvar as configurações, teste a conexão para verificar se tudo está funcionando corretamente.
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <Button onClick={handleConfigUpdate} disabled={evolution.isLoading}>
                          <Settings className="h-4 w-4 mr-2" />
                          Salvar Configuração
                        </Button>
                        <Button variant="outline" onClick={handleTestConnection} disabled={evolution.isLoading}>
                          <Wifi className="h-4 w-4 mr-2" />
                          Testar Conexão
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Connection Tab */}
              <TabsContent value="connection" className="p-6 space-y-4">
                {/* Status Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">API Status</p>
                          <p className="text-sm font-semibold">{connected ? 'Conectado' : 'Desconectado'}</p>
                        </div>
                        <Wifi className={`h-5 w-5 ${connected ? 'text-green-500' : 'text-gray-400'}`} />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">Configuração</p>
                          <p className="text-sm font-semibold">{configured ? 'Configurado' : 'Pendente'}</p>
                        </div>
                        <Settings className={`h-5 w-5 ${configured ? 'text-green-500' : 'text-gray-400'}`} />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">Real-time</p>
                          <p className="text-sm font-semibold">{realtime.isConnected ? 'Ativo' : 'Inativo'}</p>
                        </div>
                        <Activity className={`h-5 w-5 ${realtime.isConnected ? 'text-green-500' : 'text-gray-400'}`} />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">Operação</p>
                          <p className="text-sm font-semibold">{operating ? 'Normal' : 'Problema'}</p>
                        </div>
                        <MessageSquare className={`h-5 w-5 ${operating ? 'text-green-500' : 'text-gray-400'}`} />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Informações de Conexão */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Informações de Conexão</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label>Status da Instância</Label>
                        <p className="text-sm">{selectedInstance.is_connected ? '?? Online' : '?? Offline'}</p>
                      </div>
                      <div>
                        <Label>Última Verificação</Label>
                        <p className="text-sm">{new Date().toLocaleTimeString()}</p>
                      </div>
                    </div>
                    {lastCheck && (
                      <div>
                        <Label>Último Teste</Label>
                        <p className="text-sm">{lastCheckText}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Ações de Conexão */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Testes e Ações</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      <Button onClick={handleTestConnection} disabled={evolution.isLoading}>
                        <Wifi className="h-4 w-4 mr-2" />
                        Testar Conexão
                      </Button>
                      <Button onClick={() => evolution.getQRCode?.(selectedInstance.instance_name)} disabled={evolution.isLoading} variant="outline">
                        <Smartphone className="h-4 w-4 mr-2" />
                        Obter QR Code
                      </Button>
                      <Button onClick={() => evolution.getInstance?.(selectedInstance.instance_name)} disabled={evolution.isLoading} variant="outline">
                        <Info className="h-4 w-4 mr-2" />
                        Informações da Instância
                      </Button>
                      <Button onClick={() => window.location.reload()} variant="outline">
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Recarregar Dados
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Última Resposta da API */}
                {evolution.lastResponse && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Última Resposta da API</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-40 w-full">
                        <pre className="text-xs bg-muted/30 dark:bg-muted/20 p-3 rounded">
                          {JSON.stringify(evolution.lastResponse, null, 2)}
                        </pre>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              {/* Messages Tab */}
              <TabsContent value="messages" className="p-6 space-y-4">
                {/* Informações da Instância */}
                <Card className="border-blue-200 bg-blue-50">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MessageSquare className="h-5 w-5 text-blue-600" />
                        <span className="font-medium text-blue-800">Instância: {selectedInstance.instance_name}</span>
                      </div>
                      <Badge variant={selectedInstance.is_connected ? 'default' : 'destructive'}>
                        {selectedInstance.is_connected ? 'Online' : 'Offline'}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>

                {/* Formulário de Envio */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Enviar Mensagem WhatsApp</CardTitle>
                    <CardDescription>
                      Envie mensagens de teste através da instância {selectedInstance.instance_name}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="messageNumber">Número WhatsApp *</Label>
                        <Input
                          id="messageNumber"
                          value={messageNumber}
                          onChange={(e) => setMessageNumber(e.target.value)}
                          placeholder="5511999999999"
                          className={!messageNumber ? 'border-yellow-300 bg-yellow-50' : ''}
                        />
                        <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 mt-1">
                          Formato: código do país + DDD + número (sem espaços ou símbolos)
                        </p>
                      </div>
                      <div>
                        <Label htmlFor="messageDelay">Delay (ms)</Label>
                        <Input
                          id="messageDelay"
                          type="number"
                          value={messageDelay}
                          onChange={(e) => setMessageDelay(Number(e.target.value))}
                          min="500"
                          max="5000"
                        />
                        <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 mt-1">
                          Delay antes do envio (500-5000ms)
                        </p>
                      </div>
                    </div>
                    
                    <div>
                      <Label htmlFor="messageText">Mensagem *</Label>
                      <Textarea
                        id="messageText"
                        value={messageText}
                        onChange={(e) => setMessageText(e.target.value)}
                        placeholder="Digite sua mensagem aqui..."
                        rows={4}
                        className={!messageText ? 'border-yellow-300 bg-yellow-50' : ''}
                      />
                      <div className="flex justify-between text-xs text-muted-foreground dark:text-muted-foreground/70 mt-1">
                        <span>Máximo: 4096 caracteres</span>
                        <span>{messageText.length}/4096</span>
                      </div>
                    </div>

                    {/* Validação em tempo real */}
                    <div className="bg-muted/30 dark:bg-muted/20 border rounded-lg p-3">
                      <h4 className="text-sm font-medium mb-2">Validação da Mensagem</h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          {messageNumber && messageNumber.length >= 13 ? (
                            <CheckCircle className="h-3 w-3 text-green-500" />
                          ) : (
                            <XCircle className="h-3 w-3 text-red-500" />
                          )}
                          <span>Número válido</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {messageText && messageText.length > 0 ? (
                            <CheckCircle className="h-3 w-3 text-green-500" />
                          ) : (
                            <XCircle className="h-3 w-3 text-red-500" />
                          )}
                          <span>Mensagem preenchida</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {selectedInstance.is_connected ? (
                            <CheckCircle className="h-3 w-3 text-green-500" />
                          ) : (
                            <XCircle className="h-3 w-3 text-red-500" />
                          )}
                          <span>Instância conectada</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex gap-2">
                        <Button 
                          onClick={handleSendMessage} 
                          disabled={evolution.isLoading || !messageText || !messageNumber || !selectedInstance.is_connected}
                          className="flex items-center gap-2"
                        >
                          {evolution.isLoading ? (
                            <>
                              <RefreshCw className="h-4 w-4 animate-spin" />
                              Enviando...
                            </>
                          ) : (
                            <>
                              <MessageSquare className="h-4 w-4" />
                              Enviar Mensagem
                            </>
                          )}
                        </Button>
                        <Button 
                          variant="outline" 
                          onClick={() => {
                            setMessageText('');
                            setMessageNumber('');
                            setMessageDelay(1200);
                          }}
                        >
                          Limpar
                        </Button>
                      </div>
                      <Badge variant="outline" className="flex items-center gap-1">
                        <Smartphone className="h-3 w-3" />
                        Via: {selectedInstance.instance_name}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>

                {/* Sincronização WhatsApp */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Sincronização WhatsApp</CardTitle>
                    <CardDescription>
                      Sincronize contatos e conversas da instância {selectedInstance.instance_name}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-center">
                      <WhatsAppSyncButton 
                        variant="default" 
                        size="default"
                        className="w-full max-w-xs"
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Histórico de Mensagens Enviadas */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Histórico de Mensagens</CardTitle>
                    <CardDescription>
                      Últimas mensagens enviadas através desta instância
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-40 w-full">
                      <div className="space-y-2">
                        {instanceLogs.filter(log => log.type === 'success' && log.message.includes('Mensagem enviada')).length > 0 ? (
                          instanceLogs
                            .filter(log => log.type === 'success' && log.message.includes('Mensagem enviada'))
                            .slice(0, 5)
                            .map((log) => (
                              <div key={log.id} className="flex items-center justify-between p-2 border rounded-lg bg-green-50">
                                <div className="flex items-center gap-2">
                                  <CheckCircle className="h-4 w-4 text-green-500" />
                                  <span className="text-sm">{log.message}</span>
                                </div>
                                 <span className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                                   {log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : 'Agora'}
                                 </span>
                              </div>
                            ))
                        ) : (
                          <div className="text-center text-muted-foreground dark:text-muted-foreground/70 py-4">
                            <MessageSquare className="h-6 w-6 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">Nenhuma mensagem enviada ainda</p>
                            <p className="text-xs">Envie uma mensagem de teste para ver o histórico</p>
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Logs Tab */}
              <TabsContent value="logs" className="p-6 space-y-4">
                {/* Header com controles */}
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Logs da Instância: {selectedInstance.instance_name}</h4>
                    <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                      Últimas atividades e eventos desta instância
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={realtime.isConnected ? "default" : "secondary"}>
                      {realtime.isConnected ? "Real-time Ativo" : "Desconectado"}
                    </Badge>
                    <Button size="sm" onClick={() => window.location.reload()} variant="outline">
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button size="sm" onClick={evolution.clearLogs} variant="outline">
                      Limpar Logs
                    </Button>
                  </div>
                </div>

                {/* Lista de Logs */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm">Log de Eventos ({instanceLogs.length})</CardTitle>
                      <Badge variant="outline">{instanceLogs.length} eventos</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-96 w-full">
                      <div className="space-y-2">
                        {instanceLogs.length > 0 ? (
                          instanceLogs.slice(0, 50).map((log) => (
                            <div key={log.id} className="flex items-start gap-3 p-3 border rounded-lg bg-muted/30 dark:bg-muted/20">
                              <div className={`mt-0.5 ${getStatusColor(log.type)}`}>
                                {getStatusIcon(log.type)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <span className={`text-sm font-medium ${getStatusColor(log.type)}`}>
                                    {log.type.toUpperCase()}
                                  </span>
                                 <span className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                                   {log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : 'Agora'}
                                 </span>
                                </div>
                                <p className="text-sm text-foreground dark:text-foreground mt-1">{log.message}</p>
                                {log.data && (
                                  <details className="mt-2">
                                    <summary className="text-xs text-muted-foreground dark:text-muted-foreground/70 cursor-pointer">Detalhes</summary>
                                    <pre className="text-xs bg-background dark:bg-background p-2 rounded mt-1 overflow-auto">
                                      {JSON.stringify(log.data, null, 2)}
                                    </pre>
                                  </details>
                                )}
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="text-center text-muted-foreground dark:text-muted-foreground/70 py-8">
                            <Database className="h-8 w-8 mx-auto mb-3 opacity-50" />
                            <p className="text-sm">Nenhum log encontrado para esta instância</p>
                            <p className="text-xs">Execute algumas ações para gerar logs</p>
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>

                {/* Estatísticas dos Logs */}
                {instanceLogs.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Estatísticas</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                        <div className="p-3 bg-green-50 rounded-lg">
                          <div className="text-2xl font-bold text-green-600">
                            {instanceLogs.filter(log => log.type === 'success').length}
                          </div>
                          <div className="text-xs text-green-700">Sucessos</div>
                        </div>
                        <div className="p-3 bg-red-50 rounded-lg">
                          <div className="text-2xl font-bold text-red-600">
                            {instanceLogs.filter(log => log.type === 'error').length}
                          </div>
                          <div className="text-xs text-red-700">Erros</div>
                        </div>
                        <div className="p-3 bg-yellow-50 rounded-lg">
                          <div className="text-2xl font-bold text-yellow-600">
                            {instanceLogs.filter(log => log.type === 'warning').length}
                          </div>
                          <div className="text-xs text-yellow-700">Avisos</div>
                        </div>
                        <div className="p-3 bg-blue-50 rounded-lg">
                          <div className="text-2xl font-bold text-blue-600">
                            {instanceLogs.filter(log => log.type === 'info').length}
                          </div>
                          <div className="text-xs text-blue-700">Informações</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
