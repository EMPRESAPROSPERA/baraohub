
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Textarea } from "@/core/ui/library/textarea";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useUpdateUserPermissions } from '../hooks/useUserPermissions';
import type { UserRole } from '../hooks/useUserRole';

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

const roleOptions = [
  { value: 'vendedor', label: 'Vendedor' },
  { value: 'supervisor', label: 'Supervisor' },
  { value: 'admin', label: 'Administrador' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'parceiro', label: 'Parceiro' },
  { value: 'indicador', label: 'Indicador' }
];

export const UserApprovalModal: React.FC<UserApprovalModalProps> = ({
  user,
  isOpen,
  onClose,
  action
}) => {
  const [reason, setReason] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('vendedor');
  const updatePermissions = useUpdateUserPermissions();

  if (!user || !action) return null;

  const handleApprove = async () => {
    try {
      await updatePermissions.mutateAsync({ 
        userId: user.id, 
        updates: { 
          role: selectedRole,
          status: 'approved'
        }
      });
      onClose();
    } catch (error) {
      console.error('Error approving user:', error);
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
      setReason('');
      onClose();
    } catch (error) {
      console.error('Error rejecting user:', error);
    }
  };

  const isLoading = updatePermissions.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {action === 'approve' ? 'Aprovar Usuário' : 'Rejeitar Usuário'}
          </DialogTitle>
          <DialogDescription>
            {action === 'approve' 
              ? 'Selecione o papel e confirme a aprovação deste usuário.'
              : 'Tem certeza que deseja rejeitar este usuário?'
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-muted/30 dark:bg-muted/20 p-4 rounded-lg">
            <h4 className="font-medium text-foreground dark:text-foreground">
              {user.first_name} {user.last_name}
            </h4>
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">{user.email}</p>
            <p className="text-xs text-muted-foreground dark:text-muted-foreground/70">
              Cadastrado em: {new Date(user.created_at).toLocaleDateString('pt-BR')}
            </p>
          </div>

          {action === 'approve' && (
            <div className="space-y-2">
              <Label htmlFor="role">Papel do Usuário</Label>
              <Select value={selectedRole} onValueChange={(value) => setSelectedRole(value as UserRole)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o papel" />
                </SelectTrigger>
                <SelectContent>
                  {roleOptions.map((role) => (
                    <SelectItem key={role.value} value={role.value}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {action === 'reject' && (
            <div className="space-y-2">
              <Label htmlFor="reason">Motivo da rejeição (opcional)</Label>
              <Textarea
                id="reason"
                placeholder="Explique o motivo da rejeição..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button
            variant={action === 'approve' ? 'default' : 'destructive'}
            onClick={action === 'approve' ? handleApprove : handleReject}
            disabled={isLoading}
          >
            {isLoading ? 'Processando...' : (action === 'approve' ? 'Aprovar' : 'Rejeitar')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
