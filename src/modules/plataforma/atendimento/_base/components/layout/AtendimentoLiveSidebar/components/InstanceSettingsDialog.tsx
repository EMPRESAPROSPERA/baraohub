import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

interface InstanceSettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  instanceId: string;
  instanceName: string;
}

export const InstanceSettingsDialog: React.FC<InstanceSettingsDialogProps> = ({
  isOpen,
  onClose,
  instanceId,
  instanceName,
}) => {
  const { data: companyScope } = useCompanyScope();
  const [webhookUrl, setWebhookUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Carregar configuração ao abrir
  useEffect(() => {
    if (isOpen && instanceId && companyScope?.companyId) {
      loadConfig();
    }
  }, [isOpen, instanceId, companyScope?.companyId]);

  const loadConfig = async () => {
    setIsLoading(true);
    try {
      const { data: n8nConfig, error } = await supabase
        .from('integration_configs')
        .select('config_data')
        .eq('company_id', companyScope?.companyId)
        .eq('integration_type', 'n8n')
        .eq('is_active', true)
        .maybeSingle();

      if (error) throw error;

      if (n8nConfig?.config_data?.sendMessageWebhooks?.[instanceId]) {
        setWebhookUrl(n8nConfig.config_data.sendMessageWebhooks[instanceId]);
      } else {
        setWebhookUrl('');
      }
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
      toast.error('Erro ao carregar configurações da instância');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!companyScope?.companyId) return;

    setIsSaving(true);
    try {
      // 1. Buscar config atual
      const { data: n8nConfig, error: fetchError } = await supabase
        .from('integration_configs')
        .select('*')
        .eq('company_id', companyScope.companyId)
        .eq('integration_type', 'n8n')
        .eq('is_active', true)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (!n8nConfig) {
        toast.error('Configuração N8N não encontrada para esta empresa');
        return;
      }

      // 2. Atualizar JSON (preservando outros dados)
      const currentConfigData = n8nConfig.config_data || {};
      const currentWebhooks = currentConfigData.sendMessageWebhooks || {};
      
      const updatedWebhooks = {
        ...currentWebhooks,
        [instanceId]: webhookUrl.trim() // Salvar ou atualizar URL
      };

      const updatedConfigData = {
        ...currentConfigData,
        sendMessageWebhooks: updatedWebhooks
      };

      // 3. Salvar no banco
      const { error: updateError } = await supabase
        .from('integration_configs')
        .update({
          config_data: updatedConfigData,
          updated_at: new Date().toISOString()
        })
        .eq('id', n8nConfig.id);

      if (updateError) throw updateError;

      toast.success('Configuração salva com sucesso!');
      onClose();
    } catch (error: any) {
      console.error('Erro ao salvar:', error);
      toast.error(`Erro ao salvar: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Configurações da Instância</DialogTitle>
          <DialogDescription>
            Configurações específicas para {instanceName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {isLoading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="webhook-url">Webhook de Envio (N8N)</Label>
              <Input
                id="webhook-url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://n8n.exemplo.com/webhook/..."
              />
              <p className="text-xs text-muted-foreground">
                URL do webhook N8N que será acionado ao enviar mensagens através desta instância.
                Se vazio, usará a configuração padrão.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={isSaving || isLoading}>
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Salvando
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Salvar
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
