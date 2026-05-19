import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface MoveisProductionOrder {
  id: string;
  hub_company_id: string;
  status: string;
  crm_quote_id: string | null;
  customer_id: string | null;
  expected_finish_date: string | null;
  production_started_at: string | null;
  production_paused_at: string | null;
  production_finished_at: string | null;
  total_pause_time_minutes: number | null;
  payment_terms: string | null;
  issue_notes: string | null;
  created_at: string;
  quote_number: string | null;
  order_number: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_full_address: string | null;
  street_type: string | null;
  street_name: string | null;
  customer_address_number: string | null;
  customer_neighborhood: string | null;
  customer_city: string | null;
  customer_state: string | null;
  customer_zip_code: string | null;
  item_name: string | null;
  item_sku: string | null;
  item_description_raw: string | null;
  item_quantity: number | null;
  item_count: number | null;
  current_step_name: string | null;
  current_step_order: number | null;
  current_step_assigned_to: string | null;
  current_step_responsible_name: string | null;
  responsible_name: string | null;
  responsible_id: string | null;
  total_steps: number;
  completed_steps: number;
  completed_productive_steps: number;
  salesperson_name: string | null;
  item_principal: string | null;
  quantidade_total: number | null;
}

export function shortOsNumber(id: string): string {
  return `OS-${id.slice(0, 8).toUpperCase()}`;
}

export interface ParsedItemDescription {
  finish?: string;
  measurement?: string;
}

export function parseItemDescription(raw: string | null | undefined): ParsedItemDescription {
  if (!raw) return {};
  try {
    const obj = typeof raw === "string" ? JSON.parse(raw) : raw;
    return {
      finish: obj?.furniture_finish || obj?.description_manual || undefined,
      measurement: obj?.measurement || undefined,
    };
  } catch {
    return {};
  }
}

export function useMoveisProductionOrders(companyId: string | undefined) {
  return useQuery({
    queryKey: ["moveis-production-orders", companyId],
    queryFn: async () => {
      if (!companyId) return [] as MoveisProductionOrder[];
      const { data, error } = await supabase
        .from("vw_mod_production_orders_moveis" as any)
        .select("*")
        .eq("hub_company_id", companyId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as MoveisProductionOrder[];
    },
    enabled: !!companyId,
  });
}

export interface MoveisOrderStep {
  id: string;
  step_name: string;
  step_order: number;
  is_completed: boolean;
  completed_at: string | null;
  completed_by: string | null;
  assigned_to: string | null;
  vendor_observation: string | null;
  executor_observation: string | null;
}

export function useMoveisOrderSteps(orderId: string | undefined) {
  return useQuery({
    queryKey: ["moveis-order-steps", orderId],
    queryFn: async () => {
      if (!orderId) return [] as MoveisOrderStep[];
      const { data, error } = await supabase
        .from("vw_mod_production_order_steps" as any)
        .select("*")
        .eq("production_order_id", orderId)
        .order("step_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as MoveisOrderStep[];
    },
    enabled: !!orderId,
  });
}

export interface MoveisOrderItem {
  id: string;
  product_name: string;
  product_sku: string | null;
  quantity: number;
  description: string | null;
  notes: string | null;
  status?: string;
  started_at?: string | null;
  finished_at?: string | null;
  assigned_to_name?: string | null;
  total_steps?: number;
  completed_steps?: number;
  completed_productive_steps?: number;
  next_step_name?: string | null;
  next_step_order?: number | null;
}

export function useMoveisOrderItems(orderId: string | undefined) {
  return useQuery({
    queryKey: ["moveis-order-items", orderId],
    queryFn: async () => {
      if (!orderId) return [] as MoveisOrderItem[];
      const { data, error } = await supabase
        .from("vw_mod_production_order_items_moveis" as any)
        .select("*")
        .eq("production_order_id", orderId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as MoveisOrderItem[];
    },
    enabled: !!orderId,
  });
}

export function useMoveisOrderStepsByItem(itemId: string | undefined) {
  return useQuery({
    queryKey: ["moveis-order-steps-item", itemId],
    queryFn: async () => {
      if (!itemId) return [] as MoveisOrderStep[];
      const { data, error } = await supabase
        .from("vw_mod_production_order_steps" as any)
        .select("*")
        .eq("order_item_id", itemId)
        .order("step_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as MoveisOrderStep[];
    },
    enabled: !!itemId,
  });
}
