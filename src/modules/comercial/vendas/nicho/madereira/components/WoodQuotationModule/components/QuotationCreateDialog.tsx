/**
 * QuotationCreateDialog
 * Modal for creating or editing wood quotations
 */

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Textarea } from '@/core/ui/library/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/core/ui/library/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Loader, Plus, X } from 'lucide-react';
import { validateQuotation } from '../utils/quotationValidation';
import type { QuoteWithDetails } from '../types/quotation.types';

interface QuotationCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotation?: QuoteWithDetails | null;
  isLoading?: boolean;
  onSubmit: (data: Partial<QuoteWithDetails>) => void | Promise<void>;
  customers?: Array<{ id: string; name: string }>;
}

interface FormData {
  customer_id: string;
  customer_name: string;
  total: number;
  notes: string;
  payment_terms?: string;
}

export const QuotationCreateDialog: React.FC<QuotationCreateDialogProps> = ({
  open,
  onOpenChange,
  quotation,
  isLoading = false,
  onSubmit,
  customers = []
}) => {
  const isEditing = !!quotation;

  const [formData, setFormData] = useState<FormData>({
    customer_id: quotation?.customer_id || '',
    customer_name: quotation?.customer_name || '',
    total: quotation?.total || 0,
    notes: quotation?.notes || '',
    payment_terms: quotation?.payment_terms || ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.customer_name.trim()) {
      newErrors.customer_name = 'Cliente é obrigatório';
    }

    if (!formData.total || formData.total <= 0) {
      newErrors.total = 'Total deve ser maior que zero';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        ...quotation,
        ...formData
      });
      onOpenChange(false);
      setFormData({
        customer_id: '',
        customer_name: '',
        total: 0,
        notes: '',
        payment_terms: ''
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Editar Orçamento' : 'Novo Orçamento'}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Atualize os dados do orçamento'
              : 'Crie um novo orçamento de madeira'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Customer Selection */}
          <div className="space-y-2">
            <Label htmlFor="customer">Cliente *</Label>
            <Select
              value={formData.customer_id}
              onValueChange={(value) => {
                const customer = customers.find(c => c.id === value);
                setFormData({
                  ...formData,
                  customer_id: value,
                  customer_name: customer?.name || ''
                });
                setErrors({ ...errors, customer_name: '' });
              }}
            >
              <SelectTrigger id="customer">
                <SelectValue placeholder="Selecione um cliente" />
              </SelectTrigger>
              <SelectContent>
                {customers.map((customer) => (
                  <SelectItem key={customer.id} value={customer.id}>
                    {customer.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.customer_name && (
              <p className="text-sm text-red-600">{errors.customer_name}</p>
            )}
          </div>

          {/* Total */}
          <div className="space-y-2">
            <Label htmlFor="total">Valor Total (R$) *</Label>
            <Input
              id="total"
              type="number"
              step="0.01"
              value={formData.total}
              onChange={(e) => {
                setFormData({
                  ...formData,
                  total: parseFloat(e.target.value) || 0
                });
                setErrors({ ...errors, total: '' });
              }}
              placeholder="0.00"
              disabled={isSubmitting || isLoading}
            />
            {errors.total && (
              <p className="text-sm text-red-600">{errors.total}</p>
            )}
          </div>

          {/* Payment Terms */}
          <div className="space-y-2">
            <Label htmlFor="payment_terms">Condições de Pagamento</Label>
            <Input
              id="payment_terms"
              value={formData.payment_terms || ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  payment_terms: e.target.value
                })
              }
              placeholder="Ex: À vista, 30 dias, etc"
              disabled={isSubmitting || isLoading}
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Observações</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  notes: e.target.value
                })
              }
              placeholder="Adicione notas ou observações adicionais"
              rows={4}
              disabled={isSubmitting || isLoading}
            />
          </div>

          {/* Summary Card */}
          <Card className="bg-muted">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Resumo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Cliente:</span>
                <span className="font-medium">
                  {formData.customer_name || '-'}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Valor Total:</span>
                <span className="font-bold text-primary">
                  R$ {formData.total.toFixed(2)}
                </span>
              </div>
            </CardContent>
          </Card>
        </form>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting || isLoading}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            onClick={handleSubmit}
            disabled={isSubmitting || isLoading}
            className="gap-2"
          >
            {isSubmitting || isLoading ? (
              <>
                <Loader className="h-4 w-4 animate-spin" />
                {isEditing ? 'Atualizando...' : 'Criando...'}
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                {isEditing ? 'Atualizar' : 'Criar Orçamento'}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
