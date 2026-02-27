
import React from "react";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Input } from "@/core/ui/library/input";
import { DatePicker } from "@/core/ui/library/calendar";
import { Textarea } from "@/core/ui/library/textarea";
import { FileText } from "lucide-react";

export interface PaymentStepProps {
  data: unknown;
  onUpdate: (data: unknown) => void;
  config?: unknown;
}

export function GenericPaymentStep({ data, onUpdate, config }: PaymentStepProps) {
  const { payment: rawPayment } = data || {};
  const payment = rawPayment || {};

  const updatePayment = (field: string, value: unknown) => {
      onUpdate({ ...payment, [field]: value });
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
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label className="font-bold text-muted-foreground uppercase text-xs">Meio de Pagamento</Label>
                    <Select 
                        value={payment.method} 
                        onValueChange={(v) => updatePayment('method', v)}
                    >
                        <SelectTrigger className="border-2 border-primary/20 dark:border-primary/30 bg-background text-primary font-medium focus:ring-primary/40 focus:border-primary">
                            <SelectValue placeholder="Selecione..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Dinheiro">Dinheiro</SelectItem>
                            <SelectItem value="PIX">PIX</SelectItem>
                            <SelectItem value="Cartão de Crédito">Cartão de Crédito</SelectItem>
                            <SelectItem value="Cartão de Débito">Cartão de Débito</SelectItem>
                            <SelectItem value="Boleto">Boleto</SelectItem>
                            <SelectItem value="Transferência">Transferência</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-2">
                    <Label className="font-bold text-muted-foreground uppercase text-xs">Condição de Pagamento</Label>
                    <Select 
                        value={payment.terms} 
                        onValueChange={(v) => updatePayment('terms', v)}
                    >
                        <SelectTrigger className="border-2 border-primary/20 dark:border-primary/30 bg-background text-primary font-medium focus:ring-primary/40 focus:border-primary">
                            <SelectValue placeholder="Selecione..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="A vista">À Vista</SelectItem>
                            <SelectItem value="30 Dias">30 Dias</SelectItem>
                            <SelectItem value="30/60 Dias">30/60 Dias</SelectItem>
                            <SelectItem value="30/60/90 Dias">30/60/90 Dias</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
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
                        <span className="font-medium text-foreground truncate max-w-[120px]">Sua Empresa</span>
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
