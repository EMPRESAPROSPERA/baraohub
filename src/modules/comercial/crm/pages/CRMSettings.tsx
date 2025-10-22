
import React from 'react';
import { StandardPage } from '@/core/page-system';
import { FunnelManagementTabs } from '../components/settings/FunnelManagementTabs';

const CRMSettings = () => {
  return (
    <StandardPage
      variant="settings"
      header={{
        title: "CRM - Configurações",
        description: "Gerencie seus funis de vendas e visualize o kanban"
      }}
    >
      <FunnelManagementTabs />
    </StandardPage>
  );
};

export default CRMSettings;
