
import React from 'react';
import { StandardPage } from '@/core/page-system';
import CRMKanban from '../components/kanban/CRMKanban';

const CRMPage = () => {
  console.log('CRMPage carregada com sucesso');
  
  return (
    <StandardPage
      variant="data"
      header={{
        title: "CRM - Múltiplos Funis",
        description: "Gerencie seus funis de vendas e oportunidades"
      }}
      content={{
        padding: false,
        className: "h-full flex flex-col overflow-hidden"
      }}
    >
      {/* Kanban Principal */}
      <CRMKanban />
    </StandardPage>
  );
};

export default CRMPage;
