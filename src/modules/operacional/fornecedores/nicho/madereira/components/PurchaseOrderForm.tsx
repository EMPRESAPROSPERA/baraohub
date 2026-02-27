import { useCallback, useMemo, useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Textarea } from "@/core/ui/library/textarea";
import { Card, CardContent } from "@/core/ui/library/card";
import { Package, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ProductSearch } from "./ProductSearch";

interface PurchaseItem {
  id: string;
  product_name: string;
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
}

interface Supplier {
  id: string;
  name: string;
}

interface PurchaseOrderFormProps {
  suppliers: Supplier[];
  companyId: string;
  userId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export const PurchaseOrderForm = ({ 
  suppliers, 
  companyId, 
  userId, 
  onSuccess,
  onCancel 
}: PurchaseOrderFormProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [supplierId, setSupplierId] = useState<string>("");
  const [orderNumber, setOrderNumber] = useState<string>("");
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [items, setItems] = useState<PurchaseItem[]>([{
    id: crypto.randomUUID(),
    product_name: "",
    description: "",
    quantity: 1,
    unit_price: 0,
    total: 0
  }]);

  // Calcular total do pedido
  const orderTotal = useMemo(() => 
    items.reduce((sum, item) => sum + item.total, 0),
    [items]
  );

  // Adicionar novo item
  const handleAddItem = useCallback(() => {
    setItems(prev => [...prev, {
      id: crypto.randomUUID(),
      product_name: "",
      description: "",
      quantity: 1,
      unit_price: 0,
      total: 0
    }]);
  }, []);

  // Remover item
  const handleRemoveItem = useCallback((id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  }, []);

  // Atualizar item
  const handleUpdateItem = useCallback((id: string, field: keyof PurchaseItem, value: unknown) => {
    setItems(prev => prev.map(item => {
      if (item.id !== id) return item;
      
      const updatedItem = { ...item, [field]: value };
      
      // Recalcular total quando quantidade ou preço mudar
      if (field === 'quantity' || field === 'unit_price') {
        updatedItem.total = updatedItem.quantity * updatedItem.unit_price;
      }
      
      return updatedItem;
    }));
  }, []);

  // Criar pedido de compra
  const createPurchaseOrderMutation = useMutation({
    mutationFn: async () => {
      if (!supplierId) {
        throw new Error('Selecione um fornecedor');
      }

      if (items.length === 0 || items.some(item => !item.product_name)) {
        throw new Error('Adicione pelo menos um item com nome');
      }

      // Gerar número único do pedido
      let finalOrderNumber = orderNumber?.trim();
      
      if (!finalOrderNumber) {
        // Buscar último número de pedido da empresa
        const { data: lastOrder } = await supabase
          .from(TABLES.SUPPLY_PURCHASE_ORDERS)
          .select('order_number')
          .eq('hub_company_id', companyId) // ✅ CORREÇÃO: Usar hub_company_id para consistência
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        // Gerar novo número sequencial
        const lastNumber = lastOrder?.order_number ? 
          parseInt(lastOrder.order_number.replace(/\D/g, '')) || 0 : 0;
        finalOrderNumber = String(lastNumber + 1).padStart(2, '0');
      } else {
        // Validar se número informado já existe
        const { data: existingOrder } = await supabase
          .from(TABLES.SUPPLY_PURCHASE_ORDERS)
          .select('id')
          .eq('hub_company_id', companyId) // ✅ CORREÇÃO: Usar hub_company_id para consistência
          .eq('order_number', finalOrderNumber)
          .single();

        if (existingOrder) {
          throw new Error(`Número do pedido "${finalOrderNumber}" já existe. Por favor, use outro número ou deixe em branco para geração automática.`);
        }
      }

      // Criar pedido de compra
      const { data: purchaseOrder, error: orderError } = await supabase
        .from(TABLES.SUPPLY_PURCHASE_ORDERS)
        .insert({
          company_id: companyId,
          hub_company_id: companyId, // CORREÇÃO: Adicionar hub_company_id para RLS
          user_id: userId,
          supplier_id: supplierId,
          order_number: finalOrderNumber,
          total_amount: orderTotal,
          expected_delivery_date: expectedDeliveryDate || null,
          notes: notes || null,
          status: 'pending'
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // Criar itens do pedido na tabela correta
      const purchaseItems = items
        .filter(item => item.product_name.trim())
        .map(item => ({
          purchase_order_id: purchaseOrder.id, // ✅ Campo correto
          product_name: item.product_name,
          product_description: item.description || null,
          quantity: item.quantity,
          unit_price: item.unit_price,
          total_price: item.total
        }));

      console.log('[PurchaseOrderForm] 📦 Criando itens:', purchaseItems.length);

      const { error: itemsError } = await supabase
        .from(TABLES.SUPPLY_PURCHASE_ORDER_ITEMS) // ✅ Tabela correta
        .insert(purchaseItems);

      if (itemsError) {
        console.error('[PurchaseOrderForm] ❌ Erro ao criar itens:', itemsError);
        throw itemsError;
      }

      console.log('[PurchaseOrderForm] ✅ Itens criados com sucesso');

      return purchaseOrder;
    },
    onSuccess: () => {
      toast({
        title: "Pedido criado com sucesso!",
        description: `Pedido de compra criado com ${items.length} item(ns)`,
      });
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      onSuccess();
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro ao criar pedido",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createPurchaseOrderMutation.mutate();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Dados do Pedido */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="supplier">Fornecedor *</Label>
          <Select value={supplierId} onValueChange={setSupplierId} required>
            <SelectTrigger>
              <SelectValue placeholder="Selecione um fornecedor" />
            </SelectTrigger>
            <SelectContent>
              {suppliers?.filter(s => s?.id).map((supplier) => (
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
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="Ex: PO-2024-001"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="expected_delivery">Previsão de Entrega</Label>
          <Input
            id="expected_delivery"
            type="date"
            value={expectedDeliveryDate}
            onChange={(e) => setExpectedDeliveryDate(e.target.value)}
          />
        </div>
      </div>

      {/* Itens do Pedido */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label className="text-lg font-semibold">Itens do Pedido</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddItem}
          >
            <Plus className="h-4 w-4 mr-2" />
            Adicionar Item
          </Button>
        </div>

        <div className="space-y-3">
          {items.map((item, index) => (
            <Card key={item.id}>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-1 flex items-center justify-center">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <Package className="h-4 w-4 text-primary" />
                    </div>
                  </div>

                  <div className="md:col-span-3">
                    <Label className="text-xs">Produto *</Label>
                    <ProductSearch 
                      hubCompanyId={companyId}
                      onSelect={(product) => {
                        handleUpdateItem(item.id, 'product_name', product.name);
                        handleUpdateItem(item.id, 'description', `SKU: ${product.sku}${product.wood_essence ? ` - ${product.wood_essence}` : ''}`);
                        handleUpdateItem(item.id, 'unit_price', product.cost);
                      }}
                      placeholder={item.product_name || "Pesquisar no estoque..."}
                    />
                  </div>

                  <div className="md:col-span-3">
                    <Label className="text-xs">Descrição</Label>
                    <Input
                      value={item.description}
                      onChange={(e) => handleUpdateItem(item.id, 'description', e.target.value)}
                      placeholder="Detalhes adicionais"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Label className="text-xs">Quantidade *</Label>
                    <Input
                      type="number"
                      min="1"
                      step="1"
                      value={item.quantity}
                      onChange={(e) => handleUpdateItem(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                      required
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Label className="text-xs">Preço Unit. (R$) *</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unit_price}
                      onChange={(e) => handleUpdateItem(item.id, 'unit_price', parseFloat(e.target.value) || 0)}
                      required
                    />
                  </div>

                  <div className="md:col-span-1 flex items-end justify-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveItem(item.id)}
                      disabled={items.length === 1}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="mt-2 text-right text-sm font-semibold">
                  Subtotal: R$ {item.total.toFixed(2)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Total do Pedido */}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="pt-6">
          <div className="flex justify-between items-center">
            <span className="text-lg font-semibold">Total do Pedido:</span>
            <span className="text-2xl font-bold text-primary">
              R$ {orderTotal.toFixed(2)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Observações */}
      <div className="space-y-2">
        <Label htmlFor="notes">Observações</Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Condições de pagamento, prazos especiais, etc..."
          rows={3}
        />
      </div>

      {/* Botões */}
      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={createPurchaseOrderMutation.isPending}
          className="flex-1"
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={createPurchaseOrderMutation.isPending || !supplierId}
          className="flex-1"
        >
          {createPurchaseOrderMutation.isPending ? "Criando..." : "Criar Pedido de Compra"}
        </Button>
      </div>
    </form>
  );
};
