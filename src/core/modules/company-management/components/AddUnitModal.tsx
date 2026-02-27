/**
 * Modal para Adicionar Nova Unidade de Negócio
 */

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { toast } from 'sonner';
import { supabase } from '@/core/lib/supabase';

interface AddUnitModalProps {
  companyId: string;
  companyName: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AddUnitModal({ companyId, companyName, isOpen, onClose, onSuccess }: AddUnitModalProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error('Nome da unidade é obrigatório');
      return;
    }

    if (!code.trim()) {
      toast.error('Código é obrigatório');
      return;
    }

    setIsLoading(true);
    
    try {
      const { error } = await supabase
        .from('core_hub_business_units')
        .insert({
          company_id: companyId,
          name: name.trim(),
          code: code.trim().toUpperCase(),
          status: 'active',
          metadata: {}
        });

      if (error) throw error;

      toast.success('Unidade criada com sucesso!');
      setName('');
      setCode('');
      onSuccess();
      onClose();
    } catch (error: unknown) {
      console.error('Erro ao criar unidade:', error);
      toast.error(error.message || 'Erro ao criar unidade');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova Unidade de Negócio</DialogTitle>
          <DialogDescription>
            Adicionar unidade para a empresa: {companyName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome da Unidade *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Filial Centro, Loja Shopping, etc"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="code">Código *</Label>
            <Input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Ex: CENTRO, SHOP01"
              maxLength={20}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading ? 'Criando...' : 'Criar Unidade'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

