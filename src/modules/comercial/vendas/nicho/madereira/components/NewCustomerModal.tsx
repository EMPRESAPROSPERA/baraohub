/**
 * NewCustomerModal
 * Separated, memoized component for creating new customers
 * Prevents re-renders when parent component changes
 */

import React, { useCallback, useEffect, useMemo, useReducer } from 'react';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/core/ui/library/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/core/ui/library/select';
import { Loader2, MapPin, UserPlus } from 'lucide-react';
import { type Customer, useCustomers } from '@/modules/comercial/crm/nicho/madereira/hooks/useCustomers';
import { toast } from '@/core/ui/hooks/useToast';

interface NewCustomerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCustomerCreated: (customerId: string) => void;
  onCustomerCreatedFull?: (customer: Customer) => void;
}

interface CustomerFormState {
  customer_type: 'PF' | 'PJ';
  name: string;
  document: string;
  phone: string;
  email: string;
  street_type: string;
  street_name: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  zip_code: string;
  block: string;
  lot: string;
  condominium: string;
  km: string;
  reference: string;
}

type CustomerFormAction =
  | { type: 'SET_FIELD'; field: keyof CustomerFormState; value: string }
  | { type: 'SET_CUSTOMER_TYPE'; value: 'PF' | 'PJ' }
  | { type: 'RESET' };

const initialState: CustomerFormState = {
  customer_type: 'PF',
  name: '',
  document: '',
  phone: '',
  email: '',
  street_type: '',
  street_name: '',
  number: '',
  complement: '',
  neighborhood: '',
  city: '',
  state: '',
  zip_code: '',
  block: '',
  lot: '',
  condominium: '',
  km: '',
  reference: '',
};

