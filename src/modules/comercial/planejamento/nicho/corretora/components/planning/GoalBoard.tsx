/**
 * Board de Metas - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Progress } from "@/core/ui/library/progress";
import { Target, TrendingUp, Calendar, Flag, Plus } from 'lucide-react';
import { useStrategicGoals, StrategicGoal } from '../../hooks/usePlanning';
import { formatCurrency } from '../../utils/formatters';

const categoryColors = {
  financial: 'bg-[--color-success]',
  commercial: 'bg-[--color-primary]',
  operational: 'bg-[--color-warning]',
  strategic: 'bg-[--color-primary]/70',
};

const categoryLabels = {
  financial: 'Financeiro',
  commercial: 'Comercial',
  operational: 'Operacional',
  strategic: 'Estratégico',
};

const priorityColors = {
  low: 'bg-[--color-muted-foreground]',
  medium: 'bg-[--color-warning]',
  high: 'bg-[--color-warning]',
  critical: 'bg-[--color-destructive]',
};

const statusLabels = {
  draft: 'Rascunho',
  active: 'Ativo',
  completed: 'Concluído',
  paused: 'Pausado',
  cancelled: 'Cancelado',
};

export const GoalBoard = () => {
  const { data: goals, isLoading } = useStrategicGoals();
  const [selectedGoal, setSelectedGoal] = useState<StrategicGoal | null>(null);

  if (isLoading) {
    return <div className="flex justify-center p-8 text-[--color-muted-foreground]">Carregando metas...</div>;
  }

  const calculateProgress = (current: number, target?: number) => {
    if (!target || target === 0) return 0;
    return Math.min((current / target) * 100, 100);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-[--color-foreground]">Metas Estratégicas</h2>
        <Button onClick={() => setSelectedGoal({} as StrategicGoal)} className="bg-[--color-primary] text-white">
          <Plus className="h-4 w-4 mr-2" />
          Nova Meta
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {goals?.map((goal) => {
          const progress = calculateProgress(goal.current_value, goal.target_value);
          
          return (
            <Card key={goal.id} className="relative bg-[--color-card] border-[--color-border] hover:shadow-md transition-shadow">
              <div className={`absolute top-0 left-0 right-0 h-1 ${categoryColors[goal.category]} rounded-t`} />
              
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Target className="h-5 w-5 text-[--color-primary]" />
                    <CardTitle className="text-lg text-[--color-foreground]">{goal.title}</CardTitle>
                  </div>
                  <Badge className={`${priorityColors[goal.priority]} text-white`}>
                    {goal.priority}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {goal.description && (
                  <p className="text-[--color-muted-foreground] text-sm line-clamp-2">
                    {goal.description}
                  </p>
                )}

                <div className="space-y-2">
                  <div className="flex justify-between text-sm text-[--color-foreground]">
                    <span>Progresso</span>
                    <span>{progress.toFixed(1)}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                  
                  <div className="flex justify-between text-sm text-[--color-muted-foreground]">
                    <span>Atual: {goal.current_value} {goal.unit}</span>
                    {goal.target_value && (
                      <span>Meta: {goal.target_value} {goal.unit}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[--color-border]">
                  <Badge variant="outline" className="bg-[--color-muted]">
                    {categoryLabels[goal.category]}
                  </Badge>
                  <div className="flex items-center gap-2 text-xs text-[--color-muted-foreground]">
                    <Calendar className="h-3 w-3" />
                    {new Date(goal.target_date).toLocaleDateString('pt-BR')}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedGoal(goal)}
                    className="flex-1 bg-[--color-background] border-[--color-border] text-[--color-foreground]"
                  >
                    <TrendingUp className="h-3 w-3 mr-1" />
                    Atualizar
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {(!goals || goals.length === 0) && (
          <div className="col-span-full text-center py-12">
            <Target className="h-12 w-12 mx-auto mb-4 text-[--color-muted-foreground] opacity-50" />
            <h3 className="text-lg font-semibold text-[--color-foreground] mb-2">Nenhuma meta encontrada</h3>
            <p className="text-[--color-muted-foreground] mb-4">
              Comece criando sua primeira meta estratégica
            </p>
            <Button onClick={() => setSelectedGoal({} as StrategicGoal)} className="bg-[--color-primary] text-white">
              <Plus className="h-4 w-4 mr-2" />
              Nova Meta
            </Button>
          </div>
        )}
      </div>

      {/* Modal placeholder */}
      {selectedGoal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md m-4 bg-[--color-card] border-[--color-border]">
            <CardHeader>
              <CardTitle className="text-[--color-foreground]">
                {selectedGoal.id ? 'Atualizar Meta' : 'Nova Meta'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[--color-muted-foreground] mb-4">
                Formulário de criação/edição será implementado aqui
              </p>
              <Button onClick={() => setSelectedGoal(null)} variant="outline" className="bg-[--color-background] border-[--color-border] text-[--color-foreground]">
                Fechar
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

