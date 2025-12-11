import React from "react";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/core/ui/library/dropdown-menu";
import { 
  Users, 
  User, 
  Phone, 
  Video, 
  MoreVertical, 
  ArrowLeft,
  RefreshCw,
  Trash2,
  Code,
  PanelRightOpen,
  PanelRightClose,
  Search
} from "lucide-react";
import { ConversationSelection } from "../../types";
import { 
  getDisplayName, 
  getAvatarInitials, 
  isGroupJid 
} from "../../utils";
import { formatPhone } from "../../utils/formatters";
import { SafeImage } from "@/core/ui/library/SafeImage";

interface ChatHeaderProps {
  selection: ConversationSelection;
  participantCount?: number;
  onlineStatus?: 'online' | 'offline' | 'typing';
  onBack?: () => void;
  onRefresh?: () => void;
  onCall?: () => void;
  onVideoCall?: () => void;
  onClearCache?: () => void;
  onRunAudit?: () => void; // 🆕 AUDITORIA
  loading?: boolean;
  className?: string;
  showDebugIds?: boolean;
  onToggleDebugIds?: () => void;
  isLeadPanelOpen?: boolean; // 🆕 SIDEMENU
  onToggleLeadPanel?: () => void; // 🆕 SIDEMENU
  hasLeadPanel?: boolean; // 🆕 SIDEMENU
}

