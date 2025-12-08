import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { FileText, DollarSign, Package, User } from 'lucide-react';
import { useEnviarPropostaParaVendas, type PropostaParceiroData } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/useParceiroToVendas';
import { formatCurrency } from '../../utils/formatCurrency';

interface Cliente {
  id: string;
  nome: string;
  email?: string;
  telefone_celular?: string;
  telefone_fixo?: string;
}

interface EnviarPropostaModalProps {
  isOpen: boolean;
  onClose: () => void;
  cliente: Cliente | null;
  parceiroNome: string;
}

export const EnviarPropostaModal: React.FC<EnviarPropostaModalProps> = ({
  isOpen,
  onClose,
  cliente,
  parceiroNome
}) => {
  const [formData, setFormData] = useState({
    produto: '',
    valor: '',
    observacoes: ''
  });
  
  const enviarPropostaMutation = useEnviarPropostaParaVendas();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!cliente) return;

    const telefone = cliente.telefone_celular || cliente.telefone_fixo;
    const valor = parseFloat(formData.valor.replace(/[^\d,]/g, '').replace(',', '.')) || 0;

    const propostagData: PropostaParceiroData = {
      clienteId: cliente.id,
      clienteNome: cliente.nome,
      clienteEmail: cliente.email,
      clienteTelefone: telefone,
      parceiroNome,
      produto: formData.produto,
      valor: valor,
      observacoes: formData.observacoes
    };

    await enviarPropostaMutation.mutateAsync(propostagData);
    handleClose();
  };

  const handleClose = () => {
    setFormData({
      produto: '',
      valor: '',
      observacoes: ''
    });
    onClose();
  };

  const handleValorChange = (value: string) => {
    // Remove caracteres não numéricos
    const numbersOnly = value.replace(/\D/g, '');
    // Formata como moeda
    if (numbersOnly) {
      const formatted = formatCurrency(parseInt(numbersOnly) / 100);
      setFormData({ ...formData, valor: formatted });
    } else {
      setFormData({ ...formData, valor: '' });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Enviar Proposta para Vendas ADM
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cliente">Cliente</Label>
            <div className="flex items-center gap-2 p-3 bg-muted/30 dark:bg-muted/20 rounded-lg">
              <User className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
              <span className="font-medium">{cliente?.nome || 'Não selecionado'}</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="parceiro">Parceiro</Label>
            <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
              <User className="h-4 w-4 text-blue-500" />
              <span className="font-medium text-blue-700">{parceiroNome}</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="produto">Produto/Serviço *</Label>
            <div className="relative">
              <Package className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                id="produto"
                value={formData.produto}
                onChange={(e) => setFormData({ ...formData, produto: e.target.value })}
                placeholder="Nome do produto ou serviço"
                className="pl-10"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="valor">Valor da Proposta</Label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                id="valor"
                value={formData.valor}
                onChange={(e) => handleValorChange(e.target.value)}
                placeholder="R$ 0,00"
                className="pl-10"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="observacoes">Observações</Label>
            <Textarea
              id="observacoes"
              value={formData.observacoes}
              onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
              placeholder="Detalhes adicionais sobre a proposta..."
              rows={3}
            />
          </div>

          <div className="bg-blue-50 p-3 rounded-lg">
            <p className="text-sm text-blue-700">
              <strong>Atenção:</strong> Esta proposta será criada no funil "Vendas ADM" 
              e ficará disponível para a equipe de vendas processar.
            </p>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={enviarPropostaMutation.isPending || !formData.produto.trim()}
              className="bg-gradient-to-r from-green-500 to-blue-600 text-white"
            >
              {enviarPropostaMutation.isPending ? 'Enviando...' : 'Enviar Proposta'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};