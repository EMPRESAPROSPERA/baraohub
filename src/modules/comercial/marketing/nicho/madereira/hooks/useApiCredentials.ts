
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ApiCredentials {
  id?: string;
  platform: 'meta' | 'google';
  credentials: {
    // Meta credentials
    accessToken?: string;
    appId?: string;
    accountId?: string;
    // Google credentials
    clientId?: string;
    clientSecret?: string;
    customerId?: string;
    developerToken?: string;
  };
  validation_status?: 'pending' | 'valid' | 'invalid' | 'expired';
  last_validated_at?: string;
}

export const useApiCredentials = () => {
  const queryClient = useQueryClient();

  // Fetch all credentials for the current user
  const { data: credentials, isLoading } = useQuery({
    queryKey: ['api-credentials'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('api_credentials')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as ApiCredentials[];
    },
  });

  // Save or update credentials
  const saveCredentials = useMutation({
    mutationFn: async (credentialsData: ApiCredentials) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data: existingCreds } = await supabase
        .from('api_credentials')
        .select('id')
        .eq('platform', credentialsData.platform)
        .eq('is_active', true)
        .single();

      if (existingCreds) {
        // Update existing credentials
        const { data, error } = await supabase
          .from('api_credentials')
          .update({
            credentials: credentialsData.credentials,
            updated_at: new Date().toISOString(),
            validation_status: 'pending'
          })
          .eq('id', existingCreds.id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        // Insert new credentials
        const { data, error } = await supabase
          .from('api_credentials')
          .insert({
            user_id: user.id, // Add the missing user_id
            platform: credentialsData.platform,
            credentials: credentialsData.credentials,
            validation_status: 'pending'
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api-credentials'] });
      toast.success('Credenciais salvas com sucesso!');
    },
    onError: (error) => {
      console.error('Error saving credentials:', error);
      toast.error('Erro ao salvar credenciais');
    },
  });

  // Validate credentials
  const validateCredentials = useMutation({
    mutationFn: async (platform: 'meta' | 'google') => {
      const credential = credentials?.find(c => c.platform === platform);
      if (!credential) throw new Error('Credenciais não encontradas');

      if (platform === 'meta') {
        const { data, error } = await supabase.functions.invoke('meta-ads-sync', {
          body: {
            access_token: credential.credentials.accessToken,
            account_id: credential.credentials.accountId,
            user_id: 'validation-test',
            campaign_ids: []
          }
        });

        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase.functions.invoke('google-ads-sync', {
          body: {
            access_token: credential.credentials.clientId, // This would need OAuth flow
            customer_id: credential.credentials.customerId,
            user_id: 'validation-test',
            campaign_ids: []
          }
        });

        if (error) throw error;
        return data;
      }
    },
    onSuccess: (data, platform) => {
      // Update validation status in database
      const credential = credentials?.find(c => c.platform === platform);
      if (credential?.id) {
        supabase
          .from('api_credentials')
          .update({
            validation_status: 'valid',
            last_validated_at: new Date().toISOString()
          })
          .eq('id', credential.id)
          .then(() => {
            queryClient.invalidateQueries({ queryKey: ['api-credentials'] });
            toast.success(`Credenciais ${platform === 'meta' ? 'Meta' : 'Google'} validadas com sucesso!`);
          });
      }
    },
    onError: (error, platform) => {
      console.error(`Error validating ${platform} credentials:`, error);
      toast.error(`Erro ao validar credenciais ${platform === 'meta' ? 'Meta' : 'Google'}`);
    },
  });

  // Delete credentials
  const deleteCredentials = useMutation({
    mutationFn: async (platform: 'meta' | 'google') => {
      const { error } = await supabase
        .from('api_credentials')
        .update({ is_active: false })
        .eq('platform', platform);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api-credentials'] });
      toast.success('Credenciais removidas com sucesso!');
    },
    onError: (error) => {
      console.error('Error deleting credentials:', error);
      toast.error('Erro ao remover credenciais');
    },
  });

  const getCredentials = (platform: 'meta' | 'google') => {
    return credentials?.find(c => c.platform === platform);
  };

  return {
    credentials,
    isLoading,
    getCredentials,
    saveCredentials,
    validateCredentials,
    deleteCredentials,
    isValidating: validateCredentials.isPending,
    isSaving: saveCredentials.isPending,
  };
};
