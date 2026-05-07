import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Button } from "@/core/ui/library/button";
import { Textarea } from "@/core/ui/library/textarea";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Loader2, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

interface CustomProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hubCompanyId: string;
  onCreated: (item: {
    productId: string;
    productName: string;
    code: string;
    unit: string;
    quantity: number;
    price: number;
    total: number;
    width?: number;
    height?: number;
    length?: number;
    description_manual?: string;
    furniture_finish?: string;
    is_custom_manual?: boolean;
  }) => void;
}

interface StepTemplate {
  id: string;
  step_name: string;
}

export function CustomProductDialog({ open, onOpenChange, hubCompanyId, onCreated }: CustomProductDialogProps) {
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("un");
  const [width, setWidth] = useState<string>("");
  const [height, setHeight] = useState<string>("");
  const [length, setLength] = useState<string>("");
  const [finish, setFinish] = useState("");
  const [price, setPrice] = useState<string>("");
  const [quantity, setQuantity] = useState<string>("1");
  const [selectedSteps, setSelectedSteps] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  // Reset on open
  useEffect(() => {
    if (open) {
      setName("");
      setUnit("un");
      setWidth("");
      setHeight("");
      setLength("");
      setFinish("");
      setPrice("");
      setQuantity("1");
      setSelectedSteps([]);
    }
  }, [open]);

  const { data: stepTemplates = [] } = useQuery({
    queryKey: ["step-templates", hubCompanyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vw_mod_production_step_templates" as never)
        .select("id, step_name")
        .eq("hub_company_id", hubCompanyId);
      if (error) {
        console.warn("[CustomProductDialog] Falha ao carregar etapas:", error.message);
        return [] as StepTemplate[];
      }
      return (data || []) as StepTemplate[];
    },
    enabled: !!hubCompanyId && open,
  });

  const toggleStep = (id: string) => {
    setSelectedSteps((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const generateSku = () => {
    const rnd = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `SOB-${rnd}`;
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Informe o nome do produto");
      return;
    }
    const priceNum = Number(price);
    const qtyNum = Number(quantity) || 1;
    if (!priceNum || priceNum <= 0) {
      toast.error("Informe o preço de venda");
      return;
    }
    if (!hubCompanyId) {
      toast.error("Empresa não definida");
      return;
    }

    setSaving(true);
    try {
      const sku = generateSku();
      const payload: Record<string, unknown> = {
        hub_company_id: hubCompanyId,
        sku,
        name: name.trim(),
        description: finish.trim() || null,
        commercial_unit: unit,
        uom_code: unit,
        sale_price: priceNum,
        inventory_type: "sob_encomenda",
        is_active: true,
        status: "published",
        is_finished_product: true,
        width: width ? Number(width) : null,
        height: height ? Number(height) : null,
        length: length ? Number(length) : null,
        default_step_template_ids: selectedSteps.length > 0 ? selectedSteps : null,
      };

      const { data, error } = await supabase
        .schema("mod_stock" as never)
        .from("catalog_items" as never)
        .insert(payload as never)
        .select("id, sku, name")
        .single();

      if (error) throw error;
      const created = data as { id: string; sku: string; name: string };

      onCreated({
        productId: created.id,
        productName: created.name,
        code: created.sku,
        unit,
        quantity: qtyNum,
        price: priceNum,
        total: qtyNum * priceNum,
        width: width ? Number(width) : undefined,
        height: height ? Number(height) : undefined,
        length: length ? Number(length) : undefined,
        description_manual: finish.trim() || undefined,
        furniture_finish: finish.trim() || undefined,
        is_custom_manual: true,
      });

      toast.success("Produto sob encomenda cadastrado", {
        description: `SKU: ${created.sku}`,
      });
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao cadastrar";
      toast.error("Falha ao cadastrar produto", { description: msg });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Item Personalizado (Sob Encomenda)
          </DialogTitle>
          <DialogDescription>
            Cadastra o item no catálogo como "sob encomenda". Após aprovado, alimenta produção e estoque automaticamente.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
          <div className="space-y-2">
            <Label>Nome do produto *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Mesa de jantar 8 lugares sob medida" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Unidade</Label>
              <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="un, m, m2, m3..." />
            </div>
            <div className="space-y-2">
              <Label>Preço de venda (R$) *</Label>
              <Input type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label>Largura (cm)</Label>
              <Input type="number" step="0.1" value={width} onChange={(e) => setWidth(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Altura (cm)</Label>
              <Input type="number" step="0.1" value={height} onChange={(e) => setHeight(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Comprimento (cm)</Label>
              <Input type="number" step="0.1" value={length} onChange={(e) => setLength(e.target.value)} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Acabamento / Detalhes</Label>
            <Textarea
              value={finish}
              onChange={(e) => setFinish(e.target.value)}
              placeholder="Ex: Verniz fosco, MDF 18mm, ferragens cromadas..."
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label>Quantidade no orçamento</Label>
            <Input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </div>

          <div className="space-y-2 border-t pt-3">
            <Label className="text-sm font-semibold">Etapas de produção previstas</Label>
            <p className="text-xs text-muted-foreground">
              Selecione as etapas que já vêm pré-marcadas quando este item virar Ordem de Serviço.
            </p>
            <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-2 border rounded bg-muted/30">
              {stepTemplates.length === 0 && (
                <span className="text-xs text-muted-foreground col-span-2">Nenhuma etapa cadastrada</span>
              )}
              {stepTemplates.map((s) => (
                <label key={s.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-muted/50 p-1 rounded">
                  <Checkbox checked={selectedSteps.includes(s.id)} onCheckedChange={() => toggleStep(s.id)} />
                  <span>{s.step_name}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Cadastrar e adicionar ao orçamento
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
