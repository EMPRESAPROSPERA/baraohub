import { useState } from "react";
import { Card } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Progress } from "@/core/ui/library/progress";
import { Textarea } from "@/core/ui/library/textarea";
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  MoreVertical,
  Package,
  Play,
  Printer,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/core/ui/library/alert-dialog";
import { useUserPermissions } from "@/core/modules/users/hooks/useUserPermissions";
import { openMoveisPrintDocument } from "../utils/printDocument";
import {
  MoveisProductionOrder,
  parseItemDescription,
  shortOsNumber,
  useMoveisOrderItems,
} from "../hooks/useMoveisProductionOrders";
import { MoveisWorkOrderDialog } from "./MoveisWorkOrderDialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { QualityChecklistDialog } from "./QualityChecklistDialog";

interface Props {
  order: MoveisProductionOrder;
  onRefresh: () => void;
}

const orderStatusMap: Record<string, { label: string; cls: string; icon: any }> = {
  aguardando: { label: "Aguardando", cls: "bg-slate-100 text-slate-700 border-slate-300", icon: Clock },
  pending: { label: "Aguardando", cls: "bg-slate-100 text-slate-700 border-slate-300", icon: Clock },
  pendente: { label: "Aguardando", cls: "bg-slate-100 text-slate-700 border-slate-300", icon: Clock },
  produzindo: { label: "Em Produção", cls: "bg-blue-100 text-blue-700 border-blue-300", icon: Loader2 },
  em_andamento: { label: "Em Produção", cls: "bg-blue-100 text-blue-700 border-blue-300", icon: Loader2 },
  quality_check: { label: "Aguardando Qualidade", cls: "bg-amber-100 text-amber-800 border-amber-300", icon: ShieldCheck },
  finalizado: { label: "Finalizado", cls: "bg-emerald-100 text-emerald-700 border-emerald-300", icon: CheckCircle2 },
  cancelada: { label: "Cancelada", cls: "bg-rose-100 text-rose-700 border-rose-300", icon: XCircle },
};

const itemStatusMap: Record<string, { label: string; cls: string }> = {
  aguardando: { label: "Aguardando", cls: "bg-slate-100 text-slate-700 border-slate-300" },
  produzindo: { label: "Em Produção", cls: "bg-blue-100 text-blue-700 border-blue-300" },
  qualidade: { label: "Qualidade", cls: "bg-amber-100 text-amber-800 border-amber-300" },
  concluido: { label: "Concluído", cls: "bg-emerald-100 text-emerald-700 border-emerald-300" },
  cancelado: { label: "Cancelado", cls: "bg-rose-100 text-rose-700 border-rose-300" },
};

function formatDate(d: string | null) {
  if (!d) return "—";
  try { return new Date(d).toLocaleDateString("pt-BR"); } catch { return "—"; }
}

