/**
 * Etapa 5: Importar Contatos
 */

import React, { useState, useEffect } from 'react';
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
  const [actualContactsCount, setActualContactsCount] = useState<number | null>(null);

  // ✅ Buscar o número real de contatos da instância atual
  useEffect(() => {
    const loadActualContactsCount = async () => {
      if (!companyId || !setupData.instance_id) {
        console.log('[StepImportContacts] ⚠️ Dados insuficientes:', { companyId, instance_id: setupData.instance_id });
        return;
      }

      try {
        console.log('[StepImportContacts] 🔍 DEBUG COMPLETO:', {
          setupData_id: setupData.id,
          setupData_instance_id: setupData.instance_id,
          setupData_hub_company_id: setupData.hub_company_id,
          companyId_from_scope: companyId,
          step_contacts_status: setupData.step_contacts_status,
          step_contacts_imported: setupData.step_contacts_imported,
          step_contacts_total: setupData.step_contacts_total,
          instance_name: setupData.step_create_data?.instance_name
        });

        console.log('[StepImportContacts] 🔍 Buscando contatos para instância:', {
          instance_id: setupData.instance_id,
          instance_name: setupData.step_create_data?.instance_name,
          setup_id: setupData.id
        });

        const { count, error } = await supabase
          .from('mod_comercial_atendimento_whatsapp_contacts')
          .select('*', { count: 'exact', head: true })
          .eq('instance_id', setupData.instance_id)
          .eq('hub_company_id', companyId);

        if (error) {
          console.error('[StepImportContacts] ❌ Erro ao contar contatos:', error);
          return;
        }

        const contactsCount = count || 0;
        setActualContactsCount(contactsCount);
        
        console.log('[StepImportContacts] ✅ Contatos encontrados:', {
          instance_id: setupData.instance_id,
          instance_name: setupData.step_create_data?.instance_name,
          contatos_reais: contactsCount,
          step_contacts_imported: setupData.step_contacts_imported,
          step_contacts_total: setupData.step_contacts_total,
          step_contacts_status: setupData.step_contacts_status
        });

        // ⚠️ ALERTA: Se há discrepância entre contatos reais e valores do setup
        if (setupData.step_contacts_imported && setupData.step_contacts_imported !== contactsCount) {
          console.warn('[StepImportContacts] ⚠️ DISCREPÂNCIA DETECTADA:', {
            instance_id: setupData.instance_id,
            contatos_reais: contactsCount,
            step_contacts_imported: setupData.step_contacts_imported,
            mensagem: 'Os contatos reais não correspondem aos valores do setup!'
          });
        }
      } catch (error) {
        console.error('[StepImportContacts] ❌ Erro ao buscar contatos:', error);
      }
    };

    loadActualContactsCount();
  }, [companyId, setupData.instance_id, setupData.id]);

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
        
        // ✅ Recarregar a contagem real de contatos após importação
        if (companyId && setupData.instance_id) {
          const { count } = await supabase
            .from('mod_comercial_atendimento_whatsapp_contacts')
            .select('*', { count: 'exact', head: true })
            .eq('instance_id', setupData.instance_id)
            .eq('hub_company_id', companyId);
          
          if (count !== null) {
            setActualContactsCount(count);
            console.log('[StepImportContacts] Contatos atualizados após importação:', count);
          }
        }
        
        toast({
          title: 'Contatos importados!',
          description: `${imported} de ${total} contatos importados com sucesso para esta instância.`,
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

  // ✅ Função para revalidar contatos manualmente
  const handleRevalidateContacts = async () => {
    if (!companyId || !setupData.instance_id) {
      toast({
        title: 'Erro',
        description: 'Dados insuficientes para revalidar contatos.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const { count, error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_contacts')
        .select('*', { count: 'exact', head: true })
        .eq('instance_id', setupData.instance_id)
        .eq('hub_company_id', companyId);

      if (error) throw error;

      setActualContactsCount(count || 0);
      
      console.log('[StepImportContacts] ✅ Contatos revalidados:', {
        instance_id: setupData.instance_id,
        instance_name: setupData.step_create_data?.instance_name,
        contatos_encontrados: count || 0
      });

      toast({
        title: 'Contatos revalidados',
        description: `${count || 0} contato(s) encontrado(s) para esta instância.`,
      });
    } catch (error: any) {
      console.error('[StepImportContacts] ❌ Erro ao revalidar contatos:', error);
      toast({
        title: 'Erro',
        description: error.message || 'Erro ao revalidar contatos',
        variant: 'destructive',
      });
    }
  };

  // ✅ Função para resetar status de importação
  const handleResetContactsStatus = async () => {
    if (!setupData.id) {
      toast({
        title: 'Erro',
        description: 'ID do setup não encontrado.',
        variant: 'destructive',
      });
      return;
    }

    try {
      console.log('[StepImportContacts] 🔄 Resetando status de importação:', {
        setup_id: setupData.id,
        instance_id: setupData.instance_id
      });

      const { error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_setup')
        .update({
          step_contacts_status: 'pending',
          step_contacts_imported: null,
          step_contacts_total: null,
          step_contacts_data: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', setupData.id);

      if (error) throw error;

      toast({
        title: 'Status resetado',
        description: 'O status de importação de contatos foi resetado com sucesso.',
      });

      // Recarregar dados do setup
      onComplete();
    } catch (error: any) {
      console.error('[StepImportContacts] ❌ Erro ao resetar status:', error);
      toast({
        title: 'Erro',
        description: error.message || 'Erro ao resetar status',
        variant: 'destructive',
      });
    }
  };

  // ✅ Validar conclusão: só considerar concluído se:
  // 1. O status do setup é 'completed' E
  // 2. Há contatos reais para esta instância E
  // 3. O número de contatos reais corresponde ao esperado (ou está próximo)
  const hasRealContacts = actualContactsCount !== null && actualContactsCount > 0;
  const setupStatusCompleted = setupData.step_contacts_status === 'completed';
  
  // ✅ Só considerar concluído se há contatos reais E o status está completo
  // Se não há contatos reais, não pode estar concluído mesmo que o status diga que está
  const isCompleted = setupStatusCompleted && hasRealContacts;
  
  // Pode prosseguir se create e connect estão completos (settings e webhooks não são obrigatórias)
  const canProceed = 
    setupData.step_create_status === 'completed' && 
    setupData.step_connect_status === 'completed';
  
  // ✅ Usar o número real de contatos da instância atual como fonte de verdade
  // Priorizar sempre os contatos reais do banco; só usar valores do setup se não houver contagem real ainda
  // Se actualContactsCount é 0, mostrar 0 (não usar valores do setup que podem ser de outra instância)
  const total = actualContactsCount !== null 
    ? actualContactsCount 
    : (progress.total > 0 ? progress.total : (setupData.step_contacts_total || 0));
  const imported = actualContactsCount !== null 
    ? actualContactsCount 
    : (progress.imported > 0 ? progress.imported : (setupData.step_contacts_imported || 0));
  const progressPercent = total > 0 ? (imported / total) * 100 : 0;

  // ⚠️ Debug: Log quando há inconsistência
  if (setupStatusCompleted && !hasRealContacts) {
    console.warn('[StepImportContacts] ⚠️ INCONSISTÊNCIA: Setup marcado como concluído mas não há contatos reais:', {
      instance_id: setupData.instance_id,
      instance_name: setupData.step_create_data?.instance_name,
      step_contacts_status: setupData.step_contacts_status,
      actualContactsCount,
      step_contacts_imported: setupData.step_contacts_imported
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Importar Contatos</h3>
        <p className="text-sm text-muted-foreground">
          Importe todos os contatos do WhatsApp para o sistema.
        </p>
        {setupData.instance_id && (
          <div className="text-xs text-muted-foreground mt-1 space-y-1">
            <p>
              Instância: <span className="font-mono font-semibold">{setupData.step_create_data?.instance_name || setupData.instance_id}</span>
            </p>
            {actualContactsCount !== null && (
              <p className="text-xs">
                Contatos reais no banco: <span className="font-semibold">{actualContactsCount}</span>
                {setupData.step_contacts_imported !== null && actualContactsCount !== setupData.step_contacts_imported && (
                  <span className="text-yellow-600 dark:text-yellow-400 ml-2">
                    (Setup diz: {setupData.step_contacts_imported})
                  </span>
                )}
              </p>
            )}
          </div>
        )}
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
            {imported > 0 ? `${imported} contato${imported !== 1 ? 's' : ''} importado${imported !== 1 ? 's' : ''} com sucesso para esta instância!` : 'Importação concluída!'}
          </AlertDescription>
        </Alert>
      )}

      {setupStatusCompleted && !hasRealContacts && (
        <div className="space-y-2">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Atenção:</strong> O setup está marcado como concluído, mas não há contatos importados para esta instância. 
              Clique em "Importar Contatos" para realizar a importação ou use o botão "Resetar Status" abaixo.
            </AlertDescription>
          </Alert>
          <div className="flex gap-2">
            <Button
              variant="destructive"
              size="sm"
              onClick={handleResetContactsStatus}
            >
              <AlertCircle className="mr-2 h-4 w-4" />
              Resetar Status de Importação
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRevalidateContacts}
            >
              Revalidar Contatos
            </Button>
          </div>
        </div>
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

      <div className="space-y-2">
        <Button
          onClick={handleImport}
          disabled={(isCompleted && hasRealContacts) || !canProceed || isImporting}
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
        
        {/* Botão de revalidação sempre disponível para diagnóstico */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleRevalidateContacts}
          className="w-full"
        >
          🔄 Revalidar Contagem de Contatos
        </Button>
      </div>
    </div>
  );
};

