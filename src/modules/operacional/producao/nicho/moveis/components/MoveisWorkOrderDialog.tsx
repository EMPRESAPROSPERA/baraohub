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
import { Input } from "@/core/ui/library/input";
import { Loader2, Play, Printer, CheckCircle2, ShieldCheck } from "lucide-react";
import {
  MoveisProductionOrder,
  parseItemDescription,
  shortOsNumber,
  useMoveisOrderItems,
  useMoveisOrderSteps,
} from "../hooks/useMoveisProductionOrders";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  order: MoveisProductionOrder;
  onRefresh: () => void;
}

function formatDate(d: string | null) {
  if (!d) return "—";
  try { return new Date(d).toLocaleDateString("pt-BR"); } catch { return "—"; }
}

export function MoveisWorkOrderDialog({ open, onOpenChange, order, onRefresh }: Props) {
  const qc = useQueryClient();
  const { data: steps = [], isLoading: loadingSteps } = useMoveisOrderSteps(open ? order.id : undefined);
  const { data: items = [], isLoading: loadingItems } = useMoveisOrderItems(open ? order.id : undefined);
  const [responsibleDraft, setResponsibleDraft] = useState<Record<string, string>>({});
  const [obsDraft, setObsDraft] = useState<Record<string, string>>({});

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ["moveis-order-steps", order.id] });
    qc.invalidateQueries({ queryKey: ["moveis-production-orders"] });
    onRefresh();
  };

  const handleStartStep = async (stepId: string, currentAssigned: string | null) => {
    const responsible = responsibleDraft[stepId] ?? currentAssigned ?? "";
    if (!responsible.trim()) {
      toast.error("Defina um responsável antes de iniciar esta etapa.");
      return;
    }
    const { error } = await supabase
      .from("mod_production_order_steps" as any)
      .update({ assigned_to: null, executor_observation: `INICIADO por ${responsible} em ${new Date().toLocaleString("pt-BR")}` })
      .eq("id", stepId);
    // assigned_to é uuid; aqui guardamos o nome em executor_observation para evitar lookup obrigatório
    if (error) {
      toast.error("Erro ao iniciar etapa", { description: error.message });
      return;
    }
    toast.success("Etapa iniciada");
    refreshAll();
  };

  const handleCompleteStep = async (stepId: string) => {
    const obs = obsDraft[stepId] ?? "";
    const { error } = await supabase
      .from("mod_production_order_steps" as any)
      .update({
        is_completed: true,
        completed_at: new Date().toISOString(),
        executor_observation: obs || null,
      })
      .eq("id", stepId);
    if (error) {
      toast.error("Erro ao concluir etapa", { description: error.message });
      return;
    }
    toast.success("Etapa concluída");
    refreshAll();
  };

  const desc = parseItemDescription(order.item_description_raw);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-blue-900">Ordem de Serviço — {shortOsNumber(order.id)}</DialogTitle>
          <DialogDescription>Pedido {order.quote_number ?? "—"}</DialogDescription>
        </DialogHeader>

        {/* Cabeçalho */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 p-4 bg-blue-50 rounded-lg border border-blue-100 text-sm">
          <div><span className="text-slate-500 block text-xs">Cliente</span><span className="font-semibold">{order.customer_name ?? "—"}</span></div>
          <div><span className="text-slate-500 block text-xs">Telefone</span><span className="font-semibold">{order.customer_phone ?? "—"}</span></div>
          <div><span className="text-slate-500 block text-xs">Previsão</span><span className="font-semibold">{formatDate(order.expected_finish_date)}</span></div>
          <div className="md:col-span-2"><span className="text-slate-500 block text-xs">Endereço</span><span className="font-semibold">{order.customer_full_address ?? "—"}</span></div>
          <div><span className="text-slate-500 block text-xs">Status</span><Badge variant="outline" className="font-semibold">{order.status}</Badge></div>
        </div>

        {/* Itens */}
        <section className="mt-4">
          <h3 className="text-sm font-semibold text-slate-800 mb-2">Itens da Ordem</h3>
          {loadingItems ? (
            <div className="text-sm text-slate-500"><Loader2 className="h-4 w-4 inline animate-spin mr-1" />Carregando…</div>
          ) : items.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhum item.</p>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="text-left px-3 py-2">Código</th>
                    <th className="text-left px-3 py-2">Descrição</th>
                    <th className="text-left px-3 py-2">Acabamento</th>
                    <th className="text-left px-3 py-2">Medida</th>
                    <th className="text-right px-3 py-2">Qtd</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => {
                    const d = parseItemDescription(it.description);
                    return (
                      <tr key={it.id} className="border-t">
                        <td className="px-3 py-2 font-mono text-xs">{it.product_sku ?? "—"}</td>
                        <td className="px-3 py-2 font-medium">{it.product_name}</td>
                        <td className="px-3 py-2">{d.finish ?? "—"}</td>
                        <td className="px-3 py-2">{d.measurement ?? "—"}</td>
                        <td className="px-3 py-2 text-right">{it.quantity}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Etapas */}
        <section className="mt-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-2">Etapas de Produção</h3>
          {loadingSteps ? (
            <div className="text-sm text-slate-500"><Loader2 className="h-4 w-4 inline animate-spin mr-1" />Carregando…</div>
          ) : steps.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhuma etapa cadastrada.</p>
          ) : (
            <div className="space-y-2">
              {steps.map((s) => {
                const started = !!s.executor_observation?.startsWith("INICIADO");
                const done = s.is_completed;
                return (
                  <div key={s.id} className={`border rounded-lg p-3 ${done ? "bg-emerald-50 border-emerald-200" : started ? "bg-blue-50 border-blue-200" : "bg-white"}`}>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-slate-500">#{s.step_order}</span>
                        <span className="font-semibold">{s.step_name}</span>
                        {done && <Badge variant="outline" className="bg-emerald-100 text-emerald-700 border-emerald-300"><CheckCircle2 className="h-3 w-3 mr-1" />Concluída</Badge>}
                        {started && !done && <Badge variant="outline" className="bg-blue-100 text-blue-700 border-blue-300">Em andamento</Badge>}
                      </div>
                      {done && s.completed_at && (
                        <span className="text-xs text-slate-500">{new Date(s.completed_at).toLocaleString("pt-BR")}</span>
                      )}
                    </div>
                    {!done && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <Input
                          placeholder="Responsável (nome)"
                          value={responsibleDraft[s.id] ?? ""}
                          onChange={(e) => setResponsibleDraft((p) => ({ ...p, [s.id]: e.target.value }))}
                        />
                        <Textarea
                          placeholder="Observações"
                          rows={1}
                          value={obsDraft[s.id] ?? ""}
                          onChange={(e) => setObsDraft((p) => ({ ...p, [s.id]: e.target.value }))}
                        />
                        <div className="md:col-span-2 flex gap-2 justify-end">
                          {!started && (
                            <Button size="sm" variant="outline" onClick={() => handleStartStep(s.id, s.assigned_to)}>
                              <Play className="h-3.5 w-3.5 mr-1" /> Iniciar
                            </Button>
                          )}
                          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => handleCompleteStep(s.id)}>
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Concluir
                          </Button>
                        </div>
                      </div>
                    )}
                    {done && s.executor_observation && (
                      <p className="text-xs text-slate-600 mt-1">{s.executor_observation}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Ações */}
        <div className="flex justify-end gap-2 pt-4 border-t mt-4">
          <Button variant="outline" onClick={() => window.open(`/producao/os/${order.id}/print`, "_blank")}>
            <Printer className="h-4 w-4 mr-1.5" /> Imprimir OS
          </Button>
          <Button
            className="bg-amber-600 hover:bg-amber-700 text-white"
            onClick={async () => {
              const { error } = await supabase
                .from("mod_production_orders" as any)
                .update({ status: "quality_check" })
                .eq("id", order.id);
              if (error) { toast.error("Erro", { description: error.message }); return; }
              toast.success("Enviado para Qualidade");
              refreshAll();
              onOpenChange(false);
            }}
          >
            <ShieldCheck className="h-4 w-4 mr-1.5" /> Enviar para Qualidade
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
