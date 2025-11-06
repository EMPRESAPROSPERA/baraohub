import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Plus } from "lucide-react";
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
  const [newTermCode, setNewTermCode] = useState("");
  const [newTermDescription, setNewTermDescription] = useState("");

  // Fetch payment terms
  const { data: paymentTerms } = useQuery({
    queryKey: ['payment-terms', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      
      const { data, error } = await supabase
        .from(TABLES.ORCAMENTOS_CONDICOES_PAGAMENTO)
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .order('name');

      if (error) {
        console.error('[PaymentTermsSelect] Erro ao buscar payment_terms:', error);
        throw error;
      }
      return data || [];
    },
    enabled: !!companyId
  });

  // Create payment term mutation
  const createPaymentTermMutation = useMutation({
    mutationFn: async () => {
      if (!companyId) throw new Error('Company ID is required');

      const { data, error } = await supabase
        .from(TABLES.ORCAMENTOS_CONDICOES_PAGAMENTO)
        .insert([{
          company_id: companyId, // Sistema antigo (mantido para compatibilidade)
          hub_company_id: companyId, // Sistema novo ✅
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
                {term.name} - {term.description}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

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
    </div>
  );
};
