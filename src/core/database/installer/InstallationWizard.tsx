import React from 'react';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { 
  Play, 
  Trash2, 
  AlertTriangle,
  Database
} from 'lucide-react';

interface InstallationWizardProps {
  isRunning: boolean;
  isInstalled: boolean;
  hasVerified: boolean;
  onInstall: () => void;
  onRollback: () => void;
}

export const InstallationWizard: React.FC<InstallationWizardProps> = ({
  isRunning,
  isInstalled,
  hasVerified,
  onInstall,
  onRollback,
}) => {
  // Só renderiza se passou pela verificação e não está instalado
  if (!hasVerified || isInstalled) {
    return null;
  }

  return (
    <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-foreground dark:text-foreground">
          <Database className="h-5 w-5 text-primary dark:text-primary" />
          Ações de Instalação
        </CardTitle>
        <CardDescription className="text-muted-foreground dark:text-muted-foreground/80">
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
          <Alert className="mt-4 border-orange-200 dark:border-orange-800/50 bg-orange-50 dark:bg-orange-950/30">
            <AlertTriangle className="h-4 w-4 text-orange-600 dark:text-orange-500" />
            <AlertDescription className="text-orange-800 dark:text-orange-300">
              <strong>Atenção:</strong> Remover o Core Database irá deletar TODAS as tabelas, incluindo dados de usuários. Esta ação não pode ser desfeita!
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
};
