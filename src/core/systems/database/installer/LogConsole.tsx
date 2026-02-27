import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Badge } from "@/core/ui/library/badge";
import { 
  AlertTriangle, 
  CheckCircle2, 
  Info, 
  RotateCcw
} from 'lucide-react';
import { InstallationLog } from './useInstallation';

interface LogConsoleProps {
  logs: InstallationLog[];
  onClearLogs: () => void;
}

export const LogConsole: React.FC<LogConsoleProps> = ({ logs, onClearLogs }) => {
  const getLogIcon = (level: InstallationLog['level']) => {
    switch (level) {
      case 'success':
        return <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-500 flex-shrink-0" />;
      case 'error':
        return <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-500 flex-shrink-0" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-orange-600 dark:text-orange-500 flex-shrink-0" />;
      default:
        return <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />;
    }
  };

  const getLogColor = (level: InstallationLog['level']) => {
    switch (level) {
      case 'success':
        return 'text-green-700 dark:text-green-400';
      case 'error':
        return 'text-red-700 dark:text-red-400';
      case 'warning':
        return 'text-orange-700 dark:text-orange-400';
      default:
        return 'text-foreground dark:text-foreground/80';
    }
  };

  return (
    <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base text-foreground dark:text-foreground">Console de Logs</CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="border-border/60 dark:border-border/50 text-foreground dark:text-foreground">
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
        <ScrollArea className="h-[300px] w-full rounded-lg border border-border/60 dark:border-border/40 bg-muted/30 dark:bg-muted/20 p-4">
          {logs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground dark:text-muted-foreground/70">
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
                    <span className="text-muted-foreground dark:text-muted-foreground/70">
                      [{log.timestamp.toLocaleTimeString('pt-BR')}]
                    </span>
                    {' '}
                    <span className={getLogColor(log.level)}>
                      {log.message}
                    </span>
                    {log.migration && (
                      <span className="text-muted-foreground/60 dark:text-muted-foreground/50 ml-2">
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
  );
};

