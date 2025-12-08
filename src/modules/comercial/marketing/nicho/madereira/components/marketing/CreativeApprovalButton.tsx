
import React, { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Textarea } from "@/core/ui/library/textarea";
import { Label } from "@/core/ui/library/label";
import { 
  CheckCircle, 
  X, 
  AlertCircle, 
  MessageSquare,
  User
} from 'lucide-react';
import { useUpdateCampaignCreative } from '@/modules/comercial/marketing/nicho/madereira/hooks/useCampaignCreatives';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { toast } from 'sonner';

interface CreativeApprovalButtonProps {
  creative: any;
  size?: 'sm' | 'default' | 'lg';
  variant?: 'default' | 'outline' | 'destructive';
  disabled?: boolean;
}

export function CreativeApprovalButton({ 
  creative, 
  size = 'default', 
  variant = 'default',
  disabled = false 
}: CreativeApprovalButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [approvalComments, setApprovalComments] = useState('');
  const [isApproving, setIsApproving] = useState(false);
  
  const { user } = useAuth();
  const updateCreative = useUpdateCampaignCreative();

  const canApprove = creative.workflow_status === 'pronto_para_aprovacao' && 
                    creative.copy_text && 
                    creative.media_url &&
                    !creative.aprovado_por;

  const handleApprove = async () => {
    if (!user?.email) {
      toast.error('Usuário não encontrado');
      return;
    }

    setIsApproving(true);
    try {
      await updateCreative.mutateAsync({
        id: creative.id,
        aprovado_por: user.email,
        data_aprovacao: new Date().toISOString(),
        workflow_status: 'aprovado_marketing',
        comentarios: approvalComments ? 
          `${creative.comentarios || ''}\n\n[APROVAÇÃO] ${approvalComments}`.trim() : 
          creative.comentarios
      });
      
      toast.success('Criativo aprovado com sucesso!');
      setIsOpen(false);
      setApprovalComments('');
    } catch (error) {
      toast.error('Erro ao aprovar criativo');
    } finally {
      setIsApproving(false);
    }
  };

  const handleReject = async () => {
    if (!user?.email) {
      toast.error('Usuário não encontrado');
      return;
    }

    setIsApproving(true);
    try {
      await updateCreative.mutateAsync({
        id: creative.id,
        workflow_status: 'em_desenvolvimento',
        comentarios: approvalComments ? 
          `${creative.comentarios || ''}\n\n[REJEIÇÃO] ${approvalComments}`.trim() : 
          creative.comentarios
      });
      
      toast.success('Criativo rejeitado - retornado para desenvolvimento');
      setIsOpen(false);
      setApprovalComments('');
    } catch (error) {
      toast.error('Erro ao rejeitar criativo');
    } finally {
      setIsApproving(false);
    }
  };

  // Se já foi aprovado, mostrar quem aprovou
  if (creative.aprovado_por) {
    return (
      <Button variant="outline" size={size} disabled className="gap-2">
        <CheckCircle className="h-4 w-4 text-green-500" />
        Aprovado por {creative.aprovado_por}
      </Button>
    );
  }

  // Se não pode aprovar, mostrar botão desabilitado
  if (!canApprove) {
    return (
      <Button variant="outline" size={size} disabled className="gap-2">
        <AlertCircle className="h-4 w-4 text-orange-500" />
        Não pode aprovar
      </Button>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          variant={variant}
          size={size}
          disabled={disabled}
          className="gap-2 bg-green-600 hover:bg-green-700"
        >
          <CheckCircle className="h-4 w-4" />
          Aprovar
        </Button>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Aprovação de Criativo
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <h4 className="font-medium">{creative.ad_name}</h4>
            <p className="text-sm text-muted-foreground">
              Você está prestes a aprovar este criativo para publicação.
            </p>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="approval-comments">Comentários da Aprovação (opcional)</Label>
            <Textarea
              id="approval-comments"
              value={approvalComments}
              onChange={(e) => setApprovalComments(e.target.value)}
              placeholder="Adicione comentários sobre a aprovação..."
              className="min-h-[100px]"
            />
          </div>
          
          <div className="flex justify-between gap-2">
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={isApproving}
              className="gap-2"
            >
              <X className="h-4 w-4" />
              Rejeitar
            </Button>
            
            <Button
              onClick={handleApprove}
              disabled={isApproving}
              className="gap-2 bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="h-4 w-4" />
              {isApproving ? 'Aprovando...' : 'Aprovar'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
