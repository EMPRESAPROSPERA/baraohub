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
import { ArrowUp } from 'lucide-react';
import { format } from 'date-fns';

interface StockEntryFormProps {
  companyId: string;
  onSuccess?: () => void;
}

export const StockEntryForm = ({ companyId, onSuccess }: StockEntryFormProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    product_id: '',
    quantity: '',
    unit_price: '',
    cost_center: '',
    location: '',
    reason: '',
    order_reference: '',
    movement_date: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
  });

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
  const totalAmount = formData.quantity && formData.unit_price
    ? (parseFloat(formData.quantity) * parseFloat(formData.unit_price)).toFixed(2)
    : '0.00';

  // Mutation para criar entrada
  const createEntryMutation = useMutation({
    mutationFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('Usuário não autenticado');

      // Preparar dados da movimentação
      // Usar movement_type (padrão no sistema)
      const movementData: any = {
        product_id: formData.product_id,
        user_id: user.user.id,
        movement_type: 'entrada',
        quantity: parseInt(formData.quantity),
        reason: formData.reason || 'Entrada de estoque',
        order_reference: formData.order_reference || null,
        hub_company_id: companyId,
        cost_center: formData.cost_center || null,
        location: formData.location || null,
        unit_price: formData.unit_price ? parseFloat(formData.unit_price) : null,
        total_amount: formData.unit_price && formData.quantity 
          ? parseFloat(formData.quantity) * parseFloat(formData.unit_price) 
          : null,
      };

      // Se data/hora foi fornecida, usar ela; senão usar agora
      if (formData.movement_date) {
        movementData.created_at = new Date(formData.movement_date).toISOString();
      }

      const { error } = await supabase
        
        .from(TABLES.STOCK_MOVEMENTS)
        .insert([movementData]);

      if (error) throw error;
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
        quantity: '',
        unit_price: '',
        cost_center: '',
        location: '',
        reason: '',
        order_reference: '',
        movement_date: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
      });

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

    if (!formData.product_id || !formData.quantity) {
      toast({
        title: 'Campos obrigatórios',
        description: 'Selecione um produto e informe a quantidade',
        variant: 'destructive',
      });
      return;
    }

    if (parseInt(formData.quantity) <= 0) {
      toast({
        title: 'Quantidade inválida',
        description: 'A quantidade deve ser maior que zero',
        variant: 'destructive',
      });
      return;
    }

    createEntryMutation.mutate();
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

          {/* Quantidade e Valor Unitário */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantidade *</Label>
              <Input
                id="quantity"
                type="number"
                min="1"
                required
                placeholder="0"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="unit_price">Valor Unitário (R$)</Label>
              <Input
                id="unit_price"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={formData.unit_price}
                onChange={(e) => setFormData({ ...formData, unit_price: e.target.value })}
              />
              {totalAmount !== '0.00' && (
                <p className="text-xs text-muted-foreground">
                  Total: R$ {parseFloat(totalAmount).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              )}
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

