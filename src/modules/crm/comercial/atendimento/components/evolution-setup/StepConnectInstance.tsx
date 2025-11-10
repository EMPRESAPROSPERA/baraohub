/**
 * Step 2: Conectar Instância Evolution (QR Code) via N8N
 */

import React, { useState, useEffect } from 'react';
import { Button } from "@/core/ui/library/button";
import { Card, CardContent } from "@/core/ui/library/card";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { QrCode, Loader2, CheckCircle, AlertCircle, RefreshCw, Smartphone, Copy, X } from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { executeSetupStep } from '@/modules/crm/comercial/atendimento/services/n8nSetupService';
import { supabase } from '@/integrations/supabase/client';

interface StepConnectInstanceProps {
  setupData: any;
  onRefresh: () => void;
  instanceId: string | null;
  onConnected?: () => void;
}

const StepConnectInstance: React.FC<StepConnectInstanceProps> = ({
  setupData,
  onRefresh,
  instanceId,
  onConnected,
}) => {
  const { data } = useCompanyScope();
  const userId = data?.userId;
  const { toast } = useToast();

  const [isConnecting, setIsConnecting] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'qr' | 'connected'>('disconnected');
  const [lastCheckedState, setLastCheckedState] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<Date | null>(null);
  const [detailedError, setDetailedError] = useState<string | null>(null);

  useEffect(() => {
    // Carregar último estado verificado do banco (step_connect_data)
    if (setupData?.step_connect_data?.ev_state) {
      setLastCheckedState(setupData.step_connect_data.ev_state);
      // Usar updated_at como referência temporal
      if (setupData.updated_at) {
        setLastCheckedAt(new Date(setupData.updated_at));
      }
    }
    
    // LIMPAR ERRO ANTIGO de tentativas anteriores ao abrir a tab
    // Erro só deve aparecer após clicar em um botão, não ao abrir a tab
    const clearOldError = async () => {
      if (setupData?.step_connect_error && setupData?.id) {
        const { error } = await supabase
          .from('mod_comercial_atendimento_whatsapp_n8n_setup')
          .update({ step_connect_error: null })
          .eq('id', setupData.id);
        
        if (!error) {
          onRefresh(); // Recarregar dados para atualizar UI
        }
      }
    };
    clearOldError();
    
    if (!setupData) {
      setQrCode(null);
      setConnectionStatus('disconnected');
      return;
    }
    
    // PRIORIDADE 1: Verificar status de conexão primeiro (prioridade máxima)
    // Pode vir como ev_state, ev_status, state, ou status
    const connectionState = setupData?.step_connect_data?.ev_state 
                         || setupData?.step_connect_data?.ev_status 
                         || setupData?.step_connect_data?.state 
                         || setupData?.step_connect_data?.status;
    
    if (connectionState === 'connected' || connectionState === 'open') {
      setConnectionStatus('connected');
      // Não limpar QR code se já foi conectado (pode ser útil)
      return;
    }
    
    // PRIORIDADE 2: Carregar QR code do banco se disponível
    const qrFromField = setupData?.step_connect_qr_code;
    const qrFromData = setupData?.step_connect_data?.ev_base64 || setupData?.step_connect_data?.base64;
    
    let qrFromCreate = null;
    if (Array.isArray(setupData?.step_create_data)) {
      qrFromCreate = setupData.step_create_data[0]?.ev_qrcode?.base64 || null;
    } else {
      qrFromCreate = setupData?.step_create_data?.ev_qrcode?.base64 || null;
    }
    
    const availableQrCode = qrFromField || qrFromData || qrFromCreate;
    
    if (availableQrCode) {
      const finalQrCode = availableQrCode.startsWith('data:image') 
        ? availableQrCode 
        : `data:image/png;base64,${availableQrCode}`;
      
      setQrCode(finalQrCode);
      setConnectionStatus('qr');
    } else if (qrCode && qrCode.length > 100) {
      if (connectionStatus !== 'qr') {
        setConnectionStatus('qr');
      }
    } else {
      setConnectionStatus('disconnected');
      setQrCode(null);
    }
  }, [setupData]); // NÃO incluir qrCode nas dependências para evitar loops

  const handleConnect = async () => {
    if (!instanceId || !userId) {
      toast({
        title: 'Erro',
        description: 'Instância não selecionada.',
        variant: 'destructive',
      });
      return;
    }

    if (!setupData?.n8n_webhook_url) {
      toast({
        title: 'Erro',
        description: 'Webhook N8N não configurado.',
        variant: 'destructive',
      });
      return;
    }

    setIsConnecting(true);
    try {
      const instanceName = setupData.step_create_data?.instance_name || 
                          setupData.step_create_data?.ev_instance_name ||
                          setupData.step_create_data?.ev_instance?.ev_instanceName ||
                          setupData.step_create_data?.ev_instance?.instanceName ||
                          null;
      
      // ev_instance_key será preenchido automaticamente pelo executeSetupStep a partir do step_create_data
      const result = await executeSetupStep(
        setupData.id,
        'connect',
        setupData.n8n_webhook_url,
        {
          instance_id: instanceId,
          instance_name: instanceName, // Garantir que instance_name é passado
          company_id: setupData.company_id,
          data: {
            instance_name: instanceName, // Garantir que instance_name é passado no data também
            company_id: setupData.company_id,
            // ev_instance_key será preenchido automaticamente pelo executeSetupStep
            action_type: 'instance_connect',
          },
        },
        userId
      );

      if (result.success && result.data) {
        const qrBase64 = result.data.qr_code || result.data.ev_base64;
        
        if (qrBase64) {
          const finalQrCode = qrBase64.startsWith('data:image') 
            ? qrBase64 
            : `data:image/png;base64,${qrBase64}`;
          
          setQrCode(finalQrCode);
          setConnectionStatus('qr');
          toast({
            title: '✅ QR Code gerado!',
            description: 'Escaneie o código com seu WhatsApp para conectar.',
          });
        } else {
          // Verificar se já está conectado (pode vir no retorno)
          const connectionState = result.data.ev_state || result.data.ev_status || result.data.state || result.data.status;
          if (connectionState === 'connected' || connectionState === 'open') {
            setConnectionStatus('connected');
            toast({
              title: '✅ Conectado!',
              description: 'Instância conectada com sucesso ao WhatsApp.',
            });
            // Chamar callback de conclusão
            onConnected?.();
          }
        }

        setTimeout(() => {
          onRefresh();
        }, 1000);
      } else {
        const errorMsg = result.error || 'Erro desconhecido.';
        setDetailedError(errorMsg);
        toast({
          title: 'Erro ao conectar',
          description: errorMsg,
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error connecting instance:', error);
      const errorMsg = error.message || 'Erro ao conectar instância.';
      setDetailedError(errorMsg);
      toast({
        title: 'Erro',
        description: errorMsg,
        variant: 'destructive',
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const handleCheckStatus = async () => {
    if (!instanceId || !userId) return;

    setIsConnecting(true);
    try {
      const instanceName = setupData.step_create_data?.instance_name || 
                          setupData.step_create_data?.ev_instance_name ||
                          setupData.step_create_data?.ev_instance?.ev_instanceName ||
                          setupData.step_create_data?.ev_instance?.instanceName ||
                          null;
      
      const result = await executeSetupStep(
        setupData.id,
        'connect',
        setupData.n8n_webhook_url,
        {
          instance_id: instanceId,
          instance_name: instanceName,
          company_id: setupData.company_id,
          data: {
            instance_name: instanceName,
            company_id: setupData.company_id,
            // ev_instance_key será preenchido automaticamente pelo executeSetupStep
            action_type: 'connection_state',
          },
        },
        userId
      );

      if (result.success && result.data) {
        const state = result.data.ev_state || result.data.state || result.data.instance?.state;

        setLastCheckedState(state || 'desconhecido');
        setLastCheckedAt(new Date());

        if (state === 'connected' || state === 'open') {
          setConnectionStatus('connected');
          
          const wasNotCompletedBefore = status !== 'completed';
          
          toast({
            title: '✅ Conectado!',
            description: 'Instância conectada com sucesso ao WhatsApp.',
          });
          
          onRefresh();
          
          if (wasNotCompletedBefore) {
            onConnected?.();
          }
        } else if (state === 'connecting') {
          toast({
            title: '🔄 Aguardando conexão',
            description: 'A instância ainda está conectando. Aguarde alguns instantes e verifique novamente.',
          });
        } else {
          // Mostrar status atual (pode ser 'close', 'disconnected', ou outro)
          const statusMessages: Record<string, string> = {
            'close': 'Instância desconectada',
            'disconnected': 'Instância desconectada',
            'open': 'Instância aberta',
            'connected': 'Instância conectada',
          };
          
          const statusMessage = statusMessages[state || ''] || `Status: ${state || 'desconhecido'}`;
          
          toast({
            title: '📱 Status da instância',
            description: statusMessage,
          });
        }
      } else {
        const errorMsg = result.error || 'Não foi possível verificar o status da conexão.';
        setDetailedError(errorMsg);
        toast({
          title: '❌ Erro ao verificar status',
          description: errorMsg,
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      const errorMsg = error.message || 'Não foi possível verificar o status da conexão.';
      setDetailedError(errorMsg);
      toast({
        title: '❌ Erro',
        description: errorMsg,
        variant: 'destructive',
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const status = setupData?.step_connect_status || 'pending';
  // isCompleted só deve ser true se realmente estiver conectado (não apenas se houver QR code)
  // Pode vir como ev_state, ev_status, state, ou status
  const connectionState = setupData?.step_connect_data?.ev_state 
                       || setupData?.step_connect_data?.ev_status 
                       || setupData?.step_connect_data?.state 
                       || setupData?.step_connect_data?.status;
  const isCompleted = status === 'completed' || (connectionState === 'connected' || connectionState === 'open') || connectionStatus === 'connected';
  // Só mostrar como "failed" se realmente falhou E não está conectada
  const isFailed = status === 'failed' && !isCompleted;
  // Connect só precisa da etapa CREATE como pré-requisito
  const canConnect = setupData?.step_create_status === 'completed';
  
  // Verificar se há QR code disponível (qualquer fonte)
  // IMPORTANTE: step_create_data pode vir como array ou objeto
  let qrFromCreateForDisplay = null;
  if (Array.isArray(setupData?.step_create_data)) {
    qrFromCreateForDisplay = setupData.step_create_data[0]?.ev_qrcode?.base64 || null;
  } else {
    qrFromCreateForDisplay = setupData?.step_create_data?.ev_qrcode?.base64 || null;
  }
  
  const hasQrCode = !!(
    qrCode || 
    setupData?.step_connect_qr_code || 
    setupData?.step_connect_data?.ev_base64 || 
    qrFromCreateForDisplay
  );

  const copyErrorToClipboard = () => {
    if (detailedError) {
      navigator.clipboard.writeText(detailedError);
      toast({
        title: '✅ Copiado!',
        description: 'Erro copiado para a área de transferência.',
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Erro Detalhado Copiável */}
      {detailedError && (
        <Alert variant="destructive" className="relative">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="pr-20">
            <div className="font-mono text-xs whitespace-pre-wrap select-text">
              {detailedError}
            </div>
          </AlertDescription>
          <div className="absolute top-2 right-2 flex gap-1">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 hover:bg-destructive-foreground/10"
              onClick={copyErrorToClipboard}
            >
              <Copy className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 hover:bg-destructive-foreground/10"
              onClick={() => setDetailedError(null)}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        </Alert>
      )}

      {/* Mensagens de Status */}
      {isFailed && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Erro ao conectar instância: {setupData.step_connect_error}
          </AlertDescription>
        </Alert>
      )}

      {!canConnect && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Complete a etapa "Criar Instância" antes de conectar.
          </AlertDescription>
        </Alert>
      )}

      {/* Exibir último status verificado */}
      {lastCheckedState && lastCheckedAt && !isCompleted && (
        <Alert className={lastCheckedState === 'connected' || lastCheckedState === 'open' 
          ? 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900' 
          : lastCheckedState === 'connecting'
          ? 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900'
          : 'bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-900'}>
          {lastCheckedState === 'connected' || lastCheckedState === 'open' ? (
            <CheckCircle className="h-4 w-4 text-green-600" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          <AlertDescription className={lastCheckedState === 'connected' || lastCheckedState === 'open'
            ? 'text-green-800 dark:text-green-200'
            : 'text-foreground'}>
            <div className="flex items-center justify-between">
              <div>
                <strong>Status verificado:</strong> {
                  lastCheckedState === 'connected' || lastCheckedState === 'open' ? '✅ Conectado' :
                  lastCheckedState === 'connecting' ? '🔄 Conectando...' :
                  lastCheckedState === 'close' ? '❌ Desconectado' :
                  `📱 ${lastCheckedState}`
                }
              </div>
              <span className="text-xs text-muted-foreground">
                {lastCheckedAt.toLocaleTimeString()}
              </span>
            </div>
            {lastCheckedState === 'connecting' && (
              <p className="mt-2 text-sm">
                A instância está tentando conectar. Aguarde alguns instantes e verifique novamente.
              </p>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* QR Code - Exibir se houver QR code e não estiver conectado */}
      {hasQrCode && !isCompleted && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col items-center space-y-4">
              <div className="p-4 bg-white rounded-lg shadow-sm border border-gray-200">
                <img 
                  src={
                    qrCode || 
                    setupData?.step_connect_qr_code || 
                    setupData?.step_connect_data?.ev_base64 || 
                    qrFromCreateForDisplay
                  } 
                  alt="QR Code para conectar WhatsApp" 
                  className="w-64 h-64 object-contain mx-auto"
                  onError={(e) => {
                    let fallbackQrFromCreate = null;
                    if (Array.isArray(setupData?.step_create_data)) {
                      fallbackQrFromCreate = setupData.step_create_data[0]?.ev_qrcode?.base64 || null;
                    } else {
                      fallbackQrFromCreate = setupData?.step_create_data?.ev_qrcode?.base64 || null;
                    }
                    const fallbackQr = setupData?.step_connect_qr_code || 
                                      setupData?.step_connect_data?.ev_base64 || 
                                      fallbackQrFromCreate;
                    if (fallbackQr) {
                      const img = e.target as HTMLImageElement;
                      const finalQr = fallbackQr.startsWith('data:image') 
                        ? fallbackQr 
                        : `data:image/png;base64,${fallbackQr}`;
                      img.src = finalQr;
                    }
                  }}
                />
              </div>
              
              <div className="text-center space-y-3 w-full max-w-md">
                <div className="flex items-center justify-center gap-2 text-sm font-medium text-foreground">
                  <Smartphone className="h-5 w-5" />
                  <span>Escaneie este código com o WhatsApp</span>
                </div>
                
                <div className="bg-muted/50 rounded-lg p-4">
                  <ol className="text-xs text-muted-foreground text-left space-y-2 list-decimal list-inside">
                    <li>Abra o WhatsApp no seu celular</li>
                    <li>Toque em <strong>Menu</strong> ou <strong>Configurações</strong></li>
                    <li>Toque em <strong>Aparelhos conectados</strong></li>
                    <li>Toque em <strong>Conectar um aparelho</strong></li>
                    <li>Escaneie este código QR</li>
                  </ol>
                </div>
              </div>

              <div className="flex flex-col gap-2 w-full max-w-md">
                {/* Botão "Gerar QR Code Novamente" - SEMPRE visível quando há QR code */}
                <Button
                  variant="default"
                  onClick={handleConnect}
                  disabled={!canConnect || isConnecting}
                  className="w-full"
                >
                  {isConnecting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Gerando novo QR Code...
                    </>
                  ) : (
                    <>
                      <QrCode className="h-4 w-4 mr-2" />
                      Gerar QR Code Novamente
                    </>
                  )}
                </Button>
                
                <Button
                  variant="outline"
                  onClick={handleCheckStatus}
                  disabled={isConnecting}
                  className="w-full"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${isConnecting ? 'animate-spin' : ''}`} />
                  {isConnecting ? 'Verificando...' : 'Verificar Status da Conexão'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Botão de conectar (quando não há QR code ainda) */}
      {!hasQrCode && !isCompleted && canConnect && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <p className="text-sm text-muted-foreground">
                Clique no botão abaixo para gerar o QR Code e conectar sua instância WhatsApp.
              </p>
              <Button
                onClick={handleConnect}
                disabled={!canConnect || isConnecting || isCompleted}
                className="w-full"
                size="lg"
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Gerando QR Code...
                  </>
                ) : (
                  <>
                    <QrCode className="h-4 w-4 mr-2" />
                    Gerar QR Code
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quando já está conectada - mostrar botão de verificar status */}
      {isCompleted && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="flex items-center justify-center gap-2 text-green-600 dark:text-green-500 mb-4">
                <CheckCircle className="h-6 w-6" />
                <span className="text-lg font-medium">Instância conectada!</span>
              </div>
              
              <p className="text-sm text-muted-foreground">
                Sua instância WhatsApp está conectada e pronta para uso. 
                Você pode verificar o status da conexão a qualquer momento.
              </p>
              
              {lastCheckedState && lastCheckedAt && (
                <div className="bg-muted/50 rounded-lg p-3 text-sm">
                  <p className="text-muted-foreground">
                    <strong>Último status verificado:</strong> {lastCheckedState}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {lastCheckedAt.toLocaleString('pt-BR')}
                  </p>
                </div>
              )}
              
              <Button
                variant="outline"
                onClick={handleCheckStatus}
                disabled={isConnecting}
                className="w-full max-w-md"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isConnecting ? 'animate-spin' : ''}`} />
                {isConnecting ? 'Verificando...' : 'Verificar Status da Conexão'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Informações */}
      {!isCompleted && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Dica:</strong> O QR Code expira após alguns minutos. Se isso acontecer, clique em "Gerar QR Code" novamente.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};

export default StepConnectInstance;
