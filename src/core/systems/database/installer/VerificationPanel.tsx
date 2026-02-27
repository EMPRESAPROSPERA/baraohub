import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { AlertCircle, CheckCircle, Copy, RefreshCw, Wrench, XCircle } from 'lucide-react';
import { VerificationResult } from './useInstallation';

interface VerificationPanelProps {
  verification: VerificationResult | null;
  isVerifying: boolean;
  onVerify: () => void;
  onFixIssues?: () => void;
  moduleName?: string; // Nome do módulo/sistema (padrão: "Core Database")
  prerequisites?: Array<{ name: string; met: boolean }>; // Pré-requisitos opcionais
}

export const VerificationPanel: React.FC<VerificationPanelProps> = ({
  verification,
  isVerifying,
  onVerify,
  onFixIssues,
  moduleName = "Core Database",
  prerequisites,
}) => {
  if (!verification) {
    return (
      <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground dark:text-foreground">
            <AlertCircle className="h-5 w-5 text-primary dark:text-primary" />
            Verificação Inicial
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
            Execute a verificação para analisar o estado atual do banco de dados.
          </p>
          <Button 
            onClick={onVerify} 
            disabled={isVerifying}
            className="w-full"
          >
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

  // Proteção contra cache corrompido ou formato antigo
  const {
    isInstalled = false,
    tablesFound = [],
    tablesMissing = [],
    tablesWithIssues = [],
    hasPermissions = true,
    extensionsOk = true
  } = verification || {};

  return (
    <div className="space-y-4">
      {/* Status Geral */}
      <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50">
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-foreground dark:text-foreground">
            <span className="flex items-center gap-2">
              {isInstalled ? (
                <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-500" />
              ) : (
                <XCircle className="h-5 w-5 text-orange-600 dark:text-orange-500" />
              )}
              Status da Instalação
            </span>
            <Badge variant={isInstalled ? 'default' : 'secondary'} className={isInstalled ? 'bg-gradient-to-r from-green-600 to-green-500 dark:from-green-700 dark:to-green-600 text-white border-0' : 'bg-gradient-to-r from-orange-600 to-orange-500 dark:from-orange-700 dark:to-orange-600 text-white border-0'}>
              {isInstalled ? 'Instalado' : 'Não Instalado'}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isInstalled ? (
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
              ✅ O {moduleName} já está instalado e operacional.
            </p>
          ) : (
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
              ⚠️ O {moduleName} não está instalado. Prossiga com a instalação para configurar o sistema.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Tabelas */}
      <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50">
        <CardHeader>
          <CardTitle className="text-base text-foreground dark:text-foreground">Tabelas do Banco</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Array.isArray(tablesFound) && tablesFound.length > 0 && (
              <div>
                <div className="text-sm font-medium text-green-600 dark:text-green-500 mb-2">
                  ✅ Encontradas ({tablesFound.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {tablesFound.map(table => (
                    <Badge key={table} variant="outline" className="border-green-600 dark:border-green-700 text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/30">
                      {table}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            
            {Array.isArray(tablesMissing) && tablesMissing.length > 0 && (
              <div>
                <div className="text-sm font-medium text-orange-600 dark:text-orange-500 mb-2">
                  ⚠️ Faltando ({tablesMissing.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {tablesMissing.map(table => (
                    <Badge key={table} variant="outline" className="border-orange-600 dark:border-orange-700 text-orange-700 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/30">
                      {table}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {Array.isArray(tablesWithIssues) && tablesWithIssues.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-medium text-yellow-600 dark:text-yellow-500">
                    ⚡ Com Colunas Faltando ({tablesWithIssues.length})
                  </div>
                  {onFixIssues && (
                    <Button
                      onClick={onFixIssues}
                      size="sm"
                      variant="outline"
                      className="border-yellow-600 dark:border-yellow-700 text-yellow-700 dark:text-yellow-400 hover:bg-yellow-50 dark:hover:bg-yellow-950/30"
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
                
                <Alert className="mb-3 border-yellow-200 dark:border-yellow-800/50 bg-yellow-50 dark:bg-yellow-950/30">
                  <Wrench className="h-4 w-4 text-yellow-600 dark:text-yellow-500" />
                  <AlertDescription className="text-yellow-800 dark:text-yellow-300 text-xs">
                    <strong>Auto-Correção:</strong> Clique em "Corrigir" para gerar SQL ALTER TABLE. 
                    Copie e execute manualmente no SQL Editor.
                  </AlertDescription>
                </Alert>

                <div className="space-y-2">
                  {tablesWithIssues.map(issue => (
                    <div key={issue.table} className="p-2 rounded-lg bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800/50">
                      <div className="font-medium text-sm text-yellow-800 dark:text-yellow-300 mb-1">
                        {issue.table}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {issue.missingColumns.map(col => (
                          <Badge key={col} variant="outline" className="text-xs border-yellow-600 dark:border-yellow-700 text-yellow-700 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-950/20">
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

      {/* Pré-requisitos */}
      <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50">
        <CardHeader>
          <CardTitle className="text-base text-foreground dark:text-foreground">Pré-requisitos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {/* Pré-requisitos customizados (para módulos) */}
            {prerequisites && prerequisites.map((prereq, index) => (
              <div key={index} className="flex items-center justify-between p-2 rounded-lg bg-muted/50 dark:bg-muted/30">
                <span className="text-sm text-foreground dark:text-foreground">{prereq.name}</span>
                {prereq.met ? (
                  <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-600 dark:text-red-500" />
                )}
              </div>
            ))}
            
            {/* Pré-requisitos padrão (para Core Database) - só mostrar se não houver customizados */}
            {!prerequisites && (
              <>
                <div className="flex items-center justify-between p-2 rounded-lg bg-muted/50 dark:bg-muted/30">
                  <span className="text-sm text-foreground dark:text-foreground">Permissões de Admin</span>
              {hasPermissions ? (
                    <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-500" />
              ) : (
                    <XCircle className="h-4 w-4 text-red-600 dark:text-red-500" />
              )}
            </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-muted/50 dark:bg-muted/30">
                  <span className="text-sm text-foreground dark:text-foreground">Extensões PostgreSQL</span>
              {extensionsOk ? (
                    <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-500" />
              ) : (
                    <XCircle className="h-4 w-4 text-red-600 dark:text-red-500" />
              )}
            </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Botão Re-verificar */}
      <Button 
        onClick={onVerify} 
        variant="outline" 
        className="w-full border-border dark:border-border/60 bg-background dark:bg-card hover:bg-gradient-to-r hover:from-primary hover:to-primary-gradient hover:text-white hover:border-transparent hover:shadow-md transition-all duration-200" 
        disabled={isVerifying}
      >
        <RefreshCw className={`h-4 w-4 mr-2 ${isVerifying ? 'animate-spin' : ''}`} />
        Re-verificar
      </Button>
    </div>
  );
};
