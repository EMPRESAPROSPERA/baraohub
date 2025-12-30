import React from 'react';
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Users, User } from 'lucide-react';
import { getDisplayName, getAvatarInitials, isGroupJid, truncateText } from '../../../../../whatsapp-live/utils/index';
import { formatMessageTime } from '@/modules/plataforma/atendimento/_base/whatsapp-live/utils/messageUtils';
import type { ConversationSelection } from '../../../../../whatsapp-live/types/index';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';
import { getCardStyle, formatName } from '../../utils/formatters';
import { debug } from '@/core/modules/debug-control';
import styles from './ConversationItem.module.css';

interface LiveConversation {
  id?: string;
  lid?: string;
  remoteJid?: string;
  name?: string;
  pushName?: string;
  isGroup?: boolean;
  participantCount?: number;
  profilePicUrl?: string;
  lastMessage?: string;
  lastMessageTime?: Date;
  unreadCount?: number;
  instanceName?: string;
  assignedTo?: string;
  assignedToName?: string;
  tags?: string[];
  status?: string;
  instanceId?: string; // ID da instância (preferencial)
}

export interface ConversationItemProps {
  conversation: LiveConversation;
  selected: ConversationSelection | null;
  onSelectConversation: (selection: ConversationSelection) => void;
  instance: string; // Nome da instância ativa (fallback)
  instanceId?: string; // ID da instância ativa
  conversationsByIdentifier: Map<string, ChatConversation>;
}

