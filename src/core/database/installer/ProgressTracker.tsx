import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { CheckCircle, Circle, XCircle, Loader2, AlertCircle } from 'lucide-react';
import { Badge } from '@/core/ui/library/badge';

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
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-red-600" />;
      case 'running':
        return <Loader2 className="h-5 w-5 text-blue-600 animate-spin" />;
      case 'skipped':
        return <AlertCircle className="h-5 w-5 text-yellow-600" />;
      default:
        return <Circle className="h-5 w-5 text-slate-300" />;
    }
  };

  const getStatusBadge = (status: Migration['status']) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-green-600 text-white text-xs">Sucesso</Badge>;
      case 'error':
        return <Badge className="bg-red-600 text-white text-xs">Erro</Badge>;
      case 'running':
        return <Badge className="bg-blue-600 text-white text-xs">Executando...</Badge>;
      case 'skipped':
        return <Badge className="bg-yellow-600 text-white text-xs">Pulado</Badge>;
      default:
        return <Badge variant="outline" className="text-xs">Pendente</Badge>;
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      schema: 'bg-blue-100 text-blue-700',
      auth: 'bg-purple-100 text-purple-700',
      security: 'bg-red-100 text-red-700',
      access: 'bg-green-100 text-green-700',
      storage: 'bg-orange-100 text-orange-700',
      data: 'bg-pink-100 text-pink-700',
    };
    return colors[category] || 'bg-slate-100 text-slate-700';
  };

  return (
    <Card className="border-slate-200/60 shadow-md h-full">
      <CardHeader className="bg-gradient-to-r from-blue-50/50 via-white to-purple-50/50 border-b border-slate-200/60 pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Loader2 className="h-4 w-4 text-blue-600" />
          Progresso da Instalação
        </CardTitle>
        <p className="text-xs text-muted-foreground mt-1">
          {currentStep > 0 ? `Executando migration ${currentStep} de ${migrations.length}` : 'Aguardando início da instalação'}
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
                  p-3 rounded-lg border transition-all duration-200
                  ${isActive ? 'border-blue-400 bg-blue-50 shadow-sm' : 'border-slate-200 bg-white'}
                  ${migration.status === 'success' ? 'border-green-300 bg-green-50' : ''}
                  ${migration.status === 'error' ? 'border-red-300 bg-red-50' : ''}
                `}
              >
                <div className="flex items-start gap-3">
                  {/* Ícone de Status */}
                  <div className="flex-shrink-0 mt-0.5">
                    {getStatusIcon(migration.status)}
                  </div>

                  {/* Conteúdo */}
                  <div className="flex-1 min-w-0">
                    {/* Cabeçalho */}
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex-1">
                        <h4 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                          <span className="text-slate-400 font-mono">#{migration.id}</span>
                          {migration.name}
                        </h4>
                      </div>
                      {getStatusBadge(migration.status)}
                    </div>

                    {/* Descrição */}
                    <p className="text-xs text-slate-600 mb-2">
                      {migration.description}
                    </p>

                    {/* Categoria */}
                    <Badge variant="outline" className={`text-xs ${getCategoryColor(migration.category)}`}>
                      {migration.category}
                    </Badge>

                    {/* Erro (se houver) */}
                    {migration.error && (
                      <div className="mt-2 p-2 bg-red-100 border border-red-300 rounded text-xs text-red-800">
                        <strong>Erro:</strong> {migration.error}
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
          <div className="mt-4 pt-4 border-t border-slate-200">
            <div className="grid grid-cols-4 gap-2 text-center">
              <div>
                <div className="text-lg font-bold text-green-600">
                  {migrations.filter(m => m.status === 'success').length}
                </div>
                <div className="text-xs text-slate-600">Sucesso</div>
              </div>
              <div>
                <div className="text-lg font-bold text-blue-600">
                  {migrations.filter(m => m.status === 'running').length}
                </div>
                <div className="text-xs text-slate-600">Executando</div>
              </div>
              <div>
                <div className="text-lg font-bold text-slate-400">
                  {migrations.filter(m => m.status === 'pending').length}
                </div>
                <div className="text-xs text-slate-600">Pendente</div>
              </div>
              <div>
                <div className="text-lg font-bold text-red-600">
                  {migrations.filter(m => m.status === 'error').length}
                </div>
                <div className="text-xs text-slate-600">Erro</div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

