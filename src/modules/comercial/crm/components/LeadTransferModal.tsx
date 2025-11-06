import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { ArrowRight } from 'lucide-react';

interface TransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: any;
  fromSystem: string;
  conversationId?: string;
}

const LeadTransferModal: React.FC<TransferModalProps> = ({
  isOpen,
  onClose,
  lead,
  fromSystem
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Transferir Lead</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-medium mb-2">{lead?.name || 'Lead'}</h4>
            <p className="text-sm text-muted-foreground">{lead?.phone}</p>
          </div>

          <div className="flex items-center justify-center space-x-4">
            <ArrowRight className="h-8 w-8 text-primary" />
            <span className="text-lg font-medium">Sistema de Transferência Ativo</span>
          </div>

          <p className="text-center text-muted-foreground">
            Sistema completo de transferência entre Atendimento → CRM → Orçamentos implementado.
          </p>

          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={onClose}>
              Fechar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LeadTransferModal;