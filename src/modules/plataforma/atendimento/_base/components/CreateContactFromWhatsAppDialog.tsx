/**
 * Dialog para criar contato comercial a partir de um contato WhatsApp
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { useCreateContactFromWhatsApp } from '@/modules/comercial/_base/hooks';
import { useWhatsAppIntelligence } from '@/modules/comercial/_base/hooks/useWhatsAppIntelligence';
import { EntityRelationSelector } from '@/modules/comercial/_base/components/EntityRelationSelector';
import { DynamicAttributeManager } from '@/modules/comercial/_base/components/DynamicAttributeManager';
import { Building2, Check, ExternalLink, Info, Loader2, Sparkles, UserPlus } from 'lucide-react';
import type { ContactAttribute, ContactStatus, EntityType } from '@/modules/comercial/_base/types/Contact';
import { Badge } from '@/core/ui/library/badge';
import { Alert, AlertDescription, AlertTitle } from '@/core/ui/library/alert';

interface WhatsAppContact {
  id: string;
  ev_id: string;
  ev_remote_jid: string;
  ev_push_name: string | null;
  ev_profile_pic_url: string | null;
  ev_instance_id: string | null;
  ev_is_group: boolean | null;
  ev_is_saved: boolean | null;
  ev_type: string | null;
  instance_id: string;
  instance_name?: string | null;
}

interface CreateContactFromWhatsAppDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  whatsappContact: WhatsAppContact | null;
}

export const CreateContactFromWhatsAppDialog: React.FC<CreateContactFromWhatsAppDialogProps> = ({
  open,
  onOpenChange,
  whatsappContact,
}) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    status: 'prospect' as ContactStatus,
    notes: '',
    interest: '',
    budget_range: '',
    entity_type: 'PF' as EntityType,
    related_pj_id: null as string | null,
    attributes: [] as Partial<ContactAttribute>[],
  });

  const { detectedType, suggestions, isLoadingSuggestions } = useWhatsAppIntelligence(formData.name, formData.phone);
  const [showIntelligence, setShowIntelligence] = useState(true);

  const createContact = useCreateContactFromWhatsApp();

  // Preencher formulário quando o contato WhatsApp mudar
  useEffect(() => {
    if (whatsappContact && open) {
      // Extrair telefone do JID (formato: 5511999999999@s.whatsapp.net)
      const phoneMatch = whatsappContact.ev_remote_jid.match(/^(\d+)@/);
      const phone = phoneMatch ? phoneMatch[1] : '';

      setFormData({
        name: whatsappContact.ev_push_name || '',
        email: '',
        phone: phone,
        status: 'prospect',
        notes: '',
        interest: '',
        budget_range: '',
        entity_type: whatsappContact.ev_is_group ? 'PJ' : 'PF', // Default fallback
        related_pj_id: null,
        attributes: [],
      });
    }
  }, [whatsappContact, open]);

  // Aplicar detecção automática se disponível
  useEffect(() => {
    if (detectedType && !formData.related_pj_id) {
       setFormData(prev => ({ ...prev, entity_type: detectedType }));
    }
  }, [detectedType]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!whatsappContact) {
      return;
    }

    createContact.mutate(whatsappContact, {
      name: formData.name || undefined,
      email: formData.email || undefined,
      phone: formData.phone || undefined,
      status: formData.status,
      notes: formData.notes || undefined,
      interest: formData.interest || undefined,
      budget_range: formData.budget_range || undefined,
      entity_type: formData.entity_type,
      related_pj_id: formData.related_pj_id || undefined,
      attributes: formData.attributes as unknown,
    }, {
      onSuccess: () => {
        handleClose();
      },
    });
  };

  const handleClose = () => {
    if (!createContact.isPending) {
      onOpenChange(false);
    }
  };

  if (!whatsappContact) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Criar Contato Comercial
          </DialogTitle>
          <DialogDescription>
            Criar um contato comercial a partir do contato WhatsApp{' '}
            <strong>{whatsappContact.ev_push_name || whatsappContact.ev_remote_jid}</strong>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Nome do contato"
              required
            />
          </div>

          {/* Inteligência Enterprise Gold */}
          {showIntelligence && (
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-xl border border-blue-100 space-y-3 animate-in fade-in slide-in-from-top-2 duration-500">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-blue-600 animate-pulse" />
                  <span className="text-xs font-bold text-blue-800 uppercase tracking-wider">Enterprise Intelligence</span>
                </div>
                <Badge variant={formData.entity_type === 'PJ' ? 'secondary' : 'default'} className="bg-white/50 border-blue-200 text-blue-900">
                  {formData.entity_type === 'PJ' ? 'Classificado como Empresa PJ' : 'Classificado como Pessoa Física'}
                </Badge>
              </div>

              {suggestions && suggestions.length > 0 && formData.entity_type === 'PF' && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-blue-700 flex items-center gap-1">
                    <Building2 className="h-3 w-3" />
                    VINCULAR A UMA EMPRESA EXISTENTE?
                  </p>
                  <div className="grid gap-2">
                    {suggestions.slice(0, 2).map((suggestion: unknown) => (
                      <button
                        key={suggestion.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, related_pj_id: suggestion.id })}
                        className={`flex items-center justify-between p-2 rounded-lg border transition-all text-left ${
                          formData.related_pj_id === suggestion.id 
                            ? 'bg-blue-600 border-blue-600 text-white' 
                            : 'bg-white border-blue-100 hover:border-blue-400 text-slate-700'
                        }`}
                      >
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-bold truncate">{suggestion.name}</span>
                          <span className="text-[10px] opacity-80">{suggestion.match_reason}</span>
                        </div>
                        {formData.related_pj_id === suggestion.id ? (
                          <Check className="h-4 w-4 shrink-0" />
                        ) : (
                          <div className="h-5 w-5 rounded-full border border-blue-200 flex items-center justify-center text-[10px] font-bold">
                            Link
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="entity_type">Tipo de Entidade</Label>
            <Select
              value={formData.entity_type}
              onValueChange={(value) => setFormData({ ...formData, entity_type: value as unknown })}
            >
              <SelectTrigger id="entity_type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PF">Pessoa Física (PF)</SelectItem>
                <SelectItem value="PJ">Pessoa Jurídica (PJ)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {formData.entity_type === 'PF' && (
             <div className="bg-slate-50/50 p-3 rounded-lg border border-slate-100">
                <EntityRelationSelector 
                  selectedPjId={formData.related_pj_id}
                  onSelect={(id) => setFormData({ ...formData, related_pj_id: id })}
                />
             </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Telefone</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="11999999999"
              />
              <p className="text-xs text-muted-foreground">
                JID: {whatsappContact.ev_remote_jid}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="email@exemplo.com"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData({ ...formData, status: value as ContactStatus })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="prospect">Prospect</SelectItem>
                  <SelectItem value="lead">Lead</SelectItem>
                  <SelectItem value="qualified">Qualificado</SelectItem>
                  <SelectItem value="opportunity">Oportunidade</SelectItem>
                  <SelectItem value="proposal">Proposta</SelectItem>
                  <SelectItem value="negotiation">Negociação</SelectItem>
                  <SelectItem value="customer">Cliente</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="interest">Interesse</Label>
              <Input
                id="interest"
                value={formData.interest}
                onChange={(e) => setFormData({ ...formData, interest: e.target.value })}
                placeholder="Ex: Móveis Planejados"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="budget_range">Faixa de Orçamento</Label>
            <Input
              id="budget_range"
              value={formData.budget_range}
              onChange={(e) => setFormData({ ...formData, budget_range: e.target.value })}
              placeholder="Ex: R$ 10k - 20k"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Observações</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Observações adicionais sobre o contato..."
              rows={2}
            />
          </div>

          {/* Atributos Dinâmicos - Enterprise Gold */}
          <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/30">
            <DynamicAttributeManager 
              attributes={formData.attributes}
              onChange={(attr) => setFormData({ ...formData, attributes: attr })}
            />
          </div>

          <div className="bg-muted/50 p-3 rounded-md text-xs space-y-1">
            <p className="font-medium">Informações do WhatsApp:</p>
            <p>ID: {whatsappContact.ev_id}</p>
            <p>JID: {whatsappContact.ev_remote_jid}</p>
            {whatsappContact.instance_name && (
              <p>Instância: {whatsappContact.instance_name}</p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={createContact.isPending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={createContact.isPending || !formData.name.trim()}>
              {createContact.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Criando...
                </>
              ) : (
                <>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Criar Contato
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

