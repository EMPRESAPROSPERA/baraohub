import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Textarea } from "@/core/ui/library/textarea";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Input } from "@/core/ui/library/input";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { useCreateNegocioFromConversation } from '@/modules/crm/comercial/crm/hooks/useCreateNegocioFromConversation';
import { useAvailableFunnels } from '@/modules/crm/comercial/crm/hooks/useAvailableFunnels';
import { ArrowRight, Building2, Phone, Mail, User, MessageSquare } from 'lucide-react';
import type { ChatConversation } from '../../types';
import { toast } from 'sonner';
import styles from './DireccionarParaCRMModal.module.css';

export interface DireccionarParaCRMModalProps {
  conversation: ChatConversation;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const DireccionarParaCRMModal: React.FC<DireccionarParaCRMModalProps> = ({
  conversation,
  isOpen,
  onClose,
  onSuccess
}) => {
  const [selectedFunnelId, setSelectedFunnelId] = useState<string>('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState(conversation.client_email || '');
  const [summary, setSummary] = useState(conversation.conversation_summary || '');
  const [dealTitle, setDealTitle] = useState(`Negócio - ${conversation.client_name}`);
  const [dealDescription, setDealDescription] = useState('');

  const { data: funnels, isLoading: loadingFunnels } = useAvailableFunnels();
  const createNegocioMutation = useCreateNegocioFromConversation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedFunnelId) {
      toast.error('Selecione um funil para continuar');
      return;
    }

    try {
      await createNegocioMutation.mutateAsync({
        conversationId: conversation.id,
        negocioData: {
          title: dealTitle,
          description: dealDescription,
          funnel_id: selectedFunnelId,
          priority: 'medium'
        }
      });

      toast.success('Conversa direcionada para CRM com sucesso!');
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Erro ao direcionar para CRM:', error);
      toast.error('Erro ao direcionar conversa para CRM');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={styles.dialogContent}>
        <DialogHeader>
          <DialogTitle className={styles.header}>
            <ArrowRight className={styles.headerIcon} />
            Direcionar Pós-venda para CRM
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Informações do cliente */}
          <div className={styles.clientInfo}>
            <h3 className={styles.clientInfoTitle}>
              <User className={styles.labelIcon} />
              Dados do Cliente
            </h3>
            <div className={styles.clientInfoGrid}>
              <div className={styles.clientInfoItem}>
                <User className={styles.clientInfoIcon} />
                <span className={styles.clientInfoLabel}>Nome:</span> {conversation.client_name}
              </div>
              <div className={styles.clientInfoItem}>
                <Phone className={styles.clientInfoIcon} />
                <span className={styles.clientInfoLabel}>Telefone:</span> {conversation.client_phone}
              </div>
            </div>
          </div>

          {/* Email */}
          <div className={styles.fieldGroup}>
            <Label htmlFor="email" className={styles.label}>
              <Mail className={styles.labelIcon} />
              Email do Cliente
            </Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@cliente.com"
            />
          </div>

          {/* Nome da empresa */}
          <div className={styles.fieldGroup}>
            <Label htmlFor="company" className={styles.label}>
              <Building2 className={styles.labelIcon} />
              Nome da Empresa (Opcional)
            </Label>
            <Input
              id="company"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Nome da empresa do cliente"
            />
          </div>

          {/* Seleção de funil */}
          <div className={styles.fieldGroup}>
            <Label>Funil de Vendas</Label>
            <Select value={selectedFunnelId} onValueChange={setSelectedFunnelId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um funil" />
              </SelectTrigger>
              <SelectContent>
                {loadingFunnels ? (
                  <SelectItem value="all" disabled>Carregando funis...</SelectItem>
                ) : (
                  funnels?.map((funnel) => (
                    <SelectItem key={funnel.id} value={funnel.id}>
                      {funnel.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Título do negócio */}
          <div className={styles.fieldGroup}>
            <Label htmlFor="dealTitle">Título do Negócio</Label>
            <Input
              id="dealTitle"
              value={dealTitle}
              onChange={(e) => setDealTitle(e.target.value)}
              placeholder="Digite o título do negócio"
            />
          </div>

          {/* Descrição do negócio */}
          <div className={styles.fieldGroup}>
            <Label htmlFor="dealDescription">Descrição do Negócio</Label>
            <Textarea
              id="dealDescription"
              value={dealDescription}
              onChange={(e) => setDealDescription(e.target.value)}
              placeholder="Descreva detalhes sobre este negócio..."
              rows={3}
            />
          </div>

          {/* Contexto da conversa */}
          <div className={styles.fieldGroup}>
            <Label htmlFor="summary" className={styles.label}>
              <MessageSquare className={styles.labelIcon} />
              Contexto da Conversa
            </Label>
            <Textarea
              id="summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Resumo das principais informações discutidas na conversa..."
              rows={4}
            />
          </div>

          <Alert className={styles.alert}>
            <ArrowRight className={styles.alertIcon} />
            <AlertDescription>
              Ao direcionar para CRM, um novo negócio será criado no funil selecionado
              e a conversa será categorizada como "CRM".
            </AlertDescription>
          </Alert>

          {/* Botões */}
          <div className={styles.actions}>
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose}
              className={styles.cancelButton}
            >
              Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={createNegocioMutation.isPending || !selectedFunnelId}
              className={styles.submitButton}
            >
              {createNegocioMutation.isPending ? 'Direcionando...' : 'Direcionar para CRM'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};