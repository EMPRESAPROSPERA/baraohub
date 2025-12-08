import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { BarChart3, Clock } from 'lucide-react';
import { formatDate } from '../../utils/formatters';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';
import { supabase } from '@/integrations/supabase/client';
import styles from './StatisticsTab.module.css';

export interface StatisticsTabProps {
  conversation: ChatConversation;
}

export const StatisticsTab: React.FC<StatisticsTabProps> = ({ conversation }) => {
  const [messageCount, setMessageCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  // Buscar contagem total de mensagens da conversa
  useEffect(() => {
    const fetchMessageCount = async () => {
      try {
        setLoading(true);
        let conversationId = conversation.id;
        const remoteJid = conversation.wa_remote_jid;
        
        console.log('📊 [StatisticsTab] Buscando contagem de mensagens:', { conversationId, remoteJid });
        
        // Se não temos conversationId mas temos remoteJid, tentar buscar a conversa
        if (!conversationId && remoteJid) {
          const { data: convData } = await supabase
            .from('mod_comercial_atendimento_chat_conversations')
            .select('id')
            .eq('wa_remote_jid', remoteJid)
            .maybeSingle();
          
          if (convData) {
            conversationId = convData.id;
            console.log('📊 [StatisticsTab] Conversa encontrada por JID:', conversationId);
          }
        }
        
        if (!conversationId) {
          console.warn('⚠️ [StatisticsTab] Não foi possível determinar o ID da conversa');
          setMessageCount(null);
          return;
        }
        
        // Buscar todas as mensagens para contar apenas mensagens únicas
        // Isso evita contar duplicatas que podem existir no banco
        const { data: messages, error } = await supabase
          .from('mod_comercial_atendimento_chat_conversations_messages')
          .select('whatsapp_message_id, id, created_at')
          .eq('conversation_id', conversationId)
          .order('created_at', { ascending: true });

        console.log('📊 [StatisticsTab] Resultado da query:', { 
          totalRegistros: messages?.length || 0,
          error,
          conversationId 
        });

        if (error) {
          console.error('❌ [StatisticsTab] Erro ao buscar mensagens:', error);
          setMessageCount(null);
        } else if (messages && messages.length > 0) {
          // Contar apenas mensagens únicas por whatsapp_message_id
          // Se não tiver whatsapp_message_id, usar id como fallback
          const uniqueMessageIds = new Set<string>();
          
          messages.forEach(msg => {
            if (msg.whatsapp_message_id) {
              uniqueMessageIds.add(msg.whatsapp_message_id);
            } else if (msg.id) {
              // Se não tem whatsapp_message_id, usar id como identificador único
              uniqueMessageIds.add(msg.id);
            }
          });

          const total = uniqueMessageIds.size;
          console.log('✅ [StatisticsTab] Contagem de mensagens únicas:', {
            totalUnicas: total,
            totalRegistros: messages.length,
            duplicatas: messages.length - total
          });
          setMessageCount(total > 0 ? total : null);
        } else {
          console.log('📊 [StatisticsTab] Nenhuma mensagem encontrada');
          setMessageCount(null);
        }
      } catch (err) {
        console.error('❌ [StatisticsTab] Erro ao buscar contagem de mensagens:', err);
        setMessageCount(null);
      } finally {
        setLoading(false);
      }
    };

    if (conversation.id || conversation.wa_remote_jid) {
      fetchMessageCount();
    }
  }, [conversation.id, conversation.wa_remote_jid]);

  // Calcular dias ativo
  const calculateActiveDays = (): number => {
    const createdDate = conversation.conv_created_at || conversation.created_at;
    if (!createdDate) return 0;
    
    try {
      const created = new Date(createdDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      created.setHours(0, 0, 0, 0);
      const diffTime = today.getTime() - created.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      return diffDays >= 0 ? diffDays : 0;
    } catch {
      return 0;
    }
  };

  const activeDays = calculateActiveDays();

  return (
    <Card className={styles.card}>
      <CardHeader className={styles.header}>
        <CardTitle className={styles.title}>
          <div className={styles.titleIcon}>
            <BarChart3 className="h-4 w-4 text-green-600 dark:text-green-400" />
          </div>
          Estatísticas do Lead
        </CardTitle>
      </CardHeader>
      <CardContent className={styles.content}>
        <div className={styles.metricsGrid}>
          <div className={`${styles.metricCard} ${styles.metricCardBlue}`}>
            <div className={`${styles.metricValue} ${styles.metricValueBlue}`}>
              {loading ? '...' : (messageCount !== null ? messageCount : '-')}
            </div>
            <div className={`${styles.metricLabel} ${styles.metricLabelBlue}`}>Mensagens</div>
          </div>
          <div className={`${styles.metricCard} ${styles.metricCardGreen}`}>
            <div className={`${styles.metricValue} ${styles.metricValueGreen}`}>
              {activeDays > 0 ? activeDays : '-'}
            </div>
            <div className={`${styles.metricLabel} ${styles.metricLabelGreen}`}>Dias Ativo</div>
          </div>
        </div>
        
        <div className={styles.activitySection}>
          <h4 className={styles.activityTitle}>
            <Clock className={styles.activityTitleIcon} />
            Atividade Recente
          </h4>
          <div className={styles.activityList}>
            <div className={styles.activityItem}>
              <div className={`${styles.activityDot} ${styles.activityDotBlue}`}></div>
              <div className={styles.activityContent}>
                <span className={styles.activityLabel}>Conversa criada em</span>
                <span className={styles.activityDate}>
                  {(conversation.conv_created_at || conversation.created_at) 
                    ? formatDate(conversation.conv_created_at || conversation.created_at) 
                    : '-'}
                </span>
              </div>
            </div>
            <div className={styles.activityItem}>
              <div className={`${styles.activityDot} ${styles.activityDotGreen}`}></div>
              <div className={styles.activityContent}>
                <span className={styles.activityLabel}>Última atualização em</span>
                <span className={styles.activityDate}>
                  {conversation.updated_at 
                    ? formatDate(conversation.updated_at) 
                    : '-'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};


