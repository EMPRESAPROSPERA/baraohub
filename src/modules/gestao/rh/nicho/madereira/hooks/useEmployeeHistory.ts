import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { toast } from 'sonner';
import { useState } from 'react';

export interface EmployeeHistoryEntry {
  id: string;
  employee_id: string;
  company_id: string;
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
      const { data, error } = await supabase
        .from(TABLES.RH_EMPLOYEE_HISTORY)
        .select('*')
        .eq('employee_id', employeeId)
        .eq('company_id', companyId)
        .order('event_date', { ascending: false });

      if (error) throw error;
      return data as EmployeeHistoryEntry[];
    },
    enabled: !!employeeId && !!companyId,
  });
};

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
      console.error('Erro ao fazer upload:', error);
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
      const { error } = await supabase
        .from(TABLES.RH_EMPLOYEE_HISTORY)
        .insert({
          employee_id: employeeId,
          company_id: companyId,
          ...data,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-history', employeeId] });
      toast.success('Entrada adicionada ao histórico');
    },
    onError: (error: unknown) => {
      toast.error('Erro ao adicionar entrada: ' + error.message);
    },
  });
};

export const useUpdateEmployeeHistory = (employeeId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<EmployeeHistoryFormData> }) => {
      const { error } = await supabase
        .from(TABLES.RH_EMPLOYEE_HISTORY)
        .update(data)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-history', employeeId] });
      toast.success('Entrada atualizada');
    },
    onError: (error: unknown) => {
      toast.error('Erro ao atualizar entrada: ' + error.message);
    },
  });
};

export const useDeleteEmployeeHistory = (employeeId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from(TABLES.RH_EMPLOYEE_HISTORY)
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-history', employeeId] });
      toast.success('Entrada removida do histórico');
    },
    onError: (error: unknown) => {
      toast.error('Erro ao remover entrada: ' + error.message);
    },
  });
};
