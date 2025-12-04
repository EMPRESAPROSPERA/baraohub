import React from 'react';
import { Button } from "@/core/ui/library/button";
import { Phone, MessageSquare, Mail, FileText, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/core/ui/library/dropdown-menu";

export interface QuickActionsBarProps {
  dealId?: string;
  dealTitle?: string;
  clientName?: string;
  currentStage?: string;
  conversationId?: string;
  onNoteClick?: () => void;
  onAction?: (action: string) => void;
}

export const QuickActionsBar: React.FC<QuickActionsBarProps> = ({
  dealId,
  dealTitle,
  clientName,
  currentStage,
  conversationId,
  onNoteClick,
  onAction,
}) => {
  const handleAction = (action: string) => {
    onAction?.(action);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => handleAction('call')}
      >
        <Phone className="h-4 w-4 mr-1" />
        Ligar
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => handleAction('whatsapp')}
      >
        <MessageSquare className="h-4 w-4 mr-1" />
        WhatsApp
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => handleAction('email')}
      >
        <Mail className="h-4 w-4 mr-1" />
        Email
      </Button>
      {onNoteClick && (
        <Button
          variant="outline"
          size="sm"
          onClick={onNoteClick}
        >
          <FileText className="h-4 w-4 mr-1" />
          Nota
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => handleAction('view')}>
            Ver Detalhes
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleAction('edit')}>
            Editar Negócio
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleAction('history')}>
            Histórico
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

export default QuickActionsBar;

