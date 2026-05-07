import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Textarea } from "@/core/ui/library/textarea";
import { Loader2, Printer, CheckCircle2, ShieldCheck, Plus } from "lucide-react";
import {
  MoveisProductionOrder,
  parseItemDescription,
  shortOsNumber,
  useMoveisOrderItems,
  useMoveisOrderStepsByItem,
  MoveisOrderItem,
} from "../hooks/useMoveisProductionOrders";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  order: MoveisProductionOrder;
  selectedItemId?: string;
  onRefresh: () => void;
}

function formatDate(d: string | null) {
  if (!d) return "—";
  try { return new Date(d).toLocaleDateString("pt-BR"); } catch { return "—"; }
}

function ItemStepsBlock({ item, order, onAnyChange }: { item: MoveisOrderItem; order: MoveisProductionOrder; onAnyChange: () => void }) {
  const qc = useQueryClient();
  const { data: steps = [], isLoading } = useMoveisOrderStepsByItem(item.id);
  const [obsDraft, setObsDraft] = useState<Record<string, string>>({});
  const [newStepName, setNewStepName] = useState("");

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["moveis-order-steps-item", item.id] });
    qc.invalidateQueries({ queryKey: ["moveis-order-items", order.id] });
    onAnyChange();
  };

  const handleSaveObs = async (stepId: string) => {
    const obs = obsDraft[stepId] ?? "";
    const stepsRes = await supabase.from("order_steps").update({ executor_observation: obs }).eq("id", stepId);
    if (stepsRes.error) {
      const { error: stepsErr2 } = await supabase.schema("mod_production").from("order_steps").update({ executor_observation: obs }).eq("id", stepId);
      if (stepsErr2) {
        toast.error("Erro ao salvar observação", { description: stepsErr2.message });
        return;
      }
    }
    toast.success("Observação salva");
    refresh();
  };

  const handleComplete = async (stepId: string) => {
    const obs = obsDraft[stepId];
    const payload: any = {
      is_completed: true,
      completed_at: new Date().toISOString(),
    };
    if (obs !== undefined) payload.executor_observation = obs;
    const stepsRes = await supabase.from("order_steps").update(payload).eq("id", stepId);
    if (stepsRes.error) {
      const { error: stepsErr2 } = await supabase.schema("mod_production").from("order_steps").update(payload).eq("id", stepId);
      if (stepsErr2) {
        toast.error("Erro ao concluir etapa", { description: stepsErr2.message });
        return;
      }
    }

    // Verifica se todas as 7 produtivas (1..7) terminaram → item para "qualidade" ou "concluido"
    const updatedSteps = steps.map((s) => s.id === stepId ? { ...s, is_completed: true } : s);
    const productiveDone = updatedSteps.filter(s => s.step_order < 8 && s.is_completed).length;
    const qualityDone = updatedSteps.find(s => s.step_order === 8)?.is_completed;
    let nextStatus: string | null = null;
    if (qualityDone) nextStatus = "concluido";
    else if (productiveDone >= 7) nextStatus = "qualidade";
    if (nextStatus) {
      const itemsRes = await supabase.from("order_items")
        .update({ status: nextStatus, finished_at: nextStatus === "concluido" ? new Date().toISOString() : null })
        .eq("id", item.id);
      if (itemsRes.error) {
        await supabase.schema("mod_production").from("order_items")
          .update({ status: nextStatus, finished_at: nextStatus === "concluido" ? new Date().toISOString() : null })
          .eq("id", item.id);
      }
    }
    toast.success("Etapa concluída");
    refresh();
  };

  const handleAddStep = async () => {
    const name = newStepName.trim();
    if (!name) return;
    const maxOrder = Math.max(0, ...steps.map(s => s.step_order));
    const stepPayload = {
      production_order_id: order.id,
      order_item_id: item.id,
      hub_company_id: order.hub_company_id,
      step_name: name,
      step_order: maxOrder + 1,
      is_completed: false,
    };
    const addRes = await supabase.from("order_steps").insert(stepPayload);
    if (addRes.error) {
      const { error: addErr2 } = await supabase.schema("mod_production").from("order_steps").insert(stepPayload);
      if (addErr2) {
        toast.error("Erro ao adicionar etapa", { description: addErr2.message });
        return;
      }
    }
    setNewStepName("");
    toast.success("Etapa adicionada");
    refresh();
  };

  const desc = parseItemDescription(item.description);

  return (
    <div className="border rounded-lg overflow-hidden">
      <div className="bg-blue-50 px-4 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-blue-100">
        <div>
          <div className="font-semibold text-blue-900">{item.product_name}</div>
          <div className="text-xs text-slate-600 flex gap-3 flex-wrap">
            {item.product_sku && <span>SKU: {item.product_sku}</span>}
            <span>Qtd: {item.quantity}</span>
            {desc.finish && <span>Acabamento: {desc.finish}</span>}
            {desc.measurement && <span>Medida: {desc.measurement}</span>}
            {item.assigned_to_name && <span>Responsável: <b>{item.assigned_to_name}</b></span>}
          </div>
        </div>
        <Badge variant="outline" className="capitalize">{item.status ?? "aguardando"}</Badge>
      </div>

      <div className="p-3 space-y-2">
        {isLoading ? (
          <div className="text-sm text-slate-500"><Loader2 className="h-4 w-4 inline animate-spin mr-1" />Carregando etapas…</div>
        ) : steps.length === 0 ? (
          <p className="text-sm text-slate-500">Nenhuma etapa cadastrada.</p>
        ) : steps.map((s) => {
          const done = s.is_completed;
          return (
            <div key={s.id} className={`border rounded p-2.5 ${done ? "bg-emerald-50 border-emerald-200" : "bg-white"}`}>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-slate-500">#{s.step_order}</span>
                  <span className="font-semibold text-sm">{s.step_name}</span>
                  {done && <Badge variant="outline" className="bg-emerald-100 text-emerald-700 border-emerald-300 text-xs"><CheckCircle2 className="h-3 w-3 mr-1" />Concluída</Badge>}
                </div>
                {done && s.completed_at && (
                  <span className="text-xs text-slate-500">{new Date(s.completed_at).toLocaleString("pt-BR")}</span>
                )}
              </div>
              <Textarea
                placeholder="Observação desta etapa (persistente)"
                rows={2}
                className="text-sm"
                value={obsDraft[s.id] ?? s.executor_observation ?? ""}
                onChange={(e) => setObsDraft((p) => ({ ...p, [s.id]: e.target.value }))}
              />
              <div className="flex justify-end gap-2 mt-2">
                <Button size="sm" variant="outline" onClick={() => handleSaveObs(s.id)}>
                  Salvar observação
                </Button>
                {!done && (
                  <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => handleComplete(s.id)}>
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Concluir etapa
                  </Button>
                )}
              </div>
            </div>
          );
        })}

        {/* Adicionar etapa customizada */}
        <div className="flex gap-2 pt-2 border-t border-dashed">
          <input
            type="text"
            placeholder="Nova etapa para este produto…"
            className="flex-1 border rounded px-2 text-sm h-9"
            value={newStepName}
            onChange={(e) => setNewStepName(e.target.value)}
          />
          <Button size="sm" variant="outline" onClick={handleAddStep}>
            <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar etapa
          </Button>
        </div>
      </div>
    </div>
  );
}

