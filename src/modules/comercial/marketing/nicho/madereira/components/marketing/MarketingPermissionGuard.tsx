import React from 'react';
import { useUserPermissions } from '@/core/modules/users/hooks/useUserPermissions';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { AlertCircle, Megaphone } from 'lucide-react';

interface MarketingPermissionGuardProps {
  children: React.ReactNode;
}

export const MarketingPermissionGuard: React.FC<MarketingPermissionGuardProps> = ({ children }) => {
  const { data: permissions, isLoading } = useUserPermissions();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Verificando permissões...</p>
        </div>
      </div>
    );
  }

  // Verificar se usuário tem permissão para marketing
  // SuperAdmin (access_level 0) SEMPRE tem acesso
  const isSuperAdmin = permissions?.access_level === 0;
  
  const canAccessMarketing = isSuperAdmin ||
                             permissions?.role === 'superadmin' ||
                             permissions?.role === 'marketing' || 
                             permissions?.role === 'admin' || 
                             permissions?.role === 'supervisor' ||
                             permissions?.can_create_campaigns ||
                             permissions?.can_see_reports;

  if (!canAccessMarketing) {
    return (
      <div className="container mx-auto p-6">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-600">
              <AlertCircle className="h-5 w-5" />
              Acesso Restrito
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center space-y-4">
              <Megaphone className="h-12 w-12 text-gray-400 mx-auto" />
              <p className="text-muted-foreground dark:text-muted-foreground/80">
                Você não tem permissão para acessar o módulo de Marketing.
              </p>
              <p className="text-sm text-muted-foreground dark:text-muted-foreground/70">
                Entre em contato com o administrador para solicitar acesso.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
};