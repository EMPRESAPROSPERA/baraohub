/**
 * UnifiedClientDetailsModal - Wrapper for Atendimento Module
 * Uses master component from @/core/ui/components/modals/UnifiedClientDetailsModal
 * with custom renderContent for module-specific data handling
 */

import React from 'react';
import {
  UnifiedClientDetailsModal as MasterModal,
  useUnifiedClientModal,
} from '@/core/ui/components/modals/UnifiedClientDetailsModal';
import { UnifiedCardView } from './components/UnifiedCardView';
import { type UnifiedClientData, denormalizeData, unifyData } from './utils/dataUnifier';
import { useUpdateNegocio } from '@/modules/comercial/crm/nicho/madereira/hooks/useNegocioMutations';
import { useUpdatePropostaCliente } from './hooks/useUpdatePropostaCliente';
import { toast } from 'sonner';
import type { Negocio } from '@/modules/comercial/crm/nicho/madereira/hooks/useNegocios';
import type { PropostaClienteData } from '../types/PropostaClienteData';

export interface UnifiedClientDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: Negocio | PropostaClienteData | null;
  mode?: 'view' | 'edit';
  onStartConversation?: (data: unknown) => void;
  onEdit?: (data: unknown) => void;
  onDelete?: (id: string) => void;
  onSave?: (updatedData: unknown) => void;
}

export const UnifiedClientDetailsModal = ({
  open,
  onOpenChange,
  data,
  mode = 'view',
  onStartConversation,
  onEdit,
  onDelete,
  onSave,
}: UnifiedClientDetailsModalProps) => {
  const updateNegocio = useUpdateNegocio();
  const updatePropostaCliente = useUpdatePropostaCliente();

  const modal = useUnifiedClientModal({
    initialOpen: open,
    initialMode: mode as 'view' | 'edit',
    onSave: async (updatedData) => {
      const denormalized = denormalizeData(updatedData as UnifiedClientData);

      const unified = unifyData(data as unknown);
      if (unified._originalType === 'negocio') {
        await updateNegocio.mutateAsync(denormalized as unknown);
        toast.success('Negócio atualizado com sucesso!');
      } else {
        await updatePropostaCliente.mutateAsync(denormalized as unknown);
        toast.success('Cliente atualizado com sucesso!');
      }
      onSave?.(denormalized);
    },
    onDelete: async (id) => {
      onDelete?.(id);
    },
    onEdit: (data) => {
      onEdit?.(data);
    },
  });

  React.useEffect(() => {
    if (data && open) {
      const unified = unifyData(data as unknown);
      modal.set_data(unified as unknown);
    }
  }, [data, open]);

  React.useEffect(() => {
    modal.open_modal(data as unknown);
  }, [open]);

  const unifiedData = modal.data ? unifyData(modal.data as unknown) : null;

  return (
    <MasterModal
      {...modal.modalProps}
      onOpenChange={onOpenChange}
      data={unifiedData}
      title={unifiedData?.title}
      isPerson={unifiedData?.tipo_pessoa === 'fisica' || unifiedData?.tipo_pessoa === 'PF'}
      isCompany={unifiedData?.tipo_pessoa === 'juridica' || unifiedData?.tipo_pessoa === 'PJ'}
      onStartConversation={onStartConversation}
      isSaving={updateNegocio.isPending || updatePropostaCliente.isPending}
      renderContent={(data, isEditMode, onFieldChange) => (
        <UnifiedCardView
          clientData={data as UnifiedClientData}
          isEditMode={isEditMode}
          onFieldChange={onFieldChange}
        />
      )}
    />
  );
};
