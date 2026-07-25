import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  MoveisProductionOrder,
  parseItemDescription,
  shortOsNumber,
} from "../hooks/useMoveisProductionOrders";
import { isValidMoveisPrintDocumentId } from "../utils/printDocument";

export default function MoveisWorkOrderPrint() {
  


  const { id } = useParams<{ id: string }>();
  const isValidDocumentId = isValidMoveisPrintDocumentId(id);

  const { data: order } = useQuery({
    queryKey: ["moveis-os-print", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vw_mod_production_orders_moveis" as any)
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as unknown as MoveisProductionOrder;
    },
    enabled: isValidDocumentId,
  });

  const { data: items = [] } = useQuery({
    queryKey: ["moveis-os-print-items", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vw_mod_production_order_items_moveis" as any)
        .select("*")
        .eq("production_order_id", id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as any[];
    },
    enabled: isValidDocumentId,
  });

  const { data: allSteps = [] } = useQuery({
    queryKey: ["moveis-os-print-steps", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vw_mod_production_order_steps" as any)
        .select("*")
        .eq("production_order_id", id)
        .order("step_order", { ascending: true });
      if (error) throw error;
      return data as any[];
    },
    enabled: isValidDocumentId,
  });

  useEffect(() => {
    if (order && items.length >= 0) setTimeout(() => window.print(), 700);
  }, [order, items.length]);

  if (!isValidDocumentId) return <div className="p-8">Documento inválido.</div>;

  if (!order) return <div className="p-8">Carregando OS…</div>;

  const formatDate = (d: string | null) => (d ? new Date(d).toLocaleDateString("pt-BR") : "—");

  return (
    <div className="bg-white text-slate-900 min-h-screen p-8 print:p-4 max-w-[820px] mx-auto">
      <style>{`@media print { @page { size: A4; margin: 12mm; } body { background: white; } .page-break { page-break-before: always; } }`}</style>

      <header className="border-b-2 border-blue-700 pb-3 mb-4 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-blue-900">Ordem de Serviço</h1>
          <p className="text-sm text-slate-600">Barão dos Móveis Rústicos</p>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500">OS</div>
          <div className="font-mono font-bold text-blue-900">{shortOsNumber(order.id)}</div>
          <div className="text-xs text-slate-500 mt-1">Pedido</div>
          <div className="font-semibold">{order.quote_number ?? "—"}</div>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 text-sm mb-4">
        <div><span className="text-slate-500">Cliente: </span><b>{order.customer_name ?? "—"}</b></div>
        <div><span className="text-slate-500">Telefone: </span><b>{order.customer_phone ?? "—"}</b></div>
        <div className="col-span-2"><span className="text-slate-500">Endereço: </span><b>{order.customer_full_address ?? "—"}</b></div>
        <div><span className="text-slate-500">Previsão de entrega: </span><b>{formatDate(order.expected_finish_date)}</b></div>
        <div><span className="text-slate-500">Status: </span><b>{order.status}</b></div>
        <div><span className="text-slate-500">Vendedor: </span><b>{order.salesperson_name ?? "—"}</b></div>
        <div><span className="text-slate-500">Cond. Pagamento: </span><b>{order.payment_terms ?? "—"}</b></div>
        <div className="col-span-2"><span className="text-slate-500">Item Principal: </span><b>{order.item_principal ?? "—"} (Qtd: {order.quantidade_total ?? 1})</b></div>
      </section>

      {/* Uma seção por produto com suas etapas */}
      {items.map((it, idx) => {
        const d = parseItemDescription(it.description);
        const itemSteps = allSteps.filter((s) => s.order_item_id === it.id);
        return (
          <section key={it.id} className={`mb-6 ${idx > 0 ? "page-break" : ""}`}>
            <div className="bg-blue-50 border border-blue-200 rounded p-3 mb-2">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-base font-bold text-blue-900">Produto {idx + 1}: {it.product_name}</h2>
                  <div className="text-xs text-slate-700 mt-1 flex gap-4 flex-wrap">
                    {it.product_sku && <span>Código: <b>{it.product_sku}</b></span>}
                    <span>Quantidade: <b>{it.quantity}</b></span>
                    {d.finish && <span>Acabamento: <b>{d.finish}</b></span>}
                    {d.measurement && <span>Medida: <b>{d.measurement}</b></span>}
                  </div>
                </div>
                <div className="text-right text-xs">
                  <div className="text-slate-500">Responsável</div>
                  <div className="font-semibold">{it.assigned_to_name ?? "_______________"}</div>
                </div>
              </div>
            </div>

            <table className="w-full text-xs border">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left p-2 w-8">#</th>
                  <th className="text-left p-2">Etapa</th>
                  <th className="text-left p-2">Concluído em</th>
                  <th className="text-left p-2">Observações</th>
                  <th className="text-left p-2 w-16">Visto</th>
                </tr>
              </thead>
              <tbody>
                {itemSteps.map((s) => (
                  <tr key={s.id} className="border-t">
                    <td className="p-2">{s.step_order}</td>
                    <td className="p-2 font-semibold">{s.step_name}</td>
                    <td className="p-2">{s.completed_at ? new Date(s.completed_at).toLocaleString("pt-BR") : "—"}</td>
                    <td className="p-2">{s.executor_observation ?? ""}</td>
                    <td className="p-2"></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        );
      })}

      <footer className="mt-12 grid grid-cols-2 gap-8 text-xs">
        <div className="border-t border-slate-400 pt-1 text-center">Responsável Geral</div>
        <div className="border-t border-slate-400 pt-1 text-center">Controle de Qualidade</div>
      </footer>
    </div>
  );
}
