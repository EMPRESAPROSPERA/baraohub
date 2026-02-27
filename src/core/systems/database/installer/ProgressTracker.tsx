import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { AlertCircle, CheckCircle, Circle, Loader2, XCircle } from 'lucide-react';
import { Badge } from "@/core/ui/library/badge";

interface Migration {
  id: string;
  name: string;
  description: string;
  category: string;
  status: 'pending' | 'running' | 'success' | 'error' | 'skipped';
  error?: string;
}

interface ProgressTrackerProps {
  migrations: Migration[];
  currentStep: number;
}

export function ProgressTracker({ migrations, currentStep }: ProgressTrackerProps) {
  const getStatusIcon = (status: Migration['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400 font-bold" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-red-600 dark:text-red-400 font-bold" />;
      case 'running':
        return <Loader2 className="h-5 w-5 text-primary dark:text-primary animate-spin font-bold" />;
      case 'skipped':
        return <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 font-bold" />;
      default:
        return <Circle className="h-5 w-5 text-muted-foreground/50 dark:text-foreground/40" />;
    }
  };

  const getStatusBadge = (status: Migration['status']) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-gradient-to-r from-green-600 to-green-500 dark:from-green-500 dark:to-green-400 text-white dark:text-black text-xs border-0 font-bold shadow-sm">Sucesso</Badge>;
      case 'error':
        return <Badge className="bg-gradient-to-r from-red-600 to-red-500 dark:from-red-500 dark:to-red-400 text-white dark:text-white text-xs border-0 font-bold shadow-sm">Erro</Badge>;
      case 'running':
        return <Badge className="bg-gradient-to-r from-primary to-primary-gradient text-white dark:text-white text-xs border-0 font-bold shadow-sm">Executando...</Badge>;
      case 'skipped':
        return <Badge className="bg-gradient-to-r from-yellow-600 to-yellow-500 dark:from-yellow-500 dark:to-yellow-400 text-white dark:text-black text-xs border-0 font-bold shadow-sm">Pulado</Badge>;
      default:
        return <Badge variant="outline" className="text-xs border-border dark:border-foreground/40 text-muted-foreground dark:text-foreground/70 font-medium bg-background dark:bg-card">Pendente</Badge>;
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      schema: 'bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 border-blue-400 dark:border-blue-500 font-semibold',
      auth: 'bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300 border-purple-400 dark:border-purple-500 font-semibold',
      security: 'bg-red-100 dark:bg-red-500/20 text-red-800 dark:text-red-300 border-red-400 dark:border-red-500 font-semibold',
      access: 'bg-green-100 dark:bg-green-500/20 text-green-800 dark:text-green-300 border-green-400 dark:border-green-500 font-semibold',
      storage: 'bg-orange-100 dark:bg-orange-500/20 text-orange-800 dark:text-orange-300 border-orange-400 dark:border-orange-500 font-semibold',
      data: 'bg-pink-100 dark:bg-pink-500/20 text-pink-800 dark:text-pink-300 border-pink-400 dark:border-pink-500 font-semibold',
    };
    return colors[category] || 'bg-muted/50 dark:bg-muted/40 text-foreground dark:text-foreground border-border dark:border-foreground/40 font-medium';
  };

  return (
    <Card className="border-border dark:border-border/80 bg-gradient-to-br from-background via-card to-muted/30 dark:from-card dark:via-muted/20 dark:to-background shadow-lg h-full">
      <CardHeader className="bg-gradient-to-r from-primary/5 via-muted/30 to-primary/5 dark:from-primary/10 dark:via-muted/30 dark:to-primary/10 border-b-2 border-primary/20 dark:border-primary/30 pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-bold text-foreground dark:text-foreground">
          <Loader2 className="h-5 w-5 text-primary dark:text-primary" />
          Progresso da Instala��o
        </CardTitle>
        <p className="text-xs text-muted-foreground dark:text-foreground/70 mt-1 font-medium">
          {currentStep > 0 ? `Executando migration ${currentStep} de ${migrations.length}` : 'Aguardando in�cio da instala��o'}
        </p>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="space-y-3">
          {migrations.map((migration, index) => {
            const isActive = index === currentStep - 1;
            
            return (
              <div
                key={migration.id}
                className={`
                  p-4 rounded-lg border-2 transition-all duration-200
                  ${isActive ? 'border-primary dark:border-primary bg-primary/10 dark:bg-primary/20 shadow-md' : 'border-border dark:border-border/80 bg-card dark:bg-card/80'}
                  ${migration.status === 'success' ? 'border-green-400 dark:border-green-500 bg-green-50 dark:bg-green-500/20' : ''}
                  ${migration.status === 'error' ? 'border-red-400 dark:border-red-500 bg-red-50 dark:bg-red-500/20' : ''}
                `}
              >
                <div className="flex items-start gap-3">
                  {/* �cone de Status */}
                  <div className="flex-shrink-0 mt-0.5">
                    {getStatusIcon(migration.status)}
                  </div>

                  {/* Conte�do */}
                  <div className="flex-1 min-w-0">
                    {/* Cabe�alho */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex-1">
                        <h4 className="text-sm font-bold text-foreground dark:text-foreground flex items-center gap-2">
                          <span className="text-muted-foreground dark:text-foreground/60 font-mono font-bold">#{migration.id}</span>
                          {migration.name}
                        </h4>
                      </div>
                      {getStatusBadge(migration.status)}
                    </div>

                    {/* Descri��o */}
                    <p className="text-xs text-muted-foreground dark:text-foreground/70 mb-2 font-medium">
                      {migration.description}
                    </p>

                    {/* Categoria */}
                    <Badge variant="outline" className={`text-xs ${getCategoryColor(migration.category)}`}>
                      {migration.category}
                    </Badge>

                    {/* Erro (se houver) */}
                    {migration.error && (
                      <div className="mt-3 p-3 bg-red-100 dark:bg-red-500/20 border-2 border-red-400 dark:border-red-500 rounded-lg text-xs text-red-900 dark:text-red-200 font-medium">
                        <strong className="font-bold">Erro:</strong> {migration.error}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Resumo */}
        {migrations.length > 0 && (
          <div className="mt-4 pt-4 border-t-2 border-border dark:border-border/80">
            <div className="grid grid-cols-4 gap-3 text-center">
              <div className="p-2 rounded-lg bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30">
                <div className="text-2xl font-extrabold text-green-700 dark:text-green-400">
                  {migrations.filter(m => m.status === 'success').length}
                </div>
                <div className="text-xs text-green-700 dark:text-green-300 font-semibold mt-1">Sucesso</div>
              </div>
              <div className="p-2 rounded-lg bg-primary/5 dark:bg-primary/10 border border-primary/30 dark:border-primary/40">
                <div className="text-2xl font-extrabold text-primary dark:text-primary">
                  {migrations.filter(m => m.status === 'running').length}
                </div>
                <div className="text-xs text-primary dark:text-primary font-semibold mt-1">Executando</div>
              </div>
              <div className="p-2 rounded-lg bg-muted/50 dark:bg-muted/30 border border-border dark:border-border/60">
                <div className="text-2xl font-extrabold text-muted-foreground dark:text-foreground/60">
                  {migrations.filter(m => m.status === 'pending').length}
                </div>
                <div className="text-xs text-muted-foreground dark:text-foreground/70 font-semibold mt-1">Pendente</div>
              </div>
              <div className="p-2 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30">
                <div className="text-2xl font-extrabold text-red-700 dark:text-red-400">
                  {migrations.filter(m => m.status === 'error').length}
                </div>
                <div className="text-xs text-red-700 dark:text-red-300 font-semibold mt-1">Erro</div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

