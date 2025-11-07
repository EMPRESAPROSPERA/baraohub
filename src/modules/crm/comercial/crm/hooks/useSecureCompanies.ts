
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useSecureCompanies = () => {
  return useQuery({
    queryKey: ['secure-companies'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mod_comercial_crm_companies')
        .select('*')
        .order('name', { ascending: true });

      if (error) {
        console.error('Error fetching companies:', error);
        throw error;
      }
      
      return data || [];
    },
  });
};

export const useCreateSecureCompany = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (companyData: {
      name: string;
      email?: string;
      phone?: string;
      document?: string;
      type?: string;
      status?: string;
    }) => {
      const { data, error } = await supabase
        .from('mod_comercial_crm_companies')
        .insert({
          ...companyData,
          user_id: (await supabase.auth.getUser()).data.user?.id
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating company:', error);
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['secure-companies'] });
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      toast.success('Empresa criada com sucesso!');
    },
    onError: (error: any) => {
      console.error('Error creating company:', error);
      toast.error('Erro ao criar empresa');
    },
  });
};
