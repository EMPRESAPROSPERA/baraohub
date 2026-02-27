/**
 * Modal para Editar Grupo Econômico
 */

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { toast } from 'sonner';
import { supabase } from '@/core/lib/supabase';
import type { HubOrgGroup } from '../hooks/useHubOrganization';

interface EditGroupModalProps {
  group: HubOrgGroup | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function EditGroupModal({ group, isOpen, onClose, onSuccess }: EditGroupModalProps) {
  const [name, setName] = useState(group?.name || '');
  const [legalName, setLegalName] = useState(group?.legal_name || '');
  const [code, setCode] = useState(group?.code || '');
  const [isLoading, setIsLoading] = useState(false);

  React.useEffect(() => {
    if (group) {
      setName(group.name);
      setLegalName(group.legal_name || '');
      setCode(group.code);
    }
  }, [group]);

  const handleSave = async () => {
    if (!group) return;
    
    if (!name.trim()) {
      toast.error('Nome é obrigatório');
      return;
    }

    setIsLoading(true);
    
    try {
      const { error } = await supabase
        .from('core_hub_org_groups')
        .update({
          name: name.trim(),
          legal_name: legalName.trim() || null,
          code: code.trim()
        })
        .eq('id', group.id);

      if (error) throw error;

      toast.success('Grupo atualizado com sucesso!');
      onSuccess();
      onClose();
    } catch (error: unknown) {
      console.error('Erro ao atualizar grupo:', error);
      toast.error(error.message || 'Erro ao atualizar grupo');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar Grupo Econômico</DialogTitle>
          <DialogDescription>
            Atualize as informações do grupo {group?.name}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome do Grupo *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Grupo Barão"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="legal_name">Razão Social</Label>
            <Input
              id="legal_name"
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              placeholder="Ex: Barão Móveis e Decorações Ltda"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="code">Código</Label>
            <Input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Ex: BARAO"
              maxLength={20}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

