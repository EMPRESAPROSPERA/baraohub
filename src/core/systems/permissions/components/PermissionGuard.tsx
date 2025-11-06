import React from 'react';
import { useUserPermissions } from '@/core/modules/users/hooks/useUserPermissions';
import { Loader2, Shield } from 'lucide-react';
import { Alert, AlertDescription } from "@/core/ui/library/alert";

interface PermissionGuardProps {
  children: React.ReactNode;
  requiredPermission?: string;
  requiredRole?: 'superadmin' | 'admin' | 'manager' | 'user';
  requiredLevel?: number;
  fallback?: React.ReactNode;
}

export function PermissionGuard({
  children,
  requiredPermission,
  requiredRole,
  requiredLevel,
  fallback,
}: PermissionGuardProps) {
  const { data: permissions, isLoading, error } = useUserPermissions();

  // Debug: Log do estado atual
  React.useEffect(() => {
    console.log('[PermissionGuard] Estado atual:', {
      isLoading,
      hasPermissions: !!permissions,
      permissionsRole: permissions?.role,
      permissionsLevel: permissions?.access_level
    });
  }, [isLoading, permissions]);

  // Validação de acesso
  const hasAccess = React.useMemo(() => {
    // Se ainda está loading, não validar (vai mostrar spinner)
    if (isLoading) {
      return false;
    }
    
    if (!permissions) {
      console.log('[PermissionGuard] ? Sem permissões carregadas (após loading)');
      return false;
    }
    
    console.log('[PermissionGuard] ?? Validando acesso:', {
      userRole: permissions.role,
      accessLevel: permissions.access_level,
      requiredRole,
      requiredLevel,
      requiredPermission
    });

    // ?? SuperAdmin SEMPRE tem acesso (bypass total)
    if (permissions.access_level === 0 || permissions.role === 'superadmin') {
      console.log('[PermissionGuard] ?? SuperAdmin detectado - ACESSO TOTAL GARANTIDO');
      return true;
    }

    // Verificação por nível
    if (requiredLevel !== undefined) {
      if (permissions.access_level > requiredLevel) {
        return false;
      }
      if (!permissions.is_custom) {
        return true;
      }
    }

    // Verificação por role (hierarquia: menor índice = maior privilégio)
    if (requiredRole) {
      const roleHierarchy = ['superadmin', 'admin', 'manager', 'user'];
      const userRoleIndex = roleHierarchy.indexOf(permissions.role);
      const requiredRoleIndex = roleHierarchy.indexOf(requiredRole);
      
      // Se role não existe na hierarquia, bloqueia
      if (userRoleIndex === -1) {
        console.log('[PermissionGuard] ? Role desconhecida:', permissions.role);
        return false;
      }
      
      // SuperAdmin (0) tem acesso a tudo que Admin (1) tem
      // Se userRoleIndex > requiredRoleIndex ? privilégio MENOR ? bloqueia
      if (userRoleIndex > requiredRoleIndex) {
        console.log(`[PermissionGuard] ? Role insuficiente: ${permissions.role} (${userRoleIndex}) precisa <= ${requiredRole} (${requiredRoleIndex})`);
        return false;
      }
      
      console.log(`[PermissionGuard] ? Role OK: ${permissions.role} (${userRoleIndex}) >= ${requiredRole} (${requiredRoleIndex})`);
    }

    // Verificação por permissão específica
    if (requiredPermission) {
      const customPermissions = (permissions as any).custom_permissions || {};
      const hasSpecificPermission = customPermissions[requiredPermission] === true;
      if (!hasSpecificPermission) {
        console.log(`[PermissionGuard] ? Permissão específica negada: ${requiredPermission}`);
        return false;
      }
      console.log(`[PermissionGuard] ? Permissão específica OK: ${requiredPermission}`);
    }

    console.log('[PermissionGuard] ? ACESSO CONCEDIDO - Todas as verificações passaram');
    return true;
  }, [permissions, isLoading, requiredLevel, requiredRole, requiredPermission]);

  // Loading
  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-2 text-muted-foreground">Verificando permissões...</span>
      </div>
    );
  }

  // Error
  if (error) {
    return (
      <Alert variant="destructive">
        <Shield className="h-4 w-4" />
        <AlertDescription>
          <div>
            <h3 className="font-medium text-red-800">Erro de Autenticação</h3>
            <p className="text-sm text-red-600">Não foi possível verificar suas permissões</p>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  // Access denied
  if (!hasAccess) {
    console.error('[PermissionGuard] ?? ACESSO NEGADO:', {
      userRole: permissions?.role,
      accessLevel: permissions?.access_level,
      requiredRole,
      requiredLevel,
      requiredPermission,
      hasAccess
    });
    
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <Alert>
        <Shield className="h-4 w-4" />
        <AlertDescription>
          <div>
            <h3 className="font-medium">Acesso Negado</h3>
            <p className="text-sm text-muted-foreground">
              {requiredLevel !== undefined && permissions?.access_level > requiredLevel
                ? `Este recurso requer nível ${requiredLevel} ou superior (você tem nível ${permissions.access_level})`
                : requiredRole
                ? `Você precisa ser ${requiredRole} para acessar este recurso (você é: ${permissions?.role || 'desconhecido'})`
                : requiredPermission
                ? `Você não tem a permissão "${requiredPermission}"`
                : 'Você não tem permissão para acessar este recurso'
              }
            </p>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  console.log('[PermissionGuard] ? RENDERIZANDO CHILDREN');
  return <>{children}</>;
}

export default PermissionGuard;
