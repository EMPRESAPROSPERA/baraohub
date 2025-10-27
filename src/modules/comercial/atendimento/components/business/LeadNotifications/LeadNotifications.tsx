import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ATENDIMENTO_LIVE_PATH } from '../../../constants/routes';
import { Bell, Phone, User } from 'lucide-react';
import { Button } from '@/core/ui/library/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import styles from './LeadNotifications.module.css';

interface LeadNotification {
  id: string;
  lead_id: string;
  lead_name: string;
  lead_phone: string;
  notification_type: 'new_lead' | 'lead_assigned' | 'message_received';
  created_at: string;
  is_read: boolean;
}

export const LeadNotifications: React.FC = () => {
  const [notifications, setNotifications] = useState<LeadNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    // Configurar real-time para novos leads
    const leadsChannel = supabase
      .channel('new-leads-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'imported_leads',
          filter: 'status=eq.aberto'
        },
        (payload) => {
          const newLead = payload.new as any;
          
          // Criar notificação
          const notification: LeadNotification = {
            id: `lead-${newLead.id}`,
            lead_id: newLead.id,
            lead_name: newLead.nome,
            lead_phone: newLead.telefone,
            notification_type: 'new_lead',
            created_at: new Date().toISOString(),
            is_read: false
          };

          setNotifications(prev => [notification, ...prev.slice(0, 9)]);
          setUnreadCount(prev => prev + 1);

          // Toast notification
          toast.success(`Novo lead: ${newLead.nome}`, {
            description: `Telefone: ${newLead.telefone}`,
            action: {
              label: 'Ver Leads',
              onClick: () => setShowNotifications(true)
            }
          });

          // Invalidar queries relacionadas
          queryClient.invalidateQueries({ queryKey: ['imported-leads'] });
        }
      )
      .subscribe();

    // Configurar real-time para novas conversas
    const conversationsChannel = supabase
      .channel('new-conversations-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_conversations'
        },
        (payload) => {
          const newConversation = payload.new as any;
          
          // Criar notificação
          const notification: LeadNotification = {
            id: `conversation-${newConversation.id}`,
            lead_id: newConversation.id,
            lead_name: newConversation.client_name,
            lead_phone: newConversation.client_phone,
            notification_type: 'message_received',
            created_at: new Date().toISOString(),
            is_read: false
          };

          setNotifications(prev => [notification, ...prev.slice(0, 9)]);
          setUnreadCount(prev => prev + 1);

          // Toast notification
          toast.info(`Nova conversa: ${newConversation.client_name}`, {
            description: `WhatsApp: ${newConversation.client_phone}`,
            action: {
              label: 'Ver Conversa',
              onClick: () => {
                // Navegar para a conversa
                window.location.href = `${ATENDIMENTO_LIVE_PATH}?conversation=${newConversation.id}`;
              }
            }
          });

          // Invalidar queries relacionadas
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(leadsChannel);
      supabase.removeChannel(conversationsChannel);
    };
  }, [queryClient]);

  const markAsRead = (notificationId: string) => {
    setNotifications(prev => 
      prev.map(notif => 
        notif.id === notificationId ? { ...notif, is_read: true } : notif
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(notif => ({ ...notif, is_read: true })));
    setUnreadCount(0);
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'new_lead':
        return <User className="h-4 w-4" />;
      case 'message_received':
        return <Phone className="h-4 w-4" />;
      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  const getNotificationText = (type: string) => {
    switch (type) {
      case 'new_lead':
        return 'Novo lead disponível';
      case 'message_received':
        return 'Nova mensagem recebida';
      default:
        return 'Notificação';
    }
  };

  return (
    <div className={styles.container}>
      {/* Botão de notificações */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => setShowNotifications(!showNotifications)}
        className={styles.notificationButton}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <Badge variant="destructive" className={styles.unreadBadge}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </Badge>
        )}
      </Button>

      {/* Painel de notificações */}
      {showNotifications && (
        <Card className={styles.panel}>
          <CardHeader className={styles.panelHeader}>
            <div className="flex items-center justify-between">
              <CardTitle className={styles.panelTitle}>Notificações</CardTitle>
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={markAllAsRead}
                  className={styles.markAllButton}
                >
                  Marcar todas como lidas
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className={styles.panelContent}>
            {notifications.length === 0 ? (
              <div className={styles.emptyState}>
                Nenhuma notificação recente
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`${styles.notificationItem} ${
                    notification.is_read ? styles.notificationItemRead : styles.notificationItemUnread
                  }`}
                  onClick={() => markAsRead(notification.id)}
                >
                  <div className={styles.notificationContent}>
                    <div className={styles.notificationIcon}>
                      {getNotificationIcon(notification.notification_type)}
                    </div>
                    <div className={styles.notificationDetails}>
                      <p className={styles.notificationText}>
                        {getNotificationText(notification.notification_type)}
                      </p>
                      <p className={styles.notificationSubtext}>
                        {notification.lead_name} - {notification.lead_phone}
                      </p>
                      <p className={styles.notificationTime}>
                        {new Date(notification.conv_created_at).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};


