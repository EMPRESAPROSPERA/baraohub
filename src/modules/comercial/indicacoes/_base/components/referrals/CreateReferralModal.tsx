
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Textarea } from "@/core/ui/library/textarea";
import { useCreateReferral } from '@/modules/comercial/indicacoes/_base/hooks/useReferrals';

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
      
      // Reset form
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

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova Indicação</DialogTitle>
          <DialogDescription>
            Registre uma nova indicação no sistema
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-3">Dados do Indicador</h4>
            
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="referrer_name">Nome do Indicador *</Label>
                <Input
                  id="referrer_name"
                  value={formData.referrer_name}
                  onChange={(e) => handleInputChange('referrer_name', e.target.value)}
                  placeholder="Nome completo de quem está indicando"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="referrer_email">Email do Indicador</Label>
                  <Input
                    id="referrer_email"
                    type="email"
                    value={formData.referrer_email}
                    onChange={(e) => handleInputChange('referrer_email', e.target.value)}
                    placeholder="email@exemplo.com"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="referrer_phone">Telefone do Indicador</Label>
                  <Input
                    id="referrer_phone"
                    value={formData.referrer_phone}
                    onChange={(e) => handleInputChange('referrer_phone', e.target.value)}
                    placeholder="(11) 99999-9999"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-green-50 p-4 rounded-lg">
            <h4 className="font-medium text-green-900 mb-3">Dados do Indicado</h4>
            
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="referred_name">Nome do Indicado *</Label>
                <Input
                  id="referred_name"
                  value={formData.referred_name}
                  onChange={(e) => handleInputChange('referred_name', e.target.value)}
                  placeholder="Nome completo de quem foi indicado"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="referred_email">Email do Indicado</Label>
                  <Input
                    id="referred_email"
                    type="email"
                    value={formData.referred_email}
                    onChange={(e) => handleInputChange('referred_email', e.target.value)}
                    placeholder="email@exemplo.com"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="referred_phone">Telefone do Indicado</Label>
                  <Input
                    id="referred_phone"
                    value={formData.referred_phone}
                    onChange={(e) => handleInputChange('referred_phone', e.target.value)}
                    placeholder="(11) 99999-9999"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="referral_source">Origem da Indicação *</Label>
              <Select value={formData.referral_source} onValueChange={(value) => handleInputChange('referral_source', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a origem" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="client">Cliente</SelectItem>
                  <SelectItem value="partner">Parceiro</SelectItem>
                  <SelectItem value="employee">Funcionário</SelectItem>
                  <SelectItem value="campaign">Campanha</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="commission_percentage">Comissão (%)</Label>
              <Input
                id="commission_percentage"
                type="number"
                step="0.01"
                value={formData.commission_percentage}
                onChange={(e) => handleInputChange('commission_percentage', e.target.value)}
                placeholder="5.00"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="estimated_value">Valor Estimado (R$)</Label>
              <Input
                id="estimated_value"
                type="number"
                step="0.01"
                value={formData.estimated_value}
                onChange={(e) => handleInputChange('estimated_value', e.target.value)}
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Observações</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              placeholder="Informações adicionais sobre a indicação"
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={createReferral.isPending}
              className="mp-gradient-button"
            >
              {createReferral.isPending ? 'Criando...' : 'Criar Indicação'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
