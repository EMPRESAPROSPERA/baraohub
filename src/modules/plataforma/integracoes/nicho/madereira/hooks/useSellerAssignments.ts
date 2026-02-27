import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { TABLES } from "@/core/utils/supabase-tables";

export interface SellerAssignment {
  id: string;
  user_id: string;
  instance_name: string;
  seller_name: string;
  seller_tag: string;
  is_active: boolean;
  can_see_all_instances: boolean;
  created_at: string;
  updated_at: string;
  user_email?: string;
  user_role?: string;
}

export interface SellerMetrics {
  seller_id: string;
  seller_name: string;
  instance_name: string;
  conversations_today: number;
  messages_sent: number;
  response_time_avg: number;
  leads_converted: number;
}

export const useSellerAssignments = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: assignments, isLoading } = useQuery({
    queryKey: ['seller-assignments'],
    queryFn: async () => {


      const { data, error } = await supabase
        .schema('mod_attendance')
        .from(TABLES.SELLER_ASSIGNMENTS_TABLE)
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Erro ao buscar assignments:', error);
        throw error;
      }
      
      // Buscar dados dos perfis separadamente
      const assignmentsWithProfiles = [];
      for (const assignment of data || []) {
        const { data: profile } = await supabase
          .from(TABLES.PROFILES)
          .select('email, role')
          .eq('id', assignment.user_id)
          .single();
        
        assignmentsWithProfiles.push({
          ...assignment,
          user_email: profile?.email,
          user_role: profile?.role
        });
      }
      
      return assignmentsWithProfiles;
    },
    enabled: !!user,
  });

  const { data: myAssignment } = useQuery({
    queryKey: ['my-seller-assignment', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      
      const { data, error } = await supabase
        .schema('mod_attendance')
        .from('seller_assignments')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .maybeSingle();

      if (error) {
        console.error('Erro ao buscar meu assignment:', error);
        return null;
      }
      
      return data;
    },
    enabled: !!user?.id,
  });

  const { data: sellerMetrics } = useQuery({
    queryKey: ['seller-metrics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.WHATSAPP_SELLER_METRICS)
        .select('*')
        .eq('metric_date', new Date().toISOString().split('T')[0])
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Erro ao buscar métricas:', error);
        throw error;
      }
      
      return data || [];
    },
    enabled: !!user,
  });

  const { data: availableSellers } = useQuery({
    queryKey: ['available-sellers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.PROFILES)
        .select('id, first_name, last_name, email, role')
        .eq('status', 'approved')
        .in('role', ['vendedor', 'supervisor', 'admin', 'comercial', 'gerente_comercial', 'superadmin', 'admin_grupo']);

      if (error) {
        console.error('Erro ao buscar vendedores:', error);
        throw error;
      }
      
      return data || [];
    },
    enabled: !!user,
  });

  const saveAssignment = useMutation({
    mutationFn: async (assignmentData: unknown) => {
      console.log('💾 [useSellerAssignments] Salvando atribuição:', assignmentData);
      
      const { data, error } = await supabase
        .schema('mod_attendance')
        .from(TABLES.SELLER_ASSIGNMENTS_TABLE)
        .upsert(assignmentData, {
          onConflict: 'user_id,instance_name',
          ignoreDuplicates: false
        })
        .select()
        .single();

      if (error) {
        console.error('❌ [useSellerAssignments] Erro ao salvar:', error);
        throw error;
      }
      
      console.log('✅ [useSellerAssignments] Atribuição salva:', data);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['seller-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['my-seller-assignment'] });
      queryClient.invalidateQueries({ queryKey: ['available-sellers'] });
      toast.success('Atribuição salva com sucesso!');
    },
    onError: (error: unknown) => {
      console.error('❌ [useSellerAssignments] Erro ao salvar assignment:', error);
      const message = error.message?.includes('duplicate') 
        ? 'Este vendedor já está atribuído a esta instância'
        : `Erro ao salvar atribuição: ${error.message}`;
      toast.error(message);
    },
  });

  const removeAssignment = useMutation({
    mutationFn: async (assignmentId: string) => {
      console.log('🗑️ [useSellerAssignments] Removendo atribuição:', assignmentId);
      
      const { error } = await supabase
        .schema('mod_attendance')
        .from(TABLES.SELLER_ASSIGNMENTS_TABLE)
        .delete()
        .eq('id', assignmentId);

      if (error) {
        console.error('❌ [useSellerAssignments] Erro ao remover:', error);
        throw error;
      }
      
      console.log('✅ [useSellerAssignments] Atribuição removida');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['seller-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['my-seller-assignment'] });
      toast.success('Atribuição removida com sucesso!');
    },
    onError: (error: unknown) => {
      console.error('❌ [useSellerAssignments] Erro ao remover assignment:', error);
      toast.error(`Erro ao remover atribuição: ${error.message}`);
    },
  });

  const syncAllSellers = useMutation({
    mutationFn: async () => {
      console.log('🔄 [useSellerAssignments] Sincronizando todos os vendedores...');
      
      const { data, error } = await supabase.rpc('sync_all_sellers_to_instances');
      
      if (error) {
        console.error('❌ [useSellerAssignments] Erro na sincronização:', error);
        throw error;
      }
      
      console.log('✅ [useSellerAssignments] Sincronização concluída:', data);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['seller-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['my-seller-assignment'] });
      toast.success(`Sincronização concluída: ${data}`);
    },
    onError: (error: unknown) => {
      console.error('❌ [useSellerAssignments] Erro na sincronização:', error);
      toast.error(`Erro ao sincronizar vendedores: ${error.message}`);
    },
  });

  const canSeeAllInstances = () => {
    if (!myAssignment) return false;
    return myAssignment.can_see_all_instances;
  };
  
  const getMyInstances = () => {
    if (!myAssignment) return [];
    return [myAssignment.instance_name];
  };
  
  const generateSellerTag = (sellerEmail: string) => {
    return `vendedor_${sellerEmail.split('@')[0]}`;
  };

  return {
    assignments: assignments || [],
    myAssignment: myAssignment || null,
    sellerMetrics: sellerMetrics || [],
    availableSellers: availableSellers || [],
    isLoading,
    saveAssignment,
    removeAssignment,
    syncAllSellers,
    canSeeAllInstances,
    getMyInstances,
    generateSellerTag,
  };
};