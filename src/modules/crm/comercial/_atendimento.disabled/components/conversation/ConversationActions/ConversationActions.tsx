import React, { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { MoreVertical, X, Eye, Trash2, ArrowRight } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/core/ui/library/dropdown-menu";
import { useCloseConversation, useMoveConversationToCRM } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/core/ui/library/alert-dialog";
import styles from './ConversationActions.module.css';

interface ConversationActionsProps {
  conversation: ChatConversation;
  onView?: () => void;
  showViewButton?: boolean;
  isActiveConversation?: boolean;
}

export const ConversationActions = ({ 
  conversation, 
  onView, 
  showViewButton = true,
  isActiveConversation = false 
}: ConversationActionsProps) => {
  const [showCloseDialog, setShowCloseDialog] = useState(false);
  const [showCRMDialog, setShowCRMDialog] = useState(false);
  
  const closeConversation = useCloseConversation();
  const moveConversationToCRM = useMoveConversationToCRM();

  const handleClose = () => {
    closeConversation.mutate({
      conversationId: conversation.id,
      reason: 'Conversa fechada pelo atendente'
    });
    setShowCloseDialog(false);
  };

  const handleMoveToCRM = () => {
    moveConversationToCRM.mutate({
      conversationId: conversation.id
    });
    setShowCRMDialog(false);
  };

  return (
    <>
      <div className={styles.container}>
        {showViewButton && onView && (
          <Button
            size="sm"
            variant="outline"
            onClick={onView}
            className={styles.viewButton}
          >
            <Eye className="h-4 w-4 mr-1" />
            Ver
          </Button>
        )}

        {isActiveConversation && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                size="sm" 
                variant="ghost"
                className={styles.moreButton}
              >
                <MoreVertical className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setShowCRMDialog(true)} className={styles.menuItem}>
                <ArrowRight className="h-4 w-4 mr-2" />
                Direcionar para CRM
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={() => setShowCloseDialog(true)}
                className={`${styles.menuItem} ${styles.menuItemDanger}`}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Fechar Conversa
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Dialog para confirmar fechamento */}
      <AlertDialog open={showCloseDialog} onOpenChange={setShowCloseDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className={styles.dialogTitle}>Fechar Conversa</AlertDialogTitle>
            <AlertDialogDescription className={styles.dialogDescription}>
              Tem certeza que deseja fechar esta conversa com <strong className={styles.clientName}>{conversation.client_name}</strong>? 
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleClose}
              disabled={closeConversation.isPending}
            >
              {closeConversation.isPending ? 'Fechando...' : 'Fechar Conversa'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog para confirmar direcionamento ao CRM */}
      <AlertDialog open={showCRMDialog} onOpenChange={setShowCRMDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className={styles.dialogTitle}>Direcionar para CRM</AlertDialogTitle>
            <AlertDialogDescription className={styles.dialogDescription}>
              Esta conversa com <strong className={styles.clientName}>{conversation.client_name}</strong> será direcionada para o CRM 
              e sairá do atendimento. Deseja continuar?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleMoveToCRM}
              disabled={moveConversationToCRM.isPending}
            >
              {moveConversationToCRM.isPending ? 'Direcionando...' : 'Direcionar para CRM'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};