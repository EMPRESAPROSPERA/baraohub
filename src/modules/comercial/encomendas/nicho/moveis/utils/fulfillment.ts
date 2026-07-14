import type {
  FulfillmentAllocation,
  FulfillmentRequirement,
  FulfillmentRisk,
  FulfillmentStatus,
  FulfillmentView,
} from '../types';

const FINAL_STATUSES = new Set<FulfillmentStatus>(['ready', 'cancelled']);
const PROTECTED_OPERATIONAL_STATUSES = new Set<FulfillmentStatus>([
  'partially_received',
  'received',
  'inspection_pending',
  'ready',
]);

function startOfLocalDay(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function parseLocalDate(value: string | null): Date | null {
  if (!value) return null;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const parsed = new Date(dateOnly ? `${value}T00:00:00` : value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function isRequirementReady(requirement: FulfillmentRequirement): boolean {
  if (requirement.status === 'cancelled') return true;
  if (requirement.status !== 'ready') return false;
  if (requirement.requirementType === 'supplier_order') {
    return (
      requirement.quantityReceived >= requirement.quantityRequired
      && requirement.inspectionStatus === 'approved'
    );
  }
  return !requirement.inspectionRequired || requirement.inspectionStatus === 'approved';
}

export function isManualStatusAllowed(
  _requirementType: FulfillmentRequirement['requirementType'],
  status: FulfillmentStatus,
): boolean {
  return !PROTECTED_OPERATIONAL_STATUSES.has(status);
}

export function getManualStatusUpdate(
  requirementType: FulfillmentRequirement['requirementType'],
  status: FulfillmentStatus,
): FulfillmentStatus | undefined {
  return isManualStatusAllowed(requirementType, status) ? status : undefined;
}

export function getStockRequirementValidationError(
  requirementType: FulfillmentRequirement['requirementType'],
  catalogItemId: string,
  requestedQuantity: number,
  availableQuantity: number,
): string | null {
  if (requirementType !== 'stock') return null;
  if (!catalogItemId) return 'Selecione um produto do catálogo para reservar no estoque.';
  if (!Number.isFinite(requestedQuantity) || requestedQuantity <= 0) {
    return 'Informe uma quantidade válida para reserva.';
  }
  if (requestedQuantity > availableQuantity) {
    return `Saldo insuficiente: ${availableQuantity} disponível(is).`;
  }
  return null;
}

export interface FulfillmentGroupedRow {
  renderKey: string;
  requirement: FulfillmentRequirement;
  allocation: FulfillmentAllocation | null;
}

export function groupFulfillmentRows(
  requirements: FulfillmentRequirement[],
  view: FulfillmentView,
  allocations: FulfillmentAllocation[] = [],
): Array<[string, FulfillmentGroupedRow[]]> {
  const grouped = new Map<string, FulfillmentGroupedRow[]>();
  const append = (key: string, row: FulfillmentGroupedRow) => {
    grouped.set(key, [...(grouped.get(key) || []), row]);
  };

  for (const requirement of requirements) {
    if (view !== 'supplier') {
      append(`${requirement.orderNumber} · ${requirement.customerName}`, {
        renderKey: requirement.id,
        requirement,
        allocation: null,
      });
      continue;
    }

    const requirementAllocations = allocations.filter(
      (allocation) => allocation.requirementId === requirement.id && allocation.status !== 'cancelled',
    );
    if (requirementAllocations.length === 0) {
      append('Sem fornecedor', {
        renderKey: `${requirement.id}:without-allocation`,
        requirement,
        allocation: null,
      });
      continue;
    }
    for (const allocation of requirementAllocations) {
      append(allocation.supplierId ? allocation.supplierName : 'Sem fornecedor', {
        renderKey: `${requirement.id}:${allocation.id}`,
        requirement,
        allocation,
      });
    }
  }

  return [...grouped.entries()];
}

export function calculateFulfillmentRisks(
  requirement: FulfillmentRequirement,
  now = new Date(),
): FulfillmentRisk[] {
  if (FINAL_STATUSES.has(requirement.status)) return [];

  const risks: FulfillmentRisk[] = [];
  const today = startOfLocalDay(now);
  const deadline = parseLocalDate(requirement.expectedDate || requirement.promisedDate);
  const lastFollowUp = parseLocalDate(requirement.lastFollowUpAt);

  if (deadline && startOfLocalDay(deadline) < today) {
    risks.push({ code: 'overdue', label: 'Atrasado', severity: 'critical' });
  }

  if (requirement.requirementType === 'supplier_order' && requirement.supplierCount === 0) {
    risks.push({ code: 'missing_supplier', label: 'Sem fornecedor', severity: 'critical' });
  }

  if (requirement.requirementType === 'supplier_order' && !requirement.expectedDate) {
    risks.push({ code: 'missing_eta', label: 'Sem previsão', severity: 'warning' });
  }

  if (!lastFollowUp || startOfLocalDay(lastFollowUp) < today) {
    risks.push({ code: 'missing_follow_up', label: 'Sem acompanhamento hoje', severity: 'warning' });
  }

  return risks;
}

export function calculateOrderReadiness(requirements: FulfillmentRequirement[]) {
  const active = requirements.filter((item) => item.status !== 'cancelled');
  if (active.length === 0) return { ready: false, readyCount: 0, total: 0, percentage: 0 };

  const readyCount = active.filter(isRequirementReady).length;
  return {
    ready: readyCount === active.length,
    readyCount,
    total: active.length,
    percentage: Math.round((readyCount / active.length) * 100),
  };
}

export function isDueToday(requirement: FulfillmentRequirement, now = new Date()): boolean {
  if (isRequirementReady(requirement) || requirement.status === 'cancelled') return false;
  const today = startOfLocalDay(now).getTime();
  const nextFollowUp = parseLocalDate(requirement.nextFollowUpAt);
  const deadline = parseLocalDate(requirement.expectedDate || requirement.promisedDate);
  return (
    calculateFulfillmentRisks(requirement, now).length > 0 ||
    (nextFollowUp ? startOfLocalDay(nextFollowUp).getTime() <= today : false) ||
    (deadline ? startOfLocalDay(deadline).getTime() <= today : false)
  );
}
