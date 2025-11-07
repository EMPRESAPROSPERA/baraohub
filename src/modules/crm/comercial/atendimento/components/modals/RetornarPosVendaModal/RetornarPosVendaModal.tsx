import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { ArrowLeft, FileText } from 'lucide-react';
import { useRetornarPosVenda } from '@/modules/crm/pos-venda/hooks/usePosVendaIntegration';
import styles from './RetornarPosVendaModal.module.css';

export interface RetornarPosVendaModalProps {
  isOpen: boolean;
  onClose: () => void;
  conversationId: string;
  clientName: string;
}

export const RetornarPosVendaModal: React.FC<RetornarPosVendaModalProps> = ({
  isOpen,
  onClose,
  conversationId,
  clientName
}) => {
  const [observacoes, setObservacoes] = useState('');
  const retornarPosVendaMutation = useRetornarPosVenda();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    await retornarPosVendaMutation.mutateAsync({
      conversationId,
      observacoes: observacoes.trim() || 'Retornado ao pós-venda sem observações'
    });

    handleClose();
  };

  const handleClose = () => {
    setObservacoes('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className={styles.dialogContent}>
        <DialogHeader>
          <DialogTitle className={styles.header}>
            <ArrowLeft className={styles.headerIcon} />
            Retornar ao Pós-Venda
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.fieldGroup}>
            <Label htmlFor="cliente">Cliente</Label>
            <div className={styles.clientBox}>
              <FileText className={styles.clientIcon} />
              <span className={styles.clientName}>{clientName}</span>
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <Label htmlFor="observacoes">Observações do Atendimento</Label>
            <Textarea
              id="observacoes"
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Registre as observações sobre o atendimento realizado..."
              rows={4}
            />
          </div>

          <div className={styles.actions}>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={retornarPosVendaMutation.isPending}
              className={styles.submitButton}
            >
              {retornarPosVendaMutation.isPending ? 'Retornando...' : 'Retornar ao Pós-Venda'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};