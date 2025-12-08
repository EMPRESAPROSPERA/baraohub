/**
 * Modal de Criação de Indicação - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Textarea } from '@/core/ui/library/textarea';
import { useCreateReferral } from '../../hooks/useReferrals';

interface CreateReferralModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateReferralModal: React.FC<CreateReferralModalProps> = ({
  isOpen,
  onClose
}) => {
  const [formData, setFormData] = useState({
    referrer_name: '',
    referrer_email: '',
    referrer_phone: '',
    referred_name: '',
    referred_email: '',
    referred_phone: '',
    referral_source: '',
    commission_percentage: '',
    estimated_value: '',
    notes: ''
  });

  const createReferral = useCreateReferral();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await createReferral.mutateAsync({
        referrer_name: formData.referrer_name,
        referrer_email: formData.referrer_email || undefined,
        referrer_phone: formData.referrer_phone || undefined,
        referred_name: formData.referred_name,
        referred_email: formData.referred_email || undefined,
        referred_phone: formData.referred_phone || undefined,
        status: 'pending',
        referral_source: formData.referral_source as 'client' | 'partner' | 'employee' | 'campaign',
        commission_percentage: parseFloat(formData.commission_percentage) || 0,
        estimated_value: parseFloat(formData.estimated_value) || 0,
        notes: formData.notes || undefined
      });
      
      setFormData({
        referrer_name: '',
        referrer_email: '',
        referrer_phone: '',
        referred_name: '',
        referred_email: '',
        referred_phone: '',
        referral_source: '',
        commission_percentage: '',
        estimated_value: '',
        notes: ''
      });
      
      onClose();
    } catch (error) {
      console.error('Erro ao criar indicação:', error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-[--color-card] border-[--color-border]">
        <DialogHeader>
          <DialogTitle className="text-[--color-foreground]">Nova Indicação</DialogTitle>
          <DialogDescription className="text-[--color-muted-foreground]">
            Registre uma nova indicação no sistema
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-[--color-primary]/10 p-4 rounded-lg border border-[--color-primary]/20">
            <h4 className="font-medium text-[--color-foreground] mb-3">Dados do Indicador</h4>
            
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="referrer_name" className="text-[--color-foreground]">Nome do Indicador *</Label>
                <Input
                  id="referrer_name"
                  value={formData.referrer_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, referrer_name: e.target.value }))}
                  placeholder="Nome completo de quem está indicando"
                  required
                  className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="referrer_email" className="text-[--color-foreground]">E-mail</Label>
                  <Input
                    id="referrer_email"
                    type="email"
                    value={formData.referrer_email}
                    onChange={(e) => setFormData(prev => ({ ...prev, referrer_email: e.target.value }))}
                    placeholder="email@exemplo.com"
                    className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="referrer_phone" className="text-[--color-foreground]">Telefone</Label>
                  <Input
                    id="referrer_phone"
                    value={formData.referrer_phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, referrer_phone: e.target.value }))}
                    placeholder="(11) 99999-9999"
                    className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[--color-success]/10 p-4 rounded-lg border border-[--color-success]/20">
            <h4 className="font-medium text-[--color-foreground] mb-3">Dados do Indicado</h4>
            
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="referred_name" className="text-[--color-foreground]">Nome do Indicado *</Label>
                <Input
                  id="referred_name"
                  value={formData.referred_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, referred_name: e.target.value }))}
                  placeholder="Nome completo da pessoa indicada"
                  required
                  className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="referred_email" className="text-[--color-foreground]">E-mail</Label>
                  <Input
                    id="referred_email"
                    type="email"
                    value={formData.referred_email}
                    onChange={(e) => setFormData(prev => ({ ...prev, referred_email: e.target.value }))}
                    placeholder="email@exemplo.com"
                    className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="referred_phone" className="text-[--color-foreground]">Telefone</Label>
                  <Input
                    id="referred_phone"
                    value={formData.referred_phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, referred_phone: e.target.value }))}
                    placeholder="(11) 99999-9999"
                    className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="referral_source" className="text-[--color-foreground]">Fonte da Indicação *</Label>
              <Select value={formData.referral_source} onValueChange={(value) => setFormData(prev => ({ ...prev, referral_source: value }))}>
                <SelectTrigger className="bg-[--color-background] border-[--color-border] text-[--color-foreground]">
                  <SelectValue placeholder="Selecione a fonte" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="client">Cliente</SelectItem>
                  <SelectItem value="partner">Parceiro</SelectItem>
                  <SelectItem value="employee">Funcionário</SelectItem>
                  <SelectItem value="campaign">Campanha</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="commission_percentage" className="text-[--color-foreground]">% de Comissão</Label>
                <Input
                  id="commission_percentage"
                  type="number"
                  step="0.01"
                  value={formData.commission_percentage}
                  onChange={(e) => setFormData(prev => ({ ...prev, commission_percentage: e.target.value }))}
                  placeholder="5.00"
                  className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="estimated_value" className="text-[--color-foreground]">Valor Estimado</Label>
                <Input
                  id="estimated_value"
                  type="number"
                  step="0.01"
                  value={formData.estimated_value}
                  onChange={(e) => setFormData(prev => ({ ...prev, estimated_value: e.target.value }))}
                  placeholder="0.00"
                  className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes" className="text-[--color-foreground]">Observações</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Informações adicionais sobre a indicação..."
                className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="bg-[--color-background] border-[--color-border] text-[--color-foreground]">
              Cancelar
            </Button>
            <Button type="submit" disabled={createReferral.isPending} className="bg-[--color-primary] text-white">
              {createReferral.isPending ? 'Criando...' : 'Criar Indicação'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

