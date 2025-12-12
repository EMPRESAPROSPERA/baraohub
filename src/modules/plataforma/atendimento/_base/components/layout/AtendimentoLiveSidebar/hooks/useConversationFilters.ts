/**
 * Hook privado para lógica de filtros de conversas
 */
import { useMemo, useCallback, useDeferredValue } from 'react';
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
}: UseConversationFiltersProps) => {
  
  // Função auxiliar para verificar se uma conversa pertence à instância selecionada
  const matchesInstance = useCallback((conv: any, instanceIdOrName: string): boolean => {
    if (instanceIdOrName === 'all') return true;
    
    // Debug logging
    if (process.env.NODE_ENV === 'development') {
      console.log('🔍 [matchesInstance] Verificando:', {
        selectedInstance: instanceIdOrName,
        convInstanceId: conv.instance_id || conv.wa_instance_id,
        convId: conv.id,
        contactName: conv.contact_name || conv.client_name
      });
    }
    
    // 1. Tentar por instance_id primeiro (campo direto da tabela - agora populado pela migração)
    const convInstanceId = conv.instance_id || conv.wa_instance_id;
    if (convInstanceId) {
      const matches = convInstanceId === instanceIdOrName;
      if (process.env.NODE_ENV === 'development' && matches) {
        console.log('✅ [matchesInstance] Match encontrado por instance_id:', {
          convInstanceId,
          selectedInstance: instanceIdOrName,
          contactName: conv.contact_name || conv.client_name
        });
      }
      return matches;
    }
    
    // 2. Se não tem instance_id, tentar pelo wa_instance_identifier no metadata (fallback para dados antigos)
    const metadata = conv.metadata || {};
    const waInstanceIdentifier = metadata.wa_instance_identifier || metadata['wa_instance_identifier'];
    
    if (waInstanceIdentifier) {
      // Buscar a instância selecionada
      const selectedInstanceInfo = instances.find(inst => inst.id === instanceIdOrName);
      if (selectedInstanceInfo) {
        // Por enquanto, se não encontrou por instance_id e tem wa_instance_identifier,
        // vamos assumir que pode ser da instância principal (barao-das-madeiras)
        // Isso é um fallback temporário - idealmente todas as conversas devem ter instance_id
        if (process.env.NODE_ENV === 'development') {
          console.log('⚠️ [matchesInstance] Conversa sem instance_id, usando fallback:', {
            waInstanceIdentifier,
            selectedInstance: instanceIdOrName,
            selectedInstanceName: selectedInstanceInfo.name
          });
        }
        return false; // Se não tem instance_id, não podemos garantir a correspondência
      }
    }
    
    // 3. Se não encontrou de nenhuma forma, não corresponde
    if (process.env.NODE_ENV === 'development') {
      console.log('❌ [matchesInstance] Nenhum match encontrado:', {
        selectedInstance: instanceIdOrName,
        convInstanceId,
        waInstanceIdentifier,
        contactName: conv.contact_name || conv.client_name
      });
    }
    return false;
  }, [instances]);
  
  // Conjuntos de IDs por filtro (filtrados por instância quando necessário - usando função auxiliar)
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
        const cat = (c as unknown as Record<string, unknown>).conv_category;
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
        const cat = (c as unknown as Record<string, unknown>).conv_category;
        return cat === 'pos_venda' || cat === 'pos' || cat === 'PÓS';
      })
      .map(c => getConversationIdentifier(c as unknown as Record<string, unknown>))
      .filter(Boolean) as string[]);
  }, [allConversations, selectedInstance, matchesInstance]);

  // Função de filtro por categoria
  const applyFilter = useCallback((c: LiveChat): boolean => {
    const conversationId = c.lid || c.remoteJid;
    if (!conversationId) return false;
    
    const categoryRaw: string = c.conversationCategory || '';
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
    
    if (!categoryMatch) return false;
    
    // Filtro por usuário (só para admin)
    if (isAdmin && selectedUserId !== 'all') {
      const conversation = conversationsByIdentifier.get(conversationId);
      
      // Se não encontrou a conversa no banco, tentar buscar pelo ID do chat
      if (!conversation && c.id) {
        const convById = conversationsByIdentifier.get(c.id);
        if (convById) {
          const assignedTo = convById.conv_assigned_to || (convById as any).assigned_to;
          
          if (selectedUserId === 'unassigned') {
            return !assignedTo;
          } else if (selectedUserId === 'admin-group') {
            const adminIds = sellers.filter(s => s.role === 'admin').map(s => s.id);
            return adminIds.includes(assignedTo || '');
          } else if (selectedUserId === 'vendedores-group') {
            const vendedorIds = sellers.filter(s => ['vendedor', 'supervisor'].includes(s.role)).map(s => s.id);
            return vendedorIds.includes(assignedTo || '');
          } else {
            return assignedTo === selectedUserId;
          }
        }
      }
      
      const assignedTo = conversation?.conv_assigned_to || (conversation as any)?.assigned_to;
      
      if (selectedUserId === 'unassigned') {
        return !assignedTo;
      } else if (selectedUserId === 'admin-group') {
        const adminIds = sellers.filter(s => s.role === 'admin').map(s => s.id);
        return adminIds.includes(assignedTo || '');
      } else if (selectedUserId === 'vendedores-group') {
        const vendedorIds = sellers.filter(s => ['vendedor', 'supervisor'].includes(s.role)).map(s => s.id);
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
    
    if (chats.length > 0) {
      console.log('✅ [useConversationFilters] Usando chats da API, mapeando com IDs do banco');
      // Mapear chats da API com IDs do banco quando disponíveis
      // Os chats já foram filtrados por instância em useConversationData
      return chats.map((chat: LiveChat) => {
        // Tentar encontrar a conversa correspondente no banco
        const dbConv = chat.id 
          ? conversationsByIdentifier.get(chat.id)
          : (chat.lid ? conversationsByIdentifier.get(chat.lid) 
             : (chat.remoteJid ? conversationsByIdentifier.get(chat.remoteJid) : null));
        
        // Se encontrou, incluir o ID do banco
        if (dbConv) {
          return {
            ...chat,
            id: dbConv.id, // 🆕 CRÍTICO: Incluir o ID da conversa do banco
          };
        }
        
        // Se não encontrou, manter o chat original (pode ter id, lid ou remoteJid da API)
        return chat;
      });
    }
    
    // Se não há chats da API, usar conversas do banco de dados
    console.log('📊 [useConversationFilters] Convertendo conversas do banco para formato LiveChat');
    
    // Filtrar por instância antes de converter (usando instance_id)
    let conversationsToConvert = allConversations;
    if (selectedInstance !== 'all') {
      const selectedInstanceInfo = instances.find(i => i.id === selectedInstance);
      console.log('🔍 [useConversationFilters] Filtrando por instância ID:', {
        selectedInstance,
        selectedInstanceName: selectedInstanceInfo?.name,
        totalConversations: allConversations.length,
        totalInstances: instances.length,
        instances: instances.map(i => ({ id: i.id, name: i.name }))
      });
      
      // Mostrar amostra de instance_ids nas conversas para debug
      if (allConversations.length > 0) {
        const sampleInstanceIds = [...new Set(
          allConversations.slice(0, 10).map((c: any) => 
            c.instance_id || c.wa_instance_id || 'null'
          )
        )];
        console.log('📋 [useConversationFilters] Amostra de instance_ids nas conversas:', sampleInstanceIds);
        
        // Mostrar distribuição completa
        const distribution = allConversations.reduce((acc: any, c: any) => {
          const id = c.instance_id || c.wa_instance_id || 'null';
          acc[id] = (acc[id] || 0) + 1;
          return acc;
        }, {});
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
      
      if (conversationsToConvert.length === 0 && allConversations.length > 0) {
        console.warn('⚠️ [useConversationFilters] NENHUMA conversa passou no filtro!', {
          selectedInstance,
          selectedInstanceName: selectedInstanceInfo?.name,
          totalConversations: allConversations.length,
          sampleConversation: allConversations[0] ? {
            id: allConversations[0].id,
            instance_id: (allConversations[0] as any).instance_id,
            contact_name: (allConversations[0] as any).contact_name
          } : null
        });
      }
    }
    
    const converted = conversationsToConvert.map((conv: any) => {
      // Debug: verificar se instance_id está presente
      if (process.env.NODE_ENV === 'development' && !conv.instance_id) {
        console.warn('⚠️ [useConversationFilters] Conversa sem instance_id:', {
          id: conv.id,
          contactName: conv.contact_name || conv.client_name,
          hasMetadata: !!conv.metadata,
          metadataKeys: conv.metadata ? Object.keys(conv.metadata) : []
        });
      }
      
      return {
        id: conv.id, // 🆕 CRÍTICO: Incluir o ID da conversa para busca precisa
        lid: conv.wa_remote_lid || conv.id,
        remoteJid: conv.wa_remote_jid,
        name: conv.contact_name || conv.client_name || conv.wa_remote_jid,
        lastMessage: conv.last_message || conv.conv_last_message,
        lastMessageTime: conv.last_message_at || conv.conv_last_message_at || conv.created_at 
          ? new Date(conv.last_message_at || conv.conv_last_message_at || conv.created_at) 
          : undefined,
        unreadCount: (() => {
          const rawCount = conv.unread_count || conv.conv_unread_count || 0;
          // Validar e limitar o valor para evitar números incorretos
          let validCount = 0;
          if (typeof rawCount === 'number' && Number.isFinite(rawCount) && rawCount >= 0) {
            validCount = Math.min(Math.floor(rawCount), 999);
          }
          
          if (process.env.NODE_ENV === 'development' && (rawCount !== validCount || rawCount > 99)) {
            console.log('📊 [useConversationFilters] unreadCount processado:', {
              raw: rawCount,
              unread_count: conv.unread_count,
              conv_unread_count: conv.conv_unread_count,
              valid: validCount,
              conversationId: conv.id,
              contactName: conv.contact_name || conv.client_name
            });
          }
          return validCount;
        })(),
        conversationCategory: conv.conv_category || conv.category,
        status: conv.conv_status || conv.status,
        instanceName: conv.wa_instance_name || conv.whatsapp_instance_name,
        instanceId: conv.instance_id, // 🆕 Incluir instance_id no objeto convertido
        metadata: conv.metadata, // Incluir metadata para fallback se necessário
      };
    });
    
    console.log('✅ [useConversationFilters] Conversas convertidas:', converted.length);
    if (converted.length > 0) {
      console.log('📋 [useConversationFilters] Primeira conversa convertida:', converted[0]);
    }
    
    return converted;
  }, [chats, allConversations, selectedInstance, conversationsByIdentifier, matchesInstance, instances]);

  // Contadores por filtro - usar o maior valor entre todasCount e conversationsAsChats.length
  // para garantir que mostre o número real mesmo se uma das fontes estiver limitada
  const counts = useMemo(() => {
    const totalTodas = Math.max(todasCount || 0, conversationsAsChats.length);
    
    return {
      todas: totalTodas,
      fila: conversationsAsChats.filter(c => {
        const id = c.lid || c.remoteJid;
        return id && filaIds.has(id) && ((c.unreadCount || 0) > 0);
      }).length,
      ativas: conversationsAsChats.filter(c => {
        const id = c.lid || c.remoteJid;
        return id && ativasIds.has(id);
      }).length,
      crm: conversationsAsChats.filter(c => {
        const id = c.lid || c.remoteJid;
        return id && crmIds.has(id);
      }).length,
      pos: conversationsAsChats.filter(c => {
        const id = c.lid || c.remoteJid;
        return id && posIds.has(id);
      }).length,
    };
  }, [todasCount, conversationsAsChats, filaIds, ativasIds, crmIds, posIds]);

  // Conversas filtradas
  const filtered = useMemo(() => {
    console.log('🔍 [useConversationFilters] Aplicando filtros...');
    console.log('📋 [useConversationFilters] Filtro ativo:', filter);
    console.log('📋 [useConversationFilters] Busca:', search);
    console.log('📋 [useConversationFilters] Total de conversas antes do filtro:', conversationsAsChats.length);
    
    const base = conversationsAsChats
      .filter(c => {
        const passed = applyFilter(c);
        if (!passed && conversationsAsChats.length <= 10) {
          console.log('❌ [useConversationFilters] Conversa filtrada:', c.name || c.remoteJid, 'Filtro:', filter);
        }
        return passed;
      })
      .filter(c => {
        if (!search.trim()) return true;
        const term = search.trim().toLowerCase();
        const name = (c.name || '').toLowerCase();
        const jid = (c.remoteJid || '').toLowerCase();
        const lid = (c.lid || '').toLowerCase();
        return name.includes(term) || jid.includes(term) || lid.includes(term);
      });

    console.log('✅ [useConversationFilters] Conversas após filtros:', base.length);

    return [...base].sort((a, b) => {
      const aTime = a.lastMessageTime ? a.lastMessageTime.getTime() : 0;
      const bTime = b.lastMessageTime ? b.lastMessageTime.getTime() : 0;
      return bTime - aTime;
    });
  }, [conversationsAsChats, search, applyFilter, filter]);

  // Suavizar updates
  const deferredFiltered = useDeferredValue(filtered);

  return {
    counts,
    filtered: deferredFiltered,
  };
};


