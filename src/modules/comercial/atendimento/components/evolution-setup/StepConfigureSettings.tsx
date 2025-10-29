/**
 * Step 3: Configurar Settings da Instância via N8N
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Settings, Loader2, CheckCircle, AlertCircle, Edit2, Lock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useCompanyScope } from '@/hooks/useCompanyScope';
import { executeSetupStep } from '@/modules/comercial/atendimento/services/n8nSetupService';

interface StepConfigureSettingsProps {
  setupData: any;
  onRefresh: () => void;
  instanceId: string | null;
}

const StepConfigureSettings: React.FC<StepConfigureSettingsProps> = ({
  setupData,
  onRefresh,
  instanceId,
}) => {
  const { data } = useCompanyScope();
  const userId = data?.userId;
  const { toast } = useToast();

  const [isConfiguring, setIsConfiguring] = useState(false);
  const [isEditing, setIsEditing] = useState(false); // Estado para controlar se está editando
  const [settings, setSettings] = useState({
    reject_call: true,
    msg_call: 'Desculpe, não atendemos chamadas por aqui.',
    groups_ignore: true,
    always_online: true,
    read_messages: false,
    read_status: false,
    sync_full_history: true,
  });

  // Carregar settings salvos anteriormente
  useEffect(() => {
    if (setupData?.step_create_data?.ev_settings) {
      const savedSettings = setupData.step_create_data.ev_settings;
      setSettings({
        reject_call: savedSettings.rejectCall ?? true,
        msg_call: savedSettings.msgCall || 'Desculpe, não atendemos chamadas por aqui.',
        groups_ignore: savedSettings.groupsIgnore ?? true,
        always_online: savedSettings.alwaysOnline ?? true,
        read_messages: savedSettings.readMessages ?? false,
        read_status: savedSettings.readStatus ?? false,
        sync_full_history: savedSettings.syncFullHistory ?? true,
      });
    } else if (setupData?.step_settings_data?.settings_applied) {
      // Se já configurou settings na step 3, carregar deles
      const savedSettings = setupData.step_settings_data.settings_applied;
      setSettings({
        reject_call: savedSettings.rejectCall ?? true,
        msg_call: savedSettings.msgCall || 'Desculpe, não atendemos chamadas por aqui.',
        groups_ignore: savedSettings.groupsIgnore ?? true,
        always_online: savedSettings.alwaysOnline ?? true,
        read_messages: savedSettings.readMessages ?? false,
        read_status: savedSettings.readStatus ?? false,
        sync_full_history: savedSettings.syncFullHistory ?? true,
      });
    }
  }, [setupData]);

  const handleConfigure = async () => {
    if (!instanceId || !userId) {
      toast({
        title: 'Erro',
        description: 'Instância não selecionada.',
        variant: 'destructive',
      });
      return;
    }

    setIsConfiguring(true);
    try {
      // ev_instance_key será preenchido automaticamente pelo executeSetupStep a partir do step_create_data
      const result = await executeSetupStep(
        setupData.id,
        'settings',
        setupData.n8n_webhook_url,
        {
          instance_id: instanceId,
          instance_name: setupData.step_create_data?.instance_name,
          company_id: setupData.company_id,
          data: {
            instance_name: setupData.step_create_data?.instance_name,
            company_id: setupData.company_id,
            // ev_instance_key será preenchido automaticamente pelo executeSetupStep
            ev_settings: settings, // Campos da Evolution API com prefixo ev_
          },
        },
        userId
      );

      if (result.success) {
        toast({
          title: 'Configurações aplicadas!',
          description: 'As configurações da instância foram atualizadas.',
        });
        onRefresh();
      } else {
        toast({
          title: 'Erro ao configurar',
          description: result.error || 'Erro desconhecido.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error configuring settings:', error);
      toast({
        title: 'Erro',
        description: error.message || 'Erro ao configurar instância.',
        variant: 'destructive',
      });
    } finally {
      setIsConfiguring(false);
    }
  };

  const status = setupData?.step_settings_status || 'pending';
  const isCompleted = status === 'completed';
  const isFailed = status === 'failed';
  // Settings só precisa da etapa CREATE como pré-requisito
  const canConfigure = setupData?.step_create_status === 'completed';

  return (
    <div className="space-y-6">
      {isCompleted && (
        <Alert className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800 dark:text-green-200">
            Configurações aplicadas com sucesso!
          </AlertDescription>
        </Alert>
      )}

      {isFailed && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Erro: {setupData.step_settings_error}
          </AlertDescription>
        </Alert>
      )}

      {!canConfigure && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Complete a etapa "Criar Instância" antes de configurar settings.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="pt-6 space-y-4">
          {!isEditing ? (
            // Visualização Travada (Readonly)
            <div className="space-y-4">
              <div className="bg-muted/30 dark:bg-muted/20 p-4 rounded-lg border border-dashed">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium text-muted-foreground">
                      Configurações Padrão (Evolution API)
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2 border-b border-border/40">
                    <Label className="text-sm font-normal">Rejeitar chamadas</Label>
                    <Badge variant={settings.reject_call ? "default" : "outline"}>
                      {settings.reject_call ? 'Ativado' : 'Desativado'}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-border/40">
                    <Label className="text-sm font-normal">Ignorar grupos</Label>
                    <Badge variant={settings.groups_ignore ? "default" : "outline"}>
                      {settings.groups_ignore ? 'Ativado' : 'Desativado'}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-border/40">
                    <Label className="text-sm font-normal">Sempre online</Label>
                    <Badge variant={settings.always_online ? "default" : "outline"}>
                      {settings.always_online ? 'Ativado' : 'Desativado'}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-border/40">
                    <Label className="text-sm font-normal">Ler mensagens automaticamente</Label>
                    <Badge variant={settings.read_messages ? "default" : "outline"}>
                      {settings.read_messages ? 'Ativado' : 'Desativado'}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-border/40">
                    <Label className="text-sm font-normal">Ler status automaticamente</Label>
                    <Badge variant={settings.read_status ? "default" : "outline"}>
                      {settings.read_status ? 'Ativado' : 'Desativado'}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-border/40">
                    <Label className="text-sm font-normal">Sincronizar histórico completo</Label>
                    <Badge variant={settings.sync_full_history ? "default" : "outline"}>
                      {settings.sync_full_history ? 'Ativado' : 'Desativado'}
                    </Badge>
                  </div>

                  {settings.msg_call && (
                    <div className="py-2">
                      <Label className="text-sm font-normal mb-1 block">Mensagem de Chamada</Label>
                      <p className="text-sm text-muted-foreground">{settings.msg_call}</p>
                    </div>
                  )}
                </div>
              </div>

              <Button
                onClick={() => setIsEditing(true)}
                variant="outline"
                className="w-full"
                disabled={isCompleted || !canConfigure}
              >
                <Edit2 className="h-4 w-4 mr-2" />
                Você quer ajustar?
              </Button>

              {canConfigure && !isCompleted && (
                <Button
                  onClick={handleConfigure}
                  disabled={isConfiguring}
                  className="w-full"
                  size="lg"
                >
                  {isConfiguring ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Aplicando Configurações Padrão...
                    </>
                  ) : (
                    <>
                      <Settings className="h-4 w-4 mr-2" />
                      Aplicar Configurações Padrão
                    </>
                  )}
                </Button>
              )}
            </div>
          ) : (
            // Modo de Edição
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-4 border-b">
                <h3 className="text-sm font-medium">Ajustando Configurações</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsEditing(false)}
                >
                  Cancelar
                </Button>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="reject_call"
                  checked={settings.reject_call}
                  onCheckedChange={(checked) =>
                    setSettings(prev => ({ ...prev, reject_call: checked as boolean }))
                  }
                  disabled={isCompleted}
                />
                <Label htmlFor="reject_call">Rejeitar chamadas</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="groups_ignore"
                  checked={settings.groups_ignore}
                  onCheckedChange={(checked) =>
                    setSettings(prev => ({ ...prev, groups_ignore: checked as boolean }))
                  }
                  disabled={isCompleted}
                />
                <Label htmlFor="groups_ignore">Ignorar grupos</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="always_online"
                  checked={settings.always_online}
                  onCheckedChange={(checked) =>
                    setSettings(prev => ({ ...prev, always_online: checked as boolean }))
                  }
                  disabled={isCompleted}
                />
                <Label htmlFor="always_online">Sempre online</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="read_messages"
                  checked={settings.read_messages}
                  onCheckedChange={(checked) =>
                    setSettings(prev => ({ ...prev, read_messages: checked as boolean }))
                  }
                  disabled={isCompleted}
                />
                <Label htmlFor="read_messages">Ler mensagens automaticamente</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="read_status"
                  checked={settings.read_status}
                  onCheckedChange={(checked) =>
                    setSettings(prev => ({ ...prev, read_status: checked as boolean }))
                  }
                  disabled={isCompleted}
                />
                <Label htmlFor="read_status">Ler status automaticamente</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="sync_full_history"
                  checked={settings.sync_full_history}
                  onCheckedChange={(checked) =>
                    setSettings(prev => ({ ...prev, sync_full_history: checked as boolean }))
                  }
                  disabled={isCompleted}
                />
                <Label htmlFor="sync_full_history">Sincronizar histórico completo</Label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="msg_call">Mensagem de Chamada</Label>
                <Input
                  id="msg_call"
                  value={settings.msg_call}
                  onChange={(e) => setSettings(prev => ({ ...prev, msg_call: e.target.value }))}
                  placeholder="Mensagem quando uma chamada for rejeitada"
                  disabled={isCompleted}
                />
              </div>

              <Button
                onClick={handleConfigure}
                disabled={!canConfigure || isConfiguring || isCompleted}
                className="w-full mt-4"
                size="lg"
              >
                {isConfiguring ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Aplicando Configurações...
                  </>
                ) : (
                  <>
                    <Settings className="h-4 w-4 mr-2" />
                    Aplicar Configurações Ajustadas
                  </>
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default StepConfigureSettings;

