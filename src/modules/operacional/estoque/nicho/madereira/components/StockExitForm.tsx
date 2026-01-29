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
import { AlertTriangle, ArrowDown, ScanLine } from 'lucide-react';
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { format } from 'date-fns';
import QRCodeScanner from './QRCodeScanner';
import StockDeductionForm from './StockDeductionForm';

interface StockExitFormProps {
  companyId: string;
  onSuccess?: () => void;
}

export const StockExitForm = ({ companyId, onSuccess }: StockExitFormProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannedQRCode, setScannedQRCode] = useState<string | null>(null);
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
    queryKey: ['products-for-exit', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        
        .from(TABLES.CATALOG_ITEMS)
        .select('id, name, sku, stock_quantity, unit_of_measure')
        .eq('hub_company_id', companyId)
        .gt('stock_quantity', 0)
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

  const selectedProduct = products.find(p => p.id === formData.product_id);
  const currentStock = selectedProduct?.stock_quantity || 0;
  const requestedQuantity = parseInt(formData.quantity) || 0;
  const wouldGoNegative = currentStock - requestedQuantity < 0;
  const newStockAfterExit = currentStock - requestedQuantity;

  // Mutation para criar saída
  const createExitMutation = useMutation({
    mutationFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('Usuário não autenticado');

      // Preparar dados da movimentação
      // Usar movement_type (padrão no sistema)
      const movementData: any = {
        product_id: formData.product_id,
        user_id: user.user.id,
        movement_type: 'saida',
        quantity: parseInt(formData.quantity),
        reason: formData.reason || 'Saída de estoque',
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
        title: wouldGoNegative ? '⚠️ Saída registrada com estoque negativo' : '✓ Saída registrada com sucesso',
        description: wouldGoNegative 
          ? `O estoque ficará negativo (${newStockAfterExit} unidades)`
          : 'O estoque do produto foi atualizado automaticamente',
        variant: wouldGoNegative ? 'destructive' : 'default',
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
        title: 'Erro ao registrar saída',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleScanSuccess = (qrCode: string) => {
    setScannedQRCode(qrCode);
    setIsScannerOpen(false);
  };

  const handleDeductionSuccess = () => {
    setScannedQRCode(null);
    onSuccess?.();
  };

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

    createExitMutation.mutate();
  };

  // Se scanner está aberto ou QR Code foi escaneado, mostrar formulário de QR Code
  if (isScannerOpen) {
    return (
      <QRCodeScanner
        onScanSuccess={handleScanSuccess}
        onClose={() => setIsScannerOpen(false)}
      />
    );
  }

  if (scannedQRCode) {
    return (
      <StockDeductionForm
        qrCode={scannedQRCode}
        onClose={() => setScannedQRCode(null)}
        onSuccess={handleDeductionSuccess}
        companyId={companyId}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Botão QR Code */}
      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setIsScannerOpen(true)}
          className="h-7 px-2.5 gap-1.5 text-xs"
        >
          <ScanLine className="h-3.5 w-3.5" />
          Baixa por QR Code
        </Button>
      </div>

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
                Estoque atual: {currentStock} {selectedProduct.unit_of_measure || 'un'}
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
                max={currentStock}
                required
                placeholder="0"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              />
              {selectedProduct && formData.quantity && (
                <p className={`text-xs ${wouldGoNegative ? 'text-red-600 font-semibold' : 'text-muted-foreground'}`}>
                  Estoque após saída: {newStockAfterExit} {selectedProduct.unit_of_measure || 'un'}
                </p>
              )}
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

          {/* Alerta de estoque negativo */}
          {wouldGoNegative && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Atenção: Esta saída resultará em estoque negativo ({newStockAfterExit} unidades).
                O sistema permitirá a operação, mas você deve revisar o estoque.
              </AlertDescription>
            </Alert>
          )}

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
              <Label htmlFor="order_reference">Referência (Nº Pedido, Venda, etc.)</Label>
              <Input
                id="order_reference"
                placeholder="Ex: VENDA-001, PED-123"
                value={formData.order_reference}
                onChange={(e) => setFormData({ ...formData, order_reference: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cost_center">Centro de Custo</Label>
              <Input
                id="cost_center"
                placeholder="Ex: Vendas, Consumo Interno"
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
              placeholder="Ex: Venda, Consumo interno, Perda, Avaria..."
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
              disabled={createExitMutation.isPending || isLoadingProducts}
              variant={wouldGoNegative ? 'destructive' : 'default'}
            >
              {createExitMutation.isPending ? 'Registrando...' : wouldGoNegative ? 'Registrar Saída (Estoque Negativo)' : 'Registrar Saída'}
            </Button>
          </div>
        </form>
      </div>
  );
};

