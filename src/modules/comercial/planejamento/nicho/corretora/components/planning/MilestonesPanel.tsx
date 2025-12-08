/**
 * Painel de Marcos - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Progress } from "@/core/ui/library/progress";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Calendar, Flag, Plus, Info } from 'lucide-react';
import { useStrategicGoals, useMilestones } from '../../hooks/usePlanning';

const statusLabels = {
  pending: 'Pendente',
  in_progress: 'Em Progresso',
  completed: 'Concluído',
  overdue: 'Atrasado',
};

const statusColors = {
  pending: 'bg-[--color-muted-foreground]',
  in_progress: 'bg-[--color-primary]',
  completed: 'bg-[--color-success]',
  overdue: 'bg-[--color-destructive]',
};

export const MilestonesPanel = () => {
  const [selectedGoalId, setSelectedGoalId] = useState<string>('');
  const { data: goals } = useStrategicGoals();
  const { data: milestones } = useMilestones(selectedGoalId);

  const activeGoals = goals?.filter(goal => goal.status === 'active') || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-[--color-foreground]">Marcos e Entregas</h2>
        <Button 
          onClick={() => {/* TODO: Abrir modal de criação */}}
          disabled={!selectedGoalId}
          className="bg-[--color-primary] text-white"
        >
          <Plus className="h-4 w-4 mr-2" />
          Novo Marco
        </Button>
      </div>

      {!selectedGoalId && activeGoals.length > 0 && (
        <Alert className="bg-[--color-muted]/50 border-[--color-border]">
          <Info className="h-4 w-4 text-[--color-primary]" />
          <AlertDescription className="text-[--color-foreground]">
            Selecione uma meta abaixo para criar e gerenciar marcos específicos para ela.
          </AlertDescription>
        </Alert>
      )}

      {activeGoals.length === 0 ? (
        <Card className="bg-[--color-card] border-[--color-border]">
          <CardContent className="text-center py-12">
            <Flag className="h-12 w-12 mx-auto text-[--color-muted-foreground] mb-4 opacity-50" />
            <h3 className="text-lg font-semibold text-[--color-foreground] mb-2">Nenhuma meta ativa</h3>
            <p className="text-[--color-muted-foreground]">
              Crie uma meta ativa para poder adicionar marcos
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {activeGoals.map((goal) => (
              <Button
                key={goal.id}
                variant={selectedGoalId === goal.id ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedGoalId(goal.id)}
                className={
                  selectedGoalId === goal.id
                    ? "bg-[--color-primary] text-white"
                    : "bg-[--color-background] border-[--color-border] text-[--color-foreground]"
                }
              >
                {goal.title}
              </Button>
            ))}
          </div>

          {selectedGoalId && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {milestones?.map((milestone) => (
                <Card key={milestone.id} className="bg-[--color-card] border-[--color-border]">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg text-[--color-foreground]">{milestone.title}</CardTitle>
                      <Badge className={`${statusColors[milestone.status]} text-white`}>
                        {statusLabels[milestone.status]}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {milestone.description && (
                      <p className="text-sm text-[--color-muted-foreground]">
                        {milestone.description}
                      </p>
                    )}
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm text-[--color-foreground]">
                        <span>Progresso</span>
                        <span>{milestone.completion_percentage}%</span>
                      </div>
                      <Progress value={milestone.completion_percentage} className="h-2" />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[--color-muted-foreground]">
                      <Calendar className="h-3 w-3" />
                      {new Date(milestone.target_date).toLocaleDateString('pt-BR')}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {(!milestones || milestones.length === 0) && (
                <div className="col-span-full text-center py-8 text-[--color-muted-foreground]">
                  Nenhum marco encontrado para esta meta
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

