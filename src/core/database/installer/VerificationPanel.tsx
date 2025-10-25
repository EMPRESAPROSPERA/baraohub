import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { CheckCircle, XCircle, AlertCircle, RefreshCw, Wrench, Copy } from 'lucide-react';
import { VerificationResult } from './useInstallation';

interface VerificationPanelProps {
  verification: VerificationResult | null;
  isVerifying: boolean;
  onVerify: () => void;
  onFixIssues?: () => void;
}

export const VerificationPanel: React.FC<VerificationPanelProps> = ({
  verification,
  isVerifying,
  onVerify,
  onFixIssues,
}) => {
  if (!verification) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-blue-600" />
            Verificação Inicial
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Execute a verificação para analisar o estado atual do banco de dados.
          </p>
          <Button onClick={onVerify} disabled={isVerifying}>
            {isVerifying ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Verificando...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                Iniciar Verificação
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const { isInstalled, tablesFound, tablesMissing, tablesWithIssues, hasPermissions, extensionsOk } = verification;

  return (
    <div className="space-y-4">
      {/* Status Geral */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              {isInstalled ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <XCircle className="h-5 w-5 text-orange-600" />
              )}
              Status da Instalação
            </span>
            <Badge variant={isInstalled ? 'default' : 'secondary'} className={isInstalled ? 'bg-green-600' : 'bg-orange-600'}>
              {isInstalled ? 'Instalado' : 'Não Instalado'}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isInstalled ? (
            <p className="text-sm text-muted-foreground">
              ✅ O Core Database já está instalado e operacional.
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              ⚠️ O Core Database não está instalado. Prossiga com a instalação para configurar o sistema.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Tabelas */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tabelas do Banco</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {tablesFound.length > 0 && (
              <div>
                <div className="text-sm font-medium text-green-600 mb-2">
                  ✅ Encontradas ({tablesFound.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {tablesFound.map(table => (
                    <Badge key={table} variant="outline" className="border-green-600 text-green-700">
                      {table}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            
            {tablesMissing.length > 0 && (
              <div>
                <div className="text-sm font-medium text-orange-600 mb-2">
                  ⚠️ Faltando ({tablesMissing.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {tablesMissing.map(table => (
                    <Badge key={table} variant="outline" className="border-orange-600 text-orange-700">
                      {table}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {tablesWithIssues && tablesWithIssues.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-medium text-yellow-600">
                    ⚡ Com Colunas Faltando ({tablesWithIssues.length})
                  </div>
                  {onFixIssues && (
                    <Button
                      onClick={onFixIssues}
                      size="sm"
                      variant="outline"
                      className="border-yellow-600 text-yellow-700 hover:bg-yellow-50"
                      disabled={isVerifying}
                    >
                      {isVerifying ? (
                        <>
                          <RefreshCw className="h-3 w-3 mr-1.5 animate-spin" />
                          Gerando SQL...
                        </>
                      ) : (
                        <>
                          <Wrench className="h-3 w-3 mr-1.5" />
                          Corrigir
                        </>
                      )}
                    </Button>
                  )}
                </div>
                
                <Alert className="mb-3 border-yellow-200 bg-yellow-50">
                  <Wrench className="h-4 w-4 text-yellow-600" />
                  <AlertDescription className="text-yellow-800 text-xs">
                    <strong>Auto-Correção:</strong> Clique em "Corrigir" para gerar SQL ALTER TABLE. 
                    Copie e execute manualmente no SQL Editor.
                  </AlertDescription>
                </Alert>

                <div className="space-y-2">
                  {tablesWithIssues.map(issue => (
                    <div key={issue.table} className="p-2 rounded-lg bg-yellow-50 border border-yellow-200">
                      <div className="font-medium text-sm text-yellow-800 mb-1">
                        {issue.table}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {issue.missingColumns.map(col => (
                          <Badge key={col} variant="outline" className="text-xs border-yellow-600 text-yellow-700">
                            {col}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Permissões e Extensões */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pré-requisitos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
              <span className="text-sm">Permissões de Admin</span>
              {hasPermissions ? (
                <CheckCircle className="h-4 w-4 text-green-600" />
              ) : (
                <XCircle className="h-4 w-4 text-red-600" />
              )}
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
              <span className="text-sm">Extensões PostgreSQL</span>
              {extensionsOk ? (
                <CheckCircle className="h-4 w-4 text-green-600" />
              ) : (
                <XCircle className="h-4 w-4 text-red-600" />
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Botão Re-verificar */}
      <Button onClick={onVerify} variant="outline" className="w-full" disabled={isVerifying}>
        <RefreshCw className={`h-4 w-4 mr-2 ${isVerifying ? 'animate-spin' : ''}`} />
        Re-verificar
      </Button>
    </div>
  );
};
