
import React from 'react';
import { Badge } from '@/core/ui/library/badge';
import { ScrollArea } from '@/core/ui/library/scroll-area';
import { Progress } from '@/core/ui/library/progress';
import { CheckCircle, XCircle, AlertTriangle, Users, DollarSign } from 'lucide-react';
import { ExcelNegocioData } from '../../hooks/useExcelUploadNegocios';
import { formatCurrency } from '../../utils/formatters';

interface OptimizedImportPreviewProps {
  data: ExcelNegocioData[];
  duplicates?: number;
  errors?: string[];
  isProcessing?: boolean;
  title?: string;
}

export const OptimizedImportPreview = ({ 
  data, 
  duplicates = 0, 
  errors = [], 
  isProcessing = false,
  title = "Preview da Importação Otimizada de Negócios" 
}: OptimizedImportPreviewProps) => {
  const totalValue = data.reduce((sum, negocio) => sum + (negocio.VALOR || 0), 0);
  const uniqueClients = new Set(data.map(negocio => negocio.NOME_CLIENTE)).size;
  const stageDistribution = data.reduce((acc, negocio) => {
    acc[negocio.ETAPA] = (acc[negocio.ETAPA] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const successRate = data.length > 0 ? ((data.length - duplicates - errors.length) / data.length) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Header com estatísticas principais */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{title}</h3>
        <div className="flex gap-2">
          <Badge variant="secondary" className="bg-blue-100 text-blue-800">
            <Users className="h-3 w-3 mr-1" />
            {data.length} negócios
          </Badge>
          <Badge variant="secondary" className="bg-green-100 text-green-800">
            <DollarSign className="h-3 w-3 mr-1" />
            {formatCurrency(totalValue)}
          </Badge>
        </div>
      </div>

      {/* Barra de progresso da qualidade */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span>Taxa de Sucesso Estimada</span>
          <span className={successRate > 80 ? 'text-green-600' : successRate > 60 ? 'text-yellow-600' : 'text-red-600'}>
            {successRate.toFixed(1)}%
          </span>
        </div>
        <Progress 
          value={successRate} 
          className={`h-2 ${successRate > 80 ? 'bg-green-100' : successRate > 60 ? 'bg-yellow-100' : 'bg-red-100'}`}
        />
      </div>

      {/* Estatísticas detalhadas */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
          <div className="flex items-center gap-2 text-green-800">
            <CheckCircle className="h-4 w-4" />
            <span className="font-medium">Sucessos</span>
          </div>
          <p className="text-2xl font-bold text-green-900 mt-1">
            {data.length - duplicates - errors.length}
          </p>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <div className="flex items-center gap-2 text-yellow-800">
            <AlertTriangle className="h-4 w-4" />
            <span className="font-medium">Duplicatas</span>
          </div>
          <p className="text-2xl font-bold text-yellow-900 mt-1">{duplicates}</p>
        </div>

        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <div className="flex items-center gap-2 text-red-800">
            <XCircle className="h-4 w-4" />
            <span className="font-medium">Erros</span>
          </div>
          <p className="text-2xl font-bold text-red-900 mt-1">{errors.length}</p>
        </div>
      </div>

      {/* Distribuição por etapa */}
      <div className="space-y-2">
        <h4 className="font-medium">Distribuição por Etapa</h4>
        <div className="flex flex-wrap gap-2">
          {Object.entries(stageDistribution).map(([stage, count]) => (
            <Badge key={stage} variant="outline" className="text-xs">
              {stage}: {count}
            </Badge>
          ))}
        </div>
      </div>

      {/* Lista de erros se houver */}
      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <XCircle className="h-4 w-4 text-red-600" />
            <h4 className="font-medium text-red-800">Erros Detectados</h4>
          </div>
          <ScrollArea className="max-h-32">
            <ul className="text-sm text-red-700 space-y-1">
              {errors.slice(0, 10).map((error, index) => (
                <li key={index}>• {error}</li>
              ))}
              {errors.length > 10 && (
                <li className="text-red-600 font-medium">
                  ... e mais {errors.length - 10} erros
                </li>
              )}
            </ul>
          </ScrollArea>
        </div>
      )}

      {/* Preview dos dados */}
      <div className="border rounded-lg overflow-hidden">
        <div className="bg-muted/30 dark:bg-muted/20 px-3 py-2 border-b">
          <span className="font-medium text-sm">
            Preview dos Dados ({uniqueClients} clientes únicos)
          </span>
        </div>
        <ScrollArea className="max-h-64">
          <table className="w-full text-sm">
            <thead className="bg-muted/30 dark:bg-muted/20 sticky top-0">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Cliente</th>
                <th className="px-3 py-2 text-left font-medium">Telefone</th>
                <th className="px-3 py-2 text-left font-medium">Valor</th>
                <th className="px-3 py-2 text-left font-medium">Etapa</th>
                <th className="px-3 py-2 text-left font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.slice(0, 10).map((item, index) => (
                <tr key={index} className="border-b hover:bg-muted/30 dark:bg-muted/20">
                  <td className="px-3 py-2 font-medium">{item.NOME_CLIENTE}</td>
                  <td className="px-3 py-2">{item.TELEFONE}</td>
                  <td className="px-3 py-2 font-medium text-green-600">
                    {formatCurrency(item.VALOR || 0)}
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant="outline" className="text-xs">
                      {item.ETAPA}
                    </Badge>
                  </td>
                  <td className="px-3 py-2">
                    <Badge 
                      variant="outline" 
                      className={`text-xs ${
                        isProcessing ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                      }`}
                    >
                      {isProcessing ? 'Processando...' : 'Pronto'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {data.length > 10 && (
            <div className="p-2 text-center text-sm text-muted-foreground dark:text-muted-foreground/70 bg-muted/30 dark:bg-muted/20">
              Mostrando primeiros 10 de {data.length} negócios
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  );
};