export function MoveisWorkOrderDialog({ open, onOpenChange, order, selectedItemId, onRefresh }: Props) {
  const qc = useQueryClient();
  const { data: items = [], isLoading: loadingItems } = useMoveisOrderItems(open ? order.id : undefined);

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ["moveis-order-items", order.id] });
    qc.invalidateQueries({ queryKey: ["moveis-production-orders"] });
    onRefresh();
  };

  const filteredItems = selectedItemId ? items.filter((i) => i.id === selectedItemId) : items;

  const allItemsReady = items.length > 0 && items.every((i) => i.status === "qualidade" || i.status === "concluido");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-blue-900">Ordem de Serviço — {shortOsNumber(order.id)}</DialogTitle>
          <DialogDescription>Pedido {order.quote_number ?? "—"} — Produção por produto</DialogDescription>
        </DialogHeader>

        {/* Cabeçalho */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 p-4 bg-blue-50 rounded-lg border border-blue-100 text-sm">
          <div><span className="text-slate-500 block text-xs">Cliente</span><span className="font-semibold">{order.customer_name ?? "—"}</span></div>
          <div><span className="text-slate-500 block text-xs">Telefone</span><span className="font-semibold">{order.customer_phone ?? "—"}</span></div>
          <div><span className="text-slate-500 block text-xs">Previsão</span><span className="font-semibold">{formatDate(order.expected_finish_date)}</span></div>
          <div className="md:col-span-2"><span className="text-slate-500 block text-xs">Endereço</span><span className="font-semibold">{order.customer_full_address ?? "—"}</span></div>
          <div><span className="text-slate-500 block text-xs">Status OS</span><Badge variant="outline" className="font-semibold">{order.status}</Badge></div>
        </div>

        {/* Produtos com etapas */}
        <section className="mt-4 space-y-4">
          {loadingItems ? (
            <div className="text-sm text-slate-500"><Loader2 className="h-4 w-4 inline animate-spin mr-1" />Carregando…</div>
          ) : filteredItems.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhum produto.</p>
          ) : filteredItems.map((it) => (
            <ItemStepsBlock key={it.id} item={it} order={order} onAnyChange={refreshAll} />
          ))}
        </section>

        {/* Ações */}
        <div className="flex justify-end gap-2 pt-4 border-t mt-4">
          <Button variant="outline" onClick={() => window.open(`/producao/os/${order.id}/print`, "_blank")}>
            <Printer className="h-4 w-4 mr-1.5" /> Imprimir OS
          </Button>
          {allItemsReady && order.status !== "quality_check" && order.status !== "finalizado" && (
            <Button
              className="bg-amber-600 hover:bg-amber-700 text-white"
              onClick={async () => {
                const orderRes = await supabase.from("orders").update({ status: "quality_check" }).eq("id", order.id);
                if (orderRes.error) {
                  const { error: orderErr2 } = await supabase.schema("mod_production").from("orders").update({ status: "quality_check" }).eq("id", order.id);
                  if (orderErr2) {
                    toast.error("Erro", { description: orderErr2.message });
                    return;
                  }
                }
                toast.success("OS enviada para Qualidade");
                refreshAll();
                onOpenChange(false);
              }}
            >
              <ShieldCheck className="h-4 w-4 mr-1.5" /> Enviar OS para Qualidade
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
