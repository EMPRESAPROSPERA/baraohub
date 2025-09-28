import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus } from 'lucide-react';

interface PaymentTerm {
  id: string;
  name: string;
  description?: string;
}

interface PaymentTermsSelectProps {
  value?: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
}

export const PaymentTermsSelect: React.FC<PaymentTermsSelectProps> = ({
  value,
  onValueChange,
  placeholder = "Selecione as condições"
}) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newTermName, setNewTermName] = useState('');
  const [newTermDescription, setNewTermDescription] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch payment terms
  const { data: paymentTerms = [] } = useQuery({
    queryKey: ['payment-terms'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payment_terms')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data as PaymentTerm[];
    }
  });

  // Create new payment term mutation
  const createPaymentTermMutation = useMutation({
    mutationFn: async ({ name, description }: { name: string; description?: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.id)
        .single();

      if (!profile?.company_id) throw new Error('Company not found');

      const { data, error } = await supabase
        .from('payment_terms')
        .insert({
          name: name.trim(),
          description: description?.trim() || null,
          company_id: profile.company_id
        })
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          throw new Error('Esta condição de pagamento já existe');
        }
        throw error;
      }

      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['payment-terms'] });
      onValueChange(data.name);
      setIsDialogOpen(false);
      setNewTermName('');
      setNewTermDescription('');
      toast({
        title: "Sucesso!",
        description: "Condição de pagamento criada com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao criar condição de pagamento.",
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTermName.trim()) {
      toast({
        title: "Erro",
        description: "Nome da condição de pagamento é obrigatório.",
        variant: "destructive",
      });
      return;
    }

    createPaymentTermMutation.mutate({
      name: newTermName,
      description: newTermDescription
    });
  };

  return (
    <>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {paymentTerms.map((term) => (
            <SelectItem key={term.id} value={term.name}>
              {term.name}
            </SelectItem>
          ))}
          <div className="border-t mt-2 pt-2">
            <Button
              variant="ghost"
              className="w-full justify-start text-left h-auto p-2"
              onClick={() => setIsDialogOpen(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Cadastrar nova condição
            </Button>
          </div>
        </SelectContent>
      </Select>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Nova Condição de Pagamento</DialogTitle>
            <DialogDescription>
              Cadastre uma nova condição de pagamento que ficará disponível para futuros orçamentos.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">Nome da Condição *</Label>
              <Input
                id="name"
                value={newTermName}
                onChange={(e) => setNewTermName(e.target.value)}
                placeholder="Ex: À vista, 30 dias, 30/60 dias"
                required
              />
            </div>
            <div>
              <Label htmlFor="description">Descrição (Opcional)</Label>
              <Textarea
                id="description"
                value={newTermDescription}
                onChange={(e) => setNewTermDescription(e.target.value)}
                placeholder="Detalhes adicionais sobre a condição de pagamento..."
                rows={3}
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
                type="submit" 
                disabled={createPaymentTermMutation.isPending}
              >
                {createPaymentTermMutation.isPending ? 'Criando...' : 'Criar'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};