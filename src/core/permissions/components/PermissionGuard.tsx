import React from 'react';
import { useUserPermissions } from '@/core/users/hooks/useUserPermissions';
import { Card, CardContent } from '@/core/ui/library/card';
import { Shield, Clock, XCircle } from 'lucide-react';

interface PermissionGuardProps {
  children: React.ReactNode;
  requiredPermission?: string;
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
        access_level: permissions.access_level,
        isAdmin: permissions.isAdmin,
        requiredRole,
        timestamp: new Date().toISOString()
      });
    }
  }, [permissions, requiredRole]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-muted-foreground dark:text-muted-foreground/80">Verificando permissões...</span>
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

  // SuperAdmin sempre tem acesso
  const isSuperAdmin = permissions.access_level === 0;
  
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
  if (requiredPermission && !(permissions as any)[requiredPermission]) {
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
