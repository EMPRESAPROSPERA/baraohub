import { useState, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Package, Plus, Phone, Mail, Building, FileText, DollarSign, ArrowLeft, Eye, Edit, Trash2 } from "lucide-react";
import { SupplierDetailsDialog } from "@/components/suppliers/SupplierDetailsDialog";
import { useCompanyScope } from "@/hooks/useCompanyScope";

interface SupplierForm {
  name: string;
  contact_person?: string;
  phone?: string;
  email?: string;
  cnpj?: string;
  address?: string;
  notes?: string;
}

interface PurchaseOrderForm {
  supplier_id: string;
  order_number?: string;
  total_amount: number;
  expected_delivery_date?: string;
  notes?: string;
}

const Fornecedores = () => {
  const navigate = useNavigate();
  const { register: registerSupplier, handleSubmit: handleSubmitSupplier, reset: resetSupplier } = useForm<SupplierForm>();
  const { register: registerPurchase, handleSubmit: handleSubmitPurchase, reset: resetPurchase } = useForm<PurchaseOrderForm>();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [isSupplierDialogOpen, setIsSupplierDialogOpen] = useState(false);
  const [isPurchaseDialogOpen, setIsPurchaseDialogOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);

  // Get current user company (with admin override support)
  const { data: userCompany, isLoading: loadingUserCompany, isAdmin, companies, setCompanyId } = useCompanyScope();

  // Fetch suppliers - Otimizado com staleTime
  const { data: suppliers, isLoading: loadingSuppliers } = useQuery({
    queryKey: ['suppliers', userCompany?.companyId],
    queryFn: async () => {
      if (!userCompany?.companyId) {
        throw new Error('Company ID not found');
      }

      const { data, error } = await supabase
        .from('suppliers')
        .select('*')
        .eq('company_id', userCompany.companyId)
        .order('name');

      if (error) throw error;
      return data;
    },
    enabled: !!userCompany?.companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos
    refetchOnWindowFocus: false
  });

  // Fetch purchase orders - Otimizado com staleTime
  const { data: purchaseOrders, isLoading: loadingPurchases } = useQuery({
    queryKey: ['purchase-orders', userCompany?.companyId],
    queryFn: async () => {
      if (!userCompany?.companyId) {
        throw new Error('Company ID not found');
      }

      const { data, error } = await supabase
        .from('purchase_orders')
        .select(`
          *,
          suppliers:supplier_id (name)
        `)
        .eq('company_id', userCompany.companyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!userCompany?.companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos
    refetchOnWindowFocus: false
  });

  // Create supplier mutation
  const createSupplierMutation = useMutation({
    mutationFn: async (data: SupplierForm) => {
      if (!userCompany?.companyId) {
        throw new Error('Company ID not found');
      }

      const { error } = await supabase
        .from('suppliers')
        .insert([{
          ...data,
          company_id: userCompany.companyId,
          status: 'active'
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Fornecedor cadastrado",
        description: "O fornecedor foi adicionado com sucesso.",
      });
      resetSupplier();
      queryClient.invalidateQueries({ queryKey: ['suppliers', userCompany?.companyId] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao cadastrar fornecedor",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Create purchase order mutation
  const createPurchaseOrderMutation = useMutation({
    mutationFn: async (data: PurchaseOrderForm) => {
      if (!userCompany?.companyId || !userCompany?.userId) {
        throw new Error('User or company information not found');
      }

      const { error } = await supabase
        .from('purchase_orders')
        .insert([{
          ...data,
          company_id: userCompany.companyId,
          user_id: userCompany.userId,
          status: 'pending'
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Pedido de compra criado",
        description: "O pedido foi adicionado com sucesso.",
      });
      resetPurchase();
      queryClient.invalidateQueries({ queryKey: ['purchase-orders', userCompany?.companyId] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar pedido",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Update supplier status mutation
  const updateSupplierStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from('suppliers')
        .update({ status })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Status atualizado",
        description: "Status do fornecedor foi atualizado.",
      });
      queryClient.invalidateQueries({ queryKey: ['suppliers', userCompany?.companyId] });
    }
  });

  // Update purchase order status mutation
  const updatePurchaseStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const updateData: any = { status };
      
      if (status === 'delivered') {
        updateData.delivery_date = new Date().toISOString().split('T')[0];
      }

      const { error } = await supabase
        .from('purchase_orders')
        .update(updateData)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Status atualizado",
        description: "Status do pedido foi atualizado.",
      });
      queryClient.invalidateQueries({ queryKey: ['purchase-orders', userCompany?.companyId] });
    }
  });

  // Delete supplier mutation
  const deleteSupplierMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('suppliers')
        .delete()
        .eq('id', id)
        .eq('company_id', userCompany!.companyId!);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Fornecedor excluído",
        description: "O fornecedor foi removido com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['suppliers', userCompany?.companyId] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao excluir fornecedor",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Callbacks memoizados para evitar re-renders - FORA DO JSX
  const handleCompanyChange = useCallback((value: string) => {
    setCompanyId(value);
  }, [setCompanyId]);

  const onSubmitSupplier = useCallback((data: SupplierForm) => {
    createSupplierMutation.mutate(data);
    setIsSupplierDialogOpen(false);
  }, [createSupplierMutation]);

  const onSubmitPurchase = useCallback((data: PurchaseOrderForm) => {
    createPurchaseOrderMutation.mutate(data);
    setIsPurchaseDialogOpen(false);
  }, [createPurchaseOrderMutation]);

  const getStatusBadge = useCallback((status: string) => {
    const statusConfig = {
      active: { label: "Ativo", variant: "default" as const },
      inactive: { label: "Inativo", variant: "secondary" as const },
      pending: { label: "Pendente", variant: "secondary" as const },
      approved: { label: "Aprovado", variant: "default" as const },
      delivered: { label: "Entregue", variant: "default" as const },
      cancelled: { label: "Cancelado", variant: "destructive" as const }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.active;

    return (
      <Badge variant={config.variant}>
        {config.label}
      </Badge>
    );
  }, []);

  // Filtragem memoizada para evitar recalculações desnecessárias
  const filteredSuppliers = useMemo(() => 
    suppliers?.filter(supplier => 
      selectedStatus === "all" || supplier.status === selectedStatus
    ), [suppliers, selectedStatus]
  );

  const handleViewSupplier = useCallback((supplier: any) => {
    setSelectedSupplier(supplier);
    setIsDetailsDialogOpen(true);
  }, []);

  // Show loading if user company is still loading
  if (loadingUserCompany) {
    return (
      <div className="min-h-screen bg-background p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
          <p className="mt-4 text-muted-foreground">Carregando informações do usuário...</p>
        </div>
      </div>
    );
  }

  // Show error if no company found
  if (!userCompany?.companyId) {
    return (
      <div className="min-h-screen bg-background p-6 flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive">Erro: Empresa não encontrada para o usuário atual.</p>
          <Button onClick={() => navigate('/dashboard')} className="mt-4">
            Voltar ao Dashboard
          </Button>
        </div>
      </div>
    );
  }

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
            <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-purple-500 to-violet-500 flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl font-bold">Fornecedores</h1>
          </div>
          <div className="flex items-center space-x-3">
            {isAdmin && (
              <div className="w-64">
                <Select 
                  value={userCompany?.companyId || undefined} 
                  onValueChange={handleCompanyChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar empresa" />
                  </SelectTrigger>
                  <SelectContent>
                    {companies?.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <Dialog open={isSupplierDialogOpen} onOpenChange={setIsSupplierDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Fornecedor
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Plus className="w-5 h-5" />
                    Novo Fornecedor
                  </DialogTitle>
                  <DialogDescription>
                    Cadastre um novo fornecedor no sistema
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitSupplier(onSubmitSupplier)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Nome da Empresa *</Label>
                      <Input
                        id="name"
                        {...registerSupplier("name", { required: true })}
                        placeholder="Ex: Madeireira São João"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="contact_person">Pessoa de Contato</Label>
                      <Input
                        id="contact_person"
                        {...registerSupplier("contact_person")}
                        placeholder="Ex: João Silva"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone">Telefone</Label>
                      <Input
                        id="phone"
                        {...registerSupplier("phone")}
                        placeholder="Ex: (11) 99999-9999"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email">E-mail</Label>
                      <Input
                        id="email"
                        type="email"
                        {...registerSupplier("email")}
                        placeholder="Ex: contato@empresa.com"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="cnpj">CNPJ</Label>
                      <Input
                        id="cnpj"
                        {...registerSupplier("cnpj")}
                        placeholder="Ex: 12.345.678/0001-90"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="address">Endereço</Label>
                      <Input
                        id="address"
                        {...registerSupplier("address")}
                        placeholder="Ex: Rua das Flores, 123"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Observações</Label>
                    <Textarea
                      id="notes"
                      {...registerSupplier("notes")}
                      placeholder="Informações adicionais sobre o fornecedor..."
                      rows={3}
                    />
                  </div>

                  <Button 
                    type="submit" 
                    className="w-full"
                    disabled={createSupplierMutation.isPending}
                  >
                    {createSupplierMutation.isPending ? "Cadastrando..." : "Cadastrar Fornecedor"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog open={isPurchaseDialogOpen} onOpenChange={setIsPurchaseDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <FileText className="h-4 w-4 mr-2" />
                  Novo Pedido
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Plus className="w-5 h-5" />
                    Novo Pedido de Compra
                  </DialogTitle>
                  <DialogDescription>
                    Crie um novo pedido de compra para um fornecedor
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitPurchase(onSubmitPurchase)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="supplier_id">Fornecedor *</Label>
                      <Select onValueChange={(value) => registerPurchase("supplier_id").onChange({ target: { value } })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione um fornecedor" />
                        </SelectTrigger>
                        <SelectContent>
                          {suppliers?.filter(s => s.status === 'active').map((supplier) => (
                            <SelectItem key={supplier.id} value={supplier.id}>
                              {supplier.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="order_number">Número do Pedido</Label>
                      <Input
                        id="order_number"
                        {...registerPurchase("order_number")}
                        placeholder="Ex: PO-2024-001"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="total_amount">Valor Total *</Label>
                      <Input
                        id="total_amount"
                        type="number"
                        step="0.01"
                        min="0"
                        {...registerPurchase("total_amount", { required: true, valueAsNumber: true })}
                        placeholder="Ex: 1500.00"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="expected_delivery_date">Previsão de Entrega</Label>
                      <Input
                        id="expected_delivery_date"
                        type="date"
                        {...registerPurchase("expected_delivery_date")}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Observações</Label>
                    <Textarea
                      id="notes"
                      {...registerPurchase("notes")}
                      placeholder="Descrição dos itens, condições de pagamento, etc..."
                      rows={4}
                    />
                  </div>

                  <Button 
                    type="submit" 
                    className="w-full"
                    disabled={createPurchaseOrderMutation.isPending}
                  >
                    {createPurchaseOrderMutation.isPending ? "Criando..." : "Criar Pedido de Compra"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        <p className="text-muted-foreground">
          Gerencie fornecedores, cotações e pedidos de compra
        </p>
      </div>

      <Tabs defaultValue="suppliers" className="space-y-6">
        <TabsList>
          <TabsTrigger value="suppliers">Fornecedores</TabsTrigger>
          <TabsTrigger value="purchase-orders">Pedidos de Compra</TabsTrigger>
        </TabsList>

        <TabsContent value="suppliers" className="space-y-6">
          {/* Status Filter */}
          <div className="flex items-center space-x-4">
            <Label>Filtrar por status:</Label>
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="active">Ativos</SelectItem>
                <SelectItem value="inactive">Inativos</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Suppliers List */}
          <div className="grid gap-4">
            {loadingSuppliers ? (
              <div className="text-center py-8">Carregando fornecedores...</div>
            ) : filteredSuppliers?.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <Building className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Nenhum fornecedor encontrado</p>
                </CardContent>
              </Card>
            ) : (
              filteredSuppliers?.map((supplier) => (
                <Card key={supplier.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          {supplier.name}
                          {getStatusBadge(supplier.status)}
                        </CardTitle>
                        <CardDescription>
                          {supplier.contact_person && `Contato: ${supplier.contact_person}`}
                          {supplier.cnpj && ` • CNPJ: ${supplier.cnpj}`}
                        </CardDescription>
                      </div>
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewSupplier(supplier)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Visualizar
                        </Button>
                        <Button
                          size="sm"
                          variant={supplier.status === 'active' ? 'outline' : 'default'}
                          onClick={() => updateSupplierStatusMutation.mutate({ 
                            id: supplier.id, 
                            status: supplier.status === 'active' ? 'inactive' : 'active' 
                          })}
                        >
                          {supplier.status === 'active' ? 'Desativar' : 'Ativar'}
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            if (window.confirm(`Tem certeza que deseja excluir o fornecedor "${supplier.name}"? Esta ação não pode ser desfeita.`)) {
                              deleteSupplierMutation.mutate(supplier.id);
                            }
                          }}
                          disabled={deleteSupplierMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Excluir
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      {supplier.phone && (
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-muted-foreground" />
                          <span>{supplier.phone}</span>
                        </div>
                      )}
                      {supplier.email && (
                        <div className="flex items-center gap-2">
                          <Mail className="w-4 h-4 text-muted-foreground" />
                          <span>{supplier.email}</span>
                        </div>
                      )}
                      {supplier.address && (
                        <div className="flex items-center gap-2">
                          <Building className="w-4 h-4 text-muted-foreground" />
                          <span>{supplier.address}</span>
                        </div>
                      )}
                    </div>
                    {supplier.notes && (
                      <>
                        <Separator className="my-4" />
                        <div>
                          <Label className="text-muted-foreground">Observações</Label>
                          <p className="mt-1">{supplier.notes}</p>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="purchase-orders" className="space-y-6">
          {/* Purchase Orders List */}
          <div className="grid gap-4">
            {loadingPurchases ? (
              <div className="text-center py-8">Carregando pedidos...</div>
            ) : purchaseOrders?.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Nenhum pedido de compra encontrado</p>
                </CardContent>
              </Card>
            ) : (
              purchaseOrders?.map((order) => (
                <Card key={order.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          {order.order_number || `Pedido ${order.id.slice(0, 8)}`}
                          {getStatusBadge(order.status)}
                        </CardTitle>
                        <CardDescription>
                          Fornecedor: {order.suppliers?.name} • Valor: R$ {Number(order.total_amount).toFixed(2)}
                        </CardDescription>
                      </div>
                      <div className="flex space-x-2">
                        {order.status === 'pending' && (
                          <Button
                            size="sm"
                            onClick={() => updatePurchaseStatusMutation.mutate({ id: order.id, status: 'approved' })}
                          >
                            Aprovar
                          </Button>
                        )}
                        {order.status === 'approved' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updatePurchaseStatusMutation.mutate({ id: order.id, status: 'delivered' })}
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
                        <Label className="text-muted-foreground">Data do Pedido</Label>
                        <p>{new Date(order.created_at).toLocaleDateString('pt-BR')}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Previsão Entrega</Label>
                        <p>{order.expected_delivery_date ? new Date(order.expected_delivery_date).toLocaleDateString('pt-BR') : '-'}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Data Entrega</Label>
                        <p>{order.delivery_date ? new Date(order.delivery_date).toLocaleDateString('pt-BR') : '-'}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Valor Total</Label>
                        <p className="font-semibold">R$ {Number(order.total_amount).toFixed(2)}</p>
                      </div>
                    </div>
                    {order.notes && (
                      <>
                        <Separator className="my-4" />
                        <div>
                          <Label className="text-muted-foreground">Observações</Label>
                          <p className="mt-1">{order.notes}</p>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>

      <SupplierDetailsDialog
        supplier={selectedSupplier}
        isOpen={isDetailsDialogOpen}
        onClose={() => {
          setIsDetailsDialogOpen(false);
          setSelectedSupplier(null);
        }}
      />
    </div>
  );
};

export default Fornecedores;