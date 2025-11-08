/**
 * UPDATED: 2025-10-26 23:25 - Corrigida ordem dos hooks (useMemo antes useEffect)
 */
import React from 'react';
import { useUserPermissions } from '@/core/users/hooks/useUserPermissions';
import { Card, CardContent } from "@/core/ui/library/card";
import { Shield, Clock, XCircle } from 'lucide-react';

interface PermissionGuardProps {
  children: React.ReactNode;
  requiredPermission?: string;
  requiredRole?: 'superadmin' | 'admin' | 'manager' | 'user';
  requiredLevel?: number; // Novo: verifica��o por n�vel (0-99)
  fallback?: React.ReactNode;
  showMessage?: boolean;
}

export const PermissionGuard: React.FC<PermissionGuardProps> = ({
  children,
  requiredPermission,
  requiredRole,
  requiredLevel,
  fallback,
  showMessage = true
}) => {
  const { data: permissions, isLoading } = useUserPermissions();

  /**
   * NOVA L�GICA H�BRIDA DE VERIFICA��O
   * 
   * IMPORTANTE: useMemo DEVE vir ANTES de useEffect para manter ordem dos hooks
   * 
   * Ordem de verifica��o:
   * 1?? Verifica n�vel (se requiredLevel foi passado)
   * 2?? Verifica role (se requiredRole foi passado)
   * 3?? Verifica permiss�o espec�fica (se requiredPermission foi passado)
   */
  const hasAccess = React.useMemo(() => {
    if (!permissions) return false;

    // 1?? VERIFICA��O POR N�VEL
    if (requiredLevel !== undefined) {
      // N�vel insuficiente? Bloqueia
      if (permissions.access_level > requiredLevel) {
        console.log(`?? PermissionGuard: ? N�vel ${permissions.access_level} > ${requiredLevel} (bloqueado)`);
        return false;
      }
      
      // N�vel OK + role n�o-custom? Aprova direto
      if (!permissions.is_custom) {
        console.log(`?? PermissionGuard: ? N�vel OK + role n�o-custom (aprovado)`);
        return true;
      }
      
      // N�vel OK + role custom: continua para verificar permiss�o espec�fica
      console.log(`?? PermissionGuard: ?? N�vel OK, verificando permiss�o custom...`);
    }
    
    // 2?? VERIFICA��O POR ROLE (legacy)
    if (requiredRole) {
      const roleMatch = 
        permissions.role === requiredRole || 
        permissions.role === 'superadmin' || 
        (permissions.role === 'admin' && requiredRole !== 'superadmin');
      
      if (!roleMatch) {
        console.log(`?? PermissionGuard: ? Role ${permissions.role} !== ${requiredRole}`);
        return false;
      }
      
      console.log(`?? PermissionGuard: ? Role match: ${permissions.role}`);
    }
    
    // 3?? VERIFICA��O POR PERMISS�O ESPEC�FICA
    if (requiredPermission) {
      const hasSpecificPermission = permissions.hasPermission(requiredPermission);
      
      if (!hasSpecificPermission) {
        console.log(`?? PermissionGuard: ? Permiss�o ${requiredPermission} negada`);
        return false;
      }
      
      console.log(`?? PermissionGuard: ? Permiss�o ${requiredPermission} concedida`);
    }
    
    // ? Passou todas as verifica��es
    return true;
  }, [permissions, requiredLevel, requiredRole, requiredPermission]);

  // Debug detalhado (DEPOIS do useMemo)
  React.useEffect(() => {
    if (permissions) {
      console.log('?? PermissionGuard - Permiss�es carregadas:', {
        role: permissions.role,
        access_level: permissions.access_level,
        is_custom: permissions.is_custom,
        isAdmin: permissions.isAdmin,
        requiredRole,
        requiredLevel,
        requiredPermission,
        hasAccess,
        timestamp: new Date().toISOString()
      });
    }
  }, [permissions, requiredRole, requiredLevel, requiredPermission, hasAccess]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-muted-foreground dark:text-muted-foreground/80">Verificando permiss�es...</span>
      </div>
    );
  }

  if (!permissions) {
    return fallback || (showMessage && (
      <Card className="border-red-200">
        <CardContent className="flex items-center gap-3 p-6">
          <XCircle className="h-6 w-6 text-red-600" />
          <div>
            <h3 className="font-medium text-red-800">Erro de Autentica��o</h3>
            <p className="text-sm text-red-600">N�o foi poss�vel verificar suas permiss�es</p>
          </div>
        </CardContent>
      </Card>
    ));
  }

  if (!hasAccess) {
    return fallback || (showMessage && (
      <Card className="border-orange-200">
        <CardContent className="flex items-center gap-3 p-6">
          <Shield className="h-6 w-6 text-orange-600" />
          <div>
            <h3 className="font-medium text-orange-800">Acesso Restrito</h3>
            <p className="text-sm text-orange-600">
              {requiredLevel !== undefined && permissions.access_level > requiredLevel
                ? `Este recurso requer n�vel ${requiredLevel} ou superior (voc� tem n�vel ${permissions.access_level})`
                : requiredRole
                ? `Voc� precisa ser ${requiredRole} para acessar este recurso`
                : requiredPermission
                ? `Voc� n�o tem a permiss�o "${requiredPermission}"`
                : 'Voc� n�o tem permiss�o para acessar este recurso'
              }
            </p>
          </div>
        </CardContent>
      </Card>
    ));
  }

  return <>{children}</>;
};
