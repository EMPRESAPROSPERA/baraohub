import React, { useEffect, useState } from "react";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Input } from "@/core/ui/library/input";
import { Textarea } from "@/core/ui/library/textarea";
import { FileText, User } from "lucide-react";
import { PaymentTermsSelect } from "@/modules/financeiro/_base/components/PaymentTermsSelect";
import { supabase } from "@/integrations/supabase/client";

export interface PaymentStepProps {
  data: unknown;
  onUpdate: (data: unknown) => void;
  config?: unknown;
}

export function GenericPaymentStep({ data, onUpdate, config }: PaymentStepProps) {
  const { payment: rawPayment } = data || {};
  const payment = rawPayment || {};
  const [sellerName, setSellerName] = useState<string>(data.seller_name || 'Carregando...');

  useEffect(() => {
    async function fetchSeller() {
        if (data.seller_name) {
            setSellerName(data.seller_name);
            return;
        }

        // Se não tem seller_name (ex: novo orçamento), busca o nome do usuário atual
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
            const { data: profile } = await supabase
                .from('vw_core_profiles')
                .select('first_name, last_name')
                .eq('user_id', user.id)
                .single();
            
            if (profile) {
                const name = `${profile.first_name || ''} ${profile.last_name || ''}`.trim();
                setSellerName(name || 'Vendedor');
                // Opcional: atualizar o estado pai se necessário
                // onUpdate({ ...data, seller_name: name });
            } else {
                setSellerName('Vendedor');
            }
        }
    }
    fetchSeller();
  }, [data.seller_name]);

  const updatePayment = (field: string, value: unknown) => {
      onUpdate({ ...payment, [field]: value });
  };

  const updatePaymentFields = (patch: Record<string, unknown>) => {
      onUpdate({ ...payment, ...patch });
  };
  
  // Helper for safe date formatting
  const formatDate = (dateString: string) => {
      if (!dateString) return '';
      return dateString; // Input type="date" expects YYYY-MM-DD
  };

  const calculateTotal = () => {
      const subtotal = (data.items || []).reduce((acc: number, item: unknown) => acc + (item.total || 0), 0);
      const discount = payment.discount || 0;
      return Math.max(0, subtotal - discount);
  };

  const subtotal = (data.items || []).reduce((acc: number, item: unknown) => acc + (item.total || 0), 0);
  const total = calculateTotal();

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 py-4 h-full">
        <div className="md:col-span-8 flex flex-col gap-6">
            <div className="w-full">
                <PaymentTermsSelect 
                    companyId={(data as any).hub_company_id}
                    value={payment.terms || ""}
                    onValueChange={(v) => updatePaymentFields({ terms: v })}
                    methodId={payment.method || ""}
                    onMethodChange={(v) => updatePaymentFields({ method: v, terms: '', terms_label: '' })}
                    onRuleChange={(rule) => {
                        // Persist the label so the PDF can show it without resolving UUID
                        updatePaymentFields({ terms: rule.id, terms_label: rule.display_name || rule.name });
                    }}
                />
            </div>

            <div className="space-y-2">
                <Label className="font-bold text-muted-foreground uppercase text-xs">Desconto (R$)</Label>
                <div className="relative">
                    <span className="absolute left-3 top-2.5 text-muted-foreground font-bold">R$</span>
                    <Input 
                        type="number"
                        className="pl-9 font-bold h-10 border-input focus-visible:border-primary/40"
                        value={payment.discount || 0}
                        onChange={(e) => updatePayment('discount', Number(e.target.value))}
                    />
                </div>
            </div>

            <div className="space-y-2 flex-1 flex flex-col">
                <Label className="font-bold text-muted-foreground uppercase text-xs">Observações Gerais</Label>
                <Textarea 
                    className="flex-1 resize-none min-h-[120px]"
                    value={payment.notes || ''}
                    onChange={(e) => updatePayment('notes', e.target.value)}
                    placeholder="Ex: Entrega somente no período da manhã..."
                />
            </div>
        </div>

        <div className="md:col-span-4 h-full">
            <div className="bg-muted/10 border rounded-lg p-5 h-full flex flex-col shadow-sm">
                <div className="flex items-center gap-2 border-b pb-3 mb-4 text-muted-foreground">
                    <FileText className="h-4 w-4" />
                    <h3 className="font-bold uppercase text-xs tracking-wider">Resumo do Orçamento</h3>
                </div>
                
                <div className="space-y-3 flex-1">
                    <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Nº Orçamento:</span>
                        <span className="font-mono font-bold bg-background px-1.5 rounded">{data.budget_number || '---'}</span>
                    </div>
                    
                    <div className="flex justify-between items-center text-xs">
                        <span className="text-muted-foreground">Validade:</span>
                        <input 
                            type="date" 
                            className="bg-background border rounded px-2 py-1 h-7 w-32 text-xs focus:outline-none focus:border-primary/50 transition-colors"
                            value={formatDate(data.valid_date)}
                            readOnly // Assuming valid_date is managed in parent/header
                        />
                    </div>
                    
                    <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Vendedor:</span>
                        <span className="font-medium text-foreground truncate max-w-[120px]">{sellerName}</span>
                    </div>
                    
                    <div className="border-t border-dashed my-2 opacity-50" />
                    
                    <div className="flex justify-between text-xs group">
                        <span className="text-muted-foreground">Cliente:</span>
                        <span className="font-medium text-foreground text-right truncate max-w-[120px]" title={data.customer?.name}>
                            {data.customer?.name || 'Não Selecionado'}
                        </span>
                    </div>
                    
                    <div className="flex justify-between items-center text-xs gap-2">
                        <span className="text-muted-foreground">Entrega:</span>
                         <input 
                            type="date" 
                            className="bg-background border rounded px-2 py-1 h-7 w-32 text-xs focus:outline-none focus:border-primary/50 transition-colors"
                            value={formatDate(data.delivery_date)}
                            readOnly
                        />
                    </div>
                    
                    <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Qtd. Itens:</span>
                        <span className="font-medium text-foreground">{(data.items || []).length} itens</span>
                    </div>

                    <div className="border-t border-dashed my-2 opacity-50" />
                    
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Subtotal:</span>
                        <span className="font-medium">R$ {subtotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                    </div>
                </div>

                <div className="mt-auto pt-4 border-t bg-background/50 -mx-5 -mb-5 p-5 rounded-b-lg">
                    <div className="flex flex-col gap-1 items-end">
                        <span className="text-xs uppercase font-bold text-muted-foreground">Total Final</span>
                        <span className="text-2xl font-bold text-primary">
                            R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
}
