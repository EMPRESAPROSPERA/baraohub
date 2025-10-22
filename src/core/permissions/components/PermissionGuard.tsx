import React from 'react';
import { useUserPermissions } from '@/core/users/hooks/useUserPermissions';
import { Card, CardContent } from '@/components/ui/card';
import { Shield, Clock, XCircle } from 'lucide-react';
import { UserPermissions, UserRole } from '@/core/users/types';

interface PermissionGuardProps {
  children: React.ReactNode;
  requiredPermission?: keyof UserPermissions;
  requiredRole?: 'superadmin' | 'admin' | 'supervisor' | 'vendedor' | 'parceiro' | 'indicador';
  fallback?: React.ReactNode;
  showMessage?: boolean;
}

export const PermissionGuard: React.FC<PermissionGuardProps> = ({
  children,
  requiredPermission,
  requiredRole,
  fallback,
  showMessage = true
}) => {
  const { data: permissions, isLoading } = useUserPermissions();

  // Debug detalhado
  React.useEffect(() => {
    if (permissions) {
      console.log('🔐 PermissionGuard - Permissões carregadas:', {
        role: permissions.role,
        status: permissions.status,
        is_active: permissions.is_active,
        requiredRole,
        timestamp: new Date().toISOString()
      });
    }
  }, [permissions, requiredRole]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">Verificando permissões...</span>
      </div>
    );
  }

  if (!permissions) {
    return fallback || (showMessage && (
      <Card className="border-red-200">
        <CardContent className="flex items-center gap-3 p-6">
          <XCircle className="h-6 w-6 text-red-600" />
          <div>
            <h3 className="font-medium text-red-800">Erro de Autenticação</h3>
            <p className="text-sm text-red-600">Não foi possível verificar suas permissões</p>
          </div>
        </CardContent>
      </Card>
    ));
  }

  // Check user status
  if (permissions.status === 'pending') {
    return fallback || (showMessage && (
      <Card className="border-yellow-200">
        <CardContent className="flex items-center gap-3 p-6">
          <Clock className="h-6 w-6 text-yellow-600" />
          <div>
            <h3 className="font-medium text-yellow-800">Aguardando Aprovação</h3>
            <p className="text-sm text-yellow-600">Sua conta está pendente de aprovação por um administrador</p>
          </div>
        </CardContent>
      </Card>
    ));
  }

  if (permissions.status === 'rejected') {
    return fallback || (showMessage && (
      <Card className="border-red-200">
        <CardContent className="flex items-center gap-3 p-6">
          <XCircle className="h-6 w-6 text-red-600" />
          <div>
            <h3 className="font-medium text-red-800">Acesso Negado</h3>
            <p className="text-sm text-red-600">Sua conta foi rejeitada</p>
          </div>
        </CardContent>
      </Card>
    ));
  }

  // SuperAdmin sempre tem acesso, mesmo se is_active for undefined
  const isSuperAdmin = permissions.access_level === 0;
  
  // Só verifica is_active se NÃO for SuperAdmin e se o campo existir
  if (!isSuperAdmin && permissions.is_active === false) {
    return fallback || (showMessage && (
      <Card className="border-gray-200">
        <CardContent className="flex items-center gap-3 p-6">
          <XCircle className="h-6 w-6 text-gray-600" />
          <div>
            <h3 className="font-medium text-gray-800">Conta Inativa</h3>
            <p className="text-sm text-gray-600">Sua conta está desativada</p>
          </div>
        </CardContent>
      </Card>
    ));
  }

  // Check required role
  // SuperAdmin tem acesso a tudo
  // Admin tem acesso a tudo exceto recursos exclusivos de superadmin
  const hasAccess = 
    permissions.role === requiredRole || 
    permissions.role === 'superadmin' || 
    (permissions.role === 'admin' && requiredRole !== 'superadmin');
  
  // Debug: log da verificação de acesso
  console.log('🔐 PermissionGuard Debug:', {
    userRole: permissions.role,
    requiredRole,
    hasAccess,
    isSuperAdmin: permissions.role === 'superadmin',
    isAdmin: permissions.role === 'admin'
  });
    
  if (requiredRole && !hasAccess) {
    return fallback || (showMessage && (
      <Card className="border-orange-200">
        <CardContent className="flex items-center gap-3 p-6">
          <Shield className="h-6 w-6 text-orange-600" />
          <div>
            <h3 className="font-medium text-orange-800">Permissão Insuficiente</h3>
            <p className="text-sm text-orange-600">
              {requiredRole === 'superadmin' 
                ? 'Este recurso é exclusivo para Super Administradores'
                : `Você precisa ser ${requiredRole} para acessar este recurso`
              }
            </p>
          </div>
        </CardContent>
      </Card>
    ));
  }

  // Check specific permission
  if (requiredPermission && !permissions[requiredPermission]) {
    return fallback || (showMessage && (
      <Card className="border-orange-200">
        <CardContent className="flex items-center gap-3 p-6">
          <Shield className="h-6 w-6 text-orange-600" />
          <div>
            <h3 className="font-medium text-orange-800">Acesso Restrito</h3>
            <p className="text-sm text-orange-600">
              Você não tem permissão para acessar este recurso
            </p>
          </div>
        </CardContent>
      </Card>
    ));
  }

  return <>{children}</>;
};
