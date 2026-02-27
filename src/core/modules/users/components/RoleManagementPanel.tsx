import React, { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Columns, Grid3x3, Plus, Search, Shield } from 'lucide-react';
import { RoleCard } from './RoleCard';
import { RoleFormDialog } from './RoleFormDialog';
import { RoleKanbanView } from './RoleKanbanView';
import { CustomRole, useAllRoles, useDeleteRole, useUpdateRole } from '../hooks/useRoleManagement';
import { useAllUsers } from '../hooks/useUserPermissions';
import { Skeleton } from "@/core/ui/library/skeleton";
import { DropResult } from '@hello-pangea/dnd';
import { toast } from 'sonner';

export const RoleManagementPanel = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<CustomRole | null>(null);
  const [dialogMode, setDialogMode] = useState<'create' | 'edit' | 'clone'>('create');
  const [viewMode, setViewMode] = useState<'grid' | 'kanban'>('grid');

  const { data: roles, isLoading } = useAllRoles();
  const { data: users } = useAllUsers();
  const deleteRole = useDeleteRole();
  const updateRole = useUpdateRole();

  const handleCreateNew = () => {
    setSelectedRole(null);
    setDialogMode('create');
    setDialogOpen(true);
  };

  const handleEdit = (role: CustomRole) => {
    setSelectedRole(role);
    setDialogMode('edit');
    setDialogOpen(true);
  };

  const handleClone = (role: CustomRole) => {
    setSelectedRole(role);
    setDialogMode('clone');
    setDialogOpen(true);
  };

  const handleDelete = async (role: CustomRole) => {
    const confirmed = window.confirm(
      `Tem certeza que deseja deletar o role "${role.name}"?\nEsta a��o n�o pode ser desfeita.`
    );
    
    if (!confirmed) return;

    try {
      await deleteRole.mutateAsync(role.id);
    } catch (error) {
      // Error is handled by the mutation
    }
  };

  const getUserCount = (roleName: string) => {
    return users?.filter(u => u.role === roleName).length || 0;
  };

  const filteredRoles = roles?.filter(role =>
    role.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (role.description && role.description.toLowerCase().includes(searchTerm.toLowerCase()))
  ) || [];

  const handleDragEnd = async (result: DropResult) => {
    if (!result.destination) return;

    const sourceLevel = parseInt(result.source.droppableId.replace('level-', ''));
    const destLevel = parseInt(result.destination.droppableId.replace('level-', ''));

    if (sourceLevel === destLevel) return;

    const draggedRole = roles?.find(r => r.id === result.draggableId);
    if (!draggedRole || draggedRole.is_system) {
      toast.error('Roles do sistema n�o podem ser movidos');
      return;
    }

    try {
      await updateRole.mutateAsync({
        id: draggedRole.id,
        access_level: destLevel
      });
      toast.success(`Role movido para n�vel ${destLevel}`);
    } catch (error) {
      toast.error('Erro ao mover role');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center shadow-lg">
            <Shield className="h-7 w-7 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold">Gest�o de Roles</h2>
            <p className="text-muted-foreground">
              Crie fun��es personalizadas e configure permiss�es
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={handleCreateNew}
            size="lg"
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 shadow-md"
          >
            <Plus className="h-5 w-5 mr-2" />
            Criar Novo Role
          </Button>
        </div>
      </div>

      {/* Search and View Toggle */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar roles por nome ou descri��o..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        
        <div className="flex items-center gap-1 border rounded-lg p-1 bg-background dark:bg-background">
          <Button
            variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('grid')}
            className="gap-2"
          >
            <Grid3x3 className="h-4 w-4" />
            Grade
          </Button>
          <Button
            variant={viewMode === 'kanban' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('kanban')}
            className="gap-2"
          >
            <Columns className="h-4 w-4" />
            Kanban
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-lg border bg-purple-50 border-purple-200">
          <p className="text-sm text-purple-600 font-medium">Total de Roles</p>
          <p className="text-2xl font-bold text-purple-900 mt-1">{roles?.length || 0}</p>
        </div>
        <div className="p-4 rounded-lg border bg-blue-50 border-blue-200">
          <p className="text-sm text-blue-600 font-medium">Roles do Sistema</p>
          <p className="text-2xl font-bold text-blue-900 mt-1">
            {roles?.filter(r => r.is_system).length || 0}
          </p>
        </div>
        <div className="p-4 rounded-lg border bg-green-50 border-green-200">
          <p className="text-sm text-green-600 font-medium">Roles Customizados</p>
          <p className="text-2xl font-bold text-green-900 mt-1">
            {roles?.filter(r => !r.is_system).length || 0}
          </p>
        </div>
      </div>

      {/* Roles Grid ou Kanban */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRoles?.map((role) => (
            <RoleCard
              key={role.id}
              role={role}
              userCount={getUserCount(role.name)}
              onEdit={handleEdit}
              onClone={handleClone}
              onDelete={handleDelete}
            />
          ))}
        </div>
      ) : (
        <RoleKanbanView 
          roles={filteredRoles || []}
          onDragEnd={handleDragEnd}
        />
      )}

      {filteredRoles?.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Shield className="h-12 w-12 text-gray-400 mb-4" />
          <p className="text-muted-foreground">Nenhum role encontrado</p>
        </div>
      )}

      {/* Dialog */}
      <RoleFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        role={selectedRole}
        mode={dialogMode}
      />
    </div>
  );
};

