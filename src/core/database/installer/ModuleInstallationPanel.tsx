/**
 * Painel Genérico de Instalação de Módulo
 * 
 * Componente reutilizável que fornece interface completa de instalação
 * para qualquer módulo/submódulo, seguindo o padrão do Core Database.
 */

import React, { useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Button } from '@/core/ui/library/button';
import { Badge } from '@/core/ui/library/badge';
import { ScrollArea } from '@/core/ui/library/scroll-area';
import { 
  Database, 
  Info, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  RefreshCw,
  Code,
  Copy,
  ExternalLink,
  Loader2,
  Package
} from 'lucide-react';
import { DatabaseConfig } from '@/core/module-loader/types';
import { useModuleInstallation } from './useModuleInstallation';

interface ModuleInstallationPanelProps {
  moduleId: string;
  moduleName: string;
  databaseConfig: DatabaseConfig;
  parentModuleName?: string; // Para submódulos
  isExpanded?: boolean;
}

export function ModuleInstallationPanel({
  moduleId,
  moduleName,
  databaseConfig,
  parentModuleName,
  isExpanded = false
}: ModuleInstallationPanelProps) {
  const {
    migrations,
    logs,
    isRunning,
    verification,
    verify,
    clearLogs
  } = useModuleInstallation(moduleId, moduleName, databaseConfig);

  const logsEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll logs
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Verificar automaticamente ao montar
  useEffect(() => {
    verify();
  }, []);

  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const copyToClipboard = async (sql: string, id: string) => {
    try {
      await navigator.clipboard.writeText(sql);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      console.error('Erro ao copiar:', error);
    }
  };

  const isInstalled = verification?.isInstalled || false;

  return (
    <Card className="border-slate-200/60 shadow-md">
      {/* Header */}
      <CardHeader className="bg-gradient-to-r from-blue-50/50 via-white to-purple-50/50 border-b border-slate-200/60 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Package className="h-5 w-5 text-blue-600" />
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-base font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  {moduleName}
                </CardTitle>
                {parentModuleName && (
                  <Badge variant="outline" className="bg-blue-100 text-blue-700 text-xs">
                    {parentModuleName}
                  </Badge>
                )}
              </div>
              <CardDescription className="text-xs mt-1">
                {databaseConfig.description}
              </CardDescription>
            </div>
          </div>
          
          {/* Status Badge */}
          <Badge variant={isInstalled ? "default" : "outline"} className={isInstalled ? "bg-green-600" : "bg-orange-600 text-white"}>
            {isInstalled ? "✓ Instalado" : "⚠ Não Instalado"}
          </Badge>
        </div>
        
        {/* Stats */}
        <div className="flex gap-3 mt-3">
          <Badge variant="outline" className="bg-purple-100 text-purple-700 text-xs">
            {databaseConfig.migrations.length} migrations
          </Badge>
          {databaseConfig.tables && databaseConfig.tables.length > 0 && (
            <Badge variant="outline" className="bg-slate-100 text-slate-700 text-xs">
              {databaseConfig.tables.length} tabelas
            </Badge>
          )}
          {databaseConfig.requiresCore && (
            <Badge variant="outline" className="bg-blue-100 text-blue-700 text-xs">
              Requer Core
            </Badge>
          )}
        </div>
      </CardHeader>

      {/* Content */}
      <CardContent className="pt-6">
        <Tabs defaultValue="verify" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-gradient-to-r from-slate-100 to-slate-200 border border-slate-300/60 shadow-sm h-9 rounded-xl mb-4">
            <TabsTrigger 
              value="verify"
              className="flex items-center gap-2 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <CheckCircle className="h-3.5 w-3.5" />
              Verificar Status
            </TabsTrigger>
            <TabsTrigger 
              value="manual"
              className="flex items-center gap-2 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Code className="h-3.5 w-3.5" />
              Instalação Manual
            </TabsTrigger>
          </TabsList>

          {/* Tab: Verificação */}
          <TabsContent value="verify" className="space-y-4">
            {/* Verification Panel */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="pb-3 bg-gradient-to-r from-slate-50 to-white">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Database className="h-4 w-4 text-blue-600" />
                  Status da Instalação
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                {/* Tabelas Encontradas */}
                {verification && verification.tablesFound.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                      <CheckCircle className="h-3 w-3 text-green-600" />
                      Tabelas Encontradas ({verification.tablesFound.length})
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {verification.tablesFound.map(table => (
                        <Badge key={table} variant="outline" className="bg-green-50 text-green-700 text-xs">
                          {table}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tabelas Faltando */}
                {verification && verification.tablesMissing.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                      <XCircle className="h-3 w-3 text-red-600" />
                      Tabelas Faltando ({verification.tablesMissing.length})
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {verification.tablesMissing.map(table => (
                        <Badge key={table} variant="outline" className="bg-red-50 text-red-700 text-xs">
                          {table}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Botão Verificar */}
                <Button
                  onClick={verify}
                  disabled={isRunning}
                  variant="outline"
                  size="sm"
                  className="w-full bg-blue-50 hover:bg-blue-100 border-blue-300 text-blue-700"
                >
                  {isRunning ? (
                    <>
                      <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                      Verificando...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-3 w-3 mr-2" />
                      Re-verificar
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Console de Logs */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="pb-3 bg-gradient-to-r from-slate-50 to-white border-b">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">Console de Verificação</CardTitle>
                  <Button
                    onClick={clearLogs}
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                  >
                    Limpar
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[200px] w-full">
                  <div className="p-4 space-y-1 font-mono text-xs">
                    {logs.map((log, index) => (
                      <div key={index} className="flex gap-2">
                        <span className="text-slate-400 text-[10px]">
                          {log.timestamp.toLocaleTimeString()}
                        </span>
                        <span className={
                          log.type === 'error' ? 'text-red-600' :
                          log.type === 'success' ? 'text-green-600' :
                          log.type === 'warning' ? 'text-orange-600' :
                          'text-slate-600'
                        }>
                          {log.message}
                        </span>
                      </div>
                    ))}
                    <div ref={logsEndRef} />
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Progress Tracker */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="pb-3 bg-gradient-to-r from-slate-50 to-white">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Loader2 className="h-4 w-4 text-blue-600" />
                  Progresso das Migrations
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="space-y-2">
                  {migrations.map((mig, index) => (
                    <div
                      key={mig.id}
                      className="p-2 rounded-lg border bg-white flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        {mig.status === 'success' ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : mig.status === 'error' ? (
                          <XCircle className="h-4 w-4 text-red-600" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-slate-300" />
                        )}
                        <span className="text-xs font-mono text-slate-400">#{mig.id}</span>
                        <span className="text-xs font-medium">{mig.name}</span>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {mig.category}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab: Manual */}
          <TabsContent value="manual" className="space-y-4">
            <Alert className="border-blue-200 bg-blue-50">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800 text-xs">
                <strong>Como usar:</strong> Copie cada migration abaixo e execute no Supabase SQL Editor na ordem apresentada.
              </AlertDescription>
            </Alert>

            {/* Link para SQL Editor */}
            <Button
              variant="outline"
              size="sm"
              className="w-full bg-gradient-to-r from-blue-50 to-purple-50"
              onClick={() => window.open('https://supabase.com/dashboard/project/_/sql/new', '_blank')}
            >
              <ExternalLink className="h-3 w-3 mr-2" />
              Abrir Supabase SQL Editor
            </Button>

            {/* Migrations Tabs */}
            <Tabs defaultValue={databaseConfig.migrations[0]?.id} className="w-full">
              <TabsList className="grid w-full bg-slate-100 border border-slate-300/60 shadow-sm h-auto rounded-xl p-1"
                style={{ gridTemplateColumns: `repeat(${databaseConfig.migrations.length}, 1fr)` }}
              >
                {databaseConfig.migrations.map(mig => (
                  <TabsTrigger
                    key={mig.id}
                    value={mig.id}
                    className="text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-lg py-2"
                  >
                    {mig.id}
                  </TabsTrigger>
                ))}
              </TabsList>

              {databaseConfig.migrations.map(mig => (
                <TabsContent key={mig.id} value={mig.id} className="mt-3">
                  <Card className="border-slate-200">
                    <CardHeader className="pb-3 bg-slate-50 border-b">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                            Migration {mig.id}: {mig.name}
                          </CardTitle>
                          <CardDescription className="text-xs mt-1">
                            {mig.description}
                          </CardDescription>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-green-50 hover:bg-green-100 border-green-300 text-green-700"
                          onClick={() => copyToClipboard(mig.sqlContent, mig.id)}
                        >
                          {copiedId === mig.id ? (
                            <>✓ Copiado!</>
                          ) : (
                            <>
                              <Copy className="h-3 w-3 mr-1" />
                              Copiar SQL
                            </>
                          )}
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="p-0">
                      <pre className="bg-slate-900 text-slate-100 p-4 rounded-b-lg overflow-x-auto text-xs font-mono leading-relaxed max-h-[300px] overflow-y-auto">
                        <code>{mig.sqlContent.trim()}</code>
                      </pre>
                    </CardContent>
                  </Card>
                </TabsContent>
              ))}
            </Tabs>

            {/* Alertas */}
            <Alert className="border-orange-200 bg-orange-50">
              <Info className="h-4 w-4 text-orange-600" />
              <AlertDescription className="text-orange-800 text-xs">
                <strong>⚠️ Importante:</strong> Execute as migrations na ordem numérica. 
                Não pule nenhuma, pois elas têm dependências entre si.
              </AlertDescription>
            </Alert>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}



