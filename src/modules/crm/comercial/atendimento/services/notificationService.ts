import { supabase } from '@/integrations/supabase/client';

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  alert_type: 'info' | 'success' | 'warning' | 'error';
  is_read: boolean;
  created_at: string;
  priority?: string;
  expires_at?: string;
  action_url?: string;
}

export class NotificationService {
  /**
   * Criar notificação
   */
  static async createNotification(
    userId: string,
    title: string,
    message: string,
    type: 'info' | 'success' | 'warning' | 'error' = 'info',
    data?: any
  ): Promise<Notification | null> {
    // Usar tabela de alertas existente em vez de notifications não existente
    const { data: notification, error } = await supabase
      .from('alerts')
      .insert({
        user_id: userId,
        title,
        message,
        alert_type: type,
        is_read: false,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // Expirar em 7 dias
      })
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar notificação:', error);
      return null;
    }

    return notification as Notification;
  }

  /**
   * Buscar notificações do usuário
   */
  static async getUserNotifications(userId: string, limit = 50): Promise<Notification[]> {
    const { data, error } = await supabase
      .from('alerts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Erro ao buscar notificações:', error);
      return [];
    }

    return (data || []) as Notification[];
  }

  /**
   * Marcar notificação como lida
   */
  static async markAsRead(notificationId: string): Promise<boolean> {
    const { error } = await supabase
      .from('alerts')
      .update({ is_read: true })
      .eq('id', notificationId);

    if (error) {
      console.error('Erro ao marcar notificação como lida:', error);
      return false;
    }

    return true;
  }

  /**
   * Marcar todas as notificações como lidas
   */
  static async markAllAsRead(userId: string): Promise<boolean> {
    const { error } = await supabase
      .from('alerts')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) {
      console.error('Erro ao marcar todas as notificações como lidas:', error);
      return false;
    }

    return true;
  }

  /**
   * Deletar notificação
   */
  static async deleteNotification(notificationId: string): Promise<boolean> {
    const { error } = await supabase
      .from('alerts')
      .delete()
      .eq('id', notificationId);

    if (error) {
      console.error('Erro ao deletar notificação:', error);
      return false;
    }

    return true;
  }

  /**
   * Contar notificações não lidas
   */
  static async countUnreadNotifications(userId: string): Promise<number> {
    const { count, error } = await supabase
      .from('alerts')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) {
      console.error('Erro ao contar notificações não lidas:', error);
      return 0;
    }

    return count || 0;
  }

  /**
   * Notificar nova conversa
   */
  static async notifyNewConversation(
    userId: string,
    conversationId: string,
    clientName: string
  ): Promise<void> {
    await this.createNotification(
      userId,
      'Nova conversa',
      `Nova conversa iniciada com ${clientName}`,
      'info',
      { conversationId, clientName }
    );
  }

  /**
   * Notificar conversa transferida
   */
  static async notifyConversationTransferred(
    userId: string,
    conversationId: string,
    clientName: string,
    fromUser: string
  ): Promise<void> {
    await this.createNotification(
      userId,
      'Conversa transferida',
      `Conversa de ${clientName} foi transferida para você por ${fromUser}`,
      'warning',
      { conversationId, clientName, fromUser }
    );
  }

  /**
   * Notificar mensagem não lida
   */
  static async notifyUnreadMessage(
    userId: string,
    conversationId: string,
    clientName: string,
    messagePreview: string
  ): Promise<void> {
    await this.createNotification(
      userId,
      'Nova mensagem',
      `${clientName}: ${messagePreview}`,
      'info',
      { conversationId, clientName, messagePreview }
    );
  }
}
