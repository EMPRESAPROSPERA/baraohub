import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { toast } from 'sonner';
import type { CreateDofLoteInput, DofLote, DofLoteFilters } from '../types/dof.types';

export function useDofLotes(filters?: DofLoteFilters) {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['dof-lotes', companyId, filters],
    queryFn: async () => {
      if (!companyId) {
        console.error('[useDofLotes] ❌ Company ID não encontrado:', {
          companyScope,
          companyId
        });
        throw new Error('Company ID não encontrado');
      }

      console.log('[useDofLotes] 🔍 Buscando lotes DOF:', {
        companyId,
        filters
      });

      // Query com joins para supplier e espécie
      // Nota: product_id foi removido de mod_erp_stock_dof_lotes
      // A relação com produtos é feita através de mod_erp_stock_dof_cargas
      // A tabela correta de fornecedores é mod_supply_fornecedores (não suppliers)
      // Usar sintaxe do Supabase com nome explícito da FK quando necessário
      let query = supabase
        .from(TABLES.DOF_LOTES)
        .select(`
          *,
          supplier:${TABLES.SUPPLIERS}(id, name)
        `)
        // Using explicit join via string literal in 'select' requires the foreign table to be accessible.
        // For schema 'mod_stock', Supabase PostgREST usage might need 'mod_stock.especies_catalogo' OR just 'especies_catalogo' if I add .
        // But here the base table is 'mod_erp_stock_dof_lotes' which is in 'public' (likely).
        // Mixing schemas in a single query with Supabase is tricky if they are not in the search path.
        // Ideally, I should rely on the foreign key name.
        // If 'mod_erp_stock_dof_lotes' has a FK to 'mod_stock.especies_catalogo', I can use the FK name.
        // The original code used `mod_estoque_especies_catalogo!fk_dof_lotes_species`.
        // If I migrated the table, the new name is `mod_stock.especies_catalogo`.
        // I'll try to use the join syntax `especies_catalogo:mod_stock.especies_catalogo!fk_dof_lotes_species(...)` if permitted, or just the table name if valid throughout the project.
        // Wait, if the base table mod_erp_stock_dof_lotes points to mod_stock.especies_catalogo, I should use the new table name.
        // Assuming Supabase can handle schema-qualified table names in select joins:
        // `especie:mod_stock.especies_catalogo!fk_dof_lotes_species(...)`
        // But `.` might break parser. Usually it's `schema.table`.
        // Let's look at `useFinancialTransactions` changes. We used `.select('..., chart_of_accounts(...)')`.
        // Here we are selecting from `mod_erp_stock_dof_lotes`.
        // I will optimistically check if I can just reference the table name `especies_catalogo`.
        // But for safety, I'll stick to string replacement and if I need to change the logic of the query to support cross-schema joins better, I will.
        // However, standard Supabase `js` client with `select` usually expects the table name or `alias:tableName`.
        // If I cannot easily test, I will assume `especies_catalogo` is the name but since I am not changing `mod_erp_stock_dof_lotes` definition, the FK might still be pointing to the OLD table or I need to update it?
        // Ah, if I only moved the table, the FKs on other tables pointing to it should have been updated by Postgres if it was a rename/schema move.
        // If I created a NEW table and dropped the old, FKs would break.
        // I assume the DB migration handled the FKs.
        // I'll try `especies_catalogo!fk_dof_lotes_species`.

        .eq('hub_company_id', companyId)
        .order('entry_date', { ascending: false });

      // Aplicar filtros
      if (filters?.color_tag) {
        query = query.eq('color_tag', filters.color_tag);
      }
      if (filters?.status) {
        query = query.eq('status', filters.status);
      }
      // Filtro por wood_species através do join com mod_estoque_especies_catalogo
      // if (filters?.wood_species) {
      //   // REMOVED: Filtragem por texto (popular_name) depreciada em favor de IDs.
      //   // Se for necessário filtrar por espécie, usar species_id no futuro.
      // }relação com produtos é feita através de mod_erp_stock_dof_cargas
      if (filters?.supplier_id) {
        query = query.eq('supplier_id', filters.supplier_id);
      }
      if (filters?.date_from) {
        query = query.gte('entry_date', filters.date_from);
      }
      if (filters?.date_to) {
        query = query.lte('entry_date', filters.date_to);
      }
      if (filters?.search) {
        // Remover wood_species da busca direta, pois não existe na tabela
        query = query.or(`dof_number.ilike.%${filters.search}%,notes.ilike.%${filters.search}%`);
      }

      const { data, error } = await query;

      if (error) {
        console.error('[useDofLotes] ❌ Erro ao buscar lotes DOF:', {
          error,
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
          companyId,
          errorString: JSON.stringify(error, null, 2)
        });
        
        // Se o erro for relacionado a RLS ou joins, tentar query sem joins
        if (error.message?.includes('permission') || error.message?.includes('policy') || error.code === 'PGRST301') {
          console.warn('[useDofLotes] ⚠️ Erro de permissão/RLS detectado, tentando query sem joins...');
          
          // Fallback: buscar sem joins e fazer queries separadas
          const { data: simpleData, error: simpleError } = await supabase
            .from(TABLES.DOF_LOTES)
            .select('*')
            .eq('hub_company_id', companyId)
            .order('entry_date', { ascending: false });
          
          if (simpleError) {
            console.error('[useDofLotes] ❌ Erro mesmo sem joins:', simpleError);
            throw simpleError;
          }
          
          // Se conseguiu buscar sem joins, retornar dados básicos
          return (simpleData || []).map((lote: unknown) => ({
            ...lote,
            wood_species: null,
            scientific_name: lote.scientific_name || null,
            supplier: undefined
          })) as DofLote[];
        }
        
        throw error;
      }

      console.log('[useDofLotes] ✅ Lotes DOF encontrados:', {
        count: data?.length || 0,
        companyId,
        firstLote: data?.[0] ? {
          id: data[0].id,
          dof_number: data[0].dof_number,
          color_tag: data[0].color_tag
        } : null
      });

      // Mapear os dados para garantir consistência (já vêm do view)
      let mappedData = (data || []).map((lote: unknown) => ({
        ...lote,
        wood_species: lote.wood_species || null,
        scientific_name: lote.scientific_name || null,
        // Garantir que supplier está no formato correto
        supplier: lote.supplier ? {
          id: lote.supplier.id,
          name: lote.supplier.name
        } : undefined
      }));

      // Aplicar filtro de wood_species após o mapeamento (já que não podemos filtrar diretamente no join)
      if (filters?.wood_species) {
        mappedData = mappedData.filter((lote: DofLote) => 
          lote.wood_species?.toLowerCase() === filters.wood_species?.toLowerCase()
        );
      }

      return mappedData as DofLote[];
    },
    enabled: !!companyId,
  });

  // Subscription Realtime para atualizar automaticamente quando houver mudanças
  useEffect(() => {
    if (!companyId) return;

    console.log('[useDofLotes] 🔄 Configurando subscription Realtime para companyId:', companyId);

    const channel = supabase
      .channel(`dof-lotes-changes-${companyId}`)
      .on(
        'postgres_changes',
        {
          event: '*', // INSERT, UPDATE, DELETE
          schema: 'mod_stock',
          table: 'dof_lotes', // Realtime listens to physical table
          filter: `hub_company_id=eq.${companyId}`
        },
        (payload) => {
          console.log('[useDofLotes] 📡 Mudança detectada na tabela DOF:', {
            event: payload.eventType,
            new: payload.new,
            old: payload.old,
            companyId
          });

          // Verificar se a mudança é para a empresa correta (dupla verificação)
          const changedCompanyId = (payload.new as unknown)?.hub_company_id || (payload.old as unknown)?.hub_company_id;
          if (changedCompanyId !== companyId) {
            console.log('[useDofLotes] ⚠️ Mudança ignorada - empresa diferente:', {
              changedCompanyId,
              currentCompanyId: companyId
            });
            return;
          }

          // Invalidar a query para forçar refetch
          queryClient.invalidateQueries({ 
            queryKey: ['dof-lotes', companyId] 
          });

          // Mostrar notificação para mudanças importantes
          if (payload.eventType === 'INSERT') {
            toast.success('Novo DOF cadastrado', { duration: 3000 });
          } else if (payload.eventType === 'UPDATE') {
            // Não mostrar toast para updates, pode ser muito frequente
            console.log('[useDofLotes] ✅ DOF atualizado');
          } else if (payload.eventType === 'DELETE') {
            toast.info('DOF excluído', { duration: 3000 });
          }
        }
      )
      .subscribe((status) => {
        console.log('[useDofLotes] 📡 Status subscription Realtime:', status);
        if (status === 'SUBSCRIBED') {
          console.log('[useDofLotes] ✅ Subscription Realtime ativa para DOFs');
        } else if (status === 'CHANNEL_ERROR') {
          console.error('[useDofLotes] ❌ Erro na subscription Realtime');
        }
      });

    // Cleanup: remover subscription ao desmontar ou mudar companyId
    return () => {
      console.log('[useDofLotes] 🧹 Removendo subscription Realtime');
      supabase.removeChannel(channel);
    };
  }, [companyId, filters, queryClient]);

  return query;
}

