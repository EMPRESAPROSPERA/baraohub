/**
 * Componente de Proteção de Rotas
 * Verifica permissões antes de renderizar componentes
 */

import { useEffect, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserPermissions } from '@/core/users/hooks/useUserPermissions';
import { ModuleAccessService } from '@/core/users/services/moduleAccessService';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: ReactNode;
  moduleId?: string; // Tornado opcional
  fallback?: ReactNode;
}

export function ProtectedRoute({ 
  children, 
  moduleId, 
  fallback 
}: ProtectedRouteProps) {
  const { data: permissions, isLoading, error } = useUserPermissions();
  const navigate = useNavigate();

  useEffect(() => {
    const checkAccess = async () => {
      // Se não tem moduleId, apenas renderiza (rota pública ou geral)
      if (!moduleId) return;
      
      console.log(`[ProtectedRoute] Verificando acesso ao módulo: ${moduleId}`, {
        isLoading,
        hasPermissions: !!permissions,
        access_level: permissions?.access_level,
        role: permissions?.role
      });
      
      if (!isLoading && permissions) {
        const canAccess = await ModuleAccessService.canAccess(moduleId, permissions);
        
        console.log(`[ProtectedRoute] Resultado canAccess (async) para ${moduleId}:`, canAccess);
        
        if (!canAccess) {
          console.warn(`[ProtectedRoute] ❌ Acesso negado ao módulo: ${moduleId}`);
          navigate('/sem-permissao', { 
            replace: true,
            state: { 
              moduleId, 
              from: window.location.pathname 
            }
          });
        } else {
          console.log(`[ProtectedRoute] ✅ Acesso permitido ao módulo: ${moduleId}`);
        }
      }
    };

    checkAccess();
  }, [permissions, isLoading, moduleId, navigate]);

  // Se não tem moduleId, permite acesso imediatamente (não requer auth)
  if (!moduleId) {
    return <>{children}</>;
  }

  // Se houver erro ao carregar permissões, mostrar erro
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4 max-w-md text-center">
          <div className="text-destructive">⚠️</div>
          <h2 className="text-xl font-semibold">Erro ao Carregar Permissões</h2>
          <p className="text-sm text-muted-foreground">{error.message}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
          >
            Recarregar Página
          </button>
        </div>
      </div>
    );
  }

  // Loading state (só quando tem moduleId para verificar)
  if (isLoading) {
    return fallback || <LoadingScreen />;
  }

  // Se não tem permissões ainda (não deveria acontecer), mostrar loading
  if (!permissions) {
    console.warn('[ProtectedRoute] Não carregando mas sem permissões - estado inesperado');
    return fallback || <LoadingScreen />;
  }

  // Verifica acesso (síncrono, usando cache)
  const canAccess = ModuleAccessService.canAccessSync(moduleId, permissions);
  
  console.log(`[ProtectedRoute] Resultado canAccessSync para ${moduleId}:`, {
    canAccess,
    access_level: permissions.access_level,
    role: permissions.role
  });

  if (!canAccess) {
    console.warn(`[ProtectedRoute] ❌ canAccessSync retornou false para ${moduleId} - mostrando fallback`);
    return fallback || <LoadingScreen />;
  }

  console.log(`[ProtectedRoute] ✅ Renderizando children para ${moduleId}`);
  return <>{children}</>;
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Verificando permissões...</p>
      </div>
    </div>
  );
}

