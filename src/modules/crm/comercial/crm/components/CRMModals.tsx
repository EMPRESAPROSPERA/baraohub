
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
// import { CreateNegocioForm } from '@/modules/crm/comercial/atendimento/components/business/CreateNegocioForm'; // Módulo isolado
import { BulkDeleteModal } from './BulkDeleteModal';
import { Negocio } from '../types';

interface CRMModalsProps {
  selectedFunnelId: string;
  isCreateNegocioOpen: boolean;
  onCloseCreateNegocio: () => void;
  onCreateNegocioSuccess: () => void;
  isBulkDeleteOpen: boolean;
  onCloseBulkDelete: () => void;
  onConfirmBulkDelete: () => Promise<void>;
  selectedCount: number;
  isBulkDeleteLoading: boolean;
}

export const CRMModals = ({
  selectedFunnelId,
  isCreateNegocioOpen,
  onCloseCreateNegocio,
  onCreateNegocioSuccess,
  isBulkDeleteOpen,
  onCloseBulkDelete,
  onConfirmBulkDelete,
  selectedCount,
  isBulkDeleteLoading
}: CRMModalsProps) => {
  return (
    <>
      <Dialog open={isCreateNegocioOpen} onOpenChange={onCloseCreateNegocio}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo Negócio</DialogTitle>
          </DialogHeader>
          {/* <CreateNegocioForm
            conversationId=""
            onSuccess={onCreateNegocioSuccess}
          /> */}
          <div className="p-4 text-center text-muted-foreground">
            Módulo de criação de negócio temporariamente indisponível
          </div>
        </DialogContent>
      </Dialog>

      <BulkDeleteModal
        isOpen={isBulkDeleteOpen}
        onClose={onCloseBulkDelete}
        onConfirm={onConfirmBulkDelete}
        selectedCount={selectedCount}
        isLoading={isBulkDeleteLoading}
      />
    </>
  );
};


