/**
 * Dashboard Service - Business logic for dashboard data
 * Centralizes all dashboard-related API calls and transformations
 */

import { supabase } from '../supabase-client';
import type { DashboardMetrics, DashboardNotification, ModuleKPIs } from '../types/dashboard';

export class DashboardService {
  /**
   * Fetches daily metrics for the dashboard
   * @param companyId - Company identifier
   * @returns Promise with daily metrics data
   */
  static async getDashboardMetrics(companyId: string): Promise<DashboardMetrics> {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Daily revenue calculation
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

    // Customer interactions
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

    // Orders count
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

    // Monthly target progress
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
  }

  /**
   * Fetches unread notifications for user
   * @param userId - User identifier
   * @returns Promise with notifications array
   */
  static async getNotifications(userId: string): Promise<DashboardNotification[]> {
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
  }

  /**
   * Fetches KPIs for all modules
   * @param companyId - Company identifier
   * @returns Promise with module KPIs
   */
  static async getModuleKPIs(companyId: string): Promise<ModuleKPIs> {
    // TODO: Implement the actual logic to fetch KPIs from the database
    // This is a placeholder implementation
    // const { data: marketing } = await supabase
    //   .from('marketing_kpis')
    //   .select('roas, cac, ctr')
    //   .eq('company_id', companyId)
    //   .single();

    // const { data: comercial } = await supabase
    //   .from('comercial_kpis')
    //   .select('leads, conversion, nps')
    //   .eq('company_id', companyId)
    //   .single();

    // const { data: producao } = await supabase
    //   .from('producao_kpis')
    //   .select('inProduction, delivered, onTimeDelivery')
    //   .eq('company_id', companyId)
    //   .single();

    // const { data: fornecedores } = await supabase
    //   .from('fornecedores_kpis')
    //   .select('activeSuppliers, pendingOrders, onTimeDelivery')
    //   .eq('company_id', companyId)
    //   .single();

    // const { data: estoque } = await supabase
    //   .from('estoque_kpis')
    //   .select('totalItems, lowStock, turnoverRate')
    //   .eq('company_id', companyId)
    //   .single();

    // const { data: financeiro } = await supabase
    //   .from('financeiro_kpis')
    //   .select('monthlyRevenue, targetProgress, breakEven')
    //   .eq('company_id', companyId)
    //   .single();

    // const { data: rh } = await supabase
    //   .from('rh_kpis')
    //   .select('employees, attendance, overtime')
    //   .eq('company_id', companyId)
    //   .single();

    // const { data: logistica } = await supabase
    //   .from('logistica_kpis')
    //   .select('deliveries, onTime, totalKm')
    //   .eq('company_id', companyId)
    //   .single();

    // const { data: relatorios } = await supabase
    //   .from('relatorios_kpis')
    //   .select('dashboards, alerts, insights')
    //   .eq('company_id', companyId)
    //   .single();
    // Moving complex KPI logic to service layer for better organization
    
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
}
