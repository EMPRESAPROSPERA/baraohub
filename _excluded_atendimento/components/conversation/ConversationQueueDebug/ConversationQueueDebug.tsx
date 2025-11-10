import React from 'react';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { useConversations } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { Card, CardHeader, CardTitle, CardContent } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import styles from './ConversationQueueDebug.module.css';

export const ConversationQueueDebug: React.FC = () => {
  const { user } = useAuth();
  const { queueConversations, activeConversations } = useConversations();

  const { data: assignments } = useQuery({
    queryKey: ['seller-assignments', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('mod_comercial_atendimento_whatsapp_seller_assignments')
        .select('*')
        .eq('user_id', user?.id);
      return data || [];
    },
    enabled: !!user
  });

  const { data: userProfile } = useQuery({
    queryKey: ['user-profile', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('core_profiles')
        .select('role')
        .eq('id', user?.id)
        .single();
      return data;
    },
    enabled: !!user
  });

  return (
    <Card className={styles.card}>
      <CardHeader>
        <CardTitle className={styles.title}>🔍 Debug - Fila de Atendimento</CardTitle>
      </CardHeader>
      <CardContent className={styles.content}>
        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>👤 Informações do Usuário</h4>
          <div className={styles.sectionContent}>
            <div className={styles.infoRow}><span className={styles.infoLabel}>ID:</span> {user?.id}</div>
            <div className={styles.infoRow}><span className={styles.infoLabel}>Role:</span> <Badge>{userProfile?.role}</Badge></div>
            <div className={styles.infoRow}><span className={styles.infoLabel}>Nome:</span> {user?.user_metadata?.full_name}</div>
          </div>
        </div>

        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>📋 Atribuições WhatsApp</h4>
          {assignments?.length === 0 ? (
            <p className={styles.emptyQueue}>Nenhuma instância atribuída</p>
          ) : (
            <div className={styles.assignmentsList}>
              {assignments?.map((assignment, index) => (
                <div key={index} className={styles.assignmentItem}>
                  <Badge variant={assignment.is_active ? "default" : "secondary"}>
                    {assignment.instance_name}
                  </Badge>
                  <span className={styles.assignmentTag}>Tag: {assignment.seller_tag}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>💬 Contadores de Conversas</h4>
          <div className={styles.countersGrid}>
            <div className={styles.counter}>
              <p className={`${styles.counterValue} ${styles.counterValueQueue}`}>{queueConversations?.length || 0}</p>
              <p className={styles.counterLabel}>Na Fila</p>
            </div>
            <div className={styles.counter}>
              <p className={`${styles.counterValue} ${styles.counterValueActive}`}>{activeConversations?.length || 0}</p>
              <p className={styles.counterLabel}>Ativas</p>
            </div>
          </div>
        </div>

        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>🔄 Conversas na Fila (Detalhes)</h4>
          {queueConversations?.length === 0 ? (
            <p className={styles.emptyQueue}>Nenhuma conversa na fila</p>
          ) : (
            <div className={styles.queueList}>
              {queueConversations?.slice(0, 5).map((conv) => (
                <div key={conv.id} className={styles.queueItem}>
                  <div className={styles.queueItemRow}><span className={styles.infoLabel}>Cliente:</span> {conv.client_name}</div>
                  <div className={styles.queueItemRow}><span className={styles.infoLabel}>Telefone:</span> {conv.client_phone}</div>
                  <div className={styles.queueItemRow}><span className={styles.infoLabel}>Instância:</span> {conv.wa_instance_name}</div>
                  <div className={styles.queueItemRow}><span className={styles.infoLabel}>Status:</span> <Badge variant="outline">{conv.conv_status}</Badge></div>
                  <div className={styles.queueItemRow}><span className={styles.infoLabel}>Última mensagem:</span> {new Date(conv.conv_last_message_at).toLocaleString()}</div>
                </div>
              ))}
              {queueConversations && queueConversations.length > 5 && (
                <p className={styles.moreConversations}>... e mais {queueConversations.length - 5} conversas</p>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};