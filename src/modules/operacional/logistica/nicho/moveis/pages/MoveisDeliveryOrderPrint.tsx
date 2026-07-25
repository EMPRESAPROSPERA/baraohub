import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { isValidMoveisPrintDocumentId } from "@/modules/operacional/producao/nicho/moveis/utils/printDocument";

const formatDate = (value?: string | null) => (
  value ? new Date(value).toLocaleDateString("pt-BR") : "-"
);

const shortCode = (value?: string | null) => (
  value ? value.substring(0, 8).toUpperCase() : "-"
);

const composeAddress = (customer: any) => {
  if (!customer) return null;
  if (customer.full_address) return customer.full_address;

  const parts = [
    [customer.street_type, customer.street_name].filter(Boolean).join(" "),
    customer.number,
    customer.complement,
    customer.neighborhood,
    customer.city,
    customer.state,
    customer.zip_code,
  ].filter(Boolean);

  return parts.length ? parts.join(", ") : null;
};

const extractProductionOrderId = (notes?: string | null) => (
  notes?.match(/(?:ID OP:|da OS|\[OP:)\s*([a-f0-9-]{36})/i)?.[1] || null
);

export default function MoveisDeliveryOrderPrint() {
  const { id } = useParams<{ id: string }>();
  const isValidDocumentId = isValidMoveisPrintDocumentId(id);
  const { data: companyData, isLoading: isScopeLoading } = useCompanyScope();
  const companyId = companyData?.companyId;
  const isMoveis = companyData?.companyCode?.toUpperCase() === "MOVEIS";

  const { data, isLoading } = useQuery({
    queryKey: ["moveis-delivery-order-print", id, companyId],
    queryFn: async () => {
      const { data: delivery, error } = await supabase
        .from(TABLES.LOGISTICS_DELIVERIES)
        .select("*")
        .eq("id", id)
        .eq("hub_company_id", companyId)
        .single();

      if (error) throw error;

      const enriched: any = { ...delivery };
      const customerId = enriched.mod_customer_id || enriched.customer_id;

      if (customerId) {
        let { data: customer } = await supabase
          .from(TABLES.CLIENTES)
          .select("id, name, phone, email, street_type, street_name, number, complement, neighborhood, city, state, zip_code, full_address")
          .eq("id", customerId)
          .maybeSingle();

        const { data: contact } = await supabase
          .from(TABLES.ATTENDANCE_CONTACTS)
          .select("*")
          .eq("id", customerId)
          .maybeSingle();

        if (customer && contact) {
          customer = {
            ...customer,
            phone: customer.phone || (contact as any).phone || null,
            email: customer.email || (contact as any).email || null,
          };
        } else if (!customer && contact) {
          customer = contact as any;
        }

        if (customer) {
          enriched.customer = {
            ...customer,
            address: composeAddress(customer) || (customer as any).address || null,
          };
          if (!enriched.delivery_address || enriched.delivery_address === "Endereço a definir" || enriched.delivery_address === "Endereço a ser definido") {
            enriched.delivery_address = enriched.customer.address;
          }
          enriched.customer_phone = enriched.customer_phone || customer.phone;
        }
      }

      // New Móveis deliveries carry the canonical relation. Keep the note
      // parser only for historical deliveries created before this column.
      const productionOrderId = enriched.production_order_id || extractProductionOrderId(enriched.notes);
      if (productionOrderId) {
        const { data: order } = await supabase
          .from("vw_mod_production_orders_moveis" as any)
          .select("*")
          .eq("id", productionOrderId)
          .maybeSingle();

        const { data: items } = await supabase
          .from("vw_mod_production_order_items_moveis" as any)
          .select("id, product_name, product_sku, quantity, description, created_at")
          .eq("production_order_id", productionOrderId)
          .order("created_at", { ascending: true });

        enriched.production_order = order;
        enriched.moveis_order_items = items || [];
      }

      return enriched;
    },
    enabled: isValidDocumentId && !!companyId && isMoveis,
  });

  useEffect(() => {
    if (data) setTimeout(() => window.print(), 700);
  }, [data]);

  if (!isValidDocumentId) {
    return <div className="p-8">Documento inválido.</div>;
  }

  if (isScopeLoading || isLoading) {
    return <div className="p-8">Carregando Ordem de Entrega...</div>;
  }

  if (!isMoveis) {
    return <div className="p-8">Ordem de Entrega disponivel apenas para Barao dos Moveis.</div>;
  }

  if (!data) {
    return <div className="p-8">Entrega nao encontrada.</div>;
  }

  const products = Array.isArray(data.moveis_order_items) && data.moveis_order_items.length > 0
    ? data.moveis_order_items
    : [{
        id: data.production_order?.id || data.id,
        product_name: data.production_order?.item_principal || "Produto nao identificado",
        quantity: data.production_order?.quantidade_total || 1,
      }];

  return (
    <div className="bg-white text-slate-900 min-h-screen p-8 print:p-4 max-w-[820px] mx-auto">
      <style>{`@media print { @page { size: A4; margin: 12mm; } body { background: white; } .no-print { display: none; } }`}</style>

      <header className="border-b-2 border-blue-700 pb-3 mb-4 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-blue-900">Ordem de Entrega</h1>
          <p className="text-sm text-slate-600">Barao dos Moveis Rusticos</p>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500">Entrega</div>
          <div className="font-mono font-bold text-blue-900">{data.tracking_code || shortCode(data.id)}</div>
          <div className="text-xs text-slate-500 mt-1">Pedido/OS</div>
          <div className="font-semibold">{data.production_order?.quote_number || shortCode(data.production_order?.id)}</div>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 text-sm mb-4">
        <div><span className="text-slate-500">Cliente: </span><b>{data.customer?.name || data.production_order?.customer_name || "-"}</b></div>
        <div><span className="text-slate-500">Telefone: </span><b>{data.customer_phone || data.production_order?.customer_phone || "-"}</b></div>
        <div className="col-span-2"><span className="text-slate-500">Endereco: </span><b>{data.delivery_address || data.production_order?.customer_full_address || "-"}</b></div>
        <div><span className="text-slate-500">Data prevista: </span><b>{formatDate(data.scheduled_date)}</b></div>
        <div><span className="text-slate-500">Status: </span><b>{data.status || "-"}</b></div>
        <div><span className="text-slate-500">Entregador: </span><b>{data.driver_name || "________________"}</b></div>
        <div><span className="text-slate-500">Veiculo: </span><b>{data.vehicle_info || "________________"}</b></div>
      </section>

      <section className="mb-4">
        <h2 className="text-base font-bold text-blue-900 mb-2">Produtos</h2>
        <table className="w-full text-xs border">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left p-2 w-10">#</th>
              <th className="text-left p-2">Produto</th>
              <th className="text-left p-2 w-24">Quantidade</th>
              <th className="text-left p-2 w-32">Conferencia</th>
            </tr>
          </thead>
          <tbody>
            {products.map((item: any, index: number) => (
              <tr key={item.id || index} className="border-t">
                <td className="p-2">{index + 1}</td>
                <td className="p-2 font-semibold">{item.product_name || "Produto nao identificado"}</td>
                <td className="p-2">{item.quantity || 1}</td>
                <td className="p-2"></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="text-sm mb-8">
        <h2 className="text-base font-bold text-blue-900 mb-2">Observacoes</h2>
        <div className="border min-h-[72px] p-3 whitespace-pre-wrap">{data.notes || ""}</div>
      </section>

      <section className="grid grid-cols-2 gap-8 text-sm mt-12">
        <div>
          <div className="border-t border-slate-500 pt-1 text-center">Assinatura / Recebimento</div>
          <div className="mt-4">Nome: ____________________________________</div>
          <div className="mt-3">Documento: _______________________________</div>
        </div>
        <div>
          <div className="border-t border-slate-500 pt-1 text-center">Entregador</div>
          <div className="mt-4">Data/Hora: _______________________________</div>
          <div className="mt-3">Responsavel: _____________________________</div>
        </div>
      </section>

      <section className="text-sm mt-8">
        <h2 className="text-base font-bold text-blue-900 mb-2">Observacoes do Entregador</h2>
        <div className="border min-h-[96px] p-3"></div>
      </section>
    </div>
  );
}

