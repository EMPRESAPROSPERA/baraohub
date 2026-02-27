
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { AlertCircle, AlertTriangle, BarChart3, CheckCircle, Users, XCircle } from 'lucide-react';

interface ImportDetail {
  client: string;
  status: 'success' | 'error' | 'duplicate';
  message: string;
}

interface ImportResultsSummaryProps {
  result: {
    success: number;
    errors: number;
    duplicates: number;
    details: ImportDetail[];
  };
  totalExpected: number;
}

export const ImportResultsSummary = ({ result, totalExpected }: ImportResultsSummaryProps) => {
  const totalProcessed = result.success + result.errors + result.duplicates;
  const missing = totalExpected - totalProcessed;

  // Agrupar produtos importados
  const productCounts = result.details
    .filter(d => d.status === 'success')
    .reduce((acc, detail) => {
      const productMatch = detail.message.match(/(AUT|IMV|PES|Seguro|Plano de Saúde)/);
      if (productMatch) {
        const product = productMatch[1];
        acc[product] = (acc[product] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

  // Agrupar tipos de erro
  const errorTypes = result.details
    .filter(d => d.status === 'error')
    .reduce((acc, detail) => {
      if (detail.message.includes('identificadores válidos')) {
        acc['Sem identificadores'] = (acc['Sem identificadores'] || 0) + 1;
      } else if (detail.message.includes('processamento')) {
        acc['Erro de processamento'] = (acc['Erro de processamento'] || 0) + 1;
      } else {
        acc['Outros erros'] = (acc['Outros erros'] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

  const getProductIcon = (product: string): string => {
    switch (product) {
      case 'AUT': return '🚗';
      case 'IMV': return '🏠';
      case 'PES': return '👤';
      case 'Seguro': return '🛡️';
      case 'Plano de Saúde': return '🏥';
      default: return '📦';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header com estatísticas principais */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Relatório Detalhado da Importação
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
              <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-green-600">{result.success}</div>
              <div className="text-sm text-green-600">Importados</div>
            </div>
            
            <div className="text-center p-4 bg-yellow-50 rounded-lg border border-yellow-200">
              <AlertTriangle className="h-8 w-8 text-yellow-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-yellow-600">{result.duplicates}</div>
              <div className="text-sm text-yellow-600">Duplicatas</div>
            </div>
            
            <div className="text-center p-4 bg-red-50 rounded-lg border border-red-200">
              <XCircle className="h-8 w-8 text-red-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-red-600">{result.errors}</div>
              <div className="text-sm text-red-600">Erros</div>
            </div>

            {missing > 0 && (
              <div className="text-center p-4 bg-muted/30 dark:bg-muted/20 rounded-lg border border-border/60 dark:border-border/40">
                <AlertCircle className="h-8 w-8 text-muted-foreground dark:text-muted-foreground/80 mx-auto mb-2" />
                <div className="text-2xl font-bold text-muted-foreground dark:text-muted-foreground/80">{missing}</div>
                <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Não processados</div>
              </div>
            )}
          </div>

          <div className="text-center text-sm text-muted-foreground dark:text-muted-foreground/80">
            <strong>Total esperado:</strong> {totalExpected} registros | 
            <strong> Total processado:</strong> {totalProcessed} registros
            {missing > 0 && (
              <span className="text-red-600 ml-2">
                ⚠️ {missing} registros não foram processados
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Distribuição de produtos importados */}
      {Object.keys(productCounts).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Produtos Importados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {Object.entries(productCounts).map(([product, count]) => (
                <div key={product} className="text-center p-3 border rounded-lg">
                  <div className="text-2xl mb-1">{getProductIcon(product)}</div>
                  <div className="font-bold text-lg">{count}</div>
                  <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">{product}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Análise de erros */}
      {result.errors > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-red-700">Análise de Erros</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {Object.entries(errorTypes).map(([errorType, count]) => (
                <div key={errorType} className="flex justify-between items-center p-2 bg-red-50 rounded">
                  <span className="text-sm text-red-700">{errorType}</span>
                  <Badge variant="destructive">{count}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Lista detalhada dos primeiros registros */}
      <Card>
        <CardHeader>
          <CardTitle>Detalhes dos Registros (Primeiros 50)</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="max-h-80">
            <div className="space-y-2">
              {result.details.slice(0, 50).map((detail, index) => (
                <div 
                  key={index}
                  className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                    detail.status === 'success' 
                      ? 'bg-green-50 border-green-200 hover:bg-green-100' 
                      : detail.status === 'duplicate'
                      ? 'bg-yellow-50 border-yellow-200 hover:bg-yellow-100'
                      : 'bg-red-50 border-red-200 hover:bg-red-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {detail.status === 'success' ? (
                      <CheckCircle className="h-4 w-4 text-green-600 flex-shrink-0" />
                    ) : detail.status === 'duplicate' ? (
                      <AlertTriangle className="h-4 w-4 text-yellow-600 flex-shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
                    )}
                    <div>
                      <span className="font-medium text-foreground dark:text-foreground">{detail.client}</span>
                      <div className="text-xs text-muted-foreground dark:text-muted-foreground/80 mt-1">
                        {detail.message}
                      </div>
                    </div>
                  </div>
                  <Badge 
                    variant={
                      detail.status === 'success' ? 'default' : 
                      detail.status === 'duplicate' ? 'secondary' : 'destructive'
                    }
                    className="text-xs"
                  >
                    {detail.status === 'success' ? 'OK' : 
                     detail.status === 'duplicate' ? 'DUP' : 'ERR'}
                  </Badge>
                </div>
              ))}
              {result.details.length > 50 && (
                <div className="text-center text-sm text-muted-foreground dark:text-muted-foreground/70 mt-4">
                  ... e mais {result.details.length - 50} registros
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
};
