
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";

export const useCleanupNegocios = () => {
  const [isCleaningUp, setIsCleaningUp] = useState(false);
  const { toast } = useToast();

  const cleanupOrphanCompanies = async () => {
    setIsCleaningUp(true);
    
    try {
      // Contar companies órfãs antes da limpeza
      const { count: orphanCount } = await supabase
        .from('mod_comercial_crm_companies')
        .select('*', { count: 'exact', head: true })
        .not('id', 'in', `(
          SELECT DISTINCT company_id 
          FROM negocios
          WHERE company_id IS NOT NULL
        )`);

      if (orphanCount === 0) {
        toast({
          title: "Limpeza concluída",
          description: "Não há companies órfãs para remover.",
        });
        return { removed: 0 };
      }

      // Executar limpeza
      const { error } = await supabase
        .from('mod_comercial_crm_companies')
        .delete()
        .not('id', 'in', `(
          SELECT DISTINCT company_id 
          FROM negocios
          WHERE company_id IS NOT NULL
        )`);

      if (error) throw error;

      toast({
        title: "Limpeza concluída com sucesso",
        description: `${orphanCount} companies órfãs foram removidas.`,
      });

      return { removed: orphanCount || 0 };

    } catch (error: any) {
      console.error('Erro na limpeza:', error);
      toast({
        title: "Erro na limpeza",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
      return { removed: 0 };
    } finally {
      setIsCleaningUp(false);
    }
  };

  const getOrphanCompaniesCount = async () => {
    try {
      const { count } = await supabase
        .from('mod_comercial_crm_companies')
        .select('*', { count: 'exact', head: true })
        .not('id', 'in', `(
          SELECT DISTINCT company_id 
          FROM negocios 
          WHERE company_id IS NOT NULL
        )`);

      return count || 0;
    } catch (error) {
      console.error('Erro ao contar companies órfãs:', error);
      return 0;
    }
  };

  return {
    cleanupOrphanCompanies,
    getOrphanCompaniesCount,
    isCleaningUp
  };
};
