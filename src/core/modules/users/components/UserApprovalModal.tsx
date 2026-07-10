// @ts-nocheck

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Textarea } from "@/core/ui/library/textarea";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useUpdateUserPermissions } from '../hooks/useUserPermissions';
import { OFFICIAL_ROLES, OFFICIAL_ROLES_ARRAY, type OfficialRoleType } from '../types/officialRoles';
import { supabase } from '@/core/lib/supabase';

interface UserApprovalModalProps {
  user: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    created_at: string;
  } | null;
  isOpen: boolean;
  onClose: () => void;
  action: 'approve' | 'reject' | null;
}

export const UserApprovalModal: React.FC<UserApprovalModalProps> = ({
  user,
  isOpen,
  onClose,
  action
}) => {
  const [reason, setReason] = useState('');
  const [selectedRole, setSelectedRole] = useState<OfficialRoleType>('colaborador');
  const updatePermissions = useUpdateUserPermissions();

  if (!user || !action) return null;

  const handleApprove = async () => {
    try {
      await updatePermissions.mutateAsync({
        userId: user.id,
        updates: {
          status: 'approved',
          role: selectedRole
        }
      });

      // Envia senha temporária + notifica usuário (não bloqueia se falhar)
      if (user.email) {
        try {
          await supabase.functions.invoke('reset-password-temp', {
            body: { email: user.email },
          });
        } catch (tempErr) {
          console.warn('[UserApprovalModal] reset-password-temp falhou:', tempErr);
        }
        try {
          const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ') || undefined;
          const roleLabel = OFFICIAL_ROLES[selectedRole]?.label ?? selectedRole;
          await supabase.functions.invoke('notify-user-approved', {
            body: {
              email: user.email,
              name: fullName,
              roleLabel,
            },
          });
        } catch (notifyErr) {
          console.warn('[UserApprovalModal] notify-user-approved falhou:', notifyErr);
        }
      }

      onClose();
    } catch (error) {
      console.error('Erro ao aprovar usuário:', error);
    }
  };


  const handleReject = async () => {
    try {
      await updatePermissions.mutateAsync({
        userId: user.id,
        updates: {
          status: 'rejected'
        }
      });
      onClose();
    } catch (error) {
      console.error('Erro ao rejeitar usuário:', error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {action === 'approve' ? 'Aprovar Usuário' : 'Rejeitar Usuário'}
          </DialogTitle>
          <DialogDescription>
            {action === 'approve'
              ? 'Selecione a função e confirme a aprovação'
              : 'Informe o motivo da rejeição'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <p className="text-sm"><strong>Nome:</strong> {user.first_name} {user.last_name}</p>
            <p className="text-sm"><strong>Email:</strong> {user.email}</p>
          </div>

          {action === 'approve' && (
            <div className="space-y-2">
              <Label>Função do Usuário</Label>
              <Select value={selectedRole} onValueChange={(value) => setSelectedRole(value as OfficialRoleType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OFFICIAL_ROLES_ARRAY.map((role) => (
                    <SelectItem key={role.key} value={role.key}>
                      <div className="flex flex-col">
                        <span className="font-medium">{role.label}</span>
                        <span className="text-xs text-muted-foreground">{role.description}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {action === 'reject' && (
            <div className="space-y-2">
              <Label htmlFor="reason">Motivo da Rejeição</Label>
              <Textarea
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Descreva o motivo da rejeição..."
                rows={4}
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            onClick={action === 'approve' ? handleApprove : handleReject}
            variant={action === 'approve' ? 'default' : 'destructive'}
          >
            {action === 'approve' ? 'Aprovar' : 'Rejeitar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
