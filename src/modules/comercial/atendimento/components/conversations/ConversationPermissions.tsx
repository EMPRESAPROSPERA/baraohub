import React from 'react';
import { useUserRole } from '@/core/modules/users/hooks/useUserRole';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Shield, Lock, Eye, Users } from 'lucide-react';

interface ConversationPermissionsProps {
  conversationId: string;
  userId?: string;
  assignedTo?: string;
  status?: string;
  className?: string;
}

export const ConversationPermissions: React.FC<ConversationPermissionsProps> = ({
  conversationId,
  userId,
  assignedTo,
  status,
  className = ""
}) => {
  const { role, isAdmin, isSupervisor } = useUserRole();

  const getPermissionLevel = () => {
    if (isAdmin) return 'admin';
    if (isSupervisor) return 'supervisor';
    if (assignedTo === userId) return 'assigned';
    if (!assignedTo && ['open', 'pending'].includes(status || '')) return 'available';
    return 'restricted';
  };

  const permissionLevel = getPermissionLevel();

  const getPermissionInfo = () => {
    switch (permissionLevel) {
      case 'admin':
        return {
          icon: Shield,
          title: 'Acesso Total',
          description: 'Você tem permissões completas como administrador',
          color: 'text-green-600'
        };
      case 'supervisor':
        return {
          icon: Users,
          title: 'Acesso de Supervisão',
          description: 'Você pode visualizar e gerenciar esta conversa',
          color: 'text-blue-600'
        };
      case 'assigned':
        return {
          icon: Eye,
          title: 'Conversa Atribuída',
          description: 'Esta conversa está atribuída a você',
          color: 'text-blue-600'
        };
      case 'available':
        return {
          icon: Users,
          title: 'Conversa Disponível',
          description: 'Você pode assumir esta conversa',
          color: 'text-yellow-600'
        };
      default:
        return {
          icon: Lock,
          title: 'Acesso Restrito',
          description: 'Você não tem permissão para esta conversa',
          color: 'text-red-600'
        };
    }
  };

  const permission = getPermissionInfo();
  const Icon = permission.icon;

  if (permissionLevel === 'restricted') {
    return (
      <Alert className={`border-red-200 ${className}`}>
        <Lock className="h-4 w-4 text-red-600" />
        <AlertDescription className="text-red-700">
          {permission.description}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className={`flex items-center gap-2 text-sm ${permission.color} ${className}`}>
      <Icon className="h-4 w-4" />
      <span>{permission.title}</span>
    </div>
  );
};