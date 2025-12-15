
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Progress } from "@/core/ui/library/progress";
import { Target, TrendingUp, Calendar, Flag } from 'lucide-react';
import { useStrategicGoals, StrategicGoal } from '@/modules/gestao/gestao/gestao/nicho/madereira/planejamento/hooks/usePlanning';
import { CreateGoalModal } from './CreateGoalModal';
import { UpdateProgressModal } from './UpdateProgressModal';

const categoryColors = {
  financial: 'bg-green-500',
  commercial: 'bg-blue-500',
  operational: 'bg-orange-500',
  strategic: 'bg-purple-500',
};

const categoryLabels = {
  financial: 'Financeiro',
  commercial: 'Comercial',
  operational: 'Operacional',
  strategic: 'Estratégico',
};

const priorityColors = {
  low: 'bg-gray-500',
  medium: 'bg-yellow-500',
  high: 'bg-orange-500',
  critical: 'bg-red-500',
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
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<StrategicGoal | null>(null);

  if (isLoading) {
    return <div className="flex justify-center p-8">Carregando metas...</div>;
  }

  const calculateProgress = (current: number, target?: number) => {
    if (!target || target === 0) return 0;
    return Math.min((current / target) * 100, 100);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Metas Estratégicas</h2>
        <Button onClick={() => setIsCreateModalOpen(true)}>Nova Meta</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {goals?.map((goal) => {
          const progress = calculateProgress(goal.current_value, goal.target_value);
          
          return (
            <Card key={goal.id} className="relative">
              <div className={`absolute top-0 left-0 right-0 h-1 ${categoryColors[goal.category]} rounded-t`} />
              
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    <CardTitle className="text-lg">{goal.title}</CardTitle>
                  </div>
                  <Badge className={`${priorityColors[goal.priority]} text-white`}>
                    {goal.priority}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <p className="text-muted-foreground dark:text-muted-foreground/80 text-sm line-clamp-2">
                  {goal.description}
                </p>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progresso</span>
                    <span>{progress.toFixed(1)}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                  
                  <div className="flex justify-between text-sm text-muted-foreground dark:text-muted-foreground/70">
                    <span>Atual: {goal.current_value} {goal.unit}</span>
                    {goal.target_value && (
                      <span>Meta: {goal.target_value} {goal.unit}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <Badge variant="outline">
                    {categoryLabels[goal.category]}
                  </Badge>
                  
                  <div className="flex items-center gap-1 text-muted-foreground dark:text-muted-foreground/70">
                    <Calendar className="h-4 w-4" />
                    {new Date(goal.target_date).toLocaleDateString('pt-BR')}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="flex-1"
                    onClick={() => {
                      setSelectedGoal(goal);
                      setIsUpdateModalOpen(true);
                    }}
                  >
                    <TrendingUp className="h-4 w-4 mr-1" />
                    Atualizar
                  </Button>
                  <Button size="sm" variant="outline">
                    <Flag className="h-4 w-4" />
                  </Button>
                </div>

                <Badge 
                  variant={goal.status === 'active' ? 'default' : 'secondary'}
                  className="w-full justify-center"
                >
                  {statusLabels[goal.status]}
                </Badge>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {!goals?.length && (
        <Card>
          <CardContent className="text-center py-12">
            <Target className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhuma meta criada</h3>
            <p className="text-muted-foreground dark:text-muted-foreground/70 mb-4">
              Comece criando suas metas estratégicas para acompanhar o progresso
            </p>
            <Button onClick={() => setIsCreateModalOpen(true)}>Criar Primeira Meta</Button>
          </CardContent>
        </Card>
      )}

      <CreateGoalModal 
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />

      <UpdateProgressModal 
        isOpen={isUpdateModalOpen}
        onClose={() => {
          setIsUpdateModalOpen(false);
          setSelectedGoal(null);
        }}
        goal={selectedGoal}
      />
    </div>
  );
};
