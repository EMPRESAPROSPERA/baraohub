import React from 'react';
import { Button } from "@/core/ui/library/button";
import { Edit, MessageCircle, Trash2 } from 'lucide-react';
import type { Negocio } from '@/modules/comercial/crm/nicho/madereira/hooks/useNegocios';
import type { PropostaClienteData } from '@/modules/comercial/indicacoes/_base/types/PropostaClienteData';

interface ActionButtonsProps {
  dataType: 'negocio' | 'proposta';
  data: Negocio | PropostaClienteData;
  isEditMode: boolean;
  onStartConversation?: (data: unknown) => void;
  onEdit?: (data: unknown) => void;
  onDelete?: (id: string) => void;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({
  dataType,
  data,
  isEditMode,
  onStartConversation,
  onEdit,
  onDelete
}) => {
  // Para negócios, só mostra botões se não estiver em modo de edição
  if (dataType === 'negocio' && isEditMode) {
    return null;
  }

  // Para negócios, layout simples
  if (dataType === 'negocio') {
    return (
      <div className="flex gap-2 justify-end border-b pb-4">
        {onEdit && (
          <Button
            onClick={() => onEdit(data)}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Edit className="h-4 w-4" />
            Editar
          </Button>
        )}
        
        {onDelete && (
          <Button
            onClick={() => onDelete(data.id)}
            variant="destructive"
            className="flex items-center gap-2"
          >
            <Trash2 className="h-4 w-4" />
            Deletar
          </Button>
        )}
      </div>
    );
  }

  // Para propostas, layout com todos os botões
  return (
    <div className="flex gap-2 justify-end border-b pb-4 mb-6">
      {onStartConversation && (
        <Button
          onClick={() => onStartConversation(data)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
        >
          <MessageCircle className="h-4 w-4" />
          Ir para Atendimento
        </Button>
      )}
      
      {onEdit && (
        <Button
          onClick={() => onEdit(data)}
          variant="outline"
          className="flex items-center gap-2"
        >
          <Edit className="h-4 w-4" />
          Editar
        </Button>
      )}
      
      {onDelete && (
        <Button
          onClick={() => onDelete(data.id)}
          variant="destructive"
          className="flex items-center gap-2"
        >
          <Trash2 className="h-4 w-4" />
          Deletar
        </Button>
      )}
    </div>
  );
};
