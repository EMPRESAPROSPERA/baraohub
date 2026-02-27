import { useState, useEffect } from 'react';
import { Product } from '../hooks/useProductDetail';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Textarea } from '@/core/ui/library/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Checkbox } from '@/core/ui/library/checkbox';
import { Loader2 } from 'lucide-react';

interface ProductEditFormProps {
  product: Product;
  onSave: (updates: Partial<Product>) => Promise<void>;
  onCancel: () => void;
  isSaving?: boolean;
}

export function ProductEditForm({
  product,
  onSave,
  onCancel,
  isSaving = false,
}: ProductEditFormProps) {
  const [formData, setFormData] = useState<Partial<Product>>(product);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [hasChanges, setHasChanges] = useState(false);

  // Track changes
  useEffect(() => {
    const changed = JSON.stringify(formData) !== JSON.stringify(product);
    setHasChanges(changed);
  }, [formData, product]);

  const handleChange = (field: string, value: unknown) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors(prev => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name || formData.name.toString().trim() === '') {
      newErrors.name = 'Nome é obrigatório';
    }

    if (!formData.sku || formData.sku.toString().trim() === '') {
      newErrors.sku = 'SKU é obrigatório';
    }

    if (formData.price === undefined || formData.price === null || formData.price === '') {
      newErrors.price = 'Preço de venda é obrigatório';
    } else if (Number(formData.price) < 0) {
      newErrors.price = 'Preço não pode ser negativo';
    }

    if (formData.cost_price === undefined || formData.cost_price === null || formData.cost_price === '') {
      newErrors.cost_price = 'Preço de custo é obrigatório';
    } else if (Number(formData.cost_price) < 0) {
      newErrors.cost_price = 'Preço não pode ser negativo';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      await onSave(formData);
    } catch (err) {
      console.error('Error saving product:', err);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Basic Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informações Básicas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Nome *</label>
              <Input
                value={formData.name || ''}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="Nome do produto"
                disabled={isSaving}
                className={errors.name ? 'border-destructive' : ''}
              />
              {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">SKU *</label>
              <Input
                value={formData.sku || ''}
                onChange={(e) => handleChange('sku', e.target.value)}
                placeholder="SKU"
                disabled={isSaving}
                className={errors.sku ? 'border-destructive' : ''}
              />
              {errors.sku && <p className="text-xs text-destructive">{errors.sku}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Descrição</label>
            <Textarea
              value={formData.description || ''}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Descrição do produto"
              disabled={isSaving}
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      {/* Pricing Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Preços</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Preço de Venda (R$) *</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={formData.price || ''}
                onChange={(e) => handleChange('price', parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                disabled={isSaving}
                className={errors.price ? 'border-destructive' : ''}
              />
              {errors.price && <p className="text-xs text-destructive">{errors.price}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Preço de Custo (R$) *</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={formData.cost_price || ''}
                onChange={(e) => handleChange('cost_price', parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                disabled={isSaving}
                className={errors.cost_price ? 'border-destructive' : ''}
              />
              {errors.cost_price && <p className="text-xs text-destructive">{errors.cost_price}</p>}
            </div>

            {formData.sale_price !== undefined && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Preço de Liquidação (R$)</label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.sale_price || ''}
                  onChange={(e) => handleChange('sale_price', parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                  disabled={isSaving}
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stock Card */}
      {formData.min_stock !== undefined && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Estoque</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Estoque Mínimo</label>
              <Input
                type="number"
                step="1"
                min="0"
                value={formData.min_stock || ''}
                onChange={(e) => handleChange('min_stock', parseInt(e.target.value) || 0)}
                placeholder="0"
                disabled={isSaving}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Status Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <Checkbox
              id="is_active"
              checked={formData.is_active || false}
              onCheckedChange={(checked) => handleChange('is_active', checked === true)}
              disabled={isSaving}
            />
            <label
              htmlFor="is_active"
              className="text-sm font-medium cursor-pointer"
            >
              Produto Ativo
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex gap-2 justify-end pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSaving}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={isSaving || !hasChanges}
          className="gap-2"
        >
          {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
          {isSaving ? 'Salvando...' : 'Salvar'}
        </Button>
      </div>

      {/* Unsaved Changes Warning */}
      {hasChanges && !isSaving && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          ⚠️ Você tem mudanças não salvas
        </p>
      )}
    </form>
  );
}
