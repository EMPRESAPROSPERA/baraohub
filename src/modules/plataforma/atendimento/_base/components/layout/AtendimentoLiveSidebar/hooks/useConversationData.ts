/**
 * Hook privado para carregar dados de conversas, instâncias e vendedores
 */
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLiveConversations } from '../../../../whatsapp-live/hooks/useLiveConversations';
import { useConversationCount } from '../../../../whatsapp-live/hooks/useConversationCount';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';
import { getConversationIdentifier } from '../utils/formatters';

interface UseConversationDataProps {
  instance: string;
  selectedInstance: string;
  allConversations: ChatConversation[];
  isAdmin: boolean;
}

export const useConversationData = ({
  instance,
  selectedInstance,
  allConversations,
  isAdmin,
}: UseConversationDataProps) => {
  // Carregar conversas do WhatsApp
  const { chats: allChats, loading } = useLiveConversations('');
  
  // Contador otimizado
  const { count: todasCount } = useConversationCount(instance, {
    hasLastMessage: true
  });

  // Filtrar chats por instância selecionada
  const chats = useMemo(() => {
    if (selectedInstance === 'all') {
      return allChats;
    } else {
      return allChats.filter(chat => chat.instanceName === selectedInstance);
    }
  }, [allChats, selectedInstance]);

  // Mapear conversas por identificador
  const conversationsByIdentifier = useMemo(() => {
    const map = new Map<string, ChatConversation>();
    allConversations.forEach(conv => {
      if (conv.id) map.set(conv.id, conv);
      
      const lid = (conv as unknown as Record<string, unknown>).wa_remote_lid;
      if (lid && typeof lid === 'string') map.set(lid, conv);
      
      const jid = conv.wa_remote_jid;
      if (jid) map.set(jid, conv);
    });
    return map;
  }, [allConversations]);

  // Buscar instâncias disponíveis da nova tabela
  const { data: instances = [] } = useQuery({
    queryKey: ['instances-for-filter'],
    queryFn: async () => {
      console.log('🔍 [useConversationData] Buscando instâncias...');
      
      // Primeiro tenta buscar da nova tabela mod_comercial_atendimento_whatsapp_instances
      const { data: newInstances, error: newError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_instances')
        .select('instance_name, is_active, status')
        .eq('is_active', true);
      
      if (newError) {
        console.warn('⚠️ [useConversationData] Erro ao buscar da nova tabela:', newError.message);
      } else {
        console.log('✅ [useConversationData] Nova tabela retornou:', newInstances?.length || 0, 'instâncias');
        if (newInstances && newInstances.length > 0) {
          const instanceNames = newInstances
            .map(row => row.instance_name)
            .filter(Boolean)
            .sort();
          console.log('📋 [useConversationData] Nomes das instâncias:', instanceNames);
          return instanceNames;
        }
      }
      
      // Fallback: buscar todas as instâncias (mesmo inativas) para debug
      const { data: allNewInstances } = await supabase
        .from('mod_comercial_atendimento_whatsapp_instances')
        .select('instance_name, is_active, status');
      
      if (allNewInstances && allNewInstances.length > 0) {
        console.log('📊 [useConversationData] Total de instâncias na tabela (incluindo inativas):', allNewInstances.length);
        console.log('📋 [useConversationData] Detalhes:', allNewInstances);
      }
      
      // Fallback para tabela antiga (compatibilidade)
      const { data: oldInstances, error: oldError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .select('instance_name')
        .eq('is_active', true)
        .order('instance_name');
      
      if (!oldError && oldInstances && oldInstances.length > 0) {
        console.log('✅ [useConversationData] Tabela antiga retornou:', oldInstances.length, 'instâncias');
        return oldInstances.map(row => row.instance_name).filter(Boolean).sort();
      }
      
      // Último fallback: buscar das conversas
      const { data: conversationInstances, error: convError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('wa_instance_name')
        .not('wa_instance_name', 'is', null);
        
      if (convError) {
        console.error('❌ [useConversationData] Erro ao buscar das conversas:', convError);
        throw convError;
      }
      
      if (conversationInstances && conversationInstances.length > 0) {
        const uniqueInstances = [...new Set(conversationInstances.map(row => row.wa_instance_name).filter(Boolean))];
        console.log('✅ [useConversationData] Instâncias encontradas nas conversas:', uniqueInstances);
        return uniqueInstances.sort();
      }
      
      console.warn('⚠️ [useConversationData] Nenhuma instância encontrada em nenhuma fonte');
      return [];
    }
  });

  // Buscar vendedores (só para admin)
  const { data: sellers = [] } = useQuery({
    queryKey: ['sellers-for-filter', allConversations.length, selectedInstance],
    queryFn: async () => {
      console.log('🔍 [useConversationData] Buscando vendedores...');
      
      // Buscar todos os perfis SEM filtros ou ordenação (evitar erros 400)
      // Tentar primeiro com user_id (estrutura nova)
      let allProfiles: any[] = [];
      let allError: any = null;
      
      const { data: profilesWithUserId, error: errorWithUserId } = await supabase
        .from('core_profiles')
        .select('user_id, first_name, last_name, role, status, is_active');
      
      if (!errorWithUserId && profilesWithUserId) {
        console.log('✅ [useConversationData] Perfis encontrados com user_id:', profilesWithUserId.length);
        allProfiles = profilesWithUserId;
      } else {
        console.warn('⚠️ [useConversationData] Erro ao buscar com user_id, tentando com id...', errorWithUserId);
        // Fallback: tentar com campo id
        const { data: profilesWithId, error: errorWithId } = await supabase
          .from('core_profiles')
          .select('id, first_name, last_name, role, status, is_active');
        
        if (!errorWithId && profilesWithId) {
          console.log('✅ [useConversationData] Perfis encontrados com id:', profilesWithId.length);
          allProfiles = profilesWithId;
        } else {
          console.error('❌ [useConversationData] Erro ao buscar perfis:', errorWithId || errorWithUserId);
          allError = errorWithId || errorWithUserId;
        }
      }
      
      if (allError) {
        console.error('❌ [useConversationData] Erro ao buscar todos os perfis:', allError);
        throw allError;
      }
      
      console.log('📊 [useConversationData] Total de perfis encontrados:', allProfiles.length);
      if (allProfiles.length > 0) {
        console.log('📋 [useConversationData] Primeiro perfil (amostra):', allProfiles[0]);
        console.log('📋 [useConversationData] Campos do primeiro perfil:', Object.keys(allProfiles[0]));
      }
      
      // Filtrar no código para evitar problemas com ENUM
      const data = (allProfiles || []).filter((profile: any) => {
        const role = (profile.role || '').toString().toLowerCase();
        // Aceitar diferentes formatos de role
        const validRoles = ['vendedor', 'admin', 'supervisor', 'superadmin', 'manager', 'user'];
        const hasValidRole = validRoles.includes(role);
        const hasValidStatus = profile.status === 'approved' || profile.status === 'active';
        const isActive = profile.is_active === true || profile.is_active === undefined; // undefined pode ser true por padrão
        
        if (!hasValidRole) {
          console.log('⚠️ [useConversationData] Perfil com role inválido:', role, profile);
        }
        
        return hasValidRole && hasValidStatus && isActive;
      });
      
      console.log('✅ [useConversationData] Perfis filtrados:', data.length, 'de', allProfiles?.length || 0);
      if (data.length > 0) {
        console.log('📋 [useConversationData] Primeiro perfil filtrado:', data[0]);
      }
      
      const conversationsToCount = selectedInstance === 'all' 
        ? allConversations 
        : allConversations.filter(conv => conv.wa_instance_name === selectedInstance);
      
      const sellersWithCounts = (data || []).map((user: any) => {
        // user_id é a PRIMARY KEY, mas pode haver um campo id também
        const userId = user.user_id || user.id;
        
        if (!userId) {
          console.warn('⚠️ [useConversationData] Perfil sem ID:', user);
          return null;
        }
        
        const assignedConversations = conversationsToCount.filter((conv: any) => {
          const assignedTo = conv.conv_assigned_to || conv.assigned_to;
          return assignedTo === userId;
        });
        const chatCount = assignedConversations.length;
        
        // Formatar nome completo
        const firstName = user.first_name || '';
        const lastName = user.last_name || '';
        const fullName = `${firstName} ${lastName}`.trim() || 'Sem nome';
        
        return {
          id: userId as string,
          name: fullName,
          role: (user.role || '').toString(),
          chatCount
        };
      }).filter((seller): seller is { id: string; name: string; role: string; chatCount: number } => seller !== null);
      
      const sorted = sellersWithCounts.sort((a, b) => {
        if (b.chatCount !== a.chatCount) {
          return b.chatCount - a.chatCount;
        }
        return a.name.localeCompare(b.name);
      });
      
      console.log('✅ [useConversationData] Vendedores processados:', sorted.length);
      if (sorted.length > 0) {
        console.log('📋 [useConversationData] Primeiro vendedor:', sorted[0]);
        console.log('📋 [useConversationData] Todos os vendedores:', sorted.map(s => ({ name: s.name, role: s.role, chats: s.chatCount })));
      } else {
        console.warn('⚠️ [useConversationData] Nenhum vendedor encontrado após processamento');
      }
      
      return sorted;
    },
    enabled: isAdmin
  });

  return {
    chats,
    loading,
    todasCount,
    conversationsByIdentifier,
    instances,
    sellers,
  };
};


