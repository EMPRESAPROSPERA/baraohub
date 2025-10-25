
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { User, Phone, MessageCircle, Clock, Tag, Bot, Briefcase, Plus } from 'lucide-react';
import type { ChatConversation } from '@/modules/comercial/atendimento/hooks/useConversationsSegmented';
import { getStatusColorClass } from '../utils/stageUtils';
import { ConversationChat } from '../ConversationChat';
import { CreateNegocioForm } from '../../business/CreateNegocioForm';
import styles from './ConversationViewModal.module.css';

interface ConversationViewModalProps {
  conversation: ChatConversation | null;
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: string;
}

export const ConversationViewModal = ({ conversation, isOpen, onClose, defaultTab = 'conversa' }: ConversationViewModalProps) => {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [isCreateNegocioModalOpen, setIsCreateNegocioModalOpen] = useState(false);
  
  // Reset tab when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(defaultTab);
    }
  }, [isOpen, defaultTab]);
  
  if (!conversation) return null;


  const getStatusLabel = (status: string) => {
    const labels = {
      'aberta': 'Aberta',
      'em_atendimento': 'Em Atendimento',
      'aguardando': 'Aguardando',
      'fechada': 'Fechada',
    };
    return labels[status as keyof typeof labels] || status;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={styles.dialog}>
        <DialogHeader>
          <DialogTitle className={styles.headerTitle}>
            <MessageCircle className={styles.headerIcon} />
            {conversation.client_name} - {conversation.client_phone}
          </DialogTitle>
        </DialogHeader>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className={styles.tabs}>
          <TabsList className={styles.tabsList}>
            <TabsTrigger value="conversa" className={styles.tabTrigger}>
              <MessageCircle className={styles.tabIcon} />
              Conversa
            </TabsTrigger>
            <TabsTrigger value="informacoes" className={styles.tabTrigger}>
              <User className={styles.tabIcon} />
              Informações
            </TabsTrigger>
            <TabsTrigger value="negocio" className={styles.tabTrigger}>
              <Briefcase className={styles.tabIcon} />
              Criar Negócio
            </TabsTrigger>
          </TabsList>

          <TabsContent value="conversa" className={styles.tabContent}>
            <div className={styles.chatContainer}>
              <ConversationChat 
                conversation={{
                  ...conversation,
                  client_email: conversation.client_email || null
                } as any}
                onConversationDeleted={onClose}
              />
            </div>
          </TabsContent>

          <TabsContent value="informacoes" className={styles.infoContainer}>
            <div className={styles.infoContent}>
              {/* Informações do Cliente */}
              <div className={styles.clientBox}>
                <div className={styles.clientBoxHeader}>
                  <div className={styles.clientBoxLeft}>
                    <User className={styles.clientIcon} />
                    <span className={styles.clientName}>{conversation.client_name}</span>
                  </div>
                  <div className={styles.clientBadges}>
                    <Badge className={getStatusColorClass(conversation.conv_status)}>
                      {getStatusLabel(conversation.conv_status)}
                    </Badge>
                    {conversation.ai_active && (
                      <Badge variant="outline" className={styles.aiBadge}>
                        <Bot className="h-3 w-3 mr-1" />
                        IA Ativa
                      </Badge>
                    )}
                  </div>
                </div>
                
                <div className={styles.detailsGrid}>
                  <div className={styles.detailItem}>
                    <Phone className={styles.detailIcon} />
                    <span>{conversation.client_phone}</span>
                  </div>
                  
                  {conversation.client_email && (
                    <div className={styles.detailItem}>
                      <span className="text-muted-foreground">Email:</span>
                      <span>{conversation.client_email}</span>
                    </div>
                  )}
                  
                  <div className={styles.detailItem}>
                    <Clock className={styles.detailIcon} />
                    <span>Último contato: {new Date(conversation.conv_last_contact_at).toLocaleString('pt-BR')}</span>
                  </div>
                  
                  <div className={styles.detailItem}>
                    <MessageCircle className={styles.detailIcon} />
                    <span>Canal: {conversation.conv_channel}</span>
                  </div>
                </div>

                {conversation.conv_tags && conversation.conv_tags.length > 0 && (
                  <div className={styles.conv_tagsSection}>
                    <div className={styles.conv_tagsHeader}>
                      <Tag className={styles.conv_tagsIcon} />
                      <span className={styles.conv_tagsTitle}>Tags:</span>
                    </div>
                    <div className={styles.conv_tagsList}>
                      {conversation.conv_tags.map((tag, index) => (
                        <Badge key={index} variant="outline" className={styles.tag}>
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Informações Adicionais */}
              <div className={styles.additionalInfo}>
                <div>
                  <span className={styles.infoLabel}>Posição na Fila:</span>
                  <span className={styles.infoValue}>{conversation.conv_queue_position || 'N/A'}</span>
                </div>
                
                <div>
                  <span className={styles.infoLabel}>Prioridade:</span>
                  <span className={styles.infoValue}>
                    {conversation.conv_priority === 3 ? 'Alta' : 
                     conversation.conv_priority === 2 ? 'Média' : 'Baixa'}
                  </span>
                </div>
                
                <div>
                  <span className={styles.infoLabel}>Aguardando:</span>
                  <span className={styles.infoValue}>{conversation.conv_is_waiting ? 'Sim' : 'Não'}</span>
                </div>
                
                {conversation.conv_origin_number && (
                  <div>
                    <span className={styles.infoLabel}>Número de Origem:</span>
                    <span className={styles.infoValue}>{conversation.conv_origin_number}</span>
                  </div>
                )}

                {conversation.conv_assigned_to_name && (
                  <div>
                    <span className={styles.infoLabel}>Atribuído a:</span>
                    <span className={styles.infoValue}>{conversation.conv_assigned_to_name}</span>
                  </div>
                )}
              </div>

              {/* Última Mensagem */}
              {conversation.conv_last_message && (
                <div className={styles.lastMessageBox}>
                  <h4 className={styles.lastMessageTitle}>Última Mensagem:</h4>
                  <p className={styles.lastMessageContent}>
                    {conversation.conv_last_message}
                  </p>
                  <p className={styles.lastMessageTime}>
                    {new Date(conversation.conv_last_message_at).toLocaleString('pt-BR')}
                  </p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="negocio" className={styles.negocioContainer}>
            <div className="max-h-[calc(95vh-200px)] overflow-y-auto">
              <CreateNegocioForm
                conversationId={conversation.id}
                onSuccess={() => {
                  setActiveTab('conversa');
                  onClose();
                }}
                onCancel={() => setActiveTab('informacoes')}
              />
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
