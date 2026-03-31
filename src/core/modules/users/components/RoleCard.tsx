// @ts-nocheck
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { CheckCircle2, Copy, Edit, Lock, Shield, Trash2 } from 'lucide-react';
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
  2: 'Manager',
  3: 'User',
  4: 'Custom 4',
  5: 'Custom 5',
  6: 'Custom 6',
  7: 'Custom 7',
  8: 'Custom 8',
  9: 'Custom 9',
  10: 'Custom 10',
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
  const levelLabel = levelLabels[role.access_level] || `Nível ${role.access_level}`;
  
  // Contar permissões ativas
  const activePermissions = role.is_custom 
    ? Object.values(role.permissions || {}).filter(Boolean).length
    : 'Todas'; // Role não-custom tem todas as permissões do nível
  
  // Lista de permissões padrão para exibição visual
  const permissionsKeys = [
    'can_access_crm',
    'can_import_leads',
    'can_mass_whatsapp',
    'can_mass_email',
    'can_see_financial',
    'can_see_reports',
    'can_see_all_deals',
    'can_create_campaigns',
    'can_access_proposals',
  ];
  
  const permissionsDisplay = role.is_custom
    ? permissionsKeys.map(key => role.permissions?.[key] === true)
    : permissionsKeys.map(() => true); // Role não-custom: todas ativas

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
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-xl">{role.name}</CardTitle>
                {role.is_system && (
                  <Badge variant="secondary" className="bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200">
                    <Lock className="h-3 w-3 mr-1" />
                    Sistema
                  </Badge>
                )}
                {role.is_custom && (
                  <Badge variant="outline" className="border-purple-300 text-purple-700 dark:text-purple-300">
                    Custom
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

        {/* Tipo de Role */}
        {!role.is_custom && (
          <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
            <p className="text-xs text-green-800 dark:text-green-300 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              <strong>Role Padrão</strong>: Possui todas as permissões do nível automaticamente
            </p>
          </div>
        )}
        
        {/* Permissões em miniatura */}
        {role.is_custom && (
          <div className="flex flex-wrap gap-1.5">
            {permissionsDisplay.map((isActive, idx) => (
              <div
                key={idx}
                className={`h-2.5 w-2.5 rounded-full transition-all ${
                  isActive ? 'bg-green-500 shadow-sm' : 'bg-gray-300 dark:bg-gray-600'
                }`}
                title={isActive ? 'Permissão ativa' : 'Permissão inativa'}
              />
            ))}
          </div>
        )}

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
