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
  gestaoInterna: {
    reunioes: number;
    acoes: number;
    concluidas: number;
  };
}

// OTIMIZAÇÃO: Usar RPC consolidado ao invés de múltiplas queries sequenciais
export const useDashboardMetrics = (companyId: string | null, userRole?: string) => {
  console.log('[useDashboardMetrics] 🎯 Hook chamado:', {
    companyId: companyId || 'NULO',
    userRole: userRole || 'NULO',
    enabled: !!(companyId && userRole)
  });

  return useQuery({
    queryKey: ["dashboard-metrics", companyId, userRole],
    queryFn: async (): Promise<DashboardMetrics> => {
      console.log('[useDashboardMetrics] 🔍 QueryFn executando...');

      if (!companyId || !userRole) {
        console.log('[useDashboardMetrics] ⚠️ Retornando zeros - Falta companyId ou userRole');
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

      console.log('[useDashboardMetrics] 🚀 Chamando RPC get_dashboard_metrics...');

      // Uma única chamada RPC otimizada ao invés de 8+ queries sequenciais
      const { data, error } = await supabase
        .rpc('get_dashboard_metrics', {
          p_company_id: companyId,
          p_user_role: userRole
        });

      if (error) {
        console.error('[useDashboardMetrics] ❌ Erro ao buscar métricas:', error);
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

      const result = data?.[0];
      
      console.log('[useDashboardMetrics] ✅ Métricas carregadas:', result);

      return {
        dailyRevenue: Number(result?.daily_revenue || 0),
        dailyRevenueChange: Number(result?.daily_revenue_change || 0),
        interactions: Number(result?.interactions || 0),
        interactionsChange: Number(result?.interactions_change || 0),
        orders: Number(result?.orders || 0),
        ordersChange: Number(result?.orders_change || 0),
        monthlyTargetProgress: Number(result?.monthly_target_progress || 0),
      };
    },
    enabled: !!companyId && !!userRole,
    staleTime: 5 * 60 * 1000, // 5 minutos - dados permanecem "frescos"
    gcTime: 10 * 60 * 1000, // 10 minutos - cache persiste
    refetchOnWindowFocus: false, // Não refetch ao focar janela
    refetchOnReconnect: false, // Não refetch ao reconectar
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
    staleTime: 5 * 60 * 1000, // 5 minutos
    gcTime: 10 * 60 * 1000, // 10 minutos - cache persiste
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
};

export const useModuleKPIs = (companyId: string | null, userRole?: string) => {
  console.log('[useModuleKPIs] 🎯 Hook chamado:', { 
    companyId: companyId || 'NULO', 
    userRole: userRole || 'NULO',
    enabled: !!companyId
  });

  return useQuery({
    queryKey: ["module-kpis", companyId, userRole],
    queryFn: async (): Promise<ModuleKPIs> => {
      console.log('[useModuleKPIs] 🔍 QueryFn executando...', { companyId, userRole });
      
      if (!companyId) {
        console.log('[useModuleKPIs] ❌ companyId é null - retornando zeros');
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
          gestaoInterna: { reunioes: 0, acoes: 0, concluidas: 0 },
        };
      }

      // Define role-based access permissions
      const isAdmin = userRole === 'superadmin' || userRole === 'admin_grupo' || userRole === 'gerente_geral';
      
      console.log('[useModuleKPIs] 🔐 Permissões:', { userRole, isAdmin });
      
      const isModuleManager = (module: string) => {
        const roleModuleMap: Record<string, string[]> = {
          'marketing': ['gerente_marketing'],
          'comercial': ['gerente_comercial'],
          'producao': ['gerente_producao'],
          'fornecedores': ['gerente_producao', 'gerente_comercial'],
          'estoque': ['gerente_producao', 'gerente_comercial'],
          'financeiro': ['gerente_financeiro'],
          'rh': ['gerente_rh'],
          'logistica': ['gerente_logistica'],
          'relatorios': ['gerente_geral', 'gerente_financeiro'],
          'gestaoInterna': ['gerente_geral'],
        };
        const hasAccess = isAdmin || roleModuleMap[module]?.includes(userRole || '') || userRole === 'colaborador';
        console.log(`[useModuleKPIs] 🔍 isModuleManager('${module}'):`, hasAccess);
        return hasAccess;
      };

      // OTIMIZAÇÃO: Executar queries em paralelo com Promise.all
      const [
        campaigns,
        totalLeads,
        convertedLeads,
        inProduction,
        delivered,
        completedOrders,
        activeSuppliers,
        pendingOrders,
        allDeliveries,
        products,
        employees,
        monthlyDeliveries,
        onTimeDeliveries,
        deliveriesWithDistance,
        monthlySales,
        monthlyTarget,
        reunioes,
        acoes
      ] = await Promise.all([
        // ↓ Queries em paralelo abaixo ↓
        // Marketing
        isModuleManager('marketing') ? supabase
          .from("mod_marketing_campanhas")
          .select("budget, spent, impressions, clicks, conversions")
          .eq("hub_company_id", companyId)
          .eq("status", "active") : Promise.resolve({ data: null }),
        
        // Comercial
        isModuleManager('comercial') ? supabase
          .from("mod_marketing_leads")
          .select("*", { count: "exact", head: true })
          .eq("hub_company_id", companyId) : Promise.resolve({ count: null }),
        
        isModuleManager('comercial') ? supabase
          .from("mod_marketing_leads")
          .select("*", { count: "exact", head: true })
          .eq("hub_company_id", companyId)
          .eq("status", "won") : Promise.resolve({ count: null }),
        
        // Produção - ✅ CORRIGIDO: Status reais do sistema
        isModuleManager('producao') ? supabase
          .from("production_orders")
          .select("*", { count: "exact", head: true })
          .eq("hub_company_id", companyId)
          .in("status", ["aguardando", "separacao", "produzindo", "quality_check"]) : Promise.resolve({ count: null }),
        
        isModuleManager('producao') ? supabase
          .from("production_orders")
          .select("*", { count: "exact", head: true })
          .eq("hub_company_id", companyId)
          .eq("status", "completed") : Promise.resolve({ count: null }),
        
        isModuleManager('producao') ? supabase
          .from("production_orders")
          .select("finish_date, expected_finish_date")
          .eq("hub_company_id", companyId)
          .not("finish_date", "is", null)
          .not("expected_finish_date", "is", null) : Promise.resolve({ data: null }),
        
        // Fornecedores
        isModuleManager('fornecedores') ? supabase
          .from("suppliers")
          .select("*", { count: "exact", head: true })
          .eq("hub_company_id", companyId)
          .eq("status", "active") : Promise.resolve({ count: null }),
        
        isModuleManager('fornecedores') ? supabase
          .from("purchase_orders")
          .select("*", { count: "exact", head: true })
          .eq("hub_company_id", companyId)
          .eq("status", "pending") : Promise.resolve({ count: null }),
        
        isModuleManager('fornecedores') ? supabase
          .from("purchase_orders")
          .select("delivery_date, expected_delivery_date")
          .eq("hub_company_id", companyId)
          .not("delivery_date", "is", null)
          .not("expected_delivery_date", "is", null) : Promise.resolve({ data: null }),
        
        // Estoque - buscar dados completos para calcular peças e m³
        isModuleManager('estoque') ? supabase
          .from("mod_estoque_produto")
          .select("stock_quantity, min_stock_quantity, unit_of_measure, wood_essence, wood_caliber, wood_length")
          .eq("hub_company_id", companyId)
          .eq("is_active", true) : Promise.resolve({ data: null }),
        
        // RH - ✅ CORRIGIDO: Buscar de hr_employees (usa company_id)
        isModuleManager('rh') ? supabase
          .from("hr_employees")
          .select("*", { count: "exact", head: true })
          .eq("company_id", companyId)
          .eq("is_archived", false) : Promise.resolve({ count: null }),
        
        // Logística
        isModuleManager('logistica') ? supabase
          .from("deliveries")
          .select("*", { count: "exact", head: true })
          .eq("hub_company_id", companyId)
          .gte("created_at", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()) : Promise.resolve({ count: null }),
        
        isModuleManager('logistica') ? supabase
          .from("deliveries")
          .select("*", { count: "exact", head: true })
          .eq("hub_company_id", companyId)
          .eq("status", "delivered")
          .gte("created_at", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()) : Promise.resolve({ count: null }),
        
        isModuleManager('logistica') ? supabase
          .from("deliveries")
          .select("distance_km")
          .eq("hub_company_id", companyId)
          .gte("created_at", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString())
          .not("distance_km", "is", null) : Promise.resolve({ data: null }),
        
        // Financeiro
        isModuleManager('financeiro') ? supabase
          .from("sales")
          .select("amount")
          .eq("hub_company_id", companyId)
          .gte("sale_date", `${new Date().getFullYear()}-${(new Date().getMonth() + 1).toString().padStart(2, "0")}-01`) : Promise.resolve({ data: null }),
        
        isModuleManager('financeiro') ? supabase
          .from("monthly_targets")
          .select("revenue_target")
          .eq("hub_company_id", companyId)
          .eq("year", new Date().getFullYear())
          .eq("month", new Date().getMonth() + 1)
          .maybeSingle() : Promise.resolve({ data: null }),
        
        // Gestão Interna
        isModuleManager('gestaoInterna') ? supabase
          .from("mod_gestao_reunioes")
          .select("*", { count: "exact", head: true })
          .eq("hub_company_id", companyId) : Promise.resolve({ count: null }),
        
        isModuleManager('gestaoInterna') ? supabase
          .from("mod_gestao_planos_acao")
          .select("id, status")
          .eq("hub_company_id", companyId) : Promise.resolve({ data: null })
      ]);

      console.log('[useModuleKPIs] 📊 Resultados das queries:', {
        'reunioes.count': (reunioes as any)?.count,
        'totalLeads.count': (totalLeads as any)?.count,
        'products.data?.length': (products as any)?.data?.length,
        'activeSuppliers.count': (activeSuppliers as any)?.count,
        'monthlyDeliveries.count': (monthlyDeliveries as any)?.count,
      });

      // Processar KPIs usando dados já carregados em paralelo
      const marketingKPIs = { roas: 0, cac: 0, ctr: 0 };
      if (isModuleManager('marketing') && campaigns.data) {
        const totalSpent = campaigns.data.reduce((sum, c) => sum + Number(c.spent), 0) || 0;
        const totalConversions = campaigns.data.reduce((sum, c) => sum + c.conversions, 0) || 0;
        const totalClicks = campaigns.data.reduce((sum, c) => sum + c.clicks, 0) || 0;
        const totalImpressions = campaigns.data.reduce((sum, c) => sum + c.impressions, 0) || 0;
        const monthlyRevenueForRoas = monthlySales.data?.reduce((sum, sale) => sum + Number(sale.amount), 0) || 0;

        marketingKPIs.roas = totalSpent > 0 ? monthlyRevenueForRoas / totalSpent : 0;
        marketingKPIs.cac = totalConversions > 0 ? totalSpent / totalConversions : 0;
        marketingKPIs.ctr = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
      }

      const comercialKPIs = {
        leads: totalLeads.count || 0,
        conversion: totalLeads.count && totalLeads.count > 0 ? ((convertedLeads.count || 0) / totalLeads.count) * 100 : 0,
        nps: 8.7
      };

      const producaoKPIs = {
        inProduction: inProduction.count || 0,
        delivered: delivered.count || 0,
        onTimeDelivery: completedOrders.data ? Math.round(
          (completedOrders.data.filter(order => 
            new Date(order.finish_date) <= new Date(order.expected_finish_date)
          ).length / completedOrders.data.length) * 100
        ) : 0
      };

      const fornecedoresKPIs = {
        activeSuppliers: activeSuppliers.count || 0,
        pendingOrders: pendingOrders.count || 0,
        onTimeDelivery: allDeliveries.data ? Math.round(
          (allDeliveries.data.filter(d => 
            new Date(d.delivery_date) <= new Date(d.expected_delivery_date)
          ).length / allDeliveries.data.length) * 100
        ) : 0
      };

      // Calcular métricas de estoque incluindo peças e m³
      const calculateStockMetrics = () => {
        if (!products.data) return { 
          totalItems: 0, 
          lowStock: 0, 
          totalPieces: 0,
          cubicMetersByEssence: {},
          turnoverRate: 2.3 
        };

        let totalPieces = 0;
        const cubicMetersByEssence: Record<string, { totalM3: number; totalPieces: number }> = {};

        products.data.forEach(product => {
          // Contar produtos em unidades (peças)
          if (product.unit_of_measure === 'un') {
            totalPieces += product.stock_quantity || 0;
          }

          // Calcular m³ por essência
          if (product.wood_essence && product.stock_quantity > 0) {
            const essence = product.wood_essence.toUpperCase().trim();
            if (!essence) return;

            if (!cubicMetersByEssence[essence]) {
              cubicMetersByEssence[essence] = { totalM3: 0, totalPieces: 0 };
            }

            const quantity = product.stock_quantity || 0;

            // Para m² (Deck, Forro) - converter para m³
            if (product.unit_of_measure === 'm2') {
              const volume = quantity * 0.025; // espessura padrão 2.5cm
              cubicMetersByEssence[essence].totalM3 += volume;
              cubicMetersByEssence[essence].totalPieces += Math.floor(quantity);
            } 
            // Para m³ direto
            else if (product.unit_of_measure === 'm3') {
              cubicMetersByEssence[essence].totalM3 += quantity;
            }
            // Para produtos com bitola (Caibro, Viga, etc)
            else if (product.wood_caliber && product.unit_of_measure !== 'un') {
              const caliberRaw = (product.wood_caliber || '').toString();
              const nums = caliberRaw.replace(/,/g, '.').match(/\d+(?:[.,]\d+)?/g) || [];
              
              const widthCm = nums[0] ? parseFloat(nums[0]) : undefined;
              const heightCm = nums[1] ? parseFloat(nums[1]) : undefined;
              let lengthM = typeof product.wood_length === 'number' ? product.wood_length : undefined;
              if (!lengthM && nums[2]) lengthM = parseFloat(nums[2]);

              if (widthCm && heightCm && lengthM) {
                const width = widthCm / 100;   // cm -> m
                const height = heightCm / 100; // cm -> m
                const volume = width * height * lengthM * quantity;
                cubicMetersByEssence[essence].totalM3 += volume;
                cubicMetersByEssence[essence].totalPieces += quantity;
              }
            }
          }
        });

        return {
          totalItems: Math.floor(products.data.reduce((sum, p) => sum + p.stock_quantity, 0) / 1000 * 10) / 10,
          lowStock: products.data.filter(p => p.stock_quantity <= p.min_stock_quantity).length,
          totalPieces,
          cubicMetersByEssence,
          turnoverRate: 2.3
        };
      };

      const estoqueKPIs = calculateStockMetrics();

      const rhKPIs = {
        employees: employees.count || 0,
        attendance: 96,
        overtime: 12
      };

      const logisticaKPIs = {
        deliveries: monthlyDeliveries.count || 0,
        onTime: monthlyDeliveries.count && monthlyDeliveries.count > 0 ? ((onTimeDeliveries.count || 0) / monthlyDeliveries.count) * 100 : 0,
        totalKm: deliveriesWithDistance.data ? deliveriesWithDistance.data.reduce((sum, d) => sum + Number(d.distance_km), 0) / 1000 : 0
      };

      const monthlyRevenueValue = monthlySales.data?.reduce((sum, sale) => sum + Number(sale.amount), 0) || 0;
      const financeiroKPIs = {
        monthlyRevenue: monthlyRevenueValue / 1000,
        targetProgress: monthlyTarget.data?.revenue_target 
          ? (monthlyRevenueValue / Number(monthlyTarget.data.revenue_target)) * 100 
          : 0,
        breakEven: 320
      };

      // Gestão Interna KPIs
      const totalAcoes = acoes.data?.length || 0;
      const acoesCompleted = acoes.data?.filter(acao => acao.status === 'concluida').length || 0;
      const gestaoInternaKPIs = {
        reunioes: reunioes.count || 0,
        acoes: totalAcoes,
        concluidas: acoesCompleted
      };

      // Relatórios KPIs - Only accessible by managers and admins
      const relatoriosKPIs = { dashboards: 0, alerts: 0, insights: 0 };
      
      if (isModuleManager('relatorios')) {
        relatoriosKPIs.dashboards = 12;
        relatoriosKPIs.alerts = 3;
        relatoriosKPIs.insights = 8;
      }

      const result = {
        marketing: marketingKPIs,
        comercial: comercialKPIs,
        producao: producaoKPIs,
        fornecedores: fornecedoresKPIs,
        estoque: estoqueKPIs,
        financeiro: financeiroKPIs,
        rh: rhKPIs,
        logistica: logisticaKPIs,
        relatorios: relatoriosKPIs,
        gestaoInterna: gestaoInternaKPIs,
      };

      console.log('[useModuleKPIs] ✅ KPIs calculados:', {
        gestaoInterna: gestaoInternaKPIs,
        comercial: comercialKPIs,
        logistica: logisticaKPIs,
        estoque: estoqueKPIs,
        fornecedores: fornecedoresKPIs,
        totais: {
          reunioes: reunioes.count,
          acoes: acoes.data?.length,
          leads: totalLeads.count,
          products: products.data?.length,
          suppliers: activeSuppliers.count,
          deliveries: monthlyDeliveries.count
        }
      });

      return result;
    },
    enabled: !!companyId,
    staleTime: 10 * 60 * 1000, // Cache por 10 minutos
    refetchInterval: false, // Desabilitar polling - usar manual refetch
  });
};

export const useUserProfile = () => {
  return useQuery({
    queryKey: ["user-profile"],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error("Not authenticated");

      console.log('[useUserProfile] 🔍 Buscando perfil para user:', user.user.id);

      // CORRIGIDO: core_profiles não tem mais company_id no novo sistema multi-tenant
      // Remover join com companies que não existe mais
      const { data: profile, error } = await supabase
        .from("core_profiles")
        .select("*")
        .eq("user_id", user.user.id)
        .maybeSingle();

      if (error) {
        console.error('[useUserProfile] ❌ Erro ao buscar perfil:', error);
        throw error;
      }

      console.log('[useUserProfile] ✅ Perfil carregado:', profile);

      return profile;
    },
  });
};