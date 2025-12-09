/**
 * Etapa 3: Configurar Settings
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/core/ui/library/button';
import { Label } from '@/core/ui/library/label';
import { Switch } from '@/core/ui/library/switch';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Loader2, CheckCircle, AlertCircle, Settings } from 'lucide-react';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { supabase } from '@/integrations/supabase/client';
import { executeSetupStep } from '../../services/n8nSetupService';
import type { SetupData } from '../EvolutionN8nSetup';

interface StepConfigureSettingsProps {
  setupData: SetupData;
  onComplete: () => void;
}

export const StepConfigureSettings: React.FC<StepConfigureSettingsProps> = ({
  setupData,
  onComplete,
}) => {
  const { toast } = useToast();
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;
  
  const [settings, setSettings] = useState({
    rejectCall: false,
    groupsIgnore: false,
    alwaysOnline: false,
    readMessages: false,
    syncFullHistory: true,
    readStatus: false,
  });
  const [isSaving, setIsSaving] = useState(false);

  // Carregar settings salvos
  useEffect(() => {
    if (setupData.step_settings_data?.settings_applied) {
      setSettings(setupData.step_settings_data.settings_applied);
    } else if (setupData.step_create_data?.ev_settings) {
      setSettings(setupData.step_create_data.ev_settings);
    }
  }, [setupData]);

  const handleSave = async () => {
    if (!companyId || !setupData.instance_id) {
      toast({
        title: 'Erro',
        description: 'Complete as etapas anteriores primeiro.',
        variant: 'destructive',
      });
      return;
    }

    setIsSaving(true);

    try {
      const userId = (await supabase.auth.getUser()).data.user?.id;
      if (!userId) throw new Error('Usuário não autenticado');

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

      const result = await executeSetupStep(
        setupData.id,
        'settings',
        n8nConfig.config_data.webhookUrl,
        {
          instance_id: setupData.instance_id,
          instance_name: instanceName,
          hub_company_id: companyId, // ✅ Usar hub_company_id
          data: {
            settings: settings,
          },
        },
        userId,
        n8nConfig.config_data.apiKey
      );

      if (result.success) {
        toast({
          title: 'Settings configurados!',
          description: 'As configurações foram aplicadas com sucesso.',
        });
        onComplete();
      } else {
        throw new Error(result.error || 'Erro ao configurar settings');
      }
    } catch (error: any) {
      toast({
        title: 'Erro',
        description: error.message || 'Erro desconhecido',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const isCompleted = setupData.step_settings_status === 'completed';
  const canProceed = setupData.step_connect_status === 'completed';

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Configurar Settings</h3>
        <p className="text-sm text-muted-foreground">
          Configure as opções de comportamento da instância WhatsApp.
        </p>
      </div>

      {!canProceed && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Complete a etapa "Conectar Instância" primeiro.</AlertDescription>
        </Alert>
      )}

      {isCompleted && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>Settings configurados com sucesso!</AlertDescription>
        </Alert>
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>Rejeitar Chamadas</Label>
            <p className="text-xs text-muted-foreground">Rejeita automaticamente chamadas de voz/vídeo</p>
          </div>
          <Switch
            checked={settings.rejectCall}
            onCheckedChange={(checked) => setSettings({ ...settings, rejectCall: checked })}
            disabled={isCompleted || !canProceed}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>Ignorar Grupos</Label>
            <p className="text-xs text-muted-foreground">Ignora mensagens de grupos</p>
          </div>
          <Switch
            checked={settings.groupsIgnore}
            onCheckedChange={(checked) => setSettings({ ...settings, groupsIgnore: checked })}
            disabled={isCompleted || !canProceed}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>Sempre Online</Label>
            <p className="text-xs text-muted-foreground">Mantém status sempre online</p>
          </div>
          <Switch
            checked={settings.alwaysOnline}
            onCheckedChange={(checked) => setSettings({ ...settings, alwaysOnline: checked })}
            disabled={isCompleted || !canProceed}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>Ler Mensagens</Label>
            <p className="text-xs text-muted-foreground">Marca mensagens como lidas automaticamente</p>
          </div>
          <Switch
            checked={settings.readMessages}
            onCheckedChange={(checked) => setSettings({ ...settings, readMessages: checked })}
            disabled={isCompleted || !canProceed}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>Sincronizar Histórico Completo</Label>
            <p className="text-xs text-muted-foreground">Importa todo o histórico de mensagens</p>
          </div>
          <Switch
            checked={settings.syncFullHistory}
            onCheckedChange={(checked) => setSettings({ ...settings, syncFullHistory: checked })}
            disabled={isCompleted || !canProceed}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>Ler Status</Label>
            <p className="text-xs text-muted-foreground">Marca status como visualizados</p>
          </div>
          <Switch
            checked={settings.readStatus}
            onCheckedChange={(checked) => setSettings({ ...settings, readStatus: checked })}
            disabled={isCompleted || !canProceed}
          />
        </div>

        <Button
          onClick={handleSave}
          disabled={isCompleted || !canProceed || isSaving}
          className="w-full"
        >
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Salvando...
            </>
          ) : isCompleted ? (
            <>
              <CheckCircle className="mr-2 h-4 w-4" />
              Configurado
            </>
          ) : (
            <>
              <Settings className="mr-2 h-4 w-4" />
              Salvar Settings
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