export function MoveisProductionCard({ order, onRefresh }: Props) {
  const qc = useQueryClient();
  const [openOS, setOpenOS] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | undefined>(undefined);
  const [respDraft, setRespDraft] = useState<Record<string, string>>({});
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const [openQuality, setOpenQuality] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [releaseMode, setReleaseMode] = useState<"all_ready" | "partial" | null>(null);
  const [releaseNote, setReleaseNote] = useState("");
  const [isReleasingDelivery, setIsReleasingDelivery] = useState(false);
  const [deliveryReleasedLocal, setDeliveryReleasedLocal] = useState(false);
  const { data: planStatus } = useQuery({
    queryKey: ["moveis-fulfillment-plan-status", order.id],
    enabled: order.status === "finalizado",
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vw_mod_supply_order_fulfillment" as never)
        .select("plan_status")
        .eq("order_id", order.id)
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return ((data as { plan_status?: string } | null)?.plan_status ?? null) as string | null;
    },
  });
  const deliveryReleased =
    deliveryReleasedLocal ||
    ["ready", "released", "partially_released"].includes(String(planStatus ?? ""));
  const [openItemMenuId, setOpenItemMenuId] = useState<string | null>(null);
  const { data: items = [], isLoading: loadingItems } = useMoveisOrderItems(order.id);

  const st = orderStatusMap[order.status] ?? orderStatusMap.aguardando;
  const Icon = st.icon;
  const dataIncompleta = !order.customer_name || !order.quote_number;

  const { data: perms } = useUserPermissions();
  const roleLower = String(perms?.role ?? "").toLowerCase();
  const canDelete =
    !!perms?.isAdmin ||
    !!perms?.isSuperAdmin ||
    roleLower === "manager" ||
    roleLower.startsWith("gerente") ||
    roleLower.startsWith("admin");
  const canReleaseDelivery = !!perms?.isAdmin || !!perms?.isSuperAdmin;

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ["moveis-order-items", order.id] });
    qc.invalidateQueries({ queryKey: ["moveis-production-orders"] });
    onRefresh();
  };

  const handleCancelOS = async () => {
    if (!cancelReason.trim()) {
      toast.error("Motivo do cancelamento é obrigatório");
      return;
    }

    setIsCancelling(true);
    try {
      const { data, error } = await supabase.rpc("cancel_moveis_production_order", {
        p_order_id: order.id,
        p_reason: cancelReason,
      });

      if (error) throw error;
      
      const res = data as any;
      if (res?.success === false) {
        toast.error("Erro ao cancelar OS", { description: res.error });
      } else {
        toast.success("OS cancelada com sucesso");
        refreshAll();
      }
    } catch (err: any) {
      toast.error("Erro técnico ao cancelar", { description: err.message });
    } finally {
      setIsCancelling(false);
      setCancelReason("");
    }
  };

  const handleArchiveOS = async () => {
    setIsArchiving(true);
    try {
      const { data, error } = await supabase.rpc("archive_moveis_production_order", {
        p_order_id: order.id,
      });

      if (error) throw error;

      const res = data as any;
      if (res?.success === false) {
        toast.error("Erro ao arquivar OS", { description: res.error });
      } else {
        toast.success("OS arquivada com sucesso");
        refreshAll();
      }
    } catch (err: any) {
      toast.error("Erro técnico ao arquivar", { description: err.message });
    } finally {
      setIsArchiving(false);
    }
  };

  const handleDeliveryRelease = async (mode: "all_ready" | "partial") => {
    const note = releaseNote.trim();
    if (mode === "partial" && !note) {
      toast.error("Informe o motivo da entrega parcial");
      return;
    }

    setReleaseMode(mode);
    setIsReleasingDelivery(true);
    try {
      const { data, error } = await supabase.rpc("request_moveis_delivery_release", {
        p_order_id: order.id,
        p_mode: mode,
        p_note: note || null,
      });

      if (error) throw error;

      const result = data as { success?: boolean; error?: string } | null;
      if (result?.success === false) {
        toast.error("Liberação não concluída", { description: result.error });
        return;
      }

      setDeliveryReleasedLocal(true);
      setReleaseMode(null);
      setReleaseNote("");
      toast.success(
        mode === "partial" ? "Entrega parcial liberada" : "Entrega liberada para agendamento",
      );
      qc.invalidateQueries({ queryKey: ["moveis-production-orders"] });
      qc.invalidateQueries({ queryKey: ["deliveries"] });
      qc.invalidateQueries({ queryKey: ["moveis-fulfillment-plan-status", order.id] });
      onRefresh();
    } catch (err: unknown) {
      const message = err instanceof Error
        ? err.message
        : typeof err === "object" && err !== null && "message" in err
          ? String(err.message ?? "")
          : "";
      toast.error("Liberação não concluída", {
        description: message || "Não foi possível liberar a entrega.",
      });
    } finally {
      setIsReleasingDelivery(false);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    const { data, error } = await supabase.rpc("cancel_moveis_order_item", {
      p_item_id: itemId
    });
    
    if (error) {
      toast.error("Erro ao remover produto", { description: error.message });
      return;
    }

    const res = data as any;
    if (res?.success === false) {
      toast.error("Erro ao remover produto", { description: res.error });
      return;
    }

    toast.success("Produto removido da produção");
    refreshAll();
  };

  const handleStartItem = async (itemId: string) => {
    const responsible = (respDraft[itemId] ?? "").trim();
    if (!responsible) {
      toast.error("Defina um responsável antes de iniciar este produto.");
      return;
    }
    
    // Using RPC to start production securely
    const { data, error } = await supabase.rpc("start_moveis_production_order", {
      p_order_id: order.id,
      p_responsible_name: responsible
    });

    if (error) {
      toast.error("Erro ao iniciar produção", { description: error.message });
      return;
    }

    const res = data as any;
    if (res?.success === false) {
      toast.error("Erro ao iniciar produção", { description: res.error });
      return;
    }
    
    toast.success("Produção iniciada");
    setSelectedItemId(itemId);
    setOpenOS(true);
    refreshAll();
  };

  const openItemDialog = (itemId: string) => {
    setSelectedItemId(itemId);
    setOpenOS(true);
  };

  const openFullOS = () => {
    setSelectedItemId(undefined);
    setOpenOS(true);
  };

  return (
    <>
      <Card className="overflow-hidden border-l-4 border-l-blue-600 shadow-sm hover:shadow-md transition-shadow">
        {/* Topo */}
        <div className="bg-gradient-to-r from-blue-50 to-white px-5 py-3 border-b border-blue-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Badge variant="outline" className={`${st.cls} font-semibold`}>
              <Icon className={`h-3.5 w-3.5 mr-1 ${order.status === "produzindo" ? "animate-spin" : ""}`} />
              {st.label}
            </Badge>
            <div className="text-sm">
              <span className="font-mono font-semibold text-blue-900">{shortOsNumber(order.id)}</span>
              <span className="text-slate-400 mx-2">•</span>
              <span className="text-slate-600">Pedido: </span>
              <span className="font-semibold text-slate-900">{order.quote_number ?? order.order_number ?? "—"}</span>
            </div>
          </div>
          <div className="text-sm text-slate-600">
            <span className="text-slate-500">Previsão: </span>
            <span className="font-semibold text-slate-900">{formatDate(order.expected_finish_date)}</span>
          </div>
        </div>

        {/* Cliente */}
        <div className="px-5 py-3 border-b border-slate-100 text-sm">
          <span className="text-slate-500">Cliente: </span>
          <span className="font-semibold text-slate-900">{order.customer_name ?? "—"}</span>
          {dataIncompleta && (
            <div className="mt-2 flex items-start gap-2 p-2 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              Dados incompletos do pedido. Revise o vínculo com o orçamento.
            </div>
          )}
        </div>

        {/* Lista de produtos */}
        <div className="px-5 py-4">
          <div className="flex items-center gap-2 mb-3">
            <Package className="h-4 w-4 text-blue-700" />
            <h4 className="text-sm font-semibold text-slate-800">
              Produtos para produção {items.length > 0 && <span className="text-slate-500 font-normal">({items.length})</span>}
            </h4>
          </div>

          {loadingItems ? (
            <div className="text-sm text-slate-500 py-3"><Loader2 className="h-4 w-4 inline animate-spin mr-1" />Carregando produtos…</div>
          ) : items.length === 0 ? (
            <div className="py-4 px-3 bg-amber-50 border border-amber-100 rounded-lg text-amber-800 text-sm flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <p>Nenhum produto vinculado a esta OS. Verifique o vínculo com o orçamento.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((it) => {
                const desc = parseItemDescription(it.description);
                const itemStatus = it.status ?? "aguardando";
                const sm = itemStatusMap[itemStatus] ?? itemStatusMap.aguardando;
                const total = it.total_steps ?? 0;
                const done = it.completed_steps ?? 0;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                const isWaiting = itemStatus === "aguardando";
                const isProducing = itemStatus === "produzindo";
                const isDone = itemStatus === "concluido";

                return (
                  <div key={it.id} className="border border-slate-200 rounded-lg p-3 bg-white">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="outline" className={`${sm.cls} text-xs`}>{sm.label}</Badge>
                          <span className="font-semibold text-slate-900">{it.product_name}</span>
                          {it.product_sku && <span className="font-mono text-xs text-slate-500">{it.product_sku}</span>}
                        </div>
                        <div className="text-xs text-slate-600 mt-1 flex flex-wrap gap-x-4 gap-y-0.5">
                          <span>Qtd: <b>{it.quantity}</b></span>
                          {desc.finish && <span>Acabamento: <b>{desc.finish}</b></span>}
                          {desc.measurement && <span>Medida: <b>{desc.measurement}</b></span>}
                          {it.assigned_to_name && <span>Responsável: <b>{it.assigned_to_name}</b></span>}
                        </div>
                      </div>

                      {canDelete && (
                        <div className="relative">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 -mt-1 -mr-1"
                            aria-label="Ações do produto"
                            onClick={(event) => {
                              event.stopPropagation();
                              setOpenItemMenuId((current) => current === it.id ? null : it.id);
                            }}
                          >
                            <MoreVertical className="h-4 w-4 text-slate-400" />
                          </Button>
                          {openItemMenuId === it.id && (
                            <div
                              role="menu"
                              className="absolute right-0 top-8 z-50 min-w-40 rounded-md border border-slate-200 bg-white p-1 shadow-lg"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                className="flex w-full items-center rounded-sm px-2 py-1.5 text-left text-sm text-destructive hover:bg-destructive/10"
                                onClick={() => {
                                  setOpenItemMenuId(null);
                                  if (confirm(`Deseja remover "${it.product_name}" desta OS?`)) {
                                    void handleDeleteItem(it.id);
                                  }
                                }}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Remover produto
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Progresso */}
                    {total > 0 && (
                      <div className="mb-2">
                        <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                          <span>{it.next_step_name ? <>Próxima: <b className="text-blue-700">{it.next_step_name}</b></> : (isDone ? "Concluído" : "—")}</span>
                          <span>{done}/{total} etapas</span>
                        </div>
                        <Progress value={pct} className="h-1.5" />
                      </div>
                    )}

                    {/* Ações por item */}
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {isWaiting && (
                        <>
                          <Input
                            placeholder="Responsável (nome)"
                            className="h-8 text-sm flex-1 min-w-[160px]"
                            value={respDraft[it.id] ?? ""}
                            onChange={(e) => setRespDraft((p) => ({ ...p, [it.id]: e.target.value }))}
                          />
                          <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white" onClick={() => handleStartItem(it.id)}>
                            <Play className="h-3.5 w-3.5 mr-1" /> Iniciar Produção
                          </Button>
                        </>
                      )}
                      {(isProducing || itemStatus === "qualidade") && (
                        <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white" onClick={() => openItemDialog(it.id)}>
                          <Eye className="h-3.5 w-3.5 mr-1" /> Continuar / Ver etapas
                        </Button>
                      )}
                      {isDone && (
                        <Button size="sm" variant="outline" onClick={() => openItemDialog(it.id)}>
                          <Eye className="h-3.5 w-3.5 mr-1" /> Ver etapas
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Rodapé */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-2">
          {order.status === "quality_check" && (
            <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white" onClick={() => setOpenQuality(true)}>
              <ShieldCheck className="h-4 w-4 mr-1.5" /> Realizar Qualidade
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={openFullOS}>
            <Eye className="h-4 w-4 mr-1.5" /> Ver OS completa
          </Button>
          <Button size="sm" variant="outline" onClick={() => openMoveisPrintDocument("work-order", order.id)}>
            <Printer className="h-4 w-4 mr-1.5" /> Imprimir OS
          </Button>
          {order.status === "finalizado" && (
            <div className="w-full rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <b>Entrega:</b>{" "}
                  {deliveryReleased
                    ? "liberada para agendamento."
                    : "aguardando liberação do administrador."}
                </span>
                {canReleaseDelivery && !deliveryReleased && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      className="bg-emerald-700 hover:bg-emerald-800"
                      disabled={isReleasingDelivery}
                      onClick={() => handleDeliveryRelease("all_ready")}
                    >
                      {isReleasingDelivery && releaseMode === "all_ready" ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : null}
                      Tudo pronto
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setReleaseMode("partial")}>
                      Entrega parcial
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
          {order.status === "cancelada" && (
            <Button 
              size="sm" 
              variant="outline" 
              className="ml-auto text-amber-700 border-amber-200 hover:bg-amber-50"
              onClick={handleArchiveOS}
              disabled={isArchiving}
            >
              {isArchiving ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Archive className="h-4 w-4 mr-1.5" />}
              Arquivar OS
            </Button>
          )}
          {canDelete && order.status !== "cancelada" && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="destructive" className="ml-auto">
                  <XCircle className="h-4 w-4 mr-1.5" /> Cancelar OS
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancelar esta Ordem de Serviço?</AlertDialogTitle>
                  <AlertDialogDescription>
                    A OS {shortOsNumber(order.id)} será marcada como cancelada. Esta ação é registrada para auditoria e não pode ser desfeita.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="py-2">
                  <Textarea
                    placeholder="Informe o motivo do cancelamento..."
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="min-h-[100px]"
                  />
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel onClick={() => setCancelReason("")}>Voltar</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleCancelOS}
                    disabled={!cancelReason.trim() || isCancelling}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {isCancelling ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <XCircle className="h-4 w-4 mr-2" />
                    )}
                    Confirmar Cancelamento
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </Card>

      <MoveisWorkOrderDialog
        open={openOS}
        onOpenChange={setOpenOS}
        order={order}
        selectedItemId={selectedItemId}
        onRefresh={refreshAll}
      />

      <QualityChecklistDialog
        open={openQuality}
        onOpenChange={setOpenQuality}
        order={order}
        onRefresh={refreshAll}
      />

      <AlertDialog
        open={releaseMode === "partial"}
        onOpenChange={(open) => {
          if (!open) {
            setReleaseMode(null);
            setReleaseNote("");
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Liberar entrega parcial</AlertDialogTitle>
            <AlertDialogDescription>
              Registre um motivo curto para a entrega parcial antes de liberá-la para agendamento.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            value={releaseNote}
            onChange={(event) => setReleaseNote(event.target.value)}
            placeholder="Ex.: cliente solicitou entrega antecipada de parte do pedido"
            className="min-h-[88px]"
          />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isReleasingDelivery}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={!releaseNote.trim() || isReleasingDelivery}
              onClick={() => handleDeliveryRelease("partial")}
              className="bg-emerald-700 hover:bg-emerald-800"
            >
              {isReleasingDelivery ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Liberar parcialmente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
