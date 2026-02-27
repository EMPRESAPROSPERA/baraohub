/**
 * Modal para editar um lead/deal comercial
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
import { KanbanItem } from '@/core/modules/kanban/types';
import { useUpdateLead } from '../../hooks/useUpdateLead';
import { Building2, Calendar, DollarSign, Loader2, Share2, Tag, User } from 'lucide-react';
import { DynamicAttributeManager } from '@/modules/comercial/_base/components/DynamicAttributeManager';
import { EntityRelationSelector } from '@/modules/comercial/_base/components/EntityRelationSelector';
import type { ContactAttribute } from '@/modules/comercial/_base/types/Contact';

interface EditLeadModalProps {
  lead: KanbanItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const EditLeadModal: React.FC<EditLeadModalProps> = ({
  lead,
  open,
  onOpenChange,
}) => {
  const updateLead = useUpdateLead();

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    value: '',
    priority: 'medium' as 'low' | 'medium' | 'high',
    assigned_to: '',
    phone: '',
    email: '',
    estimated_close_date: '',
    tags: '',
    related_pj_id: null as string | null,
    attributes: [] as Partial<ContactAttribute>[],
    entity_type: 'PF' as unknown,
  });

  // Preencher formulário quando lead mudar
  useEffect(() => {
    if (lead) {
      setFormData({
        title: lead.title || '',
        description: lead.description || '',
        value: lead.value ? String(lead.value) : '',
        priority: (lead.priority || 'medium') as 'low' | 'medium' | 'high',
        assigned_to: lead.assigned_to || '',
        phone: (lead as unknown).phone || '',
        email: (lead as unknown).email || '',
        estimated_close_date: (lead as unknown).estimated_close_date || '',
        tags: (lead as unknown).tags ? (lead as unknown).tags.join(', ') : '',
        related_pj_id: (lead as unknown).related_pj_id || null,
        attributes: (lead as unknown).attributes || [],
        entity_type: (lead as unknown).entity_type || 'PF',
      });
    }
  }, [lead]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!lead) return;

    try {
      // Preparar client_data com informações do cliente
      const clientData = {
        name: formData.title,
        phone: formData.phone,
        email: formData.email,
      };

      // Preparar tags (converter string separada por vírgulas em array)
      const tags = formData.tags
        ? formData.tags.split(',').map(tag => tag.trim()).filter(Boolean)
        : null;

      await updateLead.mutateAsync({
        leadId: lead.id,
        title: formData.title,
        description: formData.description || null,
        value: formData.value ? Number(formData.value) : null,
        priority: formData.priority,
        assigned_to: formData.assigned_to,
        client_data: clientData,
        estimated_close_date: formData.estimated_close_date || null,
        tags,
        related_pj_id: formData.related_pj_id || undefined,
        attributes: formData.attributes as unknown,
      });

      onOpenChange(false);
    } catch (error) {
      console.error('Erro ao atualizar lead:', error);
    }
  };

  const handleChange = (field: string, value: unknown) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case 'low':
        return 'Baixa';
      case 'medium':
        return 'Média';
      case 'high':
        return 'Alta';
      default:
        return priority;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'text-red-600';
      case 'medium':
        return 'text-yellow-600';
      case 'low':
        return 'text-green-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-purple-600"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
            Editar Lead
          </DialogTitle>
          <DialogDescription>
            Atualize as informações do lead. Todos os campos são opcionais.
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
              {/* Título/Nome */}
              <div className="space-y-2">
                <Label htmlFor="title">
                  Nome do Cliente/Lead *
                </Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  placeholder="Ex: João Silva"
                  required
                />
              </div>

              {/* Descrição */}
              <div className="space-y-2">
                <Label htmlFor="description">
                  Descrição/Observações
                </Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  placeholder="Adicione detalhes sobre o lead..."
                  rows={3}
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
        </div>

          {/* Informações de Contato */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-600"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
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

            {/* Atributos Dinâmicos - Enterprise Gold */}
            <div className="mt-4 bg-slate-50/50 p-4 rounded-xl border border-slate-100">
              <DynamicAttributeManager
                attributes={formData.attributes}
                onChange={(attr) => handleChange('attributes', attr)}
              />
            </div>
          </div>

          {/* Informações do Negócio */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-emerald-600" />
              Negócio
            </h3>

            <div className="grid grid-cols-2 gap-4">
              {/* Valor */}
              <div className="space-y-2">
                <Label htmlFor="value">
                  Valor (R$)
                </Label>
                <Input
                  id="value"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.value}
                  onChange={(e) => handleChange('value', e.target.value)}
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
                >
                  <SelectTrigger id="priority">
                    <SelectValue>
                      <span className={getPriorityColor(formData.priority)}>
                        {getPriorityLabel(formData.priority)}
                      </span>
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">
                      <span className="text-green-600">Baixa</span>
                    </SelectItem>
                    <SelectItem value="medium">
                      <span className="text-yellow-600">Média</span>
                    </SelectItem>
                    <SelectItem value="high">
                      <span className="text-red-600">Alta</span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Responsável */}
              <div className="space-y-2">
                <Label htmlFor="assigned_to">
                  Responsável
                </Label>
                <Input
                  id="assigned_to"
                  value={formData.assigned_to}
                  onChange={(e) => handleChange('assigned_to', e.target.value)}
                  placeholder="Nome do responsável"
                />
              </div>

              {/* Data de Fechamento Estimada */}
              <div className="space-y-2">
                <Label htmlFor="estimated_close_date" className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  Fechamento Estimado
                </Label>
                <Input
                  id="estimated_close_date"
                  type="date"
                  value={formData.estimated_close_date}
                  onChange={(e) => handleChange('estimated_close_date', e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Tag className="h-5 w-5 text-indigo-600" />
              Tags
            </h3>

            <div className="space-y-2">
              <Label htmlFor="tags">
                Tags (separadas por vírgula)
              </Label>
              <Input
                id="tags"
                value={formData.tags}
                onChange={(e) => handleChange('tags', e.target.value)}
                placeholder="Ex: importante, urgente, parceiro"
              />
              <p className="text-xs text-muted-foreground">
                Separe múltiplas tags com vírgulas
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={updateLead.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={updateLead.isPending || !formData.title}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {updateLead.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                'Salvar Alterações'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

