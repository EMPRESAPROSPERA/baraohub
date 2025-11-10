/**
 * Message Import Service
 * Processa e salva mensagens retornadas pelo N8N em lotes no Supabase
 */

import { supabase } from '@/integrations/supabase/client';

export interface MessageFromN8n {
  // IDs e identificadores
  wa_key_id: string;
  wa_timestamp: number;
  ts_message: string;
  ts_read?: string;
  
  // Remetente
  sender_type: 'agent' | 'client';
  sender_name?: string;
  sender_wa_id: string;
  sender_wa_number: string;
  
  // Destinatário
  recipient_type?: 'agent' | 'client';
  recipient_name?: string;
  recipient_wa_id?: string;
  recipient_wa_number?: string;
  
  // Conteúdo
  message_type: string;
  message_text?: string;
  
  // Status e metadata
  status?: string;
  from_me: boolean;
  is_group: boolean;
  
  // Dados brutos
  raw_data?: any;
}

export interface ImportProgress {
  current: number;
  total: number;
  percentage: number;
  status: 'processing' | 'completed' | 'failed';
  error?: string;
}

/**
 * Salva mensagens em lotes no Supabase
 */
export async function saveMessagesInBatches(
  messages: MessageFromN8n[],
  instanceId: string,
  setupId: string,
  onProgress?: (progress: ImportProgress) => void
): Promise<{ success: boolean; error?: string }> {
  const BATCH_SIZE = 100;
  const totalMessages = messages.length;
  let currentCount = 0;

  try {
    // Processar em lotes
    for (let i = 0; i < messages.length; i += BATCH_SIZE) {
      const batch = messages.slice(i, i + BATCH_SIZE);
      
      // Preparar dados para inserção (sem conversation_id por enquanto)
      const messagesToInsert = batch.map(msg => ({
        instance_id: instanceId,
        whatsapp_message_id: msg.wa_key_id,
        wa_timestamp: msg.wa_timestamp,
        ts_message: msg.ts_message,
        ts_read: msg.ts_read || null,
        
        sender_type: msg.sender_type,
        sender_name: msg.sender_name || null,
        sender_is_agent: msg.from_me,
        
        message_type: msg.message_type,
        content: msg.message_text || null,
        
        status: msg.status || 'delivered',
        is_from_me: msg.from_me,
        
        metadata: msg.raw_data || null,
        
        // Campos adicionados pela migration 017
        media_type: msg.raw_data?.message?.imageMessage ? 'image' 
                  : msg.raw_data?.message?.videoMessage ? 'video'
                  : msg.raw_data?.message?.audioMessage ? 'audio'
                  : msg.raw_data?.message?.documentMessage ? 'document'
                  : null,
        media_has: !!(msg.raw_data?.message?.imageMessage || 
                      msg.raw_data?.message?.videoMessage || 
                      msg.raw_data?.message?.audioMessage || 
                      msg.raw_data?.message?.documentMessage),
      }));

      // Inserir lote no banco usando upsert para evitar duplicatas
      const { error: insertError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations_messages')
        .upsert(messagesToInsert, {
          onConflict: 'whatsapp_message_id',
          ignoreDuplicates: true,
        });

      if (insertError) {
        console.error('[messageImportService] Erro ao inserir lote:', insertError);
        throw new Error(`Erro ao salvar mensagens: ${insertError.message}`);
      }

      // Atualizar contador
      currentCount += batch.length;
      const percentage = Math.round((currentCount / totalMessages) * 100);

      // Atualizar progresso no n8n_setup
      const { error: updateError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_setup')
        .update({
          step_messages_imported: currentCount,
          step_messages_total: totalMessages,
          import_progress: percentage,
          import_progress_current: currentCount,
          import_progress_total: totalMessages,
          step_messages_status: currentCount >= totalMessages ? 'completed' : 'processing',
          updated_at: new Date().toISOString(),
        })
        .eq('id', setupId);

      if (updateError) {
        console.error('[messageImportService] Erro ao atualizar progresso:', updateError);
      }

      // Notificar progresso
      if (onProgress) {
        onProgress({
          current: currentCount,
          total: totalMessages,
          percentage,
          status: currentCount >= totalMessages ? 'completed' : 'processing',
        });
      }

      // Aguardar um pouco entre lotes para não sobrecarregar o banco
      if (i + BATCH_SIZE < messages.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    // Marcar como concluído
    await supabase
      .from('mod_comercial_atendimento_whatsapp_n8n_setup')
      .update({
        step_messages_status: 'completed',
        step_messages_completed_at: new Date().toISOString(),
        overall_status: 'completed',
      })
      .eq('id', setupId);

    return { success: true };
  } catch (error: any) {
    console.error('[messageImportService] Erro ao salvar mensagens:', error);

    // Marcar como falho
    await supabase
      .from('mod_comercial_atendimento_whatsapp_n8n_setup')
      .update({
        step_messages_status: 'failed',
        step_messages_error: error.message,
      })
      .eq('id', setupId);

    if (onProgress) {
      onProgress({
        current: currentCount,
        total: totalMessages,
        percentage: Math.round((currentCount / totalMessages) * 100),
        status: 'failed',
        error: error.message,
      });
    }

    return { success: false, error: error.message };
  }
}

/**
 * Valida timestamp (agora aceita decimais)
 */
function validateTimestamp(timestamp: any): number {
  try {
    if (!timestamp) return Date.now() / 1000;
    
    const ts = Number(timestamp);
    if (isNaN(ts) || ts <= 0) return Date.now() / 1000;
    
    return ts; // Retorna como está (com decimais se houver)
  } catch (error) {
    console.warn('Erro ao validar timestamp:', timestamp, error);
    return Date.now() / 1000;
  }
}

/**
 * Converte timestamp do WhatsApp para ISO string de forma segura
 */
function safeTimestampToISO(timestamp: any): string {
  try {
    if (!timestamp) return new Date().toISOString();
    
    // WhatsApp timestamps podem vir em segundos ou milissegundos
    const ts = Number(timestamp);
    if (isNaN(ts) || ts <= 0) return new Date().toISOString();
    
    // Remover decimais antes de processar
    const tsInt = Math.floor(ts);
    
    // Se for menor que um timestamp razoável em milissegundos, multiplicar por 1000
    const timestampMs = tsInt < 10000000000 ? tsInt * 1000 : tsInt;
    
    const date = new Date(timestampMs);
    if (isNaN(date.getTime())) return new Date().toISOString();
    
    return date.toISOString();
  } catch (error) {
    console.warn('Erro ao converter timestamp:', timestamp, error);
    return new Date().toISOString();
  }
}

/**
 * Normaliza mensagens do formato do N8N para o formato do banco
 */
export function normalizeMessagesFromN8n(rawMessages: any[]): MessageFromN8n[] {
  return rawMessages.map(msg => {
    const timestamp = msg.messageTimestamp || msg.wa_timestamp || Date.now() / 1000;
    
    return {
      wa_key_id: msg.key?.id || msg.wa_key_id || `msg_${Date.now()}_${Math.random()}`,
      wa_timestamp: validateTimestamp(timestamp), // Agora aceita decimais!
      ts_message: safeTimestampToISO(timestamp),
      ts_read: msg.ts_read ? safeTimestampToISO(msg.ts_read) : undefined,
      
      sender_type: msg.key?.fromMe ? 'agent' : 'client',
      sender_name: msg.pushName || msg.sender_name || '',
      sender_wa_id: msg.key?.remoteJid || msg.sender_wa_id || '',
      sender_wa_number: (msg.key?.remoteJid || msg.sender_wa_id || '')?.split('@')[0] || '',
      
      recipient_type: msg.key?.fromMe ? 'client' : 'agent',
      recipient_wa_id: msg.key?.remoteJid || msg.recipient_wa_id,
      recipient_wa_number: (msg.key?.remoteJid || msg.recipient_wa_id)?.split('@')[0],
      
      message_type: Object.keys(msg.message || {})[0] || 'unknown',
      message_text: msg.message?.conversation 
        || msg.message?.extendedTextMessage?.text
        || msg.message_text
        || '',
      
      status: msg.status || 'delivered',
      from_me: msg.key?.fromMe || false,
      is_group: (msg.key?.remoteJid || '').endsWith('@g.us'),
      
      raw_data: msg,
    };
  });
}

