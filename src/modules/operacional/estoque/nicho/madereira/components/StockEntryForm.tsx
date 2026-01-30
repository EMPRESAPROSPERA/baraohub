import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useToast } from "@/core/ui/hooks/useToast";
import { format } from 'date-fns';
import { Plus, Trash2 } from 'lucide-react';
import { stockRepository } from '../repositories/StockRepository';

interface StockEntryItem {
  id: string; // Temp ID for UI
  length: number;
  quantity: number;
  unit_price: number;
}

interface StockEntryFormProps {
  companyId: string;
  onSuccess?: () => void;
}

export const StockEntryForm = ({ companyId, onSuccess }: StockEntryFormProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  
  // Header Info
  const [formData, setFormData] = useState({
    product_id: '',
    cost_center: '',
    location: '',
    reason: '',
    order_reference: '',
    movement_date: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
  });

  // Items List
  const [items, setItems] = useState<StockEntryItem[]>([
    { id: '1', length: 0, quantity: 0, unit_price: 0 }
  ]);

  // Buscar produtos da empresa
  const { data: products = [], isLoading: isLoadingProducts } = useQuery({
    queryKey: ['products-for-entry', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.CATALOG_ITEMS)
        .select('id, name, sku, stock_quantity, unit_of_measure')
        .eq('hub_company_id', companyId)
        .order('name');

      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId,
  });

  // Calcular total
  // Calcular total geral
  const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0).toFixed(2);
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  // Mutation para criar entrada
  const createEntryMutation = useMutation({
    mutationFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('Usuário não autenticado');

      // Loop through items and create entry for each
      const promises = items.map(async (item) => {
          if (item.quantity <= 0) return;

          await stockRepository.createMovement(companyId, user.user!.id, {
             product_id: formData.product_id,
             movement_type: 'entrada',
             quantity: item.quantity,
             length: item.length, // Send length 
             unit_price: item.unit_price,
             total_amount: item.quantity * item.unit_price,
             
             // Metadata
             reason: formData.reason || 'Entrada de estoque',
             order_reference: formData.order_reference,
             cost_center: formData.cost_center,
             location: formData.location,
             movement_date: formData.movement_date
          });
      });

      await Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      toast({
        title: '✓ Entrada registrada com sucesso',
        description: 'O estoque do produto foi atualizado automaticamente',
      });
      
      // Reset form
      setFormData({
        product_id: '',
        cost_center: '',
        location: '',
        reason: '',
        order_reference: '',
        movement_date: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
      });
      setItems([{ id: '1', length: 0, quantity: 0, unit_price: 0 }]);

      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: 'Erro ao registrar entrada',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const selectedProduct = products.find(p => p.id === formData.product_id);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.product_id) {
      toast({ title: 'Selecione um produto', variant: 'destructive' });
      return;
    }

    if (totalQuantity <= 0) {
      toast({ title: 'Adicione pelo menos um item com quantidade', variant: 'destructive' });
      return;
    }

    createEntryMutation.mutate();
  };

  const addItem = () => {
    setItems([...items, { id: Math.random().toString(), length: 0, quantity: 0, unit_price: 0 }]);
  };

  const removeItem = (id: string) => {
    if (items.length === 1) return;
    setItems(items.filter(i => i.id !== id));
  };

  const updateItem = (id: string, field: keyof StockEntryItem, value: number) => {
    setItems(items.map(i => i.id === id ? { ...i, [field]: value } : i));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
          {/* Produto */}
          <div className="space-y-2">
            <Label htmlFor="product">Produto *</Label>
            <Select
              value={formData.product_id}
              onValueChange={(value) => setFormData({ ...formData, product_id: value })}
              disabled={isLoadingProducts}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione um produto">
                  {selectedProduct && `${selectedProduct.name}${selectedProduct.sku ? ` (SKU: ${selectedProduct.sku})` : ''}`}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {products.map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.name} {product.sku && `(${product.sku})`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedProduct && (
              <p className="text-xs text-muted-foreground">
                Estoque atual: {selectedProduct.stock_quantity || 0} {selectedProduct.unit_of_measure || 'un'}
              </p>
            )}
          </div>

          {/* Lista de Itens (Grid) */}
          <div className="space-y-4 border rounded-md p-4 bg-muted/10">
            <div className="flex items-center justify-between">
                <Label>Itens da Entrada (Bitolas/Comprimentos)</Label>
                <Button type="button" variant="outline" size="sm" onClick={addItem} className="gap-2">
                    <Plus className="h-4 w-4" /> Adicionar
                </Button>
            </div>

            <div className="grid grid-cols-12 gap-2 text-xs font-medium text-muted-foreground mb-2 px-2">
                <div className="col-span-3">Comprimento (m)</div>
                <div className="col-span-3">Quantidade</div>
                <div className="col-span-3">Valor Un. (R$)</div>
                <div className="col-span-2">Subtotal</div>
                <div className="col-span-1"></div>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                {items.map((item, index) => (
                    <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-3">
                            <Input 
                                type="number" step="0.01" min="0" placeholder="Ex: 3.00"
                                value={item.length === 0 ? '' : item.length}
                                onChange={e => updateItem(item.id, 'length', parseFloat(e.target.value) || 0)}
                            />
                        </div>
                        <div className="col-span-3">
                            <Input 
                                type="number" min="1" placeholder="Qtd"
                                value={item.quantity === 0 ? '' : item.quantity}
                                onChange={e => updateItem(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                            />
                        </div>
                        <div className="col-span-3">
                             <Input 
                                type="number" step="0.01" min="0" placeholder="R$"
                                value={item.unit_price === 0 ? '' : item.unit_price}
                                onChange={e => updateItem(item.id, 'unit_price', parseFloat(e.target.value) || 0)}
                            />
                        </div>
                        <div className="col-span-2 text-sm text-right px-2">
                            R$ {(item.quantity * item.unit_price).toFixed(2)}
                        </div>
                        <div className="col-span-1 flex justify-end">
                            {items.length > 1 && (
                                <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => removeItem(item.id)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex justify-end pt-2 border-t mt-2">
                <div className="text-right">
                    <div className="text-sm text-muted-foreground">Qtde Total: <span className="font-bold text-foreground">{totalQuantity}</span></div>
                    <div className="text-lg font-bold text-primary">Total: R$ {parseFloat(totalAmount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                </div>
            </div>
          </div>

          {/* Data/Hora */}
          <div className="space-y-2">
            <Label htmlFor="movement_date">Data e Hora da Movimentação</Label>
            <Input
              id="movement_date"
              type="datetime-local"
              value={formData.movement_date}
              onChange={(e) => setFormData({ ...formData, movement_date: e.target.value })}
            />
          </div>

          {/* Referência e Centro de Custo */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="order_reference">Referência (Nº NF, Pedido, etc.)</Label>
              <Input
                id="order_reference"
                placeholder="Ex: NF-001, PED-123"
                value={formData.order_reference}
                onChange={(e) => setFormData({ ...formData, order_reference: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cost_center">Centro de Custo</Label>
              <Input
                id="cost_center"
                placeholder="Ex: Produção, Vendas"
                value={formData.cost_center}
                onChange={(e) => setFormData({ ...formData, cost_center: e.target.value })}
              />
            </div>
          </div>

          {/* Localização */}
          <div className="space-y-2">
            <Label htmlFor="location">Localização/Almoxarifado</Label>
            <Input
              id="location"
              placeholder="Ex: Almoxarifado Principal, Setor A"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            />
          </div>

          {/* Motivo/Observações */}
          <div className="space-y-2">
            <Label htmlFor="reason">Motivo/Observações</Label>
            <Textarea
              id="reason"
              placeholder="Ex: Compra de fornecedor, Produção interna, Devolução de cliente..."
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              rows={3}
            />
          </div>

          {/* Botões */}
          <div className="flex gap-2 pt-4">
            <Button
              type="submit"
              className="flex-1"
              disabled={createEntryMutation.isPending || isLoadingProducts}
            >
              {createEntryMutation.isPending ? 'Registrando...' : 'Registrar Entrada'}
            </Button>
          </div>
        </form>
  );
};
