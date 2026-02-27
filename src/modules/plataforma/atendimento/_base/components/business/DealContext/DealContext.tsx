// @ts-nocheck

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Textarea } from "@/core/ui/library/textarea";
import { Label } from "@/core/ui/library/label";
import { 
  AlertTriangle, 
  Building2, 
  Calendar, 
  DollarSign, 
  FileText,
  Mail,
  MapPin,
  Phone,
  User
} from 'lucide-react';
import { QuickActionsBar } from '@/modules/comercial/crm/nicho/madereira/components/deal/QuickActionsBar';
import { useNegocio } from '@/modules/comercial/crm/nicho/madereira/hooks/useNegocio';
import { useActivityLog } from '@/modules/comercial/crm/nicho/madereira/hooks/useActivityLog';
import { debug } from '@/core/modules/debug-control';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import styles from './DealContext.module.css';

export interface DealContextProps {
  dealId: string;
  conversationId?: string;
}

export const DealContext: React.FC<DealContextProps> = ({ dealId, conversationId }) => {
  const { data: deal, isLoading } = useNegocio(dealId);
  const { logNote } = useActivityLog(dealId);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [noteContent, setNoteContent] = useState('');
  
  debug.dealContext('DealContext Debug:', { 
    dealId, 
    conversationId, 
    deal: deal ? { id: deal.id, title: deal.title } : null,
    hasValidDealId: !!dealId && dealId.length > 0,
    isLoading
  });

  const handleSaveNote = () => {
    if (!noteContent.trim()) {
      toast.error('Digite o conteúdo da nota');
      return;
    }

    logNote(dealId, noteContent);
    setNoteContent('');
    setIsNoteModalOpen(false);
    toast.success('Nota adicionada com sucesso!');
  };

  if (isLoading) {
    return (
      <Card className={styles.card}>
        <CardContent className={styles.loadingContainer}>
          <div className={styles.skeleton}>
            <div className={`${styles.skeletonBar} w-3/4`} style={{width: '75%'}} />
            <div className={`${styles.skeletonBar} w-1/2`} style={{width: '50%'}} />
            <div className={`${styles.skeletonBar} h-16`} />
          </div>
        </CardContent>
      </Card>
    );
  }

  // Se não há dealId válido, mostrar aviso
  if (!dealId || dealId.trim() === '') {
    return (
      <Card className={styles.card}>
        <CardContent className={styles.loadingContainer}>
          <div className={styles.emptyState}>
            <AlertTriangle className={`${styles.emptyIcon} text-yellow-500`} />
            <p className={styles.emptyTitle}>Conversa sem negócio associado</p>
            <p className={styles.emptySubtitle}>Esta conversa não possui um negócio vinculado no CRM.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Se dealId existe mas negócio não foi encontrado
  if (!deal) {
    return (
      <Card className={styles.card}>
        <CardContent className={styles.loadingContainer}>
          <div className={styles.emptyState}>
            <FileText className={styles.emptyIcon} />
            <p className={styles.emptyTitle}>Negócio não encontrado</p>
            <p className={styles.emptySubtitle}>ID: {dealId.slice(0, 8)}...</p>
            <p className={styles.emptyId}>O negócio pode ter sido removido ou você não tem acesso.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className={styles.card}>
        <CardHeader>
          <div className={styles.header}>
            <div className={styles.headerLeft}>
              <CardTitle className={styles.title}>
                <Building2 className={styles.titleIcon} />
                {deal.title}
              </CardTitle>
              <div className={styles.subtitle}>
                <span className={styles.subtitleItem}>
                  <User className={styles.subtitleIcon} />
                  {deal.companies?.name || deal.title}
                </span>
                {deal.companies?.phone && (
                  <span className={styles.subtitleItem}>
                    <Phone className={styles.subtitleIcon} />
                    {deal.companies.phone}
                  </span>
                )}
                {deal.companies?.email && (
                  <span className={styles.subtitleItem}>
                    <Mail className={styles.subtitleIcon} />
                    {deal.companies.email}
                  </span>
                )}
              </div>
            </div>
            <div className={styles.headerRight}>
              <Badge variant="secondary" className={styles.stageBadge}>
                {deal.stage || 'Lead'}
              </Badge>
              {deal.value && (
                <div className={styles.valueContainer}>
                  <DollarSign className={styles.valueIcon} />
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL'
                  }).format(Number(deal.value))}
                </div>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className={styles.content}>
          {/* Deal Information */}
          <div className={styles.infoGrid}>
            <div className={styles.infoItem}>
              <Label className={styles.infoLabel}>Responsável</Label>
              <p className={styles.infoValue}>
                {deal.assigned_user?.first_name} {deal.assigned_user?.last_name} 
              </p>
            </div>
            
            {deal.estimated_close_date && (
              <div className={styles.infoItem}>
                <Label className={styles.infoLabel}>Previsão de Fechamento</Label>
                <p className={styles.infoValue}>
                  <Calendar className="h-4 w-4" />
                  {format(new Date(deal.estimated_close_date), 'dd/MM/yyyy', { locale: ptBR })}
                </p>
              </div>
            )}

            <div className={styles.infoItem}>
              <Label className={styles.infoLabel}>Prioridade</Label>
              <Badge 
                variant={
                  deal.conv_priority === 'high' ? 'destructive' : 
                  deal.conv_priority === 'medium' ? 'default' : 
                  'secondary'
                }
              >
                {deal.conv_priority === 'high' ? 'Alta' : deal.conv_priority === 'medium' ? 'Média' : 'Baixa'}
              </Badge>
            </div>

            <div className={styles.infoItem}>
              <Label className={styles.infoLabel}>Criado em</Label>
              <p className={styles.infoValue}>
                {format(new Date(deal.conv_created_at), 'dd/MM/yyyy', { locale: ptBR })}
              </p>
            </div>
          </div>

          {/* Description */}
          {deal.description && (
            <div className={styles.descriptionContainer}>
              <Label className={styles.descriptionLabel}>Descrição</Label>
              <p className={styles.descriptionText}>
                {deal.description}
              </p>
            </div>
          )}

          {/* Quick Actions */}
          <div className={styles.actionsContainer}>
            <QuickActionsBar
              dealId={dealId}
              dealTitle={deal.title}
              clientName={deal.companies?.name || deal.title}
              currentStage={deal.stage}
              conversationId={conversationId}
              onNoteClick={() => setIsNoteModalOpen(true)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Note Modal */}
      <Dialog open={isNoteModalOpen} onOpenChange={setIsNoteModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar Nota</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="note-content">Conteúdo da Nota</Label>
              <Textarea
                id="note-content"
                placeholder="Digite sua nota sobre este negócio..."
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                rows={4}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsNoteModalOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSaveNote}>
                Salvar Nota
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

