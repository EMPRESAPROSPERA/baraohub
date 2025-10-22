
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, Calendar, Tag, ArrowLeft, CheckSquare, Phone, Mail, FileText } from 'lucide-react';
import { CreateTaskModal } from '@/modules/comercial/crm/components/CreateTaskModal';
import { ScheduleContactModal } from '@/modules/comercial/crm/components/ScheduleContactModal';
import { DealReturnModal } from '@/modules/comercial/atendimento/components/business/DealReturnModal';
import { cn } from '@/lib/utils';
import { debug } from '@/core/debug-control';

interface QuickActionsBarProps {
  dealId?: string;
  dealTitle?: string;
  clientName?: string;
  currentStage?: string;
  conversationId?: string;
  className?: string;
  onTagClick?: () => void;
  onNoteClick?: () => void;
}

export const QuickActionsBar: React.FC<QuickActionsBarProps> = ({
  dealId,
  dealTitle,
  clientName,
  currentStage,
  conversationId,
  className,
  onTagClick,
  onNoteClick
}) => {
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isDealReturnModalOpen, setIsDealReturnModalOpen] = useState(false);

  // Validação mais robusta para mostrar o botão de devolução
  const canShowReturnButton = !!(
    dealId && 
    dealId.trim() !== '' && 
    dealTitle && 
    dealTitle.trim() !== '' && 
    clientName && 
    clientName.trim() !== '' &&
    conversationId &&
    conversationId.trim() !== ''
  );
  
  debug.dealContext('QuickActionsBar Debug:', {
    dealId: dealId ? dealId.slice(0, 8) + '...' : 'undefined',
    dealTitle,
    clientName,
    conversationId: conversationId ? conversationId.slice(0, 8) + '...' : 'undefined',
    canShowReturnButton,
    currentStage,
    validation: {
      hasDealId: !!(dealId && dealId.trim() !== ''),
      hasDealTitle: !!(dealTitle && dealTitle.trim() !== ''),
      hasClientName: !!(clientName && clientName.trim() !== ''),
      hasConversationId: !!(conversationId && conversationId.trim() !== '')
    }
  });

  return (
    <>
      <div className={cn("flex flex-wrap gap-2 p-4 bg-card border rounded-lg shadow-sm", className)}>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setIsTaskModalOpen(true)}
          className="flex items-center gap-2"
        >
          <CheckSquare className="h-4 w-4" />
          Nova Tarefa
        </Button>

        <Button
          size="sm"
          variant="outline"
          onClick={() => setIsContactModalOpen(true)}
          className="flex items-center gap-2"
        >
          <Calendar className="h-4 w-4" />
          Agendar
        </Button>

        {onTagClick && (
          <Button
            size="sm"
            variant="outline"
            onClick={onTagClick}
            className="flex items-center gap-2"
          >
            <Tag className="h-4 w-4" />
            Tags
          </Button>
        )}

        {onNoteClick && (
          <Button
            size="sm"
            variant="outline"
            onClick={onNoteClick}
            className="flex items-center gap-2"
          >
            <FileText className="h-4 w-4" />
            Nota
          </Button>
        )}

        <Button
          size="sm"
          variant="outline"
          className="flex items-center gap-2"
        >
          <Phone className="h-4 w-4" />
          Ligar
        </Button>

        <Button
          size="sm"
          variant="outline"
          className="flex items-center gap-2"
        >
          <Mail className="h-4 w-4" />
          Email
        </Button>

        {/* Botão de Devolver ao CRM - Validação mais robusta */}
        {canShowReturnButton && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setIsDealReturnModalOpen(true)}
            className="flex items-center gap-2 ml-auto bg-green-100 hover:bg-green-200 text-green-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Devolver ao CRM
          </Button>
        )}
      </div>

      {/* Modals */}
      {dealId && (
        <CreateTaskModal
          isOpen={isTaskModalOpen}
          onClose={() => setIsTaskModalOpen(false)}
          negocioId={dealId}
        />
      )}

      {dealId && (
        <ScheduleContactModal
          isOpen={isContactModalOpen}
          onClose={() => setIsContactModalOpen(false)}
          negocioId={dealId}
        />
      )}

      {canShowReturnButton && (
        <DealReturnModal
          isOpen={isDealReturnModalOpen}
          onClose={() => setIsDealReturnModalOpen(false)}
          dealId={dealId!}
          dealTitle={dealTitle!}
          clientName={clientName!}
          currentStage={currentStage || ''}
          conversationId={conversationId}
        />
      )}
    </>
  );
};
