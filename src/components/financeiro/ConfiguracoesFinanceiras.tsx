import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Edit, Trash2, Users, Building2, Target, Settings, CreditCard } from "lucide-react";

interface ConfiguracoesFinanceirasProps {
  companyId: string;
  companyName?: string;
}

interface ChartAccountForm {
  code: string;
  name: string;
  account_type: string;
  category: string;
  subcategory?: string;
  description?: string;
  parent_id?: string;
}

interface CostCenterForm {
  code: string;
  name: string;
  description?: string;
  parent_id?: string;
}

interface MonthlyTargetForm {
  month: number;
  year: number;
  revenue_target?: number;
  sales_target?: number;
  leads_target?: number;
}

interface PaymentMethodForm {
  code: string;
  name: string;
  description?: string;
  requires_bank_account: boolean;
}

export const ConfiguracoesFinanceiras = ({ companyId, companyName }: ConfiguracoesFinanceirasProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedTab, setSelectedTab] = useState("plano-contas");

  // Forms
  const { register: registerAccount, handleSubmit: handleSubmitAccount, reset: resetAccount, setValue: setAccountValue } = useForm<ChartAccountForm>();
  const { register: registerCenter, handleSubmit: handleSubmitCenter, reset: resetCenter } = useForm<CostCenterForm>();
  const { register: registerTarget, handleSubmit: handleSubmitTarget, reset: resetTarget, setValue: setTargetValue } = useForm<MonthlyTargetForm>();
  const { register: registerPayment, handleSubmit: handleSubmitPayment, reset: resetPayment, setValue: setPaymentValue } = useForm<PaymentMethodForm>();

  // Queries
  const { data: chartOfAccounts = [] } = useQuery({
    queryKey: ['chart-of-accounts', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('chart_of_accounts')
        .select('*')
        .eq('company_id', companyId)
        .order('code');
      if (error) throw error;
      return data;
    },
    enabled: !!companyId
  });

  const { data: costCenters = [] } = useQuery({
    queryKey: ['cost-centers', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cost_centers')
        .select('*')
        .eq('company_id', companyId)
        .order('code');
      if (error) throw error;
      return data;
    },
    enabled: !!companyId
  });

  const { data: monthlyTargets = [] } = useQuery({
    queryKey: ['monthly-targets', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('monthly_targets')
        .select('*')
        .eq('company_id', companyId)
        .order('year', { ascending: false })
        .order('month');
      if (error) throw error;
      return data;
    },
    enabled: !!companyId
  });

  const { data: paymentMethods = [] } = useQuery({
    queryKey: ['payment-methods', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payment_methods')
        .select('*')
        .eq('company_id', companyId)
        .order('name');
      if (error) throw error;
      return data;
    },
    enabled: !!companyId
  });

  // Mutations
  const createAccountMutation = useMutation({
    mutationFn: async (data: ChartAccountForm) => {
      const { error } = await supabase
        .from('chart_of_accounts')
        .insert([{ ...data, company_id: companyId }]);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Conta criada com sucesso!" });
      resetAccount();
      queryClient.invalidateQueries({ queryKey: ['chart-of-accounts'] });
    },
    onError: (error: any) => {
      toast({ title: "Erro ao criar conta", description: error.message, variant: "destructive" });
    }
  });

  const createCostCenterMutation = useMutation({
    mutationFn: async (data: CostCenterForm) => {
      const { error } = await supabase
        .from('cost_centers')
        .insert([{ ...data, company_id: companyId }]);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Centro de custo criado com sucesso!" });
      resetCenter();
      queryClient.invalidateQueries({ queryKey: ['cost-centers'] });
    },
    onError: (error: any) => {
      toast({ title: "Erro ao criar centro de custo", description: error.message, variant: "destructive" });
    }
  });

  const createTargetMutation = useMutation({
    mutationFn: async (data: MonthlyTargetForm) => {
      const { error } = await supabase
        .from('monthly_targets')
        .insert([{ ...data, company_id: companyId }]);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Meta criada com sucesso!" });
      resetTarget();
      queryClient.invalidateQueries({ queryKey: ['monthly-targets'] });
    },
    onError: (error: any) => {
      toast({ title: "Erro ao criar meta", description: error.message, variant: "destructive" });
    }
  });

  const createPaymentMethodMutation = useMutation({
    mutationFn: async (data: PaymentMethodForm) => {
      const { error } = await supabase
        .from('payment_methods')
        .insert([{ ...data, company_id: companyId }]);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Forma de pagamento criada com sucesso!" });
      resetPayment();
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
    },
    onError: (error: any) => {
      toast({ title: "Erro ao criar forma de pagamento", description: error.message, variant: "destructive" });
    }
  });

  // Mutations para edição
  const updateAccountMutation = useMutation({
    mutationFn: async ({ id, ...data }: ChartAccountForm & { id: string }) => {
      const { error } = await supabase
        .from('chart_of_accounts')
        .update(data)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Conta atualizada com sucesso!" });
      queryClient.invalidateQueries({ queryKey: ['chart-of-accounts'] });
    }
  });

  const deleteAccountMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('chart_of_accounts')
        .update({ is_active: false })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Conta desativada com sucesso!" });
      queryClient.invalidateQueries({ queryKey: ['chart-of-accounts'] });
    }
  });

  const deleteCostCenterMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('cost_centers')
        .update({ is_active: false })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Centro de custo desativado com sucesso!" });
      queryClient.invalidateQueries({ queryKey: ['cost-centers'] });
    }
  });

  const deletePaymentMethodMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('payment_methods')
        .update({ is_active: false })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Forma de pagamento desativada com sucesso!" });
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
    }
  });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const getMonthName = (month: number) => {
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    return months[month - 1];
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Settings className="h-6 w-6" />
            Configurações Financeiras
          </h2>
          <p className="text-muted-foreground">
            Configure plano de contas, centros de custo e metas para {companyName}
          </p>
        </div>
      </div>

      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="plano-contas">
            <Users className="h-4 w-4 mr-2" />
            Plano de Contas
          </TabsTrigger>
          <TabsTrigger value="centros-custo">
            <Building2 className="h-4 w-4 mr-2" />
            Centros de Custo
          </TabsTrigger>
          <TabsTrigger value="pagamentos">
            <CreditCard className="h-4 w-4 mr-2" />
            Formas de Pagamento
          </TabsTrigger>
          <TabsTrigger value="metas">
            <Target className="h-4 w-4 mr-2" />
            Metas
          </TabsTrigger>
        </TabsList>

        <TabsContent value="plano-contas" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Plano de Contas</h3>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Conta
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Nova Conta Contábil</DialogTitle>
                  <DialogDescription>Adicione uma nova conta ao plano de contas</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitAccount((data) => createAccountMutation.mutate(data))} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="code">Código *</Label>
                      <Input {...registerAccount("code", { required: true })} placeholder="1.1.01" />
                    </div>
                    <div>
                      <Label htmlFor="account_type">Tipo *</Label>
                      <Select onValueChange={(value) => setAccountValue("account_type", value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ativo">Ativo</SelectItem>
                          <SelectItem value="passivo">Passivo</SelectItem>
                          <SelectItem value="receita">Receita</SelectItem>
                          <SelectItem value="despesa">Despesa</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="name">Nome *</Label>
                    <Input {...registerAccount("name", { required: true })} placeholder="Nome da conta" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="category">Categoria *</Label>
                      <Input {...registerAccount("category", { required: true })} placeholder="Ex: Vendas" />
                    </div>
                    <div>
                      <Label htmlFor="subcategory">Subcategoria</Label>
                      <Input {...registerAccount("subcategory")} placeholder="Ex: Vendas Online" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="description">Descrição</Label>
                    <Textarea {...registerAccount("description")} placeholder="Descrição da conta" />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="submit" disabled={createAccountMutation.isPending}>
                      {createAccountMutation.isPending ? "Salvando..." : "Salvar"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-3">
            {chartOfAccounts.map((account) => (
              <Card key={account.id}>
                <CardContent className="pt-4">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{account.code}</Badge>
                          <h4 className="font-semibold">{account.name}</h4>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {account.category} {account.subcategory && `- ${account.subcategory}`}
                        </p>
                        {account.description && (
                          <p className="text-sm text-muted-foreground">{account.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={account.account_type === 'receita' ? 'default' : 'secondary'}>
                          {account.account_type === 'receita' ? '💰 Receita' : 
                           account.account_type === 'despesa' ? '💸 Despesa' : 
                           account.account_type === 'ativo' ? '🏠 Ativo' : '💳 Passivo'}
                        </Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => deleteAccountMutation.mutate(account.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="centros-custo" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Centros de Custo</h3>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Centro
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Novo Centro de Custo</DialogTitle>
                  <DialogDescription>Adicione um novo departamento ou projeto</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitCenter((data) => createCostCenterMutation.mutate(data))} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="code">Código *</Label>
                      <Input {...registerCenter("code", { required: true })} placeholder="CC01" />
                    </div>
                    <div>
                      <Label htmlFor="name">Nome *</Label>
                      <Input {...registerCenter("name", { required: true })} placeholder="Nome do centro" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="description">Descrição</Label>
                    <Textarea {...registerCenter("description")} placeholder="Descrição do centro de custo" />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="submit" disabled={createCostCenterMutation.isPending}>
                      {createCostCenterMutation.isPending ? "Salvando..." : "Salvar"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {costCenters.map((center) => (
              <Card key={center.id}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-5 w-5" />
                      {center.code} - {center.name}
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => deleteCostCenterMutation.mutate(center.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </CardTitle>
                  {center.description && (
                    <CardDescription>{center.description}</CardDescription>
                  )}
                </CardHeader>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="pagamentos" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Formas de Pagamento</h3>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Forma
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Nova Forma de Pagamento</DialogTitle>
                  <DialogDescription>Adicione uma nova forma de pagamento</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitPayment((data) => createPaymentMethodMutation.mutate(data))} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="code">Código *</Label>
                      <Input {...registerPayment("code", { required: true })} placeholder="PIX" />
                    </div>
                    <div>
                      <Label htmlFor="name">Nome *</Label>
                      <Input {...registerPayment("name", { required: true })} placeholder="PIX" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="description">Descrição</Label>
                    <Textarea {...registerPayment("description")} placeholder="Descrição da forma de pagamento" />
                  </div>
                  <div>
                    <Label className="flex items-center gap-2">
                      <input 
                        {...registerPayment("requires_bank_account")} 
                        type="checkbox" 
                      />
                      Requer conta bancária
                    </Label>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="submit" disabled={createPaymentMethodMutation.isPending}>
                      {createPaymentMethodMutation.isPending ? "Salvando..." : "Salvar"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paymentMethods.map((method) => (
              <Card key={method.id}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-5 w-5" />
                      {method.code} - {method.name}
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => deletePaymentMethodMutation.mutate(method.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </CardTitle>
                  {method.description && (
                    <CardDescription>{method.description}</CardDescription>
                  )}
                  {method.requires_bank_account && (
                    <CardDescription className="text-orange-600">
                      Requer conta bancária
                    </CardDescription>
                  )}
                </CardHeader>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="metas" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Metas Mensais</h3>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Meta
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Nova Meta Mensal</DialogTitle>
                  <DialogDescription>Defina metas para acompanhamento de resultados</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitTarget((data) => createTargetMutation.mutate(data))} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="month">Mês *</Label>
                      <Select onValueChange={(value) => setTargetValue("month", parseInt(value))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 12 }, (_, i) => (
                            <SelectItem key={i + 1} value={(i + 1).toString()}>
                              {getMonthName(i + 1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="year">Ano *</Label>
                      <Select onValueChange={(value) => setTargetValue("year", parseInt(value))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 5 }, (_, i) => {
                            const year = new Date().getFullYear() + i;
                            return (
                              <SelectItem key={year} value={year.toString()}>
                                {year}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="revenue_target">Meta Receita</Label>
                      <Input 
                        {...registerTarget("revenue_target", { valueAsNumber: true })} 
                        type="number" 
                        step="0.01" 
                        placeholder="0,00" 
                      />
                    </div>
                    <div>
                      <Label htmlFor="sales_target">Meta Vendas</Label>
                      <Input 
                        {...registerTarget("sales_target", { valueAsNumber: true })} 
                        type="number" 
                        placeholder="0" 
                      />
                    </div>
                    <div>
                      <Label htmlFor="leads_target">Meta Leads</Label>
                      <Input 
                        {...registerTarget("leads_target", { valueAsNumber: true })} 
                        type="number" 
                        placeholder="0" 
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="submit" disabled={createTargetMutation.isPending}>
                      {createTargetMutation.isPending ? "Salvando..." : "Salvar"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {monthlyTargets.map((target) => (
              <Card key={target.id}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    {getMonthName(target.month)} {target.year}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {target.revenue_target && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Receita:</span>
                      <span className="font-medium">{formatCurrency(parseFloat(target.revenue_target.toString()))}</span>
                    </div>
                  )}
                  {target.sales_target && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Vendas:</span>
                      <span className="font-medium">{target.sales_target}</span>
                    </div>
                  )}
                  {target.leads_target && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Leads:</span>
                      <span className="font-medium">{target.leads_target}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};