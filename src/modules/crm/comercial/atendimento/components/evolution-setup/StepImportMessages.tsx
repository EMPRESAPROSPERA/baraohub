/**
 * Step 6: Importar Mensagens via N8N
 */

import React, { useState, useEffect } from 'react';
import { Button } from "@/core/ui/library/button";
import { Card, CardContent } from "@/core/ui/library/card";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Progress } from "@/core/ui/library/progress";
import { MessageSquare, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { executeSetupStep } from '@/modules/crm/comercial/atendimento/services/n8nSetupService';
import { saveMessagesInBatches, normalizeMessagesFromN8n } from '@/modules/crm/comercial/atendimento/services/messageImportService';
import { supabase } from '@/integrations/supabase/client';
import { getLovableConfig } from '@/modules/sistema/configs/lovable-loader';
import { getAllSupabaseCredentials } from '@/core/systems/database/helpers/getSupabaseCredentials';

interface StepImportMessagesProps {
  setupData: any;
  onRefresh: () => void;
  instanceId: string | null;
  onCompleted?: () => void;
}

const StepImportMessages: React.FC<StepImportMessagesProps> = ({
  setupData,
  onRefresh,
  instanceId,
  onCompleted,
}) => {
  console.log('🚀 [StepImportMessages] COMPONENTE MONTADO!', {
    setupData_id: setupData?.id,
    instanceId,
    step_messages_status: setupData?.step_messages_status,
  });
  
  const { data } = useCompanyScope();
  const userId = data?.userId;
  const { toast } = useToast();
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentMessages, setCurrentMessages] = useState(0);
  const [totalMessages, setTotalMessages] = useState(0);
  const [importStatus, setImportStatus] = useState<string>('');

  // Subscrição Realtime para atualizar progresso em tempo real
  useEffect(() => {
    if (!setupData?.id) return;

    const channel = supabase
      .channel(`n8n_setup_${setupData.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'mod_comercial_atendimento_whatsapp_n8n_setup',
          filter: `id=eq.${setupData.id}`,
        },
        (payload) => {
          const newData = payload.new as any;
          if (newData.step_messages_imported && newData.step_messages_total) {
            setCurrentMessages(newData.step_messages_imported);
            setTotalMessages(newData.step_messages_total);
            const calc = Math.round((newData.step_messages_imported / newData.step_messages_total) * 100);
            setProgress(calc);
            setImportStatus(newData.step_messages_status || '');
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [setupData?.id]);

  // Sincronizar com dados iniciais
  useEffect(() => {
    if (setupData?.step_messages_total && setupData?.step_messages_imported) {
      setCurrentMessages(setupData.step_messages_imported);
      setTotalMessages(setupData.step_messages_total);
      const calc = Math.round((setupData.step_messages_imported / setupData.step_messages_total) * 100);
      setProgress(calc);
      setImportStatus(setupData.step_messages_status || '');
    }
  }, [setupData]);

  const handleReimport = async () => {
    console.log('[StepImportMessages] 🔄 REIMPORTAR clicado!');
    
    // Resetar status e reimportar
    await supabase
      .from('mod_comercial_atendimento_whatsapp_n8n_setup')
      .update({
        step_messages_status: 'pending',
        step_messages_imported: 0,
        step_messages_total: 0,
        step_messages_error: null,
      })
      .eq('id', setupData.id);
    
    console.log('[StepImportMessages] ✓ Status resetado, chamando handleImport...');
    
    // Aguardar um momento para garantir que o estado foi atualizado
    setTimeout(() => {
      handleImport();
    }, 500);
  };

  const handleImport = async () => {
    console.log('[StepImportMessages] 📥 IMPORTAR clicado!', {
      instanceId,
      userId,
      setupData_id: setupData?.id,
    });
    
    if (!instanceId || !userId) {
      toast({
        title: 'Erro',
        description: 'Instância não selecionada.',
        variant: 'destructive',
      });
      return;
    }

    setIsImporting(true);
    setImportStatus('processing');
    
    try {
      // Marcar como processando no banco
      await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_setup')
        .update({
          step_messages_status: 'processing',
          step_messages_imported: 0,
          step_messages_total: 0,
        })
        .eq('id', setupData.id);

      toast({
        title: 'Buscando mensagens...',
        description: 'Aguarde enquanto buscamos suas mensagens do WhatsApp.',
      });

      // Obter TODAS as configurações do Supabase disponíveis usando helper
      const supabaseConfig = await getAllSupabaseCredentials();

      console.log('[StepImportMessages] 📦 Configurações Supabase preparadas:', {
        url: supabaseConfig.url,
        project_ref: supabaseConfig.project_ref,
        project_id: supabaseConfig.project_id,
        rest_url: supabaseConfig.rest_url,
        meta_url: supabaseConfig.meta_url,
        has_key: !!supabaseConfig.key,
        has_service_role: !!supabaseConfig.service_role_key,
        has_access_token: !!supabaseConfig.access_token,
        has_database_password: !!supabaseConfig.database_password,
      });

      // PAGINAÇÃO: Buscar todas as páginas do N8N
      let allMessages: any[] = [];
      let currentPage = 1;
      let totalPages = 1;
      let hasNextPage = true;

      while (hasNextPage) {
        toast({
          title: `Buscando página ${currentPage}...`,
          description: totalPages > 1 ? `Página ${currentPage} de ${totalPages}` : 'Carregando...',
        });

        // Chamar N8N com número da página e TODAS as configurações do Supabase
        const result = await executeSetupStep(
          setupData.id,
          'import_messages',
          setupData.n8n_webhook_url,
          {
            instance_id: instanceId,
            instance_name: setupData.step_create_data?.instance_name,
            company_id: setupData.company_id,
            data: {
              instance_name: setupData.step_create_data?.instance_name,
              company_id: setupData.company_id,
              import_media: true,
              page: currentPage, // Informar página atual
              // Adicionar TODAS as configurações do Supabase para o n8n salvar diretamente
              supabase: supabaseConfig,
            },
          },
          userId
        );

        if (!result.success) {
          throw new Error(result.error || `Falha ao buscar página ${currentPage}`);
        }

        // DEBUG: Ver o que o N8N retornou
        console.log('[StepImportMessages] Resposta N8N página', currentPage, ':', {
          success: result.success,
          has_data: !!result.data,
          data_is_array: Array.isArray(result.data),
          data_keys: result.data ? Object.keys(result.data) : [],
          messages_count: Array.isArray(result.data?.messages) ? result.data.messages.length : 0,
          first_item: result.data?.[0],
        });

        // Extrair mensagens - N8N pode retornar data como array direto OU data.messages
        let pageMessages: any[] = [];
        
        if (Array.isArray(result.data)) {
          // N8N retornou array direto: { success: true, data: [...] }
          console.log('[StepImportMessages] ✓ Formato: data é array direto com', result.data.length, 'mensagens');
          pageMessages = result.data;
        } else if (Array.isArray(result.data?.messages)) {
          // N8N retornou objeto: { success: true, data: { messages: [...], pagination: {...} } }
          console.log('[StepImportMessages] ✓ Formato: data.messages com', result.data.messages.length, 'mensagens');
          pageMessages = result.data.messages;
        } else {
          console.log('[StepImportMessages] ⚠️ Formato desconhecido:', result.data);
          pageMessages = [];
        }

        // Verificar paginação nos campos ev__page_* das mensagens (EVOLUTION)
        const firstMessage = pageMessages[0];
        if (firstMessage) {
          // Ler com prefixo ev_ (2 underscores: ev__page_)
          const pageCurrent = firstMessage.ev__page_current || currentPage;
          const pageTotal = firstMessage.ev__page_total || 1;
          const pageInfo = firstMessage.ev__page_info || '';
          
          console.log('[StepImportMessages] 📋 Info de paginação nas mensagens:', {
            ev__page_current: pageCurrent,
            ev__page_total: pageTotal,
            ev__page_info: pageInfo,
          });
          
          // Atualizar total de páginas
          if (pageTotal > totalPages) {
            totalPages = pageTotal;
            console.log('[StepImportMessages] ✓ Total de páginas atualizado:', totalPages);
          }
          
          // Determinar se tem próxima página
          hasNextPage = pageCurrent < pageTotal;
          console.log('[StepImportMessages] ✓ has_next_page calculado:', hasNextPage, `(${pageCurrent} < ${pageTotal})`);
        } else if (pageMessages.length > 0) {
          // Sem info de paginação - continuar
          hasNextPage = true;
          console.log('[StepImportMessages] ⚠️ SEM info ev__page_* - continuando');
        } else {
          hasNextPage = false;
          console.log('[StepImportMessages] ⚠️ Página vazia - fim');
        }

        // Adicionar mensagens desta página ao total
        if (pageMessages.length > 0) {
          allMessages = allMessages.concat(pageMessages);
          
          console.log('[StepImportMessages] ✓ Acumuladas:', allMessages.length, 'mensagens');
          
          const pageCurrent = firstMessage?.ev__page_current || currentPage;
          toast({
            title: `Página ${pageCurrent} de ${totalPages}`,
            description: `${allMessages.length} mensagens carregadas até agora...`,
          });
        } else {
          // Se não retornou nada, parar
          console.log('[StepImportMessages] 🛑 Página vazia - fim do loop');
          break;
        }

        console.log('[StepImportMessages] ➡️ Continuando para página', currentPage + 1);
        currentPage++;
      }

      // Verificar se temos mensagens
      if (allMessages.length === 0) {
        toast({
          title: 'Nenhuma mensagem encontrada',
          description: 'Não foram encontradas mensagens para importar.',
          variant: 'default',
        });
        
        await supabase
          .from('mod_comercial_atendimento_whatsapp_n8n_setup')
          .update({
            step_messages_status: 'completed',
            step_messages_total: 0,
            step_messages_imported: 0,
          })
          .eq('id', setupData.id);
        
        return;
      }

      toast({
        title: `${allMessages.length} mensagens encontradas!`,
        description: `${totalPages} página(s) carregada(s). Iniciando salvamento...`,
      });

      // Normalizar TODAS as mensagens
      const normalizedMessages = normalizeMessagesFromN8n(allMessages);

      // Salvar em lotes com callback de progresso
      const saveResult = await saveMessagesInBatches(
        normalizedMessages,
        instanceId,
        setupData.id,
        (progressData) => {
          setCurrentMessages(progressData.current);
          setTotalMessages(progressData.total);
          setProgress(progressData.percentage);
          setImportStatus(progressData.status);
        }
      );

      if (saveResult.success) {
        toast({
          title: 'Importação concluída!',
          description: `${normalizedMessages.length} mensagens foram importadas com sucesso.`,
        });
        onCompleted?.();
        onRefresh();
      } else {
        throw new Error(saveResult.error || 'Erro ao salvar mensagens');
      }
    } catch (error: any) {
      console.error('Error importing messages:', error);
      
      await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_setup')
        .update({
          step_messages_status: 'failed',
          step_messages_error: error.message,
        })
        .eq('id', setupData.id);
      
      toast({
        title: 'Erro ao importar mensagens',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const status = setupData?.step_messages_status || 'pending';
  const isCompleted = status === 'completed';
  const isProcessing = status === 'processing';
  const isFailed = status === 'failed';
  // Mensagens podem ser importadas independentemente dos contatos
  const canImport = true;
  
  console.log('[StepImportMessages] 🎨 RENDER:', {
    status,
    isCompleted,
    isProcessing,
    isFailed,
    canImport,
    isImporting,
    setupData_id: setupData?.id,
    instanceId,
  });

  return (
    <div className="space-y-4">
      {/* Mensagens de Status */}
      {isFailed && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Erro: {setupData.step_messages_error}
          </AlertDescription>
        </Alert>
      )}

      {/* Mensagens podem ser importadas independentemente */}

      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            {(isProcessing || isImporting || importStatus === 'processing') && (
              <div className="space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="font-medium">
                    {currentMessages >= totalMessages && totalMessages > 0 
                      ? '✅ Importação concluída!' 
                      : '📥 Importando mensagens...'}
                  </span>
                  <span className="font-bold text-lg">{progress}%</span>
                </div>
                <Progress value={progress} className="h-3" />
                <div className="flex justify-between items-center">
                  <p className="text-sm text-muted-foreground">
                    <span className="font-semibold">{currentMessages.toLocaleString()}</span> de{' '}
                    <span className="font-semibold">{totalMessages.toLocaleString()}</span> mensagens
                  </p>
                  {totalMessages > 0 && currentMessages < totalMessages && (
                    <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                  )}
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <Button
                onClick={handleImport}
                disabled={!canImport || isImporting || isCompleted || isProcessing}
                className="flex-1"
                size="lg"
              >
                {isImporting || isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Importando Mensagens...
                  </>
                ) : isCompleted ? (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Mensagens Importadas
                  </>
                ) : (
                  <>
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Importar Mensagens
                  </>
                )}
              </Button>
              
              {isCompleted && (
                <Button
                  onClick={handleReimport}
                  disabled={isImporting || isProcessing}
                  variant="outline"
                  size="lg"
                >
                  🔄 Reimportar
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <strong>Atenção:</strong> A importação de mensagens pode demorar bastante tempo (horas) dependendo do histórico. O processo roda em segundo plano.
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default StepImportMessages;

