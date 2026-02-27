/**
 * Hook privado para gerenciar lead conversation
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';
import { findConversation } from '../utils/conversationMatchers';

interface LiveSelection {
  instance: string;
  conversationId?: string;
  lid?: string;
  jid?: string;
}

export const useLeadConversation = (
  liveSelection: LiveSelection | null,
  allConversations: ChatConversation[]
) => {
  const [leadFromDb, setLeadFromDb] = useState<ChatConversation | null>(null);

  // Conversa derivada com fallbacks
  const leadConversation = useMemo(() => {
    if (leadFromDb) {
      console.log('✅ [useLeadConversation] Usando conversa do banco:', leadFromDb.id);
      return leadFromDb;
    }
    if (!liveSelection) {
      console.log('⚠️ [useLeadConversation] Sem liveSelection');
      return null;
    }
    
    console.log('🔍 [useLeadConversation] Buscando conversa em allConversations:', {
      liveSelection,
      allConversationsCount: allConversations.length,
      searchBy: {
        conversationId: liveSelection.conversationId,
        lid: liveSelection.lid,
        jid: liveSelection.jid,
        instance: liveSelection.instance
      }
    });
    
    const found = findConversation(allConversations, liveSelection);
    
    if (found) {
      console.log('✅ [useLeadConversation] Conversa encontrada em allConversations:', found.id);
    } else {
      console.warn('⚠️ [useLeadConversation] Conversa NÃO encontrada em allConversations.');
      console.log('🔍 [useLeadConversation] Tentando buscar no banco...');
    }
    
    return found;
  }, [leadFromDb, liveSelection, allConversations]);

  // Função para refresh manual
  const refreshSelectedLead = useCallback(async () => {
    if (!liveSelection) return;
    
    try {
      // Buscar todas as conversas e filtrar no cliente para evitar erros 400
      // Ou buscar filtrando por colunas que sabemos que existem
      const query = supabase
        .from(TABLES.CHAT_CONVERSATIONS)
        .select('*');

      const { data: allData, error } = await query;
      
      if (error) {
        console.error('❌ [useLeadConversation] Erro ao buscar conversas:', error);
        return;
      }
      
      if (!allData || allData.length === 0) {
        return;
      }
      
      // Filtrar no cliente - tentar múltiplas variações de campos
      let found: unknown = null;
      
      // Prioridade 1: Buscar por conversationId
      if (liveSelection.conversationId) {
        found = allData.find((c: unknown) => c.id === liveSelection.conversationId);
        if (found) {
          console.log('✅ [useLeadConversation] Refresh: Encontrada por conversationId:', found.id);
        }
      }
      
      // Prioridade 2: Buscar por JID
      if (!found && liveSelection.jid) {
        const normalizeJid = (jid: string) => {
          if (!jid) return '';
          return jid.split('@')[0].toLowerCase().trim();
        };
        
        const searchJid = normalizeJid(liveSelection.jid);
        const searchInstance = (liveSelection.instance || '').toLowerCase();
        
        found = allData.find((c: unknown) => {
          const cJid = normalizeJid(
            c.whatsapp_id || 
            c.contact_phone || 
            c.wa_remote_jid || 
            c.remote_jid || 
            ''
          );
          const cInstance = (c.instance_id || c.wa_instance_name || c.whatsapp_instance_name || '').toLowerCase();
          
          if (searchInstance && cInstance === searchInstance && cJid === searchJid) {
            return true;
          }
          return cJid === searchJid;
        });
        
        if (found) {
          console.log('✅ [useLeadConversation] Refresh: Encontrada por JID:', found.id);
        }
      }
      
      // Prioridade 3: Buscar por LID
      if (!found && liveSelection.lid) {
        const searchLid = (liveSelection.lid || '').toLowerCase().trim();
        const searchInstance = (liveSelection.instance || '').toLowerCase();
        
        found = allData.find((c: unknown) => {
          const cLid = (c.lid || c.wa_remote_lid || c.remote_lid || '').toLowerCase().trim();
          const cInstance = (c.instance_id || c.wa_instance_name || c.whatsapp_instance_name || '').toLowerCase();
          
          if (searchInstance && cInstance === searchInstance && cLid === searchLid) {
            return true;
          }
          return cLid === searchLid;
        });
        
        if (found) {
          console.log('✅ [useLeadConversation] Refresh: Encontrada por LID:', found.id);
        }
      }
      
      if (found) {
        console.log('✅ [useLeadConversation] Refresh: Conversa encontrada, atualizando estado:', {
          id: found.id,
          whatsapp_id: found.whatsapp_id,
          contact_phone: found.contact_phone,
          instance_id: found.instance_id
        });
        setLeadFromDb(found);
      } else {
        console.warn('⚠️ [useLeadConversation] Refresh: Conversa NÃO encontrada no banco:', {
          liveSelection,
          totalConversations: allData.length
        });
      }
    } catch (err) {
      console.error('❌ [useLeadConversation] Erro ao buscar conversa:', err);
    }
  }, [liveSelection]);

  // Fetch inicial do banco
  useEffect(() => {
    let cancelled = false;
    
    async function fetchLead() {
      if (!liveSelection) {
        setLeadFromDb(null);
        return;
      }
      
      try {
        // Query simples para evitar erros de coluna inexistente
        const { data: allData, error } = await supabase
          .from(TABLES.CHAT_CONVERSATIONS)
          .select('*');
        
        if (!cancelled) {
          if (error) {
            console.error('❌ [useLeadConversation] Erro ao buscar conversas:', error);
            setLeadFromDb(null);
            return;
          }
          
          if (!allData || allData.length === 0) {
            setLeadFromDb(null);
            return;
          }
          
          let found: unknown = null;
          
          // Log para debug
          if (process.env.NODE_ENV === 'development') {
            console.log('🔍 [useLeadConversation] Buscando conversa no banco:', {
              liveSelection,
              totalConversations: allData.length,
              sampleFields: allData.length > 0 ? Object.keys(allData[0]) : []
            });
          }
          
          // Prioridade 1: Buscar por conversationId (UUID)
          if (liveSelection.conversationId) {
            found = allData.find((c: unknown) => c.id === liveSelection.conversationId);
            if (found) {
              console.log('✅ [useLeadConversation] Encontrada por conversationId:', found.id);
            } else {
              console.warn('⚠️ [useLeadConversation] Não encontrada por conversationId:', liveSelection.conversationId);
            }
          }
          
          // Prioridade 2: Buscar por JID (whatsapp_id, contact_phone, wa_remote_jid, etc)
          if (!found && liveSelection.jid) {
            const normalizeJid = (jid: string) => {
              if (!jid) return '';
              return jid.split('@')[0].toLowerCase().trim();
            };
            
            const searchJid = normalizeJid(liveSelection.jid);
            const searchInstance = (liveSelection.instance || '').toLowerCase();
            
            // Tentar múltiplos campos possíveis para JID
            found = allData.find((c: unknown) => {
              const cJid = normalizeJid(
                c.whatsapp_id || 
                c.contact_phone || 
                c.wa_remote_jid || 
                c.remote_jid || 
                ''
              );
              const cInstance = (c.instance_id || c.wa_instance_name || c.whatsapp_instance_name || '').toLowerCase();
              
              // Tentar com instância primeiro
              if (searchInstance && cInstance === searchInstance && cJid === searchJid) {
                return true;
              }
              // Fallback: apenas JID
              return cJid === searchJid;
            });
            
            if (found) {
              console.log('✅ [useLeadConversation] Encontrada por JID:', {
                searchJid,
                foundId: found.id,
                foundJid: found.whatsapp_id || found.contact_phone
              });
            } else {
              console.warn('⚠️ [useLeadConversation] Não encontrada por JID:', {
                searchJid,
                instance: liveSelection.instance,
                totalConversations: allData.length
              });
            }
          }
          
          // Prioridade 3: Buscar por LID
          if (!found && liveSelection.lid) {
            const searchLid = (liveSelection.lid || '').toLowerCase().trim();
            const searchInstance = (liveSelection.instance || '').toLowerCase();
            
            found = allData.find((c: unknown) => {
              const cLid = (c.lid || c.wa_remote_lid || c.remote_lid || '').toLowerCase().trim();
              const cInstance = (c.instance_id || c.wa_instance_name || c.whatsapp_instance_name || '').toLowerCase();
              
              if (searchInstance && cInstance === searchInstance && cLid === searchLid) {
                return true;
              }
              return cLid === searchLid;
            });
            
            if (found) {
              console.log('✅ [useLeadConversation] Encontrada por LID:', found.id);
            }
          }
          
          // Se não achou e temos um ID que parece UUID no jid (caso estranho), tentar buscar por ID
          if (!found && liveSelection.jid && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(liveSelection.jid)) {
            found = allData.find((c: unknown) => c.id === liveSelection.jid);
            if (found) {
              console.log('✅ [useLeadConversation] Encontrada por JID como UUID:', found.id);
            }
          }
          
          if (found) {
            console.log('✅ [useLeadConversation] Conversa encontrada no banco:', found.id);
            setLeadFromDb(found);
          } else {
            console.warn('⚠️ [useLeadConversation] Conversa NÃO encontrada no banco.');
            setLeadFromDb(null);
          }
        }
      } catch (err) {
        if (!cancelled) {
          console.error('❌ [useLeadConversation] Erro ao buscar conversa:', err);
          setLeadFromDb(null);
        }
      }
    }
    
    void fetchLead();
    return () => { cancelled = true; };
  }, [liveSelection?.conversationId, liveSelection?.instance, liveSelection?.lid, liveSelection?.jid]);

  // Realtime subscription
  useEffect(() => {
    if (!leadConversation?.id) return;
    
    const channel = supabase
      .channel(`chat-conv:${leadConversation.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: TABLES.CHAT_CONVERSATIONS, // Nome correto da tabela
        filter: `id=eq.${leadConversation.id}`
      }, (payload: unknown) => {
        try {
          const updated = payload?.new || payload?.record;
          if (updated?.id === leadConversation.id) {
            setLeadFromDb(updated as unknown);
          }
        } catch {}
      })
      .subscribe();

    return () => {
      try { supabase.removeChannel(channel); } catch {}
    };
  }, [leadConversation?.id]);

  return {
    leadConversation,
    refreshSelectedLead,
  };
};
