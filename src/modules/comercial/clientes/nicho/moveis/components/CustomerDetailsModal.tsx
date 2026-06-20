// @ts-nocheck
/**
 * CustomerDetailsModal — Móveis
 * Modal único com dois modos: 'view' (somente leitura) e 'edit' (formulário).
 * Reutiliza useUpdateCustomer do hook compartilhado (mesma view sanitizada vw_mod_crm_customers).
 */
import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/core/ui/library/select';
import { Badge } from '@/core/ui/library/badge';
import { Loader2, Pencil, Save, X, MapPin, Mail, Phone, User, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { useCustomers, type Customer } from '@/modules/comercial/crm/nicho/madereira/hooks/useCustomers';

export type CustomerDetailsMode = 'view' | 'edit';

interface CustomerDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: Customer | null;
  initialMode?: CustomerDetailsMode;
  companyId?: string;
}

const Field: React.FC<{ label: string; value?: string | null; icon?: React.ReactNode }> = ({
  label,
  value,
  icon,
}) => (
  <div className="flex flex-col gap-0.5">
    <span className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</span>
    <span className="text-sm flex items-center gap-1.5">
      {icon}
      {value || <span className="text-muted-foreground">—</span>}
    </span>
  </div>
);

export const CustomerDetailsModal: React.FC<CustomerDetailsModalProps> = ({
  open,
  onOpenChange,
  customer,
  initialMode = 'view',
  companyId,
}) => {
  const [mode, setMode] = useState<CustomerDetailsMode>(initialMode);
  const [form, setForm] = useState<Partial<Customer>>({});
  const queryClient = useQueryClient();

  const { useUpdateCustomer } = useCustomers(companyId);
  const updateMutation = useUpdateCustomer(customer?.id || '');

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setForm(customer ? { ...customer } : {});
    }
  }, [open, customer, initialMode]);

  if (!customer) return null;

  const setField = <K extends keyof Customer>(key: K, value: Customer[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    try {
      await updateMutation.mutateAsync(form);
      toast.success('Cliente atualizado');
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setMode('view');
      onOpenChange(false);
    } catch (err: any) {
      toast.error(`Erro ao atualizar: ${err?.message || 'desconhecido'}`);
    }
  };

  const handleCancel = () => {
    if (mode === 'edit') {
      setForm({ ...customer });
      setMode('view');
    } else {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            {mode === 'edit' ? 'Editar Cliente' : 'Detalhes do Cliente'}
            <Badge variant="outline" className="ml-2 text-[10px]">
              {(form.customer_type ?? customer.customer_type) === 'PJ' ? 'PJ' : 'PF'}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            {mode === 'edit'
              ? 'Atualize os dados do cliente. Os campos serão salvos na base do Barão dos Móveis.'
              : 'Visualização completa dos dados cadastrais.'}
          </DialogDescription>
        </DialogHeader>

        {mode === 'view' ? (
          <div className="space-y-5">
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Nome / Razão Social" value={customer.name} />
              <Field label="Documento" value={customer.document} icon={<FileText className="h-3.5 w-3.5 text-muted-foreground" />} />
              <Field label="Telefone" value={customer.phone} icon={<Phone className="h-3.5 w-3.5 text-muted-foreground" />} />
              <Field label="Telefone 2" value={customer.phone_secondary} icon={<Phone className="h-3.5 w-3.5 text-muted-foreground" />} />
              <Field label="E-mail" value={customer.email} icon={<Mail className="h-3.5 w-3.5 text-muted-foreground" />} />
              <Field label="CEP" value={customer.zip_code} />
            </section>
            <section className="border-t pt-4">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> Endereço
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Logradouro" value={[customer.street_type, customer.street_name].filter(Boolean).join(' ')} />
                <Field label="Número" value={customer.number} />
                <Field label="Complemento" value={customer.complement} />
                <Field label="Bairro" value={customer.neighborhood} />
                <Field label="Cidade" value={customer.city} />
                <Field label="UF" value={customer.state} />
                <Field label="Referência" value={customer.reference} />
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-5">
            <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Tipo</Label>
                <Select
                  value={(form.customer_type as string) || 'PF'}
                  onValueChange={(v) => setField('customer_type', v as 'PF' | 'PJ')}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PF">Pessoa Física</SelectItem>
                    <SelectItem value="PJ">Pessoa Jurídica</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Nome / Razão Social</Label>
                <Input value={form.name || ''} onChange={(e) => setField('name', e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Documento</Label>
                <Input value={form.document || ''} onChange={(e) => setField('document', e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Telefone</Label>
                <Input value={form.phone || ''} onChange={(e) => setField('phone', e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Telefone 2</Label>
                <Input value={form.phone_secondary || ''} onChange={(e) => setField('phone_secondary', e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">E-mail</Label>
                <Input type="email" value={form.email || ''} onChange={(e) => setField('email', e.target.value)} />
              </div>
            </section>

            <section className="border-t pt-4">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> Endereço
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">CEP</Label>
                  <Input value={form.zip_code || ''} onChange={(e) => setField('zip_code', e.target.value)} />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label className="text-xs">Tipo Logradouro</Label>
                  <Input value={form.street_type || ''} onChange={(e) => setField('street_type', e.target.value)} placeholder="Rua, Av, Trav..." />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label className="text-xs">Logradouro</Label>
                  <Input value={form.street_name || ''} onChange={(e) => setField('street_name', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Número</Label>
                  <Input value={form.number || ''} onChange={(e) => setField('number', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Complemento</Label>
                  <Input value={form.complement || ''} onChange={(e) => setField('complement', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Bairro</Label>
                  <Input value={form.neighborhood || ''} onChange={(e) => setField('neighborhood', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Cidade</Label>
                  <Input value={form.city || ''} onChange={(e) => setField('city', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">UF</Label>
                  <Input value={form.state || ''} maxLength={2} onChange={(e) => setField('state', e.target.value.toUpperCase())} />
                </div>
                <div className="space-y-1.5 md:col-span-3">
                  <Label className="text-xs">Referência</Label>
                  <Input value={form.reference || ''} onChange={(e) => setField('reference', e.target.value)} />
                </div>
              </div>
            </section>
          </div>
        )}

        <DialogFooter className="gap-2">
          {mode === 'view' ? (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Fechar
              </Button>
              <Button onClick={() => setMode('edit')} className="gap-2">
                <Pencil className="h-4 w-4" /> Editar
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={handleCancel} className="gap-2">
                <X className="h-4 w-4" /> Cancelar
              </Button>
              <Button onClick={handleSave} disabled={updateMutation.isPending} className="gap-2">
                {updateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Salvar
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CustomerDetailsModal;
