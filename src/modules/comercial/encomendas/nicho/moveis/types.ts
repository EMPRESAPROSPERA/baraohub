export type FulfillmentView = 'today' | 'order' | 'supplier';

export type FulfillmentRequirementType =
  | 'stock'
  | 'internal_production'
  | 'supplier_order';

export type FulfillmentStatus =
  | 'pending'
  | 'waiting_stock'
  | 'quoted'
  | 'ordered'
  | 'in_production'
  | 'partially_received'
  | 'received'
  | 'inspection_pending'
  | 'ready'
  | 'blocked'
  | 'cancelled';

export type InspectionStatus = 'not_required' | 'pending' | 'approved' | 'rejected';

export interface FulfillmentRequirement {
  id: string;
  hubCompanyId: string;
  planId: string;
  orderId: string;
  orderItemId: string | null;
  orderNumber: string;
  customerName: string;
  itemDescription: string;
  requirementType: FulfillmentRequirementType;
  status: FulfillmentStatus;
  quantityRequired: number;
  quantityReceived: number;
  ownerId: string | null;
  ownerName: string | null;
  supplierNames: string[];
  supplierCount: number;
  promisedDate: string | null;
  customerPromisedDate: string | null;
  expectedDate: string | null;
  lastFollowUpAt: string | null;
  nextFollowUpAt: string | null;
  inspectionRequired: boolean;
  inspectionStatus: InspectionStatus;
  notes: string | null;
  partialDeliveryAuthorized: boolean;
  partialDeliveryReason: string | null;
  raw: Record<string, unknown>;
}

export interface FulfillmentAllocation {
  id: string;
  requirementId: string;
  supplierId: string | null;
  supplierName: string;
  purchaseOrderId: string | null;
  purchaseOrderItemId: string | null;
  quantityAllocated: number;
  quantityReceived: number;
  unitCost: number | null;
  expectedDate: string | null;
  status: string;
}

export interface FulfillmentEvent {
  id: string;
  requirementId: string;
  eventType: string;
  notes: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  createdByName: string | null;
}

export interface RequirementUpdate {
  id?: string;
  order_item_id: string;
  requirement_type: FulfillmentRequirementType;
  description: string;
  quantity_required: number;
  responsible_user_id: string | null;
  status?: FulfillmentStatus;
  promised_date: string | null;
  required_date: string | null;
  next_follow_up_at: string | null;
  notes: string | null;
  catalog_item_id?: string | null;
}

export interface AllocationUpdate {
  id?: string;
  requirement_id: string;
  supplier_id: string | null;
  purchase_order_id: string | null;
  purchase_order_item_id: string | null;
  quantity_allocated: number;
  unit_cost: number | null;
  expected_date: string | null;
  status?: string;
}

export interface SupplierOption {
  id: string;
  name: string;
}

export type FulfillmentRiskCode =
  | 'overdue'
  | 'missing_supplier'
  | 'missing_eta'
  | 'missing_follow_up';

export interface FulfillmentRisk {
  code: FulfillmentRiskCode;
  label: string;
  severity: 'warning' | 'critical';
}
