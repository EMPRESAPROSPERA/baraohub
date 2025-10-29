/**
 * Step 5: Importar Contatos via N8N
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Users, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useCompanyScope } from '@/hooks/useCompanyScope';
import { executeSetupStep } from '@/modules/comercial/atendimento/services/n8nSetupService';

interface StepImportContactsProps {
  setupData: any;
  onRefresh: () => void;
  instanceId: string | null;
}

const StepImportContacts: React.FC<StepImportContactsProps> = ({
  setupData,
  onRefresh,
  instanceId,
}) => {
  const { data } = useCompanyScope();
  const userId = data?.userId;
  const { toast } = useToast();
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [contactsList, setContactsList] = useState<any[]>([]);

  useEffect(() => {
    if (setupData?.step_contacts_total && setupData?.step_contacts_imported) {
      const calc = Math.round((setupData.step_contacts_imported / setupData.step_contacts_total) * 100);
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
      const result = await executeSetupStep(
        setupData.id,
        'find_contacts',
        setupData.n8n_webhook_url,
        {
          instance_id: instanceId,
          instance_name: setupData.step_create_data?.instance_name,
          company_id: setupData.company_id,
          data: {
            instance_name: setupData.step_create_data?.instance_name,
            company_id: setupData.company_id,
            action_type: 'find_contacts',
            import_all: true,
          },
        },
        userId
      );

      if (result.success && result.data) {
        const totalContacts = result.data.total || 0;
        const contacts = result.data.contacts || [];
        
        if (totalContacts > 0) {
          setContactsList(contacts);
        }
        
        toast({
          title: 'Contatos encontrados!',
          description: `${totalContacts} contatos foram encontrados.`,
        });
        onRefresh();
      } else {
        toast({
          title: 'Erro ao buscar contatos',
          description: result.error || 'Erro desconhecido.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error importing contacts:', error);
      toast({
        title: 'Erro',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const status = setupData?.step_contacts_status || 'pending';
  const isCompleted = status === 'completed';
  const isProcessing = status === 'processing';
  const isFailed = status === 'failed';
  const canImport = setupData?.step_connect_status === 'completed';

  return (
    <div className="space-y-6">
      {isCompleted && (
        <Alert className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800 dark:text-green-200">
            Contatos importados com sucesso!
            <br />
            <span className="text-sm">
              Total: {setupData.step_contacts_imported} de {setupData.step_contacts_total}
            </span>
          </AlertDescription>
        </Alert>
      )}

      {isFailed && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Erro: {setupData.step_contacts_error}
          </AlertDescription>
        </Alert>
      )}

      {!canImport && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Complete a etapa "Conectar" antes de importar contatos.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            {(isProcessing || isImporting) && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Importando contatos...</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} />
                <p className="text-xs text-muted-foreground text-center">
                  {setupData.step_contacts_imported || 0} de {setupData.step_contacts_total || 0} contatos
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
                  Importando Contatos...
                </>
              ) : isCompleted ? (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Contatos Importados
                </>
              ) : (
                <>
                  <Users className="h-4 w-4 mr-2" />
                  Importar Contatos
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {contactsList.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Contatos Encontrados</h3>
                <span className="text-sm text-muted-foreground">
                  {contactsList.length} contato(s)
                </span>
              </div>
              
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {contactsList.map((contact: any, index: number) => (
                  <div
                    key={index}
                    className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50"
                  >
                    {contact.ev_profilePicUrl ? (
                      <img
                        src={contact.ev_profilePicUrl}
                        alt={contact.ev_pushName || 'Sem nome'}
                        className="h-10 w-10 rounded-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                        <Users className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {contact.ev_pushName || 'Sem nome'}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {contact.ev_remoteJid?.replace('@s.whatsapp.net', '') || 'N/A'}
                      </p>
                    </div>
                    {contact.ev_isGroup && (
                      <span className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 px-2 py-1 rounded">
                        Grupo
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <strong>Nota:</strong> A importação pode levar alguns minutos dependendo da quantidade de contatos.
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default StepImportContacts;
