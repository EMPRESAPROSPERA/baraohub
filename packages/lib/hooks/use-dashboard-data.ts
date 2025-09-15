import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface DashboardMetrics {
  dailyRevenue: number;
  dailyRevenueChange: number;
  interactions: number;
  interactionsChange: number;
  orders: number;
  ordersChange: number;
  monthlyTargetProgress: number;
}

export interface DashboardNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  created_at: string;
}

export interface ModuleKPIs {
  marketing: {
    roas: number;
    cac: number;
    ctr: number;
  };
  comercial: {
    leads: number;
    conversion: number;
    nps: number;
  };
  producao: {
    inProduction: number;
    delivered: number;
    onTimeDelivery: number;
  };
  fornecedores: {
    activeSuppliers: number;
    pendingOrders: number;
    onTimeDelivery: number;
  };
  estoque: {
    totalItems: number;
    lowStock: number;
    turnoverRate: number;
  };
  financeiro: {
    monthlyRevenue: number;
    targetProgress: number;
    breakEven: number;
  };
  rh: {
    employees: number;
    attendance: number;
    overtime: number;
  };
  logistica: {
    deliveries: number;
    onTime: number;
    totalKm: number;
  };
  relatorios: {
    dashboards: number;
    alerts: number;
    insights: number;
  };
}

export const useDashboardMetrics = (companyId: string | null) => {
  return useQuery({
    queryKey: ["dashboard-metrics", companyId],
    queryFn: async (): Promise<DashboardMetrics> => {
      if (!companyId) {
        return {
          dailyRevenue: 0,
          dailyRevenueChange: 0,
          interactions: 0,
          interactionsChange: 0,
          orders: 0,
          ordersChange: 0,
          monthlyTargetProgress: 0,
        };
      }

      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      // Faturamento do dia
      const { data: todaySales } = await supabase
        .from("sales")
        .select("amount")
        .eq("company_id", companyId)
        .gte("sale_date", today.toISOString().split("T")[0])
        .lt("sale_date", new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString().split("T")[0]);

      const { data: yesterdaySales } = await supabase
        .from("sales")
        .select("amount")
        .eq("company_id", companyId)
        .gte("sale_date", yesterday.toISOString().split("T")[0])
        .lt("sale_date", today.toISOString().split("T")[0]);

      const dailyRevenue = todaySales?.reduce((sum, sale) => sum + Number(sale.amount), 0) || 0;
      const yesterdayRevenue = yesterdaySales?.reduce((sum, sale) => sum + Number(sale.amount), 0) || 0;
      const dailyRevenueChange = yesterdayRevenue > 0 ? ((dailyRevenue - yesterdayRevenue) / yesterdayRevenue) * 100 : 0;

      // Atendimentos do dia
      const { count: todayInteractions } = await supabase
        .from("customer_interactions")
        .select("*", { count: "exact", head: true })
        .eq("company_id", companyId)
        .gte("created_at", today.toISOString().split("T")[0]);

      const { count: yesterdayInteractions } = await supabase
        .from("customer_interactions")
        .select("*", { count: "exact", head: true })
        .eq("company_id", companyId)
        .gte("created_at", yesterday.toISOString().split("T")[0])
        .lt("created_at", today.toISOString().split("T")[0]);

      const interactionsChange = yesterdayInteractions && yesterdayInteractions > 0 
        ? (((todayInteractions || 0) - yesterdayInteractions) / yesterdayInteractions) * 100 
        : 0;

      // Pedidos do dia
      const { count: todayOrders } = await supabase
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("company_id", companyId)
        .gte("created_at", today.toISOString().split("T")[0]);

      const { count: yesterdayOrders } = await supabase
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("company_id", companyId)
        .gte("created_at", yesterday.toISOString().split("T")[0])
        .lt("created_at", today.toISOString().split("T")[0]);

      const ordersChange = yesterdayOrders && yesterdayOrders > 0 
        ? (((todayOrders || 0) - yesterdayOrders) / yesterdayOrders) * 100 
        : 0;

      // Meta mensal
      const currentMonth = today.getMonth() + 1;
      const currentYear = today.getFullYear();

      const { data: monthlyTarget } = await supabase
        .from("monthly_targets")
        .select("revenue_target")
        .eq("company_id", companyId)
        .eq("year", currentYear)
        .eq("month", currentMonth)
        .single();

      const { data: monthlyRevenue } = await supabase
        .from("sales")
        .select("amount")
        .eq("company_id", companyId)
        .gte("sale_date", `${currentYear}-${currentMonth.toString().padStart(2, "0")}-01`);

      const totalMonthlyRevenue = monthlyRevenue?.reduce((sum, sale) => sum + Number(sale.amount), 0) || 0;
      const monthlyTargetProgress = monthlyTarget?.revenue_target 
        ? (totalMonthlyRevenue / Number(monthlyTarget.revenue_target)) * 100 
        : 0;

      return {
        dailyRevenue,
        dailyRevenueChange,
        interactions: todayInteractions || 0,
        interactionsChange,
        orders: todayOrders || 0,
        ordersChange,
        monthlyTargetProgress,
      };
    },
    enabled: !!companyId,
    refetchInterval: 5 * 60 * 1000, // Atualiza a cada 5 minutos
  });
};

