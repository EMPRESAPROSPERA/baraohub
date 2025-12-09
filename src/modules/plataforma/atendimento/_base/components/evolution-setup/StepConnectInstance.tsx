/**
 * Etapa 2: Conectar Instância (QR Code)
 * 
 * Gera QR Code e gerencia a conexão do WhatsApp
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Button } from '@/core/ui/library/button';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Card, CardContent } from '@/core/ui/library/card';
import { AlertCircle, CheckCircle, Loader2, QrCode, RefreshCw, Smartphone } from 'lucide-react';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { supabase } from '@/integrations/supabase/client';
import { executeSetupStep } from '../../services/n8nSetupService';
import type { SetupData } from './EvolutionN8nSetup';

interface StepConnectInstanceProps {
  setupData: SetupData;
  onComplete: () => void;
}

export const StepConnectInstance: React.FC<StepConnectInstanceProps> = ({
  setupData,
  onComplete,
}) => {
  const { toast } = useToast();
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;
  
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'qr' | 'connected'>('disconnected');
  const [phoneNumber, setPhoneNumber] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);

  /**
   * Normaliza o formato do QR Code para garantir que tenha o prefixo data:image
   */
  const normalizeQrCode = (qrCodeValue: string | null | undefined): string | null => {
    if (!qrCodeValue) return null;
    
    // Remover espaços em branco
    const cleaned = qrCodeValue.trim();
    
    // Se já tem o prefixo data:image, validar e retornar
    if (cleaned.startsWith('data:image/')) {
      // Verificar se tem base64 após o prefixo
      const base64Part = cleaned.includes(',') ? cleaned.split(',')[1] : '';
      if (base64Part && base64Part.length > 50) {
        return cleaned;
      } else {
        console.warn('[StepConnectInstance] ⚠️ QR code com prefixo data:image mas base64 parece inválido ou incompleto');
        return null;
      }
    }
    
    // Se é base64 puro (sem prefixo), adicionar prefixo
    // Base64 válido deve ter pelo menos alguns caracteres e seguir o padrão
    const base64Pattern = /^[A-Za-z0-9+/=]+$/;
    const cleanBase64 = cleaned.replace(/\s/g, '');
    
    if (cleanBase64.length > 100 && base64Pattern.test(cleanBase64)) {
      console.log('[StepConnectInstance] 🔧 Normalizando QR code: adicionando prefixo data:image/png;base64,');
      return `data:image/png;base64,${cleanBase64}`;
    }
    
    // Se parece ser uma URL, retornar como está
    if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
      return cleaned;
    }
    
    // Se não se encaixa em nenhum padrão conhecido, retornar null
    console.warn('[StepConnectInstance] ⚠️ QR code em formato desconhecido ou inválido:', {
      length: cleaned.length,
      preview: cleaned.substring(0, 50) + '...',
      startsWithData: cleaned.startsWith('data:'),
      isBase64Like: base64Pattern.test(cleanBase64)
    });
    return null;
  };

  // Função para carregar QR Code dos dados
  const loadQrCodeFromData = useCallback((data: typeof setupData) => {
    let normalizedQrCode: string | null = null;

    // Prioridade 1: QR code da etapa de conexão (se já foi gerado especificamente)
    if (data.step_connect_qr_code) {
      console.log('[StepConnectInstance] ✅ Usando QR code da etapa de conexão');
      normalizedQrCode = normalizeQrCode(data.step_connect_qr_code);
    }
    // Prioridade 2: QR code da etapa de criação (gerado automaticamente quando a instância é criada)
    else if (data.step_create_data?.qrcode?.base64) {
      console.log('[StepConnectInstance] ✅ Usando QR code da etapa de criação (base64)');
      normalizedQrCode = normalizeQrCode(data.step_create_data.qrcode.base64);
      // Se há QR code, o status provavelmente é 'qr'
      if (!data.step_connect_data?.status) {
        setConnectionStatus('qr');
      }
    }
    // Prioridade 3: QR code direto nos dados de criação
    else if (data.step_create_data?.qrcode) {
      // Pode ser string direto ou objeto com base64
      const qrCodeValue = typeof data.step_create_data.qrcode === 'string' 
        ? data.step_create_data.qrcode 
        : data.step_create_data.qrcode.base64;
      if (qrCodeValue) {
        console.log('[StepConnectInstance] ✅ Usando QR code direto dos dados de criação');
        normalizedQrCode = normalizeQrCode(qrCodeValue);
        if (!data.step_connect_data?.status) {
          setConnectionStatus('qr');
        }
      }
    }

    if (normalizedQrCode) {
      console.log('[StepConnectInstance] 📸 QR code normalizado:', {
        length: normalizedQrCode.length,
        hasPrefix: normalizedQrCode.startsWith('data:image/'),
        preview: normalizedQrCode.substring(0, 50) + '...'
      });
      setQrCode(normalizedQrCode);
      setImageError(false); // Resetar erro ao carregar novo QR code
    }

    // Status da conexão
    if (data.step_connect_data?.status) {
      setConnectionStatus(data.step_connect_data.status);
    }
    // Se não há status na etapa de conexão, verificar na etapa de criação
    else if (data.step_create_data?.ev_status) {
      const evStatus = data.step_create_data.ev_status;
      if (evStatus === 'connected' || evStatus === 'open') {
        setConnectionStatus('connected');
      } else if (evStatus === 'connecting' || evStatus === 'qr') {
        setConnectionStatus('qr');
      }
    }

    // Número de telefone
    if (data.step_connect_data?.phone_number) {
      setPhoneNumber(data.step_connect_data.phone_number);
    }
  }, []);

  // Carregar QR Code e status salvos inicialmente
  useEffect(() => {
    console.log('[StepConnectInstance] 🔍 Carregando QR code dos dados:', {
      has_step_connect_qr_code: !!setupData.step_connect_qr_code,
      has_step_create_data: !!setupData.step_create_data,
      has_qrcode_in_create: !!setupData.step_create_data?.qrcode,
      qrcode_type: typeof setupData.step_create_data?.qrcode,
      has_base64: !!setupData.step_create_data?.qrcode?.base64,
    });

    loadQrCodeFromData(setupData);
  }, [setupData, loadQrCodeFromData]);

  // Subscrição realtime para atualizar QR Code automaticamente quando mudar no banco
  useEffect(() => {
    if (!setupData.id) return;

    console.log('[StepConnectInstance] 📡 Iniciando subscrição realtime para setup:', setupData.id);

    const channel = supabase
      .channel(`n8n-setup-${setupData.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'mod_comercial_atendimento_whatsapp_n8n_setup',
          filter: `id=eq.${setupData.id}`,
        },
        (payload) => {
          interface SetupRow {
            id: string;
            step_connect_qr_code?: string | null;
            step_connect_data?: {
              status?: string;
              phone_number?: string;
              qr_code?: string;
            } | null;
          }

          const newData = payload.new as SetupRow;
          
          console.log('[StepConnectInstance] 🔄 Atualização recebida via realtime:', {
            new: payload.new,
            old: payload.old,
            has_qr_code: !!newData?.step_connect_qr_code,
            has_connect_data: !!newData?.step_connect_data,
          });

          // Atualizar QR Code se mudou
          if (newData.step_connect_qr_code) {
            const normalizedQr = normalizeQrCode(newData.step_connect_qr_code);
            if (normalizedQr && normalizedQr !== qrCode) {
              console.log('[StepConnectInstance] ✅ Novo QR Code recebido via realtime');
              setQrCode(normalizedQr);
              setImageError(false);
              setConnectionStatus('qr');
            }
          }
          
          // Atualizar status da conexão
          if (newData.step_connect_data?.status) {
            const status = newData.step_connect_data.status;
            if (status === 'connected' || status === 'open') {
              setConnectionStatus('connected');
              if (newData.step_connect_data.phone_number) {
                setPhoneNumber(newData.step_connect_data.phone_number);
              }
            } else if (status === 'qr' || status === 'connecting') {
              setConnectionStatus('qr');
            }
          }

          // Verificar QR Code em step_connect_data também
          if (newData.step_connect_data?.qr_code) {
            const normalizedQr = normalizeQrCode(newData.step_connect_data.qr_code);
            if (normalizedQr && normalizedQr !== qrCode) {
              console.log('[StepConnectInstance] ✅ Novo QR Code recebido via realtime (em step_connect_data)');
              setQrCode(normalizedQr);
              setImageError(false);
              setConnectionStatus('qr');
            }
          }
        }
      )
      .subscribe((status) => {
        console.log('[StepConnectInstance] 📡 Status subscrição realtime:', status);
      });

    return () => {
      console.log('[StepConnectInstance] 🔌 Desconectando subscrição realtime');
      supabase.removeChannel(channel);
    };
  }, [setupData.id, qrCode]);

  const handleGenerateQR = async () => {
    if (!companyId || !setupData.instance_id) {
      toast({
        title: 'Erro',
        description: 'Dados incompletos. Complete a etapa anterior primeiro.',
        variant: 'destructive',
      });
      return;
    }

    setIsGenerating(true);

    try {
      const userId = (await supabase.auth.getUser()).data.user?.id;
      if (!userId) {
        throw new Error('Usuário não autenticado');
      }

      // Buscar webhook URL
      const { data: n8nConfig } = await supabase
        .from('integration_configs')
        .select('config_data')
        .eq('company_id', companyId)
        .eq('integration_type', 'n8n')
        .eq('is_active', true)
        .single();

      if (!n8nConfig?.config_data?.webhookUrl) {
        throw new Error('Webhook N8N não configurado');
      }

      // Buscar nome da instância (prioridade: step_create_data > tabela de instâncias)
      // No N8N, acesse via: {{ $json.body.data.ev_instance_name }}
      let instanceName = setupData.step_create_data?.instance_name || '';
      
      // Se não encontrou em step_create_data, buscar diretamente da tabela de instâncias
      if (!instanceName && setupData.instance_id) {
        const { data: instance } = await supabase
          .from('mod_comercial_atendimento_whatsapp_instances')
          .select('instance_name')
          .eq('id', setupData.instance_id)
          .single();
        
        if (instance?.instance_name) {
          instanceName = instance.instance_name;
          console.warn('[StepConnectInstance] ⚠️ instance_name não encontrado em step_create_data, buscado da tabela:', instanceName);
        }
      }
      
      if (!instanceName) {
        throw new Error('Nome da instância não encontrado. Complete a etapa de criação primeiro.');
      }

      // Executar etapa via N8N
      // Usar 'connect' que será mapeado para 'instance_connect' no serviço
      const result = await executeSetupStep(
        setupData.id,
        'connect',
        n8nConfig.config_data.webhookUrl,
        {
          instance_id: setupData.instance_id,
          instance_name: instanceName, // Convertido para ev_instance_name no serviço
          hub_company_id: companyId, // ✅ Usar hub_company_id
          // Não passar action_type aqui - será mapeado automaticamente para 'instance_connect'
          // A configuração de payload salva será usada se existir
        },
        userId,
        n8nConfig.config_data.apiKey
      );

      if (result.success && result.data?.qr_code) {
        const normalizedQr = normalizeQrCode(result.data.qr_code);
        if (normalizedQr) {
          setQrCode(normalizedQr);
          setConnectionStatus('qr');
          setImageError(false);
          toast({
            title: 'QR Code gerado!',
            description: 'Escaneie o QR Code com seu WhatsApp.',
          });
        } else {
          throw new Error('QR Code inválido recebido do servidor');
        }
      } else {
        throw new Error(result.error || 'Erro ao gerar QR Code');
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
      toast({
        title: 'Erro ao gerar QR Code',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  /**
   * Verifica o status da conexão do WhatsApp
   * 
   * Comportamento:
   * - Se conectado: atualiza status e completa a etapa
   * - Se não conectado: verifica se há QR code retornado (novo ou o mesmo)
   *   e atualiza a exibição do QR code se disponível
   */
  const handleCheckStatus = async () => {
    if (!companyId || !setupData.instance_id) {
      return;
    }

    setIsChecking(true);

    try {
      const userId = (await supabase.auth.getUser()).data.user?.id;
      if (!userId) {
        throw new Error('Usuário não autenticado');
      }

      // Buscar webhook URL
      const { data: n8nConfig } = await supabase
        .from('integration_configs')
        .select('config_data')
        .eq('company_id', companyId)
        .eq('integration_type', 'n8n')
        .eq('is_active', true)
        .single();

      if (!n8nConfig?.config_data?.webhookUrl) {
        throw new Error('Webhook N8N não configurado');
      }

      // Buscar nome da instância (prioridade: step_create_data > tabela de instâncias)
      // No N8N, acesse via: {{ $json.body.data.ev_instance_name }}
      let instanceName = setupData.step_create_data?.instance_name || '';
      
      // Se não encontrou em step_create_data, buscar diretamente da tabela de instâncias
      if (!instanceName && setupData.instance_id) {
        const { data: instance } = await supabase
          .from('mod_comercial_atendimento_whatsapp_instances')
          .select('instance_name')
          .eq('id', setupData.instance_id)
          .single();
        
        if (instance?.instance_name) {
          instanceName = instance.instance_name;
          console.warn('[StepConnectInstance] ⚠️ instance_name não encontrado em step_create_data, buscado da tabela:', instanceName);
        }
      }
      
      if (!instanceName) {
        throw new Error('Nome da instância não encontrado. Complete a etapa de criação primeiro.');
      }

      // Verificar status da conexão
      const result = await executeSetupStep(
        setupData.id,
        'connect',
        n8nConfig.config_data.webhookUrl,
        {
          instance_id: setupData.instance_id,
          instance_name: instanceName, // Convertido para ev_instance_name no serviço
          hub_company_id: companyId, // ✅ Usar hub_company_id
          data: {
            action_type: 'instance_connect',
          },
        },
        userId,
        n8nConfig.config_data.apiKey
      );

      if (result.success) {
        // Verificar se está conectado
        const status = result.data?.status || result.data?.ev_status;
        const isConnected = status === 'open' || status === 'connected';
        
        if (isConnected) {
          // Conectado com sucesso
          setConnectionStatus('connected');
          if (result.data?.phoneNumber || result.data?.phone_number) {
            setPhoneNumber(result.data.phoneNumber || result.data.phone_number);
          }
          toast({
            title: 'Conectado!',
            description: 'WhatsApp conectado com sucesso!',
          });
          onComplete();
        } else {
          // Não conectado - verificar se há QR code para exibir
          // Pode vir em diferentes formatos: qr_code, qrcode, qrCode
          const qrCodeFromResponse = 
            result.data?.qr_code || 
            result.data?.qrcode || 
            result.data?.qrCode ||
            result.data?.qrcode?.base64;
          
          if (qrCodeFromResponse) {
            const normalizedQr = normalizeQrCode(qrCodeFromResponse);
            if (normalizedQr) {
              // Atualizar QR code (pode ser novo ou o mesmo)
              const isNewQr = normalizedQr !== qrCode;
              setQrCode(normalizedQr);
              setConnectionStatus('qr');
              setImageError(false);
              
              if (isNewQr) {
                toast({
                  title: 'QR Code atualizado',
                  description: 'Um novo QR Code foi gerado. Escaneie novamente.',
                });
              } else {
                toast({
                  title: 'Aguardando conexão',
                  description: 'QR Code ainda válido. Escaneie com seu WhatsApp.',
                });
              }
            } else {
              console.warn('[StepConnectInstance] ⚠️ QR code retornado mas formato inválido');
              toast({
                title: 'Aviso',
                description: 'QR Code recebido em formato inválido. Tente gerar um novo.',
                variant: 'destructive',
              });
            }
          } else {
            // Sem QR code e não conectado - manter estado atual
            toast({
              title: 'Aguardando conexão',
              description: 'Ainda não conectado. Continue aguardando ou escaneie o QR Code.',
            });
          }
        }
      } else {
        // Erro na resposta
        toast({
          title: 'Erro ao verificar status',
          description: result.error || 'Erro desconhecido',
          variant: 'destructive',
        });
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
      toast({
        title: 'Erro ao verificar status',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsChecking(false);
    }
  };

  const isCompleted = setupData.step_connect_status === 'completed';
  const canProceed = setupData.step_create_status === 'completed';

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Conectar Instância</h3>
        <p className="text-sm text-muted-foreground">
          Gere um QR Code e escaneie com seu WhatsApp para conectar a instância.
        </p>
      </div>

      {!canProceed && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Complete a etapa "Criar Instância" primeiro.
          </AlertDescription>
        </Alert>
      )}

      {isCompleted && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            Instância conectada com sucesso!
            {phoneNumber && ` Número: ${phoneNumber}`}
          </AlertDescription>
        </Alert>
      )}

      {connectionStatus === 'connected' && phoneNumber && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <CheckCircle className="h-6 w-6 text-green-600" />
              <div>
                <p className="font-semibold">WhatsApp Conectado</p>
                <p className="text-sm text-muted-foreground">Número: {phoneNumber}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {qrCode && connectionStatus === 'qr' && (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Smartphone className="h-5 w-5" />
                <h4 className="font-semibold">Escaneie o QR Code</h4>
              </div>
              <div className="flex justify-center items-center">
                <div className="border-2 border-gray-300 rounded-lg p-4 bg-white shadow-sm">
                  {imageError ? (
                    <div className="w-full h-auto max-w-[280px] max-h-[280px] min-w-[200px] min-h-[200px] flex items-center justify-center bg-gray-100 rounded">
                      <div className="text-center p-4">
                        <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">Erro ao carregar QR Code</p>
                        <Button
                          onClick={handleGenerateQR}
                          variant="outline"
                          size="sm"
                          className="mt-2"
                        >
                          <RefreshCw className="h-4 w-4 mr-2" />
                          Gerar Novamente
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <img 
                      src={qrCode} 
                      alt="QR Code WhatsApp" 
                      className="w-full h-auto max-w-[280px] max-h-[280px] object-contain"
                      style={{ minWidth: '200px', minHeight: '200px' }}
                      onError={() => {
                        console.error('[StepConnectInstance] ❌ Erro ao carregar imagem QR Code:', {
                          src: qrCode?.substring(0, 100) + '...',
                          hasPrefix: qrCode?.startsWith('data:image/'),
                          length: qrCode?.length
                        });
                        setImageError(true);
                      }}
                      onLoad={() => {
                        console.log('[StepConnectInstance] ✅ Imagem QR Code carregada com sucesso');
                        setImageError(false);
                      }}
                    />
                  )}
                </div>
              </div>
              <div className="text-sm text-muted-foreground space-y-1">
                <p>1. Abra o WhatsApp no seu celular</p>
                <p>2. Vá em Configurações → Aparelhos conectados</p>
                <p>3. Toque em "Conectar um aparelho"</p>
                <p>4. Escaneie este QR Code</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex gap-2">
        {!qrCode && !isCompleted && (
          <Button
            onClick={handleGenerateQR}
            disabled={!canProceed || isGenerating}
            className="flex-1"
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Gerando...
              </>
            ) : (
              <>
                <QrCode className="mr-2 h-4 w-4" />
                Gerar QR Code
              </>
            )}
          </Button>
        )}

        {qrCode && connectionStatus === 'qr' && !isCompleted && (
          <Button
            onClick={handleCheckStatus}
            disabled={isChecking}
            className="flex-1"
          >
            {isChecking ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Verificando...
              </>
            ) : (
              <>
                <RefreshCw className="mr-2 h-4 w-4" />
                Verificar Status
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
};

