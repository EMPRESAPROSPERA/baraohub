import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Funnel } from '../../hooks/useFunnels';

interface FunnelScopeDisplayProps {
  funnel: Funnel;
}

export const FunnelScopeDisplay: React.FC<FunnelScopeDisplayProps> = ({ funnel }) => {
  const { data: companies, isLoading } = useQuery({
    queryKey: ['funnel-scope-companies', funnel.id],
    queryFn: async () => {
      // Se for global, retornar mensagem
      if (funnel.is_global || !funnel.scope_set_id) {
        return null;
      }

      // Buscar empresas do scope_set
      const { data, error } = await supabase
        .from('core_hub_scope_set_members')
        .select(`
          company_id,
          company:core_hub_companies (
            id,
            trade_name,
            legal_name
          )
        `)
        .eq('scope_set_id', funnel.scope_set_id);

      if (error) throw error;

      return (data || [])
        .filter(m => m.company)
        .map(m => ({
          id: m.company_id,
          name: (m.company as any)?.trade_name || (m.company as any)?.legal_name || 'Sem nome'
        }));
    },
    enabled: !!funnel.id && !funnel.is_global && !!funnel.scope_set_id
  });

  if (isLoading) {
    return <span className="text-xs text-muted-foreground">Carregando...</span>;
  }

  if (funnel.is_global) {
    return <span className="text-xs text-muted-foreground">Todas as empresas</span>;
  }

  if (!companies || companies.length === 0) {
    return <span className="text-xs text-orange-600">⚠️ Sem empresas vinculadas</span>;
  }

  return (
    <div className="text-xs text-muted-foreground">
      {companies.map(c => c.name).join(', ')}
    </div>
  );
};














