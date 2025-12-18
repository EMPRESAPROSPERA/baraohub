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
      // Buscar configuração N8N da nova tabela company_n8n_integrations
      const { data: n8nConfig, error } = await supabase
        .from('company_n8n_integrations')
        .select('webhook_url')
        .eq('company_id', companyScope?.companyId)
        .maybeSingle();

      if (error) throw error;

      // Por enquanto, usar o webhook_url principal
      // TODO: Se necessário, adicionar suporte a webhooks por instância na nova tabela
      if (n8nConfig?.webhook_url) {
        setWebhookUrl(n8nConfig.webhook_url);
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
      // Buscar configuração N8N atual
      const { data: n8nConfig, error: fetchError } = await supabase
        .from('company_n8n_integrations')
        .select('id, webhook_url')
        .eq('company_id', companyScope.companyId)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (!n8nConfig) {
        toast.error('Configuração N8N não encontrada para esta empresa');
        return;
      }

      // Por enquanto, atualizar o webhook_url principal
      // TODO: Se necessário, adicionar suporte a webhooks por instância na nova tabela
      const { error: updateError } = await supabase
        .from('company_n8n_integrations')
        .update({
          webhook_url: webhookUrl.trim() || n8nConfig.webhook_url,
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
