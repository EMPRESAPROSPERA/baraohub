
import React from 'react';
import { UserPermissionsPanel } from '../components/UserPermissionsPanel';
import { PermissionGuard } from '@/core/permissions/components/PermissionGuard';
import { StandardPage } from '@/core/page-system';

const UserPermissions = () => {
  return (
    <StandardPage
      header={{
        title: "Permissões de Usuários",
        description: "Gerencie permissões e roles dos usuários do sistema"
      }}
      variant="settings"
    >
      <PermissionGuard requiredRole="admin">
        <UserPermissionsPanel />
      </PermissionGuard>
    </StandardPage>
  );
};

export default UserPermissions;
