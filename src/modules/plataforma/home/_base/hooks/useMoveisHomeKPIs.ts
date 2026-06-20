/**
 * KPIs específicos do dashboard Home para Barão dos Móveis.
 *
 * Isolado em hook próprio (não toca em `useHomeData.ts` além dos bug-fixes
 * neutros) para garantir que Madeiras permanece 100% inalterada.
 *
 * Fontes (todas via views públicas já permitidas):
 *  - vw_mod_crm_quotes              → Orçamentos / Aprovação
 *  - vw_mod_production_orders       → Produção
 *  - vw_mod_logistics_deliveries    → Logística
 *  - vw_mod_rh_funcionarios         → RH (apenas headcount)
 *  - vw_mod_finance_sales           → Receita mês
 *  - vw_mod_finance_monthly_targets → Meta mês
 *  - vw_mod_finance_transactions    → A Receber (pendente / receita)
 *  - mod_gestao_reunioes / mod_gestao_planos_acao → Gestão Interna
 */
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface MoveisHomeKPIs {
  gestaoInterna: { reunioes: number; acoes: number; concluidas: number /* % */ };
  comercial: { orcamentos: number; aprovados: number; aprovacao: number /* % */ };
  producao: { inProduction: number; delivered: number; onTimeDelivery: number /* % */ };
  logistica: { entregas: number; entregues: number; pendentes: number };
  rh: { employees: number };
  financeiro: { monthlyRevenueK: number; targetProgress: number /* % */; receivableK: number };
  estoque: { totalProducts: number; totalSellK: number; criticalProducts: number };
}

const EMPTY: MoveisHomeKPIs = {
  gestaoInterna: { reunioes: 0, acoes: 0, concluidas: 0 },
  comercial: { orcamentos: 0, aprovados: 0, aprovacao: 0 },
  producao: { inProduction: 0, delivered: 0, onTimeDelivery: 0 },
  logistica: { entregas: 0, entregues: 0, pendentes: 0 },
  rh: { employees: 0 },
  financeiro: { monthlyRevenueK: 0, targetProgress: 0, receivableK: 0 },
  estoque: { totalProducts: 0, totalSellK: 0, criticalProducts: 0 },
};

