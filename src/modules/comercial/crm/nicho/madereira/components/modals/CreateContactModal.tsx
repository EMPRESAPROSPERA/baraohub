/**
 * Modal para criar um novo contato/lead no CRM Kanban
 */

import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Textarea } from '@/core/ui/library/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/core/ui/library/select';
import { type ContactAttribute, type ContactStatus, useCreateContact } from '@/modules/comercial/_base/hooks';
import { useCRMPriorities } from '@/modules/comercial/_base/hooks/useCRMDomain';
import { Building2, DollarSign, Loader2, Share2, User } from 'lucide-react';
import { DynamicAttributeManager } from '@/modules/comercial/_base/components/DynamicAttributeManager';
import { EntityRelationSelector } from '@/modules/comercial/_base/components/EntityRelationSelector';

interface CreateContactModalProps {
  columnId: string;
  columnName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CreateContactModal: React.FC<CreateContactModalProps> = ({
  columnId,
  columnName,
  open,
  onOpenChange,
}) => {
  const createContact = useCreateContact();
  const { data: priorities, isLoading: isLoadingPriorities } = useCRMPriorities();
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    status: columnId as ContactStatus,
    entity_type: 'CONTACT' as unknown,
    priority: '',
    interest: '',
    budget_range: '',
    estimated_value: '',
    notes: '',
    related_pj_id: null as string | null,
    attributes: [] as Partial<ContactAttribute>[],
  });

  // Resetar formulário quando o modal abrir/fechar ou coluna mudar
  useEffect(() => {
    if (open) {
      setFormData({
        name: '',
        email: '',
        phone: '',
        status: columnId as ContactStatus,
        entity_type: 'CONTACT' as unknown,
        priority: priorities?.[0]?.code || 'medium',
        interest: '',
        budget_range: '',
        estimated_value: '',
        notes: '',
        related_pj_id: null,
        attributes: [],
      });
    }
  }, [open, columnId, priorities]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      return;
    }

    try {
      await createContact.mutateAsync({
        name: formData.name.trim(),
        email: formData.email?.trim() || undefined,
        phone: formData.phone?.trim() || undefined,
        entity_type: formData.entity_type,
        status: formData.status,
        priority: formData.priority as unknown,
        interest: formData.interest?.trim() || undefined,
        budget_range: formData.budget_range?.trim() || undefined,
        estimated_value: formData.estimated_value ? Number(formData.estimated_value) : undefined,
        notes: formData.notes?.trim() || undefined,
        related_pj_id: formData.related_pj_id || undefined,
        attributes: formData.attributes as unknown,
        source: 'manual',
      });

      onOpenChange(false);
    } catch (error) {
      console.error('Erro ao criar contato:', error);
    }
  };

  const handleChange = (field: string, value: unknown) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <User className="h-6 w-6 text-blue-600" />
            Criar Novo Contato
          </DialogTitle>
          <DialogDescription>
            Criar um novo contato na coluna <strong>{columnName}</strong>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          {/* Informações Básicas */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <User className="h-5 w-5 text-blue-600" />
              Informações Básicas
            </h3>

            <div className="grid gap-4">
              {/* Nome */}
              <div className="space-y-2">
                <Label htmlFor="name">
                  Nome do Contato *
                </Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="Ex: João Silva"
                  required
                />
              </div>

              {/* Status (readonly - mostra a coluna) */}
              <div className="space-y-2">
                <Label htmlFor="status">
                  Status
                </Label>
                <Input
                  id="status"
                  value={columnName}
                  disabled
                  className="bg-muted"
                />
              </div>

              {/* Tipo de Entidade (PF/PJ) */}
              <div className="space-y-2">
                <Label htmlFor="entity_type">Tipo de Entidade</Label>
                <Select
                  value={formData.entity_type}
                  onValueChange={(value) => handleChange('entity_type', value)}
                >
                  <SelectTrigger id="entity_type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CONTACT">Contato Comum</SelectItem>
                    <SelectItem value="PF">Pessoa Física (PF)</SelectItem>
                    <SelectItem value="PJ">Pessoa Jurídica (PJ)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Correlação de Entidades - Enterprise Gold */}
          {formData.entity_type === 'PF' && (
            <div className="bg-purple-50/50 p-4 rounded-xl border border-purple-100 space-y-4">
              <h3 className="text-sm font-semibold flex items-center gap-2 text-purple-700">
                <Building2 className="h-4 w-4" />
                Vínculo Corporativo
              </h3>
              <EntityRelationSelector
                selectedPjId={formData.related_pj_id}
                onSelect={(id) => handleChange('related_pj_id', id)}
              />
            </div>
          )}

          {/* Informações de Contato */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-600">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
              </svg>
              Contato
            </h3>

            <div className="grid grid-cols-2 gap-4">
              {/* Telefone */}
              <div className="space-y-2">
                <Label htmlFor="phone">
                  Telefone
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  placeholder="(00) 00000-0000"
                />
              </div>

              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor="email">
                  E-mail
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  placeholder="email@exemplo.com"
                />
              </div>
            </div>
          </div>

          {/* Informações do Negócio */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-emerald-600" />
              Negócio
            </h3>

            <div className="grid grid-cols-2 gap-4">
              {/* Valor Estimado */}
              <div className="space-y-2">
                <Label htmlFor="estimated_value">
                  Valor Estimado (R$)
                </Label>
                <Input
                  id="estimated_value"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.estimated_value}
                  onChange={(e) => handleChange('estimated_value', e.target.value)}
                  placeholder="0,00"
                />
              </div>

              {/* Prioridade */}
              <div className="space-y-2">
                <Label htmlFor="priority">
                  Prioridade
                </Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => handleChange('priority', value)}
                    disabled={isLoadingPriorities}
                  >
                    <SelectTrigger id="priority">
                      <SelectValue placeholder={isLoadingPriorities ? "Carregando..." : "Selecione"} />
                    </SelectTrigger>
                    <SelectContent>
                      {priorities?.map((p) => (
                        <SelectItem key={p.id} value={p.code}>
                          {p.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
              </div>

              {/* Interesse */}
              <div className="space-y-2">
                <Label htmlFor="interest">
                  Interesse
                </Label>
                <Input
                  id="interest"
                  value={formData.interest}
                  onChange={(e) => handleChange('interest', e.target.value)}
                  placeholder="Ex: Móveis Planejados"
                />
              </div>

              {/* Faixa de Orçamento */}
              <div className="space-y-2">
                <Label htmlFor="budget_range">
                  Faixa de Orçamento
                </Label>
                <Input
                  id="budget_range"
                  value={formData.budget_range}
                  onChange={(e) => handleChange('budget_range', e.target.value)}
                  placeholder="Ex: R$ 10k - 20k"
                />
              </div>
            </div>
          </div>

          {/* Observações */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Observações</h3>
            <div className="space-y-2">
              <Label htmlFor="notes">
                Observações
              </Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => handleChange('notes', e.target.value)}
                placeholder="Adicione observações sobre o contato..."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={createContact.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={createContact.isPending || !formData.name.trim()}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {createContact.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Criando...
                </>
              ) : (
                'Criar Contato'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

