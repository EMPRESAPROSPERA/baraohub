
import React, { useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Badge } from "@/core/ui/library/badge";
import { usePostSaleImport } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSaleImport';
import { AlertCircle, CheckCircle, FileSpreadsheet, Upload, XCircle } from 'lucide-react';
import * as XLSX from 'xlsx';

interface PostSaleImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete?: () => void;
}

interface PostSaleImportData {
  'Contato principal': string;
  'Telefone': string;
  'Email comercial (contato)'?: string;
  'Produto': string;
  'Etapa do lead'?: string;
  'Lead usuário responsável'?: string;
  'Data Criada'?: string;
}

export const PostSaleImportModal = ({ isOpen, onClose, onImportComplete }: PostSaleImportModalProps) => {
  const [importStep, setImportStep] = useState<'upload' | 'preview' | 'importing' | 'results'>('upload');
  const [processedData, setProcessedData] = useState<PostSaleImportData[]>([]);
  const [importResult, setImportResult] = useState<unknown>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { mutateAsync: importClients, isPending: isImporting } = usePostSaleImport();

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      
      // Pegar a primeira aba
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      // Converter para JSON
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as unknown[][];
      
      if (jsonData.length < 2) {
        throw new Error('Planilha deve ter pelo menos 2 linhas (cabeçalho + dados)');
      }

      // Primeira linha são os cabeçalhos
      const headers = jsonData[0];
      const rows = jsonData.slice(1);

      // Mapear dados
      const mappedData: PostSaleImportData[] = rows
        .map(row => {
          const obj: unknown = {};
          headers.forEach((header, index) => {
            obj[header] = row[index] || '';
          });
          return obj;
        })
        .filter(item => item['Contato principal'] && item['Telefone']); // Filtrar linhas vazias

      console.log('📋 Dados processados da planilha:', mappedData);

      setProcessedData(mappedData);
      setImportStep('preview');
    } catch (error) {
      console.error('Erro ao processar planilha:', error);
      alert(`Erro ao processar planilha: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
    }
  };

  const handleImportConfirm = async () => {
    if (processedData.length === 0) return;

    setImportStep('importing');
    
    try {
      const result = await importClients(processedData);
      setImportResult(result);
      setImportStep('results');
      
      if (result.success > 0) {
        onImportComplete?.();
      }
    } catch (error) {
      console.error('Erro na importação:', error);
      setImportStep('preview');
    }
  };

  const handleClose = () => {
    setImportStep('upload');
    setProcessedData([]);
    setImportResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClose();
  };

  const renderUploadStep = () => (
    <div className="space-y-4">
      <Alert>
        <FileSpreadsheet className="h-4 w-4" />
        <AlertDescription>
          A planilha deve conter as colunas: <strong>Contato principal</strong>, <strong>Telefone</strong>, 
          <strong>Email comercial (contato)</strong>, <strong>Produto</strong>, <strong>Etapa do lead</strong>, 
          <strong>Lead usuário responsável</strong> e <strong>Data Criada</strong>.
        </AlertDescription>
      </Alert>

      <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
        <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <div className="space-y-2">
          <p className="text-lg font-medium">Selecione sua planilha Excel</p>
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/70">Formato .xlsx suportado</p>
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls"
          onChange={handleFileSelect}
          className="mt-4 block w-full text-sm text-muted-foreground dark:text-muted-foreground/70 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
        />
      </div>
    </div>
  );

  const renderPreviewStep = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Preview da Importação</h3>
        <Badge variant="outline">{processedData.length} clientes encontrados</Badge>
      </div>

      <div className="max-h-60 overflow-y-auto border rounded-lg">
        <table className="w-full text-sm">
          <thead className="bg-muted/30 dark:bg-muted/20">
            <tr>
              <th className="px-3 py-2 text-left">Nome</th>
              <th className="px-3 py-2 text-left">Telefone</th>
              <th className="px-3 py-2 text-left">Produto</th>
            </tr>
          </thead>
          <tbody>
            {processedData.slice(0, 10).map((client, index) => (
              <tr key={index} className="border-t">
                <td className="px-3 py-2">{client['Contato principal']}</td>
                <td className="px-3 py-2">{client['Telefone']}</td>
                <td className="px-3 py-2">{client['Produto'] || 'Não definido'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {processedData.length > 10 && (
          <div className="px-3 py-2 text-sm text-muted-foreground dark:text-muted-foreground/70 border-t">
            ... e mais {processedData.length - 10} clientes
          </div>
        )}
      </div>

      <div className="flex gap-2 justify-end">
        <Button variant="outline" onClick={handleClose}>
          Cancelar
        </Button>
        <Button onClick={handleImportConfirm} disabled={isImporting}>
          {isImporting ? 'Importando...' : 'Confirmar Importação'}
        </Button>
      </div>
    </div>
  );

  const renderImportingStep = () => (
    <div className="text-center py-8">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
      <p className="text-lg font-semibold">Importando clientes...</p>
      <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">Processando {processedData.length} registros</p>
    </div>
  );

  const renderResultsStep = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Resultado da Importação</h3>
      
      <div className="grid grid-cols-3 gap-4">
        <div className="text-center p-4 bg-green-50 rounded-lg">
          <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-green-600">{importResult?.success || 0}</div>
          <div className="text-sm text-green-600">Importados</div>
        </div>
        
        <div className="text-center p-4 bg-yellow-50 rounded-lg">
          <AlertCircle className="h-8 w-8 text-yellow-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-yellow-600">{importResult?.duplicates || 0}</div>
          <div className="text-sm text-yellow-600">Duplicatas</div>
        </div>
        
        <div className="text-center p-4 bg-red-50 rounded-lg">
          <XCircle className="h-8 w-8 text-red-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-red-600">{importResult?.errors || 0}</div>
          <div className="text-sm text-red-600">Erros</div>
        </div>
      </div>

      <Button onClick={handleClose} className="w-full">
        Fechar
      </Button>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Importar Clientes via Planilha
          </DialogTitle>
        </DialogHeader>

        {importStep === 'upload' && renderUploadStep()}
        {importStep === 'preview' && renderPreviewStep()}
        {importStep === 'importing' && renderImportingStep()}
        {importStep === 'results' && renderResultsStep()}
      </DialogContent>
    </Dialog>
  );
};
