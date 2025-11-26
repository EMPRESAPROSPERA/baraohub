import React, { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';
import { Download, Upload, FileSpreadsheet, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { useExcelExport } from '@/modules/crm/comercial/crm/hooks/useExcelExport';
import { useExcelUploadNegocios } from '@/modules/crm/comercial/crm/hooks/useExcelUploadNegocios';
import { useOptimizedImportNegocios } from '@/modules/crm/comercial/crm/hooks/useOptimizedImportNegocios';
import { useQueryClient } from '@tanstack/react-query';

interface ExcelUploadDownloadProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedFunnelId: string | null;
}

export function ExcelUploadDownload({ 
  open, 
  onOpenChange, 
  selectedFunnelId 
}: ExcelUploadDownloadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStep, setImportStep] = useState<'upload' | 'preview' | 'importing' | 'complete'>('upload');
  const [importResult, setImportResult] = useState<{ success: number; errors: number; duplicates: number } | null>(null);
  
  const queryClient = useQueryClient();
  const { exportModelSheet, isExporting } = useExcelExport(selectedFunnelId || undefined);
  const { processExcelFile, isProcessing, processedData, clearProcessedData } = useExcelUploadNegocios();
  const { importNegocios, isImporting } = useOptimizedImportNegocios();

  const handleDownloadModel = async () => {
    if (!selectedFunnelId) return;
    try {
      await exportModelSheet();
    } catch (error) {
      console.error('Erro ao baixar modelo:', error);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleFileUpload = async (file: File) => {
    try {
      await processExcelFile(file);
      setImportStep('preview');
    } catch (error) {
      console.error('Erro ao processar arquivo:', error);
    }
  };

  const handleImport = async () => {
    if (!selectedFunnelId || processedData.length === 0) return;
    
    try {
      setImportStep('importing');
      const result = await importNegocios(processedData, selectedFunnelId);
      setImportResult(result);
      setImportStep('complete');
      
      // Invalidar queries para atualizar a lista
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
      queryClient.invalidateQueries({ queryKey: ['funnel-with-negocios-stages'] });
    } catch (error) {
      console.error('Erro ao importar:', error);
      setImportStep('preview');
    }
  };

  const handleClose = () => {
    setImportStep('upload');
    setImportResult(null);
    clearProcessedData();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onOpenChange(false);
  };

  const isDisabled = !selectedFunnelId;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Importação Otimizada de Negócios</DialogTitle>
          <DialogDescription>
            {isDisabled 
              ? 'Selecione um funil antes de importar ou exportar negócios'
              : 'Baixe o modelo, preencha com seus dados e faça upload para importar em lote'
            }
          </DialogDescription>
        </DialogHeader>

        {isDisabled ? (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Por favor, selecione um funil no cabeçalho do Kanban antes de usar esta funcionalidade.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-6">
            {/* Passo 1: Download do Modelo */}
            <div className="space-y-3">
              <h3 className="font-semibold text-sm">1. Baixar Modelo Excel</h3>
              <p className="text-sm text-muted-foreground">
                Baixe o modelo com as colunas corretas e exemplos de preenchimento
              </p>
              <Button 
                onClick={handleDownloadModel}
                disabled={isExporting}
                variant="outline"
                className="w-full"
              >
                <Download className="mr-2 h-4 w-4" />
                {isExporting ? 'Gerando modelo...' : 'Baixar Modelo Excel'}
              </Button>
            </div>

            {/* Passo 2: Upload e Import */}
            {importStep === 'upload' && (
              <div className="space-y-3">
                <h3 className="font-semibold text-sm">2. Fazer Upload do Arquivo Preenchido</h3>
                <p className="text-sm text-muted-foreground">
                  Selecione o arquivo Excel preenchido com os dados dos negócios
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <Button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isProcessing}
                  variant="default"
                  className="w-full"
                >
                  <Upload className="mr-2 h-4 w-4" />
                  {isProcessing ? 'Processando...' : 'Selecionar Arquivo Excel'}
                </Button>
              </div>
            )}

            {/* Preview dos Dados */}
            {importStep === 'preview' && processedData.length > 0 && (
              <div className="space-y-3">
                <Alert>
                  <FileSpreadsheet className="h-4 w-4" />
                  <AlertDescription>
                    <strong>{processedData.length} negócios</strong> encontrados no arquivo.
                    Revise e confirme a importação.
                  </AlertDescription>
                </Alert>
                
                <div className="max-h-48 overflow-y-auto border rounded-lg p-3 space-y-2">
                  {processedData.slice(0, 5).map((negocio, index) => (
                    <div key={index} className="text-sm border-b pb-2">
                      <div className="font-medium">{negocio.NOME_CLIENTE}</div>
                      <div className="text-muted-foreground text-xs">
                        {negocio.TELEFONE} • R$ {negocio.VALOR?.toFixed(2) || '0.00'} • {negocio.ETAPA}
                      </div>
                    </div>
                  ))}
                  {processedData.length > 5 && (
                    <div className="text-xs text-muted-foreground text-center pt-2">
                      ... e mais {processedData.length - 5} negócios
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button 
                    onClick={handleImport}
                    disabled={isImporting}
                    className="flex-1"
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    {isImporting ? 'Importando...' : 'Confirmar Importação'}
                  </Button>
                  <Button 
                    onClick={() => {
                      setImportStep('upload');
                      clearProcessedData();
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    variant="outline"
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            )}

            {/* Importando */}
            {importStep === 'importing' && (
              <Alert>
                <FileSpreadsheet className="h-4 w-4 animate-pulse" />
                <AlertDescription>
                  Importando negócios... Por favor, aguarde.
                </AlertDescription>
              </Alert>
            )}

            {/* Resultado da Importação */}
            {importStep === 'complete' && importResult && (
              <div className="space-y-3">
                <Alert>
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <AlertDescription>
                    <div className="font-semibold">Importação concluída!</div>
                    <div className="text-sm mt-2 space-y-1">
                      <div>✅ {importResult.success} negócios importados com sucesso</div>
                      {importResult.duplicates > 0 && (
                        <div>⚠️ {importResult.duplicates} duplicatas evitadas</div>
                      )}
                      {importResult.errors > 0 && (
                        <div className="text-destructive">❌ {importResult.errors} erros durante a importação</div>
                      )}
                    </div>
                  </AlertDescription>
                </Alert>
                <Button onClick={handleClose} className="w-full">
                  Fechar
                </Button>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