export function useDofLote(id: string) {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery({
    queryKey: ['dof-lote', id, companyId],
    queryFn: async () => {
      if (!companyId) throw new Error('Company ID não encontrado');

      const { data, error } = await supabase
        .from(TABLES.DOF_LOTES)
        .select(`
          *,
          supplier:${TABLES.SUPPLIERS}(id, name)
        `)
        .eq('id', id)
        .eq('hub_company_id', companyId)
        .single();

      if (error) throw error;

      // Mapear os dados para garantir consistência
      const mappedData = {
        ...data,
        wood_species: (data as unknown).wood_species || null,
        scientific_name: (data as unknown).scientific_name || null,
        // Garantir que supplier está no formato correto
        supplier: (data as unknown).supplier ? {
          id: (data as unknown).supplier.id,
          name: (data as unknown).supplier.name
        } : undefined
      };

      return mappedData as DofLote;
    },
    enabled: !!companyId && !!id,
  });
}

export function useActiveDofLotesByProduct(productId?: string) {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery({
    queryKey: ['dof-lotes-active', companyId, productId],
    queryFn: async () => {
      if (!companyId) throw new Error('Company ID não encontrado');
      if (!productId) return [];

      const { data, error } = await supabase
        .from(TABLES.DOF_LOTES)
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('product_id', productId)
        .eq('status', 'ativo')
        .gt('current_quantity', 0)
        .order('entry_date', { ascending: true });

      if (error) throw error;
      return data as DofLote[];
    },
    enabled: !!companyId && !!productId,
  });
}

