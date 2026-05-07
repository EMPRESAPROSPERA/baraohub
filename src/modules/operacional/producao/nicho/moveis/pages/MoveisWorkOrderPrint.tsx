import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  MoveisProductionOrder,
  parseItemDescription,
  shortOsNumber,
} from "../hooks/useMoveisProductionOrders";

export default function MoveisWorkOrderPrint() {
  const { id } = useParams<{ id: string }>();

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
    enabled: !!id,
  });

  const { data: items = [] } = useQuery({
    queryKey: ["moveis-os-print-items", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vw_mod_production_order_items" as any)
        .select("*")
        .eq("production_order_id", id);
      if (error) throw error;
      return data as any[];
    },
    enabled: !!id,
  });

  const { data: steps = [] } = useQuery({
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
    enabled: !!id,
  });

  useEffect(() => {
    if (order) setTimeout(() => window.print(), 600);
  }, [order]);

  if (!order) return <div className="p-8">Carregando OS…</div>;

  const formatDate = (d: string | null) =>
    d ? new Date(d).toLocaleDateString("pt-BR") : "—";

  return (
    <div className="bg-white text-slate-900 min-h-screen p-8 print:p-4 max-w-[820px] mx-auto">
      <style>{`@media print { @page { size: A4; margin: 12mm; } body { background: white; } }`}</style>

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
      </section>

      <section className="mb-4">
        <h2 className="text-sm font-bold text-blue-900 border-b border-blue-200 mb-2">Itens</h2>
        <table className="w-full text-xs border">
          <thead className="bg-blue-50">
            <tr>
              <th className="text-left p-2">Código</th>
              <th className="text-left p-2">Descrição</th>
              <th className="text-left p-2">Acabamento</th>
              <th className="text-left p-2">Medida</th>
              <th className="text-right p-2">Qtd</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => {
              const d = parseItemDescription(it.description);
              return (
                <tr key={it.id} className="border-t">
                  <td className="p-2 font-mono">{it.product_sku ?? "—"}</td>
                  <td className="p-2 font-semibold">{it.product_name}</td>
                  <td className="p-2">{d.finish ?? "—"}</td>
                  <td className="p-2">{d.measurement ?? "—"}</td>
                  <td className="p-2 text-right">{it.quantity}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section>
        <h2 className="text-sm font-bold text-blue-900 border-b border-blue-200 mb-2">Etapas de Produção</h2>
        <table className="w-full text-xs border">
          <thead className="bg-blue-50">
            <tr>
              <th className="text-left p-2 w-8">#</th>
              <th className="text-left p-2">Etapa</th>
              <th className="text-left p-2">Responsável</th>
              <th className="text-left p-2">Concluído em</th>
              <th className="text-left p-2">Observações</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((s) => (
              <tr key={s.id} className="border-t">
                <td className="p-2">{s.step_order}</td>
                <td className="p-2 font-semibold">{s.step_name}</td>
                <td className="p-2">_______________</td>
                <td className="p-2">{s.completed_at ? new Date(s.completed_at).toLocaleString("pt-BR") : "—"}</td>
                <td className="p-2">{s.executor_observation ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <footer className="mt-12 grid grid-cols-2 gap-8 text-xs">
        <div className="border-t border-slate-400 pt-1 text-center">Responsável Geral</div>
        <div className="border-t border-slate-400 pt-1 text-center">Controle de Qualidade</div>
      </footer>
    </div>
  );
}