export function ChatHeader({
  selection,
  participantCount,
  onlineStatus,
  onBack,
  onRefresh,
  onCall,
  onVideoCall,
  onClearCache,
  onRunAudit, // 🆕 AUDITORIA
  loading = false,
  className = "",
  showDebugIds = false,
  onToggleDebugIds,
  isLeadPanelOpen = false, // 🆕 SIDEMENU
  onToggleLeadPanel, // 🆕 SIDEMENU
  hasLeadPanel = false // 🆕 SIDEMENU
}: ChatHeaderProps) {
  // Usar JID para display quando disponível, senão usar LID
  const displayJid = selection.jid || selection.lid || '';
  const isGroup = isGroupJid(displayJid);
  const rawPhone = displayJid.replace("@s.whatsapp.net", "").replace("@c.us", "");
  const formattedPhone = formatPhone(rawPhone);
  const preferredName = selection.name || selection.pushName;
  const displayNameComputed = getDisplayName(displayJid, preferredName);
  const isPhoneAsName = !isGroup && displayNameComputed === rawPhone;
  const avatarInitials = getAvatarInitials(displayNameComputed);

  const getStatusText = () => {
    if (isGroup) {
      return participantCount ? `${participantCount} participantes` : 'Grupo';
    }
    
    switch (onlineStatus) {
      case 'online':
        return 'Online';
      case 'typing':
        return 'Digitando...';
      case 'offline':
      default:
        return 'Última vez há pouco';
    }
  };

  const getStatusColor = () => {
    switch (onlineStatus) {
      case 'online':
        return 'text-mp-success-green';
      case 'typing':
        return 'text-mp-lavender';
      case 'offline':
      default:
        return 'text-muted-foreground';
    }
  };

  return (
    <div className={`chat-header bg-background dark:bg-background border-b border-border ${className}`}>
      <div className="flex items-center justify-between p-4">
        {/* Lado esquerdo: Avatar e informações */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {/* Botão voltar (mobile) */}
          {onBack && (
            <Button
              onClick={onBack}
              size="sm"
              variant="ghost"
              className="flex-shrink-0 md:hidden"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
          )}

          {/* Avatar com foto quando disponível */}
          {selection.profilePicUrl ? (
            <SafeImage
              src={selection.profilePicUrl}
              alt={displayNameComputed}
              className="w-10 h-10 rounded-full object-cover flex-shrink-0"
              referrerPolicy="no-referrer"
              whatsappFallback={
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 ${
                  isGroup ? 'bg-mp-lavender' : 'bg-mp-success-green'
                }`}>
                  {avatarInitials}
                </div>
              }
            />
          ) : (
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 ${
              isGroup ? 'bg-mp-lavender' : 'bg-mp-success-green'
            }`}>
              {avatarInitials}
            </div>
          )}

          {/* Informações do contato/grupo */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              {/* Ícone de tipo */}
              {isGroup ? (
                <Users className="w-4 h-4 text-mp-lavender flex-shrink-0" />
              ) : (
                <User className="w-4 h-4 text-mp-success-green flex-shrink-0" />
              )}
              
              {/* Nome */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="font-medium text-sm truncate" style={{ maxWidth: '200px' }}>
                    {isPhoneAsName ? formattedPhone : displayNameComputed}
                  </h2>
                  {isGroup && selection.participantCount ? (
                    <span className="text-xs text-muted-foreground flex-shrink-0">
                      ({selection.participantCount})
                    </span>
                  ) : null}
                </div>
                {/* Número sempre embaixo quando há nome; se não houver nome, já aparece acima */}
                {!isGroup && !isPhoneAsName && (
                  <p className="text-[11px] text-muted-foreground truncate">{formattedPhone}</p>
                )}
              </div>

              {/* Badge de status (se carregando) */}
              {loading && (
                <Badge variant="secondary" className="text-xs">
                  <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                  Carregando...
                </Badge>
              )}
            </div>

            {/* Status/subtítulo */}
            <p className={`text-xs ${getStatusColor()}`}>
              {getStatusText()}
            </p>
          </div>
        </div>

        {/* Lado direito: Ações */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {/* Botão de toggle do painel lateral */}
          {hasLeadPanel && onToggleLeadPanel && (
            <Button
              onClick={onToggleLeadPanel}
              size="sm"
              variant={isLeadPanelOpen ? "default" : "ghost"}
              title={isLeadPanelOpen ? "Fechar detalhes do lead" : "Abrir detalhes do lead"}
              className={isLeadPanelOpen ? "bg-mp-lavender hover:bg-mp-lavender/90 text-white" : ""}
            >
              {isLeadPanelOpen ? (
                <PanelRightClose className="w-4 h-4" />
              ) : (
                <PanelRightOpen className="w-4 h-4" />
              )}
            </Button>
          )}

          {/* Botão atualizar */}
          {onRefresh && (
            <Button
              onClick={onRefresh}
              size="sm"
              variant="ghost"
              disabled={loading}
              title="Atualizar conversa"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          )}

          {/* Botão de chamada (apenas para conversas individuais) */}
          {!isGroup && onCall && (
            <Button
              onClick={onCall}
              size="sm"
              variant="ghost"
              title="Fazer chamada"
            >
              <Phone className="w-4 h-4" />
            </Button>
          )}

          {/* Botão de chamada de vídeo (apenas para conversas individuais) */}
          {!isGroup && onVideoCall && (
            <Button
              onClick={onVideoCall}
              size="sm"
              variant="ghost"
              title="Chamada de vídeo"
            >
              <Video className="w-4 h-4" />
            </Button>
          )}

          {/* Menu de opções */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                variant="ghost"
                title="Mais opções"
              >
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {onRefresh && (
                <DropdownMenuItem onClick={onRefresh} disabled={loading}>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Atualizar conversa
                </DropdownMenuItem>
              )}
              {onToggleDebugIds && (
                <DropdownMenuItem onClick={onToggleDebugIds}>
                  <Code className="w-4 h-4 mr-2" />
                  {showDebugIds ? 'Ocultar' : 'Exibir'} IDs de debug
                </DropdownMenuItem>
              )}
              {onRunAudit && process.env.NODE_ENV === 'development' && (
                <DropdownMenuItem onClick={onRunAudit}>
                  <Search className="w-4 h-4 mr-2" />
                  🔍 Executar Auditoria
                </DropdownMenuItem>
              )}
              {onClearCache && (
                <DropdownMenuItem 
                  onClick={onClearCache} 
                  className="text-red-600 focus:text-red-600"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Limpar cache e recarregar
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Barra de progresso (se carregando) */}
      {loading && (
        <div className="h-1 bg-muted">
          <div className="h-full bg-mp-success-green animate-pulse" style={{ width: '60%' }}></div>
        </div>
      )}
    </div>
  );
}
