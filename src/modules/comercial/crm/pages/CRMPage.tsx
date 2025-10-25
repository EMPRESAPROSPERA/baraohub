
import React from 'react';
import CRMKanban from '../components/kanban/CRMKanban';

const CRMPage = () => {
  console.log('CRMPage carregada com sucesso');
  
  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-slate-50 via-white to-slate-50 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-slate-200/60">
      {/* Header com design moderno */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-slate-200/60 bg-gradient-to-r from-blue-50/50 via-white to-purple-50/50">
        <div>
          <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            CRM - Múltiplos Funis
          </h1>
          <p className="text-sm text-slate-600">
            Gerencie seus funis de vendas e oportunidades
          </p>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-white/50 p-4">
        <CRMKanban />
      </div>
    </div>
  );
};

export default CRMPage;
