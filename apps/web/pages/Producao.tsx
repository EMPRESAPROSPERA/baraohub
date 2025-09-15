import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Factory, Plus, Calendar, Clock, CheckCircle, AlertTriangle, ArrowLeft } from "lucide-react";

interface ProductionOrderForm {
  product_name: string;
  quantity: number;
  order_id?: string;
  expected_finish_date: string;
  quality_notes?: string;
}

const Producao = () => {
  const navigate = useNavigate();
  const { register, handleSubmit, reset } = useForm<ProductionOrderForm>();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  // Fetch production orders
  const { data: productionOrders, isLoading } = useQuery({
    queryKey: ['production-orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('production_orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    }
  });

  // Fetch orders for reference
  const { data: orders } = useQuery({
    queryKey: ['orders-for-production'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('id, customer_name, total_amount')
        .eq('status', 'confirmed');

      if (error) throw error;
      return data;
    }
  });

  // Create production order mutation
  const createProductionOrderMutation = useMutation({
    mutationFn: async (data: ProductionOrderForm) => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { error } = await supabase
        .from('production_orders')
        .insert([{
          product_name: data.product_name,
          quantity: data.quantity,
          order_id: data.order_id || null,
          expected_finish_date: data.expected_finish_date,
          quality_notes: data.quality_notes,
          company_id: profile?.company_id,
          status: 'pending'
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Ordem de produção criada",
        description: "A ordem foi adicionada com sucesso.",
      });
      reset();
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar ordem",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Update status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const updateData: any = { status };
      
      if (status === 'completed') {
        updateData.finish_date = new Date().toISOString().split('T')[0];
      } else if (status === 'in_progress') {
        updateData.start_date = new Date().toISOString().split('T')[0];
      }

      const { error } = await supabase
        .from('production_orders')
        .update(updateData)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Status atualizado",
        description: "Status da ordem de produção foi atualizado.",
      });
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
    }
  });

  const onSubmit = (data: ProductionOrderForm) => {
    createProductionOrderMutation.mutate(data);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { label: "Pendente", variant: "secondary" as const, icon: Clock },
      in_progress: { label: "Em Produção", variant: "default" as const, icon: Factory },
      completed: { label: "Concluído", variant: "default" as const, icon: CheckCircle },
      quality_check: { label: "Qualidade", variant: "outline" as const, icon: AlertTriangle }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="w-3 h-3" />
        {config.label}
      </Badge>
    );
  };

  const filteredOrders = productionOrders?.filter(order => 
    selectedStatus === "all" || order.status === selectedStatus
  );

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 flex items-center justify-center">
              <Factory className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl font-bold">Produção</h1>
          </div>
        </div>
        <p className="text-muted-foreground">
          Gerencie ordens de produção, controle de qualidade e cronogramas
        </p>
      </div>

      <Tabs defaultValue="orders" className="space-y-6">
        <TabsList>
          <TabsTrigger value="orders">Ordens de Produção</TabsTrigger>
          <TabsTrigger value="new-order">Nova Ordem</TabsTrigger>
          <TabsTrigger value="quality">Controle de Qualidade</TabsTrigger>
        </TabsList>

        <TabsContent value="orders" className="space-y-6">
          {/* Status Filter */}
          <div className="flex items-center space-x-4">
            <Label>Filtrar por status:</Label>
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="pending">Pendente</SelectItem>
                <SelectItem value="in_progress">Em Produção</SelectItem>
                <SelectItem value="quality_check">Controle de Qualidade</SelectItem>
                <SelectItem value="completed">Concluído</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Production Orders List */}
          <div className="grid gap-4">
            {isLoading ? (
              <div className="text-center py-8">Carregando ordens de produção...</div>
            ) : filteredOrders?.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <Factory className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Nenhuma ordem de produção encontrada</p>
                </CardContent>
              </Card>
            ) : (
              filteredOrders?.map((order) => (
                <Card key={order.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          {order.product_name}
                          {getStatusBadge(order.status)}
                        </CardTitle>
                        <CardDescription>
                          Quantidade: {order.quantity} unidades
                          {order.order_id && ` • Pedido vinculado`}
                        </CardDescription>
                      </div>
                      <div className="flex space-x-2">
                        {order.status === 'pending' && (
                          <Button
                            size="sm"
                            onClick={() => updateStatusMutation.mutate({ id: order.id, status: 'in_progress' })}
                          >
                            Iniciar Produção
                          </Button>
                        )}
                        {order.status === 'in_progress' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateStatusMutation.mutate({ id: order.id, status: 'quality_check' })}
                          >
                            Enviar para Qualidade
                          </Button>
                        )}
                        {order.status === 'quality_check' && (
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => updateStatusMutation.mutate({ id: order.id, status: 'completed' })}
                          >
                            Aprovar
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <Label className="text-muted-foreground">Data Início</Label>
                        <p>{order.start_date ? new Date(order.start_date).toLocaleDateString('pt-BR') : '-'}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Previsão Término</Label>
                        <p>{order.expected_finish_date ? new Date(order.expected_finish_date).toLocaleDateString('pt-BR') : '-'}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Data Conclusão</Label>
                        <p>{order.finish_date ? new Date(order.finish_date).toLocaleDateString('pt-BR') : '-'}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Criado em</Label>
                        <p>{new Date(order.created_at).toLocaleDateString('pt-BR')}</p>
                      </div>
                    </div>
                    {order.quality_notes && (
                      <>
                        <Separator className="my-4" />
                        <div>
                          <Label className="text-muted-foreground">Observações de Qualidade</Label>
                          <p className="mt-1">{order.quality_notes}</p>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="new-order">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Nova Ordem de Produção
              </CardTitle>
              <CardDescription>
                Crie uma nova ordem de produção com todos os detalhes necessários
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="product_name">Nome do Produto *</Label>
                    <Input
                      id="product_name"
                      {...register("product_name", { required: true })}
                      placeholder="Ex: Mesa de Jantar 6 lugares"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="quantity">Quantidade *</Label>
                    <Input
                      id="quantity"
                      type="number"
                      min="1"
                      {...register("quantity", { required: true, valueAsNumber: true })}
                      placeholder="Ex: 1"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="order_id">Pedido Vinculado (Opcional)</Label>
                    <Select onValueChange={(value) => register("order_id").onChange({ target: { value } })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione um pedido" />
                      </SelectTrigger>
                      <SelectContent>
                        {orders?.map((order) => (
                          <SelectItem key={order.id} value={order.id}>
                            {order.customer_name} - R$ {Number(order.total_amount).toFixed(2)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="expected_finish_date">Previsão de Término *</Label>
                    <Input
                      id="expected_finish_date"
                      type="date"
                      {...register("expected_finish_date", { required: true })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quality_notes">Observações de Qualidade</Label>
                  <Textarea
                    id="quality_notes"
                    {...register("quality_notes")}
                    placeholder="Descreva requisitos especiais, acabamentos, ou instruções de qualidade..."
                    rows={3}
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={createProductionOrderMutation.isPending}
                >
                  {createProductionOrderMutation.isPending ? "Criando..." : "Criar Ordem de Produção"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="quality">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                Controle de Qualidade
              </CardTitle>
              <CardDescription>
                Ordens aguardando inspeção de qualidade
              </CardDescription>
            </CardHeader>
            <CardContent>
              {productionOrders?.filter(order => order.status === 'quality_check').length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Nenhuma ordem aguardando controle de qualidade</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {productionOrders?.filter(order => order.status === 'quality_check').map((order) => (
                    <Card key={order.id} className="border-amber-200 bg-amber-50/50">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-semibold">{order.product_name}</h4>
                            <p className="text-sm text-muted-foreground">
                              {order.quantity} unidades • Iniciado em: {order.start_date ? new Date(order.start_date).toLocaleDateString('pt-BR') : '-'}
                            </p>
                            {order.quality_notes && (
                              <p className="text-sm mt-2 p-2 bg-muted rounded">
                                <strong>Requisitos:</strong> {order.quality_notes}
                              </p>
                            )}
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatusMutation.mutate({ id: order.id, status: 'in_progress' })}
                            >
                              Reprovar
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => updateStatusMutation.mutate({ id: order.id, status: 'completed' })}
                            >
                              Aprovar
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Producao;