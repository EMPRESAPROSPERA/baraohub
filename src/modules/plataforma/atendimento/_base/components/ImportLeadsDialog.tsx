/**
 * Dialog para importar leads via planilha Excel
 */

import { useState, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { useImportLeads, generateLeadsTemplate } from '../hooks/useImportLeads';
import { Loader2, Upload, Download, AlertCircle, CheckCircle2, X } from 'lucide-react';

interface ImportLeadsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ImportLeadsDialog: React.FC<ImportLeadsDialogProps> = ({
  open,
  onOpenChange,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importResult, setImportResult] = useState<{
    success: number;
    errors: number;
    errorDetails: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const importLeads = useImportLeads();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validar extensão
      const validExtensions = ['.xlsx', '.xls', '.csv'];
      const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
      
      if (!validExtensions.includes(fileExtension)) {
        alert('Por favor, selecione um arquivo Excel (.xlsx, .xls) ou CSV');
        return;
      }

      setSelectedFile(file);
      setImportResult(null);
    }
  };

  const handleImport = async () => {
    if (!selectedFile) return;

    try {
      const result = await importLeads.mutateAsync(selectedFile);
      setImportResult(result);
      
      // Se importação foi bem-sucedida, limpar arquivo após 3 segundos
      if (result.errors === 0) {
        setTimeout(() => {
          setSelectedFile(null);
          setImportResult(null);
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
        }, 3000);
      }
    } catch (error) {
      // Erro já é tratado pelo hook
    }
  };

  const handleDownloadTemplate = () => {
    generateLeadsTemplate();
  };

  const handleClose = () => {
    setSelectedFile(null);
    setImportResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Importar Leads</DialogTitle>
          <DialogDescription>
            Importe leads em massa através de uma planilha Excel. Baixe o modelo para garantir o formato correto.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Botão para baixar modelo */}
          <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
            <div>
              <p className="font-medium text-sm">Modelo de Planilha</p>
              <p className="text-xs text-muted-foreground mt-1">
                Baixe o modelo com os campos obrigatórios e exemplos
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadTemplate}
            >
              <Download className="h-4 w-4 mr-2" />
              Baixar Modelo
            </Button>
          </div>

          {/* Upload de arquivo */}
          <div className="space-y-2">
            <Label htmlFor="file-upload">Selecionar Planilha</Label>
            <div className="flex items-center gap-2">
              <Input
                id="file-upload"
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileSelect}
                className="flex-1"
              />
              {selectedFile && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setSelectedFile(null);
                    if (fileInputRef.current) {
                      fileInputRef.current.value = '';
                    }
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
            {selectedFile && (
              <p className="text-sm text-muted-foreground">
                Arquivo selecionado: <span className="font-medium">{selectedFile.name}</span>
              </p>
            )}
          </div>

          {/* Resultado da importação */}
          {importResult && (
            <Alert variant={importResult.errors > 0 ? "default" : "default"}>
              <div className="flex items-start gap-2">
                {importResult.errors === 0 ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5" />
                )}
                <div className="flex-1">
                  <AlertDescription>
                    <div className="space-y-2">
                      <p className="font-medium">
                        {importResult.errors === 0
                          ? `✅ ${importResult.success} leads importados com sucesso!`
                          : `⚠️ ${importResult.success} leads importados. ${importResult.errors} erro(s) encontrado(s).`}
                      </p>
                      {importResult.errorDetails.length > 0 && (
                        <div className="mt-2 max-h-32 overflow-y-auto">
                          <p className="text-xs font-medium mb-1">Detalhes dos erros:</p>
                          <ul className="text-xs space-y-1 list-disc list-inside">
                            {importResult.errorDetails.slice(0, 5).map((detail, index) => (
                              <li key={index} className="text-muted-foreground">
                                {detail}
                              </li>
                            ))}
                            {importResult.errorDetails.length > 5 && (
                              <li className="text-muted-foreground">
                                ... e mais {importResult.errorDetails.length - 5} erro(s)
                              </li>
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  </AlertDescription>
                </div>
              </div>
            </Alert>
          )}

          {/* Instruções */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              <strong>Campos obrigatórios:</strong> Nome<br />
              <strong>Formatos aceitos:</strong> .xlsx, .xls, .csv<br />
              <strong>Status válidos:</strong> new, contacted, qualified, converted, lost
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={importLeads.isPending}
          >
            Fechar
          </Button>
          <Button
            type="button"
            onClick={handleImport}
            disabled={!selectedFile || importLeads.isPending}
          >
            {importLeads.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <Upload className="mr-2 h-4 w-4" />
            Importar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

