/**
 * Painel de Instalação Unificado
 * 
 * Template genérico usado tanto pelo Core Database quanto por todos os módulos.
 * Fornece interface completa de verificação e instalação.
 */

import React, { useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { 
  AlertCircle, 
  CheckCircle,
  Code,
  Database,
  Info,
  Loader2,
  Package,
  XCircle
} from 'lucide-react';
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { VerificationPanel } from './VerificationPanel';
import { DetailedVerificationPanel } from './DetailedVerificationPanel';
import { ManualInstallationGuide } from './ManualInstallationGuide';
import { VerificationResult } from './useInstallation';

interface Migration {
  id: string;
  name: string;
  description: string;
  sql: string;
  category?: string;
  status?: 'pending' | 'running' | 'success' | 'error' | 'skipped';
}

interface InstallationLog {
  timestamp: Date;
  type: 'info' | 'success' | 'error' | 'warning';
  message: string;
}

interface InstallationPanelProps {
  // Informações do módulo/sistema
  moduleName: string;
  moduleDescription: string;
  moduleIcon?: React.ReactNode;
  parentModuleName?: string;
  
  // Estatísticas
  migrationsCount: number;
  tablesCount?: number;
  requiresCore?: boolean;
  dependencies?: string[]; // IDs de dependências
  
  // Dados de verificação
  verification: VerificationResult | null;
  isVerifying: boolean;
  onVerify: () => void;
  onFixIssues?: () => void;
  prerequisites?: Array<{ name: string; met: boolean }>;
  
  // Migrations para instalação manual
  migrations: Migration[];
  
  // Console de logs
  logs: InstallationLog[];
  onClearLogs: () => void;
  
  // Ações de instalação (opcional - só para Core)
  installationActions?: React.ReactNode;
  
  // Progress Tracker (opcional)
  progressTracker?: React.ReactNode;
  
  // Textos customizáveis dos alerts
  installerTitle?: string; // Título do alert de instruções
  installerDescription?: string; // Descrição do alert de instruções
  documentationPath?: string; // Caminho da documentação (opcional)
  
  // Estado
  isRunning?: boolean;
}

export function InstallationPanel({
  moduleName,
  moduleDescription,
  moduleIcon,
  parentModuleName,
  migrationsCount,
  tablesCount,
  requiresCore,
  dependencies = [],
  verification,
  isVerifying,
  onVerify,
  onFixIssues,
  prerequisites,
  migrations,
  logs,
  onClearLogs,
  installationActions,
  progressTracker,
  installerTitle = `${moduleName} Installer`,
  installerDescription = `Sistema de verificação e instalação do ${moduleName}. Use a aba "Manual" para copiar e executar SQL, depois use "Verificar" para validar.`,
  documentationPath,
  isRunning = false,
}: InstallationPanelProps) {
  const logsEndRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = React.useState<string>("verify");

  // Auto-scroll logs
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const isInstalled = verification?.isInstalled || false;

  return (
    <div className="w-full min-w-0 space-y-6">
      {/* Header com informações do módulo/sistema */}
      <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50 shadow-md w-full min-w-0">
        <CardHeader className="bg-gradient-to-r from-muted/40 via-background to-muted/40 dark:from-muted/25 dark:via-background dark:to-muted/25 border-b border-border/60 dark:border-border/40 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary-gradient flex items-center justify-center shadow-lg">
                {moduleIcon || <Database className="h-5 w-5 text-white" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-base font-bold bg-gradient-to-r from-primary to-primary-gradient bg-clip-text text-transparent">
                    {moduleName}
                  </CardTitle>
                  {parentModuleName && (
                    <Badge variant="outline" className="bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary border-primary/30 dark:border-primary/40 text-xs">
                      {parentModuleName}
                    </Badge>
                  )}
                </div>
                <CardDescription className="text-xs mt-1 text-muted-foreground dark:text-muted-foreground/80">
                  {moduleDescription}
                </CardDescription>
              </div>
            </div>
            
            {/* Status Badge */}
            <Badge 
              variant={isInstalled ? "default" : "outline"} 
              className={isInstalled 
                ? "bg-gradient-to-r from-green-600 to-green-500 dark:from-green-700 dark:to-green-600 text-white border-0 font-bold shadow-sm" 
                : "bg-gradient-to-r from-orange-600 to-orange-500 dark:from-orange-700 dark:to-orange-600 text-white border-0 font-bold shadow-sm"
              }
            >
              {isInstalled ? "✓ Instalado" : "⚠ Não Instalado"}
            </Badge>
          </div>
          
          {/* Stats */}
          <div className="flex gap-3 mt-3">
            <Badge variant="outline" className="bg-purple-100 dark:bg-purple-950/30 text-purple-700 dark:text-purple-400 border-purple-300 dark:border-purple-700 text-xs font-semibold">
              {migrationsCount} migrations
            </Badge>
            {tablesCount !== undefined && tablesCount > 0 && (
              <Badge variant="outline" className="bg-muted/50 dark:bg-muted/30 text-foreground dark:text-foreground border-border/60 dark:border-border/50 text-xs font-semibold">
                {tablesCount} tabelas
              </Badge>
            )}
            {requiresCore && (
              <Badge variant="outline" className="bg-blue-100 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border-blue-300 dark:border-blue-700 text-xs font-semibold">
                Requer Core
              </Badge>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Alert de instruções - padrão para todos */}
      <Alert className="border-border/60 dark:border-border/40 bg-muted/30 dark:bg-muted/20">
        {moduleIcon || <Database className="h-4 w-4 text-primary dark:text-primary" />}
        <AlertDescription className="text-foreground dark:text-foreground/90">
          <strong>{installerTitle}</strong> - {installerDescription}
        </AlertDescription>
      </Alert>

      {/* Alerta se diz "Instalado" mas tabelas podem não existir */}
      {isInstalled && !isRunning && (
        <Alert className="border-yellow-200 dark:border-yellow-800/50 bg-yellow-50 dark:bg-yellow-950/30">
          <Info className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
          <AlertDescription className="text-foreground dark:text-foreground/90">
            <strong className="font-bold">ℹ️ Importante:</strong> A verificação indica que este módulo está instalado (resultado pode estar em cache).
            <div className="mt-2 space-y-2">
              <p className="text-xs">
                <strong>Para confirmar:</strong> Execute no <strong>Supabase SQL Editor</strong>:
              </p>
              <pre className="p-2 bg-background/80 dark:bg-background/60 rounded text-xs font-mono overflow-x-auto border border-border/40 whitespace-pre-wrap">
{`-- Execute no Supabase SQL Editor para verificar tabelas
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name LIKE '${moduleName.includes('Multi-Tenancy') ? 'hub_%' : 
                       moduleName.includes('Controle') ? '%access%' : 
                       '%'}'
ORDER BY table_name;`}
              </pre>
              <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">
                ✅ Se retornar 7 tabelas (hub_*) → Tabelas existem (tudo OK)  
                ❌ Se retornar 0 tabelas → Use a aba <strong>"Manual"</strong> para executar a migration 007
              </p>
              <div className="mt-2 p-3 bg-orange-50 dark:bg-orange-950/30 rounded border border-orange-200 dark:border-orange-800/50 space-y-2">
                <p className="text-xs text-orange-700 dark:text-orange-300">
                  <strong>⚠️ Cache de Verificação:</strong> O resultado "Instalado" pode ser do cache local.
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs h-7 border-orange-300 dark:border-orange-700 text-orange-700 dark:text-orange-300 hover:bg-orange-100 dark:hover:bg-orange-900/30"
                    onClick={() => {
                      // Limpar cache e recarregar
                      if (typeof window !== 'undefined') {
                        const storageKey = `baron-hub-module-verification-${moduleName.toLowerCase().replace(/\s+/g, '-')}`;
                        localStorage.removeItem(storageKey);
                        localStorage.removeItem('baron-hub-db-verification');
                        window.location.reload();
                      }
                    }}
                  >
                    🗑️ Limpar Cache e Recarregar
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs h-7 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/30"
                    onClick={() => {
                      if (typeof window !== 'undefined') {
                        window.open('/database/installation', '_blank');
                      }
                    }}
                  >
                    📖 Ver Guia de Instalação
                  </Button>
                </div>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Alert de dependências */}
      {dependencies.length > 0 && (
        <Alert className="border-primary/30 dark:border-primary/40 bg-primary/5 dark:bg-primary/10">
          <AlertCircle className="h-4 w-4 text-primary dark:text-primary" />
          <AlertDescription className="text-foreground dark:text-foreground/90">
            <strong className="font-bold">⚠️ Dependências:</strong> Este módulo requer os seguintes módulos instalados antes:{' '}
            <div className="mt-2 flex flex-wrap gap-2">
              {dependencies.map((dep, idx) => (
                <Badge 
                  key={idx} 
                  variant="outline" 
                  className="bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary border-primary/30 dark:border-primary/40 font-semibold"
                >
                  {dep === 'base-system' ? '🔷 Sistema Base' :
                   dep === 'access-control' ? '🛡️ Controle de Acesso' :
                   dep}
                </Badge>
              ))}
            </div>
            <div className="mt-3 p-3 bg-background/50 dark:bg-background/30 rounded-lg border border-border/40">
              <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">
                💡 <strong>Dica:</strong> Instale as dependências na ordem antes de instalar este módulo para evitar erros de chave estrangeira.
              </p>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Tabs (fora do Card para Manual ter largura total) */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full min-w-0">
        <TabsList className="grid w-full grid-cols-2 bg-muted/70 dark:bg-muted/40 border border-border/60 dark:border-border/40 shadow-sm h-9 rounded-xl">
          <TabsTrigger 
            value="verify"
            className="flex items-center gap-2 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-primary-gradient data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200 text-foreground/70 dark:text-foreground/90"
          >
            <CheckCircle className="h-3.5 w-3.5" />
            Verificar Status
          </TabsTrigger>
          <TabsTrigger 
            value="manual"
            className="flex items-center gap-2 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-primary-gradient data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200 text-foreground/70 dark:text-foreground/90"
          >
            <Code className="h-3.5 w-3.5" />
            Instalação Manual
          </TabsTrigger>
        </TabsList>

        {/* Tab: Verificação */}
        <TabsContent value="verify" className="mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Coluna Esquerda */}
            <div className="space-y-6">
              <VerificationPanel
                verification={verification}
                isVerifying={isVerifying}
                onVerify={onVerify}
                onFixIssues={onFixIssues}
                moduleName={moduleName}
                prerequisites={prerequisites}
              />
              
              {/* Verificação Detalhada (RLS, Policies, Índices, etc) */}
              {verification && (
                <DetailedVerificationPanel verification={verification} />
              )}
              
              {/* Ações de instalação (só para Core) */}
              {installationActions}
            </div>

            {/* Coluna Direita */}
            <div className="space-y-6">
              {/* Console de Logs */}
              <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50 shadow-sm">
                <CardHeader className="pb-3 bg-gradient-to-r from-muted/50 via-background to-muted/50 dark:from-muted/40 dark:via-card dark:to-muted/40 border-b border-border/60 dark:border-border/40">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-bold text-foreground dark:text-foreground">
                      Console de Verificação
                    </CardTitle>
                    <Button
                      onClick={onClearLogs}
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs hover:bg-accent/50 dark:hover:bg-accent/30"
                    >
                      Limpar
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <ScrollArea className="h-[300px] w-full">
                    <div className="p-4 space-y-1 font-mono text-xs bg-muted/30 dark:bg-muted/20">
                      {logs.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground dark:text-muted-foreground/70">
                          <p className="text-sm">Nenhum log ainda</p>
                          <p className="text-xs">Logs aparecerão aqui durante a verificação</p>
                        </div>
                      ) : (
                        <>
                          {logs.map((log, index) => (
                            <div key={index} className="flex gap-2">
                              <span className="text-muted-foreground/60 dark:text-muted-foreground/50 text-[10px] font-semibold">
                                {log.timestamp.toLocaleTimeString()}
                              </span>
                              <span className={
                                log.type === 'error' ? 'text-red-700 dark:text-red-400 font-medium' :
                                log.type === 'success' ? 'text-green-700 dark:text-green-400 font-medium' :
                                log.type === 'warning' ? 'text-orange-700 dark:text-orange-400 font-medium' :
                                'text-foreground/80 dark:text-foreground/70'
                              }>
                                {log.message}
                              </span>
                            </div>
                          ))}
                          <div ref={logsEndRef} />
                        </>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
              
              {/* Progress Tracker */}
              {progressTracker}
            </div>
          </div>
        </TabsContent>

        {/* Tab: Manual */}
        <TabsContent value="manual" className="mt-6 w-full min-w-0">
          <ManualInstallationGuide
            migrations={migrations}
            moduleName={moduleName}
          />
        </TabsContent>
      </Tabs>

      {/* Alert de documentação - padrão para todos */}
      {documentationPath && (
        <Alert className="border-border/60 dark:border-border/40 bg-muted/30 dark:bg-muted/20">
          <Info className="h-4 w-4 text-primary dark:text-primary" />
          <AlertDescription className="text-foreground dark:text-foreground/90">
            <strong className="font-bold">Documentação Completa:</strong> Consulte{' '}
            <code className="bg-muted dark:bg-muted/50 px-1.5 py-0.5 rounded text-xs text-foreground dark:text-foreground">
              {documentationPath}
            </code>{' '}
            para instruções detalhadas de instalação manual e troubleshooting.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}