export const useDashboardNotifications = (userId: string | null) => {
  return useQuery({
    queryKey: ["dashboard-notifications", userId],
    queryFn: async (): Promise<DashboardNotification[]> => {
      if (!userId) return [];

      const { data } = await supabase
        .from("notifications")
        .select("id, title, message, type, created_at")
        .eq("user_id", userId)
        .eq("is_read", false)
        .order("created_at", { ascending: false })
        .limit(5);

      return (data || []).map(notification => ({
        ...notification,
        type: notification.type as 'info' | 'warning' | 'error' | 'success'
      }));
    },
    enabled: !!userId,
    refetchInterval: 30 * 1000, // Atualiza a cada 30 segundos
  });
};

export const useModuleKPIs = (companyId: string | null) => {
  return useQuery({
    queryKey: ["module-kpis", companyId],
    queryFn: async (): Promise<ModuleKPIs> => {
      if (!companyId) {
        return {
          marketing: { roas: 0, cac: 0, ctr: 0 },
          comercial: { leads: 0, conversion: 0, nps: 0 },
          producao: { inProduction: 0, delivered: 0, onTimeDelivery: 0 },
          fornecedores: { activeSuppliers: 0, pendingOrders: 0, onTimeDelivery: 0 },
          estoque: { totalItems: 0, lowStock: 0, turnoverRate: 0 },
          financeiro: { monthlyRevenue: 0, targetProgress: 0, breakEven: 0 },
          rh: { employees: 0, attendance: 0, overtime: 0 },
          logistica: { deliveries: 0, onTime: 0, totalKm: 0 },
          relatorios: { dashboards: 12, alerts: 3, insights: 8 },
        };
      }

      // Marketing KPIs
      const { data: campaigns } = await supabase
        .from("marketing_campaigns")
        .select("budget, spent, impressions, clicks, conversions")
        .eq("company_id", companyId)
        .eq("status", "active");

      const totalSpent = campaigns?.reduce((sum, c) => sum + Number(c.spent), 0) || 0;
      const totalConversions = campaigns?.reduce((sum, c) => sum + c.conversions, 0) || 0;
      const totalClicks = campaigns?.reduce((sum, c) => sum + c.clicks, 0) || 0;
      const totalImpressions = campaigns?.reduce((sum, c) => sum + c.impressions, 0) || 0;

      // Comercial KPIs
      const { count: totalLeads } = await supabase
        .from("leads")
        .select("*", { count: "exact", head: true })
        .eq("company_id", companyId);

      const { count: convertedLeads } = await supabase
        .from("leads")
        .select("*", { count: "exact", head: true })
        .eq("company_id", companyId)
        .eq("status", "won");

      // Produção KPIs
      const { count: inProduction } = await supabase
        .from("production_orders")
        .select("*", { count: "exact", head: true })
        .eq("company_id", companyId)
        .in("status", ["pending", "in_progress"]);

      const { count: delivered } = await supabase
        .from("production_orders")
        .select("*", { count: "exact", head: true })
        .eq("company_id", companyId)
        .eq("status", "delivered");

      // Fornecedores KPIs
      const { count: activeSuppliers } = await supabase
        .from("suppliers")
        .select("*", { count: "exact", head: true })
        .eq("company_id", companyId)
        .eq("status", "active");

      const { count: pendingOrders } = await supabase
        .from("purchase_orders")
        .select("*", { count: "exact", head: true })
        .eq("company_id", companyId)
        .eq("status", "pending");

      // Estoque KPIs
      const { data: products } = await supabase
        .from("products")
        .select("stock_quantity, min_stock_quantity")
        .eq("company_id", companyId)
        .eq("is_active", true);

      const totalItems = products?.reduce((sum, p) => sum + p.stock_quantity, 0) || 0;
      const lowStock = products?.filter(p => p.stock_quantity <= p.min_stock_quantity).length || 0;

      // RH KPIs
      const { count: employees } = await supabase
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("company_id", companyId)
        .eq("status", "approved");

      // Logística KPIs
      const today = new Date();
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

      const { count: monthlyDeliveries } = await supabase
        .from("deliveries")
        .select("*", { count: "exact", head: true })
        .eq("company_id", companyId)
        .gte("created_at", startOfMonth.toISOString());

      const { count: onTimeDeliveries } = await supabase
        .from("deliveries")
        .select("*", { count: "exact", head: true })
        .eq("company_id", companyId)
        .eq("status", "delivered")
        .gte("created_at", startOfMonth.toISOString());

      const { data: deliveriesWithDistance } = await supabase
        .from("deliveries")
        .select("distance_km")
        .eq("company_id", companyId)
        .gte("created_at", startOfMonth.toISOString())
        .not("distance_km", "is", null);

      const totalKm = deliveriesWithDistance?.reduce((sum, d) => sum + Number(d.distance_km), 0) || 0;

      // Financeiro KPIs
      const { data: monthlySales } = await supabase
        .from("sales")
        .select("amount")
        .eq("company_id", companyId)
        .gte("sale_date", startOfMonth.toISOString());

      const monthlyRevenue = monthlySales?.reduce((sum, sale) => sum + Number(sale.amount), 0) || 0;

      return {
        marketing: {
          roas: totalSpent > 0 ? monthlyRevenue / totalSpent : 0,
          cac: totalConversions > 0 ? totalSpent / totalConversions : 0,
          ctr: totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0,
        },
        comercial: {
          leads: totalLeads || 0,
          conversion: totalLeads && totalLeads > 0 ? ((convertedLeads || 0) / totalLeads) * 100 : 0,
          nps: 8.7, // Mock até implementar pesquisa NPS
        },
        producao: {
          inProduction: inProduction || 0,
          delivered: delivered || 0,
          onTimeDelivery: 95, // Mock até implementar cálculo de prazo
        },
        fornecedores: {
          activeSuppliers: activeSuppliers || 0,
          pendingOrders: pendingOrders || 0,
          onTimeDelivery: 98, // Mock até implementar cálculo de prazo
        },
        estoque: {
          totalItems: Math.floor(totalItems / 1000 * 10) / 10, // Converter para milhares
          lowStock,
          turnoverRate: 2.3, // Mock até implementar cálculo de giro
        },
        financeiro: {
          monthlyRevenue: monthlyRevenue / 1000, // Converter para milhares
          targetProgress: 103, // Mock até implementar cálculo da meta
          breakEven: 320, // Mock até implementar cálculo do ponto de equilíbrio
        },
        rh: {
          employees: employees || 0,
          attendance: 96, // Mock até implementar cálculo de presença
          overtime: 12, // Mock até implementar cálculo de horas extras
        },
        logistica: {
          deliveries: monthlyDeliveries || 0,
          onTime: monthlyDeliveries && monthlyDeliveries > 0 ? ((onTimeDeliveries || 0) / monthlyDeliveries) * 100 : 0,
          totalKm: totalKm / 1000, // Converter para milhares
        },
        relatorios: {
          dashboards: 12,
          alerts: 3,
          insights: 8,
        },
      };
    },
    enabled: !!companyId,
    refetchInterval: 10 * 60 * 1000, // Atualiza a cada 10 minutos
  });
};

export const useUserProfile = () => {
  return useQuery({
    queryKey: ["user-profile"],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error("Not authenticated");

      const { data: profile } = await supabase
        .from("profiles")
        .select(`
          *,
          companies (
            id,
            code,
            name
          )
        `)
        .eq("user_id", user.user.id)
        .single();

      return profile;
    },
  });
};