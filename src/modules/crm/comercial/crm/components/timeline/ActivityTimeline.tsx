import React, { useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  CheckSquare, 
  Calendar, 
  Tag, 
  ArrowRight, 
  FileText, 
  Phone, 
  Mail, 
  Users,
  Filter,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useActivityLog } from '../../hooks/useActivityLog';
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/core/ui/library/collapsible";

interface ActivityTimelineProps {
  dealId: string;
}

const getActivityIcon = (type: string) => {
  switch (type) {
    case 'task':
      return CheckSquare;
    case 'meeting':
      return Calendar;
    case 'tag':
      return Tag;
    case 'stage_change':
      return ArrowRight;
    case 'note':
      return FileText;
    case 'call':
      return Phone;
    case 'email':
      return Mail;
    case 'proposal':
      return Users;
    default:
      return FileText;
  }
};

const getActivityColor = (type: string) => {
  switch (type) {
    case 'task':
      return 'text-blue-500 bg-blue-50';
    case 'meeting':
      return 'text-green-500 bg-green-50';
    case 'tag':
      return 'text-purple-500 bg-purple-50';
    case 'stage_change':
      return 'text-orange-500 bg-orange-50';
    case 'note':
      return 'text-muted-foreground dark:text-muted-foreground/70 bg-gray-50';
    case 'call':
      return 'text-indigo-500 bg-indigo-50';
    case 'email':
      return 'text-pink-500 bg-pink-50';
    case 'proposal':
      return 'text-emerald-500 bg-emerald-50';
    default:
      return 'text-muted-foreground dark:text-muted-foreground/70 bg-gray-50';
  }
};

const getActivityTypeLabel = (type: string) => {
  const labels = {
    task: 'Tarefa',
    meeting: 'Reunião',
    tag: 'Tag',
    stage_change: 'Mudança de Stage',
    note: 'Nota',
    call: 'Ligação',
    email: 'Email',
    proposal: 'Proposta'
  };
  return labels[type as keyof typeof labels] || type;
};

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({ dealId }) => {
  const { activities, isLoading } = useActivityLog(dealId);
  const [filter, setFilter] = useState<string>('all');
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const filteredActivities = activities.filter(activity => 
    filter === 'all' || activity.activity_type === filter
  );

  const toggleExpanded = (activityId: string) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(activityId)) {
      newExpanded.delete(activityId);
    } else {
      newExpanded.add(activityId);
    }
    setExpandedItems(newExpanded);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-6 bg-muted animate-pulse rounded" />
        <div className="h-16 bg-muted animate-pulse rounded" />
        <div className="h-16 bg-muted animate-pulse rounded" />
      </div>
    );
  }

  if (!activities.length) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p>Nenhuma atividade registrada ainda</p>
        <p className="text-sm">As atividades aparecerão aqui conforme você interage com o negócio</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filtros */}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={filter === 'all' ? 'default' : 'outline'}
          onClick={() => setFilter('all')}
          className="text-xs"
        >
          <Filter className="h-3 w-3 mr-1" />
          Todas
        </Button>
        {['task', 'meeting', 'stage_change', 'tag', 'note'].map(type => (
          <Button
            key={type}
            size="sm"
            variant={filter === type ? 'default' : 'outline'}
            onClick={() => setFilter(type)}
            className="text-xs"
          >
            {getActivityTypeLabel(type)}
          </Button>
        ))}
      </div>

      {/* Timeline */}
      <div className="space-y-4">
        {filteredActivities.map((activity, index) => {
          const Icon = getActivityIcon(activity.activity_type);
          const isExpanded = expandedItems.has(activity.id);
          const hasDetails = activity.description || Object.keys(activity.metadata || {}).length > 0;

          return (
            <div key={activity.id} className="relative">
              {/* Timeline line */}
              {index < filteredActivities.length - 1 && (
                <div className="absolute left-6 top-12 w-0.5 h-16 bg-border" />
              )}

              {/* Activity item */}
              <div className="flex gap-4">
                {/* Icon */}
                <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${getActivityColor(activity.activity_type)}`}>
                  <Icon className="h-5 w-5" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium text-sm">{activity.title}</h4>
                        <Badge variant="secondary" className="text-xs">
                          {getActivityTypeLabel(activity.activity_type)}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                        <span>
                          Usuário
                        </span>
                        <span>•</span>
                        <span>
                          {format(new Date(activity.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                        </span>
                      </div>

                      {/* Expandable details */}
                      {hasDetails && (
                        <Collapsible>
                          <CollapsibleTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 px-2 text-xs"
                              onClick={() => toggleExpanded(activity.id)}
                            >
                              {isExpanded ? (
                                <>
                                  <ChevronUp className="h-3 w-3 mr-1" />
                                  Menos detalhes
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="h-3 w-3 mr-1" />
                                  Ver detalhes
                                </>
                              )}
                            </Button>
                          </CollapsibleTrigger>
                          
                          <CollapsibleContent className="mt-2">
                            {activity.description && (
                              <p className="text-sm text-muted-foreground mb-2">
                                {activity.description}
                              </p>
                            )}
                            
                            {activity.metadata && Object.keys(activity.metadata).length > 0 && (
                              <div className="bg-muted p-3 rounded text-xs">
                                <strong>Metadados:</strong>
                                <pre className="mt-1 whitespace-pre-wrap">
                                  {JSON.stringify(activity.metadata, null, 2)}
                                </pre>
                              </div>
                            )}
                          </CollapsibleContent>
                        </Collapsible>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
