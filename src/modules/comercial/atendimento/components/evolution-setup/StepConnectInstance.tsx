/**
 * Step 2: Conectar Instância Evolution (QR Code) via N8N
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { QrCode, Loader2, CheckCircle, AlertCircle, RefreshCw, Smartphone } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useCompanyScope } from '@/hooks/useCompanyScope';
import { executeSetupStep } from '@/modules/comercial/atendimento/services/n8nSetupService';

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

  useEffect(() => {
    console.log('[StepConnectInstance] 🔄 useEffect - setupData mudou:', {
      hasSetupData: !!setupData,
      step_connect_status: setupData?.step_connect_status,
      has_qr_code_field: !!setupData?.step_connect_qr_code,
      has_step_connect_data: !!setupData?.step_connect_data,
      step_connect_data_keys: setupData?.step_connect_data ? Object.keys(setupData.step_connect_data) : [],
      has_qr_from_create: !!setupData?.step_create_data?.ev_qrcode?.base64,
      step_create_data_keys: setupData?.step_create_data ? Object.keys(setupData.step_create_data) : [],
      currentQrCodeInState: qrCode ? qrCode.substring(0, 30) + '...' : null,
      currentConnectionStatus: connectionStatus,
    });
    
    console.log('[StepConnectInstance] 🔍 INVESTIGAÇÃO CARREGAMENTO - setupData completo:', JSON.stringify(setupData, null, 2));
    console.log('[StepConnectInstance] 🔍 INVESTIGAÇÃO CARREGAMENTO - step_create_data:', setupData?.step_create_data);
    console.log('[StepConnectInstance] 🔍 INVESTIGAÇÃO CARREGAMENTO - step_create_data tipo:', typeof setupData?.step_create_data, 'É array?', Array.isArray(setupData?.step_create_data));
    
    if (!setupData) {
      console.log('[StepConnectInstance] ⚠️ Sem setupData, limpando estado');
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
      console.log('[StepConnectInstance] ✅ Instância conectada, state:', connectionState);
      setConnectionStatus('connected');
      // Não limpar QR code se já foi conectado (pode ser útil)
      return;
    }
    
    // PRIORIDADE 2: Carregar QR code do banco se disponível
    const qrFromField = setupData?.step_connect_qr_code;
    const qrFromData = setupData?.step_connect_data?.ev_base64 || setupData?.step_connect_data?.base64;
    
    // Também verificar se veio QR Code na criação da instância
    // IMPORTANTE: step_create_data pode vir como array ou objeto
    let qrFromCreate = null;
    if (Array.isArray(setupData?.step_create_data)) {
      // Se for array, pegar o primeiro elemento
      qrFromCreate = setupData.step_create_data[0]?.ev_qrcode?.base64 || null;
    } else {
      // Se for objeto, acesso direto
      qrFromCreate = setupData?.step_create_data?.ev_qrcode?.base64 || null;
    }
    
    console.log('[StepConnectInstance] 🔍 INVESTIGAÇÃO QR CODE - Verificando fontes de QR Code:', {
      hasQrFromField: !!qrFromField,
      hasQrFromData: !!qrFromData,
      hasQrFromCreate: !!qrFromCreate,
      qrFromCreatePrefix: qrFromCreate ? qrFromCreate.substring(0, 50) : null,
      qrFromCreateLength: qrFromCreate?.length,
      step_create_data: setupData?.step_create_data ? Object.keys(setupData.step_create_data) : null,
      step_create_data_type: Array.isArray(setupData?.step_create_data) ? 'array' : typeof setupData?.step_create_data,
      ev_qrcode_exists: !!setupData?.step_create_data?.ev_qrcode,
      ev_qrcode_keys: setupData?.step_create_data?.ev_qrcode ? Object.keys(setupData.step_create_data.ev_qrcode) : null,
      ev_qrcode_base64_exists: !!setupData?.step_create_data?.ev_qrcode?.base64,
      // Se step_create_data é array, verificar primeiro elemento
      array_first_ev_qrcode: Array.isArray(setupData?.step_create_data) && setupData.step_create_data[0]?.ev_qrcode ? Object.keys(setupData.step_create_data[0].ev_qrcode) : null,
      array_first_ev_qrcode_base64: Array.isArray(setupData?.step_create_data) ? setupData.step_create_data[0]?.ev_qrcode?.base64?.substring(0, 50) : null,
    });
    
    // Log detalhado da estrutura step_create_data
    if (setupData?.step_create_data) {
      if (Array.isArray(setupData.step_create_data)) {
        console.log('[StepConnectInstance] 🔍 INVESTIGAÇÃO - step_create_data é ARRAY:', {
          length: setupData.step_create_data.length,
          first_element: setupData.step_create_data[0],
          first_element_keys: setupData.step_create_data[0] ? Object.keys(setupData.step_create_data[0]) : [],
          first_element_ev_qrcode: setupData.step_create_data[0]?.ev_qrcode,
        });
      } else {
        console.log('[StepConnectInstance] 🔍 INVESTIGAÇÃO - step_create_data é OBJETO:', {
          keys: Object.keys(setupData.step_create_data),
          ev_qrcode: setupData.step_create_data.ev_qrcode,
          ev_qrcode_keys: setupData.step_create_data.ev_qrcode ? Object.keys(setupData.step_create_data.ev_qrcode) : [],
          ev_qrcode_base64_preview: setupData.step_create_data.ev_qrcode?.base64?.substring(0, 50),
        });
      }
    }
    
    // IMPORTANTE: Sempre priorizar dados do banco sobre o estado local
    // Prioridade: step_connect_qr_code > step_connect_data > step_create_data
    const availableQrCode = qrFromField || qrFromData || qrFromCreate;
    
    console.log('[StepConnectInstance] 🔍 INVESTIGAÇÃO - availableQrCode:', {
      availableQrCode,
      hasAvailableQrCode: !!availableQrCode,
      availableQrCodeType: typeof availableQrCode,
      availableQrCodeLength: availableQrCode?.length,
      availableQrCodePrefix: availableQrCode?.substring(0, 50),
    });
    
    if (availableQrCode) {
      const finalQrCode = availableQrCode.startsWith('data:image') 
        ? availableQrCode 
        : `data:image/png;base64,${availableQrCode}`;
      
      console.log('[StepConnectInstance] 🔍 INVESTIGAÇÃO - finalQrCode antes de setar:', {
        finalQrCode_length: finalQrCode.length,
        finalQrCode_prefix: finalQrCode.substring(0, 50),
        startsWith_data_image: finalQrCode.startsWith('data:image'),
      });
      
      // SEMPRE atualizar o estado com o QR code do banco
      // Isso garante que ao voltar para a tela, o QR code seja carregado
      setQrCode(finalQrCode);
      setConnectionStatus('qr');
      
      console.log('[StepConnectInstance] ✅ QR code carregado do banco e atualizado no estado:', {
        source: qrFromField 
          ? 'step_connect_qr_code (campo dedicado)' 
          : qrFromData 
          ? 'step_connect_data.ev_base64' 
          : 'step_create_data.ev_qrcode.base64 (veio na criação)',
        length: finalQrCode.length,
        prefix: finalQrCode.substring(0, 50),
        hadPreviousQrInState: !!qrCode,
        finalQrCodeStartsWith: finalQrCode.substring(0, 30),
        qrCodeSetado: true,
        connectionStatusSetado: 'qr',
      });
    } else if (qrCode && qrCode.length > 100) {
      // Se não há QR code no banco mas há no estado, manter temporariamente
      // Isso pode acontecer logo após gerar, antes do banco salvar
      console.log('[StepConnectInstance] 📌 Mantendo QR code do estado local (não há no banco ainda, pode estar sendo salvo)');
      // Manter status como 'qr' se já estava definido
      if (connectionStatus !== 'qr') {
        setConnectionStatus('qr');
      }
    } else {
      // Se não há QR code nem no banco nem no estado, limpar
      console.log('[StepConnectInstance] 🗑️ Nenhum QR code encontrado, limpando estado');
      setConnectionStatus('disconnected');
      setQrCode(null);
    }
  }, [setupData]); // NÃO incluir qrCode nas dependências para evitar loops

  const handleConnect = async () => {
    console.log('[StepConnectInstance] 🔵 handleConnect iniciado');
    
    if (!instanceId || !userId) {
      console.error('[StepConnectInstance] ❌ Falta instanceId ou userId:', { instanceId, userId });
      toast({
        title: 'Erro',
        description: 'Instância não selecionada.',
        variant: 'destructive',
      });
      return;
    }

    if (!setupData?.n8n_webhook_url) {
      console.error('[StepConnectInstance] ❌ Falta webhook URL:', { 
        hasSetupData: !!setupData,
        n8n_webhook_url: setupData?.n8n_webhook_url 
      });
      toast({
        title: 'Erro',
        description: 'Webhook N8N não configurado.',
        variant: 'destructive',
      });
      return;
    }

    setIsConnecting(true);
    try {
      // Garantir que instance_name está disponível (pode vir de step_create_data ou step_create_data.instance_name)
      const instanceName = setupData.step_create_data?.instance_name || 
                          setupData.step_create_data?.ev_instance_name ||
                          null;
      
      console.log('[StepConnectInstance] 📋 Dados para conectar:', {
        setupId: setupData.id,
        instanceId,
        instanceName,
        companyId: setupData.company_id,
        webhookUrl: setupData.n8n_webhook_url,
        step_create_data_keys: setupData.step_create_data ? Object.keys(setupData.step_create_data) : [],
        has_instance_name: !!setupData.step_create_data?.instance_name,
        step_create_status: setupData.step_create_status,
      });
      
      console.log('[StepConnectInstance] 🚀 Chamando executeSetupStep...');
      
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
      
      console.log('[StepConnectInstance] 📬 Resultado de executeSetupStep:', {
        success: result.success,
        hasData: !!result.data,
        error: result.error,
      });

      if (result.success && result.data) {
        // O executeSetupStep já processa e retorna com prefixo ev_ e qr_code para compatibilidade
        const qrBase64 = result.data.qr_code || result.data.ev_base64;
        
        console.log('[StepConnectInstance] QR Code recebido:', {
          hasQrCode: !!result.data.qr_code,
          hasEvBase64: !!result.data.ev_base64,
          qrBase64Length: qrBase64?.length,
          qrBase64Prefix: qrBase64?.substring(0, 30),
        });
        
        if (qrBase64) {
          // Garantir que o QR code começa com data:image
          const finalQrCode = qrBase64.startsWith('data:image') 
            ? qrBase64 
            : `data:image/png;base64,${qrBase64}`;
          
          console.log('[StepConnectInstance] Definindo QR code no estado:', {
            length: finalQrCode.length,
            prefix: finalQrCode.substring(0, 30),
          });
          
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

        // IMPORTANTE: onRefresh() após um delay maior para garantir que:
        // 1. O estado local foi atualizado e renderizado
        // 2. O banco teve tempo de salvar o QR code
        // Isso evita que o refresh sobrescreva o QR code que acabou de ser definido
        setTimeout(() => {
          console.log('[StepConnectInstance] Refreshing setup data após gerar QR code...');
          onRefresh();
        }, 1000);
      } else {
        toast({
          title: 'Erro ao conectar',
          description: result.error || 'Erro desconhecido.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error connecting instance:', error);
      toast({
        title: 'Erro',
        description: error.message || 'Erro ao conectar instância.',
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
      console.log('[StepConnectInstance] 🔍 Verificando status de conexão...');
      
      const result = await executeSetupStep(
        setupData.id,
        'connect',
        setupData.n8n_webhook_url,
        {
          instance_id: instanceId,
          instance_name: setupData.step_create_data?.instance_name,
          company_id: setupData.company_id,
          data: {
            instance_name: setupData.step_create_data?.instance_name,
            company_id: setupData.company_id,
            // ev_instance_key será preenchido automaticamente pelo executeSetupStep
            action_type: 'connection_state',
          },
        },
        userId
      );

      if (result.success && result.data) {
        // O retorno vem como array: [{ instance: { instanceName, state: "connecting" | "connected" } }]
        // ou pode ter sido processado e vir direto como objeto
        const state = result.data.ev_state || result.data.state || result.data.instance?.state;
        
        console.log('[StepConnectInstance] 📊 Status de conexão verificado:', {
          state,
          ev_state: result.data.ev_state,
          state_from_data: result.data.state,
          instance_state: result.data.instance?.state,
          instanceName: result.data.instance?.instanceName,
          fullData: result.data,
        });

        // Salvar estado verificado para exibir na tela
        setLastCheckedState(state || 'desconhecido');
        setLastCheckedAt(new Date());

        if (state === 'connected' || state === 'open') {
          setConnectionStatus('connected');
          toast({
            title: '✅ Conectado!',
            description: 'Instância conectada com sucesso ao WhatsApp.',
          });
          // Atualizar dados do setup
          onRefresh();
          // Chamar callback de conclusão
          onConnected?.();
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
        toast({
          title: '❌ Erro ao verificar status',
          description: result.error || 'Não foi possível verificar o status da conexão.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('[StepConnectInstance] ❌ Erro ao verificar status:', error);
      toast({
        title: '❌ Erro',
        description: error.message || 'Não foi possível verificar o status da conexão.',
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
  const isFailed = status === 'failed';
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
  
  console.log('[StepConnectInstance] 🔍 INVESTIGAÇÃO RENDER - Estado atual:', {
    qrCode_in_state: qrCode ? qrCode.substring(0, 50) : null,
    has_qrCode_in_state: !!qrCode,
    qrCode_length: qrCode?.length,
    hasQrCode: hasQrCode,
    qrFromCreateForDisplay: qrFromCreateForDisplay ? qrFromCreateForDisplay.substring(0, 50) : null,
    isCompleted,
    connectionStatus,
    willShowQrCode: hasQrCode && !isCompleted,
  });

  return (
    <div className="space-y-6">
      {/* Status */}
      {isCompleted && (
        <Alert className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800 dark:text-green-200">
            Instância conectada com sucesso!
            <br />
            <span className="text-sm">
              Telefone: {setupData.step_connect_data?.ev_phone_number || setupData.step_connect_data?.phone_number || 'Conectado'}
            </span>
          </AlertDescription>
        </Alert>
      )}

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
                    console.error('[StepConnectInstance] Erro ao carregar QR code:', {
                      qrCodeInState: qrCode ? qrCode.substring(0, 50) : null,
                      qrCodeInField: setupData?.step_connect_qr_code ? setupData.step_connect_qr_code.substring(0, 50) : null,
                      qrCodeInData: setupData?.step_connect_data?.ev_base64 ? setupData.step_connect_data.ev_base64.substring(0, 50) : null,
                      qrCodeInCreate: qrFromCreateForDisplay ? qrFromCreateForDisplay.substring(0, 50) : null,
                      step_create_data_type: Array.isArray(setupData?.step_create_data) ? 'array' : typeof setupData?.step_create_data,
                    });
                    // Tentar carregar do banco em ordem de prioridade se falhar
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
                      console.log('[StepConnectInstance] Tentando fallback QR code do banco');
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

      {/* Informações */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <strong>Dica:</strong> O QR Code expira após alguns minutos. Se isso acontecer, clique em "Gerar QR Code" novamente.
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default StepConnectInstance;
