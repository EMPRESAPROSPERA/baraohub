import React from 'react';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { 
  Play, 
  Trash2, 
  AlertTriangle, 
  Database,
  Code,
  FileCode,
  RefreshCw
} from 'lucide-react';

interface InstallationWizardProps {
  isRunning: boolean;
  isInstalled: boolean;
  hasVerified: boolean;
  onInstall: () => void;
  onRollback: () => void;
  isModuleInstallation?: boolean; // true = instalação manual apenas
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
  // Só renderiza se passou pela verificação e não está instalado
  if (!hasVerified || isInstalled) {
    return null;
    }

  // Para instalação de módulos (manual apenas)
  if (isModuleInstallation) {
  return (
      <Card className="border-primary/40 dark:border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10 dark:from-primary/10 dark:to-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground dark:text-foreground">
            <Code className="h-5 w-5 text-primary dark:text-primary" />
            Instalação Manual Necessária
          </CardTitle>
          <CardDescription className="text-muted-foreground dark:text-muted-foreground/80">
            Este módulo requer instalação manual via Supabase SQL Editor
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert className="border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30">
            <FileCode className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <AlertDescription className="text-blue-800 dark:text-blue-200">
              <strong className="block mb-2">?? Passo a Passo:</strong>
              <ol className="list-decimal list-inside space-y-1 text-sm">
                <li>Clique na aba <strong>"Instalação Manual"</strong> acima</li>
                <li>Copie e execute cada migration no <strong>Supabase SQL Editor</strong></li>
                <li>Aguarde confirmação de sucesso para cada migration</li>
                <li>Volte à aba <strong>"Verificar Status"</strong></li>
                <li>Clique em <strong>"Verificar"</strong> novamente</li>
              </ol>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  // Para Core Database e Módulos (instalação automática disponível)
  return (
    <Card className="border-primary/40 dark:border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10 dark:from-primary/10 dark:to-primary/5 shadow-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-foreground dark:text-foreground">
          <Database className="h-5 w-5 text-primary dark:text-primary" />
          Ações de Instalação
        </CardTitle>
        <CardDescription className="text-muted-foreground dark:text-muted-foreground/80">
          Instalação automática via sistema Baron Hub
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Alerta informativo */}
        <Alert className="border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30">
          <Database className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <AlertDescription className="text-blue-800 dark:text-blue-200 text-sm">
            <strong>?? Instalação Automática:</strong> O sistema executará todas as migrations automaticamente via função <code className="bg-blue-100 dark:bg-blue-900/50 px-1 rounded">exec_sql</code>.
            <div className="mt-2 text-xs">
              <strong>Pré-requisito:</strong> A função <code>exec_sql</code> deve estar instalada no Supabase.
              Se ainda não instalou, execute o arquivo <code>CORRIGIR_EXEC_SQL.sql</code> antes.
            </div>
          </AlertDescription>
        </Alert>

        {/* Botões de ação */}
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
                {isInstalled ? 'Já Instalado' : 'Iniciar Instalação Automática'}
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
              <strong>?? Atenção:</strong> Remover o {moduleName} irá deletar TODAS as tabelas e dados relacionados. Esta ação não pode ser desfeita!
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
  );
};
