import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Progress } from "@/core/ui/library/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/core/ui/library/tooltip";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Calendar, Flag, Plus, Info } from 'lucide-react';
import { useStrategicGoals, useMilestones } from '@/modules/gestao/gestao/gestao/nicho/madereira/planejamento/hooks/usePlanning';
import { CreateMilestoneModal } from './CreateMilestoneModal';

const statusLabels = {
  pending: 'Pendente',
  in_progress: 'Em Progresso',
  completed: 'Concluído',
  overdue: 'Atrasado',
};

const statusColors = {
  pending: 'bg-gray-500',
  in_progress: 'bg-blue-500',
  completed: 'bg-green-500',
  overdue: 'bg-red-500',
};

export const MilestonesPanel = () => {
  const [selectedGoalId, setSelectedGoalId] = useState<string>('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const { data: goals } = useStrategicGoals();
  const { data: milestones } = useMilestones(selectedGoalId);

  const activeGoals = goals?.filter(goal => goal.status === 'active') || [];

  return (
    <TooltipProvider>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Marcos e Entregas</h2>
          <Tooltip>
            <TooltipTrigger asChild>
              <div>
                <Button 
                  onClick={() => setIsCreateModalOpen(true)}
                  disabled={!selectedGoalId}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Marco
                </Button>
              </div>
            </TooltipTrigger>
            {!selectedGoalId && (
              <TooltipContent>
                <p>Selecione uma meta para criar marcos</p>
              </TooltipContent>
            )}
          </Tooltip>
        </div>

        {!selectedGoalId && activeGoals.length > 0 && (
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              Selecione uma meta abaixo para criar e gerenciar marcos específicos para ela.
            </AlertDescription>
          </Alert>
        )}

      {activeGoals.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Flag className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhuma meta ativa</h3>
            <p className="text-muted-foreground dark:text-muted-foreground/70">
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
              >
                {goal.title}
              </Button>
            ))}
          </div>

          {selectedGoalId && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {milestones?.map((milestone) => (
                <Card key={milestone.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg">{milestone.title}</CardTitle>
                      <Badge className={`${statusColors[milestone.status]} text-white`}>
                        {statusLabels[milestone.status]}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {milestone.description && (
                      <p className="text-muted-foreground dark:text-muted-foreground/80 text-sm">
                        {milestone.description}
                      </p>
                    )}

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Progresso</span>
                        <span>{milestone.completion_percentage}%</span>
                      </div>
                      <Progress value={milestone.completion_percentage} className="h-2" />
                    </div>

                    <div className="flex items-center gap-1 text-muted-foreground dark:text-muted-foreground/70 text-sm">
                      <Calendar className="h-4 w-4" />
                      {new Date(milestone.target_date).toLocaleDateString('pt-BR')}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {selectedGoalId && (!milestones || milestones.length === 0) && (
            <Card>
              <CardContent className="text-center py-8">
                <Flag className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                <p className="text-muted-foreground dark:text-muted-foreground/70">Nenhum marco criado para esta meta</p>
                <Button 
                  className="mt-2" 
                  size="sm"
                  onClick={() => setIsCreateModalOpen(true)}
                >
                  Criar Primeiro Marco
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <CreateMilestoneModal 
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        goalId={selectedGoalId}
      />
      </div>
    </TooltipProvider>
  );
};