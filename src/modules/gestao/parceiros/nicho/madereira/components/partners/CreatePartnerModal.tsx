
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Textarea } from "@/core/ui/library/textarea";
import { useCreatePartner } from '@/modules/gestao/parceiros/nicho/madereira/hooks/usePartners';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface CreatePartnerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreatePartnerModal: React.FC<CreatePartnerModalProps> = ({
  isOpen,
  onClose
}) => {
  const [formData, setFormData] = useState({
    name: '',
    company_name: '',
    email: '',
    phone: '',
    document: '',
    partnership_type: '',
    commission_rate: '',
    contract_start_date: '',
    contract_end_date: '',
    address: '',
    notes: ''
  });

  const createPartner = useCreatePartner();

  const sendInvitationEmail = async (partnerId: string, partnerData: unknown) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Usuário não autenticado');
      }

      const { data, error } = await supabase.functions.invoke('send-partner-invitation', {
        body: {
          partnerId,
          partnerName: partnerData.name,
          partnerEmail: partnerData.email,
          companyName: partnerData.company_name
        },
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (error) {
        throw error;
      }

      return data;
    } catch (error: unknown) {
      console.error('Erro ao enviar convite:', error);
      throw new Error(`Falha ao enviar email de convite: ${error.message}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validar se tem email quando for enviar convite
    if (!formData.email) {
      toast.error('Email é obrigatório para enviar o convite de acesso');
      return;
    }
    
    try {
      const partnerData = {
        name: formData.name,
        company_name: formData.company_name || undefined,
        email: formData.email || undefined,
        phone: formData.phone || undefined,
        document: formData.document || undefined,
        partnership_type: formData.partnership_type as 'commercial' | 'technical' | 'strategic' | 'supplier',
        status: 'pending' as const,
        commission_rate: parseFloat(formData.commission_rate) || 0,
        contract_start_date: formData.contract_start_date || undefined,
        contract_end_date: formData.contract_end_date || undefined,
        address: formData.address || undefined,
        notes: formData.notes || undefined
      };
      
      // Criar o parceiro
      const partner = await createPartner.mutateAsync(partnerData);
      
      // Enviar email de convite
      try {
        await sendInvitationEmail(partner.id, partnerData);
        toast.success('Parceiro criado e convite enviado por email!');
      } catch (emailError: unknown) {
        console.error('Erro no envio do email:', emailError);
        toast.warning('Parceiro criado, mas falha no envio do email de convite. Tente reenviar manualmente.');
      }
      
      // Reset form
      setFormData({
        name: '',
        company_name: '',
        email: '',
        phone: '',
        document: '',
        partnership_type: '',
        commission_rate: '',
        contract_start_date: '',
        contract_end_date: '',
        address: '',
        notes: ''
      });
      
      onClose();
    } catch (error) {
      console.error('Erro ao criar parceiro:', error);
      toast.error('Erro ao criar parceiro');
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Novo Parceiro</DialogTitle>
          <DialogDescription>
            Cadastre um novo parceiro no sistema
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome do Parceiro *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Nome completo"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="company_name">Nome da Empresa</Label>
              <Input
                id="company_name"
                value={formData.company_name}
                onChange={(e) => handleInputChange('company_name', e.target.value)}
                placeholder="Razão social"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="email@exemplo.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Telefone</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                placeholder="(11) 99999-9999"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="document">CPF/CNPJ</Label>
              <Input
                id="document"
                value={formData.document}
                onChange={(e) => handleInputChange('document', e.target.value)}
                placeholder="000.000.000-00"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="partnership_type">Tipo de Parceria *</Label>
              <Select value={formData.partnership_type} onValueChange={(value) => handleInputChange('partnership_type', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="commercial">Comercial</SelectItem>
                  <SelectItem value="technical">Técnico</SelectItem>
                  <SelectItem value="strategic">Estratégico</SelectItem>
                  <SelectItem value="supplier">Fornecedor</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="commission_rate">Taxa de Comissão (%)</Label>
              <Input
                id="commission_rate"
                type="number"
                step="0.01"
                value={formData.commission_rate}
                onChange={(e) => handleInputChange('commission_rate', e.target.value)}
                placeholder="5.00"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contract_start_date">Início do Contrato</Label>
              <Input
                id="contract_start_date"
                type="date"
                value={formData.contract_start_date}
                onChange={(e) => handleInputChange('contract_start_date', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contract_end_date">Fim do Contrato</Label>
              <Input
                id="contract_end_date"
                type="date"
                value={formData.contract_end_date}
                onChange={(e) => handleInputChange('contract_end_date', e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Endereço</Label>
            <Input
              id="address"
              value={formData.address}
              onChange={(e) => handleInputChange('address', e.target.value)}
              placeholder="Endereço completo"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Observações</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              placeholder="Informações adicionais sobre o parceiro"
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={createPartner.isPending}
              className="mp-gradient-button"
            >
              {createPartner.isPending ? 'Criando...' : 'Criar Parceiro'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
