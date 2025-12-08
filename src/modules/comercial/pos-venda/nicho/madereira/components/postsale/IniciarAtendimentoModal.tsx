import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { MessageCircle, Phone, User } from 'lucide-react';
import { useIniciarAtendimento } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePosVendaIntegration';

interface Cliente {
  id: string;
  pessoa: string;
  telefone?: string;
}

interface IniciarAtendimentoModalProps {
  isOpen: boolean;
  onClose: () => void;
  cliente: Cliente | null;
}

export const IniciarAtendimentoModal: React.FC<IniciarAtendimentoModalProps> = ({
  isOpen,
  onClose,
  cliente
}) => {
  const [motivo, setMotivo] = useState('');
  const iniciarAtendimentoMutation = useIniciarAtendimento();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!cliente) return;

    const telefone = cliente.telefone;

    await iniciarAtendimentoMutation.mutateAsync({
      clienteId: cliente.id,
      clienteNome: cliente.pessoa,
      clienteTelefone: telefone,
      motivo: motivo.trim() || 'Solicitação de atendimento'
    });

    handleClose();
  };

  const handleClose = () => {
    setMotivo('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />
            Iniciar Atendimento
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cliente">Cliente</Label>
            <div className="flex items-center gap-2 p-3 bg-muted/30 dark:bg-muted/20 rounded-lg">
              <User className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
              <span className="font-medium">{cliente?.pessoa || 'Não selecionado'}</span>
            </div>
          </div>

          {cliente?.telefone && (
            <div className="space-y-2">
              <Label htmlFor="telefone">Telefone</Label>
              <div className="flex items-center gap-2 p-3 bg-muted/30 dark:bg-muted/20 rounded-lg">
                <Phone className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
                <span>{cliente.telefone}</span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="motivo">Motivo do Atendimento</Label>
            <Textarea
              id="motivo"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Descreva o motivo do atendimento..."
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={iniciarAtendimentoMutation.isPending}
              className="bg-gradient-to-r from-blue-500 to-purple-600 text-white"
            >
              {iniciarAtendimentoMutation.isPending ? 'Iniciando...' : 'Iniciar Atendimento'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};