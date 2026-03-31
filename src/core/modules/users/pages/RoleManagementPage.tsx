// @ts-nocheck
import React from 'react';
import { StandardPage } from '@/core/modules/page-system';
import { RoleManagementPanel } from '../components/RoleManagementPanel';
import { PermissionGuard } from '@/core/systems/permissions/components/PermissionGuard';

const RoleManagement = () => {
  return (
    <StandardPage
      header={{
        title: "Gestão de Roles",
        description: "Crie e gerencie funções e permissões personalizadas"
      }}
      variant="settings"
    >
      <PermissionGuard requiredRole="admin">
        <RoleManagementPanel />
      </PermissionGuard>
    </StandardPage>
  );
};

export default RoleManagement;

