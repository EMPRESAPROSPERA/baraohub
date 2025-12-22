/**
 * Hook privado para carregar dados de conversas, instâncias e vendedores
 */
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLiveConversations } from '../../../../whatsapp-live/hooks/useLiveConversations';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';
import { getConversationIdentifier } from '../utils/formatters';

export interface InstanceInfo {
  id: string;
  name: string;
}

interface UseConversationDataProps {
  instance: string;
  selectedInstance: string;
  allConversations: ChatConversation[];
  isAdmin: boolean;
  companyId?: string | null;
}

export const useConversationData = ({
  instance,
  selectedInstance,
  allConversations,
  isAdmin,
  companyId,
}: UseConversationDataProps) => {
  // Carregar conversas do WhatsApp
  const { chats: allChats, loading } = useLiveConversations('', companyId);

  // Buscar instâncias disponíveis com ID e nome (PRIMEIRO, antes de usar em outros hooks)
  const { data: instances = [] } = useQuery<InstanceInfo[]>({
    queryKey: ['instances-for-filter', companyId],
    queryFn: async () => {
      console.log('🔍 [useConversationData] Buscando instâncias com ID...');
      
      // Primeiro tenta buscar da nova tabela mod_comercial_atendimento_whatsapp_instances
      let query = supabase
        .from('mod_comercial_atendimento_whatsapp_instances')
        .select('id, instance_name, is_active, status, hub_company_id')
        .eq('is_active', true);

      // Adicionar filtro de empresa se fornecido
      if (companyId) {
        query = query.eq('hub_company_id', companyId);
        console.log(`🔍 [useConversationData] Filtrando instâncias pelo hub_company_id: "${companyId}"`);
      }
      
      const { data: newInstances, error: newError } = await query;
      
      if (newError) {
        console.warn('⚠️ [useConversationData] Erro ao buscar da nova tabela:', newError.message);
      } else {
        console.log('✅ [useConversationData] Nova tabela retornou:', newInstances?.length || 0, 'instâncias');
        if (newInstances && newInstances.length > 0) {
          const instancesWithId = newInstances
            .filter(row => row.id && row.instance_name)
            .map(row => ({
              id: row.id,
              name: row.instance_name
            }))
            .sort((a, b) => a.name.localeCompare(b.name));
          console.log('📋 [useConversationData] Instâncias com ID:', instancesWithId);
          return instancesWithId;
        }
      }
      
      // Fallback para tabela antiga (compatibilidade) - sem ID, usar nome como fallback
      const { data: oldInstances, error: oldError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .select('instance_name')
        .eq('is_active', true)
        .order('instance_name');
      
      if (!oldError && oldInstances && oldInstances.length > 0) {
        console.log('✅ [useConversationData] Tabela antiga retornou:', oldInstances.length, 'instâncias');
        // Sem ID, usar nome como identificador temporário
        return oldInstances
          .filter(row => row.instance_name)
          .map(row => ({
            id: row.instance_name, // Fallback: usar nome como ID
            name: row.instance_name
          }))
          .sort((a, b) => a.name.localeCompare(b.name));
      }
      
      // Último fallback: buscar das conversas, mas apenas instâncias que estão ativas
      // Primeiro, buscar todas as instâncias ativas para validar
      const { data: activeInstancesList } = await supabase
        .from('mod_comercial_atendimento_whatsapp_instances')
        .select('instance_name, is_active')
        .eq('is_active', true);
      
      const activeInstanceNames = new Set(
        (activeInstancesList || []).map(inst => inst.instance_name?.toLowerCase().trim()).filter(Boolean)
      );
      
      // Buscar instâncias das conversas
      const { data: conversationInstances, error: convError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('wa_instance_name')
        .not('wa_instance_name', 'is', null);
        
      if (convError) {
        console.error('❌ [useConversationData] Erro ao buscar das conversas:', convError);
        throw convError;
      }
      
      if (conversationInstances && conversationInstances.length > 0) {
        // Filtrar apenas instâncias que estão ativas
        const uniqueInstances = [...new Set(
          conversationInstances
            .map(row => row.wa_instance_name)
            .filter(Boolean)
            .filter(name => {
              const normalizedName = name.toLowerCase().trim();
              return activeInstanceNames.has(normalizedName);
            })
        )];
        
        if (uniqueInstances.length > 0) {
          console.log('✅ [useConversationData] Instâncias ativas encontradas nas conversas:', uniqueInstances);
          // Sem ID, usar nome como identificador temporário
          return uniqueInstances
            .map(name => ({
              id: name, // Fallback: usar nome como ID
              name: name
            }))
            .sort((a, b) => a.name.localeCompare(b.name));
        }
      }
      
      console.warn('⚠️ [useConversationData] Nenhuma instância encontrada em nenhuma fonte');
      return [];
    }
  });

  // Contador otimizado - buscar total baseado na instância selecionada
  // Se selectedInstance for 'all', buscar total de todas as instâncias
  // Se for uma instância específica, buscar apenas dessa instância
  const { data: todasCount, isLoading: isLoadingCount } = useQuery({
    queryKey: ['conversation-count-for-filter', selectedInstance, instances.length, instances.map(i => i.id).join(',')],
    queryFn: async () => {
      // Calcular o nome da instância dentro da função
      const selectedInstanceName = selectedInstance === 'all' 
        ? null // null indica que não deve filtrar
        : (instances.find(inst => inst.id === selectedInstance)?.name || null);
      
      console.log(`🔍 [useConversationData] Buscando count do banco para instância: "${selectedInstanceName || 'all'}"`);
      
      // Contar TODAS as conversas (sem filtro de mensagem, para mostrar o total real)
      let query = supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('*', { count: 'exact', head: true });
      
      // Aplicar filtro de empresa sempre (para garantir multi-tenant nos contadores)
      if (companyId) {
        query = query.eq('hub_company_id', companyId);
      }

      // Se há uma instância específica selecionada, filtrar por ela
      if (selectedInstance && selectedInstance !== 'all') {
        query = query.eq('instance_id', selectedInstance);
        console.log(`🔍 [useConversationData] Filtrando por ID de instância: "${selectedInstance}"`);
      } else {
        console.log(`🔍 [useConversationData] Contando conversas da empresa (sem filtro de instância específica)`);
      }
      
      const { count, error } = await query;
      
      if (error) {
        console.error('❌ [useConversationData] Erro ao contar conversas:', error);
        throw error; // Não usar fallback, deixar o erro ser tratado pelo React Query
      }
      
      const finalCount = count ?? 0;
      console.log(`✅ [useConversationData] Count do banco para instância "${selectedInstanceName || 'all'}": ${finalCount}`);
      return finalCount;
    },
    enabled: true, // Sempre habilitado - a query já trata o caso de instâncias dentro da função
    staleTime: 30000, // Cache por 30 segundos
  });

  // Filtrar chats por instância selecionada (agora usa ID)
  const chats = useMemo(() => {
    if (selectedInstance === 'all') {
      return allChats;
    } else {
      return allChats.filter(chat => {
        // Agora chats da API também devem ter instanceId populado
        return chat.instanceId === selectedInstance;
      });
    }
  }, [allChats, selectedInstance, instances]);

  // Mapear conversas por identificador
  const conversationsByIdentifier = useMemo(() => {
    const map = new Map<string, ChatConversation>();
    allConversations.forEach(conv => {
      if (conv.id) map.set(conv.id, conv);
      
      const lid = (conv as unknown as Record<string, unknown>).wa_remote_lid || (conv as any).metadata?.wa_remote_lid;
      if (lid && typeof lid === 'string') map.set(lid, conv);
      
      const jid = conv.wa_remote_jid || (conv as any).metadata?.wa_remote_jid || (conv.whatsapp_id?.includes('|') ? conv.whatsapp_id.split('|')[1] : conv.whatsapp_id);
      if (jid) map.set(jid, conv);
    });
    return map;
  }, [allConversations]);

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
      
      // Filtrar conversas por instância selecionada (usando ID ou nome)
      const conversationsToCount = selectedInstance === 'all' 
        ? allConversations 
        : allConversations.filter((conv: any) => {
            // Priorizar instance_id
            const instanceId = conv.instance_id || conv.wa_instance_id;
            if (instanceId) {
              return instanceId === selectedInstance;
            }
            // Fallback: buscar o nome da instância pelo ID e comparar
            // Isso é necessário porque selectedInstance agora é um ID, mas as conversas podem ter apenas o nome
            const selectedInstanceInfo = instances.find(inst => inst.id === selectedInstance);
            if (selectedInstanceInfo) {
              const normalize = (s: string | null | undefined) => (s || '').trim().toLowerCase();
              const convInstanceName = conv.wa_instance_name || conv.whatsapp_instance_name;
              return normalize(convInstanceName) === normalize(selectedInstanceInfo.name);
            }
            // Último fallback: comparar diretamente (caso selectedInstance seja um nome)
            return conv.wa_instance_name === selectedInstance;
          });
      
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


