
import React, { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Badge } from "@/core/ui/library/badge";
import { Progress } from "@/core/ui/library/progress";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Upload, Download, CheckCircle, AlertTriangle, XCircle, Building, Users } from 'lucide-react';
import { useExcelLeadImport } from '../hooks/useExcelLeadImport';
import { useLeadImport } from '../hooks/useLeadImport';
import { StageSuggestionModal } from '../components/shared/StageSuggestionModal';

interface LeadImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedFunnelId: string;
  onImportComplete?: () => void;
}

export const LeadImportModal = ({ 
  isOpen, 
  onClose, 
  selectedFunnelId, 
  onImportComplete 
}: LeadImportModalProps) => {
  const [importStep, setImportStep] = useState<'upload' | 'preview' | 'stage-mapping' | 'importing' | 'results'>('upload');
  const [showStageMappingModal, setShowStageMappingModal] = useState(false);
  const [importResults, setImportResults] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { 
    processExcelFile, 
    clearProcessedData, 
    exportExcelModel,
    resolveStageMappingIssues,
    isProcessing, 
    processedData, 
    validationErrors,
    stageMappingIssues,
    availableStages
  } = useExcelLeadImport(selectedFunnelId);
  
  const importLeads = useLeadImport();

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      await processExcelFile(file);
      
      if (validationErrors.length === 0) {
        if (stageMappingIssues.length > 0) {
          setShowStageMappingModal(true);
        } else {
          setImportStep('preview');
        }
      }
    } catch (error) {
      console.error('Erro ao processar arquivo:', error);
    }
  };

  const handleImportConfirm = async () => {
    if (processedData.length === 0 || !selectedFunnelId) return;

    setImportStep('importing');
    
    try {
      const result = await importLeads.mutateAsync({ 
        leads: processedData, 
        funnelId: selectedFunnelId 
      });
      
      setImportResults(result);
      setImportStep('results');
      
      // Só chamar onImportComplete se pelo menos alguns negócios foram criados
      if (result.negociosCreated > 0) {
        onImportComplete?.();
      }
    } catch (error) {
      console.error('Erro na importação:', error);
      setImportStep('preview'); // Voltar para preview em caso de erro
    }
  };

  const handleClose = () => {
    setImportStep('upload');
    setShowStageMappingModal(false);
    setImportResults(null);
    clearProcessedData();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClose();
  };

  const handleStageMappingResolved = (resolutions: Record<number, string | null>) => {
    resolveStageMappingIssues(resolutions);
    setShowStageMappingModal(false);
    setImportStep('preview');
  };

  const getImportProgress = () => {
    switch (importStep) {
      case 'upload': return 20;
      case 'stage-mapping': return 40;
      case 'preview': return 60;
      case 'importing': return 90;
      case 'results': return 100;
      default: return 0;
    }
  };

  const isDisabled = !selectedFunnelId || selectedFunnelId === 'all';

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="mp-glass-card max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-blue-600" />
            Importar Leads via Excel
            {selectedFunnelId && selectedFunnelId !== 'all' && (
              <Badge variant="outline" className="ml-2">
                Funil: {selectedFunnelId}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Barra de Progresso */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground dark:text-muted-foreground/80">
              <span>Progresso da Importação</span>
              <span>{getImportProgress()}%</span>
            </div>
            <Progress value={getImportProgress()} className="h-2" />
          </div>

          {isDisabled && (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Selecione um funil específico antes de importar leads. A opção "Todos os Funis" não é suportada para importação.
              </AlertDescription>
            </Alert>
          )}

          {/* Etapa 1: Upload */}
          {importStep === 'upload' && (
            <div className="space-y-4">
              <Alert>
                <Upload className="h-4 w-4" />
                <AlertDescription>
                  Selecione uma planilha Excel (.xlsx) com os dados dos leads. 
                  Máximo de 500 linhas por upload. As etapas serão validadas contra o funil selecionado.
                </AlertDescription>
              </Alert>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-800 mb-2">Colunas Obrigatórias:</h4>
                <div className="grid grid-cols-3 gap-2 text-sm text-blue-700">
                  <Badge variant="outline" className="justify-start">NOME_CLIENTE</Badge>
                  <Badge variant="outline" className="justify-start">TELEFONE</Badge>
                  <Badge variant="outline" className="justify-start">ETAPA</Badge>
                </div>
                <h4 className="font-medium text-blue-800 mt-3 mb-2">Colunas Opcionais:</h4>
                <div className="grid grid-cols-3 gap-2 text-sm text-blue-700">
                  <Badge variant="secondary" className="justify-start">EMAIL</Badge>
                  <Badge variant="secondary" className="justify-start">VALOR</Badge>
                  <Badge variant="secondary" className="justify-start">PRIORIDADE</Badge>
                  <Badge variant="secondary" className="justify-start">DATA_PREVISTA</Badge>
                  <Badge variant="secondary" className="justify-start">DESCRICAO</Badge>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={exportExcelModel}
                  className="mp-glass-button"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Baixar Modelo Excel
                </Button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileSelect}
                className="block w-full text-sm text-muted-foreground dark:text-muted-foreground/70 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                disabled={isProcessing || isDisabled}
              />

              {isProcessing && (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="mt-4 text-lg font-semibold text-blue-600">Processando planilha...</p>
                  <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">Validando dados e verificando etapas do funil</p>
                </div>
              )}

              {/* Mostrar erros de validação */}
              {validationErrors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <XCircle className="h-4 w-4 text-red-600" />
                    <h4 className="font-medium text-red-800">
                      {validationErrors.length} Erros de Validação Encontrados
                    </h4>
                  </div>
                  <ScrollArea className="max-h-32">
                    <div className="space-y-1">
                      {validationErrors.map((error, index) => (
                        <div key={index} className="text-sm text-red-700">
                          <strong>Linha {error.linha}:</strong> {error.campo} - {error.erro}
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                  <p className="text-sm text-red-600 mt-2">
                    Corrija os erros na planilha e faça o upload novamente.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Etapa 2: Preview */}
          {importStep === 'preview' && processedData.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Preview dos Leads</h3>
                <div className="flex gap-2">
                  <Badge variant="secondary" className="bg-green-100 text-green-800">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    {processedData.length} leads válidos
                  </Badge>
                </div>
              </div>

              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  Todos os leads foram validados e as etapas verificadas contra o funil selecionado. 
                  Etapas não encontradas foram automaticamente ajustadas para a primeira etapa do funil.
                </AlertDescription>
              </Alert>

              <ScrollArea className="max-h-96 border rounded-lg">
                <table className="w-full text-sm">
                  <thead className="bg-muted/30 dark:bg-muted/20 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-left">Cliente</th>
                      <th className="px-3 py-2 text-left">Telefone</th>
                      <th className="px-3 py-2 text-left">Email</th>
                      <th className="px-3 py-2 text-left">Valor</th>
                      <th className="px-3 py-2 text-left">Etapa</th>
                      <th className="px-3 py-2 text-left">Prioridade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {processedData.map((lead, index) => (
                      <tr key={index} className="border-b">
                        <td className="px-3 py-2 font-medium">{lead.NOME_CLIENTE}</td>
                        <td className="px-3 py-2">{lead.TELEFONE}</td>
                        <td className="px-3 py-2">{lead.EMAIL || '-'}</td>
                        <td className="px-3 py-2">R$ {lead.VALOR.toLocaleString('pt-BR')}</td>
                        <td className="px-3 py-2">
                          <Badge variant="outline">{lead.ETAPA}</Badge>
                        </td>
                        <td className="px-3 py-2">
                          <Badge variant="outline">{lead.PRIORIDADE}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ScrollArea>

              <div className="flex gap-2 justify-end pt-4 border-t">
                <Button variant="outline" onClick={handleClose}>
                  Cancelar
                </Button>
                <Button 
                  onClick={handleImportConfirm}
                  disabled={importLeads.isPending}
                  className="bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700"
                >
                  {importLeads.isPending ? 'Importando...' : `Importar ${processedData.length} Leads`}
                </Button>
              </div>
            </div>
          )}

          {/* Etapa 3: Importando */}
          {importStep === 'importing' && (
            <div className="text-center py-10">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-6 text-xl font-semibold text-blue-600">Importando Leads...</p>
              <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 mt-2">Criando companies e negócios no sistema</p>
              <div className="mt-4">
                <Badge className="bg-blue-100 text-blue-800">
                  {processedData.length} leads sendo processados
                </Badge>
              </div>
            </div>
          )}

          {/* Etapa 4: Resultados Detalhados */}
          {importStep === 'results' && importResults && (
            <div className="space-y-6">
              <div className="text-center">
                <h3 className="text-2xl font-bold text-green-600 mb-2">
                  Importação Finalizada!
                </h3>
              </div>

              {/* Resumo dos Resultados */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                  <Users className="h-8 w-8 text-green-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-green-600">
                    {importResults.negociosCreated}
                  </div>
                  <div className="text-sm text-green-700">Negócios Criados</div>
                </div>
                
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                  <Building className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-blue-600">
                    {importResults.companiesCreated}
                  </div>
                  <div className="text-sm text-blue-700">Companies Criadas</div>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
                  <Building className="h-8 w-8 text-yellow-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-yellow-600">
                    {importResults.companiesFound}
                  </div>
                  <div className="text-sm text-yellow-700">Companies Existentes</div>
                </div>

                <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
                  <XCircle className="h-8 w-8 text-red-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-red-600">
                    {importResults.errors}
                  </div>
                  <div className="text-sm text-red-700">Erros</div>
                </div>
              </div>

              {/* Alerta de Status */}
              {importResults.negociosCreated === 0 && importResults.errors > 0 && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Atenção:</strong> Nenhum negócio foi criado. Companies foram processadas, mas houve falhas na criação dos negócios. 
                    Verifique os erros detalhados abaixo.
                  </AlertDescription>
                </Alert>
              )}

              {importResults.negociosCreated > 0 && importResults.errors > 0 && (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Importação parcial:</strong> {importResults.negociosCreated} negócios criados com sucesso, 
                    mas {importResults.errors} leads falharam. Verifique os detalhes abaixo.
                  </AlertDescription>
                </Alert>
              )}

              {importResults.negociosCreated > 0 && importResults.errors === 0 && (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Sucesso total:</strong> Todos os {importResults.negociosCreated} negócios foram criados com sucesso!
                  </AlertDescription>
                </Alert>
              )}

              {/* Detalhes por Lead */}
              {importResults.details && importResults.details.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-semibold text-foreground dark:text-foreground">Detalhes por Lead:</h4>
                  <ScrollArea className="max-h-64 border rounded-lg">
                    <div className="p-4 space-y-2">
                      {importResults.details.map((detail: any, index: number) => (
                        <div key={index} className={`flex items-center justify-between p-3 rounded-lg border ${
                          detail.status === 'success' 
                            ? 'bg-green-50 border-green-200' 
                            : 'bg-red-50 border-red-200'
                        }`}>
                          <div className="flex items-center gap-3">
                            {detail.status === 'success' 
                              ? <CheckCircle className="h-4 w-4 text-green-600" />
                              : <XCircle className="h-4 w-4 text-red-600" />
                            }
                            <span className="font-medium">{detail.lead}</span>
                          </div>
                          <div className="text-right">
                            <div className="text-sm">{detail.message}</div>
                            <div className="flex gap-2 mt-1">
                              {detail.companyCreated && (
                                <Badge variant="secondary" className="text-xs">Company criada</Badge>
                              )}
                              {detail.negocioCreated && (
                                <Badge variant="secondary" className="text-xs">Negócio criado</Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}

              <div className="flex gap-2 justify-center pt-4 border-t">
                <Button onClick={handleClose} className="bg-blue-600 hover:bg-blue-700 text-white">
                  Fechar e Voltar ao CRM
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Modal de Sugestão de Etapas */}
        <StageSuggestionModal
          isOpen={showStageMappingModal}
          onClose={() => setShowStageMappingModal(false)}
          issues={stageMappingIssues}
          validStages={availableStages}
          onResolveIssue={(rowIndex, stage) => {
            // Implementar resolução individual se necessário
          }}
          onResolveAll={handleStageMappingResolved}
        />
      </DialogContent>
    </Dialog>
  );
};
