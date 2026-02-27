// @ts-nocheck
import React from 'react';
import { Button } from "@/core/ui/library/button";
import { useLeadAssignment } from '../../../hooks/useLeadAssignment';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { Loader2, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import styles from './LeadAssignmentButton.module.css';

export interface LeadAssignmentButtonProps {
  leadId?: string;
  conversationId: string;
  clientPhone: string;
  isAssigned?: boolean;
  assignedTo?: string;
  className?: string;
  onLeadAssigned?: () => void;
}

export const LeadAssignmentButton: React.FC<LeadAssignmentButtonProps> = ({
  leadId,
  conversationId,
  clientPhone,
  isAssigned = false,
  assignedTo,
  className,
  onLeadAssigned
}) => {
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const leadAssignmentMutation = useLeadAssignment();
  const isAssigning = leadAssignmentMutation.isPending;

  const assignLeadToSelf = async (targetLeadId: string) => {
    if (!user?.id) return;
    
    console.log('[LeadAssignmentButton] Atribuindo lead ao usuário:', {
      leadId: targetLeadId,
      userId: user.id
    });

    const { error } = await supabase
      .from('mod_comercial_vendas_imported_leads')
      .update({ 
        assigned_to: user.id,
        status: 'em_atendimento',
        updated_at: new Date().toISOString()
      })
      .eq('id', targetLeadId);

    if (error) {
      console.error('[LeadAssignmentButton] Erro ao atribuir lead:', error);
      throw error;
    }
    
    console.log('[LeadAssignmentButton] Lead atribuído com sucesso!');
  };

  const handleAssignLead = async () => {
    try {
      console.log('🎯 [LeadAssignmentButton] Iniciando atribuição...');
      console.log('   - conversationId:', conversationId);
      console.log('   - clientPhone:', clientPhone);
      console.log('   - leadId:', leadId);
      console.log('   - user:', user?.id);

      // Resolver nome do vendedor a partir do perfil
      let sellerName = 'Vendedor';
      if (user?.id) {
        const { data: profile } = await supabase
          .from('vw_core_profiles')
          .select('first_name, last_name, email')
          .eq('id', user.id)
          .maybeSingle();
        const full = `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim();
        sellerName = full || profile?.email || user.user_metadata?.full_name || user.email || 'Vendedor';
      }

      // Primeiro, atualizar a conversa para status atribuída
      await leadAssignmentMutation.mutateAsync({
        conversationId,
        userId: user?.id,
        companyId
      });

      // Se há leadId, atribuir o lead também
      if (leadId) {
        await assignLeadToSelf(leadId);
      } else {
        // Buscar lead pelo telefone se não temos leadId
        const { data } = await supabase
          .from('mod_comercial_vendas_imported_leads')
          .select('id')
          .eq('telefone', clientPhone)
          .eq('status', 'aberto')
          .is('assigned_to', null)
          .single();

        if (data?.id) {
          await assignLeadToSelf(data.id);
        }
      }

      console.log('✅ [LeadAssignmentButton] Conversa assumida com sucesso!');
      toast.success('Conversa assumida com sucesso!');
      
      // Chamar callback se fornecido
      onLeadAssigned?.();
      
    } catch (error) {
      console.error('❌ [LeadAssignmentButton] Erro ao assumir:', error);
      toast.error('Erro ao assumir conversa');
    }
  };

  // Se já está atribuído ao usuário atual
  if (isAssigned && assignedTo === user?.id) {
    return (
      <Button
        variant="outline"
        size="sm"
        disabled
        className={`${styles.assignButton} ${styles.assignedButton} ${className || ''}`}
      >
        <UserCheck className={styles.icon} />
        Assumido por você
      </Button>
    );
  }

  // Se está atribuído a outro usuário
  if (isAssigned && assignedTo !== user?.id) {
    return (
      <Button
        variant="outline"
        size="sm"
        disabled
        className={`${styles.assignButton} ${styles.assignedByOtherButton} ${className || ''}`}
      >
        <UserCheck className={styles.icon} />
        Já atribuído
      </Button>
    );
  }

  // Se não está atribuído
  return (
    <Button
      onClick={handleAssignLead}
      disabled={isAssigning}
      size="sm"
      className={`${styles.assignButton} ${styles.availableButton} ${className || ''}`}
    >
      {isAssigning ? (
        <Loader2 className={styles.spinningIcon} />
      ) : (
        <UserCheck className={styles.icon} />
      )}
      Assumir Lead
    </Button>
  );
};

