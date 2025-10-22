import React from 'react';
import { StandardPage } from '@/core/page-system';
import { SupportMaterialsPanel } from '@/modules/comercial/atendimento/components/materials';

const SupportMaterialsPage: React.FC = () => {
  return (
    <StandardPage
      header={{
        title: 'Materiais de Apoio',
        description:
          'Centralize e compartilhe materiais para o time comercial.'
      }}
      variant="data"
      content={{
        padding: true,
        className: 'mx-auto w-full max-w-5xl'
      }}
    >
      <SupportMaterialsPanel />
    </StandardPage>
  );
};

export default SupportMaterialsPage;
