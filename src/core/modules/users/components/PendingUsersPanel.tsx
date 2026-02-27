
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { usePendingUsers } from '../hooks/useUserPermissions';
import { UserApprovalModal } from './UserApprovalModal';
import { Skeleton } from "@/core/ui/library/skeleton";
import { CheckCircle, Clock, Users, XCircle } from 'lucide-react';

export const PendingUsersPanel = () => {
  const { data: pendingUsers, isLoading } = usePendingUsers();
  const [selectedUser, setSelectedUser] = useState<unknown>(null);
  const [modalAction, setModalAction] = useState<'approve' | 'reject' | null>(null);

  const handleApprove = (user: unknown) => {
    setSelectedUser(user);
    setModalAction('approve');
  };

  const handleReject = (user: unknown) => {
    setSelectedUser(user);
    setModalAction('reject');
  };

  const closeModal = () => {
    setSelectedUser(null);
    setModalAction(null);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-4 w-1/2" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
                <div className="flex gap-2">
                  <Skeleton className="h-8 w-20" />
                  <Skeleton className="h-8 w-20" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-yellow-100 rounded-full flex items-center justify-center">
              <Clock className="h-5 w-5 text-yellow-600" />
            </div>
            <div>
              <CardTitle className="text-xl">Usu�rios Pendentes de Aprova��o</CardTitle>
              <CardDescription>
                {pendingUsers?.length || 0} usu�rios aguardando aprova��o para acessar o sistema
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {!pendingUsers?.length ? (
            <div className="text-center py-12">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-muted-foreground dark:text-muted-foreground/70 text-lg">Nenhum usu�rio pendente de aprova��o</p>
              <p className="text-gray-400 text-sm">Novos cadastros aparecer�o aqui para aprova��o</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingUsers.map((user) => (
                <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg bg-gray-50/50">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                      {user.first_name?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium text-foreground dark:text-foreground">
                          {user.first_name} {user.last_name}
                        </h4>
                        <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                          Pendente
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">{user.email}</p>
                      <p className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                        Cadastrado em: {new Date(user.created_at).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleReject(user)}
                      className="text-red-600 border-red-200 hover:bg-red-50"
                    >
                      <XCircle className="h-4 w-4 mr-1" />
                      Rejeitar
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleApprove(user)}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Aprovar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <UserApprovalModal
        user={selectedUser}
        isOpen={!!selectedUser && !!modalAction}
        onClose={closeModal}
        action={modalAction}
      />
    </>
  );
};
