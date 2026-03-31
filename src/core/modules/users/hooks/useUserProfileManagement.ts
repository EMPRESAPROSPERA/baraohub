// @ts-nocheck
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { TABLES } from '@/core/utils/supabase-tables';
import { toast } from 'sonner';
import { debug } from '@/core/modules/debug-control';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

export interface UserProfileUpdate {
  userId: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  avatar_url?: string;
  bio?: string;
  company?: string;
  department?: string;
  job_title?: string;
}

export const useUpdateUserProfile = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async ({ userId, ...updates }: UserProfileUpdate) => {
      debug.permissions('✏️ Atualizando perfil do usuário:', { userId, updates });
      
      const { data, error } = await supabase
        .from(TABLES.PROFILES)
        .update({
          ...updates,
          updated_by: user?.id
        })
        .eq('id', userId)
        .select()
        .single();
      
      if (error) {
        debug.permissions('❌ Erro ao atualizar perfil:', error);
        throw error;
      }
      
      // Registrar histórico
      const changedFields = Object.keys(updates);
      for (const field of changedFields) {
        await supabase.from(TABLES.PROFILE_HISTORY).insert({
          user_id: userId,
          changed_by: user?.id,
          action: 'update_profile',
          field_changed: field,
          new_value: String(updates[field as keyof typeof updates] || '')
        });
      }
      
      debug.permissions('✅ Perfil atualizado:', data);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
      queryClient.invalidateQueries({ queryKey: ['user-permissions', variables.userId] });
      queryClient.invalidateQueries({ queryKey: ['user-history', variables.userId] });
      toast.success('Perfil atualizado com sucesso!');
    },
    onError: (error: unknown) => {
      debug.permissions('❌ Erro ao atualizar perfil:', error);
      toast.error(error.message || 'Erro ao atualizar perfil');
    }
  });
};

export const useUploadAvatar = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userId, file }: { userId: string; file: File }) => {
      debug.permissions('📸 Fazendo upload de avatar:', { userId, fileName: file.name });
      
      // Validações
      const maxSize = 2 * 1024 * 1024; // 2MB
      if (file.size > maxSize) {
        throw new Error('Arquivo muito grande. Máximo: 2MB');
      }
      
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        throw new Error('Formato não suportado. Use: JPG, PNG ou WEBP');
      }
      
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}-${Date.now()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;
      
      // Upload do arquivo
      const { error: uploadError } = await supabase.storage
        .from('user-avatars')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });
      
      if (uploadError) {
        debug.permissions('❌ Erro no upload:', uploadError);
        throw uploadError;
      }
      
      // Obter URL pública
      const { data } = supabase.storage
        .from('user-avatars')
        .getPublicUrl(filePath);
      
      debug.permissions('✅ Avatar uploaded:', data.publicUrl);
      return data.publicUrl;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
      toast.success('Avatar atualizado com sucesso!');
    },
    onError: (error: unknown) => {
      debug.permissions('❌ Erro no upload de avatar:', error);
      toast.error(error.message || 'Erro ao fazer upload do avatar');
    }
  });
};

export const useDeleteAvatar = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userId, avatarUrl }: { userId: string; avatarUrl: string }) => {
      debug.permissions('🗑️ Deletando avatar:', { userId, avatarUrl });
      
      // Extrair path do arquivo da URL
      const pathMatch = avatarUrl.match(/avatars\/(.+)$/);
      if (!pathMatch) {
        throw new Error('URL de avatar inválida');
      }
      
      const filePath = `avatars/${pathMatch[1]}`;
      
      // Deletar arquivo do storage
      const { error: deleteError } = await supabase.storage
        .from('user-avatars')
        .remove([filePath]);
      
      if (deleteError) {
        debug.permissions('❌ Erro ao deletar avatar:', deleteError);
        throw deleteError;
      }
      
      // Atualizar perfil para remover avatar_url
      const { error: updateError } = await supabase
        .from(TABLES.PROFILES)
        .update({ avatar_url: null })
        .eq('id', userId);
      
      if (updateError) throw updateError;
      
      debug.permissions('✅ Avatar deletado');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
      toast.success('Avatar removido com sucesso!');
    },
    onError: (error: unknown) => {
      debug.permissions('❌ Erro ao deletar avatar:', error);
      toast.error(error.message || 'Erro ao remover avatar');
    }
  });
};

