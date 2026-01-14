import React, { useState, useMemo } from "react";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent } from "@/core/ui/library/card";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/core/ui/library/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/core/ui/library/dialog";
import { Check, ChevronsUpDown, User, Search, Edit2, MapPin, Phone, Mail, Save, UserPlus, Loader2 } from "lucide-react";
import { cn } from "@/core/ui/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { toast } from "@/core/ui/hooks/useToast";
import { formatCPF, formatCNPJ } from "@/core/utils/formatUtils";

interface Customer {
  id: string;
  name: string;
  document: string;
  phone: string;
  email: string;
  street_type?: string;
  street_name?: string;
  number?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zip_code?: string;
}

interface WoodQuotationCustomerStepProps {
  selectedCustomerId: string;
  onSelectCustomer: (customerId: string) => void;
  userCompany: string;
}

export function WoodQuotationCustomerStep({ selectedCustomerId, onSelectCustomer, userCompany }: WoodQuotationCustomerStepProps) {
  const queryClient = useQueryClient();
  const [openCombobox, setOpenCombobox] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  // Fetch Customers
  const { data: customers = [] } = useQuery({
    queryKey: ["customers", userCompany],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.CLIENTES)
        .select("*")
        .eq('hub_company_id', userCompany)
        .order("name");
      if (error) throw error;
      return data as Customer[];
    },
    enabled: !!userCompany,
  });

  const selectedCustomer = useMemo(() => 
    customers.find(c => c.id === selectedCustomerId), 
    [customers, selectedCustomerId]
  );

  const updateCustomerMutation = useMutation({
    mutationFn: async (updatedData: Partial<Customer>) => {
      if (!selectedCustomerId) throw new Error("No customer selected");
      
      const { error } = await supabase
        .from(TABLES.CLIENTES)
        .update(updatedData)
        .eq('id', selectedCustomerId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      setIsEditOpen(false);
      toast({ title: "Cliente atualizado com sucesso!" });
    },
    onError: (error) => {
        toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
    }
  });

  const handleSaveEdit = () => {
    if (!editingCustomer) return;
    updateCustomerMutation.mutate({
        name: editingCustomer.name,
        phone: editingCustomer.phone,
        email: editingCustomer.email,
        document: editingCustomer.document,
        street_type: editingCustomer.street_type,
        street_name: editingCustomer.street_name,
        number: editingCustomer.number,
        neighborhood: editingCustomer.neighborhood,
        city: editingCustomer.city
    });
  };

  const getAddressString = (c: Customer) => {
      const parts = [];
      if (c.street_name) parts.push(`${c.street_type || ''} ${c.street_name}`);
      if (c.number) parts.push(c.number);
      if (c.neighborhood) parts.push(c.neighborhood);
      if (c.city) parts.push(c.city);
      return parts.join(', ') || "Endereço não cadastrado";
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto py-4">
      
      {/* Search Selection */}
      <div className="flex flex-col gap-2">
        <Label className="text-base font-semibold">Buscar Cliente</Label>
        <Popover open={openCombobox} onOpenChange={setOpenCombobox}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={openCombobox}
              className="w-full justify-between h-12 text-base px-4 shadow-sm border-muted-foreground/20 hover:border-primary/50 hover:bg-accent/50 transition-colors group"
            >
              {selectedCustomer ? (
                 <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-primary group-hover:text-primary-foreground" />
                    <span className="font-medium group-hover:text-foreground">{selectedCustomer.name}</span>
                    {selectedCustomer.document && (
                      <span className="text-muted-foreground text-sm ml-2 group-hover:text-foreground/70">
                        ({formatCPF(selectedCustomer.document) || formatCNPJ(selectedCustomer.document) || selectedCustomer.document})
                      </span>
                    )}
                 </div>
              ) : (
                <span className="text-muted-foreground flex items-center gap-2 group-hover:text-foreground">
                    <Search className="h-4 w-4" />
                    Selecione um cliente...
                </span>
              )}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50 group-hover:opacity-100" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[600px] p-0" align="start">
            <Command>
              <CommandInput placeholder="Buscar por nome, CPF/CNPJ..." />
              <CommandEmpty className="py-6 text-center text-sm text-muted-foreground">
                Cliente não encontrado.
              </CommandEmpty>
              <CommandGroup className="max-h-[300px] overflow-y-auto">
                {customers.map((customer) => (
                  <CommandItem
                    key={customer.id}
                    value={customer.name + ' ' + customer.document}
                    onSelect={() => {
                      onSelectCustomer(customer.id);
                      setOpenCombobox(false);
                    }}
                    className="flex flex-col items-start gap-1 py-3 px-4 cursor-pointer aria-selected:bg-primary/5 group"
                  >
                    <div className="flex items-center w-full justify-between">
                         <span className="font-medium text-base group-hover:text-primary transition-colors">{customer.name}</span>
                         {selectedCustomerId === customer.id && <Check className="h-4 w-4 text-primary" />}
                    </div>
                    {customer.document && (
                      <span className="text-xs text-muted-foreground font-mono group-hover:text-primary transition-colors">
                        {formatCPF(customer.document) || formatCNPJ(customer.document) || customer.document}
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground line-clamp-1 group-hover:text-foreground transition-colors">{getAddressString(customer)}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      {/* Selected Customer Card with Inline Edit */}
      {selectedCustomer && (
          <Card className="border-l-4 border-l-primary shadow-sm animate-in fade-in slide-in-from-top-2 duration-300">
              <CardContent className="pt-6">
                <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <User className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold leading-none">{selectedCustomer.name}</h3>
                            <p className="text-sm text-muted-foreground mt-1 font-mono">
                                {formatCPF(selectedCustomer.document) || formatCNPJ(selectedCustomer.document) || selectedCustomer.document || "Sem documento"}
                            </p>
                        </div>
                    </div>
                    <Button 
                        variant="outline" 
                        size="sm" 
                        className="gap-2 border-slate-300 dark:border-primary/20 text-slate-600 hover:text-white hover:bg-primary active:bg-primary-gradient active:scale-95 transition-all duration-200 shadow-sm font-medium group"
                        onClick={() => {
                            setEditingCustomer(selectedCustomer);
                            setIsEditOpen(true);
                        }}
                    >
                        <Edit2 className="h-3.5 w-3.5 text-slate-400 group-hover:text-white transition-colors" />
                        Editar Dados
                    </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 bg-muted/30 p-4 rounded-lg">
                    <div className="flex items-start gap-3">
                        <Phone className="h-4 w-4 text-muted-foreground mt-0.5" />
                        <div>
                            <span className="text-xs font-semibold text-muted-foreground block uppercase">Telefone</span>
                            <span className="text-sm font-medium">{selectedCustomer.phone || "Não informado"}</span>
                        </div>
                    </div>
                    <div className="flex items-start gap-3">
                        <Mail className="h-4 w-4 text-muted-foreground mt-0.5" />
                        <div>
                            <span className="text-xs font-semibold text-muted-foreground block uppercase">Email</span>
                            <span className="text-sm font-medium">{selectedCustomer.email || "Não informado"}</span>
                        </div>
                    </div>
                     <div className="flex items-start gap-3 col-span-1 md:col-span-2">
                        <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                        <div>
                            <span className="text-xs font-semibold text-muted-foreground block uppercase">Endereço</span>
                            <span className="text-sm font-medium">{getAddressString(selectedCustomer)}</span>
                        </div>
                    </div>
                </div>
              </CardContent>
          </Card>
      )}

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-2xl">
            <DialogHeader>
                <DialogTitle>Editar Cliente: {selectedCustomer?.name}</DialogTitle>
            </DialogHeader>
            
            {editingCustomer && (
                <div className="grid gap-4 py-4">
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Telefone</Label>
                            <Input 
                                value={editingCustomer.phone || ''}
                                onChange={(e) => setEditingCustomer({...editingCustomer, phone: e.target.value})}
                            />
                        </div>
                        <div className="space-y-2">
                             <Label>Email</Label>
                             <Input 
                                 value={editingCustomer.email || ''}
                                 onChange={(e) => setEditingCustomer({...editingCustomer, email: e.target.value})}
                             />
                        </div>
                     </div>
                     
                     <div className="space-y-2">
                         <Label>Endereço (Rua/Av)</Label>
                         <div className="flex gap-2">
                             <Input 
                                className="w-24"
                                placeholder="Tipo"
                                value={editingCustomer.street_type || ''}
                                onChange={(e) => setEditingCustomer({...editingCustomer, street_type: e.target.value})}
                             />
                             <Input 
                                className="flex-1"
                                placeholder="Logradouro"
                                value={editingCustomer.street_name || ''}
                                onChange={(e) => setEditingCustomer({...editingCustomer, street_name: e.target.value})}
                             />
                              <Input 
                                className="w-24"
                                placeholder="Nº"
                                value={editingCustomer.number || ''}
                                onChange={(e) => setEditingCustomer({...editingCustomer, number: e.target.value})}
                             />
                         </div>
                     </div>

                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Bairro</Label>
                            <Input 
                                value={editingCustomer.neighborhood || ''}
                                onChange={(e) => setEditingCustomer({...editingCustomer, neighborhood: e.target.value})}
                            />
                        </div>
                        <div className="space-y-2">
                             <Label>Cidade</Label>
                             <Input 
                                 value={editingCustomer.city || ''}
                                 onChange={(e) => setEditingCustomer({...editingCustomer, city: e.target.value})}
                             />
                        </div>
                     </div>
                </div>
            )}

            <DialogFooter>
                <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancelar</Button>
                <Button onClick={handleSaveEdit} disabled={updateCustomerMutation.isPending}>
                    {updateCustomerMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Salvar Alterações
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
