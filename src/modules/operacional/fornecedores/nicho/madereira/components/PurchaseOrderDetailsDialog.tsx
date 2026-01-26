import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Badge } from "@/core/ui/library/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Label } from "@/core/ui/library/label";
import { Separator } from "@/core/ui/library/separator";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { FileText, Package, DollarSign, Calendar, Hash, Truck } from "lucide-react";
import { formatDateLocal } from "@/core/utils/formatters";

interface PurchaseItem {
  id: string;
  product_name: string;
  product_description?: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface PurchaseOrder {
  id: string;
  order_number: string;
  supplier_id: string;
  total_amount: number;
  status: string;
  expected_delivery_date?: string;
  delivery_date?: string;
  notes?: string;
  created_at: string;
  suppliers?: {
    name: string;
  };
  mod_supply_fornecedores?: {
    name: string;
  };
}

interface PurchaseOrderDetailsDialogProps {
  order: PurchaseOrder | null;
  isOpen: boolean;
  onClose: () => void;
}

export const PurchaseOrderDetailsDialog = ({ order, isOpen, onClose }: PurchaseOrderDetailsDialogProps) => {
  // Fetch order items
  const { data: items, isLoading: loadingItems } = useQuery({
    queryKey: ['purchase-order-items', order?.id],
    queryFn: async () => {
      if (!order?.id) return [];
      
      const { data, error } = await supabase
        .from(TABLES.SUPPLY_PURCHASE_ORDER_ITEMS)
        .select('*')
        .eq('purchase_order_id', order.id);

      if (error) {
        console.error('[PurchaseOrderDetailsDialog] ❌ Erro ao buscar itens:', error);
        throw error;
      }
      return data as PurchaseItem[];
    },
    enabled: !!order?.id && isOpen
  });

  if (!order) return null;

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { label: "Pendente", variant: "secondary" as const },
      approved: { label: "Aprovado", variant: "default" as const },
      delivered: { label: "Entregue", variant: "default" as const },
      cancelled: { label: "Cancelado", variant: "destructive" as const }
    };
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Pedido: {order.order_number || `ID: ${order.id.slice(0, 8)}`}
            {getStatusBadge(order.status)}
          </DialogTitle>
          <DialogDescription>
            Detalhes do pedido de compra de {order.suppliers?.name}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Informações Gerais */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Hash className="h-4 w-4" />
                Informações do Pedido
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Fornecedor</Label>
                  <p className="font-medium">{order.suppliers?.name}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Valor Total</Label>
                  <p className="font-medium text-primary text-lg">
                    R$ {Number(order.total_amount || 0).toFixed(2)}
                  </p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Data do Pedido</Label>
                  <p className="font-medium">{new Date(order.created_at).toLocaleDateString('pt-BR')}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> Previsão Entrega
                  </Label>
                  <p className="font-medium">{order.expected_delivery_date ? formatDateLocal(order.expected_delivery_date) : '-'}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground flex items-center gap-1">
                    <Truck className="h-3 w-3" /> Data de Entrega
                  </Label>
                  <p className="font-medium">{order.delivery_date ? formatDateLocal(order.delivery_date) : '-'}</p>
                </div>
              </div>

              {order.notes && (
                <div className="mt-6">
                  <Separator className="mb-4" />
                  <Label className="text-muted-foreground">Observações</Label>
                  <p className="mt-1 text-sm whitespace-pre-wrap">{order.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Itens do Pedido */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <Package className="h-4 w-4 text-primary" />
              <h3 className="text-lg font-semibold">Itens do Pedido</h3>
            </div>
            
            <div className="space-y-3">
              {loadingItems ? (
                <div className="text-center py-8 text-muted-foreground">Carregando itens...</div>
              ) : items?.length === 0 ? (
                <div className="text-center py-8 bg-muted/50 rounded-lg border-dashed border-2">
                  <p className="text-muted-foreground">Este pedido não possui itens registrados.</p>
                </div>
              ) : (
                items?.map((item) => (
                  <Card key={item.id} className="bg-muted/30">
                    <CardContent className="py-4">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                        <div className="md:col-span-2">
                          <p className="font-medium uppercase">{item.product_name}</p>
                          {item.product_description && (
                            <p className="text-xs text-muted-foreground mt-1">{item.product_description}</p>
                          )}
                        </div>
                        <div className="text-sm">
                          <span className="text-muted-foreground">Qtd:</span>
                          <span className="ml-2 font-medium">{item.quantity}</span>
                          <span className="ml-4 text-muted-foreground">Un:</span>
                          <span className="ml-2 font-medium">R$ {Number(item.unit_price).toFixed(2)}</span>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold">
                            Total: <span className="text-primary ml-2">R$ {Number(item.total_price).toFixed(2)}</span>
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
