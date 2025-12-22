/**
 * Hook privado para lógica de filtros de conversas
 */
import { useMemo, useCallback, useDeferredValue } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';
import type { FilterType } from './useSidebarState';
import { getConversationIdentifier } from '../utils/formatters';

interface Seller {
  id: string;
  name: string;
  role: string;
  chatCount: number;
}

interface LiveChat {
  id?: string;
  lid?: string;
  remoteJid?: string;
  unreadCount?: number;
  name?: string;
  pushName?: string; // Nome do push do WhatsApp
  lastMessage?: string; // Última mensagem
  lastMessageTime?: Date;
  conversationCategory?: string;
  status?: string;
  instanceId?: string | null; // ID da instância
  instanceName?: string | null; // Nome da instância (para compatibilidade)
  metadata?: any; // Metadata para fallback
}

import type { InstanceInfo } from './useConversationData';

interface UseConversationFiltersProps {
  filter: FilterType;
  search: string;
  selectedUserId: string;
  selectedInstance: string;
  chats: LiveChat[];
  queueConversations: ChatConversation[];
  activeConversations: ChatConversation[];
  allConversations: ChatConversation[];
  conversationsByIdentifier: Map<string, ChatConversation>;
  sellers: Seller[];
  isAdmin: boolean;
  todasCount: number;
  instances: InstanceInfo[]; // Adicionar lista de instâncias para buscar ID pelo nome
  companyId?: string | null;
}

