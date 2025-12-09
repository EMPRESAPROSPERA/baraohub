/**
 * Etapa 2: Conectar Instância (QR Code)
 * 
 * Gera QR Code e gerencia a conexão do WhatsApp
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/core/ui/library/button';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Card, CardContent } from '@/core/ui/library/card';
import { Loader2, CheckCircle, AlertCircle, QrCode, RefreshCw, Smartphone } from 'lucide-react';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { supabase } from '@/integrations/supabase/client';
import { executeSetupStep } from '../../services/n8nSetupService';
import type { SetupData } from '../EvolutionN8nSetup';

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

  // Carregar QR Code e status salvos
  useEffect(() => {
    if (setupData.step_connect_qr_code) {
      setQrCode(setupData.step_connect_qr_code);
    }
    if (setupData.step_connect_data?.status) {
      setConnectionStatus(setupData.step_connect_data.status);
    }
    if (setupData.step_connect_data?.phone_number) {
      setPhoneNumber(setupData.step_connect_data.phone_number);
    }
  }, [setupData]);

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

      const instanceName = setupData.step_create_data?.instance_name || '';

      // Executar etapa via N8N
      const result = await executeSetupStep(
        setupData.id,
        'connect',
        n8nConfig.config_data.webhookUrl,
        {
          instance_id: setupData.instance_id,
          instance_name: instanceName,
          hub_company_id: companyId, // ✅ Usar hub_company_id
          data: {
            action_type: 'generate_qr',
          },
        },
        userId,
        n8nConfig.config_data.apiKey
      );

      if (result.success && result.data?.qr_code) {
        setQrCode(result.data.qr_code);
        setConnectionStatus('qr');
        toast({
          title: 'QR Code gerado!',
          description: 'Escaneie o QR Code com seu WhatsApp.',
        });
      } else {
        throw new Error(result.error || 'Erro ao gerar QR Code');
      }
    } catch (error: any) {
      toast({
        title: 'Erro ao gerar QR Code',
        description: error.message || 'Erro desconhecido',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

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

      const instanceName = setupData.step_create_data?.instance_name || '';

      // Verificar status
      const result = await executeSetupStep(
        setupData.id,
        'connect',
        n8nConfig.config_data.webhookUrl,
        {
          instance_id: setupData.instance_id,
          instance_name: instanceName,
          hub_company_id: companyId, // ✅ Usar hub_company_id
          data: {
            action_type: 'check_status',
          },
        },
        userId,
        n8nConfig.config_data.apiKey
      );

      if (result.success) {
        if (result.data?.status === 'open' || result.data?.status === 'connected') {
          setConnectionStatus('connected');
          if (result.data?.phoneNumber) {
            setPhoneNumber(result.data.phoneNumber);
          }
          toast({
            title: 'Conectado!',
            description: 'WhatsApp conectado com sucesso!',
          });
          onComplete();
        } else if (result.data?.qr_code) {
          setQrCode(result.data.qr_code);
          setConnectionStatus('qr');
        }
      }
    } catch (error: any) {
      toast({
        title: 'Erro ao verificar status',
        description: error.message || 'Erro desconhecido',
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
              <div className="flex justify-center">
                <img 
                  src={qrCode} 
                  alt="QR Code WhatsApp" 
                  className="border-2 border-gray-300 rounded-lg p-2 bg-white max-w-xs"
                />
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

