/**
 * Step 6: Importar Mensagens via N8N
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { MessageSquare, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useCompanyScope } from '@/hooks/useCompanyScope';
import { executeSetupStep } from '@/modules/comercial/atendimento/services/n8nSetupService';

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
  const { data } = useCompanyScope();
  const userId = data?.userId;
  const { toast } = useToast();
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [daysToImport, setDaysToImport] = useState(30);

  useEffect(() => {
    if (setupData?.step_messages_total && setupData?.step_messages_imported) {
      const calc = Math.round((setupData.step_messages_imported / setupData.step_messages_total) * 100);
      setProgress(calc);
    }
  }, [setupData]);

  const handleImport = async () => {
    if (!instanceId || !userId) {
      toast({
        title: 'Erro',
        description: 'Instância não selecionada.',
        variant: 'destructive',
      });
      return;
    }

    setIsImporting(true);
    try {
      // ev_instance_key será preenchido automaticamente pelo executeSetupStep a partir do step_create_data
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
            // ev_instance_key será preenchido automaticamente pelo executeSetupStep
            days: daysToImport,
            import_media: true,
          },
        },
        userId
      );

      if (result.success) {
        toast({
          title: 'Importação iniciada!',
          description: 'As mensagens estão sendo importadas.',
        });
        // Chamar callback de conclusão
        onCompleted?.();
        onRefresh();
      } else {
        toast({
          title: 'Erro ao importar mensagens',
          description: result.error || 'Erro desconhecido.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error importing messages:', error);
      toast({
        title: 'Erro',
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
  const canImport = setupData?.step_contacts_status === 'completed';

  return (
    <div className="space-y-6">
      {isCompleted && (
        <Alert className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800 dark:text-green-200">
            Mensagens importadas com sucesso!
            <br />
            <span className="text-sm">
              Total: {setupData.step_messages_imported} de {setupData.step_messages_total}
            </span>
          </AlertDescription>
        </Alert>
      )}

      {isFailed && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Erro: {setupData.step_messages_error}
          </AlertDescription>
        </Alert>
      )}

      {!canImport && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Complete a etapa "Contatos" antes de importar mensagens.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="days_import">Dias para Importar</Label>
              <Input
                id="days_import"
                type="number"
                value={daysToImport}
                onChange={(e) => setDaysToImport(parseInt(e.target.value) || 30)}
                min={1}
                max={365}
                disabled={isCompleted || isProcessing}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Quantidade de dias de histórico para importar (máximo 365)
              </p>
            </div>

            {(isProcessing || isImporting) && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Importando mensagens...</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} />
                <p className="text-xs text-muted-foreground text-center">
                  {setupData.step_messages_imported || 0} de {setupData.step_messages_total || 0} mensagens
                </p>
              </div>
            )}

            <Button
              onClick={handleImport}
              disabled={!canImport || isImporting || isCompleted || isProcessing}
              className="w-full"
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

