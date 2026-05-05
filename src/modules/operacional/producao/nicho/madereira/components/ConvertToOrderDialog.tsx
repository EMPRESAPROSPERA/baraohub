/**
 * ConvertToOrderDialog (Móveis)
 *
 * Aberto após criar uma OS via RPC `generate_production_order_v2_from_quote`.
 * Permite ao vendedor:
 *  - ver os produtos da OS (mod_production.order_items via vw_mod_production_order_items)
 *  - escolher templates de etapas (production_step_templates) para cada produto
 *  - atribuir um funcionário (vw_mod_rh_funcionarios) a cada etapa
 *  - gravar tudo em batch em vw_mod_production_order_steps
 */

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Label } from "@/core/ui/library/label";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Card } from "@/core/ui/library/card";
import { Loader2, Package } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useToast } from "@/core/ui/hooks/useToast";

interface ConvertToOrderDialogProps {
  productionOrderId: string | null;
  hubCompanyId: string;
  onOpenChange: (open: boolean) => void;
}

interface OrderItem {
  id: string;
  product_name: string;
  product_sku: string | null;
  quantity: number;
}

interface StepTemplate {
  id: string;
  step_name: string;
  step_description: string | null;
}

interface Employee {
  id: string;
  name: string;
}

interface StepSelection {
  templateId: string;
  step_name: string;
  assigned_to: string | null;
}

export function ConvertToOrderDialog({
  productionOrderId,
  hubCompanyId,
  onOpenChange,
}: ConvertToOrderDialogProps) {
  const open = !!productionOrderId;
  const { toast } = useToast();
  const [items, setItems] = useState<OrderItem[]>([]);
  const [templates, setTemplates] = useState<StepTemplate[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  // selectionByItem[itemId] = StepSelection[]
  const [selectionByItem, setSelectionByItem] = useState<Record<string, StepSelection[]>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !productionOrderId) return;
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const [itemsRes, tplRes, empRes] = await Promise.all([
          supabase
            .from(TABLES.PRODUCTION_ORDER_ITEMS)
            .select("id, product_name, product_sku, quantity")
            .eq("production_order_id", productionOrderId),
          Promise.resolve({ 
            data: [
              { id: '1', step_name: 'Corte', step_description: 'Corte primário das peças' },
              { id: '2', step_name: 'Montagem', step_description: 'Montagem estrutural' },
              { id: '3', step_name: 'Lixamento', step_description: 'Lixamento e preparação' },
              { id: '4', step_name: 'Pintura/Verniz', step_description: 'Acabamento final' },
              { id: '5', step_name: 'Qualidade', step_description: 'Inspeção final' }
            ], 
            error: null 
          }),
          supabase
            .from("vw_mod_rh_funcionarios")
            .select("id, name")
            .eq("hub_company_id", hubCompanyId)
            .eq("is_archived", false)
            .order("name"),
        ]);
        if (!active) return;
        if (itemsRes.error) throw itemsRes.error;
        if (tplRes.error) throw tplRes.error;
        if (empRes.error) throw empRes.error;
        setItems((itemsRes.data || []) as OrderItem[]);
        setTemplates((tplRes.data || []) as StepTemplate[]);
        setEmployees((empRes.data || []) as Employee[]);
        // Inicializa seleção vazia por item
        const init: Record<string, StepSelection[]> = {};
        (itemsRes.data || []).forEach((it: OrderItem) => { init[it.id] = []; });
        setSelectionByItem(init);
      } catch (err) {
        toast({
          title: "Erro ao carregar dados",
          description: (err as Error).message,
          variant: "destructive",
        });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [open, productionOrderId, hubCompanyId, toast]);

  const toggleStep = (itemId: string, tpl: StepTemplate) => {
    setSelectionByItem((prev) => {
      const list = prev[itemId] || [];
      const exists = list.find((s) => s.templateId === tpl.id);
      const next = exists
        ? list.filter((s) => s.templateId !== tpl.id)
        : [...list, { templateId: tpl.id, step_name: tpl.step_name, assigned_to: null }];
      return { ...prev, [itemId]: next };
    });
  };

  const setAssignee = (itemId: string, templateId: string, employeeId: string | null) => {
    setSelectionByItem((prev) => ({
      ...prev,
      [itemId]: (prev[itemId] || []).map((s) =>
        s.templateId === templateId ? { ...s, assigned_to: employeeId } : s
      ),
    }));
  };

  const handleSave = async () => {
    if (!productionOrderId) return;
    const rows: Array<Record<string, unknown>> = [];
    items.forEach((item) => {
      (selectionByItem[item.id] || []).forEach((sel, idx) => {
        rows.push({
          production_order_id: productionOrderId,
          order_item_id: item.id,
          step_name: sel.step_name,
          assigned_to: sel.assigned_to,
          step_order: idx + 1,
          is_completed: false,
          hub_company_id: hubCompanyId,
        });
      });
    });

    if (rows.length === 0) {
      toast({
        title: "Nenhuma etapa selecionada",
        description: "Selecione ao menos uma etapa antes de confirmar.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from(TABLES.PRODUCTION_ORDER_STEPS)
        .insert(rows);
      if (error) throw error;
      toast({
        title: "Etapas configuradas",
        description: `${rows.length} etapa(s) atribuída(s) com sucesso.`,
      });
      onOpenChange(false);
    } catch (err) {
      toast({
        title: "Erro ao salvar etapas",
        description: (err as Error).message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Configurar etapas e responsáveis</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4">
            {items.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum produto na OS.</p>
            )}
            {items.map((item) => (
              <Card key={item.id} className="p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary" />
                  <span className="font-semibold">{item.product_name}</span>
                  <span className="text-xs text-muted-foreground">
                    {item.product_sku ? `SKU: ${item.product_sku}` : ""} · Qtd: {item.quantity}
                  </span>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs uppercase text-muted-foreground">
                    Etapas de acabamento
                  </Label>
                  {templates.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      Nenhum template cadastrado. Cadastre etapas em Produção &gt; Templates.
                    </p>
                  )}
                  {templates.map((tpl) => {
                    const selected = (selectionByItem[item.id] || []).find(
                      (s) => s.templateId === tpl.id
                    );
                    return (
                      <div
                        key={tpl.id}
                        className="flex items-center gap-3 p-2 rounded border border-border"
                      >
                        <Checkbox
                          checked={!!selected}
                          onCheckedChange={() => toggleStep(item.id, tpl)}
                        />
                        <div className="flex-1">
                          <p className="text-sm font-medium">{tpl.step_name}</p>
                          {tpl.step_description && (
                            <p className="text-xs text-muted-foreground">{tpl.step_description}</p>
                          )}
                        </div>
                        {selected && (
                          <Select
                            value={selected.assigned_to || ""}
                            onValueChange={(v) =>
                              setAssignee(item.id, tpl.id, v || null)
                            }
                          >
                            <SelectTrigger className="w-[200px]">
                              <SelectValue placeholder="Responsável" />
                            </SelectTrigger>
                            <SelectContent>
                              {employees.map((e) => (
                                <SelectItem key={e.id} value={e.id}>
                                  {e.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Pular por agora
          </Button>
          <Button onClick={handleSave} disabled={saving || loading}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Confirmar etapas
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
