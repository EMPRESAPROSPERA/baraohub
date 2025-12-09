/**
 * Etapa 5: Importar Contatos
 */

import React, { useState } from 'react';
import { Button } from '@/core/ui/library/button';
import { Progress } from '@/core/ui/library/progress';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Loader2, CheckCircle, AlertCircle, Users, Download } from 'lucide-react';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { supabase } from '@/integrations/supabase/client';
import { executeSetupStep } from '../../services/n8nSetupService';
import type { SetupData } from '../EvolutionN8nSetup';

interface StepImportContactsProps {
  setupData: SetupData;
  onComplete: () => void;
}

export const StepImportContacts: React.FC<StepImportContactsProps> = ({
  setupData,
  onComplete,
}) => {
  const { toast } = useToast();
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;
  
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState({ total: 0, imported: 0 });

  const handleImport = async () => {
    // Verificar apenas se create e connect estão completos (settings e webhooks não são obrigatórias)
    const isCreateComplete = setupData.step_create_status === 'completed';
    const isConnectComplete = setupData.step_connect_status === 'completed';
    
    if (!companyId || !setupData.instance_id || !isCreateComplete || !isConnectComplete) {
      toast({
        title: 'Erro',
        description: 'Complete as etapas obrigatórias (Criar e Conectar) primeiro.',
        variant: 'destructive',
      });
      return;
    }

    setIsImporting(true);
    setProgress({ total: 0, imported: 0 });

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
        'import_contacts',
        n8nConfig.config_data.webhookUrl,
        {
          instance_id: setupData.instance_id,
          instance_name: instanceName,
          hub_company_id: companyId, // ✅ Usar hub_company_id
          data: {
            import_all: true,
          },
        },
        userId,
        n8nConfig.config_data.apiKey
      );

      if (result.success) {
        const total = result.data?.total || 0;
        const imported = result.data?.imported || 0;
        setProgress({ total, imported });
        
        toast({
          title: 'Contatos importados!',
          description: `${imported} de ${total} contatos importados com sucesso.`,
        });
        onComplete();
      } else {
        throw new Error(result.error || 'Erro ao importar contatos');
      }
    } catch (error: any) {
      toast({
        title: 'Erro',
        description: error.message || 'Erro desconhecido',
        variant: 'destructive',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const isCompleted = setupData.step_contacts_status === 'completed';
  // Pode prosseguir se create e connect estão completos (settings e webhooks não são obrigatórias)
  const canProceed = 
    setupData.step_create_status === 'completed' && 
    setupData.step_connect_status === 'completed';
  const total = setupData.step_contacts_total || progress.total;
  const imported = setupData.step_contacts_imported || progress.imported;
  const progressPercent = total > 0 ? (imported / total) * 100 : 0;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Importar Contatos</h3>
        <p className="text-sm text-muted-foreground">
          Importe todos os contatos do WhatsApp para o sistema.
        </p>
      </div>

      {!canProceed && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Complete as etapas obrigatórias (Criar e Conectar) primeiro.</AlertDescription>
        </Alert>
      )}

      {isCompleted && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            {imported > 0 ? `${imported} contatos importados com sucesso!` : 'Importação concluída!'}
          </AlertDescription>
        </Alert>
      )}

      {(total > 0 || isImporting) && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Progresso</span>
            <span className="font-semibold">{imported} de {total}</span>
          </div>
          <Progress value={progressPercent} className="h-2" />
        </div>
      )}

      <Button
        onClick={handleImport}
        disabled={isCompleted || !canProceed || isImporting}
        className="w-full"
      >
        {isImporting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Importando...
          </>
        ) : isCompleted ? (
          <>
            <CheckCircle className="mr-2 h-4 w-4" />
            Importação Concluída
          </>
        ) : (
          <>
            <Download className="mr-2 h-4 w-4" />
            Importar Contatos
          </>
        )}
      </Button>
    </div>
  );
};

