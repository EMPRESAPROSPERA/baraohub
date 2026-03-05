import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

interface InterviewSchedule {
  id: string;
  candidate_id: string;
  interviewer_id: string;
  scheduled_date: string;
  location: string;
  interview_type: string;
  status: string;
  notes?: string;
  hub_company_id: string;
  created_at: string;
  updated_at: string;
}

interface ListResponse {
  data: InterviewSchedule[];
  meta: {
    total: number;
    page: number;
    limit: number;
    pages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

interface ListFilters {
  candidate_id?: string;
  interviewer_id?: string;
  status?: string;
}

/**
 * Hook para gerenciar agendamentos de entrevista
 */
export function useInterviewSchedules() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<ListFilters>({});

  // Query: listar agendamentos
  const { data, isLoading, error } = useQuery({
    queryKey: ['interview-schedules', { page, ...filters }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        ...(filters.candidate_id && { candidate_id: filters.candidate_id }),
        ...(filters.interviewer_id && { interviewer_id: filters.interviewer_id }),
        ...(filters.status && { status: filters.status }),
      });

      const response = await fetch(`/api/rh/interview-schedules?${params}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('supabase-token')}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch schedules: ${response.statusText}`);
      }

      return response.json() as Promise<ListResponse>;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  });

  // Mutation: criar agendamento
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch('/api/rh/interview-schedules', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('supabase-token')}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create schedule');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interview-schedules'] });
    },
  });

  // Mutation: atualizar agendamento
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await fetch(`/api/rh/interview-schedules/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('supabase-token')}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to update schedule');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interview-schedules'] });
    },
  });

  // Mutation: deletar agendamento
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/rh/interview-schedules/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('supabase-token')}`,
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to delete schedule');
      }

      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interview-schedules'] });
    },
  });

  return {
    schedules: data?.data || [],
    meta: data?.meta,
    isLoading,
    error: error as Error | null,
    page,
    setPage,
    filters,
    setFilters,
    createSchedule: createMutation.mutateAsync,
    updateSchedule: updateMutation.mutateAsync,
    deleteSchedule: deleteMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}
