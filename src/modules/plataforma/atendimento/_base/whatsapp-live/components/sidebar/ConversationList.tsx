import React from "react";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { User, Users } from "lucide-react";
import { ConversationListItem, ConversationSelection } from "../../types";
import { 
  formatMessageTime, 
  getAvatarInitials, 
  getDisplayName, 
  isGroupJid,
  truncateText 
} from "../../utils";
import { SafeImage } from "@/core/ui/library/SafeImage";

interface ConversationListProps {
  conversations: ConversationListItem[];
  selected: ConversationSelection | null;
  onSelectConversation: (selection: ConversationSelection) => void;
  instance: string;
  loading?: boolean;
  className?: string;
}

export function ConversationList({
  conversations,
  selected,
  onSelectConversation,
  instance,
  loading = false,
  className = ""
}: ConversationListProps) {

  if (loading) {
    return (
      <div className={`conversation-list ${className}`}>
        <div className="space-y-2 p-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="flex items-center space-x-3 p-3">
                <div className="w-12 h-12 bg-muted dark:bg-muted/50 rounded-full"></div>
                <div className="flex-1">
                  <div className="h-4 bg-muted dark:bg-muted/50 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-muted dark:bg-muted/50 rounded w-1/2"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className={`conversation-list ${className}`}>
        <div className="p-8 text-center text-muted-foreground dark:text-muted-foreground/70">
          <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p className="font-medium">Nenhuma conversa encontrada</p>
          <p className="text-sm mt-1">As conversas aparecerão aqui quando disponíveis</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`conversation-list ${className}`}>
      <div className="space-y-1">
        {conversations.map((conversation) => {
          const isSelected = selected?.jid === conversation.remoteJid;
          const isGroup = conversation.isGroup ?? isGroupJid(conversation.remoteJid || undefined);
          const displayName = getDisplayName(conversation.remoteJid || '', conversation.name);
          const avatarInitials = getAvatarInitials(displayName);

          return (
            <Button
              key={conversation.remoteJid}
              variant="ghost"
              className={`w-full text-left p-3 hover:bg-muted/30 dark:bg-muted/20 transition-colors border-l-4 justify-start h-auto ${
                isSelected 
                  ? 'bg-green-50 border-green-500' 
                  : 'border-transparent'
              }`}
              onClick={() => {
                const selection: ConversationSelection = { 
                  instance,
                  jid: conversation.remoteJid || '',
                  lid: conversation.lid,
                  name: conversation.name,
                  pushName: conversation.pushName,
                  isGroup,
                  participantCount: conversation.participantCount,
                  profilePicUrl: conversation.profilePicUrl
                };
                onSelectConversation(selection);
              }}
              title={conversation.remoteJid}
            >
              <div className="flex items-center gap-3 w-full">
                              {/* Avatar com foto quando disponível */}
              {conversation.profilePicUrl ? (
                <SafeImage
                  src={conversation.profilePicUrl}
                  alt={displayName}
                  className="w-12 h-12 rounded-full object-cover flex-shrink-0"
                  referrerPolicy="no-referrer"
                  whatsappFallback={
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 ${
                      isGroup ? 'bg-blue-500' : 'bg-green-500'
                    }`}>
                      {avatarInitials}
                    </div>
                  }
                />
              ) : (
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 ${
                    isGroup ? 'bg-blue-500' : 'bg-green-500'
                  }`}>
                    {avatarInitials}
                  </div>
                )}

                {/* Conteúdo da conversa */}
                <div className="flex-1 min-w-0">
                  {/* Linha superior: Nome e horário */}
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      {/* Ícone de grupo/pessoa */}
                      {isGroup ? (
                        <Users className="w-4 h-4 text-blue-600 flex-shrink-0" />
                      ) : (
                        <User className="w-4 h-4 text-green-600 flex-shrink-0" />
                      )}
                      
                      {/* Nome */}
                      <span className="font-medium text-sm truncate">
                        {displayName}
                      </span>
                      
                      {/* Contador de participantes para grupos */}
                      {isGroup && conversation.participantCount && (
                        <span className="text-xs text-muted-foreground dark:text-muted-foreground/70 flex-shrink-0">
                          ({conversation.participantCount})
                        </span>
                      )}
                    </div>

                    {/* Horário da última mensagem */}
                    {conversation.lastMessageTime && (
                      <span className="text-xs text-gray-400 flex-shrink-0">
                        {formatMessageTime(conversation.lastMessageTime.getTime())}
                      </span>
                    )}
                  </div>

                  {/* Linha inferior: Prévia e badges */}
                  <div className="flex items-center justify-between gap-2">
                    {/* Prévia da última mensagem */}
                    <span className="text-xs text-muted-foreground dark:text-muted-foreground/80 truncate flex-1">
                      {conversation.lastMessage 
                        ? truncateText(conversation.lastMessage, 40)
                        : "Sem mensagens"
                      }
                    </span>

                    {/* Badge de mensagens não lidas */}
                    {conversation.unreadCount > 0 && (
                      <Badge 
                        variant="default" 
                        className="bg-green-500 text-white text-xs flex-shrink-0"
                      >
                        {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
