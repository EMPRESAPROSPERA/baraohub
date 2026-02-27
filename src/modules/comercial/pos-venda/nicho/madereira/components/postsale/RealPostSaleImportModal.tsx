import React, { useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Badge } from "@/core/ui/library/badge";
import { Progress } from "@/core/ui/library/progress";
import { useRealPostSaleImport } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/useRealPostSaleImport';
import { ImportResultsSummary } from './ImportResultsSummary';
import { AlertCircle, CheckCircle, Eye, FileSpreadsheet, FileText, Mail, Phone, RefreshCw, Search, Upload, XCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import { cleanColumnHeaders, mapFieldsWithIntelligentDetection, validateDataFlexibly } from '../../utils/csvHeaderUtils';

interface RealPostSaleImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete?: () => void;
}

interface RealPostSaleImportData {
  'Contato principal': string;
  'Produto': string;
  'Telefone'?: string;
  'Email'?: string;
  'CPF/CNPJ'?: string;
  'Cota'?: string;
  'Grupo'?: string;
  'Situação Atual'?: string;
  'Situação Cobrança'?: string;
  'Crédito'?: string;
  'Parcelas Pagas'?: string;
  'Parcelas em Atraso'?: string;
  'Data da Venda'?: string;
  'Contratos'?: string;
  [key: string]: unknown;
}

