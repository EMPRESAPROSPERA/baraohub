// @ts-nocheck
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

  // Valida��o de acesso
  const hasAccess = React.useMemo(() => {
    // Se ainda est� loading, n�o validar (vai mostrar spinner)
    if (isLoading) {
      return false;
    }
    
    if (!permissions) {
      console.log('[PermissionGuard] ? Sem permiss�es carregadas (ap�s loading)');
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

    // Verifica��o por n�vel
    if (requiredLevel !== undefined) {
      if (permissions.access_level > requiredLevel) {
        return false;
      }
      if (!permissions.is_custom) {
        return true;
      }
    }

    // Verifica��o por role (hierarquia: menor �ndice = maior privil�gio)
    if (requiredRole) {
      const roleHierarchy = ['superadmin', 'admin', 'manager', 'user'];
      const userRoleIndex = roleHierarchy.indexOf(permissions.role);
      const requiredRoleIndex = roleHierarchy.indexOf(requiredRole);
      
      // Se role n�o existe na hierarquia, bloqueia
      if (userRoleIndex === -1) {
        console.log('[PermissionGuard] ? Role desconhecida:', permissions.role);
        return false;
      }
      
      // SuperAdmin (0) tem acesso a tudo que Admin (1) tem
      // Se userRoleIndex > requiredRoleIndex ? privil�gio MENOR ? bloqueia
      if (userRoleIndex > requiredRoleIndex) {
        console.log(`[PermissionGuard] ? Role insuficiente: ${permissions.role} (${userRoleIndex}) precisa <= ${requiredRole} (${requiredRoleIndex})`);
        return false;
      }
      
      console.log(`[PermissionGuard] ? Role OK: ${permissions.role} (${userRoleIndex}) >= ${requiredRole} (${requiredRoleIndex})`);
    }

    // Verifica��o por permiss�o espec�fica
    if (requiredPermission) {
      const customPermissions = (permissions as unknown).custom_permissions || {};
      const hasSpecificPermission = customPermissions[requiredPermission] === true;
      if (!hasSpecificPermission) {
        console.log(`[PermissionGuard] ? Permiss�o espec�fica negada: ${requiredPermission}`);
        return false;
      }
      console.log(`[PermissionGuard] ? Permiss�o espec�fica OK: ${requiredPermission}`);
    }

    console.log('[PermissionGuard] ? ACESSO CONCEDIDO - Todas as verifica��es passaram');
    return true;
  }, [permissions, isLoading, requiredLevel, requiredRole, requiredPermission]);

  // Loading
  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-2 text-muted-foreground">Verificando permiss�es...</span>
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
            <h3 className="font-medium text-red-800">Erro de Autentica��o</h3>
            <p className="text-sm text-red-600">N�o foi poss�vel verificar suas permiss�es</p>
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
                ? `Este recurso requer n�vel ${requiredLevel} ou superior (voc� tem n�vel ${permissions.access_level})`
                : requiredRole
                ? `Voc� precisa ser ${requiredRole} para acessar este recurso (voc� �: ${permissions?.role || 'desconhecido'})`
                : requiredPermission
                ? `Voc� n�o tem a permiss�o "${requiredPermission}"`
                : 'Voc� n�o tem permiss�o para acessar este recurso'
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
