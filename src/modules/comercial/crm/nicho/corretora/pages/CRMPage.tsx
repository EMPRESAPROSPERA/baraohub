/**
 * Página principal do CRM - Nicho Corretora
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useState } from 'react';
import { RefactoredKanban } from '../components/kanban';
import { Negocio } from '../services/negociosService';
import { useAvailableFunnels } from '../hooks';

export const CRMPage = () => {
  const [selectedFunnelId, setSelectedFunnelId] = useState<string>('');
  const { data: funnels } = useAvailableFunnels();

  // Selecionar o primeiro funil automaticamente se disponível
  React.useEffect(() => {
    if (funnels && funnels.length > 0 && !selectedFunnelId) {
      setSelectedFunnelId(funnels[0].id);
    }
  }, [funnels, selectedFunnelId]);

  const handleNegocioClick = (negocio: Negocio) => {
    console.log('Negócio clicado:', negocio);
    // Implementar abertura de modal de detalhes
  };

  const handleCreateNegocio = (stageId: string) => {
    console.log('Criar negócio na etapa:', stageId);
    // Implementar abertura de modal de criação
  };

  const handleFunnelChange = (funnelId: string) => {
    setSelectedFunnelId(funnelId);
  };

  return (
    <div className="h-full w-full flex flex-col">
      <div className="flex-1 overflow-hidden">
        <RefactoredKanban
          selectedFunnelId={selectedFunnelId}
          onNegocioClick={handleNegocioClick}
          onCreateNegocio={handleCreateNegocio}
          onFunnelChange={handleFunnelChange}
        />
      </div>
    </div>
  );
};

