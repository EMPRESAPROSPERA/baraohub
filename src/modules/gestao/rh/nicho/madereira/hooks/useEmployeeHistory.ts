/**
 * Hook para gerenciar o histórico de funcionários
 *
 * MIGRADO: Supabase direto → API Backend (/rh/employees/:id/history)
 * Padrão API-First — ver: docs/architecture/API-FIRST-PATTERN.md
 *
 * Upload de arquivos mantém Supabase Storage (funcionalidade de storage,
 * não de dados — fora do escopo da migração API-First de dados).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HAS_BACKEND, api } from '@/services/api';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { toast } from 'sonner';
import { useState } from 'react';

export interface EmployeeHistoryEntry {
  id: string;
  employee_id: string;
  hub_company_id: string;
  entry_type: 'advertencia' | 'atraso' | 'falta' | 'premiacao' | 'promocao' | 'ferias' | 'afastamento' | 'treinamento' | 'avaliacao' | 'observacao';
  title: string;
  description?: string;
  severity?: 'baixa' | 'media' | 'alta' | 'critica';
  event_date: string;
  attachments?: string[];
  metadata?: Record<string, unknown>;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface EmployeeHistoryFormData {
  entry_type: EmployeeHistoryEntry['entry_type'];
  title: string;
  description?: string;
  severity?: EmployeeHistoryEntry['severity'];
  event_date: string;
  attachments?: string[];
  metadata?: Record<string, unknown>;
}

export const useEmployeeHistory = (employeeId: string, companyId: string) => {
  return useQuery({
    queryKey: ['employee-history', employeeId],
    queryFn: async () => {
      if (!HAS_BACKEND) {
        const { data, error } = await supabase
          .from(TABLES.RH_EMPLOYEE_HISTORY)
          .select('*')
          .eq('employee_id', employeeId)
          .eq('hub_company_id', companyId)
          .order('event_date', { ascending: false })
          .order('created_at', { ascending: false });
        if (error) throw error;
        return (data || []) as EmployeeHistoryEntry[];
      }

      const { data } = await api.get(`/rh/employees/${employeeId}/history`, {
        params: { companyId },
      });
      return (data?.data || data || []) as EmployeeHistoryEntry[];
    },
    enabled: !!employeeId && !!companyId,
  });
};

/**
 * Upload de arquivos via Supabase Storage (mantido — storage não é substituído pela API-First)
 */
export const useFileUpload = () => {
  const [isUploading, setIsUploading] = useState(false);

  const uploadFile = async (file: File, companyId: string, employeeId: string): Promise<string | null> => {
    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `${companyId}/${employeeId}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('hr-employee-documents')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('hr-employee-documents')
        .getPublicUrl(filePath);

      return data.publicUrl;
    } catch (error) {
      console.error('[useFileUpload] Erro ao fazer upload:', error);
      toast.error('Erro ao fazer upload do arquivo');
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  return { uploadFile, isUploading };
};

export const useAddEmployeeHistory = (employeeId: string, companyId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: EmployeeHistoryFormData) => {
      if (!HAS_BACKEND) {
        const { data: { user } } = await supabase.auth.getUser();
        const { data: response, error } = await supabase
          .from(TABLES.RH_EMPLOYEE_HISTORY)
          .insert({
            ...data,
            employee_id: employeeId,
            hub_company_id: companyId,
            created_by: user?.id || null,
          })
          .select()
          .single();
        if (error) throw error;
        return response;
      }

      const { data: response } = await api.post(
        `/rh/employees/${employeeId}/history`,
        data,
        { params: { companyId } },
      );
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-history', employeeId] });
      toast.success('Entrada adicionada ao histórico');
    },
    onError: (error: Error) => {
      toast.error('Erro ao adicionar entrada: ' + (error.message || 'Erro desconhecido'));
    },
  });
};

export const useUpdateEmployeeHistory = (employeeId: string, companyId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<EmployeeHistoryFormData> }) => {
      if (!HAS_BACKEND) {
        const { data: response, error } = await supabase
          .from(TABLES.RH_EMPLOYEE_HISTORY)
          .update(data)
          .eq('id', id)
          .eq('employee_id', employeeId)
          .eq('hub_company_id', companyId)
          .select()
          .single();
        if (error) throw error;
        return response;
      }

      const { data: response } = await api.patch(
        `/rh/employees/${employeeId}/history/${id}`,
        data,
      );
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-history', employeeId] });
      toast.success('Entrada atualizada');
    },
    onError: (error: Error) => {
      toast.error('Erro ao atualizar entrada: ' + (error.message || 'Erro desconhecido'));
    },
  });
};

export const useDeleteEmployeeHistory = (employeeId: string, companyId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      if (!HAS_BACKEND) {
        const { error } = await supabase
          .from(TABLES.RH_EMPLOYEE_HISTORY)
          .delete()
          .eq('id', id)
          .eq('employee_id', employeeId)
          .eq('hub_company_id', companyId);
        if (error) throw error;
        return;
      }

      await api.delete(`/rh/employees/${employeeId}/history/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-history', employeeId] });
      toast.success('Entrada removida do histórico');
    },
    onError: (error: Error) => {
      toast.error('Erro ao remover entrada: ' + (error.message || 'Erro desconhecido'));
    },
  });
};