export const useMoveisHomeKPIs = (companyId: string | null, enabled: boolean) => {
  return useQuery({
    queryKey: ["moveis-home-kpis", companyId],
    enabled: !!companyId && enabled,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async (): Promise<MoveisHomeKPIs> => {
      if (!companyId) return EMPTY;

      const now = new Date();
      const monthStartIso = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const year = now.getFullYear();
      const month = now.getMonth() + 1;
      const monthDateStr = `${year}-${month.toString().padStart(2, "0")}-01`;

      const [
        quotesTotal,
        quotesApproved,
        prodInProduction,
        prodDelivered,
        prodCompletedRows,
        deliveries,
        employees,
        sales,
        target,
        receivable,
        reunioes,
        acoes,
        stockItems,
      ] = await Promise.all([
        // Orçamentos no mês
        supabase
          .from("vw_mod_crm_quotes")
          .select("*", { count: "exact", head: true })
          .eq("hub_company_id", companyId)
          .gte("created_at", monthStartIso),

        supabase
          .from("vw_mod_crm_quotes")
          .select("*", { count: "exact", head: true })
          .eq("hub_company_id", companyId)
          .gte("created_at", monthStartIso)
          .in("status", ["approved", "won"]),

        // Produção em curso
        supabase
          .from("vw_mod_production_orders")
          .select("*", { count: "exact", head: true })
          .eq("hub_company_id", companyId)
          .in("status", ["aguardando", "separacao", "produzindo", "quality_check"]),

        supabase
          .from("vw_mod_production_orders")
          .select("*", { count: "exact", head: true })
          .eq("hub_company_id", companyId)
          .eq("status", "completed")
          .gte("created_at", monthStartIso),

        supabase
          .from("vw_mod_production_orders")
          .select("finish_date, expected_finish_date")
          .eq("hub_company_id", companyId)
          .eq("status", "completed")
          .not("finish_date", "is", null)
          .not("expected_finish_date", "is", null)
          .gte("created_at", monthStartIso),

        // Entregas do mês
        supabase
          .from("vw_mod_logistics_deliveries")
          .select("status")
          .eq("hub_company_id", companyId)
          .gte("created_at", monthStartIso),

        // Colaboradores ativos
        supabase
          .from("vw_mod_rh_funcionarios")
          .select("*", { count: "exact", head: true })
          .eq("hub_company_id", companyId)
          .eq("is_archived", false),

        // Receita mês
        supabase
          .from("vw_mod_finance_sales")
          .select("amount")
          .eq("hub_company_id", companyId)
          .gte("sale_date", monthDateStr),

        // Meta mês
        supabase
          .from("vw_mod_finance_monthly_targets")
          .select("revenue_target")
          .eq("hub_company_id", companyId)
          .eq("year", year)
          .eq("month", month)
          .maybeSingle(),

        // A Receber (pendente)
        supabase
          .from("vw_mod_finance_transactions")
          .select("amount, type, status")
          .eq("hub_company_id", companyId)
          .in("type", ["receita", "receivable"])
          .in("status", ["pendente", "pending"]),

        // Gestão Interna
        supabase
          .from("mod_gestao_reunioes")
          .select("*", { count: "exact", head: true })
          .eq("hub_company_id", companyId),

        supabase
          .from("mod_gestao_planos_acao")
          .select("id, status")
          .eq("hub_company_id", companyId),

        // Estoque (catálogo ativo)
        supabase
          .from("vw_mod_stock_catalog_items")
          .select("stock_quantity, sale_price, min_stock, is_active")
          .eq("hub_company_id", companyId)
          .eq("is_active", true),
      ]);

      // Comercial / Orçamentos
      const orcamentos = quotesTotal.count || 0;
      const aprovados = quotesApproved.count || 0;
      const aprovacao = orcamentos > 0 ? Math.round((aprovados / orcamentos) * 100) : 0;

      // Produção
      const completedRows = prodCompletedRows.data || [];
      const onTimeDelivery = completedRows.length > 0
        ? Math.round(
            (completedRows.filter((o: { finish_date: string; expected_finish_date: string }) =>
              new Date(o.finish_date) <= new Date(o.expected_finish_date)
            ).length / completedRows.length) * 100
          )
        : 0;

      // Logística
      const deliveryRows = (deliveries.data || []) as Array<{ status: string | null }>;
      const entregas = deliveryRows.length;
      const entregues = deliveryRows.filter((d) => d.status === "delivered").length;
      const pendentes = entregas - entregues;

      // Financeiro
      const monthlyRevenue = (sales.data || []).reduce(
        (sum: number, r: { amount: number | string }) => sum + Number(r.amount || 0),
        0
      );
      const targetVal = Number(target.data?.revenue_target || 0);
      const targetProgress = targetVal > 0 ? Math.round((monthlyRevenue / targetVal) * 100) : 0;
      const receivableTotal = (receivable.data || []).reduce(
        (sum: number, r: { amount: number | string }) => sum + Number(r.amount || 0),
        0
      );

      // Gestão Interna
      const totalAcoes = acoes.data?.length || 0;
      const acoesConcluidas =
        acoes.data?.filter((a: { status: string | null }) => a.status === "concluida").length || 0;

      // Estoque
      const stockRows = (stockItems.data || []) as Array<{
        stock_quantity: number | null;
        sale_price: number | null;
        min_stock: number | null;
      }>;
      const totalProducts = stockRows.length;
      const totalSell = stockRows.reduce(
        (sum, i) => sum + Number(i.sale_price || 0) * Number(i.stock_quantity || 0),
        0
      );
      const criticalProducts = stockRows.filter(
        (i) => Number(i.stock_quantity || 0) <= Number(i.min_stock || 0)
      ).length;

      return {
        gestaoInterna: {
          reunioes: reunioes.count || 0,
          acoes: totalAcoes,
          concluidas: totalAcoes > 0 ? Math.round((acoesConcluidas / totalAcoes) * 100) : 0,
        },
        comercial: { orcamentos, aprovados, aprovacao },
        producao: {
          inProduction: prodInProduction.count || 0,
          delivered: prodDelivered.count || 0,
          onTimeDelivery,
        },
        logistica: { entregas, entregues, pendentes },
        rh: { employees: employees.count || 0 },
        financeiro: {
          monthlyRevenueK: monthlyRevenue / 1000,
          targetProgress,
          receivableK: receivableTotal / 1000,
        },
        estoque: { totalProducts, totalSellK: totalSell / 1000, criticalProducts },
      };
    },
  });
};
