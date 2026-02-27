import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Skeleton } from "@/core/ui/library/skeleton";
import { formatHistoryEntry, useUserHistory } from '../hooks/useUserHistory';
import { Clock, FileEdit, User } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface UserHistoryPanelProps {
  userId: string;
}

export const UserHistoryPanel: React.FC<UserHistoryPanelProps> = ({ userId }) => {
  const { data: history, isLoading } = useUserHistory(userId);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Hist�rico de Altera��es
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex gap-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!history || history.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Hist�rico de Altera��es
          </CardTitle>
          <CardDescription>
            Registro de todas as mudan�as feitas neste perfil
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <FileEdit className="h-12 w-12 text-gray-400 mb-4" />
            <p className="text-muted-foreground">Nenhuma altera��o registrada</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getActionColor = (action: string) => {
    if (action.includes('update')) return 'blue';
    if (action.includes('change_role')) return 'purple';
    if (action.includes('change_permissions')) return 'orange';
    if (action.includes('change_status')) return 'green';
    return 'gray';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Hist�rico de Altera��es
        </CardTitle>
        <CardDescription>
          {history.length} altera��es registradas
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[600px] pr-4">
          <div className="space-y-4">
            {history.map((entry, index) => (
              <div
                key={entry.id}
                className="relative flex gap-4 pb-4"
                style={{
                  borderLeft: index < history.length - 1 ? '2px solid #e5e7eb' : 'none',
                  marginLeft: '20px',
                }}
              >
                {/* Dot indicator */}
                <div
                  className={`absolute -left-[21px] top-1 h-10 w-10 rounded-full border-4 border-white bg-${getActionColor(entry.action)}-100 flex items-center justify-center`}
                  style={{
                    backgroundColor:
                      getActionColor(entry.action) === 'blue'
                        ? '#DBEAFE'
                        : getActionColor(entry.action) === 'purple'
                        ? '#F3E8FF'
                        : getActionColor(entry.action) === 'orange'
                        ? '#FFEDD5'
                        : getActionColor(entry.action) === 'green'
                        ? '#D1FAE5'
                        : '#F3F4F6',
                  }}
                >
                  <FileEdit className="h-4 w-4 text-foreground dark:text-foreground" />
                </div>

                <div className="flex-1 pl-4 pt-1">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{formatHistoryEntry(entry)}</p>
                      
                      {entry.changed_by_user && (
                        <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                          <User className="h-3 w-3" />
                          <span>
                            por{' '}
                            {entry.changed_by_user.first_name} {entry.changed_by_user.last_name}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <Badge variant="outline" className="text-xs">
                        {formatDistanceToNow(new Date(entry.created_at), {
                          addSuffix: true,
                          locale: ptBR,
                        })}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(entry.created_at), 'dd/MM/yyyy HH:mm', {
                          locale: ptBR,
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

