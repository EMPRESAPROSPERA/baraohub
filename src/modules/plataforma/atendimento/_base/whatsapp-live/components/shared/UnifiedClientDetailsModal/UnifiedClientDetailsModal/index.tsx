import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Building2, Save, User, X } from 'lucide-react';
import { UnifiedCardView } from './components/UnifiedCardView';
import { ActionButtons } from './components/ActionButtons';
import { EditModeIndicator } from './components/EditModeIndicator';
import { type UnifiedClientData, denormalizeData, unifyData } from './utils/dataUnifier';
import { useUpdateNegocio } from '@/modules/comercial/crm/nicho/madereira/hooks/useNegocioMutations';
import { useUpdatePropostaCliente } from './hooks/useUpdatePropostaCliente';
import { toast } from 'sonner';
import type { Negocio } from '@/modules/comercial/crm/nicho/madereira/hooks/useNegocios';
import type { PropostaClienteData } from '../types/PropostaClienteData';

export interface UnifiedClientDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: Negocio | PropostaClienteData | null;
  mode?: 'view' | 'edit';
  onStartConversation?: (data: unknown) => void;
  onEdit?: (data: unknown) => void;
  onDelete?: (id: string) => void;
  onSave?: (updatedData: unknown) => void;
}

export const UnifiedClientDetailsModal = ({
  open,
  onOpenChange,
  data,
  mode = 'view',
  onStartConversation,
  onEdit,
  onDelete,
  onSave
}: UnifiedClientDetailsModalProps) => {
  const [unifiedData, setUnifiedData] = useState<UnifiedClientData | null>(null);
  const [editedData, setEditedData] = useState<UnifiedClientData | null>(null);
  const [isEditMode, setIsEditMode] = useState(mode === 'edit');
  const [hasChanges, setHasChanges] = useState(false);

  // Mutations para salvamento
  const updateNegocio = useUpdateNegocio();
  const updatePropostaCliente = useUpdatePropostaCliente();

  useEffect(() => {
    setIsEditMode(mode === 'edit');
    if (data) {
      const unified = unifyData(data);
      setUnifiedData(unified);
      setEditedData({ ...unified });
    }
  }, [mode, data]);

  if (!data || !unifiedData) return null;

  const displayTitle = unifiedData.title;
  
  // Para PropostaClienteData, determinar se é PF ou PJ
  const isPF = unifiedData.tipo_pessoa === 'fisica' || unifiedData.tipo_pessoa === 'PF';
  const isPJ = unifiedData.tipo_pessoa === 'juridica' || unifiedData.tipo_pessoa === 'PJ';

  // Handlers para edição
  const handleFieldChange = (field: string, value: unknown) => {
    setEditedData((prev) => prev ? { ...prev, [field]: value } : null);
    setHasChanges(true);
  };

  const handleSave = async () => {
    if (!editedData || !hasChanges) return;

    try {
      // Converter dados unificados de volta para o tipo original
      const denormalizedData = denormalizeData(editedData);
      
      if (unifiedData._originalType === 'negocio') {
        await updateNegocio.mutateAsync(denormalizedData as unknown);
        toast.success('Negócio atualizado com sucesso!');
      } else {
        await updatePropostaCliente.mutateAsync(denormalizedData as unknown);
        toast.success('Cliente atualizado com sucesso!');
      }
      
      setHasChanges(false);
      setIsEditMode(false);
      onSave?.(denormalizedData);
    } catch (error) {
      toast.error('Erro ao salvar alterações');
      console.error('Erro ao salvar:', error);
    }
  };

  const handleCancel = () => {
    if (unifiedData) {
      setEditedData({ ...unifiedData });
    }
    setHasChanges(false);
    setIsEditMode(false);
  };

  const handleEdit = () => {
    setIsEditMode(true);
    onEdit?.(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {/* Ícone baseado no tipo */}
            {isPF ? <User className="h-5 w-5" /> : <Building2 className="h-5 w-5" />}
            
            {/* Título dinâmico */}
            {isEditMode ? 'Editar Cliente' : 'Detalhes do Cliente'} - {displayTitle}
            
            {/* Badge para tipo de pessoa */}
            {(isPF || isPJ) && (
              <Badge variant={isPF ? "secondary" : "default"} className="ml-2">
                {isPF ? "Pessoa Física" : "Pessoa Jurídica"}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        {/* Botões de Ação */}
        <ActionButtons
          dataType={unifiedData._originalType}
          data={data}
          isEditMode={isEditMode}
          onStartConversation={onStartConversation}
          onEdit={handleEdit}
          onDelete={onDelete}
        />

        {/* Botões de Salvar/Cancelar para modo de edição */}
        {isEditMode && (
          <div className="flex gap-2 justify-end border-t pt-4">
            <Button
              variant="outline"
              onClick={handleCancel}
              className="flex items-center gap-2"
            >
              <X className="h-4 w-4" />
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              disabled={!hasChanges || updateNegocio.isPending || updatePropostaCliente.isPending}
              className="flex items-center gap-2"
            >
              <Save className="h-4 w-4" />
              {updateNegocio.isPending || updatePropostaCliente.isPending ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        )}

        {/* Indicador de Modo de Edição */}
        {isEditMode && <EditModeIndicator dataType={unifiedData._originalType} />}

        {/* Conteúdo unificado */}
        <UnifiedCardView 
          clientData={editedData || unifiedData}
          isEditMode={isEditMode}
          onFieldChange={handleFieldChange}
        />
      </DialogContent>
    </Dialog>
  );
};
