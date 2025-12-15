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
    // Usar lid, remoteJid ou id como identificador (id é o fallback quando os outros não estão disponíveis)
    const conversationId = c.lid || c.remoteJid || c.id;
    if (!conversationId) {
      return false;
    }
    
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
    
    if (!categoryMatch) {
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
      const assignedTo = conversation?.conv_assigned_to || (conversation as any)?.assigned_to;
      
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
        
        // Se encontrou conversa no banco, enriquecer com dados do banco
        if (dbConv) {
          const dbConvAny = dbConv as any;
          
          // Priorizar dados do banco para nome e mensagem se o chat da API não tiver
          const contactName = (dbConvAny.contact_name && String(dbConvAny.contact_name).trim() !== '') 
            ? String(dbConvAny.contact_name) 
            : undefined;
          const clientName = (dbConvAny.client_name && String(dbConvAny.client_name).trim() !== '') 
            ? String(dbConvAny.client_name) 
            : undefined;
          const waPushName = (dbConvAny.wa_push_name && String(dbConvAny.wa_push_name).trim() !== '') 
            ? String(dbConvAny.wa_push_name) 
            : undefined;
          
          // Nome: usar do banco se disponível, senão usar do chat da API
          const displayName = contactName || clientName || waPushName || chat.name || chat.remoteJid || 'Sem nome';
          
          // Mensagem: usar do banco se disponível, senão usar do chat da API
          const lastMessage = dbConvAny.conv_last_message || dbConvAny.last_message || chat.lastMessage;
          
          return {
            ...chat,
            id: dbConv.id, // 🆕 CRÍTICO: Incluir o ID da conversa do banco
            name: displayName, // Usar nome do banco se disponível
            pushName: waPushName || chat.pushName, // Incluir pushName
            lastMessage: lastMessage, // Usar mensagem do banco se disponível
          };
        }
        
        // Se não encontrou, manter o chat original (pode ter id, lid ou remoteJid da API)
        return chat;
      });
    }
    
    // Se não há chats da API, usar conversas do banco de dados
    console.log('📊 [useConversationFilters] Convertendo conversas do banco para formato LiveChat');
    console.log('📊 [useConversationFilters] Total de conversas do banco antes do filtro:', allConversations.length);
    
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
          conv_last_message: conv.conv_last_message,
          last_message: conv.last_message,
          conv_last_message_at: conv.conv_last_message_at,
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
        : undefined;
      const remoteJid = (conv.wa_remote_jid && String(conv.wa_remote_jid).trim() !== '') 
        ? String(conv.wa_remote_jid) 
        : undefined;
      
      // Nome final: contact_name → client_name → wa_push_name → wa_remote_jid
      const displayName = contactName || clientName || waPushName || remoteJid || 'Sem nome';
      
      // Mapear última mensagem de todos os campos possíveis
      const lastMessage = conv.conv_last_message || conv.last_message || undefined;
      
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
        id: conv.id, // 🆕 CRÍTICO: Incluir o ID da conversa para busca precisa
        lid: conv.wa_remote_lid || undefined, // lid deve ser apenas wa_remote_lid, não id
        remoteJid: remoteJid || undefined, // Garantir que não seja string vazia
        name: displayName,
        pushName: waPushName, // Incluir pushName para compatibilidade
        lastMessage: lastMessage,
        lastMessageTime: conv.conv_last_message_at || conv.last_message_at || conv.created_at 
          ? new Date(conv.conv_last_message_at || conv.last_message_at || conv.created_at) 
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
        const id = c.lid || c.remoteJid || c.id;
        return id && filaIds.has(id) && ((c.unreadCount || 0) > 0);
      }).length,
      ativas: conversationsAsChats.filter(c => {
        const id = c.lid || c.remoteJid || c.id;
        return id && ativasIds.has(id);
      }).length,
      crm: conversationsAsChats.filter(c => {
        const id = c.lid || c.remoteJid || c.id;
        return id && crmIds.has(id);
      }).length,
      pos: conversationsAsChats.filter(c => {
        const id = c.lid || c.remoteJid || c.id;
        return id && posIds.has(id);
      }).length,
    };
  }, [todasCount, conversationsAsChats, filaIds, ativasIds, crmIds, posIds]);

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
    
    const base = conversationsAsChats
      .filter(c => {
        const passed = applyFilter(c);
        if (!passed && conversationsAsChats.length <= 10) {
          console.log('❌ [useConversationFilters] Conversa filtrada pelo applyFilter:', {
            name: c.name || c.remoteJid,
            filter,
            id: c.id,
            lid: c.lid,
            remoteJid: c.remoteJid
          });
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

    console.log('✅ [useConversationFilters] Conversas após filtros:', base.length, 'de', conversationsAsChats.length);
    
    if (base.length === 0 && conversationsAsChats.length > 0) {
      console.error('❌ [useConversationFilters] TODAS as conversas foram filtradas!', {
        totalConversations: conversationsAsChats.length,
        filter,
        search,
        firstConversation: conversationsAsChats[0] ? {
          id: conversationsAsChats[0].id,
          name: conversationsAsChats[0].name,
          lid: conversationsAsChats[0].lid,
          remoteJid: conversationsAsChats[0].remoteJid,
          status: conversationsAsChats[0].status,
          conversationCategory: conversationsAsChats[0].conversationCategory
        } : null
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