export const ConversationItem = React.memo<ConversationItemProps>(({
  conversation,
  selected,
  onSelectConversation,
  instance,
  instanceId,
  conversationsByIdentifier
}) => {
  // Usar id como fallback quando lid e remoteJid não estão disponíveis
  const selectedId = selected?.lid || selected?.jid || selected?.conversationId;
  const conversationId = conversation.lid || conversation.remoteJid || conversation.id;
  const isSelected = selectedId === conversationId;
  const isGroup = conversation.isGroup ?? isGroupJid(conversation.remoteJid || undefined);
  const displayName = getDisplayName(conversation.remoteJid || '', conversation.name);
  const avatarInitials = getAvatarInitials(displayName);

  const atendimentoConv = conversation.id 
    ? conversationsByIdentifier.get(conversation.id)
    : (conversation.lid ? conversationsByIdentifier.get(conversation.lid) 
       : (conversation.remoteJid ? conversationsByIdentifier.get(conversation.remoteJid) : null));
  
  const assignedToFromView = conversation.assignedTo;
  const assignedToNameFromView = conversation.assignedToName;
  const tagsFromView = conversation.tags;

  const isAssigned = !!(assignedToFromView || atendimentoConv?.assigned_to);
  const assignedUserName = formatName(
    (assignedToNameFromView || atendimentoConv?.assigned_to_name || '')
    .split(' ')[0]
    || (tagsFromView?.[0] || atendimentoConv?.tags?.[0] || '')
      .split(' ')[0]
    || 'Vendedor'
  );

  // Validar e corrigir unreadCount
  const validUnreadCount = (() => {
    const count = conversation.unreadCount || 0;
    if (typeof count !== 'number' || count < 0 || !Number.isFinite(count)) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('⚠️ [ConversationItem] unreadCount inválido:', {
          value: count,
          type: typeof count,
          conversationId: conversation.id,
          conversationLid: conversation.lid,
          rawValue: conversation.unreadCount
        });
      }
      return 0;
    }
    // Limitar a 999 para evitar valores absurdos
    const limited = Math.min(Math.floor(count), 999);
    if (count !== limited && process.env.NODE_ENV === 'development' && count > 99) {
      console.log('📊 [ConversationItem] unreadCount limitado:', {
        original: count,
        limited,
        conversationId: conversation.id,
        conversationLid: conversation.lid
      });
    }
    return limited;
  })();

  const handleClick = () => {
    // Priorizar ID da instância se disponível
    const selectedInstance = conversation.instanceId || conversation.instanceName || instanceId || instance;
    
    console.log('🖱️ [ConversationItem] ===== CLIQUE EM CONVERSA =====', {
      conversationId: conversation.id,
      conversationName: conversation.name,
      jid: conversation.remoteJid,
      lid: conversation.lid,
      instanceId: conversation.instanceId,
      instanceName: conversation.instanceName,
      selectedInstance,
      willCallOnSelectConversation: true
    });
    
    debug.selection('Selecionando conversa na sidebar', {
      conversationInstanceName: conversation.instanceName,
      fallbackInstance: instance,
      selectedInstance,
      jid: conversation.remoteJid,
      conversationId: conversation.id
    });
    
    const selection: ConversationSelection = { 
      instance: selectedInstance,
      // ✅ ID da tabela mod_comercial_atendimento_chat_conversations.id (PK)
      // Este ID será usado para buscar mensagens via FK conversation_id na tabela de mensagens
      conversationId: conversation.id, // ID da tabela (UUID - PK)
      lid: conversation.lid,
      jid: conversation.remoteJid,
      name: conversation.name,
      pushName: conversation.pushName,
      isGroup,
      participantCount: conversation.participantCount,
      profilePicUrl: conversation.profilePicUrl
    };
    
    console.log('🖱️ [ConversationItem] Chamando onSelectConversation com selection:', {
      conversationId: selection.conversationId,
      jid: selection.jid,
      lid: selection.lid,
      instance: selection.instance,
      name: selection.name
    });
    
    onSelectConversation(selection);
  };

  return (
    <Button
      variant="ghost"
      className={`${styles.container} ${isSelected ? styles.containerSelected : ''} ${isAssigned ? styles.statusAssigned : styles.statusFree} group ${getCardStyle(isSelected, isAssigned)} h-auto px-4 py-3`}
      onClick={handleClick}
      title={conversation.remoteJid}
    >
      <div className={styles.contentWrapper}>
        {/* Avatar */}
        <div className={styles.avatarContainer}>
          {conversation.profilePicUrl && conversation.profilePicUrl.trim() !== '' && conversation.profilePicUrl !== 'null' ? (
            <>
              <img
                src={conversation.profilePicUrl}
                alt={displayName}
                className={styles.avatarImage}
                referrerPolicy="no-referrer"
                onLoad={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'block';
                  const fallback = target.nextElementSibling as HTMLElement;
                  if (fallback) fallback.style.display = 'none';
                }}
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  const fallback = target.nextElementSibling as HTMLElement;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
              <div className={styles.avatarFallback} style={{ display: 'flex' }}>
                <User className={styles.avatarFallbackIcon} />
              </div>
            </>
          ) : (
            <div className={`${styles.avatarInitials} ${
              isGroup ? styles.avatarInitialsGroup : styles.avatarInitialsIndividual
            }`}>
              {(() => {
                const isPhoneNumber = /^[\d\s+\-()]+$/.test(displayName.trim());
                if (isPhoneNumber || !avatarInitials || avatarInitials.trim() === '' || avatarInitials.match(/^[\d()+\-\s]+$/)) {
                  return <User className={`${styles.avatarIcon} ${isGroup ? styles.avatarIconGroup : styles.avatarIconIndividual}`} />;
                }
                return <span className={`${styles.avatarText} ${isGroup ? styles.avatarTextGroup : ''}`}>{avatarInitials}</span>;
              })()}
            </div>
          )}
        </div>

        {/* Conteúdo */}
        <div className={styles.content}>
          {/* Nome e horário */}
          <div className={styles.header}>
            <div className={styles.headerLeft}>
              {isGroup ? (
                <Users className={`${styles.headerIcon} ${styles.headerIconGroup}`} />
              ) : (
                <User className={`${styles.headerIcon} ${styles.headerIconIndividual}`} />
              )}
              <span className={styles.displayName}>
                {displayName}
                {isGroup && conversation.participantCount && (
                  <span className={styles.participantCount}>
                    ({conversation.participantCount})
                  </span>
                )}
              </span>
            </div>
            {conversation.lastMessageTime && (
              <span className={styles.timestamp}>
                {formatMessageTime(conversation.lastMessageTime.getTime())}
              </span>
            )}
          </div>

          {/* Prévia da mensagem */}
          <div className={styles.messagePreview}>
            <span className={styles.messageText}>
              {conversation.lastMessage 
                ? truncateText(conversation.lastMessage, 45)
                : "Sem mensagens"
              }
            </span>
            {validUnreadCount > 0 && (
              <Badge className={styles.unreadBadge}>
                {validUnreadCount > 99 ? '99+' : validUnreadCount}
              </Badge>
            )}
          </div>

          {/* Status do atendimento */}
          <div className={styles.statusContainer}>
            {isAssigned ? (
              <Badge className={styles.statusBadgeAssigned} variant="outline">
                👤 {assignedUserName}
              </Badge>
            ) : (
              <Badge className={styles.statusBadgeFree} variant="outline">
                🔴 Livre
              </Badge>
            )}
          </div>
        </div>
      </div>
    </Button>
  );
}, (prevProps, nextProps) => {
  const prevConv = prevProps.conversation;
  const nextConv = nextProps.conversation;
  
  return (
    prevConv.id === nextConv.id &&
    prevConv.remoteJid === nextConv.remoteJid &&
    prevConv.lastMessage === nextConv.lastMessage &&
    prevConv.unreadCount === nextConv.unreadCount &&
    prevConv.lastMessageTime?.getTime() === nextConv.lastMessageTime?.getTime() &&
    prevConv.assignedTo === nextConv.assignedTo &&
    (Array.isArray(prevConv.tags) ? prevConv.tags.join('|') : '') === (Array.isArray(nextConv.tags) ? nextConv.tags.join('|') : '') &&
    (prevConv.status || '') === (nextConv.status || '') &&
    prevProps.selected?.jid === nextProps.selected?.jid &&
    prevProps.selected?.lid === nextProps.selected?.lid &&
    prevProps.instance === nextProps.instance &&
    prevProps.instanceId === nextProps.instanceId
  );
});

ConversationItem.displayName = 'ConversationItem';


