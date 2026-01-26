/**
 * Hooks para Gerenciamento de Níveis de Acesso
 * CRUD completo de access_levels e suas permissões
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { toast } from 'sonner';

// ============================================================================
// Tipos
// ============================================================================

export interface AccessLevel {
  id: number;
  name: string;
  description: string | null;
  color: string | null;
  is_system: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AccessLevelPermission {
  level_id: number;
  permission_key: string;
  is_granted: boolean;
}

export interface AccessLevelWithStats extends AccessLevel {
  user_count?: number;
  permissions?: AccessLevelPermission[];
}

export interface CreateAccessLevelData {
  id: number;
  name: string;
  description?: string;
  color?: string;
}

export interface UpdateAccessLevelData {
  name?: string;
  description?: string;
  color?: string;
  is_active?: boolean;
}

// ============================================================================
// Query: Listar Todos os Níveis
// ============================================================================

export function useAccessLevels() {
  return useQuery({
    queryKey: ['access-levels'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('core_access_levels')
        .select('*')
        .order('id', { ascending: true });

      if (error) throw error;
      return data as AccessLevel[];
    },
  });
}

// ============================================================================
// Query: Níveis com Estatísticas (incluindo contagem de usuários)
// ============================================================================

export function useAccessLevelsWithStats() {
  return useQuery({
    queryKey: ['access-levels-with-stats'],
    queryFn: async () => {
      // Buscar níveis
      const { data: levels, error: levelsError } = await supabase
        .from('core_access_levels')
        .select('*')
        .order('id', { ascending: true });

      if (levelsError) throw levelsError;

      // Buscar contagem de usuários por nível
      const { data: userCounts, error: countsError } = await supabase
        .from('vw_core_profiles')
        .select('access_level')
        .not('access_level', 'is', null);

      if (countsError) throw countsError;

      // Agrupar contagem
      const countMap = userCounts.reduce((acc, profile) => {
        const level = profile.access_level;
        acc[level] = (acc[level] || 0) + 1;
        return acc;
      }, {} as Record<number, number>);

      // Combinar dados
      const levelsWithStats: AccessLevelWithStats[] = levels.map(level => ({
        ...level,
        user_count: countMap[level.id] || 0,
      }));

      return levelsWithStats;
    },
  });
}

// ============================================================================
// Query: Permissões de um Nível Específico
// ============================================================================

export function useAccessLevelPermissions(levelId: number | null) {
  return useQuery({
    queryKey: ['access-level-permissions', levelId],
    queryFn: async () => {
      if (levelId === null) return [];

      const { data, error } = await supabase
        .from('access_level_permissions')
        .select('*')
        .eq('level_id', levelId);

      if (error) throw error;
      return data as AccessLevelPermission[];
    },
    enabled: levelId !== null,
  });
}

// ============================================================================
// Mutation: Criar Novo Nível
// ============================================================================

export function useCreateAccessLevel() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateAccessLevelData) => {
      const { data: result, error } = await supabase
        .from('core_access_levels')
        .insert({
          id: data.id,
          name: data.name,
          description: data.description || null,
          color: data.color || '#6b7280',
          is_system: false,
          is_active: true,
        })
        .select()
        .single();

      if (error) throw error;
      return result as AccessLevel;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['access-levels'] });
      queryClient.invalidateQueries({ queryKey: ['access-levels-with-stats'] });
      toast.success('Nível criado com sucesso!');
    },
    onError: (error: Error) => {
      toast.error(`Erro ao criar nível: ${error.message}`);
    },
  });
}

// ============================================================================
// Mutation: Atualizar Nível
// ============================================================================

export function useUpdateAccessLevel() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: UpdateAccessLevelData }) => {
      const { data: result, error } = await supabase
        .from('core_access_levels')
        .update(data)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return result as AccessLevel;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['access-levels'] });
      queryClient.invalidateQueries({ queryKey: ['access-levels-with-stats'] });
      toast.success('Nível atualizado com sucesso!');
    },
    onError: (error: Error) => {
      toast.error(`Erro ao atualizar nível: ${error.message}`);
    },
  });
}

// ============================================================================
// Mutation: Deletar Nível (com validação de usuários)
// ============================================================================

export function useDeleteAccessLevel() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      // Verificar se há usuários com este nível
      const { data: users, error: checkError } = await supabase
        .from('vw_core_profiles')
        .select('user_id')
        .eq('access_level', id)
        .limit(1);

      if (checkError) throw checkError;

      if (users && users.length > 0) {
        throw new Error('Não é possível deletar nível com usuários associados. Desative-o ou transfira os usuários primeiro.');
      }

      // Deletar nível
      const { error } = await supabase
        .from('core_access_levels')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['access-levels'] });
      queryClient.invalidateQueries({ queryKey: ['access-levels-with-stats'] });
      toast.success('Nível deletado com sucesso!');
    },
    onError: (error: Error) => {
      toast.error(`Erro ao deletar nível: ${error.message}`);
    },
  });
}

// ============================================================================
// Mutation: Atualizar Permissões de um Nível
// ============================================================================

export function useUpdateLevelPermissions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      levelId, 
      permissions 
    }: { 
      levelId: number; 
      permissions: Record<string, boolean>;
    }) => {
      // Deletar permissões existentes
      await supabase
        .from('access_level_permissions')
        .delete()
        .eq('level_id', levelId);

      // Inserir novas permissões
      const permissionsArray = Object.entries(permissions).map(([key, granted]) => ({
        level_id: levelId,
        permission_key: key,
        is_granted: granted,
      }));

      const { data, error } = await supabase
        .from('access_level_permissions')
        .insert(permissionsArray)
        .select();

      if (error) throw error;
      return data as AccessLevelPermission[];
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ 
        queryKey: ['access-level-permissions', variables.levelId] 
      });
      toast.success('Permissões atualizadas com sucesso!');
    },
    onError: (error: Error) => {
      toast.error(`Erro ao atualizar permissões: ${error.message}`);
    },
  });
}

// ============================================================================
// Utility: Próximo ID Disponível
// ============================================================================

export function useNextAvailableLevel() {
  return useQuery({
    queryKey: ['next-available-level'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('core_access_levels')
        .select('id')
        .order('id', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows
      
      return (data?.id || 7) + 1;
    },
  });
}

