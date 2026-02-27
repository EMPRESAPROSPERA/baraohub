import { useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Badge } from "@/core/ui/library/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { useForm } from "react-hook-form";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building, Clock, DollarSign, Edit, Hash, Package, Plus } from "lucide-react";
import { ImageUpload } from "./ImageUpload";

interface Supplier {
  id: string;
  name: string;
  contact_person?: string;
  phone?: string;
  email?: string;
  cnpj?: string;
  address?: string;
  notes?: string;
  status: string;
  created_at: string;
}

interface SupplierProduct {
  id: string;
  name: string;
  description?: string;
  sku?: string;
  unit_price?: number;
  unit_of_measure?: string;
  image_url?: string;
  specifications?: unknown;
  lead_time_days: number;
  minimum_order_quantity: number;
  is_active: boolean;
}

interface SupplierProductForm {
  name: string;
  description?: string;
  sku?: string;
  unit_price?: number;
  unit_of_measure?: string;
  image_url?: string;
  lead_time_days: number;
  minimum_order_quantity: number;
}

interface SupplierForm {
  name: string;
  contact_person?: string;
  phone?: string;
  email?: string;
  cnpj?: string;
  address?: string;
  notes?: string;
}

interface SupplierDetailsDialogProps {
  supplier: Supplier | null;
  isOpen: boolean;
  onClose: () => void;
}

