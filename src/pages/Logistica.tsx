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
import { Truck, Plus, MapPin, Calendar, Clock, CheckCircle, AlertTriangle, Car, ArrowLeft } from "lucide-react";

interface DeliveryForm {
  order_id: string;
  delivery_address: string;
  scheduled_date?: string;
  driver_name?: string;
  vehicle_info?: string;
  distance_km?: number;
  notes?: string;
}

interface VehicleForm {
  plate: string;
  type: string;
  km?: number;
}

const Logistica = () => {
  const navigate = useNavigate();
  const { register: registerDelivery, handleSubmit: handleSubmitDelivery, reset: resetDelivery } = useForm<DeliveryForm>();
  const { register: registerVehicle, handleSubmit: handleSubmitVehicle, reset: resetVehicle } = useForm<VehicleForm>();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  // Fetch deliveries
  const { data: deliveries, isLoading: loadingDeliveries } = useQuery({
    queryKey: ['deliveries'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('deliveries')
        .select(`
          *,
          orders:order_id (customer_name, customer_phone, total_amount)
        `)
        .order('scheduled_date', { ascending: true });

      if (error) throw error;
      return data;
    }
  });

  // Fetch orders for delivery
  const { data: orders } = useQuery({
    queryKey: ['orders-for-delivery'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('id, customer_name, customer_address, customer_phone, total_amount')
        .in('status', ['confirmed', 'production'])
        .not('customer_address', 'is', null);

      if (error) throw error;
      return data;
    }
  });

  // Fetch vehicles
  const { data: vehicles, isLoading: loadingVehicles } = useQuery({
    queryKey: ['vehicles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .order('plate');

      if (error) throw error;
      return data;
    }
  });

  // Create delivery mutation
  const createDeliveryMutation = useMutation({
    mutationFn: async (data: DeliveryForm) => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { error } = await supabase
        .from('deliveries')
        .insert([{
          ...data,
          company_id: profile?.company_id,
          status: 'scheduled'
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Entrega agendada",
        description: "A entrega foi agendada com sucesso.",
      });
      resetDelivery();
      queryClient.invalidateQueries({ queryKey: ['deliveries'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao agendar entrega",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Create vehicle mutation
  const createVehicleMutation = useMutation({
    mutationFn: async (data: VehicleForm) => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { error } = await supabase
        .from('vehicles')
        .insert([{
          ...data,
          company_id: profile?.company_id,
          status: 'active'
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Veículo cadastrado",
        description: "O veículo foi adicionado com sucesso.",
      });
      resetVehicle();
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao cadastrar veículo",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Update delivery status mutation
  const updateDeliveryStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const updateData: any = { status };
      
      if (status === 'delivered') {
        updateData.delivery_date = new Date().toISOString().split('T')[0];
      }

      const { error } = await supabase
        .from('deliveries')
        .update(updateData)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Status atualizado",
        description: "Status da entrega foi atualizado.",
      });
      queryClient.invalidateQueries({ queryKey: ['deliveries'] });
    }
  });

  // Update vehicle status mutation
  const updateVehicleStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from('vehicles')
        .update({ status })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Status do veículo atualizado",
        description: "Status foi atualizado com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
    }
  });

  const onSubmitDelivery = (data: DeliveryForm) => {
    createDeliveryMutation.mutate(data);
  };

  const onSubmitVehicle = (data: VehicleForm) => {
    createVehicleMutation.mutate(data);
  };

  const getDeliveryStatusBadge = (status: string) => {
    const statusConfig = {
      scheduled: { label: "Agendado", variant: "secondary" as const, icon: Calendar },
      in_transit: { label: "Em Trânsito", variant: "default" as const, icon: Truck },
      delivered: { label: "Entregue", variant: "default" as const, icon: CheckCircle },
      cancelled: { label: "Cancelado", variant: "destructive" as const, icon: AlertTriangle }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.scheduled;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="w-3 h-3" />
        {config.label}
      </Badge>
    );
  };

  const getVehicleStatusBadge = (status: string) => {
    const statusConfig = {
      active: { label: "Ativo", variant: "default" as const },
      maintenance: { label: "Manutenção", variant: "secondary" as const },
      inactive: { label: "Inativo", variant: "outline" as const }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.active;

    return (
      <Badge variant={config.variant}>
        {config.label}
      </Badge>
    );
  };

  const filteredDeliveries = deliveries?.filter(delivery => 
    selectedStatus === "all" || delivery.status === selectedStatus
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
            <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-red-500 to-pink-500 flex items-center justify-center">
              <Truck className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl font-bold">Logística</h1>
          </div>
        </div>
        <p className="text-muted-foreground">
          Gerencie entregas, roteirização e frota de veículos
        </p>
      </div>

      <Tabs defaultValue="deliveries" className="space-y-6">
        <TabsList>
          <TabsTrigger value="deliveries">Entregas</TabsTrigger>
          <TabsTrigger value="vehicles">Frota</TabsTrigger>
          <TabsTrigger value="new-delivery">Nova Entrega</TabsTrigger>
          <TabsTrigger value="new-vehicle">Novo Veículo</TabsTrigger>
        </TabsList>

        <TabsContent value="deliveries" className="space-y-6">
          {/* Status Filter */}
          <div className="flex items-center space-x-4">
            <Label>Filtrar por status:</Label>
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="scheduled">Agendado</SelectItem>
                <SelectItem value="in_transit">Em Trânsito</SelectItem>
                <SelectItem value="delivered">Entregue</SelectItem>
                <SelectItem value="cancelled">Cancelado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Deliveries List */}
          <div className="grid gap-4">
            {loadingDeliveries ? (
              <div className="text-center py-8">Carregando entregas...</div>
            ) : filteredDeliveries?.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <Truck className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Nenhuma entrega encontrada</p>
                </CardContent>
              </Card>
            ) : (
              filteredDeliveries?.map((delivery) => (
                <Card key={delivery.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          {delivery.orders?.customer_name}
                          {getDeliveryStatusBadge(delivery.status)}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          {delivery.delivery_address}
                        </CardDescription>
                      </div>
                      <div className="flex space-x-2">
                        {delivery.status === 'scheduled' && (
                          <Button
                            size="sm"
                            onClick={() => updateDeliveryStatusMutation.mutate({ id: delivery.id, status: 'in_transit' })}
                          >
                            Iniciar Entrega
                          </Button>
                        )}
                        {delivery.status === 'in_transit' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateDeliveryStatusMutation.mutate({ id: delivery.id, status: 'delivered' })}
                          >
                            Marcar como Entregue
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <Label className="text-muted-foreground">Data Agendada</Label>
                        <p>{delivery.scheduled_date ? new Date(delivery.scheduled_date).toLocaleDateString('pt-BR') : '-'}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Data Entrega</Label>
                        <p>{delivery.delivery_date ? new Date(delivery.delivery_date).toLocaleDateString('pt-BR') : '-'}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Motorista</Label>
                        <p>{delivery.driver_name || '-'}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Veículo</Label>
                        <p>{delivery.vehicle_info || '-'}</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm mt-4">
                      <div>
                        <Label className="text-muted-foreground">Telefone Cliente</Label>
                        <p>{delivery.orders?.customer_phone || '-'}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Valor do Pedido</Label>
                        <p>R$ {Number(delivery.orders?.total_amount || 0).toFixed(2)}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Distância</Label>
                        <p>{delivery.distance_km ? `${delivery.distance_km} km` : '-'}</p>
                      </div>
                    </div>

                    {delivery.notes && (
                      <>
                        <Separator className="my-4" />
                        <div>
                          <Label className="text-muted-foreground">Observações</Label>
                          <p className="mt-1">{delivery.notes}</p>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="vehicles" className="space-y-6">
          {/* Vehicles List */}
          <div className="grid gap-4">
            {loadingVehicles ? (
              <div className="text-center py-8">Carregando veículos...</div>
            ) : vehicles?.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <Car className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Nenhum veículo cadastrado</p>
                </CardContent>
              </Card>
            ) : (
              vehicles?.map((vehicle) => (
                <Card key={vehicle.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          {vehicle.plate}
                          {getVehicleStatusBadge(vehicle.status)}
                        </CardTitle>
                        <CardDescription>
                          {vehicle.type} • {vehicle.km?.toLocaleString()} km rodados
                        </CardDescription>
                      </div>
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant={vehicle.status === 'active' ? 'outline' : 'default'}
                          onClick={() => updateVehicleStatusMutation.mutate({ 
                            id: vehicle.id, 
                            status: vehicle.status === 'active' ? 'maintenance' : 'active' 
                          })}
                        >
                          {vehicle.status === 'active' ? 'Manutenção' : 'Ativar'}
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <Label className="text-muted-foreground">Tipo</Label>
                        <p>{vehicle.type}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Quilometragem</Label>
                        <p>{vehicle.km?.toLocaleString()} km</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Status</Label>
                        <p className="capitalize">{vehicle.status}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="new-delivery">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Nova Entrega
              </CardTitle>
              <CardDescription>
                Agende uma nova entrega para um pedido
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitDelivery(onSubmitDelivery)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="order_id">Pedido *</Label>
                    <Select onValueChange={(value) => registerDelivery("order_id").onChange({ target: { value } })}>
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
                    <Label htmlFor="scheduled_date">Data Agendada</Label>
                    <Input
                      id="scheduled_date"
                      type="date"
                      {...registerDelivery("scheduled_date")}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="driver_name">Nome do Motorista</Label>
                    <Input
                      id="driver_name"
                      {...registerDelivery("driver_name")}
                      placeholder="Ex: João Silva"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="vehicle_info">Veículo</Label>
                    <Select onValueChange={(value) => registerDelivery("vehicle_info").onChange({ target: { value } })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione um veículo" />
                      </SelectTrigger>
                      <SelectContent>
                        {vehicles?.filter(v => v.status === 'active').map((vehicle) => (
                          <SelectItem key={vehicle.id} value={`${vehicle.plate} - ${vehicle.type}`}>
                            {vehicle.plate} - {vehicle.type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="distance_km">Distância (km)</Label>
                    <Input
                      id="distance_km"
                      type="number"
                      step="0.1"
                      min="0"
                      {...registerDelivery("distance_km", { valueAsNumber: true })}
                      placeholder="Ex: 15.5"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="delivery_address">Endereço de Entrega *</Label>
                  <Textarea
                    id="delivery_address"
                    {...registerDelivery("delivery_address", { required: true })}
                    placeholder="Endereço completo para entrega..."
                    rows={2}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Observações</Label>
                  <Textarea
                    id="notes"
                    {...registerDelivery("notes")}
                    placeholder="Instruções especiais para entrega, horário preferencial, etc..."
                    rows={3}
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={createDeliveryMutation.isPending}
                >
                  {createDeliveryMutation.isPending ? "Agendando..." : "Agendar Entrega"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="new-vehicle">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Novo Veículo
              </CardTitle>
              <CardDescription>
                Cadastre um novo veículo na frota
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitVehicle(onSubmitVehicle)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="plate">Placa *</Label>
                    <Input
                      id="plate"
                      {...registerVehicle("plate", { required: true })}
                      placeholder="Ex: ABC-1234"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="type">Tipo *</Label>
                    <Select onValueChange={(value) => registerVehicle("type").onChange({ target: { value } })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o tipo" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Carro">Carro</SelectItem>
                        <SelectItem value="Van">Van</SelectItem>
                        <SelectItem value="Caminhão">Caminhão</SelectItem>
                        <SelectItem value="Motocicleta">Motocicleta</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="km">Quilometragem Atual</Label>
                    <Input
                      id="km"
                      type="number"
                      min="0"
                      {...registerVehicle("km", { valueAsNumber: true })}
                      placeholder="Ex: 50000"
                    />
                  </div>
                </div>

                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={createVehicleMutation.isPending}
                >
                  {createVehicleMutation.isPending ? "Cadastrando..." : "Cadastrar Veículo"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Logistica;