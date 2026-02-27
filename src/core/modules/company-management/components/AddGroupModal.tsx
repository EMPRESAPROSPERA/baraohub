/**
 * Modal para Criar Novo Grupo Econômico
 */

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { toast } from 'sonner';
import { supabase } from '@/core/lib/supabase';

interface AddGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AddGroupModal({ isOpen, onClose, onSuccess }: AddGroupModalProps) {
  const [name, setName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [code, setCode] = useState('');
  const [timezone, setTimezone] = useState('America/Sao_Paulo');
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error('Nome do grupo é obrigatório');
      return;
    }

    if (!code.trim()) {
      toast.error('Código é obrigatório');
      return;
    }

    setIsLoading(true);
    
    try {
      const { error } = await supabase
        .from('core_hub_org_groups')
        .insert({
          name: name.trim(),
          legal_name: legalName.trim() || null,
          code: code.trim().toUpperCase(),
          timezone: timezone,
          status: 'active',
          metadata: {}
        });

      if (error) throw error;

      toast.success('Grupo econômico criado com sucesso!');
      setName('');
      setLegalName('');
      setCode('');
      setTimezone('America/Sao_Paulo');
      onSuccess();
      onClose();
    } catch (error: unknown) {
      console.error('Erro ao criar grupo:', error);
      toast.error(error.message || 'Erro ao criar grupo econômico');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo Grupo Econômico</DialogTitle>
          <DialogDescription>
            Crie um novo grupo para gerenciar múltiplas empresas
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
              placeholder="Ex: Barão Holdings Ltda"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="code">Código *</Label>
            <Input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Ex: BARAO"
              maxLength={20}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="timezone">Fuso Horário</Label>
            <Select value={timezone} onValueChange={setTimezone}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="America/Sao_Paulo">São Paulo (BRT)</SelectItem>
                <SelectItem value="America/Manaus">Manaus (AMT)</SelectItem>
                <SelectItem value="America/Fortaleza">Fortaleza (BRT)</SelectItem>
                <SelectItem value="America/Recife">Recife (BRT)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading ? 'Criando...' : 'Criar Grupo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

