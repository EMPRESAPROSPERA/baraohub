import { useState } from "react";
import { Card } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  Play,
  Printer,
  ShieldCheck,
} from "lucide-react";
import {
  MoveisProductionOrder,
  parseItemDescription,
  shortOsNumber,
} from "../hooks/useMoveisProductionOrders";
import { MoveisWorkOrderDialog } from "./MoveisWorkOrderDialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Props {
  order: MoveisProductionOrder;
  onRefresh: () => void;
}

const statusMap: Record<string, { label: string; cls: string; icon: any }> = {
  aguardando: { label: "Aguardando", cls: "bg-slate-100 text-slate-700 border-slate-300", icon: Clock },
  pending: { label: "Aguardando", cls: "bg-slate-100 text-slate-700 border-slate-300", icon: Clock },
  produzindo: { label: "Em Produção", cls: "bg-blue-100 text-blue-700 border-blue-300", icon: Loader2 },
  quality_check: { label: "Aguardando Qualidade", cls: "bg-amber-100 text-amber-800 border-amber-300", icon: ShieldCheck },
  finalizado: { label: "Finalizado", cls: "bg-emerald-100 text-emerald-700 border-emerald-300", icon: CheckCircle2 },
};

function formatDate(d: string | null) {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("pt-BR");
  } catch {
    return "—";
  }
}

export function MoveisProductionCard({ order, onRefresh }: Props) {
  const [openOS, setOpenOS] = useState(false);
  const st = statusMap[order.status] ?? statusMap.aguardando;
  const Icon = st.icon;
  const desc = parseItemDescription(order.item_description_raw);

  const dataIncompleta = !order.customer_name || !order.quote_number;

  const allProductiveDone =
    order.total_steps > 0 && order.completed_productive_steps >= 7;

  let mainAction: { label: string; onClick: () => void; cls: string } | null = null;
  if (order.status === "quality_check" || allProductiveDone) {
    mainAction = null;
  } else if (order.status === "produzindo") {
    mainAction = {
      label: "Continuar Produção",
      cls: "bg-blue-600 hover:bg-blue-700 text-white",
      onClick: () => setOpenOS(true),
    };
  } else {
    mainAction = {
      label: "Iniciar Produção",
      cls: "bg-blue-600 hover:bg-blue-700 text-white",
      onClick: async () => {
        const { error } = await supabase
          .from("mod_production_orders" as any)
          .update({
            status: "produzindo",
            production_started_at: new Date().toISOString(),
          })
          .eq("id", order.id);
        if (error) {
          toast.error("Erro ao iniciar", { description: error.message });
          return;
        }
        toast.success("Produção iniciada");
        onRefresh();
      },
    };
  }

  const handleSendToQuality = async () => {
    const { error } = await supabase
      .from("mod_production_orders" as any)
      .update({ status: "quality_check" })
      .eq("id", order.id);
    if (error) {
      toast.error("Erro ao enviar para qualidade", { description: error.message });
      return;
    }
    toast.success("Enviado para Qualidade");
    onRefresh();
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

        {/* Corpo */}
        <div className="px-5 py-4 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <div className="md:col-span-2">
            <span className="text-slate-500">Cliente: </span>
            <span className="font-semibold text-slate-900">{order.customer_name ?? "—"}</span>
          </div>
          <div className="md:col-span-2">
            <span className="text-slate-500">Item: </span>
            <span className="font-semibold text-slate-900">{order.item_name ?? "—"}</span>
            {order.item_count && order.item_count > 1 && (
              <span className="ml-2 text-xs text-slate-500">(+{order.item_count - 1} itens)</span>
            )}
          </div>
          {desc.finish && (
            <div>
              <span className="text-slate-500">Acabamento: </span>
              <span className="text-slate-800">{desc.finish}</span>
            </div>
          )}
          {desc.measurement && (
            <div>
              <span className="text-slate-500">Medida: </span>
              <span className="text-slate-800">{desc.measurement}</span>
            </div>
          )}
          <div>
            <span className="text-slate-500">Quantidade: </span>
            <span className="text-slate-800">{order.item_quantity ?? "—"}</span>
          </div>
          <div>
            <span className="text-slate-500">Responsável: </span>
            <span className="text-slate-800">{order.responsible_name?.trim() || "Não definido"}</span>
          </div>
          <div className="md:col-span-2">
            <span className="text-slate-500">Próxima etapa: </span>
            <span className="font-medium text-blue-700">
              {order.current_step_name ?? (order.status === "finalizado" ? "Concluído" : "—")}
            </span>
          </div>

          {dataIncompleta && (
            <div className="md:col-span-2 mt-1 flex items-start gap-2 p-2 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              Dados incompletos do pedido. Revise o vínculo com o orçamento.
            </div>
          )}
        </div>

        {/* Rodapé */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setOpenOS(true)}>
            <Eye className="h-4 w-4 mr-1.5" /> Ver OS
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => window.open(`/producao/os/${order.id}/print`, "_blank")}
          >
            <Printer className="h-4 w-4 mr-1.5" /> Imprimir OS
          </Button>
          {mainAction && (
            <Button size="sm" className={mainAction.cls} onClick={mainAction.onClick}>
              <Play className="h-4 w-4 mr-1.5" /> {mainAction.label}
            </Button>
          )}
          {allProductiveDone && order.status !== "quality_check" && order.status !== "finalizado" && (
            <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white" onClick={handleSendToQuality}>
              <ShieldCheck className="h-4 w-4 mr-1.5" /> Enviar para Qualidade
            </Button>
          )}
          {order.status === "quality_check" && (
            <Badge variant="outline" className="bg-amber-100 text-amber-800 border-amber-300">
              Aguardando Qualidade
            </Badge>
          )}
        </div>
      </Card>

      <MoveisWorkOrderDialog
        open={openOS}
        onOpenChange={setOpenOS}
        order={order}
        onRefresh={onRefresh}
      />
    </>
  );
}