export const RealPostSaleImportModal = ({ isOpen, onClose, onImportComplete }: RealPostSaleImportModalProps) => {
  const [importStep, setImportStep] = useState<'upload' | 'preview' | 'importing' | 'results'>('upload');
  const [processedData, setProcessedData] = useState<RealPostSaleImportData[]>([]);
  const [importResult, setImportResult] = useState<unknown>(null);
  const [detectedFields, setDetectedFields] = useState<string[]>([]);
  const [fieldMapping, setFieldMapping] = useState<Record<string, string>>({});
  const [validationSummary, setValidationSummary] = useState<unknown>(null);
  const [debugInfo, setDebugInfo] = useState<unknown>(null);
  const [importProgress, setImportProgress] = useState(0);
  const [originalDataCount, setOriginalDataCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { mutateAsync: importClients, isPending: isImporting } = useRealPostSaleImport();

  const detectFileFormat = (fileName: string): 'csv' | 'excel' => {
    return fileName.toLowerCase().endsWith('.csv') ? 'csv' : 'excel';
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      console.log('🚀 INICIANDO PROCESSAMENTO DE ARQUIVO - CORREÇÃO ESPECÍFICA');
      const buffer = await file.arrayBuffer();
      const fileFormat = detectFileFormat(file.name);
      
      console.log(`📁 Processando arquivo ${fileFormat.toUpperCase()}: ${file.name}`);
      
      // Configurar opções baseadas no formato do arquivo
      const readOptions = fileFormat === 'csv' 
        ? { type: 'array' as const, raw: false, defval: '' } 
        : { type: 'array' as const };
      
      const workbook = XLSX.read(buffer, readOptions);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      // Converter para JSON com tratamento especial para CSV
      const jsonOptions = fileFormat === 'csv' 
        ? { header: 1, raw: false, defval: '', blankrows: false } 
        : { header: 1, blankrows: false };
      
      const jsonData = XLSX.utils.sheet_to_json(worksheet, jsonOptions) as unknown[][];
      
      if (jsonData.length < 2) {
        throw new Error('Planilha deve ter pelo menos 2 linhas (cabeçalho + dados)');
      }

      const rawHeaders = jsonData[0];
      const rows = jsonData.slice(1).filter(row => row && row.some(cell => cell !== null && cell !== undefined && cell !== ''));

      // Armazenar contagem original para comparação posterior
      setOriginalDataCount(rows.length);

      console.log(`📋 HEADERS ORIGINAIS (${rawHeaders.length}):`, rawHeaders);
      console.log(`📊 LINHAS DE DADOS ORIGINAIS: ${rows.length}`);

      // Aplicar normalização robusta de headers
      const { cleaned: cleanedHeaders, mapping: originalMapping } = cleanColumnHeaders(rawHeaders);
      console.log(`🔧 HEADERS LIMPOS (${cleanedHeaders.length}):`, cleanedHeaders);
      
      // Mapear dados com headers limpos
      const rawMappedData = rows.map((row, index) => {
        const obj: unknown = {};
        cleanedHeaders.forEach((header, headerIndex) => {
          const value = row[headerIndex];
          if (value !== undefined && value !== null && value !== '') {
            obj[header] = String(value).trim();
          }
        });
        
        // Log do primeiro registro para debug
        if (index === 0) {
          console.log('🔍 PRIMEIRO REGISTRO RAW:', obj);
        }
        
        return obj;
      }).filter(obj => Object.keys(obj).length > 0);

      console.log(`🏗️ REGISTROS MAPEADOS: ${rawMappedData.length}`);

      // Aplicar mapeamento inteligente dos 14 campos obrigatórios
      const { fieldMapping: detectedMapping } = mapFieldsWithIntelligentDetection(
        cleanedHeaders, 
        originalMapping
      );

      console.log('🎯 MAPEAMENTO DOS 14 CAMPOS:', detectedMapping);

      // Mapear dados usando os campos detectados - CRÍTICO PARA SINCRONIZAÇÃO
      const mappedData = rawMappedData.map((row, index) => {
        const mappedRow: unknown = {};
        
        // Mapear campos conhecidos dos 14 obrigatórios
        Object.entries(detectedMapping).forEach(([standardField, actualField]) => {
          if (row[actualField] !== undefined) {
            mappedRow[standardField] = row[actualField];
          }
        });
        
        // Incluir campos extras não mapeados
        cleanedHeaders.forEach(header => {
          if (!Object.values(detectedMapping).includes(header) && row[header] !== undefined) {
            mappedRow[header] = row[header];
          }
        });
        
        // 🔍 DEBUG CRÍTICO - PRIMEIRO REGISTRO
        if (index === 0) {
          console.log('🔍 ===== DEBUG CRÍTICO DO MAPEAMENTO =====');
          console.log('🔍 PRIMEIRO REGISTRO RAW COMPLETO:', row);
          console.log('🔍 HEADERS LIMPOS DISPONÍVEIS:', cleanedHeaders);
          console.log('🔍 MAPEAMENTO DETECTADO:', detectedMapping);
          console.log('🔍 PRIMEIRO REGISTRO FINAL MAPEADO:', mappedRow);
          console.log('🔍 VALOR DO CONTATO PRINCIPAL MAPEADO:', mappedRow['Contato principal']);
          console.log('🔍 VALOR DO CONTATO PRINCIPAL RAW:', row[detectedMapping['Contato principal']]);
          console.log('🔍 TODAS AS CHAVES DO ROW:', Object.keys(row));
          console.log('🔍 CAMPOS DOS 14 PRESENTES:', Object.keys(mappedRow).filter(key => 
            ['Contato principal', 'Produto', 'Telefone', 'Email', 'CPF/CNPJ', 'Cota', 'Grupo', 'Situação Atual', 'Situação Cobrança', 'Crédito', 'Parcelas Pagas', 'Parcelas em Atraso', 'Data da Venda', 'Contratos'].includes(key)
          ));
          console.log('🔍 ===== FIM DEBUG CRÍTICO =====');
        }
        
        return mappedRow;
      });

      // Validar dados com foco nos 14 campos
      const { validData, validationSummary: summary } = validateDataFlexibly(mappedData);

      // Preparar informações de debug específicas para os 14 campos
      const debug = {
        fileFormat,
        totalOriginalRecords: jsonData.length - 1,
        totalCleanRecords: rawMappedData.length,
        totalValidRecords: validData.length,
        originalHeaders: rawHeaders,
        cleanedHeaders,
        detectedMapping,
        fieldsFound: summary.fieldsFound,
        missingFields: summary.missingFields,
        fieldCoverage: summary.fieldCoverage,
        sampleRecord: validData[0] || mappedData[0],
        validationIssues: summary.recordsWithIssues,
        fourteenFieldsStatus: {
          found: summary.fieldsFound.length,
          missing: summary.missingFields.length,
          coverage: Math.round((summary.fieldsFound.length / 14) * 100)
        }
      };

      console.log('✅ PROCESSAMENTO CONCLUÍDO - STATUS DOS 14 CAMPOS:', debug.fourteenFieldsStatus);
      console.log('📊 COBERTURA DOS CAMPOS:', debug.fieldCoverage);

      setDetectedFields(Object.keys(detectedMapping));
      setFieldMapping(detectedMapping);
      setProcessedData(validData);
      setValidationSummary(summary);
      setDebugInfo(debug);
      setImportStep('preview');
      
    } catch (error) {
      console.error('❌ Erro ao processar arquivo:', error);
      alert(`Erro ao processar arquivo: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
    }
  };

  const handleImportConfirm = async () => {
    if (processedData.length === 0) return;

    console.log('🚀 INICIANDO IMPORTAÇÃO - DADOS PARA ENVIO:', {
      totalRecords: processedData.length,
      sampleRecord: processedData[0],
      fourteenFieldsInSample: Object.keys(processedData[0] || {}).filter(key => 
        ['Contato principal', 'Produto', 'Telefone', 'Email', 'CPF/CNPJ', 'Cota', 'Grupo', 'Situação Atual', 'Situação Cobrança', 'Crédito', 'Parcelas Pagas', 'Parcelas em Atraso', 'Data da Venda', 'Contratos'].includes(key)
      )
    });

    setImportStep('importing');
    setImportProgress(0);
    
    try {
      const progressInterval = setInterval(() => {
        setImportProgress(prev => Math.min(prev + 2, 90));
      }, 100);

      const result = await importClients(processedData);
      
      clearInterval(progressInterval);
      setImportProgress(100);
      
      console.log('✅ IMPORTAÇÃO CONCLUÍDA:', result);
      
      setImportResult(result);
      setImportStep('results');
      
      if (result.success > 0) {
        console.log('🔄 DEBUGGING UI: Notificando componente pai sobre importação bem-sucedida...');
        onImportComplete?.();
      }
    } catch (error) {
      console.error('❌ Erro na importação:', error);
      setImportStep('preview');
    }
  };

  const handleClose = () => {
    console.log('🚪 DEBUGGING UI: Fechando modal de importação...');
    setImportStep('upload');
    setProcessedData([]);
    setImportResult(null);
    setDetectedFields([]);
    setFieldMapping({});
    setValidationSummary(null);
    setDebugInfo(null);
    setImportProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClose();
  };

  const renderDebugInfo = () => {
    if (!debugInfo) return null;

    return (
      <div className="mt-4 p-4 bg-muted/30 dark:bg-muted/20 rounded-lg">
        <h4 className="font-medium text-foreground dark:text-foreground mb-3 flex items-center gap-2">
          <Search className="w-4 h-4" />
          Status dos 14 Campos Obrigatórios
        </h4>
        
        <div className="grid grid-cols-2 gap-4 text-sm mb-4">
          <div className="bg-green-100 p-3 rounded">
            <div className="font-medium text-green-800">Campos Encontrados</div>
            <div className="text-2xl font-bold text-green-600">{debugInfo.fourteenFieldsStatus?.found || 0}/14</div>
            <div className="text-xs text-green-600">{debugInfo.fourteenFieldsStatus?.coverage || 0}% de cobertura</div>
          </div>
          <div className="bg-red-100 p-3 rounded">
            <div className="font-medium text-red-800">Campos Ausentes</div>
            <div className="text-2xl font-bold text-red-600">{debugInfo.fourteenFieldsStatus?.missing || 0}/14</div>
          </div>
        </div>

        {debugInfo.missingFields && debugInfo.missingFields.length > 0 && (
          <div className="mt-2 p-2 bg-yellow-100 rounded text-sm">
            <span className="font-medium text-yellow-800">
              ⚠️ Campos não encontrados: {debugInfo.missingFields.join(', ')}
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 text-sm mt-4">
          <div>
            <span className="font-medium">Registros processados:</span> {debugInfo.totalValidRecords}
          </div>
          <div>
            <span className="font-medium">Formato:</span> {debugInfo.fileFormat?.toUpperCase()}
          </div>
        </div>
      </div>
    );
  };

  const renderFieldStatus = () => {
    const requiredFields = [
      'Contato principal', 'Produto', 'Telefone', 'Email', 'CPF/CNPJ',
      'Cota', 'Grupo', 'Situação Atual', 'Situação Cobrança', 
      'Crédito', 'Parcelas Pagas', 'Parcelas em Atraso', 'Data da Venda', 'Contratos'
    ];

    const foundFields = requiredFields.filter(field => Object.keys(fieldMapping).includes(field));
    const missingFields = requiredFields.filter(field => !Object.keys(fieldMapping).includes(field));

    return (
      <div className="space-y-4">
        <div>
        <h4 className="font-medium text-green-700 mb-2 flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          Campos dos 14 Obrigatórios Encontrados ({foundFields.length}/14)
        </h4>
          <div className="flex flex-wrap gap-2">
            {foundFields.map(field => (
              <Badge key={field} variant="secondary" className="bg-green-100 text-green-800 text-xs">
                {field} → {fieldMapping[field]}
              </Badge>
            ))}
          </div>
        </div>

        {missingFields.length > 0 && (
          <div>
          <h4 className="font-medium text-red-700 mb-2 flex items-center gap-2">
            <XCircle className="w-4 h-4" />
            Campos Ausentes ({missingFields.length}/14)
          </h4>
            <div className="flex flex-wrap gap-2">
              {missingFields.map(field => (
                <Badge key={field} variant="outline" className="bg-red-50 text-red-600 border-red-200 text-xs">
                  {field}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {foundFields.length === 14 && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2 text-green-800">
              <CheckCircle className="w-5 h-5" />
              <span className="font-medium">✅ Todos os 14 campos obrigatórios foram encontrados!</span>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderUploadStep = () => (
    <div className="space-y-4">
      <Alert>
        <FileSpreadsheet className="h-4 w-4" />
        <AlertDescription>
          <strong>Sistema Inteligente de Importação:</strong>
          <br />• <strong>Auto-detecção:</strong> Reconhece automaticamente variações nos nomes das colunas
          <br />• <strong>Normalização robusta:</strong> Remove quebras de linha, espaços extras e caracteres especiais
          <br />• <strong>Mapeamento flexível:</strong> Funciona mesmo com headers "problemáticos"
          <br />• <strong>Formatos:</strong> Excel (.xlsx, .xls) e CSV (.csv)
          <br /><br />
          <strong>Campos reconhecidos automaticamente (14 campos):</strong>
          <br />• Contato principal, Produto, Telefone, Email, CPF/CNPJ, Cota, Grupo, Situação, Parcelas, etc.
        </AlertDescription>
      </Alert>

      <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
        <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <div className="space-y-2">
          <p className="text-lg font-medium">Selecione sua planilha</p>
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/70">Sistema com detecção inteligente de campos</p>
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={handleFileSelect}
          className="mt-4 block w-full text-sm text-muted-foreground dark:text-muted-foreground/70 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
        />
      </div>
    </div>
  );

  const renderPreviewStep = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Preview - Sistema dos 14 Campos</h3>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-sm">
            {processedData.length} registros válidos
          </Badge>
          <Badge variant="secondary" className="text-sm">
            {Object.keys(fieldMapping).length}/14 campos mapeados
          </Badge>
        </div>
      </div>

      {renderFieldStatus()}
      {renderDebugInfo()}

      <div className="max-h-80 overflow-y-auto border rounded-lg">
        <table className="w-full text-sm">
          <thead className="bg-muted/30 dark:bg-muted/20 sticky top-0">
            <tr>
              <th className="px-3 py-2 text-left">Nome</th>
              <th className="px-3 py-2 text-left">Produto</th>
              <th className="px-3 py-2 text-left">Telefone</th>
              <th className="px-3 py-2 text-left">Email</th>
              <th className="px-3 py-2 text-left">CPF/CNPJ</th>
              <th className="px-3 py-2 text-left">Grupo</th>
              <th className="px-3 py-2 text-left">Situação</th>
            </tr>
          </thead>
          <tbody>
            {processedData.slice(0, 20).map((client, index) => (
              <tr key={index} className="border-t hover:bg-muted/30 dark:bg-muted/20">
                <td className="px-3 py-2 font-medium">{client['Contato principal'] || '-'}</td>
                <td className="px-3 py-2">{client['Produto'] || '-'}</td>
                <td className="px-3 py-2">{client['Telefone'] || '-'}</td>
                <td className="px-3 py-2">{client['Email'] || '-'}</td>
                <td className="px-3 py-2">{client['CPF/CNPJ'] || '-'}</td>
                <td className="px-3 py-2">{client['Grupo'] || '-'}</td>
                <td className="px-3 py-2">{client['Situação Atual'] || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {processedData.length > 20 && (
          <div className="px-3 py-2 text-sm text-muted-foreground dark:text-muted-foreground/70 border-t bg-muted/30 dark:bg-muted/20">
            ... e mais {processedData.length - 20} registros
          </div>
        )}
      </div>

      <div className="flex gap-2 justify-end">
        <Button variant="outline" onClick={handleClose}>
          Cancelar
        </Button>
        <Button onClick={handleImportConfirm} disabled={isImporting || processedData.length === 0}>
          {isImporting ? 'Importando...' : `Importar ${processedData.length} Registros com ${Object.keys(fieldMapping).length}/11 Campos`}
        </Button>
      </div>
    </div>
  );

  const renderImportingStep = () => (
    <div className="text-center py-8 space-y-4">
      <RefreshCw className="animate-spin h-12 w-12 text-blue-600 mx-auto mb-4" />
      <p className="text-lg font-semibold">Processamento Inteligente em Andamento...</p>
      <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">Importando {processedData.length} registros com mapeamento automático</p>
      
      <div className="w-full max-w-md mx-auto">
        <Progress value={importProgress} className="w-full" />
        <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 mt-1">{importProgress}% concluído</p>
      </div>
      
      <p className="text-xs text-gray-400">
        Sistema processando campos detectados automaticamente...
      </p>
    </div>
  );

  const renderResultsStep = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Resultado da Importação Inteligente</h3>
      
      {importResult && (
        <ImportResultsSummary 
          result={importResult}
          totalExpected={originalDataCount}
        />
      )}

      <div className="flex gap-2 justify-end">
        {importResult?.success > 0 && (
          <Button 
            variant="outline" 
            onClick={() => {
              console.log('👁️ DEBUGGING UI: Usuário clicou em "Ver Dados Importados"');
              handleClose();
            }}
            className="flex items-center gap-2"
          >
            <Eye className="h-4 w-4" />
            Ver Dados Importados
          </Button>
        )}
        <Button onClick={handleClose}>
          Fechar
        </Button>
      </div>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Importação Inteligente - Sistema Auto-Detectivo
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