export const useConversationFilters = ({
  filter,
  search,
  selectedUserId,
  selectedInstance,
  chats,
  queueConversations,
  activeConversations,
  allConversations,
  conversationsByIdentifier,
  sellers,
  isAdmin,
  todasCount,
  instances,
  companyId,
}: UseConversationFiltersProps) => {
  
  // Função auxiliar para verificar se uma conversa pertence à instância selecionada
  const matchesInstance = useCallback((conv: any, instanceIdOrName: string): boolean => {
    if (instanceIdOrName === 'all') return true;
    
    // 1. Tentar por instance_id primeiro (campo direto da tabela - agora populado pela migração)
    const convInstanceId = conv.instance_id || conv.wa_instance_id;
    if (convInstanceId) {
      const matches = convInstanceId === instanceIdOrName;
      return matches;
    }
    
    // 2. Fallback: tentar pelo nome da instância (wa_instance_name)
    // Isso é necessário porque algumas conversas podem não ter instance_id ainda
    const selectedInstanceInfo = instances.find(inst => inst.id === instanceIdOrName);
    if (selectedInstanceInfo) {
      const convInstanceName = conv.wa_instance_name || conv.whatsapp_instance_name;
      if (convInstanceName) {
        const normalize = (s: string | null | undefined) => (s || '').trim().toLowerCase();
        const matches = normalize(convInstanceName) === normalize(selectedInstanceInfo.name);
        if (matches) {
          console.log('✅ [matchesInstance] Match encontrado por nome da instância:', {
            convInstanceName,
            selectedInstanceName: selectedInstanceInfo.name,
            contactName: conv.contact_name || conv.client_name
          });
        }
        return matches;
      }
    }
    
    // 3. Se não encontrou de nenhuma forma e não tem instance_id, 
    // e selectedInstance é um ID (não 'all'), não corresponde
    // Mas se selectedInstance parece ser um nome (não é UUID), tentar comparar diretamente
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(instanceIdOrName);
    if (!isUUID) {
      // selectedInstance pode ser um nome, tentar comparar diretamente
      const convInstanceName = conv.wa_instance_name || conv.whatsapp_instance_name;
      if (convInstanceName) {
        const normalize = (s: string | null | undefined) => (s || '').trim().toLowerCase();
        return normalize(convInstanceName) === normalize(instanceIdOrName);
      }
    }
    
    // 4. Se não encontrou de nenhuma forma, não corresponde
    return false;
  }, [instances]);
  
  // 🆕 Buscar contagens reais do banco de dados para cada categoria
  const selectedInstanceName = selectedInstance === 'all' 
    ? null 
    : (instances.find(inst => inst.id === selectedInstance)?.name || null);
  
  // Contar FILA (conversas com mensagens não lidas)
  const { data: filaCountFromDB = 0 } = useQuery({
    queryKey: ['conversation-count-fila', selectedInstance, selectedInstanceName, companyId],
    queryFn: async () => {
      let query = supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('*', { count: 'exact', head: true })
        .gt('unread_count', 0);
      
      if (companyId) {
        query = query.eq('hub_company_id', companyId);
      }

      if (selectedInstance && selectedInstance !== 'all') {
        query = query.eq('instance_id', selectedInstance);
      }
      
      const { count, error } = await query;
      if (error) {
        console.error('❌ [useConversationFilters] Erro ao contar fila:', error);
        return 0;
      }
      return count ?? 0;
    },
    enabled: true,
  });
  
  // Contar ATIVAS (conversas com status active ou assigned)
  const { data: ativasCountFromDB = 0 } = useQuery({
    queryKey: ['conversation-count-ativas', selectedInstance, selectedInstanceName, companyId],
    queryFn: async () => {
      let query = supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('*', { count: 'exact', head: true })
        .in('status', ['active', 'assigned', 'atribuida', 'ativa']);
      
      if (companyId) {
        query = query.eq('hub_company_id', companyId);
      }

      if (selectedInstance && selectedInstance !== 'all') {
        query = query.eq('instance_id', selectedInstance);
      }
      
      const { count, error } = await query;
      if (error) {
        console.error('❌ [useConversationFilters] Erro ao contar ativas:', error);
        return 0;
      }
      return count ?? 0;
    },
    enabled: true,
  });
  
  // Contar CRM (categoria crm ou CRM)
  const { data: crmCountFromDB = 0 } = useQuery({
    queryKey: ['conversation-count-crm', selectedInstance, selectedInstanceName, companyId],
    queryFn: async () => {
      let query = supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('*', { count: 'exact', head: true })
        .in('category', ['crm', 'CRM']);
      
      if (companyId) {
        query = query.eq('hub_company_id', companyId);
      }

      if (selectedInstance && selectedInstance !== 'all') {
        query = query.eq('instance_id', selectedInstance);
      }
      
      const { count, error } = await query;
      if (error) {
        console.error('❌ [useConversationFilters] Erro ao contar CRM:', error);
        return 0;
      }
      return count ?? 0;
    },
    enabled: true,
  });
  
  // Contar PÓS (categoria pos_venda, pos ou PÓS)
  const { data: posCountFromDB = 0 } = useQuery({
    queryKey: ['conversation-count-pos', selectedInstance, selectedInstanceName, companyId],
    queryFn: async () => {
      let query = supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('*', { count: 'exact', head: true })
        .in('category', ['pos_venda', 'pos', 'PÓS']);
      
      if (companyId) {
        query = query.eq('hub_company_id', companyId);
      }

      if (selectedInstance && selectedInstance !== 'all') {
        query = query.eq('instance_id', selectedInstance);
      }
      
      const { count, error } = await query;
      if (error) {
        console.error('❌ [useConversationFilters] Erro ao contar Pós:', error);
        return 0;
      }
      return count ?? 0;
    },
    enabled: true,
  });
  
  // Conjuntos de IDs por filtro (filtrados por instância quando necessário - usando função auxiliar)
  // NOTA: Estes Sets são usados para filtragem, mas os counts vêm das queries acima
  const filaIds = useMemo(() => {
    let filtered = queueConversations || [];
    if (selectedInstance !== 'all') {
      filtered = filtered.filter((c: any) => matchesInstance(c, selectedInstance));
    }
    return new Set(filtered.map(c => getConversationIdentifier(c as unknown as Record<string, unknown>)).filter(Boolean) as string[]);
  }, [queueConversations, selectedInstance, matchesInstance]);
  
  const ativasIds = useMemo(() => {
    let filtered = activeConversations || [];
    if (selectedInstance !== 'all') {
      filtered = filtered.filter((c: any) => matchesInstance(c, selectedInstance));
    }
    return new Set(filtered.map(c => getConversationIdentifier(c as unknown as Record<string, unknown>)).filter(Boolean) as string[]);
  }, [activeConversations, selectedInstance, matchesInstance]);
  
  const crmIds = useMemo(() => {
    let filtered = allConversations || [];
    if (selectedInstance !== 'all') {
      filtered = filtered.filter((c: any) => matchesInstance(c, selectedInstance));
    }
    return new Set(filtered
      .filter(c => {
        const cat = (c as any).category;
        return cat === 'crm' || cat === 'CRM';
      })
      .map(c => getConversationIdentifier(c as unknown as Record<string, unknown>))
      .filter(Boolean) as string[]);
  }, [allConversations, selectedInstance, matchesInstance]);
  
  const posIds = useMemo(() => {
    let filtered = allConversations || [];
    if (selectedInstance !== 'all') {
      filtered = filtered.filter((c: any) => matchesInstance(c, selectedInstance));
    }
    return new Set(filtered
      .filter(c => {
        const cat = (c as any).category;
        return cat === 'pos_venda' || cat === 'pos' || cat === 'PÓS';
      })
      .map(c => getConversationIdentifier(c as unknown as Record<string, unknown>))
      .filter(Boolean) as string[]);
  }, [allConversations, selectedInstance, matchesInstance]);

  // Função de filtro por categoria
  const applyFilter = useCallback((c: LiveChat): boolean => {
    // Usar lid, remoteJid ou id como identificador (id é o fallback quando os outros não estão disponíveis)
    const conversationId = c.lid || c.remoteJid || c.id;
    if (!conversationId) {
      // Log em desenvolvimento para identificar conversas sem identificador
      if (process.env.NODE_ENV === 'development') {
        console.warn('⚠️ [applyFilter] Conversa sem identificador válido:', {
          name: c.name,
          id: c.id,
          lid: c.lid,
          remoteJid: c.remoteJid
        });
      }
      return false;
    }
    
    const categoryRaw: string = c.conversationCategory || (c as any).category || '';
    const statusRaw: string = c.status || '';
    const category = String(categoryRaw).toLowerCase();
    const status = String(statusRaw).toLowerCase();
    
    let categoryMatch = false;
    switch (filter) {
      case 'todas':
        categoryMatch = true;
        break;
      case 'fila':
        categoryMatch = filaIds.has(conversationId) && ((c.unreadCount || 0) > 0);
        break;
      case 'ativas':
        categoryMatch = ativasIds.has(conversationId) || ['active', 'assigned'].includes(status);
        break;
      case 'crm':
        categoryMatch = crmIds.has(conversationId) || category === 'crm';
        break;
      case 'pos':
        categoryMatch = posIds.has(conversationId) || ['pos_venda', 'pos', 'pós'].includes(category);
        break;
      default:
        categoryMatch = true;
    }
    
    if (!categoryMatch) {
      // Log detalhado quando filtro está removendo conversas (apenas para debug em dev)
      if (process.env.NODE_ENV === 'development' && conversationsAsChats.length <= 10) {
        console.log('❌ [applyFilter] Conversa filtrada por categoria:', {
          name: c.name,
          filter,
          conversationId,
          category,
          status,
          hasInFilaIds: filaIds.has(conversationId),
          hasInAtivasIds: ativasIds.has(conversationId),
          hasInCrmIds: crmIds.has(conversationId),
          hasInPosIds: posIds.has(conversationId),
          unreadCount: c.unreadCount
        });
      }
      return false;
    }
    
    // Filtro por usuário (só para admin)
    if (isAdmin && selectedUserId !== 'all') {
      // Tentar buscar a conversa pelo conversationId (lid, remoteJid ou id)
      let conversation = conversationsByIdentifier.get(conversationId);
      
      // Se não encontrou, tentar buscar pelo ID do chat diretamente
      if (!conversation && c.id) {
        conversation = conversationsByIdentifier.get(c.id);
      }
      
      // Se encontrou a conversa, usar os dados dela
      const assignedTo = conversation?.assigned_to;
      
      if (selectedUserId === 'unassigned') {
        return !assignedTo;
      } else if (selectedUserId === 'admin-group') {
        // Incluir admin e superadmin
        const adminIds = sellers.filter(s => {
          const role = (s.role || '').toString().toLowerCase();
          return role === 'admin' || role === 'superadmin';
        }).map(s => s.id);
        return adminIds.includes(assignedTo || '');
      } else if (selectedUserId === 'vendedores-group') {
        // Usar a mesma lógica do SellerSelect para classificar vendedores
        const vendedorIds = sellers.filter(s => {
          const role = (s.role || '').toString().toLowerCase();
          return ['vendedor', 'supervisor', 'manager', 'user', 'colaborador', 'comercial'].includes(role);
        }).map(s => s.id);
        return vendedorIds.includes(assignedTo || '');
      } else {
        return assignedTo === selectedUserId;
      }
    }
    
    return true;
  }, [filter, selectedUserId, isAdmin, filaIds, ativasIds, crmIds, posIds, conversationsByIdentifier, sellers]);

  // Converter allConversations para formato LiveChat quando chats estiver vazio
  const conversationsAsChats = useMemo(() => {
    console.log('🔍 [useConversationFilters] ===== INÍCIO DA CONVERSÃO =====');
    console.log('🔍 [useConversationFilters] Chats da API:', chats.length);
    console.log('🔍 [useConversationFilters] Conversas do banco:', allConversations.length);
    console.log('🔍 [useConversationFilters] Instância selecionada:', selectedInstance);
    console.log('🔍 [useConversationFilters] Instâncias disponíveis:', instances.map(i => ({ id: i.id, name: i.name })));
    
    // Se não há chats E não há conversas do banco, retornar vazio imediatamente
    if (chats.length === 0 && allConversations.length === 0) {
      console.warn('⚠️ [useConversationFilters] Nenhuma conversa disponível (nem chats nem banco)');
      return [];
    }
    
    // Debug: verificar estrutura das primeiras conversas
    if (allConversations.length > 0) {
      const firstConv = allConversations[0] as any;
      console.log('📋 [useConversationFilters] Primeira conversa (estrutura):', {
        id: firstConv.id,
        instance_id: firstConv.instance_id,
        hasInstanceId: !!firstConv.instance_id,
        contact_name: firstConv.contact_name,
        allKeys: Object.keys(firstConv).filter(k => k.includes('instance') || k.includes('Instance'))
      });
    }
    
    // 🆕 CORREÇÃO: Sempre usar allConversations como base, e enriquecer com chats da API quando disponíveis
    // Isso evita perder conversas quando há atualizações em tempo real
    // Se há chats da API, usá-los para enriquecer as conversas do banco, não substituí-las
    
    // 🆕 SEMPRE usar conversas do banco como base (fonte de verdade)
    // Se há chats da API, enriquecer as conversas do banco com dados mais recentes da API
    console.log('📊 [useConversationFilters] Convertendo conversas do banco para formato LiveChat');
    console.log('📊 [useConversationFilters] Total de conversas do banco antes do filtro:', allConversations.length);
    
    // Criar Map de chats da API para enriquecimento (se houver)
    const chatsMapForEnrichment = new Map<string, LiveChat>();
    if (chats.length > 0) {
      console.log(`✅ [useConversationFilters] Há ${chats.length} chats da API. Enriquecendo conversas do banco com dados da API.`);
      console.log('📋 [useConversationFilters] Primeiros 3 chats da API:', chats.slice(0, 3).map(c => ({
        id: c.id,
        name: c.name,
        instanceName: c.instanceName,
        remoteJid: c.remoteJid
      })));
      chats.forEach(chat => {
        // Indexar por ID, lid e remoteJid para facilitar busca
        if (chat.id) chatsMapForEnrichment.set(chat.id, chat);
        if (chat.lid) chatsMapForEnrichment.set(chat.lid, chat);
        if (chat.remoteJid) chatsMapForEnrichment.set(chat.remoteJid, chat);
      });
      console.log(`📊 [useConversationFilters] Map de ${chatsMapForEnrichment.size} chats da API criado para enriquecimento`);
    }
    
    // Filtrar por instância antes de converter (usando instance_id)
    let conversationsToConvert = allConversations;
    if (selectedInstance !== 'all') {
      console.log('🔍 [useConversationFilters] Aplicando filtro de instância:', selectedInstance);
      const selectedInstanceInfo = instances.find(i => i.id === selectedInstance);
      console.log('🔍 [useConversationFilters] Filtrando por instância ID:', {
        selectedInstance,
        selectedInstanceName: selectedInstanceInfo?.name,
        totalConversations: allConversations.length,
        totalInstances: instances.length,
        instances: instances.map(i => ({ id: i.id, name: i.name }))
      });
      
      // Calcular distribuição de instance_ids (fora do bloco condicional para estar disponível em todo o escopo)
      const distribution = allConversations.length > 0
        ? allConversations.reduce((acc: any, c: any) => {
            const id = c.instance_id || c.wa_instance_id || 'null';
            acc[id] = (acc[id] || 0) + 1;
            return acc;
          }, {})
        : {};
      
      // Mostrar amostra de instance_ids nas conversas para debug
      if (allConversations.length > 0) {
        const sampleInstanceIds = [...new Set(
          allConversations.slice(0, 10).map((c: any) => 
            c.instance_id || c.wa_instance_id || 'null'
          )
        )];
        console.log('📋 [useConversationFilters] Amostra de instance_ids nas conversas:', sampleInstanceIds);
        console.log('📊 [useConversationFilters] Distribuição de instance_ids:', distribution);
      }
      
      conversationsToConvert = allConversations.filter((conv: any) => {
        const matches = matchesInstance(conv, selectedInstance);
        
        if (process.env.NODE_ENV === 'development') {
          if (matches) {
            console.log('✅ [useConversationFilters] Conversa MATCH:', {
              instanceId: conv.instance_id || conv.wa_instance_id,
              selectedInstance,
              selectedInstanceName: selectedInstanceInfo?.name,
              contactName: conv.contact_name || conv.client_name
            });
          } else if (allConversations.length <= 20) {
            console.log('❌ [useConversationFilters] Conversa filtrada (não match):', {
              instanceId: conv.instance_id || conv.wa_instance_id,
              selectedInstance,
              selectedInstanceName: selectedInstanceInfo?.name,
              contactName: conv.contact_name || conv.client_name
            });
          }
        }
        return matches;
      });
      console.log('📊 [useConversationFilters] Conversas após filtro de instância:', conversationsToConvert.length, 'de', allConversations.length);
      
      // Verificar se há muito poucas conversas após o filtro (pode indicar problema no filtro)
      if (conversationsToConvert.length < 5 && allConversations.length > conversationsToConvert.length) {
        console.warn('⚠️ [useConversationFilters] MUITO POUCAS conversas após filtro de instância!', {
          selectedInstance,
          selectedInstanceName: selectedInstanceInfo?.name,
          totalConversations: allConversations.length,
          filteredConversations: conversationsToConvert.length,
          distribution,
          sampleFiltered: conversationsToConvert.slice(0, 3).map((c: any) => ({
            id: c.id,
            instance_id: c.instance_id || c.wa_instance_id,
            wa_instance_name: c.wa_instance_name,
            contact_name: c.contact_name || c.client_name
          })),
          sampleFilteredOut: allConversations
            .filter((c: any) => !conversationsToConvert.includes(c))
            .slice(0, 5)
            .map((c: any) => ({
              id: c.id,
              instance_id: c.instance_id || c.wa_instance_id,
              wa_instance_name: c.wa_instance_name,
              contact_name: c.contact_name || c.client_name
            }))
        });
      }
      
      if (conversationsToConvert.length === 0 && allConversations.length > 0) {
        console.error('❌ [useConversationFilters] NENHUMA conversa passou no filtro!', {
          selectedInstance,
          selectedInstanceName: selectedInstanceInfo?.name,
          totalConversations: allConversations.length,
          sampleConversation: allConversations[0] ? {
            id: allConversations[0].id,
            instance_id: (allConversations[0] as any).instance_id,
            wa_instance_id: (allConversations[0] as any).wa_instance_id,
            wa_instance_name: (allConversations[0] as any).wa_instance_name,
            contact_name: (allConversations[0] as any).contact_name,
            allInstanceFields: Object.keys(allConversations[0] || {}).filter(k => k.toLowerCase().includes('instance'))
          } : null,
          distribution: distribution
        });
        
        // FALLBACK: Se nenhuma conversa passou no filtro por instance_id, tentar sem filtro
        // Isso pode acontecer se as conversas ainda não têm instance_id populado
        console.warn('⚠️ [useConversationFilters] Tentando fallback: usando todas as conversas sem filtro de instância');
        conversationsToConvert = allConversations;
      }
    } else {
      console.log('✅ [useConversationFilters] Usando todas as conversas (selectedInstance = "all")');
    }
    
    const converted = conversationsToConvert.map((conv: any) => {
      // Debug: verificar campos disponíveis na primeira conversa
      if (process.env.NODE_ENV === 'development' && conversationsToConvert.indexOf(conv) === 0) {
        console.log('📋 [useConversationFilters] Campos disponíveis na primeira conversa:', {
          id: conv.id,
          contact_name: conv.contact_name,
          client_name: conv.client_name,
          wa_push_name: conv.wa_push_name,
          wa_remote_jid: conv.wa_remote_jid,
          last_message: conv.last_message,
          last_message_at: conv.last_message_at,
          allKeys: Object.keys(conv).filter(k => 
            k.includes('name') || k.includes('message') || k.includes('jid') || k.includes('lid')
          )
        });
      }
      
      // Mapear nome seguindo a mesma lógica do useLiveConversations
      // Ordem: contact_name → client_name → wa_push_name → wa_remote_jid
      const contactName = (conv.contact_name && String(conv.contact_name).trim() !== '') 
        ? String(conv.contact_name) 
        : undefined;
      const clientName = (conv.client_name && String(conv.client_name).trim() !== '') 
        ? String(conv.client_name) 
        : undefined;
      const waPushName = (conv.wa_push_name && String(conv.wa_push_name).trim() !== '') 
        ? String(conv.wa_push_name) 
        : (conv.metadata?.wa_push_name || undefined);
      
      const remoteJid = (conv.wa_remote_jid && String(conv.wa_remote_jid).trim() !== '') 
        ? String(conv.wa_remote_jid) 
        : (conv.metadata?.wa_remote_jid || (conv.whatsapp_id?.includes('|') ? conv.whatsapp_id.split('|')[1] : conv.whatsapp_id) || undefined);
      
      // Nome final: contact_name → client_name → wa_push_name → wa_remote_jid
      const displayName = contactName || clientName || waPushName || remoteJid || 'Sem nome';
      
      // Mapear última mensagem
      let lastMessage = conv.last_message || undefined;
      
      // 🆕 Enriquecer com dados da API se disponível (dados mais recentes podem estar na API)
      const apiChat = chatsMapForEnrichment.get(conv.id) || 
                      (conv.wa_remote_lid ? chatsMapForEnrichment.get(conv.wa_remote_lid) : null) ||
                      (remoteJid ? chatsMapForEnrichment.get(remoteJid) : null);
      
      if (apiChat) {
        // Enriquecer com dados mais recentes da API (priorizar API para dados que podem ter mudado recentemente)
        if (apiChat.lastMessage) {
          lastMessage = apiChat.lastMessage;
        }
        if (apiChat.lastMessageTime && (!conv.last_message_at || 
            new Date(apiChat.lastMessageTime) > new Date(conv.last_message_at))) {
          // Usar timestamp da API se for mais recente
        }
      }
      
      // Debug: verificar se nome ou mensagem estão vazios
      if (process.env.NODE_ENV === 'development' && conversationsToConvert.indexOf(conv) === 0) {
        if (!displayName || displayName === 'Sem nome') {
          console.warn('⚠️ [useConversationFilters] Nome vazio na primeira conversa:', {
            id: conv.id,
            contactName,
            clientName,
            waPushName,
            remoteJid,
            displayName
          });
        }
        if (!lastMessage) {
          console.warn('⚠️ [useConversationFilters] Mensagem vazia na primeira conversa:', {
            id: conv.id,
            conv_last_message: conv.conv_last_message,
            last_message: conv.last_message,
            lastMessage
          });
        }
      }
      
      return {
        // ✅ ID da tabela mod_comercial_atendimento_chat_conversations.id (PK)
        // Este ID será usado para buscar mensagens via FK conversation_id na tabela de mensagens
        // Esta é a forma correta de trabalhar com relacionamentos: usar ID da tabela (PK) e FK da tabela relacionada
        id: conv.id, // ID da tabela mod_comercial_atendimento_chat_conversations.id (UUID - PK)
        lid: conv.wa_remote_lid || undefined, // lid deve ser apenas wa_remote_lid, não id
        remoteJid: remoteJid || undefined, // Garantir que não seja string vazia
        name: displayName,
        pushName: waPushName, // Incluir pushName para compatibilidade
        lastMessage: lastMessage,
        lastMessageTime: (() => {
          // Priorizar timestamp da API se disponível e mais recente
          let dbTime = conv.last_message_at || conv.created_at;
          if (apiChat?.lastMessageTime) {
            const apiTime = apiChat.lastMessageTime;
            const dbTimeObj = dbTime ? new Date(dbTime) : null;
            // Usar timestamp da API se for mais recente ou se não houver timestamp no banco
            if (!dbTimeObj || apiTime > dbTimeObj) {
              return apiTime;
            }
          }
          return dbTime ? new Date(dbTime) : undefined;
        })(),
        unreadCount: (() => {
          // Priorizar unreadCount da API se disponível (pode ser mais atualizado)
          let rawCount = conv.unread_count || 0;
          if (apiChat?.unreadCount !== undefined && apiChat.unreadCount !== null) {
            rawCount = apiChat.unreadCount;
          }
          // Validar e limitar o valor para evitar números incorretos
          let validCount = 0;
          if (typeof rawCount === 'number' && Number.isFinite(rawCount) && rawCount >= 0) {
            validCount = Math.min(Math.floor(rawCount), 999);
          }
          
          if (process.env.NODE_ENV === 'development' && (rawCount !== validCount || rawCount > 99)) {
            console.log('📊 [useConversationFilters] unreadCount processado:', {
              raw: rawCount,
              unread_count: conv.unread_count,
              valid: validCount,
              conversationId: conv.id,
              contactName: conv.contact_name || conv.client_name
            });
          }
          return validCount;
        })(),
        conversationCategory: conv.category,
        status: conv.status,
        instanceName: conv.wa_instance_name || conv.whatsapp_instance_name || conv.metadata?.instance_name,
        instanceId: conv.instance_id || conv.metadata?.instance_id, // 🆕 Incluir instance_id no objeto convertido com fallback
        metadata: conv.metadata, // Incluir metadata para fallback se necessário
      };
    });
    
    console.log('✅ [useConversationFilters] Conversas convertidas:', converted.length);
    if (converted.length > 0) {
      console.log('📋 [useConversationFilters] Primeira conversa convertida:', converted[0]);
      if (converted.length <= 3) {
        console.log('📋 [useConversationFilters] TODAS as conversas convertidas:', converted.map(c => ({
          id: c.id,
          name: c.name,
          lid: c.lid,
          remoteJid: c.remoteJid,
          instanceId: c.instanceId,
          instanceName: c.instanceName
        })));
      }
    }
    
    // Resumo de diagnóstico se houver poucas conversas
    if (converted.length < 5 && allConversations.length > converted.length) {
      console.warn('⚠️ [useConversationFilters] DIAGNÓSTICO: Poucas conversas convertidas', {
        converted: converted.length,
        totalBanco: allConversations.length,
        selectedInstance,
        usandoChatsAPI: chats.length > 0,
        chatsAPICount: chats.length
      });
    }
    
    return converted;
  }, [chats, allConversations, selectedInstance, conversationsByIdentifier, matchesInstance, instances]);

  // Contadores por filtro - usar o total real do banco de dados
  // todasCount já considera a instância selecionada (todas ou específica)
  const counts = useMemo(() => {
    // Para "todas", usar todasCount do banco (sempre usar o valor do banco, não fallback)
    // Se todasCount for undefined/null (ainda não carregou), usar 0 temporariamente
    // NÃO usar allConversations.length como fallback pois ele é limitado
    const totalTodas = todasCount !== undefined && todasCount !== null ? todasCount : 0;
    
    console.log('📊 [useConversationFilters] Calculando counts:', {
      todasCount,
      todasCountType: typeof todasCount,
      todasCountIsDefined: todasCount !== undefined,
      allConversationsLength: allConversations.length,
      totalTodas,
      filaIdsSize: filaIds.size,
      ativasIdsSize: ativasIds.size,
      crmIdsSize: crmIds.size,
      posIdsSize: posIds.size,
      selectedInstance
    });
    
    // Para outros filtros, usar as contagens do banco de dados (countsFromDB)
    // Esses são os totais reais do banco, não apenas os arrays carregados
    console.log('📊 [useConversationFilters] Usando counts do banco:', {
      filaCountFromDB,
      ativasCountFromDB,
      crmCountFromDB,
      posCountFromDB,
      filaIdsSize: filaIds.size,
      ativasIdsSize: ativasIds.size
    });
    
    return {
      todas: totalTodas,
      fila: filaCountFromDB,
      ativas: ativasCountFromDB,
      crm: crmCountFromDB,
      pos: posCountFromDB,
    };
  }, [todasCount, allConversations.length, filaCountFromDB, ativasCountFromDB, crmCountFromDB, posCountFromDB, filaIds, ativasIds, selectedInstance]);

  // Conversas filtradas
  const filtered = useMemo(() => {
    console.log('🔍 [useConversationFilters] ===== APLICANDO FILTROS FINAIS =====');
    console.log('📋 [useConversationFilters] Filtro ativo:', filter);
    console.log('📋 [useConversationFilters] Busca:', search);
    console.log('📋 [useConversationFilters] Total de conversas antes do filtro:', conversationsAsChats.length);
    
    if (conversationsAsChats.length === 0) {
      console.warn('⚠️ [useConversationFilters] Nenhuma conversa para filtrar!');
      return [];
    }
    
    // Aplicar filtro de categoria/estado
    const afterCategoryFilter = conversationsAsChats.filter(c => {
      const passed = applyFilter(c);
      if (!passed && process.env.NODE_ENV === 'development' && conversationsAsChats.length <= 20) {
        console.log('❌ [useConversationFilters] Conversa filtrada pelo applyFilter:', {
          name: c.name || c.remoteJid || 'Sem nome',
          filter,
          id: c.id,
          lid: c.lid,
          remoteJid: c.remoteJid,
          status: c.status,
          conversationCategory: c.conversationCategory
        });
      }
      return passed;
    });
    
    console.log(`📊 [useConversationFilters] Após filtro de categoria (${filter}): ${afterCategoryFilter.length} de ${conversationsAsChats.length}`);
    
    // Aplicar filtro de busca
    const base = afterCategoryFilter.filter(c => {
      if (!search.trim()) return true;
      const term = search.trim().toLowerCase();
      const name = (c.name || '').toLowerCase();
      const jid = (c.remoteJid || '').toLowerCase();
      const lid = (c.lid || '').toLowerCase();
      return name.includes(term) || jid.includes(term) || lid.includes(term);
    });

    console.log(`✅ [useConversationFilters] Conversas após todos os filtros: ${base.length} de ${conversationsAsChats.length}`);
    
    if (base.length === 0 && conversationsAsChats.length > 0) {
      console.error('❌ [useConversationFilters] TODAS as conversas foram filtradas!', {
        totalConversations: conversationsAsChats.length,
        afterCategoryFilter: afterCategoryFilter.length,
        filter,
        search,
        selectedUserId,
        isAdmin,
        firstConversation: conversationsAsChats[0] ? {
          id: conversationsAsChats[0].id,
          name: conversationsAsChats[0].name,
          lid: conversationsAsChats[0].lid,
          remoteJid: conversationsAsChats[0].remoteJid,
          status: conversationsAsChats[0].status,
          conversationCategory: conversationsAsChats[0].conversationCategory,
          unreadCount: conversationsAsChats[0].unreadCount
        } : null,
        sampleConversations: conversationsAsChats.slice(0, 3).map(c => ({
          id: c.id,
          name: c.name,
          status: c.status,
          category: c.conversationCategory
        }))
      });
    }

    const sorted = [...base].sort((a, b) => {
      const aTime = a.lastMessageTime ? a.lastMessageTime.getTime() : 0;
      const bTime = b.lastMessageTime ? b.lastMessageTime.getTime() : 0;
      return bTime - aTime;
    });
    
    console.log('✅ [useConversationFilters] Conversas finais ordenadas:', sorted.length);
    return sorted;
  }, [conversationsAsChats, search, applyFilter, filter]);

  // Suavizar updates (mas usar valor direto quando não há conversas para evitar delay)
  const deferredFiltered = useDeferredValue(filtered);
  
  // Se não há conversas filtradas, usar o valor direto para evitar delay desnecessário
  // Isso garante que quando não há conversas, o componente atualize imediatamente
  const finalFiltered = filtered.length === 0 ? filtered : deferredFiltered;

  return {
    counts,
    filtered: finalFiltered,
  };
};


