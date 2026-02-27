import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { useToast } from "@/core/ui/hooks/useToast";
import { AlertTriangle, CheckCircle2, Package, X } from 'lucide-react';
import { useStock } from '../hooks/useStock';
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { useCatalogItems } from '@/modules/operacional/catalogo/nicho/madereira/hooks/useCatalogItems';

interface StockDeductionFormProps {
  qrCode: string;
  onClose: () => void;
  onSuccess: () => void;
  companyId: string;
}

const StockDeductionForm = ({ qrCode, onClose, onSuccess, companyId }: StockDeductionFormProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { useCreateMovement } = useStock(companyId);
  const createMovementMutation = useCreateMovement();
  
  const [formData, setFormData] = useState({
    predicted_quantity: '',
    realized_quantity: '',
    order_reference: '',
    reason: ''
  });

  const { data: catalogData, isLoading } = useCatalogItems(companyId, { 
    qrCode,
    pageSize: 1
  });
  const product = catalogData?.items?.[0] || null;

  const deductStockMutation = useMutation({
    mutationFn: async () => {
      if (!product) return;

      const predicted = parseInt(formData.predicted_quantity);
      const realized = parseInt(formData.realized_quantity);
      const variance = realized - predicted;

      // Usar a mutação do backend
      await createMovementMutation.mutateAsync({
          product_id: product.id,
          quantity: realized, 
          movement_type: 'qr_code_deduction',
          predicted_quantity: predicted,
          realized_quantity: realized,
          variance: variance,
          order_reference: formData.order_reference,
          reason: formData.reason,
          movement_date: new Date().toISOString()
      });

      return { variance, realized, predicted };
    },
    onSuccess: (data) => {
      toast({
        title: data && data.variance !== 0 ? '⚠️ Baixa realizada com divergência' : '✓ Baixa realizada com sucesso',
        description: data && data.variance !== 0 
          ? `Variância de ${data.variance > 0 ? '+' : ''}${data.variance} unidades detectada`
          : 'Estoque atualizado conforme previsto',
        variant: data && data.variance !== 0 ? 'destructive' : 'default'
      });
      onSuccess();
    },
    onError: (error: unknown) => {
      toast({
        title: 'Erro ao registrar baixa',
        description: error.message || 'Erro desconhecido ao processar baixa',
        variant: 'destructive'
      });
    }
  });

  const variance = formData.predicted_quantity && formData.realized_quantity
    ? parseInt(formData.realized_quantity) - parseInt(formData.predicted_quantity)
    : 0;

  const hasVariance = variance !== 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.predicted_quantity || !formData.realized_quantity) {
      toast({
        title: 'Campos obrigatórios',
        description: 'Preencha as quantidades prevista e realizada',
        variant: 'destructive'
      });
      return;
    }

    deductStockMutation.mutate();
  };

  if (isLoading) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardContent className="p-6">
          <p className="text-center text-muted-foreground">Carregando produto...</p>
        </CardContent>
      </Card>
    );
  }

  if (!product) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardContent className="p-6">
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Produto não encontrado para este QR Code
            </AlertDescription>
          </Alert>
          <Button onClick={onClose} className="w-full mt-4">
            Fechar
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div className="flex items-start gap-3">
            <Package className="h-5 w-5 mt-1 text-muted-foreground" />
            <div>
              <CardTitle>{product.name}</CardTitle>
              <CardDescription>
                SKU: {product.sku || 'N/A'} | Estoque atual: {product.stock_quantity || 0}
              </CardDescription>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="order_reference">Referência do Pedido</Label>
            <Input
              id="order_reference"
              placeholder="Ex: PED-001"
              value={formData.order_reference}
              onChange={(e) => setFormData({ ...formData, order_reference: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="predicted_quantity">Qtd. Prevista *</Label>
              <Input
                id="predicted_quantity"
                type="number"
                min="0"
                required
                placeholder="0"
                value={formData.predicted_quantity}
                onChange={(e) => setFormData({ ...formData, predicted_quantity: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">Do pedido</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="realized_quantity">Qtd. Realizada *</Label>
              <Input
                id="realized_quantity"
                type="number"
                min="0"
                required
                placeholder="0"
                value={formData.realized_quantity}
                onChange={(e) => setFormData({ ...formData, realized_quantity: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">Contada</p>
            </div>
          </div>

          {formData.predicted_quantity && formData.realized_quantity && (
            <Alert variant={hasVariance ? 'destructive' : 'default'}>
              {hasVariance ? (
                <AlertTriangle className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <AlertDescription>
                <strong>Variância: {variance > 0 ? '+' : ''}{variance}</strong>
                <br />
                {hasVariance 
                  ? 'Atenção: Há divergência entre o previsto e o realizado'
                  : 'Quantidades conferem ✓'
                }
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="reason">Observações</Label>
            <Textarea
              id="reason"
              placeholder="Adicione observações sobre esta movimentação..."
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              rows={3}
            />
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={onClose}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={deductStockMutation.isPending}
            >
              {deductStockMutation.isPending ? 'Registrando...' : 'Registrar Baixa'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default StockDeductionForm;
