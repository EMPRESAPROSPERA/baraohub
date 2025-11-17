
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Textarea } from "@/core/ui/library/textarea";
import { Label } from "@/core/ui/library/label";
import { useAvailableFunnels } from '@/modules/crm/comercial/crm/hooks/useAvailableFunnels';
import { useFunnelStages } from '@/modules/crm/comercial/crm/hooks/useFunnelStages';
import { useUpdateNegocioFromConversation } from '@/modules/crm/comercial/crm/hooks/useCRMIntegration';
import { ArrowLeft, RefreshCw, AlertTriangle } from 'lucide-react';
import styles from './DealReturnModal.module.css';

export interface DealReturnModalProps {
  isOpen: boolean;
  onClose: () => void;
  dealId: string;
  dealTitle: string;
  clientName: string;
  currentStage: string;
  conversationId?: string;
}

export const DealReturnModal = ({ 
  isOpen, 
  onClose, 
  dealId, 
  dealTitle, 
  clientName, 
  currentStage,
  conversationId 
}: DealReturnModalProps) => {
  const [selectedFunnelId, setSelectedFunnelId] = useState('');
  const [selectedStageId, setSelectedStageId] = useState('');
  const [returnNotes, setReturnNotes] = useState('');
  
  const { data: funnels } = useAvailableFunnels();
  const { data: stages } = useFunnelStages(selectedFunnelId);
  const updateDeal = useUpdateNegocioFromConversation();

  // Valida��o mais flex�vel - verificar apenas se dealId existe e n�o est� vazio
  const isValidDealId = dealId && dealId.trim().length > 0;

  console.log('?? DealReturnModal Debug:', { 
    dealId: dealId ? dealId.slice(0, 8) + '...' : 'undefined',
    isValidDealId, 
    conversationId: conversationId ? conversationId.slice(0, 8) + '...' : 'undefined',
    selectedStageId,
    selectedFunnelId,
    dealTitle,
    clientName
  });

  const handleReturnToCRM = async () => {
    if (!selectedStageId || !isValidDealId) {
      console.error('? Stage ID ou Deal ID inv�lido:', { selectedStageId, isValidDealId });
      return;
    }

    const selectedStage = stages?.find(stage => stage.id === selectedStageId);
    if (!selectedStage) {
      console.error('? Stage n�o encontrada na lista');
      return;
    }

    console.log('?? Iniciando devolu��o para CRM:', {
      dealId,
      conversationId,
      selectedStage: selectedStage.name,
      notes: returnNotes
    });

    try {
      await updateDeal.mutateAsync({
        negocioId: dealId,
        stageId: selectedStageId,
        stageName: selectedStage.name,
        funnelId: selectedFunnelId,
        conversationId: conversationId,
        notes: returnNotes.trim() ? `[RETORNO P�S-ATENDIMENTO] ${returnNotes}\n\nRetornado do atendimento para nova etapa no CRM.` : undefined
      });
      
      handleCloseModal();
      
    } catch (error) {
      console.error('? Erro ao retornar deal para CRM:', error);
    }
  };

  const handleCloseModal = () => {
    setSelectedFunnelId('');
    setSelectedStageId('');
    setReturnNotes('');
    onClose();
  };

  const stageColors = {
    'lead': 'bg-blue-100 text-blue-800',
    'qualified': 'bg-yellow-100 text-yellow-800',
    'proposal': 'bg-purple-100 text-purple-800',
    'negotiation': 'bg-orange-100 text-orange-800',
    'won': 'bg-green-100 text-green-800',
    'lost': 'bg-red-100 text-red-800'
  };

  if (!isValidDealId) {
    return (
      <Dialog open={isOpen} onOpenChange={handleCloseModal}>
        <DialogContent className={styles.dialog}>
          <DialogHeader>
            <DialogTitle className={`${styles.headerTitle} text-red-600`}>
              <AlertTriangle className={styles.headerIconError} />
              Erro: Deal Inv�lido
            </DialogTitle>
          </DialogHeader>
          <div className={styles.content}>
            <div className={styles.errorBox}>
              <p className={styles.errorText}>Deal ID inv�lido ou vazio. N�o � poss�vel devolver ao CRM.</p>
              <p className={styles.errorId}>ID recebido: {dealId || 'null'}</p>
            </div>
            <Button onClick={handleCloseModal} className="w-full">
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleCloseModal}>
      <DialogContent className={styles.dialog}>
        <DialogHeader>
          <DialogTitle className={styles.headerTitle}>
            <ArrowLeft className={styles.headerIcon} />
            Devolver Lead ao CRM
          </DialogTitle>
        </DialogHeader>
        
        <div className={styles.content}>
          {/* Informa��es do Cliente/Deal */}
          <div className={styles.infoBox}>
            <h4 className={styles.dealTitle}>{dealTitle}</h4>
            <p className={styles.dealClient}>Cliente: {clientName}</p>
            {currentStage && (
              <p className={styles.dealStage}>
                Etapa atual: <span className={`${styles.stageBadge} ${stageColors[currentStage as keyof typeof stageColors] || 'bg-muted/50 dark:bg-muted/30 text-gray-800'}`}>
                  {currentStage}
                </span>
              </p>
            )}
            {conversationId && (
              <p className={styles.conversationNotice}>
                ?? Esta a��o fechar� o atendimento ativo
              </p>
            )}
          </div>

          {/* Sele��o de Funil */}
          <div className={styles.formField}>
            <Label htmlFor="return-funnel" className={styles.formLabel}>Selecionar Funil de Destino</Label>
            <Select value={selectedFunnelId} onValueChange={setSelectedFunnelId}>
              <SelectTrigger>
                <SelectValue placeholder="Escolha o funil para onde enviar o lead" />
              </SelectTrigger>
              <SelectContent>
                {funnels?.map(funnel => (
                  <SelectItem key={funnel.id} value={funnel.id}>
                    <div className={styles.selectOption}>
                      <div 
                        className={styles.colorDot}
                        style={{ backgroundColor: funnel.color }}
                      />
                      {funnel.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Sele��o de Etapa */}
          {selectedFunnelId && (
            <div className={styles.formField}>
              <Label htmlFor="return-stage" className={styles.formLabel}>Etapa de Destino</Label>
              <Select value={selectedStageId} onValueChange={setSelectedStageId}>
                <SelectTrigger>
                  <SelectValue placeholder="Escolha a etapa espec�fica no funil" />
                </SelectTrigger>
                <SelectContent>
                  {stages?.map(stage => (
                    <SelectItem key={stage.id} value={stage.id}>
                      <div className={styles.selectOption}>
                        <div 
                          className={styles.colorDot}
                          style={{ backgroundColor: stage.color }}
                        />
                        {stage.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Observa��es do Retorno */}
          <div className={styles.formField}>
            <Label htmlFor="return-notes" className={styles.formLabel}>Observa��es do Atendimento</Label>
            <Textarea
              id="return-notes"
              value={returnNotes}
              onChange={(e) => setReturnNotes(e.target.value)}
              placeholder="Descreva o que foi tratado no atendimento e pr�ximos passos necess�rios..."
              rows={3}
            />
          </div>

          {/* A��es */}
          <div className={styles.actions}>
            <Button
              onClick={handleReturnToCRM}
              disabled={!selectedStageId || updateDeal.isPending}
              className={styles.submitButton}
            >
              {updateDeal.isPending ? (
                <>
                  <RefreshCw className={`${styles.submitIcon} ${styles.submitIconSpinning}`} />
                  Processando...
                </>
              ) : (
                <>
                  <ArrowLeft className={styles.submitIcon} />
                  Devolver ao CRM
                </>
              )}
            </Button>
            
            <Button
              variant="outline"
              onClick={handleCloseModal}
              disabled={updateDeal.isPending}
            >
              Cancelar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

