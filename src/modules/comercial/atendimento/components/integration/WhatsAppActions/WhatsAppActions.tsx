
import React from 'react';
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Eye, UserCheck, CheckCircle, MessageCircle, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { useEvolutionAPI, useWhatsAppIntegration } from '@/integrations/evolution';
import styles from './WhatsAppActions.module.css';

// Helper para obter instância atual
const getCurrentInstance = (integration: { instance_name?: string } | null): string => {
  return integration?.instance_name || 'default';
};

interface WhatsAppActionsProps {
  conversationId: string;
  status: string;
  clientPhone: string;
  onStatusChange: (newStatus: string) => void;
}

export const WhatsAppActions = ({ 
  conversationId, 
  status, 
  clientPhone, 
  onStatusChange 
}: WhatsAppActionsProps) => {
  
  // Hooks para integração com Evolution API
  const { integration } = useWhatsAppIntegration();
  const { sendMessage, isLoading } = useEvolutionAPI(
    integration ? {
      baseURL: integration.api_url,
      apiKey: integration.api_key,
      instanceName: integration.instance_name
    } : undefined
  );
  
  const handleSpyConversation = async () => {
    toast.info('Visualizando conversa em modo espião...');
    // Funcionalidade específica de espionar - manter como estava
  };

  const handleTakeOver = async () => {
    onStatusChange('em_atendimento');
    toast.success('Conversa assumida com sucesso!');
    
    // Enviar mensagem automática de "atendimento iniciado" via Evolution API
    if (integration) {
      try {
        await sendMessage({
          instance: getCurrentInstance(integration),
          number: clientPhone,
          text: 'Olá! Seu atendimento foi iniciado. Como posso ajudá-lo?',
          delay: 1000
        });
      } catch (error) {
        console.error('Erro ao enviar mensagem de boas-vindas:', error);
      }
    }
  };

  const handleFinishConversation = async () => {
    onStatusChange('finalizada');
    toast.success('Atendimento finalizado!');
    
    // Enviar mensagem de encerramento via Evolution API
    if (integration) {
      try {
        await sendMessage({
          instance: getCurrentInstance(integration),
          number: clientPhone,
          text: 'Atendimento finalizado. Obrigado por entrar em contato! 😊',
          delay: 1000
        });
      } catch (error) {
        console.error('Erro ao enviar mensagem de encerramento:', error);
      }
    }
  };

  const handleStartWhatsApp = async () => {
    // Abrir WhatsApp Web
    const url = `https://wa.me/${clientPhone.replace(/\D/g, '')}`;
    window.open(url, '_blank');
    
    // Opcionalmente, enviar mensagem via API também
    if (integration && status === 'em_atendimento') {
      try {
        await sendMessage({
          instance: getCurrentInstance(integration),
          number: clientPhone,
          text: 'Continuando nosso atendimento...',
          delay: 1000
        });
      } catch (error) {
        console.error('Erro ao enviar mensagem:', error);
      }
    }
  };

  const getStatusColor = (status: string) => {
    const colors = {
      'nova': styles.statusBadgeNova,
      'em_atendimento': styles.statusBadgeAtendimento,
      'aguardando': styles.statusBadgeAguardando,
      'finalizada': styles.statusBadgeFinalizada,
      'abandonada': styles.statusBadgeAbandonada,
    };
    return colors[status as keyof typeof colors] || styles.statusBadgeAbandonada;
  };

  const getStatusLabel = (status: string) => {
    const labels = {
      'nova': 'Nova',
      'em_atendimento': 'Em Atendimento',
      'aguardando': 'Aguardando',
      'finalizada': 'Finalizada',
      'abandonada': 'Abandonada',
    };
    return labels[status as keyof typeof labels] || status;
  };

  return (
    <div className={styles.container}>
      <Badge className={`${styles.statusBadge} ${getStatusColor(status)}`}>
        {getStatusLabel(status)}
      </Badge>
      
      <div className={styles.actionsGroup}>
        {status === 'nova' && (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={handleSpyConversation}
              className={styles.actionButton}
            >
              <Eye className={styles.actionIcon} />
              Espiar
            </Button>
            
            <Button
              size="sm"
              variant="outline"
              onClick={handleTakeOver}
              disabled={isLoading}
              className={styles.actionButton}
            >
              <UserCheck className={styles.actionIcon} />
              {isLoading ? 'Assumindo...' : 'Assumir'}
            </Button>
          </>
        )}
        
        {status === 'em_atendimento' && (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={handleStartWhatsApp}
              disabled={isLoading}
              className={styles.actionButton}
            >
              <MessageCircle className={styles.actionIcon} />
              WhatsApp
            </Button>
            
            <Button
              size="sm"
              variant="outline"
              onClick={handleFinishConversation}
              disabled={isLoading}
              className={styles.actionButton}
            >
              <CheckCircle className={styles.actionIcon} />
              {isLoading ? 'Finalizando...' : 'Finalizar'}
            </Button>
          </>
        )}
        
        {(status === 'aguardando' || status === 'finalizada') && (
          <Button
            size="sm"
            variant="outline"
            onClick={handleStartWhatsApp}
            disabled={isLoading}
            className={styles.actionButton}
          >
            <Phone className={styles.actionIcon} />
            {isLoading ? 'Enviando...' : 'Contatar'}
          </Button>
        )}
      </div>
      
      {/* Indicador de operação da Evolution API */}
      {isLoading && (
        <div className={styles.loadingIndicator}>
          <div className={styles.loadingDot} />
        </div>
      )}
    </div>
  );
};
