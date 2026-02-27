import React from 'react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { 
  AlertTriangle, 
  Code, 
  Database, 
  FileCode,
  Play,
  RefreshCw,
  Trash2
} from 'lucide-react';

interface InstallationWizardProps {
  isRunning: boolean;
  isInstalled: boolean;
  hasVerified: boolean;
  onInstall: () => void;
  onRollback: () => void;
  isModuleInstallation?: boolean; // true = instala��o manual apenas
  moduleName?: string;
}

export const InstallationWizard: React.FC<InstallationWizardProps> = ({
  isRunning,
  isInstalled,
  hasVerified,
  onInstall,
  onRollback,
  isModuleInstallation = false,
  moduleName = "Core Database"
}) => {
  // S� renderiza se passou pela verifica��o e n�o est� instalado
  if (!hasVerified || isInstalled) {
    return null;
    }

  // Para instala��o de m�dulos (manual apenas)
  if (isModuleInstallation) {
  return (
      <Card className="border-primary/40 dark:border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10 dark:from-primary/10 dark:to-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground dark:text-foreground">
            <Code className="h-5 w-5 text-primary dark:text-primary" />
            Instala��o Manual Necess�ria
          </CardTitle>
          <CardDescription className="text-muted-foreground dark:text-muted-foreground/80">
            Este m�dulo requer instala��o manual via Supabase SQL Editor
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert className="border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30">
            <FileCode className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <AlertDescription className="text-blue-800 dark:text-blue-200">
              <strong className="block mb-2">?? Passo a Passo:</strong>
              <ol className="list-decimal list-inside space-y-1 text-sm">
                <li>Clique na aba <strong>"Instala��o Manual"</strong> acima</li>
                <li>Copie e execute cada migration no <strong>Supabase SQL Editor</strong></li>
                <li>Aguarde confirma��o de sucesso para cada migration</li>
                <li>Volte � aba <strong>"Verificar Status"</strong></li>
                <li>Clique em <strong>"Verificar"</strong> novamente</li>
              </ol>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  // Para Core Database e M�dulos (instala��o autom�tica dispon�vel)
  return (
    <Card className="border-primary/40 dark:border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10 dark:from-primary/10 dark:to-primary/5 shadow-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-foreground dark:text-foreground">
          <Database className="h-5 w-5 text-primary dark:text-primary" />
          A��es de Instala��o
        </CardTitle>
        <CardDescription className="text-muted-foreground dark:text-muted-foreground/80">
          Instala��o autom�tica via sistema Baron Hub
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Alerta informativo */}
        <Alert className="border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30">
          <Database className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <AlertDescription className="text-blue-800 dark:text-blue-200 text-sm">
            <strong>?? Instala��o Autom�tica:</strong> O sistema executar� todas as migrations automaticamente via fun��o <code className="bg-blue-100 dark:bg-blue-900/50 px-1 rounded">exec_sql</code>.
            <div className="mt-2 text-xs">
              <strong>Pr�-requisito:</strong> A fun��o <code>exec_sql</code> deve estar instalada no Supabase.
              Se ainda n�o instalou, execute o arquivo <code>CORRIGIR_EXEC_SQL.sql</code> antes.
            </div>
          </AlertDescription>
        </Alert>

        {/* Bot�es de a��o */}
          <div className="flex gap-2">
            <Button
              onClick={onInstall}
              disabled={isRunning || isInstalled}
            className="flex-1 bg-gradient-to-r from-primary to-primary-gradient hover:from-primary/90 hover:to-primary-gradient/90"
            size="lg"
            >
            {isRunning ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Instalando...
              </>
            ) : (
              <>
              <Play className="h-4 w-4 mr-2" />
                {isInstalled ? 'J� Instalado' : 'Iniciar Instala��o Autom�tica'}
              </>
            )}
            </Button>
            
            {isInstalled && (
              <Button
                onClick={onRollback}
                disabled={isRunning}
                variant="destructive"
              size="lg"
              >
                <Trash2 className="h-4 w-4 mr-2" />
              Remover
              </Button>
            )}
          </div>
          
          {isInstalled && (
          <Alert className="border-orange-200 dark:border-orange-800/50 bg-orange-50 dark:bg-orange-950/30">
            <AlertTriangle className="h-4 w-4 text-orange-600 dark:text-orange-500" />
            <AlertDescription className="text-orange-800 dark:text-orange-300">
              <strong>?? Aten��o:</strong> Remover o {moduleName} ir� deletar TODAS as tabelas e dados relacionados. Esta a��o n�o pode ser desfeita!
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
  );
};
