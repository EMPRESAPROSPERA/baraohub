
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CheckSquare, 
  Calendar, 
  Tag, 
  FileText, 
  BarChart3, 
  Settings,
  Plus,
  TrendingUp
} from 'lucide-react';
import { QuickActionsBar } from './QuickActionsBar';
import { ActivityTimeline } from '../timeline/ActivityTimeline';
import { CreateTaskModal } from '@/modules/comercial/crm/components/CreateTaskModal';
import { ScheduleContactModal } from '@/modules/comercial/crm/components/ScheduleContactModal';
import { TagManager } from '@/shared/components/TagManager';
import { useTasks } from '@/modules/comercial/crm/hooks/useTasks';
import { useScheduledContacts } from '@/modules/comercial/crm/hooks/useScheduledContacts';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface DealActionsPanelProps {
  dealId: string;
  dealTitle?: string;
  dealValue?: number;
  companyName?: string;
}

export const DealActionsPanel: React.FC<DealActionsPanelProps> = ({
  dealId,
  dealTitle,
  dealValue,
  companyName
}) => {
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isTagManagerOpen, setIsTagManagerOpen] = useState(false);
  
  // Safely get data from hooks with fallbacks
  const tasksResult = useTasks(dealId);
  const contactsResult = useScheduledContacts(dealId);
  
  const tasks = tasksResult?.data || [];
  const contacts = contactsResult?.data || [];

  // Garantir que tasks e contacts são arrays válidos antes de filtrar
  const pendingTasks = Array.isArray(tasks) ? tasks.filter(task => task?.status !== 'completed') : [];
  const completedTasks = Array.isArray(tasks) ? tasks.filter(task => task?.status === 'completed') : [];
  const upcomingContacts = Array.isArray(contacts) ? contacts.filter(contact => 
    contact?.status === 'scheduled' && contact?.scheduled_date && new Date(contact.scheduled_date) > new Date()
  ) : [];

  // Early return se dealId não existir
  if (!dealId) {
    return (
      <div className="p-4 text-center text-gray-500">
        <p>ID do negócio não encontrado</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick Actions */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Ações Rápidas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <QuickActionsBar
            dealId={dealId}
            dealTitle={dealTitle}
            clientName={companyName}
            onTagClick={() => setIsTagManagerOpen(true)}
          />
        </CardContent>
      </Card>

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Visão Geral
          </TabsTrigger>
          <TabsTrigger value="tasks" className="flex items-center gap-2">
            <CheckSquare className="h-4 w-4" />
            Tarefas ({pendingTasks.length})
          </TabsTrigger>
          <TabsTrigger value="schedule" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Agenda ({upcomingContacts.length})
          </TabsTrigger>
          <TabsTrigger value="timeline" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Timeline
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Tasks Summary */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <CheckSquare className="h-4 w-4" />
                  Tarefas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Pendentes</span>
                    <Badge variant="secondary">{pendingTasks.length}</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Concluídas</span>
                    <Badge variant="outline">{completedTasks.length}</Badge>
                  </div>
                  <Button 
                    size="sm" 
                    className="w-full mt-3"
                    onClick={() => setIsTaskModalOpen(true)}
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Nova Tarefa
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Schedule Summary */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Agenda
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Próximos</span>
                    <Badge variant="secondary">{upcomingContacts.length}</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Total</span>
                    <Badge variant="outline">{contacts.length}</Badge>
                  </div>
                  <Button 
                    size="sm" 
                    className="w-full mt-3"
                    onClick={() => setIsContactModalOpen(true)}
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Agendar
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Deal Summary */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Negócio
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {dealValue && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Valor</span>
                      <Badge variant="secondary">
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL'
                        }).format(dealValue)}
                      </Badge>
                    </div>
                  )}
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Cliente</span>
                    <span className="text-sm font-medium">{companyName || 'N/A'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tasks Tab */}
        <TabsContent value="tasks" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">Tarefas do Negócio</h3>
            <Button onClick={() => setIsTaskModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Nova Tarefa
            </Button>
          </div>

          <div className="space-y-4">
            {pendingTasks.length > 0 && (
              <div>
                <h4 className="font-medium mb-3 text-orange-600">Pendentes ({pendingTasks.length})</h4>
                <div className="space-y-2">
                  {pendingTasks.map(task => (
                    <Card key={task.id}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <h5 className="font-medium">{task.title}</h5>
                            {task.description && (
                              <p className="text-sm text-muted-foreground mt-1">{task.description}</p>
                            )}
                            {task.due_date && (
                              <p className="text-xs text-muted-foreground mt-2">
                                Vence em: {format(new Date(task.due_date), 'dd/MM/yyyy', { locale: ptBR })}
                              </p>
                            )}
                          </div>
                          <Badge variant={task.priority === 'high' ? 'destructive' : task.priority === 'medium' ? 'default' : 'secondary'}>
                            {task.priority === 'high' ? 'Alta' : task.priority === 'medium' ? 'Média' : 'Baixa'}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {completedTasks.length > 0 && (
              <div>
                <h4 className="font-medium mb-3 text-green-600">Concluídas ({completedTasks.length})</h4>
                <div className="space-y-2">
                  {completedTasks.slice(0, 3).map(task => (
                    <Card key={task.id} className="opacity-75">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <h5 className="font-medium line-through">{task.title}</h5>
                            {task.description && (
                              <p className="text-sm text-muted-foreground mt-1">{task.description}</p>
                            )}
                          </div>
                          <Badge variant="outline">Concluída</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {tasks.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <CheckSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Nenhuma tarefa criada ainda</p>
                <p className="text-sm">Crie a primeira tarefa para este negócio</p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Schedule Tab */}
        <TabsContent value="schedule" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">Agendamentos</h3>
            <Button onClick={() => setIsContactModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Novo Agendamento
            </Button>
          </div>

          <div className="space-y-4">
            {upcomingContacts.length > 0 && (
              <div>
                <h4 className="font-medium mb-3 text-blue-600">Próximos ({upcomingContacts.length})</h4>
                <div className="space-y-2">
                  {upcomingContacts.map(contact => (
                    <Card key={contact.id}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <h5 className="font-medium">{contact.title}</h5>
                            {contact.description && (
                              <p className="text-sm text-muted-foreground mt-1">{contact.description}</p>
                            )}
                            <p className="text-sm font-medium text-blue-600 mt-2">
                              {format(new Date(contact.scheduled_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                            </p>
                          </div>
                          <Badge variant="secondary">{contact.contact_type || 'Reunião'}</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {contacts.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Nenhum agendamento criado ainda</p>
                <p className="text-sm">Agende o primeiro contato para este negócio</p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Timeline Tab */}
        <TabsContent value="timeline" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">Timeline de Atividades</h3>
          </div>
          <ActivityTimeline dealId={dealId} />
        </TabsContent>
      </Tabs>

      {/* Modals - Note: Simplified props to match existing components */}
      {isTaskModalOpen && (
        <CreateTaskModal
          isOpen={isTaskModalOpen}
          onClose={() => setIsTaskModalOpen(false)}
          negocioId={dealId}
        />
      )}

      {isContactModalOpen && (
        <ScheduleContactModal
          isOpen={isContactModalOpen}
          onClose={() => setIsContactModalOpen(false)}
          negocioId={dealId}
        />
      )}

      {isTagManagerOpen && (
        <TagManager />
      )}
    </div>
  );
};
