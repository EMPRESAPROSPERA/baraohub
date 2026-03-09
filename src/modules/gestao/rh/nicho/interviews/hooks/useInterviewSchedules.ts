/**
 * Hook para gerenciar agendamentos de entrevista
 *
 * MELHORADO: fetch raw com localStorage token → api client (axios + interceptor JWT)
 * Padrão API-First — ver: docs/architecture/API-FIRST-PATTERN.md
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { api } from '@/services/api';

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

  // Query: listar agendamentos via api client (token injetado automaticamente)
  const { data, isLoading, error } = useQuery({
    queryKey: ['interview-schedules', { page, ...filters }],
    queryFn: async () => {
      const params: Record<string, string> = {
        page: page.toString(),
        limit: '20',
      };
      if (filters.candidate_id) params.candidate_id = filters.candidate_id;
      if (filters.interviewer_id) params.interviewer_id = filters.interviewer_id;
      if (filters.status) params.status = filters.status;

      const { data } = await api.get('/rh/interview-schedules', { params });
      return data as ListResponse;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  });

  // Mutation: criar agendamento
  const createMutation = useMutation({
    mutationFn: async (scheduleData: unknown) => {
      const { data } = await api.post('/rh/interview-schedules', scheduleData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interview-schedules'] });
    },
  });

  // Mutation: atualizar agendamento
  const updateMutation = useMutation({
    mutationFn: async ({ id, data: updateData }: { id: string; data: unknown }) => {
      const { data } = await api.patch(`/rh/interview-schedules/${id}`, updateData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interview-schedules'] });
    },
  });

  // Mutation: deletar agendamento
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/rh/interview-schedules/${id}`);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interview-schedules'] });
    },
  });

  const applyFilters = useCallback((newFilters: ListFilters) => {
    setFilters(newFilters);
    setPage(1);
  }, []);

  return {
    schedules: data?.data || [],
    meta: data?.meta,
    isLoading,
    error: error as Error | null,
    page,
    setPage,
    filters,
    setFilters: applyFilters,
    createSchedule: createMutation.mutateAsync,
    updateSchedule: updateMutation.mutateAsync,
    deleteSchedule: deleteMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}