export const SupplierDetailsDialog = ({ supplier, isOpen, onClose }: SupplierDetailsDialogProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { register: registerSupplier, handleSubmit: handleSubmitSupplier, reset: resetSupplier, setValue } = useForm<SupplierForm>();
  const { register: registerProduct, handleSubmit: handleSubmitProduct, reset: resetProduct, setValue: setValueProduct } = useForm<SupplierProductForm>();
  const [editingProduct, setEditingProduct] = useState<SupplierProduct | null>(null);

  // Fetch user profile for company_id
  const { data: userProfile } = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user?.id) return null;
      
      const { data: profile } = await supabase
        .from('vw_core_profiles')
        .select('*')
        .eq('user_id', user.user.id)
        .single();
      
      return profile;
    },
  });

  // Fetch supplier products
  const { data: products, isLoading: loadingProducts } = useQuery({
    queryKey: ['supplier-products', supplier?.id],
    queryFn: async () => {
      if (!supplier?.id) return [];
      
      const { data, error } = await supabase
        .from('vw_mod_supply_supplier_products')
        .select('*')
        .eq('supplier_id', supplier.id)
        .order('name');

      if (error) throw error;
      return data as SupplierProduct[];
    },
    enabled: !!supplier?.id && isOpen
  });

  // Update supplier mutation
  const updateSupplierMutation = useMutation({
    mutationFn: async (data: SupplierForm) => {
      if (!supplier?.id) throw new Error('Supplier ID not found');

      const { error } = await supabase
        .from(TABLES.SUPPLIERS)
        .update(data)
        .eq('id', supplier.id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Fornecedor atualizado",
        description: "As informações foram atualizadas com sucesso.",
      });
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar fornecedor",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Create product mutation
  const createProductMutation = useMutation({
    mutationFn: async (data: SupplierProductForm) => {
      if (!supplier?.id) throw new Error('Supplier ID not found');

      const { error } = await supabase
        .from('vw_mod_supply_supplier_products')
        .insert([{
          ...data,
          supplier_id: supplier.id
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Produto adicionado",
        description: "O produto foi adicionado ao fornecedor.",
      });
      resetProduct();
      setIsAddingProduct(false);
      queryClient.invalidateQueries({ queryKey: ['supplier-products', supplier?.id] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao adicionar produto",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const onSubmitSupplier = (data: SupplierForm) => {
    updateSupplierMutation.mutate(data);
  };

  const onSubmitProduct = (data: SupplierProductForm) => {
    createProductMutation.mutate(data);
  };

  const handleEdit = () => {
    if (supplier) {
      setValue('name', supplier.name);
      setValue('contact_person', supplier.contact_person || '');
      setValue('phone', supplier.phone || '');
      setValue('email', supplier.email || '');
      setValue('cnpj', supplier.cnpj || '');
      setValue('address', supplier.address || '');
      setValue('notes', supplier.notes || '');
      setIsEditing(true);
    }
  };

  const formatCurrency = (value?: number) => {
    if (!value) return 'N/A';
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  if (!supplier) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building className="w-5 h-5" />
            {supplier.name}
            <Badge variant={supplier.status === 'active' ? 'default' : 'secondary'}>
              {supplier.status === 'active' ? 'Ativo' : 'Inativo'}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            Detalhes do fornecedor e produtos oferecidos
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="info" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="info">Informações</TabsTrigger>
            <TabsTrigger value="products">Produtos</TabsTrigger>
          </TabsList>

          <TabsContent value="info" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Dados do Fornecedor</h3>
              {!isEditing && (
                <Button onClick={handleEdit} variant="outline" size="sm">
                  <Edit className="w-4 h-4 mr-2" />
                  Editar
                </Button>
              )}
            </div>

            {isEditing ? (
              <form onSubmit={handleSubmitSupplier(onSubmitSupplier)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-name">Nome da Empresa *</Label>
                    <Input
                      id="edit-name"
                      {...registerSupplier("name", { required: true })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-contact">Pessoa de Contato</Label>
                    <Input
                      id="edit-contact"
                      {...registerSupplier("contact_person")}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-phone">Telefone</Label>
                    <Input
                      id="edit-phone"
                      {...registerSupplier("phone")}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-email">E-mail</Label>
                    <Input
                      id="edit-email"
                      type="email"
                      {...registerSupplier("email")}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-cnpj">CNPJ</Label>
                    <Input
                      id="edit-cnpj"
                      {...registerSupplier("cnpj")}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-address">Endereço</Label>
                    <Input
                      id="edit-address"
                      {...registerSupplier("address")}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-notes">Observações</Label>
                  <Textarea
                    id="edit-notes"
                    {...registerSupplier("notes")}
                    rows={3}
                  />
                </div>

                <div className="flex gap-2">
                  <Button type="submit" disabled={updateSupplierMutation.isPending}>
                    {updateSupplierMutation.isPending ? "Salvando..." : "Salvar"}
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsEditing(false)}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Pessoa de Contato</Label>
                  <p className="text-sm">{supplier.contact_person || 'N/A'}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Telefone</Label>
                  <p className="text-sm">{supplier.phone || 'N/A'}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">E-mail</Label>
                  <p className="text-sm">{supplier.email || 'N/A'}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">CNPJ</Label>
                  <p className="text-sm">{supplier.cnpj || 'N/A'}</p>
                </div>
                <div className="md:col-span-2">
                  <Label className="text-sm font-medium text-muted-foreground">Endereço</Label>
                  <p className="text-sm">{supplier.address || 'N/A'}</p>
                </div>
                <div className="md:col-span-2">
                  <Label className="text-sm font-medium text-muted-foreground">Observações</Label>
                  <p className="text-sm">{supplier.notes || 'N/A'}</p>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="products" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Produtos do Fornecedor</h3>
              <Button onClick={() => setIsAddingProduct(true)} size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Produto
              </Button>
            </div>

            {isAddingProduct && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Novo Produto</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmitProduct(onSubmitProduct)} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="product-name">Nome do Produto *</Label>
                        <Input
                          id="product-name"
                          {...registerProduct("name", { required: true })}
                          placeholder="Ex: Madeira Eucalipto 2x4"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="product-sku">SKU/Código</Label>
                        <Input
                          id="product-sku"
                          {...registerProduct("sku")}
                          placeholder="Ex: EUC-2X4-001"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="product-price">Preço Unitário</Label>
                        <Input
                          id="product-price"
                          type="number"
                          step="0.01"
                          min="0"
                          {...registerProduct("unit_price", { valueAsNumber: true })}
                          placeholder="Ex: 25.90"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="product-unit">Unidade de Medida</Label>
                        <Select onValueChange={(value) => registerProduct("unit_of_measure").onChange({ target: { value } })}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione a unidade" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="unidade">Unidade</SelectItem>
                            <SelectItem value="metro">Metro</SelectItem>
                            <SelectItem value="metro_quadrado">Metro²</SelectItem>
                            <SelectItem value="metro_cubico">Metro³</SelectItem>
                            <SelectItem value="kg">Quilograma</SelectItem>
                            <SelectItem value="litro">Litro</SelectItem>
                            <SelectItem value="peca">Peça</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="product-leadtime">Prazo de Entrega (dias)</Label>
                        <Input
                          id="product-leadtime"
                          type="number"
                          min="0"
                          {...registerProduct("lead_time_days", { valueAsNumber: true })}
                          placeholder="Ex: 7"
                          defaultValue="0"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="product-min-qty">Quantidade Mínima</Label>
                        <Input
                          id="product-min-qty"
                          type="number"
                          min="1"
                          {...registerProduct("minimum_order_quantity", { valueAsNumber: true })}
                          placeholder="Ex: 10"
                          defaultValue="1"
                        />
                      </div>

                      <div className="space-y-2 md:col-span-2">
                        <Label>Imagem do Produto</Label>
                        <ImageUpload
                          onImageUploaded={(url) => setValueProduct("image_url", url)}
                          currentImageUrl={editingProduct?.image_url}
                          companyId={userProfile?.company_id || ''}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="product-description">Descrição</Label>
                      <Textarea
                        id="product-description"
                        {...registerProduct("description")}
                        placeholder="Descrição detalhada do produto..."
                        rows={3}
                      />
                    </div>

                    <div className="flex gap-2">
                      <Button type="submit" disabled={createProductMutation.isPending}>
                        {createProductMutation.isPending ? "Adicionando..." : "Adicionar Produto"}
                      </Button>
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => {
                          setIsAddingProduct(false);
                          resetProduct();
                        }}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            <div className="grid gap-4">
              {loadingProducts ? (
                <div className="text-center py-8">Carregando produtos...</div>
              ) : products?.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-8">
                    <Package className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">Nenhum produto cadastrado para este fornecedor</p>
                  </CardContent>
                </Card>
              ) : (
                products?.map((product) => (
                  <Card key={product.id}>
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="font-semibold">{product.name}</h4>
                            <Badge variant={product.is_active ? 'default' : 'secondary'}>
                              {product.is_active ? 'Ativo' : 'Inativo'}
                            </Badge>
                          </div>
                          {product.description && (
                            <p className="text-sm text-muted-foreground mb-2">{product.description}</p>
                          )}
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            {product.sku && (
                              <div className="flex items-center gap-1">
                                <Hash className="w-3 h-3" />
                                <span className="text-muted-foreground">SKU:</span>
                                <span>{product.sku}</span>
                              </div>
                            )}
                            <div className="flex items-center gap-1">
                              <DollarSign className="w-3 h-3" />
                              <span className="text-muted-foreground">Preço:</span>
                              <span>{formatCurrency(product.unit_price)}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span className="text-muted-foreground">Prazo:</span>
                              <span>{product.lead_time_days} dias</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Min:</span>
                              <span className="ml-1">{product.minimum_order_quantity} {product.unit_of_measure}</span>
                            </div>
                          </div>
                        </div>
                        {product.image_url && (
                          <div className="ml-4">
                            <img 
                              src={product.image_url} 
                              alt={product.name}
                              className="w-16 h-16 object-cover rounded-md"
                            />
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};