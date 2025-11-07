
import React, { useState, useEffect } from 'react';
import { RefactoredKanban } from './RefactoredKanban';
import { useAvailableFunnels } from '../../hooks/useAvailableFunnels';
import { useUserRole } from '@/core/modules/users/hooks/useUserRole';
import { Negocio } from '../../hooks/useNegocios';
import { useToast } from "@/core/ui/hooks/useToast";
import { Button } from "@/core/ui/library/button";
import { Plus } from 'lucide-react';
import { CreateFunnelForm } from '../settings/CreateFunnelForm';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";

export const CRMKanban = () => {
  const [selectedFunnelId, setSelectedFunnelId] = useState('');
  const [showCreateFunnel, setShowCreateFunnel] = useState(false);
  const { data: availableFunnels, isLoading: funnelsLoading } = useAvailableFunnels();
  const { role, strategies } = useUserRole();
  const { toast } = useToast();

  // Selecionar o primeiro funil disponível automaticamente com estratégia baseada no papel
  useEffect(() => {
    if (funnelsLoading) return;

    // PREVENÇÃO DE LOOP: só executar se não há funil selecionado E há funis disponíveis
    if (availableFunnels && availableFunnels.length > 0 && !selectedFunnelId) {
      console.log('🎯 CRMKanban: Auto-selecionando funil...');
      console.log('🎯 Papel do usuário:', role);
      console.log('🎯 Funis encontrados:', availableFunnels.length);
      console.log('🎯 Funis detalhes:', availableFunnels.map(f => ({
        name: f.name,
        type: 'Corporativo',
        id: f.id.substring(0, 8)
      })));

      // A nova lógica de useAvailableFunnels já ordena os funis corretamente
      const selectedFunnel = availableFunnels[0];
      
      console.log('✅ Funil auto-selecionado:', {
        name: selectedFunnel.name,
        type: 'Corporativo',
        strategy: 'Apenas funis corporativos'
      });
      
      setSelectedFunnelId(selectedFunnel.id);
    } else if (!funnelsLoading && (!availableFunnels || availableFunnels.length === 0)) {
      console.warn('⚠️ CRMKanban: Nenhum funil disponível encontrado - vendedor deve ver funis corporativos!');
    }
  }, [availableFunnels, funnelsLoading, selectedFunnelId, role, strategies]);

  const handleNegocioClick = (negocio: Negocio) => {
    console.log('Negócio clicado:', negocio);
  };

  const handleCreateNegocio = (stageId: string) => {
    console.log('Criar novo negócio na etapa:', stageId);
  };

  const handleFunnelChange = (funnelId: string) => {
    console.log('Trocando para o funil:', funnelId);
    setSelectedFunnelId(funnelId);
  };

  const handleCreateFunnelSuccess = () => {
    setShowCreateFunnel(false);
    toast({
      title: "Funil criado com sucesso!",
      description: "Você pode começar a usar seu novo funil agora.",
    });
  };

  if (funnelsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Carregando funis...</p>
      </div>
    );
  }

  // Se não há funis disponíveis, mostrar mensagem específica por papel
  if (!availableFunnels || availableFunnels.length === 0) {
    const isVendedor = role === 'vendedor';
    
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="text-center">
          <h3 className="text-lg font-semibold mb-2">
            {isVendedor ? 'Aguardando configuração de funis' : 'Nenhum funil disponível'}
          </h3>
          <p className="text-muted-foreground mb-4">
            {isVendedor 
              ? 'Entre em contato com o administrador para que funis corporativos sejam configurados para você.'
              : 'Crie seu primeiro funil para começar a gerenciar seus negócios'
            }
          </p>
          {!isVendedor && (
            <Button 
              onClick={() => setShowCreateFunnel(true)}
              className="mp-glass-button"
            >
              <Plus className="h-4 w-4 mr-2" />
              Criar Primeiro Funil
            </Button>
          )}
        </div>

        {!isVendedor && (
          <Dialog open={showCreateFunnel} onOpenChange={setShowCreateFunnel}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Criar Novo Funil</DialogTitle>
              </DialogHeader>
              <CreateFunnelForm onSuccess={handleCreateFunnelSuccess} />
            </DialogContent>
          </Dialog>
        )}
      </div>
    );
  }

  if (!selectedFunnelId) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Configurando funil...</p>
      </div>
    );
  }

  return (
    <div className="h-full">
      <RefactoredKanban
        selectedFunnelId={selectedFunnelId}
        onNegocioClick={handleNegocioClick}
        onCreateNegocio={handleCreateNegocio}
        onFunnelChange={handleFunnelChange}
      />
    </div>
  );
};

export default CRMKanban;
