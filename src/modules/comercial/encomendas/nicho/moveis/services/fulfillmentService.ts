import { supabase } from '@/integrations/supabase/client';
import type {
  AllocationUpdate,
  FulfillmentAllocation,
  FulfillmentEvent,
  FulfillmentRequirement,
  FulfillmentRequirementType,
  FulfillmentStatus,
  InspectionStatus,
  RequirementUpdate,
  SupplierOption,
} from '../types';

type DbRow = Record<string, unknown>;

function textValue(row: DbRow, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === 'string' && value.trim()) return value;
  }
  return null;
}

function numberValue(row: DbRow, ...keys: string[]): number {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value);
  }
  return 0;
}

function booleanValue(row: DbRow, ...keys: string[]): boolean {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === 'boolean') return value;
    if (value === 'true' || value === 1) return true;
  }
  return false;
}

function stringList(row: DbRow, ...keys: string[]): string[] {
  for (const key of keys) {
    const value = row[key];
    if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
    if (typeof value === 'string' && value.trim()) return value.split(',').map((item) => item.trim());
  }
  return [];
}

function normalizeRequirement(row: DbRow): FulfillmentRequirement {
  const supplierNames = stringList(row, 'supplier_names', 'suppliers');
  return {
    id: textValue(row, 'requirement_id', 'id') || '',
    hubCompanyId: textValue(row, 'hub_company_id') || '',
    planId: textValue(row, 'plan_id') || '',
    orderId: textValue(row, 'order_id', 'production_order_id') || '',
    orderItemId: textValue(row, 'order_item_id'),
    orderNumber: textValue(row, 'order_number', 'production_order_number', 'external_order_number') || 'Sem número',
    customerName: textValue(row, 'customer_name', 'client_name') || 'Cliente não informado',
    itemDescription: textValue(row, 'item_description', 'requirement_description', 'description') || 'Item sem descrição',
    requirementType: (textValue(row, 'requirement_type') || 'supplier_order') as FulfillmentRequirementType,
    status: (textValue(row, 'status', 'requirement_status') || 'pending') as FulfillmentStatus,
    quantityRequired: numberValue(row, 'quantity_required', 'required_quantity', 'quantity'),
    quantityReceived: numberValue(row, 'quantity_received', 'received_quantity'),
    ownerId: textValue(row, 'owner_id', 'responsible_id', 'responsible_user_id'),
    ownerName: textValue(row, 'owner_name', 'responsible_name'),
    supplierNames,
    supplierCount: numberValue(row, 'supplier_count') || supplierNames.length,
    promisedDate: textValue(row, 'promised_date'),
    customerPromisedDate: textValue(row, 'customer_promised_date'),
    expectedDate: textValue(row, 'expected_date', 'forecast_date', 'supplier_expected_date', 'latest_expected_date', 'required_date'),
    lastFollowUpAt: textValue(row, 'last_follow_up_at'),
    nextFollowUpAt: textValue(row, 'next_follow_up_at'),
    inspectionRequired: booleanValue(row, 'inspection_required', 'is_inspection_required'),
    inspectionStatus: (textValue(row, 'inspection_status') || 'pending') as InspectionStatus,
    notes: textValue(row, 'notes', 'observations'),
    partialDeliveryAuthorized: booleanValue(row, 'partial_delivery_authorized') || Boolean(textValue(row, 'partial_delivery_authorized_at')),
    partialDeliveryReason: textValue(row, 'partial_delivery_reason'),
    raw: row,
  };
}

function normalizeAllocation(row: DbRow): FulfillmentAllocation {
  return {
    id: textValue(row, 'allocation_id', 'id') || '',
    requirementId: textValue(row, 'requirement_id') || '',
    supplierId: textValue(row, 'supplier_id'),
    supplierName: textValue(row, 'supplier_name') || 'Fornecedor não definido',
    purchaseOrderId: textValue(row, 'purchase_order_id'),
    purchaseOrderItemId: textValue(row, 'purchase_order_item_id'),
    quantityAllocated: numberValue(row, 'quantity_allocated', 'allocated_quantity'),
    quantityReceived: numberValue(row, 'quantity_received', 'received_quantity'),
    unitCost: row.unit_cost == null ? null : numberValue(row, 'unit_cost'),
    expectedDate: textValue(row, 'expected_date', 'forecast_date'),
    status: textValue(row, 'status', 'allocation_status') || 'pending',
  };
}

