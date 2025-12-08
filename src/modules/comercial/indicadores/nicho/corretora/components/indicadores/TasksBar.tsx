/**
 * TasksBar - Componente para exibir barra de progresso de tarefas
 * Adaptado para o design system do Baron Hub
 */

import React from 'react';
import { Progress } from '@/core/ui/library/progress';
import { Badge } from '@/core/ui/library/badge';
import { CheckCircle, Clock, AlertTriangle } from 'lucide-react';

interface TasksBarProps {
  acompanhar: number;
  retomar: number;
  total: number;
}

export function TasksBar({ acompanhar, retomar, total }: TasksBarProps) {
  const concluidas = total - acompanhar - retomar;
  
  const getPercentage = (value: number) => {
    if (total === 0) return 0;
    return (value / total) * 100;
  };

  const acompanharPercentage = getPercentage(acompanhar);
  const retomarPercentage = getPercentage(retomar);
  const concluidasPercentage = getPercentage(concluidas);

  if (total === 0) {
    return (
      <div className="text-slate-400 text-center py-4">
        <div className="text-sm">Nenhuma tarefa encontrada</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Barras de Progresso Empilhadas */}
      <div className="space-y-3">
        {/* Acompanhar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-400" />
            <span className="text-sm text-slate-300">Acompanhar</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-400">
              {acompanhar.toLocaleString('pt-BR')}
            </span>
            <Badge variant="outline" className="h-5 px-2 text-xs bg-blue-500/20 text-blue-300 border-blue-500/30">
              {acompanharPercentage.toFixed(1)}%
            </Badge>
          </div>
        </div>
        <Progress 
          value={acompanharPercentage} 
          className="h-2 bg-slate-700"
          style={{
            '--progress-background': 'rgb(59 130 246)', // blue-500
          } as React.CSSProperties}
        />

        {/* Retomar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span className="text-sm text-slate-300">Retomar</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-400">
              {retomar.toLocaleString('pt-BR')}
            </span>
            <Badge variant="outline" className="h-5 px-2 text-xs bg-amber-500/20 text-amber-300 border-amber-500/30">
              {retomarPercentage.toFixed(1)}%
            </Badge>
          </div>
        </div>
        <Progress 
          value={retomarPercentage} 
          className="h-2 bg-slate-700"
          style={{
            '--progress-background': 'rgb(245 158 11)', // amber-500
          } as React.CSSProperties}
        />

        {/* Concluídas */}
        {concluidas > 0 && (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-400" />
                <span className="text-sm text-slate-300">Concluídas</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-400">
                  {concluidas.toLocaleString('pt-BR')}
                </span>
                <Badge variant="outline" className="h-5 px-2 text-xs bg-green-500/20 text-green-300 border-green-500/30">
                  {concluidasPercentage.toFixed(1)}%
                </Badge>
              </div>
            </div>
            <Progress 
              value={concluidasPercentage} 
              className="h-2 bg-slate-700"
              style={{
                '--progress-background': 'rgb(34 197 94)', // green-500
              } as React.CSSProperties}
            />
          </>
        )}
      </div>

      {/* Barra Visual Combinada */}
      <div className="mt-4">
        <div className="text-xs text-slate-400 mb-2">Distribuição Visual</div>
        <div className="flex h-3 rounded-full overflow-hidden bg-slate-700">
          {/* Acompanhar */}
          {acompanhar > 0 && (
            <div
              className="bg-blue-500 transition-all duration-300"
              style={{ width: `${acompanharPercentage}%` }}
              title={`Acompanhar: ${acompanhar} (${acompanharPercentage.toFixed(1)}%)`}
            />
          )}
          
          {/* Retomar */}
          {retomar > 0 && (
            <div
              className="bg-amber-500 transition-all duration-300"
              style={{ width: `${retomarPercentage}%` }}
              title={`Retomar: ${retomar} (${retomarPercentage.toFixed(1)}%)`}
            />
          )}
          
          {/* Concluídas */}
          {concluidas > 0 && (
            <div
              className="bg-green-500 transition-all duration-300"
              style={{ width: `${concluidasPercentage}%` }}
              title={`Concluídas: ${concluidas} (${concluidasPercentage.toFixed(1)}%)`}
            />
          )}
        </div>
      </div>

      {/* Resumo */}
      <div className="pt-2 border-t border-slate-700/50">
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-400">Total de tarefas:</span>
          <span className="text-slate-300 font-medium">
            {total.toLocaleString('pt-BR')}
          </span>
        </div>
        
        {total > 0 && (
          <div className="flex justify-between items-center text-xs mt-1">
            <span className="text-slate-400">Taxa de conclusão:</span>
            <span className="text-green-400 font-medium">
              {concluidasPercentage.toFixed(1)}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

