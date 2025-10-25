import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Shield, Edit, Copy, Trash2, Lock, CheckCircle2 } from 'lucide-react';
import { CustomRole } from '../hooks/useRoleManagement';

const levelGradients: Record<number, string> = {
  0: 'from-purple-600 to-pink-600',
  1: 'from-red-500 to-orange-500',
  2: 'from-blue-500 to-cyan-500',
  3: 'from-pink-500 to-rose-500',
  4: 'from-green-500 to-emerald-500',
  5: 'from-purple-500 to-indigo-500',
  6: 'from-orange-500 to-yellow-500',
  7: 'from-gray-500 to-gray-600',
};

const levelLabels: Record<number, string> = {
  0: 'SuperAdmin',
  1: 'Admin',
  2: 'Supervisor',
  3: 'Marketing',
  4: 'Vendedor',
  5: 'Parceiro',
  6: 'Indicador',
  7: 'Sem Acesso',
};

interface RoleCardProps {
  role: CustomRole;
  userCount?: number;
  onEdit: (role: CustomRole) => void;
  onClone: (role: CustomRole) => void;
  onDelete: (role: CustomRole) => void;
}

export const RoleCard: React.FC<RoleCardProps> = ({
  role,
  userCount = 0,
  onEdit,
  onClone,
  onDelete
}) => {
  const gradient = levelGradients[role.access_level] || levelGradients[7];
  const levelLabel = levelLabels[role.access_level] || 'Indefinido';
  
  // Contar permissões ativas
  const permissions = [
    role.can_access_crm,
    role.can_import_leads,
    role.can_mass_whatsapp,
    role.can_mass_email,
    role.can_see_financial,
    role.can_see_reports,
    role.can_see_all_deals,
    role.can_create_campaigns,
    role.can_access_proposals,
  ];
  const activePermissions = permissions.filter(Boolean).length;

  return (
    <Card className="group hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 border-2 overflow-hidden">
      {/* Barra superior com gradiente do nível */}
      <div className={`h-2 bg-gradient-to-r ${gradient}`}></div>
      
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {/* Ícone com gradiente */}
            <div className={`h-14 w-14 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg`}>
              {role.is_system ? (
                <Lock className="h-7 w-7 text-white" />
              ) : (
                <Shield className="h-7 w-7 text-white" />
              )}
            </div>
            
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-xl">{role.display_name}</CardTitle>
                {role.is_system && (
                  <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                    <Lock className="h-3 w-3 mr-1" />
                    Sistema
                  </Badge>
                )}
              </div>
              <CardDescription className="mt-1 line-clamp-2">
                {role.description || 'Sem descrição'}
              </CardDescription>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center p-3 rounded-lg bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-100">
            <p className="text-2xl font-bold text-blue-700">
              {role.access_level}
            </p>
            <p className="text-xs text-blue-600 font-medium">Nível</p>
          </div>
          
          <div className="text-center p-3 rounded-lg bg-gradient-to-br from-green-50 to-emerald-50 border border-green-100">
            <p className="text-2xl font-bold text-green-700">
              {userCount}
            </p>
            <p className="text-xs text-green-600 font-medium">Usuários</p>
          </div>
          
          <div className="text-center p-3 rounded-lg bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-100">
            <p className="text-2xl font-bold text-purple-700">
              {activePermissions}
            </p>
            <p className="text-xs text-purple-600 font-medium">Permissões</p>
          </div>
        </div>

        {/* Badge do nível */}
        <div className={`p-3 rounded-xl bg-gradient-to-r ${gradient} text-white text-center shadow-md`}>
          <p className="font-bold text-sm flex items-center justify-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {levelLabel}
          </p>
        </div>

        {/* Permissões em miniatura */}
        <div className="flex flex-wrap gap-1.5">
          {permissions.map((isActive, idx) => (
            <div
              key={idx}
              className={`h-2.5 w-2.5 rounded-full transition-all ${
                isActive ? 'bg-green-500 shadow-sm' : 'bg-gray-300'
              }`}
              title={isActive ? 'Permissão ativa' : 'Permissão inativa'}
            />
          ))}
        </div>

        {/* Ações */}
        <div className="flex gap-2 pt-2 border-t">
          <Button 
            variant="outline" 
            size="sm" 
            className="flex-1 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700"
            onClick={() => onEdit(role)}
          >
            <Edit className="h-3.5 w-3.5 mr-1.5" />
            Editar
          </Button>
          
          <Button 
            variant="outline" 
            size="sm" 
            className="flex-1 hover:bg-purple-50 hover:border-purple-300 hover:text-purple-700"
            onClick={() => onClone(role)}
          >
            <Copy className="h-3.5 w-3.5 mr-1.5" />
            Clonar
          </Button>
          
          {!role.is_system && (
            <Button 
              variant="outline" 
              size="sm"
              className="text-red-600 hover:bg-red-50 hover:border-red-300"
              onClick={() => onDelete(role)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
