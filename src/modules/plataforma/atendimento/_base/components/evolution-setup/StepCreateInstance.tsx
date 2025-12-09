/**
 * Etapa 1: Criar Instância
 * 
 * Permite criar uma nova instância WhatsApp na Evolution API
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Loader2, CheckCircle, AlertCircle, Plus, Database } from 'lucide-react';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { supabase } from '@/integrations/supabase/client';
import { executeSetupStep } from '../../services/n8nSetupService';
import type { SetupData } from '../EvolutionN8nSetup';

interface StepCreateInstanceProps {
  setupData: SetupData;
  onComplete: () => void;
}

export const StepCreateInstance: React.FC<StepCreateInstanceProps> = ({
  setupData,
  onComplete,
}) => {
  const { toast } = useToast();
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;
  
  const [instanceName, setInstanceName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [availableInstances, setAvailableInstances] = useState<Array<{ id: string; instance_name: string; status: string }>>([]);
  const [isLoadingInstances, setIsLoadingInstances] = useState(false);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string>('');

  // Carregar instâncias disponíveis do banco
  useEffect(() => {
    const loadAvailableInstances = async () => {
      if (!companyId) return;
      
      setIsLoadingInstances(true);
      try {
        const { data: instances, error } = await supabase
          .from('mod_comercial_atendimento_whatsapp_instances')
          .select('id, instance_name, status')
          .eq('hub_company_id', companyId)
          .eq('is_active', true)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('[StepCreateInstance] Erro ao carregar instâncias:', error);
          return;
        }

        setAvailableInstances(instances || []);
        console.log('[StepCreateInstance] ✅ Instâncias carregadas:', instances?.length || 0);
      } catch (error) {
        console.error('[StepCreateInstance] Erro ao carregar instâncias:', error);
      } finally {
        setIsLoadingInstances(false);
      }
    };

    loadAvailableInstances();
  }, [companyId]);

  // Carregar dados salvos se existirem
  useEffect(() => {
    if (setupData.step_create_data?.instance_name) {
      setInstanceName(setupData.step_create_data.instance_name);
    }
    if (setupData.step_create_status === 'completed') {
      setStatus('success');
    } else if (setupData.step_create_status === 'failed') {
      setStatus('error');
      setErrorMessage(setupData.step_create_error || 'Erro desconhecido');
    }
  }, [setupData]);

  // Quando selecionar uma instância, preencher o nome
  useEffect(() => {
    if (selectedInstanceId) {
      const selectedInstance = availableInstances.find(inst => inst.id === selectedInstanceId);
      if (selectedInstance) {
        setInstanceName(selectedInstance.instance_name);
      }
    }
  }, [selectedInstanceId, availableInstances]);

  const handleCreate = async () => {
    if (!instanceName.trim()) {
      toast({
        title: 'Erro',
        description: 'Digite um nome para a instância',
        variant: 'destructive',
      });
      return;
    }

    if (!companyId) {
      toast({
        title: 'Erro',
        description: 'Empresa não identificada',
        variant: 'destructive',
      });
      return;
    }

    setIsCreating(true);
    setStatus('idle');
    setErrorMessage('');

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
        throw new Error('Webhook N8N não configurado. Configure primeiro em Configurações > Integrações > N8N');
      }

      // Criar ou atualizar instância no banco
      let instanceId = setupData.instance_id;
      if (!instanceId) {
        const { data: newInstance, error: instanceError } = await supabase
          .from('mod_comercial_atendimento_whatsapp_instances')
          .insert({
            instance_name: instanceName.trim(),
            is_active: true,
            hub_company_id: companyId,
            status: 'disconnected',
          })
          .select('id')
          .single();

        if (instanceError) {
          throw new Error(`Erro ao criar instância: ${instanceError.message}`);
        }

        instanceId = newInstance.id;

        // Atualizar setup com instance_id
        await supabase
          .from('mod_comercial_atendimento_whatsapp_n8n_setup')
          .update({ instance_id: instanceId })
          .eq('id', setupData.id);
      } else {
        // Atualizar nome da instância se mudou
        await supabase
          .from('mod_comercial_atendimento_whatsapp_instances')
          .update({ instance_name: instanceName.trim() })
          .eq('id', instanceId);
      }

      // Executar etapa via N8N
      console.log('[StepCreateInstance] 🚀 Iniciando criação via N8N:', {
        setupId: setupData.id,
        instanceId,
        instanceName: instanceName.trim(),
        webhookUrl: n8nConfig.config_data.webhookUrl?.substring(0, 50) + '...',
        hasApiKey: !!n8nConfig.config_data.apiKey
      });

      const result = await executeSetupStep(
        setupData.id,
        'create',
        n8nConfig.config_data.webhookUrl,
        {
          instance_id: instanceId,
          instance_name: instanceName.trim(),
          hub_company_id: companyId, // ✅ Usar hub_company_id
          data: {
            instance_name: instanceName.trim(),
            hub_company_id: companyId, // ✅ Usar hub_company_id
          },
        },
        userId,
        n8nConfig.config_data.apiKey
      );

      console.log('[StepCreateInstance] 📥 Resultado do N8N:', {
        success: result.success,
        hasData: !!result.data,
        error: result.error,
        message: result.message
      });

      if (result.success) {
        setStatus('success');
        toast({
          title: 'Instância criada!',
          description: 'A instância foi criada com sucesso na Evolution API.',
        });
        onComplete();
      } else {
        const errorMsg = result.error || result.message || 'Erro ao criar instância';
        console.error('[StepCreateInstance] ❌ Erro na resposta do N8N:', errorMsg);
        throw new Error(errorMsg);
      }
    } catch (error: any) {
      console.error('[StepCreateInstance] ❌ Erro completo:', {
        message: error.message,
        stack: error.stack,
        name: error.name,
        cause: error.cause
      });
      
      setStatus('error');
      const errorMsg = error.message || 'Erro desconhecido ao criar instância';
      setErrorMessage(errorMsg);
      
      toast({
        title: 'Erro ao criar instância',
        description: errorMsg,
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  const isCompleted = setupData.step_create_status === 'completed';
  const isDisabled = isCompleted || isCreating;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Criar Nova Instância</h3>
        <p className="text-sm text-muted-foreground">
          Crie uma nova instância WhatsApp na Evolution API. Esta é a primeira etapa do processo de configuração.
        </p>
      </div>

      {status === 'success' && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            Instância criada com sucesso! Você pode prosseguir para a próxima etapa.
          </AlertDescription>
        </Alert>
      )}

      {status === 'error' && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {errorMessage || 'Erro ao criar instância. Tente novamente.'}
          </AlertDescription>
        </Alert>
      )}

      <div className="space-y-4">
        {availableInstances.length > 0 && (
          <div className="space-y-2">
            <Label htmlFor="select_instance">Ou selecione uma instância já importada:</Label>
            <Select
              value={selectedInstanceId || undefined}
              onValueChange={(value) => {
                setSelectedInstanceId(value);
              }}
              disabled={isDisabled}
            >
              <SelectTrigger id="select_instance">
                <SelectValue placeholder={isLoadingInstances ? "Carregando..." : "Selecione uma instância ou digite um novo nome..."} />
              </SelectTrigger>
              <SelectContent>
                {availableInstances.map((instance) => (
                  <SelectItem key={instance.id} value={instance.id}>
                    <div className="flex items-center gap-2">
                      <Database className="h-4 w-4 text-muted-foreground" />
                      <span>{instance.instance_name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({instance.status === 'connected' ? 'Conectada' : 'Desconectada'})
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Selecione uma instância já importada ou deixe em branco para criar uma nova.
            </p>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="instance_name">Nome da Instância *</Label>
          <Input
            id="instance_name"
            value={instanceName}
            onChange={(e) => {
              setInstanceName(e.target.value);
              // Limpar seleção se o usuário editar manualmente
              if (selectedInstanceId) {
                setSelectedInstanceId('');
              }
            }}
            placeholder="Ex: producao-2024"
            disabled={isDisabled}
            required
          />
          <p className="text-xs text-muted-foreground">
            {selectedInstanceId 
              ? 'Nome da instância selecionada. Você pode editar se necessário.'
              : 'O nome deve ser único e será usado para identificar a instância na Evolution API.'}
          </p>
        </div>

        <Button
          onClick={handleCreate}
          disabled={isDisabled || !instanceName.trim()}
          className="w-full"
        >
          {isCreating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Criando...
            </>
          ) : isCompleted ? (
            <>
              <CheckCircle className="mr-2 h-4 w-4" />
              Instância Criada
            </>
          ) : (
            <>
              <Plus className="mr-2 h-4 w-4" />
              Criar Instância
            </>
          )}
        </Button>
      </div>

      {isCompleted && setupData.step_create_data && (
        <div className="mt-6 p-4 bg-muted rounded-lg space-y-2 text-sm">
          <h4 className="font-semibold">Informações da Instância Criada:</h4>
          <div className="space-y-1">
            <p><strong>Nome:</strong> {setupData.step_create_data.instance_name}</p>
            {setupData.step_create_data.ev_instance_id && (
              <p><strong>ID (Evolution):</strong> {setupData.step_create_data.ev_instance_id}</p>
            )}
            {setupData.step_create_data.ev_hash && (
              <p><strong>Hash:</strong> {setupData.step_create_data.ev_hash.substring(0, 20)}...</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

