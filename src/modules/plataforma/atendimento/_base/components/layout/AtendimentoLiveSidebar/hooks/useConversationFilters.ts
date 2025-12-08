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
  lid?: string;
  remoteJid?: string;
  unreadCount?: number;
  name?: string;
  lastMessageTime?: Date;
  conversationCategory?: string;
  status?: string;
}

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
}: UseConversationFiltersProps) => {
  
  // Conjuntos de IDs por filtro
  const filaIds = useMemo(() => 
    new Set((queueConversations || []).map(c => getConversationIdentifier(c as unknown as Record<string, unknown>)).filter(Boolean) as string[]), 
    [queueConversations]
  );
  
  const ativasIds = useMemo(() => 
    new Set((activeConversations || []).map(c => getConversationIdentifier(c as unknown as Record<string, unknown>)).filter(Boolean) as string[]), 
    [activeConversations]
  );
  
  const crmIds = useMemo(() => 
    new Set((allConversations || [])
      .filter(c => {
        const cat = (c as unknown as Record<string, unknown>).conv_category;
        return cat === 'crm' || cat === 'CRM';
      })
      .map(c => getConversationIdentifier(c as unknown as Record<string, unknown>))
      .filter(Boolean) as string[]), 
    [allConversations]
  );
  
  const posIds = useMemo(() => 
    new Set((allConversations || [])
      .filter(c => {
        const cat = (c as unknown as Record<string, unknown>).conv_category;
        return cat === 'pos_venda' || cat === 'pos' || cat === 'PÓS';
      })
      .map(c => getConversationIdentifier(c as unknown as Record<string, unknown>))
      .filter(Boolean) as string[]), 
    [allConversations]
  );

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
      
      if (selectedUserId === 'unassigned') {
        return !conversation?.conv_assigned_to;
      } else if (selectedUserId === 'admin-group') {
        const adminIds = sellers.filter(s => s.role === 'admin').map(s => s.id);
        return adminIds.includes(conversation?.conv_assigned_to || '');
      } else if (selectedUserId === 'vendedores-group') {
        const vendedorIds = sellers.filter(s => ['vendedor', 'supervisor'].includes(s.role)).map(s => s.id);
        return vendedorIds.includes(conversation?.conv_assigned_to || '');
      } else {
        return conversation?.conv_assigned_to === selectedUserId;
      }
    }
    
    return true;
  }, [filter, selectedUserId, isAdmin, filaIds, ativasIds, crmIds, posIds, conversationsByIdentifier, sellers]);

  // Converter allConversations para formato LiveChat quando chats estiver vazio
  const conversationsAsChats = useMemo(() => {
    console.log('🔍 [useConversationFilters] Chats da API:', chats.length);
    console.log('🔍 [useConversationFilters] Conversas do banco:', allConversations.length);
    
    if (chats.length > 0) {
      console.log('✅ [useConversationFilters] Usando chats da API, mapeando com IDs do banco');
      // Mapear chats da API com IDs do banco quando disponíveis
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
    const converted = allConversations.map((conv: any) => ({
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
    }));
    
    console.log('✅ [useConversationFilters] Conversas convertidas:', converted.length);
    if (converted.length > 0) {
      console.log('📋 [useConversationFilters] Primeira conversa convertida:', converted[0]);
    }
    
    return converted;
  }, [chats, allConversations]);

  // Contadores por filtro
  const counts = useMemo(() => ({
    todas: todasCount || conversationsAsChats.length,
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
  }), [todasCount, conversationsAsChats, filaIds, ativasIds, crmIds, posIds]);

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


