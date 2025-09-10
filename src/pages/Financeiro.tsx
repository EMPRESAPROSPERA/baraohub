import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Plus, DollarSign, TrendingUp, TrendingDown, AlertCircle, ArrowLeft } from "lucide-react";

interface CashEntryForm {
  type: "in" | "out";
  account: string;
  amount: number;
  description?: string;
  date: string;
}

const Financeiro = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset } = useForm<CashEntryForm>();
  const [cashEntries] = useState([
    {
      id: 1,
      date: "2024-01-15",
      type: "in",
      account: "Vendas",
      amount: 12500,
      description: "Venda pedido #123"
    },
    {
      id: 2,
      date: "2024-01-14",
      type: "out",
      account: "Fornecedores",
      amount: -5200,
      description: "Compra matéria-prima"
    },
    {
      id: 3,
      date: "2024-01-14",
      type: "out",
      account: "Despesas",
      amount: -1800,
      description: "Aluguel loja"
    }
  ]);

  const [targets] = useState([
    {
      id: 1,
      type: "Financeira",
      description: "Faturamento Mensal",
      target: 180000,
      current: 145200,
      period: "Janeiro 2024"
    },
    {
      id: 2,
      type: "Comercial",
      description: "Novos Clientes",
      target: 25,
      current: 18,
      period: "Janeiro 2024"
    }
  ]);

  const calculateProgress = (current: number, target: number) => {
    return Math.min((current / target) * 100, 100);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  // Create cash entry mutation
  const createCashEntryMutation = useMutation({
    mutationFn: async (data: CashEntryForm) => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { error } = await supabase
        .from('cash_entries')
        .insert([{
          ...data,
          company_id: profile?.company_id
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Lançamento criado",
        description: "O lançamento foi adicionado com sucesso.",
      });
      reset();
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar lançamento",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const onSubmit = (data: CashEntryForm) => {
    createCashEntryMutation.mutate(data);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Financeiro</h1>
            <p className="text-muted-foreground">Controle financeiro e fluxo de caixa</p>
          </div>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Novo Lançamento
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo Lançamento Financeiro</DialogTitle>
              <DialogDescription>
                Registre uma nova entrada ou saída no fluxo de caixa.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="type">Tipo *</Label>
                  <Select onValueChange={(value) => register("type").onChange({ target: { value } })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="in">Entrada</SelectItem>
                      <SelectItem value="out">Saída</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="date">Data *</Label>
                  <Input 
                    {...register("date", { required: true })} 
                    type="date" 
                    defaultValue={new Date().toISOString().split('T')[0]} 
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="account">Conta *</Label>
                  <Input {...register("account", { required: true })} placeholder="Ex: Vendas, Fornecedores" />
                </div>
                <div>
                  <Label htmlFor="amount">Valor *</Label>
                  <Input 
                    {...register("amount", { required: true, valueAsNumber: true })} 
                    type="number" 
                    step="0.01" 
                    placeholder="0,00" 
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="description">Descrição</Label>
                <Textarea {...register("description")} placeholder="Descrição do lançamento" />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="submit" disabled={createCashEntryMutation.isPending}>
                  {createCashEntryMutation.isPending ? "Salvando..." : "Salvar Lançamento"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* KPIs Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saldo Atual</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">R$ 45.8k</div>
            <p className="text-xs text-muted-foreground">
              +12% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receitas</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">R$ 145.2k</div>
            <p className="text-xs text-muted-foreground">
              +8% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Despesas</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">R$ 99.4k</div>
            <p className="text-xs text-muted-foreground">
              +3% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Contas Vencidas</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">R$ 12.3k</div>
            <p className="text-xs text-muted-foreground">
              7 contas em atraso
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="fluxo-caixa" className="space-y-4">
        <TabsList>
          <TabsTrigger value="fluxo-caixa">Fluxo de Caixa</TabsTrigger>
          <TabsTrigger value="contas">Contas a Pagar/Receber</TabsTrigger>
          <TabsTrigger value="dre">DRE</TabsTrigger>
          <TabsTrigger value="metas">Metas</TabsTrigger>
          <TabsTrigger value="comissoes">Comissões</TabsTrigger>
        </TabsList>

        <TabsContent value="fluxo-caixa" className="space-y-4">
          <div className="grid gap-4">
            {cashEntries.map((entry) => (
              <Card key={entry.id}>
                <CardContent className="pt-6">
                  <div className="flex justify-between items-center">
                    <div className="flex-1">
                      <p className="font-semibold">{entry.description}</p>
                      <p className="text-sm text-muted-foreground">{entry.account}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-lg font-bold ${entry.type === 'in' ? 'text-green-600' : 'text-red-600'}`}>
                        {formatCurrency(Math.abs(entry.amount))}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(entry.date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="contas" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Contas a Receber</CardTitle>
                <CardDescription>Valores pendentes de clientes</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-center text-muted-foreground py-8">
                  Lista de contas a receber será implementada aqui
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Contas a Pagar</CardTitle>
                <CardDescription>Valores pendentes para fornecedores</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-center text-muted-foreground py-8">
                  Lista de contas a pagar será implementada aqui
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="dre" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>DRE Gerencial</CardTitle>
                <CardDescription>Resultado do mês atual</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-center text-muted-foreground py-8">
                  DRE Gerencial será implementada aqui
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>DRE Projetada</CardTitle>
                <CardDescription>Projeção para próximos 90 dias</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-center text-muted-foreground py-8">
                  DRE Projetada será implementada aqui
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="metas" className="space-y-4">
          <div className="grid gap-4">
            {targets.map((target) => (
              <Card key={target.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{target.description}</CardTitle>
                      <CardDescription>{target.period}</CardDescription>
                    </div>
                    <Badge variant="outline">{target.type}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Progresso</span>
                      <span>{calculateProgress(target.current, target.target).toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div 
                        className="bg-primary h-2 rounded-full transition-all"
                        style={{ width: `${calculateProgress(target.current, target.target)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>Atual: {target.type === 'Financeira' ? formatCurrency(target.current) : target.current}</span>
                      <span>Meta: {target.type === 'Financeira' ? formatCurrency(target.target) : target.target}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="comissoes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Comissões</CardTitle>
              <CardDescription>
                Controle de comissões de vendedores
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-center text-muted-foreground py-8">
                Sistema de comissões será implementado aqui
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Financeiro;