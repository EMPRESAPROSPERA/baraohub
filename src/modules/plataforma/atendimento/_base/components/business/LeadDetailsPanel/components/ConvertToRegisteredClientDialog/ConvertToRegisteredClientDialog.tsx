/**
 * ConvertToRegisteredClientDialog
 * Dialog para converter um cliente de atendimento em cliente cadastrado
 */

import React, { useState } from 'react';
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
import { Building2, Loader2, User, UserPlus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/core/ui/hooks/useToast';
import styles from './ConvertToRegisteredClientDialog.module.css';

interface ConvertToRegisteredClientDialogProps {
  isOpen: boolean;
  onClose: () => void;
  atendimentoClientId: string;
  atendimentoClientData: {
    name: string;
    email?: string | null;
    document?: string | null;
    phone: string;
  };
  onSuccess?: (registeredClientId: string) => void;
}

export const ConvertToRegisteredClientDialog: React.FC<ConvertToRegisteredClientDialogProps> = ({
  isOpen,
  onClose,
  atendimentoClientId,
  atendimentoClientData,
  onSuccess,
}) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    name: atendimentoClientData.name || '',
    email: atendimentoClientData.email || '',
    phone: atendimentoClientData.phone || '',
    document: atendimentoClientData.document || '',
    client_type: 'PF' as 'PF' | 'PJ',
    notes: '',
  });

  const handleChange = (field: string, value: unknown) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleConvert = async () => {
    try {
      setIsLoading(true);

      // 1. Criar cliente cadastrado
      const { data: newClient, error: createError } = await supabase
        .from('vw_mod_crm_customers')
        .insert({
          name: formData.name,
          email: formData.email || null,
          phone: formData.phone || null,
          document: formData.document || null,
          client_type: formData.client_type,
          notes: formData.notes || null,
          status: 'active',
        })
        .select()
        .single();

      if (createError) throw createError;

      // 2. Atualizar cliente de atendimento com referência
      const { error: updateError } = await supabase
        .from('mod_comercial_atendimento_clients')
        .update({
          registered_client_id: newClient.id,
          is_registered: true,
        })
        .eq('id', atendimentoClientId);

      if (updateError) throw updateError;

      toast.success('Cliente convertido com sucesso!');
      onSuccess?.(newClient.id);
      onClose();
    } catch (error: unknown) {
      console.error('Erro ao converter cliente:', error);
      toast.error(error.message || 'Erro ao converter cliente');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <UserPlus className="h-6 w-6 text-green-600" />
            Converter para Cliente Cadastrado
          </DialogTitle>
          <DialogDescription>
            Transforme este contato de atendimento em um cliente permanente no sistema.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Tipo de Cliente */}
          <div className="space-y-2">
            <Label htmlFor="client_type">Tipo de Cliente *</Label>
            <Select
              value={formData.client_type}
              onValueChange={(value) => handleChange('client_type', value)}
            >
              <SelectTrigger id="client_type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PF">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Pessoa Física (PF)
                  </div>
                </SelectItem>
                <SelectItem value="PJ">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    Pessoa Jurídica (PJ)
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Nome */}
          <div className="space-y-2">
            <Label htmlFor="name">
              {formData.client_type === 'PF' ? 'Nome Completo' : 'Razão Social'} *
            </Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder={formData.client_type === 'PF' ? 'João da Silva' : 'Empresa LTDA'}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Documento */}
            <div className="space-y-2">
              <Label htmlFor="document">
                {formData.client_type === 'PF' ? 'CPF' : 'CNPJ'}
              </Label>
              <Input
                id="document"
                value={formData.document}
                onChange={(e) => handleChange('document', e.target.value)}
                placeholder={formData.client_type === 'PF' ? '000.000.000-00' : '00.000.000/0000-00'}
              />
            </div>

            {/* Telefone */}
            <div className="space-y-2">
              <Label htmlFor="phone">Telefone *</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                placeholder="(00) 00000-0000"
                required
              />
            </div>
          </div>

          {/* Email */}
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="email@exemplo.com"
            />
          </div>

          {/* Observações */}
          <div className="space-y-2">
            <Label htmlFor="notes">Observações</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              placeholder="Adicione informações adicionais sobre o cliente..."
              rows={3}
            />
          </div>

          {/* Aviso */}
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <p className="text-sm text-blue-900 dark:text-blue-100">
              <strong>ℹ️ O que acontece ao converter:</strong>
            </p>
            <ul className="text-sm text-blue-800 dark:text-blue-200 mt-2 space-y-1 list-disc list-inside">
              <li>Um novo registro será criado na tabela de clientes permanentes</li>
              <li>O histórico de atendimento será mantido e vinculado ao cliente</li>
              <li>Você poderá gerenciar este cliente na seção "Clientes"</li>
            </ul>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleConvert}
            disabled={isLoading || !formData.name || !formData.phone}
            className="bg-green-600 hover:bg-green-700"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Convertendo...
              </>
            ) : (
              <>
                <UserPlus className="mr-2 h-4 w-4" />
                Converter Cliente
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

