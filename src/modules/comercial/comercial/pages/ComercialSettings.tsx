import React from 'react';
import { PageLayout } from '@/modules/comercial/crm/nicho/madereira/comercial/shared/components/PageLayout';
import { SequenceSettingsCard } from '@/modules/comercial/comercial/components/SequenceSettingsCard';
import { WoodQuotationDefaultDatesCard } from '@/modules/comercial/vendas/nicho/madereira/components/WoodQuotationDefaultDatesCard';
import { SettingsPage } from '@/core/ui/library/SettingsPage';

const ComercialSettingsContent = () => {
  return (
      <SettingsPage
        title="Configurações Comerciais"
        description="Gerencie as configurações gerais do módulo comercial, incluindo numeração automática de documentos e prazos padrão."
      >
          <WoodQuotationDefaultDatesCard />
          <SequenceSettingsCard />
      </SettingsPage>
  );
};

export { ComercialSettingsContent };

export const ComercialSettings = () => {
    return (
    <PageLayout title="Configurações Comerciais">
        <ComercialSettingsContent />
    </PageLayout>
  );
};
