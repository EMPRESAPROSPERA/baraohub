import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { Loader2, User, UserCheck, X } from 'lucide-react';
import { useVendedoresParceiros } from '@/modules/gestao/parceiros/nicho/madereira/hooks/useVendedoresParceiros';
import { useAssignParceiroVendedor, useRemoveParceiroVendedor } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/useAssignParceiroVendedor';
import { PostSaleClient } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSaleClients';

interface AssignParceiroVendedorModalProps {
  isOpen: boolean;
  onClose: () => void;
  client: PostSaleClient | null;
}

export const AssignParceiroVendedorModal: React.FC<AssignParceiroVendedorModalProps> = ({
  isOpen,
  onClose,
  client,
}) => {
  const [selectedParceiroVendedor, setSelectedParceiroVendedor] = useState<string>('');
  
  const { data: vendedoresParceiros = [], isLoading: loadingVendedores } = useVendedoresParceiros();
  const assignMutation = useAssignParceiroVendedor();
  const removeMutation = useRemoveParceiroVendedor();

  const handleAssign = async () => {
    if (!client || !selectedParceiroVendedor) return;

    const selected = vendedoresParceiros.find(v => v.id === selectedParceiroVendedor);
    if (!selected) return;

    await assignMutation.mutateAsync({
      clienteId: client.id,
      parceiroVendedorId: selected.id,
      parceiroVendedorNome: selected.full_name,
      parceiroVendedorTipo: selected.role
    });

    onClose();
    setSelectedParceiroVendedor('');
  };

  const handleRemove = async () => {
    if (!client) return;

    await removeMutation.mutateAsync(client.id);
    onClose();
  };

  const isLoading = assignMutation.isPending || removeMutation.isPending;

  if (!client) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Atribuir Parceiro/Vendedor
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Info do Cliente */}
          <div className="bg-muted/50 p-4 rounded-lg">
            <h3 className="font-medium mb-2">Cliente</h3>
            <p className="text-sm font-medium">{client.pessoa}</p>
            <p className="text-sm text-muted-foreground">{client.produto}</p>
            {client.telefone && (
              <p className="text-sm text-muted-foreground">{client.telefone}</p>
            )}
          </div>

          {/* Atribuição Atual */}
          {client.parceiro_vendedor_nome && (
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-medium">Atribuído atualmente:</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRemove}
                  disabled={isLoading}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  {removeMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <X className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <Badge variant={client.parceiro_vendedor_tipo === 'vendedor' ? 'default' : 'secondary'}>
                  {client.parceiro_vendedor_tipo === 'vendedor' ? 'Vendedor' : 'Parceiro'}
                </Badge>
                <span className="text-sm font-medium">{client.parceiro_vendedor_nome}</span>
              </div>
            </div>
          )}

          {/* Seleção de Novo Parceiro/Vendedor */}
          <div className="space-y-3">
            <label className="text-sm font-medium">
              {client.parceiro_vendedor_nome ? 'Alterar para:' : 'Selecionar Parceiro/Vendedor:'}
            </label>
            
            {loadingVendedores ? (
              <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-md">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Carregando vendedores e parceiros...</span>
              </div>
            ) : (
              <Select value={selectedParceiroVendedor} onValueChange={setSelectedParceiroVendedor}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um vendedor ou parceiro" />
                </SelectTrigger>
                <SelectContent>
                  {vendedoresParceiros.map((person) => (
                    <SelectItem key={person.id} value={person.id}>
                      <div className="flex items-center gap-2">
                        <Badge variant={person.role === 'vendedor' ? 'default' : 'secondary'} className="text-xs">
                          {person.role === 'vendedor' ? 'Vendedor' : 'Parceiro'}
                        </Badge>
                        <span>{person.full_name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Botões de Ação */}
          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleAssign}
              disabled={!selectedParceiroVendedor || isLoading}
              className="flex-1"
            >
              {assignMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Atribuindo...
                </>
              ) : (
                <>
                  <UserCheck className="h-4 w-4 mr-2" />
                  Atribuir
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};