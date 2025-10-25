import React from 'react';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { ScrollArea } from '@/core/ui/library/scroll-area';
import { Badge } from '@/core/ui/library/badge';
import { 
  Play, 
  RotateCcw, 
  Trash2, 
  AlertTriangle, 
  Info, 
  CheckCircle2,
  Database
} from 'lucide-react';
import { InstallationLog } from './useInstallation';

interface InstallationWizardProps {
  logs: InstallationLog[];
  isRunning: boolean;
  isInstalled: boolean;
  onInstall: () => void;
  onRollback: () => void;
  onClearLogs: () => void;
}

export const InstallationWizard: React.FC<InstallationWizardProps> = ({
  logs,
  isRunning,
  isInstalled,
  onInstall,
  onRollback,
  onClearLogs,
}) => {
  const getLogIcon = (level: InstallationLog['level']) => {
    switch (level) {
      case 'success':
        return <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />;
      case 'error':
        return <AlertTriangle className="h-4 w-4 text-red-600 flex-shrink-0" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-orange-600 flex-shrink-0" />;
      default:
        return <Info className="h-4 w-4 text-blue-600 flex-shrink-0" />;
    }
  };

  const getLogColor = (level: InstallationLog['level']) => {
    switch (level) {
      case 'success':
        return 'text-green-700';
      case 'error':
        return 'text-red-700';
      case 'warning':
        return 'text-orange-700';
      default:
        return 'text-gray-700';
    }
  };

  return (
    <div className="space-y-4">
      {/* Ações Principais */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5 text-blue-600" />
            Ações de Instalação
          </CardTitle>
          <CardDescription>
            Gerencie a instalação do Core Database
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Button
              onClick={onInstall}
              disabled={isRunning || isInstalled}
              className="flex-1"
            >
              <Play className="h-4 w-4 mr-2" />
              {isInstalled ? 'Já Instalado' : 'Iniciar Instalação'}
            </Button>
            
            {isInstalled && (
              <Button
                onClick={onRollback}
                disabled={isRunning}
                variant="destructive"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Remover Core
              </Button>
            )}
          </div>
          
          {isInstalled && (
            <Alert className="mt-4 border-orange-200 bg-orange-50">
              <AlertTriangle className="h-4 w-4 text-orange-600" />
              <AlertDescription className="text-orange-800">
                <strong>Atenção:</strong> Remover o Core Database irá deletar TODAS as tabelas, incluindo dados de usuários. Esta ação não pode ser desfeita!
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Console de Logs */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Console de Logs</CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="outline">
                {logs.length} logs
              </Badge>
              {logs.length > 0 && (
                <Button
                  onClick={onClearLogs}
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                >
                  <RotateCcw className="h-3 w-3 mr-1" />
                  Limpar
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[300px] w-full rounded-lg border bg-slate-50 p-4">
            {logs.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Info className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Nenhum log ainda</p>
                <p className="text-xs">Logs aparecerão aqui durante a instalação</p>
              </div>
            ) : (
              <div className="space-y-2 font-mono text-xs">
                {logs.map((log, index) => (
                  <div key={index} className="flex items-start gap-2">
                    {getLogIcon(log.level)}
                    <div className="flex-1">
                      <span className="text-gray-500">
                        [{log.timestamp.toLocaleTimeString('pt-BR')}]
                      </span>
                      {' '}
                      <span className={getLogColor(log.level)}>
                        {log.message}
                      </span>
                      {log.migration && (
                        <span className="text-gray-400 ml-2">
                          (Migration {log.migration})
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
};