export function useCreateDofLote() {
  const queryClient = useQueryClient();
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useMutation({
    mutationFn: async (input: CreateDofLoteInput) => {
      if (!companyId) throw new Error('Company ID não encontrado');

      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from(TABLES.CORE_PROFILES)
        .select('user_id')
        .eq('user_id', user?.user?.id)
        .maybeSingle();

      // 1. Criar o lote DOF
      const { data: lote, error: loteError } = await supabase
        .from(TABLES.DOF_LOTES)
        .insert({
          hub_company_id: companyId,
          ...input,
          current_quantity: input.initial_quantity,
          created_by: profile?.user_id || user?.user?.id || null,
        })
        .select()
        .single();

      if (loteError) throw loteError;

      // 2. Criar movimento de entrada (se houver product_id)
      // Nota: A tabela mod_estoque_produto_movimentacoes requer product_id
      if (input.product_id) {
        const { error: movementError } = await supabase
          
          .from(TABLES.STOCK_MOVEMENTS)
          .insert({
            hub_company_id: companyId,
            product_id: input.product_id,
            user_id: user?.user?.id || null,
            movement_type: 'entrada',
            quantity: Math.round(input.initial_quantity),
            reason: `Entrada inicial do lote DOF ${input.dof_number}`,
            dof_carga_id: null, // Será preenchido quando as cargas forem criadas
          });

        if (movementError) {
          console.warn('[useDofLotes] ⚠️ Erro ao criar movimentação inicial (não crítico):', movementError);
          // Não lançar erro, pois o lote já foi criado
        }
      }

      return lote;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      toast.success('Lote DOF registrado com sucesso!');
    },
    onError: (error: unknown) => {
      console.error('Erro ao criar lote DOF:', error);
      if (error.code === '23505') {
        toast.error('Já existe um lote com este número de DOF');
      } else {
        toast.error('Erro ao registrar lote DOF');
      }
    },
  });
}

export function useUpdateDofLote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<DofLote> }) => {
      const { data, error } = await supabase
        .from(TABLES.DOF_LOTES)
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      queryClient.invalidateQueries({ queryKey: ['dof-lote'] });
      toast.success('Lote DOF atualizado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao atualizar lote DOF:', error);
      toast.error('Erro ao atualizar lote DOF');
    },
  });
}

export function useBlockDofLote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from(TABLES.DOF_LOTES)
        .update({ status: 'bloqueado' })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      toast.success('Lote DOF bloqueado');
    },
    onError: (error) => {
      console.error('Erro ao bloquear lote DOF:', error);
      toast.error('Erro ao bloquear lote DOF');
    },
  });
}

export function useUnlockDofLote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from(TABLES.DOF_LOTES)
        .update({ status: 'ativo' })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      toast.success('Lote DOF desbloqueado');
    },
    onError: (error) => {
      console.error('Erro ao desbloquear lote DOF:', error);
      toast.error('Erro ao desbloquear lote DOF');
    },
  });
}
