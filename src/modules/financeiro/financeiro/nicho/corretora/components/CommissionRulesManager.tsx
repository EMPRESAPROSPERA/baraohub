import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Edit, Plus, Trash2, TrendingUp } from "lucide-react";
import { useForm } from "react-hook-form";

interface CommissionRule {
  id?: string;
  min_sales_amount: number;
  max_sales_amount: number | null;
  base_commission_percent: number;
  bonus_amount: number;
  effective_commission_percent: number;
  is_active: boolean;
}

interface CommissionRulesManagerProps {
  companyId: string;
}

export const CommissionRulesManager = ({ companyId }: CommissionRulesManagerProps) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<CommissionRule | null>(null);
  const queryClient = useQueryClient();

  const { register, handleSubmit, reset, setValue, watch } = useForm<CommissionRule>({
    defaultValues: {
      base_commission_percent: 1.0,
      bonus_amount: 0,
      is_active: true
    }
  });

  // Calcular comissão efetiva automaticamente
  const minSales = watch('min_sales_amount');
  const maxSales = watch('max_sales_amount');
  const basePercent = watch('base_commission_percent');
  const bonusAmount = watch('bonus_amount');

  const calculateEffectivePercent = () => {
    const salesAmount = maxSales || minSales;
    if (!salesAmount || salesAmount === 0) return basePercent;
    
    const baseCommission = (salesAmount * basePercent) / 100;
    const totalCommission = baseCommission + bonusAmount;
    return (totalCommission / salesAmount) * 100;
  };

  // Query para buscar regras
  const { data: rules = [], isLoading } = useQuery({
    queryKey: ['commission-rules', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('commission_rules')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('min_sales_amount');
      
      if (error) throw error;
      return data;
    },
    enabled: !!companyId
  });

  // Mutation para criar/atualizar regra
  const saveMutation = useMutation({
    mutationFn: async (rule: CommissionRule) => {
      const effectivePercent = calculateEffectivePercent();
      
      const ruleData = {
        ...rule,
        company_id: companyId,
        effective_commission_percent: effectivePercent,
        max_sales_amount: rule.max_sales_amount || null
      };

      if (rule.id) {
        const { error } = await supabase
          .from('commission_rules')
          .update(ruleData)
          .eq('id', rule.id);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('commission_rules')
          .insert(ruleData);
        
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['commission-rules', companyId] });
      toast.success(editingRule ? 'Regra atualizada' : 'Regra criada');
      setIsDialogOpen(false);
      setEditingRule(null);
      reset();
    },
    onError: (error: unknown) => {
      toast.error(`Erro ao salvar regra: ${error.message}`);
    }
  });

  // Mutation para deletar regra
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('commission_rules')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['commission-rules', companyId] });
      toast.success('Regra excluída');
    },
    onError: (error: unknown) => {
      toast.error(`Erro ao excluir regra: ${error.message}`);
    }
  });

  const handleEdit = (rule: unknown) => {
    setEditingRule(rule);
    setValue('min_sales_amount', rule.min_sales_amount);
    setValue('max_sales_amount', rule.max_sales_amount);
    setValue('base_commission_percent', rule.base_commission_percent);
    setValue('bonus_amount', rule.bonus_amount);
    setValue('is_active', rule.is_active);
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Deseja realmente excluir esta regra de comissão?')) {
      deleteMutation.mutate(id);
    }
  };

  const onSubmit = (data: CommissionRule) => {
    saveMutation.mutate({
      ...data,
      id: editingRule?.id
    });
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingRule(null);
    reset();
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  // Criar regras padrão do Barão dos Móveis
  const createDefaultRules = async () => {
    const defaultRules = [
      { min: 60000, max: 119999, base: 1.0, bonus: 0, effective: 1.00 },
      { min: 120000, max: 199999, base: 1.0, bonus: 200, effective: 1.17 },
      { min: 200000, max: 279999, base: 1.0, bonus: 1000, effective: 1.50 },
      { min: 280000, max: null, base: 1.0, bonus: 1800, effective: 1.64 }
    ];

    try {
      for (const rule of defaultRules) {
        await supabase.from('commission_rules').insert({
          company_id: companyId,
          min_sales_amount: rule.min,
          max_sales_amount: rule.max,
          base_commission_percent: rule.base,
          bonus_amount: rule.bonus,
          effective_commission_percent: rule.effective,
          is_active: true
        });
      }

      queryClient.invalidateQueries({ queryKey: ['commission-rules', companyId] });
      toast.success('Regras padrão criadas com sucesso');
    } catch (error: unknown) {
      toast.error(`Erro ao criar regras: ${error.message}`);
    }
  };

  return (
    <Card className="border-blue-200 dark:border-blue-900">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Regras de Comissão
            </CardTitle>
            <CardDescription>
              Configure as faixas de vendas e comissões progressivas para vendedores
            </CardDescription>
          </div>
          <div className="flex gap-2">
            {rules.length === 0 && (
              <Button variant="outline" onClick={createDefaultRules}>
                Criar Regras Padrão
              </Button>
            )}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => setEditingRule(null)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Regra
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {editingRule ? 'Editar Regra' : 'Nova Regra de Comissão'}
                  </DialogTitle>
                  <DialogDescription>
                    Configure a faixa de vendas e os valores de comissão
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="min_sales">Vendas Mínimas (R$)</Label>
                      <Input
                        id="min_sales"
                        type="number"
                        step="0.01"
                        {...register('min_sales_amount', { required: true, valueAsNumber: true })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="max_sales">Vendas Máximas (R$)</Label>
                      <Input
                        id="max_sales"
                        type="number"
                        step="0.01"
                        placeholder="Deixe vazio para sem limite"
                        {...register('max_sales_amount', { valueAsNumber: true })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="base_percent">Comissão Base (%)</Label>
                      <Input
                        id="base_percent"
                        type="number"
                        step="0.01"
                        {...register('base_commission_percent', { required: true, valueAsNumber: true })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="bonus">Bonificação (R$)</Label>
                      <Input
                        id="bonus"
                        type="number"
                        step="0.01"
                        {...register('bonus_amount', { required: true, valueAsNumber: true })}
                      />
                    </div>
                  </div>

                  <div className="p-3 bg-muted rounded-lg">
                    <p className="text-sm font-semibold">Comissão Efetiva:</p>
                    <p className="text-2xl font-bold text-primary">
                      {calculateEffectivePercent().toFixed(2)}%
                    </p>
                  </div>

                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={handleCloseDialog}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={saveMutation.isPending}>
                      {saveMutation.isPending ? 'Salvando...' : 'Salvar'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-center text-muted-foreground py-8">Carregando...</p>
        ) : rules.length === 0 ? (
          <div className="text-center py-8">
            <TrendingUp className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">
              Nenhuma regra de comissão cadastrada
            </p>
            <p className="text-sm text-muted-foreground">
              Crie regras padrão ou adicione manualmente
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Faixa de Vendas</TableHead>
                <TableHead>Comissão Base</TableHead>
                <TableHead>Bonificação</TableHead>
                <TableHead>Comissão Efetiva</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rules.map((rule) => (
                <TableRow key={rule.id}>
                  <TableCell>
                    {formatCurrency(rule.min_sales_amount)} 
                    {' - '}
                    {rule.max_sales_amount 
                      ? formatCurrency(rule.max_sales_amount)
                      : 'Sem limite'}
                  </TableCell>
                  <TableCell>{rule.base_commission_percent}%</TableCell>
                  <TableCell>{formatCurrency(rule.bonus_amount)}</TableCell>
                  <TableCell className="font-semibold text-primary">
                    {rule.effective_commission_percent.toFixed(2)}%
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(rule)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(rule.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};
