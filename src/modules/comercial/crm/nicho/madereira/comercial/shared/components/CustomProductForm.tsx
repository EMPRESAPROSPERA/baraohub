import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Checkbox } from "@/core/ui/library/checkbox";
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
            <div>
              <Label>Tipo de Item *</Label>
              <Input
                placeholder="Ex: Tábua, Viga, Móvel..."
                value={formData.furniture_type}
                onChange={(e) => setFormData({ ...formData, furniture_type: e.target.value })}
              />
            </div>
            <div>
              <Label>Essência</Label>
              <Input
                placeholder="Ex: Pinus, Cedro..."
                value={formData.essence}
                onChange={(e) => setFormData({ ...formData, essence: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label>Altura (m)</Label>
              <Input
                placeholder="Ex: 0.05"
                value={formData.height}
                onChange={(e) => setFormData({ ...formData, height: e.target.value })}
              />
            </div>
            <div>
              <Label>Largura (m)</Label>
              <Input
                placeholder="Ex: 0.15"
                value={formData.width}
                onChange={(e) => setFormData({ ...formData, width: e.target.value })}
              />
            </div>
            <div>
              <Label>Comprimento (m)</Label>
              <Input
                placeholder="Ex: 3.00"
                value={formData.length}
                onChange={(e) => setFormData({ ...formData, length: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Acabamento</Label>
              <Input
                placeholder="Ex: MDF Branco, Madeira Natural"
                value={formData.finish}
                onChange={(e) => setFormData({ ...formData, finish: e.target.value })}
              />
            </div>
            <div>
              <Label>Número de Portas/Gavetas</Label>
              <Input
                type="number"
                min="0"
                value={formData.doors}
                onChange={(e) => setFormData({ ...formData, doors: parseInt(e.target.value) || 0 })}
              />
            </div>
          </div>

          <div>
            <Label>Acessórios</Label>
            <Input
              placeholder="Ex: Puxadores cromados, dobradiças com amortecedor"
              value={formData.accessories}
              onChange={(e) => setFormData({ ...formData, accessories: e.target.value })}
            />
          </div>

          <div>
            <Label>Descrição Adicional</Label>
            <Textarea
              placeholder="Detalhes extras, observações, especificações técnicas..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
            />
          </div>

          <div className="border-t pt-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>Preço Unitário *</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.unit_price || ''}
                  onChange={(e) => setFormData({ ...formData, unit_price: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div>
                <Label>Quantidade *</Label>
                <Input
                  type="number"
                  min="1"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 1 })}
                />
              </div>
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
