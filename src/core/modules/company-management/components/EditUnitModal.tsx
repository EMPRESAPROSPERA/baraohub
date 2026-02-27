/**
 * Modal para Editar Unidade de Negócio
 */

import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { toast } from 'sonner';
import { supabase } from '@/core/lib/supabase';

interface Unit {
  id: string;
  name: string;
  code: string;
  status: string;
}

interface EditUnitModalProps {
  unit: Unit | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function EditUnitModal({ unit, isOpen, onClose, onSuccess }: EditUnitModalProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [status, setStatus] = useState('active');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (unit) {
      setName(unit.name || '');
      setCode(unit.code || '');
      setStatus(unit.status || 'active');
    }
  }, [unit]);

  const handleSave = async () => {
    if (!unit) return;
    
    if (!name.trim()) {
      toast.error('Nome da unidade é obrigatório');
      return;
    }

    setIsLoading(true);
    
    try {
      const { error } = await supabase
        .from('core_hub_business_units')
        .update({
          name: name.trim(),
          code: code.trim().toUpperCase(),
          status: status
        })
        .eq('id', unit.id);

      if (error) throw error;

      toast.success('Unidade atualizada com sucesso!');
      onSuccess();
      onClose();
    } catch (error: unknown) {
      console.error('Erro ao atualizar unidade:', error);
      toast.error(error.message || 'Erro ao atualizar unidade');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar Unidade de Negócio</DialogTitle>
          <DialogDescription>
            Atualize as informações da unidade {unit?.name}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome da Unidade *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Filial Centro"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="code">Código</Label>
            <Input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Ex: CENTRO"
              maxLength={20}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Ativo</SelectItem>
                <SelectItem value="inactive">Inativo</SelectItem>
              </SelectContent>
            </Select>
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