function formReducer(
  state: CustomerFormState,
  action: CustomerFormAction
): CustomerFormState {
  switch (action.type) {
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value };
    case 'SET_CUSTOMER_TYPE':
      return { ...state, customer_type: action.value };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

export const NewCustomerModal = React.memo(
  ({ open, onOpenChange, onCustomerCreated, onCustomerCreatedFull }: NewCustomerModalProps) => {
    const [formState, dispatch] = useReducer(formReducer, initialState);
    const { useCreateCustomer } = useCustomers();
    const createCustomerMutation = useCreateCustomer();

    // Garante formulário sempre limpo quando o modal fecha (criação ou cancelamento)
    useEffect(() => {
      if (!open) {
        dispatch({ type: 'RESET' });
      }
    }, [open]);

    // OPTIMIZATION: useCallback for all field handlers
    const handleFieldChange = useCallback(
      (field: keyof CustomerFormState, value: string) => {
        dispatch({ type: 'SET_FIELD', field, value });
      },
      []
    );

    const handleCustomerTypeChange = useCallback((value: 'PF' | 'PJ') => {
      dispatch({ type: 'SET_CUSTOMER_TYPE', value });
    }, []);

    const handleStateChange = useCallback((value: string) => {
      // Auto-uppercase and limit to 2 characters
      dispatch({
        type: 'SET_FIELD',
        field: 'state',
        value: value.toUpperCase().slice(0, 2),
      });
    }, []);

    const handleDocumentChange = useCallback((value: string) => {
      // Remove non-digits for storage
      dispatch({
        type: 'SET_FIELD',
        field: 'document',
        value: value.replace(/\D/g, ''),
      });
    }, []);

    const handleCreateCustomer = useCallback(async () => {
      try {
        if (!formState.name.trim()) {
          toast({
            title: 'Erro',
            description: 'Nome do cliente é obrigatório',
            variant: 'destructive',
          });
          return;
        }

        const result = await createCustomerMutation.mutateAsync({
          customer_type: formState.customer_type,
          name: formState.name,
          document: formState.document,
          phone: formState.phone,
          email: formState.email,
          street_type: formState.street_type,
          street_name: formState.street_name,
          number: formState.number,
          complement: formState.complement,
          neighborhood: formState.neighborhood,
          city: formState.city,
          state: formState.state,
          zip_code: formState.zip_code,
          block: formState.block,
          lot: formState.lot,
          condominium: formState.condominium,
          km: formState.km,
          reference: formState.reference,
        });

        const createdCustomer = result as Customer;
        toast({ title: 'Cliente criado com sucesso!' });
        onCustomerCreated(createdCustomer.id);
        onCustomerCreatedFull?.(createdCustomer);
        window.dispatchEvent(new CustomEvent('baraohub:customer-created', {
          detail: createdCustomer,
        }));
        dispatch({ type: 'RESET' });
        onOpenChange(false);
      } catch (error: unknown) {
        toast({
          title: 'Erro ao criar cliente',
          description: error.message || 'Erro desconhecido',
          variant: 'destructive',
        });
      }
    }, [formState, createCustomerMutation, onCustomerCreated, onCustomerCreatedFull, onOpenChange]);

    const documentLabel = useMemo(() => {
      return formState.customer_type === 'PJ' ? 'CNPJ' : 'CPF';
    }, [formState.customer_type]);

    const nameLabel = useMemo(() => {
      return formState.customer_type === 'PJ' ? 'Empresa' : 'Nome Completo';
    }, [formState.customer_type]);

    return (
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) {
            dispatch({ type: 'RESET' });
          }
          onOpenChange(next);
        }}
      >
        <DialogTrigger asChild>
          <Button
            variant="default"
            size="sm"
            className="h-8 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary text-[11px] font-bold uppercase tracking-wider gap-2 shadow-sm"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Novo Cliente
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              Adicionar Novo Cliente
            </DialogTitle>
            <DialogDescription>
              Preencha os dados para cadastrar um novo cliente
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Tipo de Cliente */}
            <div className="space-y-2">
              <Label htmlFor="customer_type">Tipo de Cliente</Label>
              <Select
                value={formState.customer_type}
                onValueChange={handleCustomerTypeChange}
              >
                <SelectTrigger id="customer_type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PF">Pessoa Física (PF)</SelectItem>
                  <SelectItem value="PJ">Pessoa Jurídica (PJ)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Nome */}
            <div className="space-y-2">
              <Label htmlFor="new_name">{nameLabel} *</Label>
              <Input
                id="new_name"
                value={formState.name}
                onChange={(e) => handleFieldChange('name', e.target.value)}
                placeholder={
                  formState.customer_type === 'PJ'
                    ? 'Nome da empresa'
                    : 'Nome completo'
                }
                required
              />
            </div>

            {/* Documento */}
            <div className="space-y-2">
              <Label htmlFor="new_document">{documentLabel}</Label>
              <Input
                id="new_document"
                value={formState.document}
                onChange={(e) => handleDocumentChange(e.target.value)}
                placeholder={
                  formState.customer_type === 'PJ'
                    ? '00.000.000/0000-00'
                    : '000.000.000-00'
                }
              />
            </div>

            {/* Telefone */}
            <div className="space-y-2">
              <Label htmlFor="new_phone">Telefone</Label>
              <Input
                id="new_phone"
                value={formState.phone}
                onChange={(e) => handleFieldChange('phone', e.target.value)}
                placeholder="(00) 00000-0000"
              />
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="new_email">Email</Label>
              <Input
                id="new_email"
                type="email"
                value={formState.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                placeholder="email@exemplo.com"
              />
            </div>

            {/* Seção de Endereço */}
            <div className="pt-4 border-t mt-4">
              <h3 className="text-sm font-semibold flex items-center gap-2 mb-4">
                <MapPin className="h-4 w-4" />
                Endereço
              </h3>

              <div className="grid grid-cols-2 gap-4">
                {/* Tipo de Logradouro */}
                <div className="space-y-2">
                  <Label htmlFor="new_street_type">Tipo</Label>
                  <Select
                    value={formState.street_type}
                    onValueChange={(value) =>
                      handleFieldChange('street_type', value)
                    }
                  >
                    <SelectTrigger id="new_street_type">
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Rua">Rua</SelectItem>
                      <SelectItem value="Avenida">Avenida</SelectItem>
                      <SelectItem value="Alameda">Alameda</SelectItem>
                      <SelectItem value="Travessa">Travessa</SelectItem>
                      <SelectItem value="Rodovia">Rodovia</SelectItem>
                      <SelectItem value="Estrada">Estrada</SelectItem>
                      <SelectItem value="Chácara">Chácara</SelectItem>
                      <SelectItem value="Fazenda">Fazenda</SelectItem>
                      <SelectItem value="Outro">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Nome do Logradouro */}
                <div className="space-y-2">
                  <Label htmlFor="new_street_name">Logradouro</Label>
                  <Input
                    id="new_street_name"
                    value={formState.street_name}
                    onChange={(e) =>
                      handleFieldChange('street_name', e.target.value)
                    }
                    placeholder="Nome da rua/avenida"
                  />
                </div>

                {/* Número */}
                <div className="space-y-2">
                  <Label htmlFor="new_number">Número</Label>
                  <Input
                    id="new_number"
                    value={formState.number}
                    onChange={(e) => handleFieldChange('number', e.target.value)}
                    placeholder="Nº"
                  />
                </div>

                {/* Complemento */}
                <div className="space-y-2">
                  <Label htmlFor="new_complement">Complemento</Label>
                  <Input
                    id="new_complement"
                    value={formState.complement}
                    onChange={(e) =>
                      handleFieldChange('complement', e.target.value)
                    }
                    placeholder="Apto, Sala, etc."
                  />
                </div>

                {/* Bairro */}
                <div className="space-y-2">
                  <Label htmlFor="new_neighborhood">Bairro</Label>
                  <Input
                    id="new_neighborhood"
                    value={formState.neighborhood}
                    onChange={(e) =>
                      handleFieldChange('neighborhood', e.target.value)
                    }
                    placeholder="Bairro"
                  />
                </div>

                {/* Cidade */}
                <div className="space-y-2">
                  <Label htmlFor="new_city">Cidade</Label>
                  <Input
                    id="new_city"
                    value={formState.city}
                    onChange={(e) => handleFieldChange('city', e.target.value)}
                    placeholder="Cidade"
                  />
                </div>

                {/* Estado */}
                <div className="space-y-2">
                  <Label htmlFor="new_state">Estado</Label>
                  <Input
                    id="new_state"
                    value={formState.state}
                    onChange={(e) => handleStateChange(e.target.value)}
                    placeholder="UF"
                    maxLength={2}
                  />
                </div>

                {/* CEP */}
                <div className="space-y-2">
                  <Label htmlFor="new_zip_code">CEP</Label>
                  <Input
                    id="new_zip_code"
                    value={formState.zip_code}
                    onChange={(e) =>
                      handleFieldChange('zip_code', e.target.value)
                    }
                    placeholder="00000-000"
                  />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                dispatch({ type: 'RESET' });
                onOpenChange(false);
              }}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleCreateCustomer}
              disabled={createCustomerMutation.isPending || !formState.name.trim()}
            >
              {createCustomerMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              Criar Cliente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
);

NewCustomerModal.displayName = 'NewCustomerModal';
