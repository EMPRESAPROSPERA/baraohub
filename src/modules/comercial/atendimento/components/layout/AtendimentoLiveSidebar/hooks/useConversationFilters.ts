/**
 * Hook privado para lógica de filtros de conversas
 */
import { useMemo, useCallback, useDeferredValue } from 'react';
import type { ChatConversation } from '@/modules/comercial/atendimento/types';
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
    const statusRaw: string = c.conv_status || '';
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

  // Contadores por filtro
  const counts = useMemo(() => ({
    todas: todasCount,
    fila: chats.filter(c => {
      const id = c.lid || c.remoteJid;
      return id && filaIds.has(id) && ((c.unreadCount || 0) > 0);
    }).length,
    ativas: chats.filter(c => {
      const id = c.lid || c.remoteJid;
      return id && ativasIds.has(id);
    }).length,
    crm: chats.filter(c => {
      const id = c.lid || c.remoteJid;
      return id && crmIds.has(id);
    }).length,
    pos: chats.filter(c => {
      const id = c.lid || c.remoteJid;
      return id && posIds.has(id);
    }).length,
  }), [todasCount, chats, filaIds, ativasIds, crmIds, posIds]);

  // Conversas filtradas
  const filtered = useMemo(() => {
    const base = chats
      .filter(c => applyFilter(c))
      .filter(c => {
        if (!search.trim()) return true;
        const term = search.trim().toLowerCase();
        const name = (c.name || '').toLowerCase();
        return name.includes(term) || (c.remoteJid || '').includes(term);
      });

    return [...base].sort((a, b) => {
      const aTime = a.lastMessageTime ? a.lastMessageTime.getTime() : 0;
      const bTime = b.lastMessageTime ? b.lastMessageTime.getTime() : 0;
      return bTime - aTime;
    });
  }, [chats, search, applyFilter]);

  // Suavizar updates
  const deferredFiltered = useDeferredValue(filtered);

  return {
    counts,
    filtered: deferredFiltered,
  };
};


