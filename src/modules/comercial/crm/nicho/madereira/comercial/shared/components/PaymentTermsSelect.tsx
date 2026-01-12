import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/core/ui/library/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/core/ui/library/alert-dialog";
import { Plus, Trash2 } from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";

interface PaymentTermsSelectProps {
  value: string;
  onValueChange: (value: string) => void;
  companyId: string | undefined;
}

export const PaymentTermsSelect = ({ value, onValueChange, companyId }: PaymentTermsSelectProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isManageDialogOpen, setIsManageDialogOpen] = useState(false);
  const [deleteTermId, setDeleteTermId] = useState<string | null>(null);
  const [newTermCode, setNewTermCode] = useState("");
  const [newTermDescription, setNewTermDescription] = useState("");

  // Fetch payment methods
  const { data: paymentMethods } = useQuery({
    queryKey: ['payment-methods'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mod_finance.payment_methods') // Using direct name as it might not be in TABLES yet, or add to TABLES
        .select('*')
        .eq('is_active', true);
      
      if (error) throw error;
      return data || [];
    }
  });

  // Fetch payment terms
  const { data: paymentTerms } = useQuery({
    queryKey: ['payment-terms', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      
      const { data, error } = await supabase
        .from(TABLES.ORCAMENTOS_CONDICOES_PAGAMENTO)
        .select('*') // Now includes installments, payment_method_id
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId
  });

  const getMethodName = (methodId: string) => {
    return paymentMethods?.find(m => m.id === methodId)?.name || '';
  };

  const formatTermDisplay = (term: any) => {
    // If we have the new structured data, use it
    if (term.payment_method_id && term.installments) {
      const methodName = getMethodName(term.payment_method_id);
      return `${methodName} - ${term.installments}x ${term.description ? `(${term.description})` : ''}`;
    }
    // Fallback to legacy behavior
    return `${term.name} - ${term.description || ''}`;
  };

  // Create payment term mutation
  const createPaymentTermMutation = useMutation({
    mutationFn: async () => {
      if (!companyId) throw new Error('Company ID is required');

      const { data, error } = await supabase
        .from(TABLES.ORCAMENTOS_CONDICOES_PAGAMENTO)
        .insert([{
          hub_company_id: companyId,
          name: newTermCode,
          description: newTermDescription
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast({
        title: "Sucesso",
        description: "Condição de pagamento criada com sucesso!"
      });
      queryClient.invalidateQueries({ queryKey: ['payment-terms'] });
      onValueChange(data.id);
      setNewTermCode("");
      setNewTermDescription("");
      setIsDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao criar condição de pagamento",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Delete payment term mutation
  const deletePaymentTermMutation = useMutation({
    mutationFn: async (termId: string) => {
      const { error } = await supabase
        .from(TABLES.ORCAMENTOS_CONDICOES_PAGAMENTO)
        .update({ is_active: false })
        .eq('id', termId);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Sucesso",
        description: "Condição de pagamento excluída com sucesso!"
      });
      queryClient.invalidateQueries({ queryKey: ['payment-terms'] });
      setDeleteTermId(null);
      // Se o termo deletado estava selecionado, limpar a seleção
      if (value === deleteTermId) {
        onValueChange("");
      }
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao excluir condição de pagamento",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const handleCreatePaymentTerm = () => {
    if (!newTermCode.trim() || !newTermDescription.trim()) {
      toast({
        title: "Erro",
        description: "Preencha todos os campos",
        variant: "destructive"
      });
      return;
    }
    createPaymentTermMutation.mutate();
  };

  const handleDeletePaymentTerm = () => {
    if (deleteTermId) {
      deletePaymentTermMutation.mutate(deleteTermId);
    }
  };

  return (
    <div className="flex gap-2">
      <div className="flex-1">
        <Select value={value} onValueChange={onValueChange}>
          <SelectTrigger>
            <SelectValue placeholder="Selecione a condição de pagamento" />
          </SelectTrigger>
          <SelectContent>
            {paymentTerms?.map((term) => (
              <SelectItem key={term.id} value={term.id}>
                {formatTermDisplay(term)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={() => setIsManageDialogOpen(true)}
        title="Gerenciar condições de pagamento"
      >
        <Trash2 className="h-4 w-4" />
      </Button>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" size="icon">
            <Plus className="h-4 w-4" />
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova Condição de Pagamento</DialogTitle>
            <DialogDescription>
              Crie uma nova condição de pagamento para usar em orçamentos
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="code">Código</Label>
              <Input
                id="code"
                value={newTermCode}
                onChange={(e) => setNewTermCode(e.target.value)}
                placeholder="Ex: 30D, 60D, À VISTA"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Input
                id="description"
                value={newTermDescription}
                onChange={(e) => setNewTermDescription(e.target.value)}
                placeholder="Ex: 30 dias, À vista com desconto"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handleCreatePaymentTerm}
                disabled={createPaymentTermMutation.isPending}
              >
                {createPaymentTermMutation.isPending ? "Criando..." : "Criar"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog para gerenciar (excluir) condições de pagamento */}
      <Dialog open={isManageDialogOpen} onOpenChange={setIsManageDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Gerenciar Condições de Pagamento</DialogTitle>
            <DialogDescription>
              Excluir condições de pagamento não utilizadas
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {paymentTerms && paymentTerms.length > 0 ? (
              paymentTerms.map((term) => (
                <div
                  key={term.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50"
                >
                  <div className="flex-1">
                    <p className="font-medium">{term.name}</p>
                    <p className="text-sm text-muted-foreground">{term.description}</p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleteTermId(term.id)}
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))
            ) : (
              <p className="text-center text-muted-foreground py-4">
                Nenhuma condição de pagamento cadastrada
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsManageDialogOpen(false)}
            >
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Alert Dialog de confirmação de exclusão */}
      <AlertDialog open={!!deleteTermId} onOpenChange={(open) => !open && setDeleteTermId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir esta condição de pagamento? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteTermId(null)}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeletePaymentTerm}
              className="bg-destructive hover:bg-destructive/90"
              disabled={deletePaymentTermMutation.isPending}
            >
              {deletePaymentTermMutation.isPending ? "Excluindo..." : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
