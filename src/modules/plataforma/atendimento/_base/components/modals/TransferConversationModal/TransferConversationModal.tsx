import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTransferConversation } from '@/modules/plataforma/atendimento/_base/hooks/useTransferConversation';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import type { TransferConversationParams } from '../../../../types';
import { UserCheck, ArrowRight, User } from 'lucide-react';
import styles from './TransferConversationModal.module.css';

export interface TransferConversationModalProps {
  isOpen: boolean;
  onClose: () => void;
  conversationId: string;
  currentAssignedUserId: string;
  clientName: string;
}

export const TransferConversationModal: React.FC<TransferConversationModalProps> = ({
  isOpen,
  onClose,
  conversationId,
  currentAssignedUserId,
  clientName
}) => {
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const transferMutation = useTransferConversation();

  // Buscar usuário atual para exibir
  const { data: currentUser } = useQuery({
    queryKey: ['current-user', currentAssignedUserId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_core_profiles')
        .select('id, first_name, last_name, role')
        .eq('id', currentAssignedUserId)
        .single();
        
      if (error) {
        console.error('❌ Erro ao buscar usuário atual:', error);
        return null;
      }
      
      return {
        id: data.id,
        name: `${data.first_name} ${data.last_name || ''}`.trim(),
        role: data.role
      };
    },
    enabled: isOpen && !!currentAssignedUserId,
    staleTime: 30000
  });

  // Buscar vendedores disponíveis
  const { data: availableUsers = [], isLoading, error } = useQuery({
    queryKey: ['available-users-for-transfer', currentAssignedUserId],
    queryFn: async () => {
      console.log('🔍 Buscando usuários para transferência...');
      console.log('🔑 Usuário atual (excluído):', currentAssignedUserId);
      
      // Primeiro, vamos ver todos os usuários sem filtros
      const { data: allUsers } = await supabase
        .from('vw_core_profiles')
        .select('id, first_name, last_name, role, status, is_active')
        .order('first_name', { ascending: true });
      
      console.log('📋 TODOS os usuários no sistema:', allUsers?.length || 0);
      console.log('👥 Lista completa:', allUsers?.map(u => ({
        nome: `${u.first_name} ${u.last_name || ''}`.trim(),
        role: u.role,
        status: u.conv_status,
        is_active: u.is_active
      })));
      
      // Agora vamos ver os filtros aplicados
      const { data, error } = await supabase
        .from('vw_core_profiles')
        .select('id, first_name, last_name, role, status, is_active')
        .in('role', ['vendedor', 'admin', 'supervisor'])
        .eq('status', 'approved')
        .eq('is_active', true)
        .neq('id', currentAssignedUserId) // Excluir usuário atual
        .order('first_name', { ascending: true }) // Ordenação consistente
        .limit(1000); // Limite alto para garantir que todos os usuários sejam retornados
        
      if (error) {
        console.error('❌ Erro ao buscar usuários para transferência:', error);
        throw error;
      }
      
      console.log(`✅ Usuários encontrados para transferência: ${data?.length || 0}`);
      console.log('👥 Usuários disponíveis:', data?.map(u => ({
        nome: `${u.first_name} ${u.last_name || ''}`.trim(),
        role: u.role,
        status: u.conv_status,
        is_active: u.is_active
      })));
      
      // Vamos ver quais usuários foram filtrados
      const filteredOut = allUsers?.filter(user => {
        const isInRole = ['vendedor', 'admin', 'supervisor'].includes(user.role);
        const isApproved = user.status === 'approved';
        const isActive = user.is_active === true;
        const isNotCurrent = user.id !== currentAssignedUserId;
        
        return !(isInRole && isApproved && isActive && isNotCurrent);
      });
      
      console.log('🚫 Usuários filtrados (não disponíveis):', filteredOut?.length || 0);
      console.log('📝 Motivos dos filtros:', filteredOut?.map(u => ({
        nome: `${u.first_name} ${u.last_name || ''}`.trim(),
        role: u.role,
        status: u.status,
        is_active: u.is_active,
        motivos: [
          !['vendedor', 'admin', 'supervisor'].includes(u.role) && 'role não permitido',
          u.status !== 'approved' && 'status não aprovado',
          u.is_active !== true && 'inativo',
          u.id === currentAssignedUserId && 'usuário atual'
        ].filter(Boolean)
      })));
      
      return data.map(user => ({
        id: user.id,
        name: `${user.first_name} ${user.last_name || ''}`.trim(),
        role: user.role
      }));
    },
    enabled: isOpen,
    staleTime: 30000, // Cache por 30 segundos
    refetchOnWindowFocus: false,
    refetchOnMount: true // Força refetch quando o modal for montado
  });

  const handleTransfer = async () => {
    if (!selectedUserId) return;
    
    try {
      await transferMutation.mutateAsync({
        conversationId,
        currentUserId: currentAssignedUserId,
        toUserId: selectedUserId,
        clientName,
        companyId
      } as TransferConversationParams);
      onClose();
      setSelectedUserId('');
    } catch (error) {
      console.error('Erro na transferência:', error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={styles.dialogContent}>
        <DialogHeader>
          <DialogTitle className={styles.header}>
            <UserCheck className={styles.headerIcon} />
            Transferir Conversa
          </DialogTitle>
        </DialogHeader>
        
        <div className={styles.content}>
          <div className={styles.clientBox}>
            <p className={styles.clientLabel}>Cliente:</p>
            <p className={styles.clientName}>{clientName}</p>
          </div>
          
          {currentUser && (
            <div className={styles.currentUserBox}>
              <div className={styles.currentUserHeader}>
                <User className={styles.currentUserIcon} />
                <p className={styles.currentUserLabel}>Usuário Atual:</p>
              </div>
              <p className={styles.currentUserName}>
                {currentUser.name}
                <span className={styles.currentUserRole}>({currentUser.role})</span>
              </p>
            </div>
          )}
          
          <div className={styles.selectGroup}>
            <label className={styles.selectLabel}>Transferir para:</label>
            <Select value={selectedUserId} onValueChange={setSelectedUserId} disabled={isLoading}>
              <SelectTrigger>
                <SelectValue placeholder={
                  isLoading 
                    ? "Carregando usuários..." 
                    : error 
                      ? "Erro ao carregar usuários" 
                      : "Selecione um vendedor..."
                } />
              </SelectTrigger>
              <SelectContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-2 px-3 text-sm text-muted-foreground">
                    Carregando usuários...
                  </div>
                ) : error ? (
                  <div className="flex items-center justify-center py-2 px-3 text-sm text-destructive">
                    Erro ao carregar usuários
                  </div>
                ) : availableUsers.length === 0 ? (
                  <div className="flex items-center justify-center py-2 px-3 text-sm text-muted-foreground">
                    Nenhum usuário disponível
                  </div>
                ) : (
                  availableUsers.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      <div className="flex items-center gap-2">
                        <span>{user.name}</span>
                        <span className="text-xs text-muted-foreground">({user.role})</span>
                      </div>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {availableUsers.length > 0 && (
              <div className={styles.selectHelper}>
                <p>
                  {availableUsers.length} usuário{availableUsers.length !== 1 ? 's' : ''} disponível{availableUsers.length !== 1 ? 'is' : ''} para transferência
                </p>
                <details className={styles.debugDetails}>
                  <summary className={styles.debugSummary}>
                    🔍 Debug: Ver detalhes dos filtros
                  </summary>
                  <div className={styles.debugContent}>
                    <p><strong>Usuário atual excluído:</strong> {currentAssignedUserId}</p>
                    <p><strong>Filtros aplicados:</strong></p>
                    <ul className={styles.debugList}>
                      <li>Role: vendedor, admin, supervisor</li>
                      <li>Status: approved</li>
                      <li>Ativo: true</li>
                      <li>Excluir usuário atual</li>
                    </ul>
                    <p><strong>Resultado:</strong> {availableUsers.length} usuários encontrados</p>
                    <p><strong>Verifique o console para logs detalhados</strong></p>
                  </div>
                </details>
              </div>
            )}
          </div>
          
          <div className={styles.actions}>
            <Button variant="outline" onClick={onClose} className={styles.cancelButton}>
              Cancelar
            </Button>
            <Button 
              onClick={handleTransfer}
              disabled={!selectedUserId || transferMutation.isPending}
              className={styles.submitButton}
            >
              {transferMutation.isPending ? (
                'Transferindo...'
              ) : (
                <>
                  <ArrowRight className={styles.submitIcon} />
                  Transferir
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};