import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  authorizePartialDelivery,
  completeInternalRequirement,
  fetchCompanyFulfillmentAllocations,
  fetchFulfillmentAllocations,
  fetchFulfillmentEvents,
  fetchFulfillmentRequirements,
  fetchFulfillmentSuppliers,
  inspectRequirement,
  recordFollowUp,
  recordReceipt,
  updateAllocation,
  updatePlanPromisedDate,
  updateRequirement,
} from '../services/fulfillmentService';

const rootKey = (companyId: string) => ['moveis-order-fulfillment', companyId] as const;

export function useMoveisFulfillment(companyId: string) {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['moveis-order-fulfillment'] });

  const requirements = useQuery({
    queryKey: rootKey(companyId),
    queryFn: () => fetchFulfillmentRequirements(companyId),
    enabled: Boolean(companyId),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
  const allocations = useQuery({
    queryKey: ['moveis-order-fulfillment', 'allocations-by-company', companyId],
    queryFn: () => fetchCompanyFulfillmentAllocations(companyId),
    enabled: Boolean(companyId),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  return {
    ...requirements,
    allocations,
    updateRequirement: useMutation({ mutationFn: updateRequirement, onSuccess: invalidate }),
    updateAllocation: useMutation({ mutationFn: updateAllocation, onSuccess: invalidate }),
    recordFollowUp: useMutation({
      mutationFn: ({ requirementId, notes }: { requirementId: string; notes: string }) =>
        recordFollowUp(requirementId, notes),
      onSuccess: invalidate,
    }),
    recordReceipt: useMutation({
      mutationFn: ({ allocationId, quantity, document }: { allocationId: string; quantity: number; document?: string }) =>
        recordReceipt(allocationId, quantity, document),
      onSuccess: invalidate,
    }),
    completeInternalRequirement: useMutation({ mutationFn: completeInternalRequirement, onSuccess: invalidate }),
    updatePlanPromisedDate: useMutation({
      mutationFn: ({ planId, promisedDate }: { planId: string; promisedDate: string }) =>
        updatePlanPromisedDate(planId, promisedDate),
      onSuccess: invalidate,
    }),
    inspectRequirement: useMutation({
      mutationFn: ({ requirementId, approved, notes }: { requirementId: string; approved: boolean; notes: string }) =>
        inspectRequirement(requirementId, approved, notes),
      onSuccess: invalidate,
    }),
    authorizePartialDelivery: useMutation({
      mutationFn: ({ orderId, reason }: { orderId: string; reason: string }) =>
        authorizePartialDelivery(orderId, reason),
      onSuccess: invalidate,
    }),
  };
}

export function useFulfillmentRequirementDetails(requirementId: string | null, companyId: string) {
  const allocations = useQuery({
    queryKey: ['moveis-order-fulfillment', 'allocations', requirementId],
    queryFn: () => fetchFulfillmentAllocations(requirementId || ''),
    enabled: Boolean(requirementId),
  });
  const events = useQuery({
    queryKey: ['moveis-order-fulfillment', 'events', requirementId],
    queryFn: () => fetchFulfillmentEvents(requirementId || ''),
    enabled: Boolean(requirementId),
  });
  const suppliers = useQuery({
    queryKey: ['moveis-order-fulfillment', 'suppliers', companyId],
    queryFn: () => fetchFulfillmentSuppliers(companyId),
    enabled: Boolean(companyId),
    staleTime: 5 * 60_000,
  });
  return { allocations, events, suppliers };
}
