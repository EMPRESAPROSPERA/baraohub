import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Badge } from "@/core/ui/library/badge";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Activity, AlertCircle, CheckCircle, Database, Info, MessageSquare, Settings, Smartphone, XCircle } from 'lucide-react';

import { useEvolutionAPI } from '../hooks/useEvolutionAPI';
import { useWhatsAppIntegration } from '../hooks/useWhatsAppIntegration';
import { useWhatsAppRealtime } from '../hooks/useWhatsAppRealtime';
import { validateMessage } from '../lib/utils';

/**
 * Comprehensive Evolution API Management Panel
 * Centralized component for all WhatsApp Evolution API operations
 */
export const EvolutionAPIPanel: React.FC = () => {
  const [messageText, setMessageText] = useState('');
  const [messageNumber, setMessageNumber] = useState('');
  const [messageDelay, setMessageDelay] = useState(1200);

  const evolution = useEvolutionAPI();
  const integration = useWhatsAppIntegration();
  const realtime = useWhatsAppRealtime();

  const [newConfig, setNewConfig] = useState({
    apiUrl: evolution.config?.apiUrl || evolution.config?.baseURL || '',
    apiKey: evolution.config?.apiKey || '',
    instanceName: evolution.config?.instanceName || ''
  });

  const handleConfigSave = async () => {
    if (newConfig.apiUrl && newConfig.apiKey && newConfig.instanceName && evolution.setConfig) {
      await evolution.setConfig({
        baseURL: newConfig.apiUrl,
        apiUrl: newConfig.apiUrl,
        apiKey: newConfig.apiKey,
        instanceName: newConfig.instanceName
      });
    }
  };

  const handleSendMessage = async () => {
    const message = {
      instance: evolution.config?.instanceName || 'default',
      number: messageNumber,
      text: messageText,
      delay: messageDelay
    };

    const validation = validateMessage(message);
    if (!validation.valid) {
      evolution.addLog?.('error', `Mensagem inv�lida: ${validation.errors.join(', ')}`);
      return;
    }

    await evolution.sendMessage(message);
    setMessageText('');
    setMessageNumber('');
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

  const handleActivateIntegration = async (integrationId: string) => {
    await integration.saveIntegration.mutateAsync({ id: integrationId, is_connected: true });
  };

  const handleDeleteIntegration = async (integrationId: string) => {
    await integration.deleteIntegration.mutateAsync(integrationId);
  };

  // Helper para verificar status object
  const isStatusObject = (status: unknown): status is { isConfigured?: boolean; isConnected?: boolean; isOperating?: boolean; lastCheck?: Date } => {
    return typeof status === 'object' && status !== null;
  };

  const statusFlags = isStatusObject(evolution.status) ? {
    configured: evolution.status.isConfigured || false,
    connected: evolution.status.isConnected || false,
    operating: evolution.status.isOperating || false,
    lastCheck: evolution.status.lastCheck
  } : {
    configured: evolution.status === 'connected',
    connected: evolution.status === 'connected',
    operating: evolution.status === 'connected',
    lastCheck: null
  };

  // Event handlers for buttons
  const handleTestConnection = async () => {
    if (evolution.testConnection) {
      await evolution.testConnection();
    }
  };

  const handleGetQRCode = async () => {
    if (evolution.getQRCode && evolution.config?.instanceName) {
      await evolution.getQRCode(evolution.config.instanceName);
    }
  };

  const handleCreateInstance = async () => {
    if (evolution.createInstance && evolution.config?.instanceName) {
      await evolution.createInstance(evolution.config.instanceName);
    }
  };

  const handleGetInstance = async () => {
    if (evolution.getInstance && evolution.config?.instanceName) {
      await evolution.getInstance(evolution.config.instanceName);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto p-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="w-5 h-5" />
            Evolution API - WhatsApp Integration
          </CardTitle>
          <CardDescription>
            Gerenciamento completo da integra��o WhatsApp via Evolution API
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="config" className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="config" className="flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Configura��o
              </TabsTrigger>
              <TabsTrigger value="connection" className="flex items-center gap-2">
                <Activity className="w-4 h-4" />
                Conex�o
              </TabsTrigger>
              <TabsTrigger value="instance" className="flex items-center gap-2">
                <Smartphone className="w-4 h-4" />
                Inst�ncia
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

            {/* Configuration Tab */}
            <TabsContent value="config" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Configura��o da API</CardTitle>
                  <CardDescription>
                    Configure os par�metros de conex�o com a Evolution API
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="apiUrl">URL da API</Label>
                      <Input
                        id="apiUrl"
                        value={newConfig.apiUrl}
                        onChange={(e) => setNewConfig(prev => ({ ...prev, apiUrl: e.target.value }))}
                        placeholder="https://api.evolution.com"
                      />
                    </div>
                    <div>
                      <Label htmlFor="instanceName">Nome da Inst�ncia</Label>
                      <Input
                        id="instanceName"
                        value={newConfig.instanceName}
                        onChange={(e) => setNewConfig(prev => ({ ...prev, instanceName: e.target.value }))}
                        placeholder="minha-instancia"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="apiKey">Chave da API</Label>
                    <Input
                      id="apiKey"
                      type="password"
                      value={newConfig.apiKey}
                      onChange={(e) => setNewConfig(prev => ({ ...prev, apiKey: e.target.value }))}
                      placeholder="sua-chave-api"
                    />
                  </div>
                  <Button onClick={handleConfigSave} disabled={evolution.isLoading}>
                    {evolution.isLoading ? 'Salvando...' : 'Salvar Configura��o'}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Connection Tab */}
            <TabsContent value="connection" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Status da Conex�o</CardTitle>
                  <CardDescription>
                    Teste e monitore a conex�o com a Evolution API
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex items-center space-x-2">
                      <Badge variant={statusFlags.configured ? "default" : "secondary"}>
                        {statusFlags.configured ? "Configurado" : "N�o Configurado"}
                      </Badge>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant={statusFlags.connected ? "default" : "destructive"}>
                        {statusFlags.connected ? "Conectado" : "Desconectado"}
                      </Badge>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant={statusFlags.operating ? "secondary" : "default"}>
                        {statusFlags.operating ? "Operando" : "Inativo"}
                      </Badge>
                    </div>
                  </div>
                  
                  {statusFlags.lastCheck && (
                    <p className="text-sm text-muted-foreground dark:text-muted-foreground/70">
                      �ltima verifica��o: {statusFlags.lastCheck.toLocaleString()}
                    </p>
                  )}

                  <div className="flex gap-2">
                    <Button onClick={handleTestConnection} disabled={evolution.isLoading}>
                      {evolution.isLoading ? 'Testando...' : 'Testar Conex�o'}
                    </Button>
                    <Button onClick={handleGetQRCode} disabled={evolution.isLoading} variant="outline">
                      Obter QR Code
                    </Button>
                  </div>

                  {evolution.lastResponse && (
                    <div className="mt-4 p-4 border rounded-lg">
                      <h4 className="font-medium mb-2">�ltima Resposta:</h4>
                      <pre className="text-sm bg-muted/30 dark:bg-muted/20 p-2 rounded overflow-auto">
                        {JSON.stringify(evolution.lastResponse, null, 2)}
                      </pre>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Instance Tab */}
            <TabsContent value="instance" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Gerenciamento de Inst�ncia</CardTitle>
                  <CardDescription>
                    Criar e gerenciar inst�ncias WhatsApp
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Button onClick={handleCreateInstance} disabled={evolution.isLoading}>
                      {evolution.isLoading ? 'Criando...' : 'Criar Inst�ncia'}
                    </Button>
                    <Button onClick={handleGetInstance} disabled={evolution.isLoading} variant="outline">
                      Obter Informa��es
                    </Button>
                  </div>

                  {/* Integration Management */}
                  <div className="mt-6">
                    <h4 className="font-medium mb-4">Integra��es Salvas</h4>
                    {integration.isLoading ? (
                      <p>Carregando integra��es...</p>
                    ) : integration.integrations?.length > 0 ? (
                      <div className="space-y-2">
                        {integration.integrations.map((int) => (
                          <div key={int.id} className="flex items-center justify-between p-2 border rounded">
                            <div>
                              <span className="font-medium">{int.instance_name}</span>
                              <Badge className="ml-2" variant={int.is_connected ? "default" : "secondary"}>
                                {int.is_connected ? "Conectada" : "Desconectada"}
                              </Badge>
                            </div>
                            <div className="flex gap-2">
                              {!int.is_connected && (
                                <Button 
                                  size="sm" 
                                  onClick={() => handleActivateIntegration(int.id!)}
                                >
                                  Conectar
                                </Button>
                              )}
                              <Button 
                                size="sm" 
                                variant="destructive" 
                                onClick={() => handleDeleteIntegration(int.id!)}
                              >
                                Deletar
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p>Nenhuma integra��o encontrada</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Messages Tab */}
            <TabsContent value="messages" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Envio de Mensagens</CardTitle>
                  <CardDescription>
                    Envie mensagens WhatsApp atrav�s da Evolution API
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="messageNumber">N�mero do WhatsApp</Label>
                      <Input
                        id="messageNumber"
                        value={messageNumber}
                        onChange={(e) => setMessageNumber(e.target.value)}
                        placeholder="5515999999999"
                      />
                    </div>
                    <div>
                      <Label htmlFor="messageDelay">Delay (ms)</Label>
                      <Input
                        id="messageDelay"
                        type="number"
                        value={messageDelay}
                        onChange={(e) => setMessageDelay(Number(e.target.value))}
                        min="0"
                        max="60000"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="messageText">Mensagem</Label>
                    <Textarea
                      id="messageText"
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      placeholder="Digite sua mensagem aqui..."
                      rows={4}
                    />
                  </div>
                  <Button 
                    onClick={handleSendMessage} 
                    disabled={evolution.isLoading || !messageText || !messageNumber}
                  >
                    {evolution.isLoading ? 'Enviando...' : 'Enviar Mensagem'}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Logs Tab */}
            <TabsContent value="logs" className="mt-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Logs e Atividade</CardTitle>
                      <CardDescription>
                        Monitoramento em tempo real das opera��es
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={realtime.isConnected ? "default" : "secondary"}>
                        {realtime.isConnected ? "Conectado" : "Desconectado"}
                      </Badge>
                      <Button size="sm" onClick={evolution.clearLogs} variant="outline">
                        Limpar Logs
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-96 w-full">
                    <div className="space-y-2">
                      {evolution.logs && evolution.logs.length > 0 ? (
                        evolution.logs.map((log) => (
                          <div key={log.id} className="flex items-start space-x-2 p-2 border rounded-lg">
                            <div className={getStatusColor(log.type)}>
                              {getStatusIcon(log.type)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">{log.message}</span>
                                <span className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                                  {log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : 'Agora'}
                                </span>
                              </div>
                              {log.data && (
                                <pre className="text-xs bg-muted/30 dark:bg-muted/20 p-1 rounded mt-1 overflow-auto">
                                  {JSON.stringify(log.data, null, 2)}
                                </pre>
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-center text-muted-foreground dark:text-muted-foreground/70 py-8">
                          Nenhum log dispon�vel
                        </p>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};