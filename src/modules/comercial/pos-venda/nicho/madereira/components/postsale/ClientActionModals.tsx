
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Textarea } from "@/core/ui/library/textarea";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { PostSaleClient } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSaleClients';

interface ClientActionModalsProps {
  client: PostSaleClient | null;
  modalType: 'contact' | 'observation' | 'move' | null;
  onClose: () => void;
}

export const ClientActionModals: React.FC<ClientActionModalsProps> = ({
  client,
  modalType,
  onClose,
}) => {
  const [observacao, setObservacao] = useState('');
  const [newSituacao, setNewSituacao] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;

    // Como removemos os hooks de a��o, apenas fechamos o modal por agora
    // Os hooks podem ser implementados posteriormente se necess�rio
    handleClose();
  };

  const handleClose = () => {
    setObservacao('');
    setNewSituacao('');
    onClose();
  };

  if (!client || !modalType) return null;

  return (
    <Dialog open={!!modalType} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {modalType === 'contact' && 'Registrar Contato'}
            {modalType === 'observation' && 'Adicionar Observa��o'}
            {modalType === 'move' && 'Alterar Situa��o'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="text-sm text-muted-foreground dark:text-muted-foreground/80 mb-4">
            Cliente: <span className="font-medium">{client.pessoa}</span>
          </div>

          {modalType === 'contact' && (
            <div>
              <Label htmlFor="observacao">Observa��o do Contato</Label>
              <Textarea
                id="observacao"
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Descreva o que foi tratado no contato..."
                className="mt-1"
              />
            </div>
          )}

          {modalType === 'observation' && (
            <div>
              <Label htmlFor="observacao">Observa��o</Label>
              <Textarea
                id="observacao"
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Adicione uma observa��o sobre o cliente..."
                className="mt-1"
                required
              />
            </div>
          )}

          {modalType === 'move' && (
            <div>
              <Label htmlFor="situacao">Nova Situa��o</Label>
              <Select value={newSituacao} onValueChange={setNewSituacao}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Selecione a nova situa��o" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Ativo">Ativo</SelectItem>
                  <SelectItem value="Em Risco">Em Risco</SelectItem>
                  <SelectItem value="Perdido">Perdido</SelectItem>
                  <SelectItem value="Finalizado">Finalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button type="button" variant="outline" onClick={handleClose} className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" className="flex-1">
              {modalType === 'contact' && 'Registrar Contato'}
              {modalType === 'observation' && 'Adicionar Observa��o'}
              {modalType === 'move' && 'Alterar Situa��o'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