function normalizeEvent(row: DbRow): FulfillmentEvent {
  const metadata = row.metadata;
  return {
    id: textValue(row, 'event_id', 'id') || '',
    requirementId: textValue(row, 'requirement_id') || '',
    eventType: textValue(row, 'event_type', 'type') || 'updated',
    notes: textValue(row, 'notes', 'description'),
    metadata: metadata && typeof metadata === 'object' && !Array.isArray(metadata) ? metadata as DbRow : {},
    createdAt: textValue(row, 'created_at') || new Date(0).toISOString(),
    createdByName: textValue(row, 'created_by_name', 'actor_name'),
  };
}

function assertSuccess(error: { message?: string } | null): void {
  if (error) throw new Error(error.message || 'Não foi possível concluir a operação.');
}

export async function fetchFulfillmentRequirements(companyId: string) {
  const result = await supabase
    .from('vw_mod_supply_order_fulfillment' as never)
    .select('*')
    .eq('hub_company_id', companyId)
    .order('promised_date', { ascending: true, nullsFirst: false });
  assertSuccess(result.error);
  return ((result.data || []) as DbRow[]).map(normalizeRequirement).filter((row) => row.id);
}

export async function fetchFulfillmentAllocations(requirementId: string) {
  const result = await supabase
    .from('vw_mod_supply_order_fulfillment_allocations' as never)
    .select('*')
    .eq('requirement_id', requirementId)
    .order('created_at', { ascending: true });
  assertSuccess(result.error);
  return ((result.data || []) as DbRow[]).map(normalizeAllocation);
}

export async function fetchCompanyFulfillmentAllocations(companyId: string) {
  const result = await supabase
    .from('vw_mod_supply_order_fulfillment_allocations' as never)
    .select('*')
    .eq('hub_company_id', companyId)
    .order('created_at', { ascending: true });
  assertSuccess(result.error);
  return ((result.data || []) as DbRow[]).map(normalizeAllocation);
}

export async function fetchFulfillmentEvents(requirementId: string) {
  const result = await supabase
    .from('vw_mod_supply_order_fulfillment_events' as never)
    .select('*')
    .eq('requirement_id', requirementId)
    .order('created_at', { ascending: false });
  assertSuccess(result.error);
  return ((result.data || []) as DbRow[]).map(normalizeEvent);
}

export async function fetchFulfillmentSuppliers(companyId: string): Promise<SupplierOption[]> {
  const result = await supabase
    .from('vw_mod_supply_fornecedores')
    .select('id, name')
    .eq('hub_company_id', companyId)
    .eq('status', 'active')
    .order('name');
  assertSuccess(result.error);
  return (result.data || []).flatMap((row) => row.id && row.name ? [{ id: row.id, name: row.name }] : []);
}

export async function updateRequirement(payload: RequirementUpdate) {
  const result = await supabase.rpc('upsert_moveis_fulfillment_requirement' as never, {
    p_payload: payload,
  } as never);
  assertSuccess(result.error);
}

export async function updateAllocation(payload: AllocationUpdate) {
  const result = await supabase.rpc('upsert_moveis_fulfillment_allocation' as never, {
    p_payload: payload,
  } as never);
  assertSuccess(result.error);
}

export async function recordFollowUp(requirementId: string, notes: string) {
  const result = await supabase.rpc('record_moveis_fulfillment_event' as never, {
    p_requirement_id: requirementId,
    p_event_type: 'follow_up',
    p_notes: notes,
    p_metadata: { channel: 'manual' },
  } as never);
  assertSuccess(result.error);
}

export async function recordReceipt(allocationId: string, quantity: number, document?: string) {
  const result = await supabase.rpc('record_moveis_fulfillment_receipt' as never, {
    p_allocation_id: allocationId,
    p_quantity: quantity,
    p_document: document ? { reference: document } : null,
  } as never);
  assertSuccess(result.error);
}

export async function completeInternalRequirement(requirementId: string) {
  const result = await supabase.rpc('complete_moveis_internal_requirement' as never, {
    p_requirement_id: requirementId,
  } as never);
  assertSuccess(result.error);
}

export async function updatePlanPromisedDate(planId: string, promisedDate: string) {
  const result = await supabase.rpc('update_moveis_fulfillment_plan_promised_date' as never, {
    p_plan_id: planId,
    p_promised_date: promisedDate,
  } as never);
  assertSuccess(result.error);
}

export async function inspectRequirement(
  requirementId: string,
  approved: boolean,
  notes: string,
) {
  const result = await supabase.rpc('inspect_moveis_fulfillment_requirement' as never, {
    p_requirement_id: requirementId,
    p_approved: approved,
    p_notes: notes || null,
    p_attachments: [],
  } as never);
  assertSuccess(result.error);
}

export async function authorizePartialDelivery(orderId: string, reason: string) {
  const result = await supabase.rpc('authorize_moveis_partial_delivery' as never, {
    p_order_id: orderId,
    p_reason: reason,
  } as never);
  assertSuccess(result.error);
}
