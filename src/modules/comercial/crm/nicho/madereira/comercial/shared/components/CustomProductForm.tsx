import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Label } from "@/core/ui/library/label";
import { FormInput } from "@/core/ui/forms/components";
import { Wrench, Package } from "lucide-react";
import { formatCurrency } from "@/modules/plataforma/home/_base/utils/formatters";

interface CustomProductFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreateProduct: (product: CustomProductData) => void;
}

export interface CustomProductData {
  furniture_type: string;
  dimensions: string;
  essence?: string;
  height?: string;
  width?: string;
  length?: string;
  finish?: string;
  doors?: number;
  accessories?: string;
  unit_price: number;
  quantity: number;
  total: number;
  convert_to_stock: boolean;
  is_custom?: boolean;
}

export const CustomProductForm = ({ open, onOpenChange, onCreateProduct }: CustomProductFormProps) => {
  const [formData, setFormData] = useState({
    furniture_type: '',
    dimensions: '',
    essence: '',
    height: '',
    width: '',
    length: '',
    finish: '',
    doors: 0,
    accessories: '',
    description: '',
    unit_price: 0,
    quantity: 1,
    convert_to_stock: false
  });

  const handleSubmit = () => {
    if (!formData.furniture_type || formData.unit_price <= 0) {
      return;
    }

    onCreateProduct({
      ...formData,
      // Auto-construct dimensions string for display if empty
      dimensions: formData.dimensions || `${formData.height || '?'}x${formData.width || '?'}x${formData.length || '?'}`,
      is_custom: true,
      total: formData.unit_price * formData.quantity
    });

    // Reset form
    setFormData({
      furniture_type: '',
      dimensions: '',
      essence: '',
      height: '',
      width: '',
      length: '',
      finish: '',
      doors: 0,
      accessories: '',
      description: '',
      unit_price: 0,
      quantity: 1,
      convert_to_stock: false
    });
    onOpenChange(false);
  };

  const total = formData.unit_price * formData.quantity;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wrench className="h-5 w-5 text-blue-600" />
            Produto a Fabricar - Sob Medida
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormInput
              label="Tipo de Item"
              required
              placeholder="Ex: Tábua, Viga, Móvel..."
              value={formData.furniture_type}
              onChange={(v) => setFormData({ ...formData, furniture_type: v as string })}
            />
            <FormInput
              label="Essência"
              placeholder="Ex: Pinus, Cedro..."
              value={formData.essence}
              onChange={(v) => setFormData({ ...formData, essence: v as string })}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <FormInput
              label="Altura (m)"
              type="number"
              placeholder="Ex: 0.05"
              value={formData.height}
              onChange={(v) => setFormData({ ...formData, height: v as string })}
            />
            <FormInput
              label="Largura (m)"
              type="number"
              placeholder="Ex: 0.15"
              value={formData.width}
              onChange={(v) => setFormData({ ...formData, width: v as string })}
            />
            <FormInput
              label="Comprimento (m)"
              type="number"
              placeholder="Ex: 3.00"
              value={formData.length}
              onChange={(v) => setFormData({ ...formData, length: v as string })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormInput
              label="Acabamento"
              placeholder="Ex: MDF Branco, Madeira Natural"
              value={formData.finish}
              onChange={(v) => setFormData({ ...formData, finish: v as string })}
            />
            <FormInput
              label="Número de Portas/Gavetas"
              type="number"
              value={formData.doors}
              onChange={(v) => setFormData({ ...formData, doors: parseInt(v as string) || 0 })}
            />
          </div>

          <FormInput
            label="Acessórios"
            placeholder="Ex: Puxadores cromados, dobradiças com amortecedor"
            value={formData.accessories}
            onChange={(v) => setFormData({ ...formData, accessories: v as string })}
          />

          <FormInput
            label="Descrição Adicional"
            type="textarea"
            placeholder="Detalhes extras, observações, especificações técnicas..."
            value={formData.description}
            onChange={(v) => setFormData({ ...formData, description: v as string })}
            rows={3}
          />

          <div className="border-t pt-4">
            <div className="grid grid-cols-3 gap-4">
              <FormInput
                label="Preço Unitário"
                type="number"
                required
                placeholder="0.00"
                value={formData.unit_price || ''}
                onChange={(v) => setFormData({ ...formData, unit_price: parseFloat(v as string) || 0 })}
              />
              <FormInput
                label="Quantidade"
                type="number"
                required
                value={formData.quantity}
                onChange={(v) => setFormData({ ...formData, quantity: parseInt(v as string) || 1 })}
              />
              <div>
                <Label>Total</Label>
                <div className="font-bold text-xl text-blue-600 dark:text-blue-400 pt-2">
                  {formatCurrency(total)}
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-2 mt-4 p-3 rounded-lg border border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/30">
              <Checkbox
                id="convert_to_stock"
                checked={formData.convert_to_stock}
                onCheckedChange={(checked) => setFormData({ ...formData, convert_to_stock: checked as boolean })}
              />
              <div className="flex-1">
                <Label
                  htmlFor="convert_to_stock"
                  className="text-sm font-medium leading-none cursor-pointer flex items-center gap-2"
                >
                  <Package className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <span>Converter para Estoque após conclusão</span>
                </Label>
                <p className="text-xs text-muted-foreground mt-1">
                  Este produto será cadastrado automaticamente no estoque quando a fabricação for concluída
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
              Cancelar
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!formData.furniture_type || formData.unit_price <= 0}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              Adicionar ao Orçamento
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
