/**
 * 🔍 AUDITORIA COMPLETA: Verificação de Carregamento de Mensagens
 * 
 * Este script verifica todos os pontos do fluxo de carregamento de mensagens
 * para identificar onde está falhando.
 */

import { staticClient as supabase } from '@/integrations/supabase/staticClient';
import { findMessages } from '../services/bootstrap';
import { LiveConversationService } from '../services/liveConversationService';

export interface AuditResult {
  step: string;
  success: boolean;
  data?: unknown;
  error?: unknown;
  timestamp: string;
}

export interface FullAuditReport {
  conversationId: string;
  jid: string;
  instance: string;
  results: AuditResult[];
  summary: {
    totalSteps: number;
    passedSteps: number;
    failedSteps: number;
    criticalIssues: string[];
    warnings: string[];
  };
}

/**
 * Executa auditoria completa do carregamento de mensagens
 */
export async function auditMessageLoading(
  conversationId: string,
  jid: string,
  instance: string
): Promise<FullAuditReport> {
  const results: AuditResult[] = [];
  const criticalIssues: string[] = [];
  const warnings: string[] = [];

  console.log('🔍 [AUDITORIA] Iniciando auditoria completa...', {
    conversationId,
    jid,
    instance
  });

  // ==========================================
  // ETAPA 1: Verificar se a conversa existe
  // ==========================================
  try {
    const { data: conversation, error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select('*')
      .eq('id', conversationId)
      .maybeSingle();

    results.push({
      step: '1. Verificar conversa no banco',
      success: !error && !!conversation,
      data: {
        exists: !!conversation,
        hasWhatsappId: !!conversation?.whatsapp_id,
        whatsappId: conversation?.whatsapp_id,
        error: error ? { code: error.code, message: error.message } : null
      },
      error: error,
      timestamp: new Date().toISOString()
    });

    if (error) {
      criticalIssues.push(`Erro ao buscar conversa: ${error.message}`);
    } else if (!conversation) {
      criticalIssues.push(`Conversa não encontrada no banco: ${conversationId}`);
    } else if (!conversation.whatsapp_id) {
      warnings.push('Conversa existe mas não tem whatsapp_id');
    }
  } catch (error: unknown) {
    results.push({
      step: '1. Verificar conversa no banco',
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
    criticalIssues.push(`Exceção ao verificar conversa: ${error.message}`);
  }

  // ==========================================
  // ETAPA 2: Contar mensagens na tabela
  // ==========================================
  try {
    const { count, error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .select('*', { count: 'exact', head: true })
      .eq('conversation_id', conversationId);

    results.push({
      step: '2. Contar mensagens na tabela',
      success: !error,
      data: {
        totalMessages: count || 0,
        error: error ? { code: error.code, message: error.message } : null
      },
      error: error,
      timestamp: new Date().toISOString()
    });

    if (error) {
      criticalIssues.push(`Erro ao contar mensagens: ${error.message} (código: ${error.code})`);
    } else if (count === 0) {
      warnings.push(`Nenhuma mensagem encontrada na tabela para conversation_id: ${conversationId}`);
      
      // 🔍 DIAGNÓSTICO: Verificar se há mensagens com JID similar mas conversation_id diferente
      console.log('🔍 [AUDITORIA] Verificando se há mensagens em outras conversas com o mesmo JID...');
      
      // Limpar JID para busca
      const cleanJid = jid.includes('|') ? jid.split('|')[1] : jid;
      const phoneOnly = cleanJid.split('@')[0];
      
      // Buscar conversas que podem ter esse JID
      const { data: conversationsByJid } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('id, whatsapp_id')
        .or(`whatsapp_id.ilike.%${phoneOnly}%,whatsapp_id.eq.${cleanJid}`)
        .limit(10);
      
      console.log('🔍 [AUDITORIA] Conversas encontradas com JID similar:', {
        conversationsFound: conversationsByJid?.length || 0,
        conversationIds: conversationsByJid?.map(c => c.id),
        currentConversationId: conversationId,
        phoneOnly,
        cleanJid
      });
      
      // Verificar se alguma dessas conversas tem mensagens
      if (conversationsByJid && conversationsByJid.length > 0) {
        for (const conv of conversationsByJid) {
          if (conv.id === conversationId) continue; // Pular a conversa atual
          
          const { count: msgCount } = await supabase
            .from('mod_comercial_atendimento_chat_conversations_messages')
            .select('*', { count: 'exact', head: true })
            .eq('conversation_id', conv.id);
          
          if (msgCount && msgCount > 0) {
            warnings.push(`⚠️ ATENÇÃO: Encontrada conversa alternativa (${conv.id}) com ${msgCount} mensagens para o mesmo JID!`);
            console.warn(`⚠️ [AUDITORIA] Conversa alternativa encontrada:`, {
              conversationId: conv.id,
              whatsappId: conv.whatsapp_id,
              messageCount: msgCount,
              currentConversationId: conversationId
            });
          }
        }
      }
    } else {
      console.log(`✅ [AUDITORIA] Encontradas ${count} mensagens na tabela`);
    }
  } catch (error: unknown) {
    results.push({
      step: '2. Contar mensagens na tabela',
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
    criticalIssues.push(`Exceção ao contar mensagens: ${error.message}`);
  }

  // ==========================================
  // ETAPA 3: Buscar mensagens com query simples
  // ==========================================
  try {
    const { data: messages, error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .select('id, conversation_id, content, created_at, message_type, is_from_me')
      .eq('conversation_id', conversationId)
      .limit(10);

    results.push({
      step: '3. Buscar mensagens (query simples)',
      success: !error,
      data: {
        messagesFound: messages?.length || 0,
        sampleMessages: messages?.slice(0, 3).map(m => ({
          id: m.id,
          hasContent: !!m.content,
          messageType: m.message_type,
          createdAt: m.created_at
        })),
        error: error ? { code: error.code, message: error.message } : null
      },
      error: error,
      timestamp: new Date().toISOString()
    });

    if (error) {
      criticalIssues.push(`Erro na query simples: ${error.message} (código: ${error.code})`);
    } else if (!messages || messages.length === 0) {
      warnings.push('Query simples retornou 0 mensagens');
    }
  } catch (error: unknown) {
    results.push({
      step: '3. Buscar mensagens (query simples)',
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
    criticalIssues.push(`Exceção na query simples: ${error.message}`);
  }

  // ==========================================
  // ETAPA 4: Testar findMessages com UUID
  // ==========================================
  try {
    const messages = await findMessages(instance, conversationId, { limit: 50 });
    
    results.push({
      step: '4. Testar findMessages com UUID',
      success: true,
      data: {
        messagesReturned: messages.length,
        sampleMessages: messages.slice(0, 3).map(m => ({
          hasKey: !!m.key,
          hasMessage: !!m.message,
          keyId: m.key?.id,
          remoteJid: m.key?.remoteJid
        }))
      },
      timestamp: new Date().toISOString()
    });

    if (messages.length === 0) {
      warnings.push('findMessages retornou 0 mensagens');
    }
  } catch (error: unknown) {
    results.push({
      step: '4. Testar findMessages com UUID',
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
    criticalIssues.push(`Erro em findMessages: ${error.message}`);
  }

  // ==========================================
  // ETAPA 5: Testar findMessages com JID
  // ==========================================
  try {
    const messages = await findMessages(instance, jid, { limit: 50 });
    
    results.push({
      step: '5. Testar findMessages com JID',
      success: true,
      data: {
        messagesReturned: messages.length,
        sampleMessages: messages.slice(0, 3).map(m => ({
          hasKey: !!m.key,
          hasMessage: !!m.message,
          keyId: m.key?.id,
          remoteJid: m.key?.remoteJid
        }))
      },
      timestamp: new Date().toISOString()
    });

    if (messages.length === 0) {
      warnings.push('findMessages com JID retornou 0 mensagens');
    }
  } catch (error: unknown) {
    results.push({
      step: '5. Testar findMessages com JID',
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
    criticalIssues.push(`Erro em findMessages com JID: ${error.message}`);
  }

  // ==========================================
  // ETAPA 6: Testar LiveConversationService.loadConversation
  // ==========================================
  try {
    const liveMsgs = await LiveConversationService.loadConversation(instance, jid, 50);
    
    results.push({
      step: '6. Testar LiveConversationService.loadConversation',
      success: true,
      data: {
        liveMsgsReturned: liveMsgs.length,
        sampleLiveMsgs: liveMsgs.slice(0, 3).map(m => ({
          msgId: m.msgId?.slice(-6),
          remoteJid: m.remoteJid,
          messageType: m.messageType,
          hasText: !!m.text
        }))
      },
      timestamp: new Date().toISOString()
    });

    if (liveMsgs.length === 0) {
      warnings.push('LiveConversationService retornou 0 mensagens');
    }
  } catch (error: unknown) {
    results.push({
      step: '6. Testar LiveConversationService.loadConversation',
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
    criticalIssues.push(`Erro em LiveConversationService: ${error.message}`);
  }

  // ==========================================
  // ETAPA 7: Verificar estrutura das mensagens
  // ==========================================
  try {
    const { data: sampleMessages } = await supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .limit(1);

    if (sampleMessages && sampleMessages.length > 0) {
      const msg = sampleMessages[0];
      results.push({
        step: '7. Verificar estrutura da mensagem',
        success: true,
        data: {
          hasConversationId: !!msg.conversation_id,
          hasContent: !!msg.content,
          hasCreatedAt: !!msg.created_at,
          hasMessageType: !!msg.message_type,
          hasIsFromMe: typeof msg.is_from_me === 'boolean',
          conversationIdValue: msg.conversation_id,
          conversationIdMatches: msg.conversation_id === conversationId,
          fields: Object.keys(msg)
        },
        timestamp: new Date().toISOString()
      });

      if (msg.conversation_id !== conversationId) {
        criticalIssues.push(`conversation_id não coincide! Esperado: ${conversationId}, Encontrado: ${msg.conversation_id}`);
      }
    } else {
      results.push({
        step: '7. Verificar estrutura da mensagem',
        success: false,
        error: 'Nenhuma mensagem encontrada para análise',
        timestamp: new Date().toISOString()
      });
      warnings.push('Não foi possível verificar estrutura: nenhuma mensagem encontrada');
    }
  } catch (error: unknown) {
    results.push({
      step: '7. Verificar estrutura da mensagem',
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
    criticalIssues.push(`Exceção ao verificar estrutura: ${error.message}`);
  }

  // ==========================================
  // RESUMO
  // ==========================================
  const passedSteps = results.filter(r => r.success).length;
  const failedSteps = results.filter(r => !r.success).length;

  const report: FullAuditReport = {
    conversationId,
    jid,
    instance,
    results,
    summary: {
      totalSteps: results.length,
      passedSteps,
      failedSteps,
      criticalIssues,
      warnings
    }
  };

  console.log('📊 [AUDITORIA] Relatório completo:', report);
  console.log('📊 [AUDITORIA] Resumo:', {
    passou: passedSteps,
    falhou: failedSteps,
    total: results.length,
    issuesCriticos: criticalIssues.length,
    avisos: warnings.length
  });

  // 🔍 DIAGNÓSTICO FINAL: Se não há mensagens, verificar se há problema de importação
  const messageCountResult = results.find(r => r.step === '2. Contar mensagens na tabela');
  const messageCount = messageCountResult?.data?.totalMessages || 0;
  
  if (messageCount === 0 && !criticalIssues.length) {
    console.warn('⚠️ [AUDITORIA] DIAGNÓSTICO: Nenhuma mensagem encontrada para esta conversa');
    console.warn('⚠️ [AUDITORIA] Possíveis causas:');
    console.warn('  1. Mensagens nunca foram importadas do n8n para esta conversa');
    console.warn('  2. Mensagens estão em outra conversa (conversation_id diferente)');
    console.warn('  3. Problema no fluxo de importação do n8n');
    console.warn('  4. Mensagens foram deletadas ou nunca existiram');
    console.warn('');
    console.warn('💡 [AUDITORIA] Ações recomendadas:');
    console.warn('  1. Verificar se o fluxo n8n está importando mensagens para esta conversa');
    console.warn('  2. Verificar se há outras conversas com o mesmo JID que possam ter as mensagens');
    console.warn('  3. Verificar logs do n8n para ver se há erros na importação');
    console.warn('  4. Executar importação manual se necessário');
  }

  return report;
}

/**
 * Função auxiliar para executar auditoria a partir do estado atual
 */
export async function auditFromConversationState(
  conversationId: string,
  jid: string | undefined,
  instance: string
): Promise<FullAuditReport> {
  // Se não tem JID, tentar buscar
  let actualJid = jid;
  if (!actualJid) {
    const { data: conversation } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select('whatsapp_id')
      .eq('id', conversationId)
      .maybeSingle();
    
    actualJid = conversation?.whatsapp_id || conversationId;
  }

  return auditMessageLoading(conversationId, actualJid, instance);
}

