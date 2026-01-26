import React, { useState, useMemo } from "react";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/core/ui/library/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger, DialogDescription } from "@/core/ui/library/dialog";
import { Check, ChevronsUpDown, User, Search, Edit2, MapPin, Phone, Mail, Save, UserPlus, Loader2, Settings2 } from "lucide-react";
import { cn } from "@/core/ui/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { toast } from "@/core/ui/hooks/useToast";
import { formatCPF, formatCNPJ } from "@/core/utils/formatUtils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Switch } from "@/core/ui/library/switch";
import { MessageSquare } from "lucide-react";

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
  complement?: string;
  block?: string;
  lot?: string;
  condominium?: string;
  km?: string;
  reference?: string;
  phone_secondary?: string;
  phone_type?: string;
  phone_whatsapp?: boolean;
  phone_secondary_type?: string;
  phone_secondary_whatsapp?: boolean;
}

interface WoodQuotationCustomerStepProps {
  selectedCustomerId: string;
  onSelectCustomer: (customerId: string) => void;
  userCompany: string;
}

export function WoodQuotationCustomerStep({ selectedCustomerId, onSelectCustomer, userCompany }: WoodQuotationCustomerStepProps) {
  const queryClient = useQueryClient();
  const [openCombobox, setOpenCombobox] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  // Search Filters State
  const [searchFilters, setSearchFilters] = useState({
    name: '',
    document: '',
    contact: '',
    id: ''
  });

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState<Partial<Customer>>({
    name: '',
    document: '',
    phone: '',
    email: '',
    phone_type: 'mobile',
    phone_whatsapp: true
  });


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

  const filteredCustomers = useMemo(() => {
     return customers.filter(customer => {
        const matchesName = !searchFilters.name || customer.name.toLowerCase().includes(searchFilters.name.toLowerCase());
        
        // Normalize document for search (remove punctuation if needed, but simple string match is often enough if user types raw)
        const doc = customer.document || '';
        const matchesDoc = !searchFilters.document || doc.includes(searchFilters.document) || doc.replace(/\D/g, '').includes(searchFilters.document.replace(/\D/g, ''));
        
        const matchesId = !searchFilters.id || customer.id.includes(searchFilters.id);
        
        const contactSearch = searchFilters.contact.toLowerCase();
        const matchesContact = !searchFilters.contact || 
            (customer.phone && customer.phone.toLowerCase().includes(contactSearch)) ||
            (customer.email && customer.email.toLowerCase().includes(contactSearch));

        return matchesName && matchesDoc && matchesId && matchesContact;
     });
  }, [customers, searchFilters]);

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
      setIsEditing(false);
      toast({ title: "Cliente atualizado com sucesso!" });
    },
    onError: (error) => {
        toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
    }
  });

  const createCustomerMutation = useMutation({
    mutationFn: async (customerData: Partial<Customer>) => {
      const { data, error } = await supabase
        .from(TABLES.CLIENTES)
        .insert([{ ...customerData, hub_company_id: userCompany }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (newCustomer) => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      onSelectCustomer(newCustomer.id);
      setIsCreateModalOpen(false);
      setNewCustomer({
        name: '',
        document: '',
        phone: '',
        email: '',
        phone_type: 'mobile',
        phone_whatsapp: true
      });
      toast({ title: "Cliente criado com sucesso!" });
    },
    onError: (error) => {
      toast({ title: "Erro ao criar cliente", description: error.message, variant: "destructive" });
    }
  });


  const getAddressString = (c: Customer) => {
    const parts = [];
    if (c.street_name) parts.push(`${c.street_type || ''} ${c.street_name}`.trim());
    if (c.number) parts.push(`nº ${c.number}`);
    if (c.complement) parts.push(c.complement);
    if (c.neighborhood) parts.push(c.neighborhood);
    if (c.city) parts.push(c.city + (c.state ? ` - ${c.state}` : ''));
    if (c.zip_code) parts.push(`CEP: ${c.zip_code}`);
    
    // Additional details for Madereira context
    const extras = [];
    if (c.block) extras.push(`Quadra: ${c.block}`);
    if (c.lot) extras.push(`Lote: ${c.lot}`);
    if (c.condominium) extras.push(`Cond: ${c.condominium}`);
    if (c.km) extras.push(`km ${c.km}`);
    
    let base = parts.join(', ') || "Endereço não cadastrado";
    if (extras.length > 0) base += ` (${extras.join(', ')})`;
    if (c.reference) base += ` [Ref: ${c.reference}]`;
    
    return base;
  };

  const customerDocument = selectedCustomer?.document ? (formatCPF(selectedCustomer.document) || formatCNPJ(selectedCustomer.document) || selectedCustomer.document) : null;
  const customerPhone = selectedCustomer?.phone;
  const customerEmail = selectedCustomer?.email;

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
        city: editingCustomer.city,
        state: editingCustomer.state,
        zip_code: editingCustomer.zip_code,
        complement: editingCustomer.complement,
        block: editingCustomer.block,
        lot: editingCustomer.lot,
        condominium: editingCustomer.condominium,
        km: editingCustomer.km,
        reference: editingCustomer.reference,
        phone_secondary: editingCustomer.phone_secondary,
        phone_type: editingCustomer.phone_type,
        phone_whatsapp: editingCustomer.phone_whatsapp,
        phone_secondary_type: editingCustomer.phone_secondary_type,
        phone_secondary_whatsapp: editingCustomer.phone_secondary_whatsapp
    });
  };

  return (
    <div className="w-full h-full flex flex-col gap-4 animate-in fade-in duration-500 overflow-hidden">
      
      {/* Header & Search Bar - Fixed Height Section */}
      <Card className="shrink-0 bg-background border shadow-xs rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
             <div className="flex items-center gap-3">
                <div className="h-9 w-9 bg-primary/10 rounded-lg flex items-center justify-center border border-primary/20">
                     <User className="h-4.5 w-4.5 text-primary" />
                </div>
                <div className="flex flex-col">
                    <h2 className="text-lg font-bold tracking-tight text-foreground leading-none">
                        Gerenciamento de Clientes
                    </h2>
                    <p className="text-[10px] text-muted-foreground mt-1">Selecione o cliente para o orçamento.</p>
                </div>
             </div>
              <div className="flex items-center gap-2">
                <div className="bg-muted text-muted-foreground px-2 py-0.5 rounded-full text-[10px] font-medium border">
                    {filteredCustomers.length} clientes encontrados
                </div>
                <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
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
                    <DialogContent className="sm:max-w-[500px]">
                        <DialogHeader>
                            <DialogTitle>Cadastrar Novo Cliente</DialogTitle>
                            <DialogDescription>
                                Preencha as informações básicas para cadastrar o cliente no sistema.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="name" title="Nome do Cliente" className="text-right text-xs">Nome</Label>
                                <Input
                                    id="name"
                                    className="col-span-3 h-8 text-xs"
                                    value={newCustomer.name}
                                    onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="document" title="CPF ou CNPJ (apenas números)" className="text-right text-xs">Documento</Label>
                                <Input
                                    id="document"
                                    className="col-span-3 h-8 text-xs"
                                    value={newCustomer.document}
                                    onChange={(e) => setNewCustomer({ ...newCustomer, document: e.target.value.replace(/\D/g, '') })}
                                    placeholder="CPF ou CNPJ"
                                />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="phone" title="Telefone com DDD" className="text-right text-xs">Telefone</Label>
                                <div className="col-span-3 flex gap-2">
                                    <Input
                                        id="phone"
                                        className="flex-1 h-8 text-xs"
                                        value={newCustomer.phone}
                                        onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                                        placeholder="(00) 00000-0000"
                                    />
                                    <div className="flex items-center gap-2 px-2 border rounded-md h-8 bg-muted/30">
                                        <MessageSquare className="h-3 w-3 text-muted-foreground" />
                                        <Switch 
                                            checked={newCustomer.phone_whatsapp}
                                            onCheckedChange={(checked) => setNewCustomer({ ...newCustomer, phone_whatsapp: checked })}
                                            className="scale-75"
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="email" title="E-mail de contato" className="text-right text-xs">E-mail</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    className="col-span-3 h-8 text-xs"
                                    value={newCustomer.email}
                                    onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                                    placeholder="email@exemplo.com"
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="ghost" size="sm" onClick={() => setIsCreateModalOpen(false)}>Cancelar</Button>
                            <Button 
                                variant="default" 
                                size="sm" 
                                className="bg-primary hover:bg-primary/90"
                                onClick={() => createCustomerMutation.mutate(newCustomer)}
                                disabled={createCustomerMutation.isPending || !newCustomer.name}
                            >
                                {createCustomerMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                                Salvar Cliente
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
              </div>
          </div>

          {/* Search Filters Row */}
          <div className="grid grid-cols-12 gap-2">
              <div className="col-span-4">
                  <div className="relative group">
                      <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                      <Input 
                          className="h-8 pl-8 bg-muted/30 border-transparent focus:bg-background focus:border-primary/50 transition-all text-xs" 
                          placeholder="Buscar por nome..." 
                          value={searchFilters.name}
                          onChange={(e) => setSearchFilters({...searchFilters, name: e.target.value})}
                      />
                  </div>
              </div>
              <div className="col-span-3">
                   <Input 
                      className="h-8 bg-muted/30 border-transparent focus:bg-background focus:border-primary/50 transition-all text-xs"
                      placeholder="CPF ou CNPJ" 
                      value={searchFilters.document}
                      onChange={(e) => setSearchFilters({...searchFilters, document: e.target.value})}
                  />
              </div>
              <div className="col-span-2">
                   <Input 
                      className="h-8 bg-muted/30 border-transparent focus:bg-background focus:border-primary/50 transition-all font-mono text-[10px]"
                      placeholder="ID" 
                      value={searchFilters.id}
                      onChange={(e) => setSearchFilters({...searchFilters, id: e.target.value})}
                  />
              </div>
              <div className="col-span-3">
                   <Input 
                      className="h-8 bg-muted/30 border-transparent focus:bg-background focus:border-primary/50 transition-all text-xs"
                      placeholder="Email ou Telefone" 
                      value={searchFilters.contact}
                      onChange={(e) => setSearchFilters({...searchFilters, contact: e.target.value})}
                  />
              </div>
          </div>
      </Card>

      {/* Main Content Flex Container - Supports slide animation */}
      <div className={cn("flex-1 min-h-0 flex overflow-hidden relative", selectedCustomer ? "gap-4" : "")}>
        
        {/* LEFT COLUMN: DETAILS (Sliding Area) */}
        <div 
          className={cn(
            "transition-all duration-500 ease-in-out flex flex-col min-w-0",
            selectedCustomer 
              ? "flex-[2] opacity-100 translate-x-0" 
              : "flex-[0.0001] opacity-0 -translate-x-10 pointer-events-none"
          )}
        >
          <Card className={cn(
            "bg-background border shadow-sm rounded-xl overflow-hidden flex flex-col h-full relative transition-colors duration-500",
            (selectedCustomer && isEditing) && "bg-blue-50/40 dark:bg-blue-950/40 border-blue-200 dark:border-blue-500/30 shadow-lg ring-1 ring-blue-500/10"
          )}>
          {selectedCustomer ? (
            <div className="flex flex-col h-full animate-in fade-in duration-300">
                      <div className="shrink-0 p-3 border-b bg-gradient-to-r from-muted/20 to-transparent">
                           <div className="flex justify-between items-center">
                                <div className="flex items-center gap-3">
                                     {isEditing ? (
                                         <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-500/20 border border-blue-200 dark:border-blue-500/40 flex items-center justify-center">
                                             <Edit2 className="h-5 w-5 text-blue-600 dark:text-blue-400 animate-pulse" />
                                         </div>
                                     ) : (
                                        <div className="h-10 w-10 rounded-lg bg-white dark:bg-muted border shadow-sm flex items-center justify-center">
                                            <span className="text-lg font-bold text-primary">
                                                 {selectedCustomer.name.substring(0,2).toUpperCase()}
                                            </span>
                                        </div>
                                     )}
                                    <div className="space-y-0.5 min-w-0 flex-1">
                                        {isEditing ? (
                                            <Input
                                                className="h-7 text-base font-bold bg-white dark:bg-black/40 border-2 border-border/20 focus-visible:border-blue-600 focus-visible:ring-0 px-2 transition-all"
                                                value={editingCustomer?.name || ''}
                                                onChange={(e) => setEditingCustomer(prev => prev ? {...prev, name: e.target.value} : null)}
                                                autoFocus
                                            />
                                        ) : (
                                            <>
                                                <h1 className="text-lg font-bold tracking-tight text-foreground truncate">{selectedCustomer.name}</h1>
                                                <div className="flex items-center gap-2">
                                                    <span className="flex items-center gap-1 text-[10px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded border border-muted-foreground/10">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                                                        Ativo
                                                    </span>
                                                    <span className="text-[10px] font-mono text-muted-foreground/70">
                                                        ID: {selectedCustomer.id.slice(0, 8)}
                                                    </span>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {isEditing ? (
                                        <>
                                            <Button 
                                                variant="ghost"
                                                size="sm"
                                                className="h-8 text-xs !text-muted-foreground hover:!bg-blue-500/10 hover:!text-blue-600 dark:!text-muted-foreground dark:hover:!text-blue-600"
                                                onClick={() => setIsEditing(false)}
                                            >
                                                Cancelar
                                            </Button>
                                            <Button 
                                                variant="default"
                                                size="sm"
                                                className="h-8 text-xs !bg-gradient-to-r !from-blue-600 !to-emerald-500 hover:!from-blue-700 hover:!to-emerald-600 text-white gap-2 shadow-sm border-0"
                                                onClick={handleSaveEdit}
                                                disabled={updateCustomerMutation.isPending}
                                            >
                                                {updateCustomerMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                                                Salvar
                                            </Button>
                                        </>
                                    ) : (
                                        <Button 
                                            variant="outline"
                                            size="sm"
                                            className="gap-2 h-8 text-xs shadow-sm border-muted-foreground/20 hover:bg-primary/5 hover:text-primary hover:border-primary/30 transition-all font-semibold"
                                            onClick={() => {
                                                setEditingCustomer(selectedCustomer);
                                                setIsEditing(true);
                                            }}
                                        >
                                            <Edit2 className="h-3.5 w-3.5" />
                                            Editar
                                        </Button>
                                    )}
                                </div>
                           </div>
                      </div>

                     {/* Details Content - SCROLL SYNCED WITH LIST */}
                     <div className="flex-1 p-3 overflow-hidden">
                          <div className="h-full overflow-y-auto pr-2 flex flex-col gap-3
                            [&::-webkit-scrollbar]:w-1.5 
                            [&::-webkit-scrollbar-track]:bg-transparent 
                            [&::-webkit-scrollbar-thumb]:bg-muted-foreground/10 
                            [&::-webkit-scrollbar-thumb]:rounded-full 
                            hover:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/20
                            transition-colors">
                               {/* Identification */}
                               <div className="space-y-3">
                                   <h3 className="text-[10px] font-bold text-muted-foreground flex items-center gap-1.5 uppercase tracking-widest">
                                       <User className="h-3.5 w-3.5" /> Identificação
                                   </h3>
                                   <div className={cn(
                                       "p-3 rounded-lg border border-border/50 transition-colors",
                                       (selectedCustomer && isEditing) 
                                        ? "bg-white dark:bg-blue-500/5 border-blue-200 dark:border-blue-500/30 shadow-sm" 
                                        : "bg-muted/10 dark:bg-muted/5"
                                   )}>
                                       <label className="text-[10px] text-muted-foreground block mb-0.5">Documento (CPF/CNPJ)</label>
                                       {isEditing ? (
                                           <Input 
                                               className="h-8 font-mono text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-border/20 rounded-md bg-black/5 dark:bg-black/40 transition-all"
                                               value={editingCustomer?.document || ''}
                                               onChange={(e) => setEditingCustomer(prev => prev ? {...prev, document: e.target.value} : null)}
                                           />
                                       ) : (
                                           <div className="font-mono text-sm font-semibold">
                                               {customerDocument || "—"}
                                           </div>
                                       )}
                                   </div>
                               </div>
                              
                               <div className="space-y-3">
                                   <h3 className="text-[10px] font-bold text-muted-foreground flex items-center gap-1.5 uppercase tracking-widest">
                                       <Phone className="h-3.5 w-3.5" /> Contato
                                   </h3>
                                   <div className={cn(
                                       "p-3 rounded-lg border border-border/50 flex flex-col gap-3 transition-colors",
                                       (selectedCustomer && isEditing) 
                                        ? "bg-white dark:bg-blue-500/5 border-blue-200 dark:border-blue-500/30 shadow-sm" 
                                        : "bg-muted/10 dark:bg-muted/5"
                                   )}>
                                       {/* Layout: Phones on Left, Email on Right */}
                                       <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                           {/* Phones Stack */}
                                           <div className="space-y-4">
                                               {/* Primary Phone */}
                                               <div className="space-y-1">
                                                   <label className="text-[10px] text-muted-foreground block mb-0.5 uppercase tracking-wider">Telefone Principal</label>
                                                   {isEditing ? (
                                                       <div className="flex gap-2">
                                                           <Select 
                                                               value={editingCustomer?.phone_type || 'mobile'} 
                                                               onValueChange={(v) => setEditingCustomer(prev => prev ? {...prev, phone_type: v} : null)}
                                                           >
                                                                <SelectTrigger className="w-[82px] h-8 text-xs border-2 !border-transparent focus:!border-blue-600 dark:focus:!border-blue-600 data-[state=open]:!border-blue-600 dark:data-[state=open]:!border-blue-600 !text-blue-600 dark:!text-white data-[state=open]:dark:!text-blue-600 dark:!bg-slate-900/50 focus:ring-0 transition-all px-2 font-semibold">
                                                                    <SelectValue />
                                                                </SelectTrigger>
                                                                <SelectContent className="dark:bg-slate-900 dark:border-slate-800">
                                                                    <SelectItem value="mobile" className="!text-slate-800 dark:!text-slate-200 focus:!from-blue-600 focus:!to-blue-700 focus:!text-white focus:shadow-none transition-none outline-none ring-0">Celular</SelectItem>
                                                                    <SelectItem value="landline" className="!text-slate-800 dark:!text-slate-200 focus:!from-blue-600 focus:!to-blue-700 focus:!text-white focus:shadow-none transition-none outline-none ring-0">Fixo</SelectItem>
                                                                </SelectContent>
                                                           </Select>
                                                            <Input 
                                                               className="h-8 text-xs font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-border/20 rounded-md bg-black/5 dark:!bg-slate-900/40 transition-all flex-1 min-w-[140px]"
                                                               value={editingCustomer?.phone || ''}
                                                               onChange={(e) => {
                                                                   const val = e.target.value.replace(/\D/g, '').substring(0, 11);
                                                                   let formatted = val;
                                                                   if (val.length > 2) formatted = `(${val.substring(0, 2)}) ${val.substring(2)}`;
                                                                   if (val.length > 7) formatted = `(${val.substring(0, 2)}) ${val.substring(2, 7)}-${val.substring(7)}`;
                                                                   setEditingCustomer(prev => prev ? {...prev, phone: formatted} : null);
                                                               }}
                                                               placeholder="(00) 00000-0000"
                                                           />
                                                           <div className="flex items-center gap-1 px-1 bg-muted/20 dark:!bg-slate-900/30 rounded-md border-2 border-border/20">
                                                               {editingCustomer?.phone_type === 'mobile' && (
                                                                   <>
                                                                       <MessageSquare className={cn("h-3 w-3", editingCustomer?.phone_whatsapp ? "text-blue-600" : "text-muted-foreground/30")} />
                                                                       <Switch 
                                                                           checked={editingCustomer?.phone_whatsapp} 
                                                                           onCheckedChange={(v) => setEditingCustomer(prev => prev ? {...prev, phone_whatsapp: v} : null)}
                                                                           className="scale-75 data-[state=checked]:!from-blue-600 data-[state=checked]:!to-blue-700"
                                                                       />
                                                                   </>
                                                               )}
                                                           </div>
                                                       </div>
                                                   ) : (
                                                       <div className="flex items-center gap-2">
                                                           <div className="text-xs font-semibold">{selectedCustomer?.phone || "—"}</div>
                                                           {selectedCustomer?.phone_type === 'mobile' && selectedCustomer?.phone_whatsapp && (
                                                               <div className="flex items-center gap-1 px-1.5 py-0.5 bg-green-500/10 text-green-600 rounded text-[9px] font-bold uppercase">
                                                                   <MessageSquare className="h-3 w-3" /> Whats
                                                               </div>
                                                           )}
                                                           {selectedCustomer?.phone_type === 'landline' && (
                                                               <div className="text-[9px] text-muted-foreground px-1.5 py-0.5 bg-muted rounded font-bold uppercase">Fixo</div>
                                                           )}
                                                       </div>
                                                   )}
                                               </div>

                                               {/* Secondary Phone */}
                                               <div className="space-y-1">
                                                   <label className="text-[10px] text-muted-foreground block mb-0.5 uppercase tracking-wider">Telefone Secundário</label>
                                                   {isEditing ? (
                                                       <div className="flex gap-2">
                                                           <Select 
                                                               value={editingCustomer?.phone_secondary_type || 'mobile'} 
                                                               onValueChange={(v) => setEditingCustomer(prev => prev ? {...prev, phone_secondary_type: v} : null)}
                                                           >
                                                                <SelectTrigger className="w-[82px] h-8 text-xs border-2 !border-transparent focus:!border-blue-600 dark:focus:!border-blue-600 data-[state=open]:!border-blue-600 dark:data-[state=open]:!border-blue-600 !text-blue-600 dark:!text-white data-[state=open]:dark:!text-blue-600 dark:!bg-slate-900/50 focus:ring-0 transition-all px-2 font-semibold">
                                                                    <SelectValue />
                                                                </SelectTrigger>
                                                                <SelectContent className="dark:bg-slate-900 dark:border-slate-800">
                                                                    <SelectItem value="mobile" className="!text-slate-800 dark:!text-slate-200 focus:!from-blue-600 focus:!to-blue-700 focus:!text-white focus:shadow-none transition-none outline-none ring-0">Celular</SelectItem>
                                                                    <SelectItem value="landline" className="!text-slate-800 dark:!text-slate-200 focus:!from-blue-600 focus:!to-blue-700 focus:!text-white focus:shadow-none transition-none outline-none ring-0">Fixo</SelectItem>
                                                                </SelectContent>
                                                            </Select>
                                                            <Input 
                                                                className="h-8 text-xs font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-border/20 rounded-md bg-black/5 dark:!bg-slate-900/40 transition-all flex-1 min-w-[140px]"
                                                                value={editingCustomer?.phone_secondary || ''}
                                                                onChange={(e) => {
                                                                    const val = e.target.value.replace(/\D/g, '').substring(0, 11);
                                                                    let formatted = val;
                                                                    if (val.length > 2) formatted = `(${val.substring(0, 2)}) ${val.substring(2)}`;
                                                                    if (val.length > 7) formatted = `(${val.substring(0, 2)}) ${val.substring(2, 7)}-${val.substring(7)}`;
                                                                    setEditingCustomer(prev => prev ? {...prev, phone_secondary: formatted} : null);
                                                                }}
                                                                placeholder="(00) 00000-0000"
                                                            />
                                                            <div className="flex items-center gap-1 px-1 bg-muted/20 dark:!bg-slate-900/30 rounded-md border-2 border-border/20">
                                                               {editingCustomer?.phone_secondary_type === 'mobile' && (
                                                                   <>
                                                                       <MessageSquare className={cn("h-3 w-3", editingCustomer?.phone_secondary_whatsapp ? "text-blue-600" : "text-muted-foreground/30")} />
                                                                       <Switch 
                                                                           checked={editingCustomer?.phone_secondary_whatsapp} 
                                                                           onCheckedChange={(v) => setEditingCustomer(prev => prev ? {...prev, phone_secondary_whatsapp: v} : null)}
                                                                           className="scale-75 data-[state=checked]:!from-blue-600 data-[state=checked]:!to-blue-700"
                                                                       />
                                                                   </>
                                                               )}
                                                           </div>
                                                       </div>
                                                   ) : (
                                                       <div className="flex items-center gap-2">
                                                           <div className="text-xs font-semibold">{selectedCustomer?.phone_secondary || "—"}</div>
                                                           {selectedCustomer?.phone_secondary_type === 'mobile' && selectedCustomer?.phone_secondary_whatsapp && (
                                                               <div className="flex items-center gap-1 px-1.5 py-0.5 bg-green-500/10 text-green-600 rounded text-[9px] font-bold uppercase">
                                                                   <MessageSquare className="h-3 w-3" /> Whats
                                                               </div>
                                                           )}
                                                            {selectedCustomer?.phone_secondary_type === 'landline' && (
                                                               <div className="text-[9px] text-muted-foreground px-1.5 py-0.5 bg-muted rounded font-bold uppercase">Fixo</div>
                                                           )}
                                                       </div>
                                                   )}
                                               </div>
                                           </div>

                                           {/* Email Side */}
                                           <div className="space-y-1">
                                               <label className="text-[10px] text-muted-foreground block mb-0.5 uppercase tracking-wider">E-mail de Contato</label>
                                               {isEditing ? (
                                                   <Input 
                                                       className="h-8 text-xs font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-border/20 rounded-md bg-black/5 dark:bg-black/40 truncate transition-all w-full"
                                                       value={editingCustomer?.email || ''}
                                                       onChange={(e) => setEditingCustomer(prev => prev ? {...prev, email: e.target.value} : null)}
                                                       placeholder="contato@exemplo.com"
                                                   />
                                               ) : (
                                                   <div className="text-xs font-semibold truncate flex items-center gap-2" title={selectedCustomer?.email}>
                                                       {selectedCustomer?.email || "—"}
                                                       {selectedCustomer?.email && <Mail className="h-3 w-3 text-muted-foreground/50" />}
                                                   </div>
                                               )}
                                           </div>
                                       </div>
                                   </div>
                               </div>

                               <div className="col-span-1 md:col-span-2 space-y-3">
                                   <h3 className="text-[10px] font-bold text-muted-foreground flex items-center gap-1.5 uppercase tracking-widest">
                                       <MapPin className="h-3.5 w-3.5" /> Endereço
                                   </h3>
                                   <div className={cn(
                                       "p-3 rounded-lg border border-border/50 flex flex-col gap-3 transition-colors",
                                       (selectedCustomer && isEditing) 
                                        ? "bg-white dark:bg-blue-500/5 border-blue-200 dark:border-blue-500/30 shadow-sm" 
                                        : "bg-muted/10 dark:bg-muted/5"
                                   )}>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            <div className="space-y-1">
                                                <label className="text-[10px] text-muted-foreground block mb-0.5">Rua/Logradouro</label>
                                                {isEditing ? (
                                                    <Input 
                                                        className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-border/20 rounded-md bg-black/5 dark:bg-black/40 transition-all"
                                                        value={editingCustomer?.street_name || ''}
                                                        onChange={(e) => setEditingCustomer(prev => prev ? {...prev, street_name: e.target.value} : null)}
                                                    />
                                                ) : (
                                                    <div className="font-semibold text-sm leading-tight italic">
                                                        {getAddressString(selectedCustomer)}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-1">
                                                    <label className="text-[10px] text-muted-foreground block mb-0.5">Número</label>
                                                    {isEditing ? (
                                                        <Input 
                                                            className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-border/20 rounded-md bg-black/5 dark:bg-black/40 transition-all"
                                                            value={editingCustomer?.number || ''}
                                                            onChange={(e) => setEditingCustomer(prev => prev ? {...prev, number: e.target.value} : null)}
                                                        />
                                                    ) : (
                                                        <div className="text-xs">{selectedCustomer.number || "—"}</div>
                                                    )}
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[10px] text-muted-foreground block mb-0.5">Bairro</label>
                                                    {isEditing ? (
                                                        <Input 
                                                            className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-border/20 rounded-md bg-black/5 dark:bg-black/40 transition-all"
                                                            value={editingCustomer?.neighborhood || ''}
                                                            onChange={(e) => setEditingCustomer(prev => prev ? {...prev, neighborhood: e.target.value} : null)}
                                                        />
                                                    ) : (
                                                        <div className="text-xs">{selectedCustomer.neighborhood || "—"}</div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-border/30">
                                            <div className="space-y-1">
                                                 <label className="text-[10px] text-muted-foreground block mb-0.5">Cidade</label>
                                                 {isEditing ? (
                                                     <Input 
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-border/20 rounded-md bg-black/5 dark:bg-black/40 transition-all"
                                                         value={editingCustomer?.city || ''}
                                                         onChange={(e) => setEditingCustomer(prev => prev ? {...prev, city: e.target.value} : null)}
                                                     />
                                                  ) : (
                                                      <div className="text-xs">{selectedCustomer.city || "—"}</div>
                                                  )}
                                             </div>
                                             <div className="space-y-1">
                                                 <label className="text-[10px] text-muted-foreground block mb-0.5">UF (Estado)</label>
                                                 {isEditing ? (
                                                     <Input 
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-border/20 rounded-md bg-black/5 dark:bg-black/40 transition-all"
                                                         value={editingCustomer?.state || ''}
                                                         onChange={(e) => setEditingCustomer(prev => prev ? {...prev, state: e.target.value} : null)}
                                                         maxLength={2}
                                                     />
                                                 ) : (
                                                     <div className="text-xs uppercase">{selectedCustomer.state || "—"}</div>
                                                 )}
                                            </div>
                                            <div className="space-y-1">
                                                 <label className="text-[10px] text-muted-foreground block mb-0.5">CEP</label>
                                                 {isEditing ? (
                                                     <Input 
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-border/20 rounded-md bg-black/5 dark:bg-black/40 transition-all"
                                                         value={editingCustomer?.zip_code || ''}
                                                         onChange={(e) => setEditingCustomer(prev => prev ? {...prev, zip_code: e.target.value} : null)}
                                                     />
                                                 ) : (
                                                     <div className="text-xs">{selectedCustomer.zip_code || "—"}</div>
                                                 )}
                                            </div>
                                        </div>

                                        {/* New Details Section (Madereira Context) */}
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 border-t border-border/30">
                                            <div className="space-y-1">
                                                 <label className="text-[10px] text-muted-foreground block mb-0.5">Complemento</label>
                                                 {isEditing ? (
                                                     <Input 
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-border/20 rounded-md bg-black/5 dark:bg-black/40 transition-all"
                                                         value={editingCustomer?.complement || ''}
                                                         onChange={(e) => setEditingCustomer(prev => prev ? {...prev, complement: e.target.value} : null)}
                                                     />
                                                 ) : (
                                                     <div className="text-xs">{selectedCustomer.complement || "—"}</div>
                                                 )}
                                            </div>
                                            <div className="space-y-1">
                                                 <label className="text-[10px] text-muted-foreground block mb-0.5">Quadra</label>
                                                 {isEditing ? (
                                                     <Input 
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-border/20 rounded-md bg-black/5 dark:bg-black/40 transition-all"
                                                         value={editingCustomer?.block || ''}
                                                         onChange={(e) => setEditingCustomer(prev => prev ? {...prev, block: e.target.value} : null)}
                                                     />
                                                 ) : (
                                                     <div className="text-xs">{selectedCustomer.block || "—"}</div>
                                                 )}
                                            </div>
                                            <div className="space-y-1">
                                                 <label className="text-[10px] text-muted-foreground block mb-0.5">Lote</label>
                                                 {isEditing ? (
                                                     <Input 
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-border/20 rounded-md bg-black/5 dark:bg-black/40 transition-all"
                                                         value={editingCustomer?.lot || ''}
                                                         onChange={(e) => setEditingCustomer(prev => prev ? {...prev, lot: e.target.value} : null)}
                                                     />
                                                 ) : (
                                                     <div className="text-xs">{selectedCustomer.lot || "—"}</div>
                                                 )}
                                            </div>
                                            <div className="space-y-1">
                                                 <label className="text-[10px] text-muted-foreground block mb-0.5">Km</label>
                                                 {isEditing ? (
                                                     <Input 
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-border/20 rounded-md bg-black/5 dark:bg-black/40 transition-all"
                                                         value={editingCustomer?.km || ''}
                                                         onChange={(e) => setEditingCustomer(prev => prev ? {...prev, km: e.target.value} : null)}
                                                     />
                                                 ) : (
                                                     <div className="text-xs">{selectedCustomer.km || "—"}</div>
                                                 )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border/30">
                                            <div className="space-y-1">
                                                 <label className="text-[10px] text-muted-foreground block mb-0.5">Condomínio</label>
                                                 {isEditing ? (
                                                     <Input 
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-border/20 rounded-md bg-black/5 dark:bg-black/40 transition-all"
                                                         value={editingCustomer?.condominium || ''}
                                                         onChange={(e) => setEditingCustomer(prev => prev ? {...prev, condominium: e.target.value} : null)}
                                                     />
                                                 ) : (
                                                     <div className="text-xs">{selectedCustomer.condominium || "—"}</div>
                                                 )}
                                            </div>
                                            <div className="space-y-1">
                                                 <label className="text-[10px] text-muted-foreground block mb-0.5">Referência</label>
                                                 {isEditing ? (
                                                     <Input 
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-border/20 rounded-md bg-black/5 dark:bg-black/40 transition-all"
                                                         value={editingCustomer?.reference || ''}
                                                         onChange={(e) => setEditingCustomer(prev => prev ? {...prev, reference: e.target.value} : null)}
                                                     />
                                                 ) : (
                                                     <div className="text-xs">{selectedCustomer.reference || "—"}</div>
                                                 )}
                                            </div>
                                        </div>
                                   </div>
                               </div>
                          </div>
                     </div>
                </div>
          ) : null}
          </Card>
        </div>

      {/* RIGHT COLUMN: LIST (The Expanding Area) */}
      <div className={cn(
        "transition-all duration-500 ease-in-out flex flex-col min-w-0",
        selectedCustomer ? "flex-1" : "flex-[1.5]"
      )}>
        <Card className="bg-background border shadow-sm rounded-xl overflow-hidden flex flex-col h-full">
             <div className="shrink-0 p-3 bg-muted/20 border-b flex justify-between items-center px-4">
                 <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                     Lista de Clientes
                 </span>
                 <Settings2 className="h-3 w-3 text-muted-foreground/40" />
             </div>
             
             <div className="flex-1 overflow-y-auto px-2 py-3 
                [&::-webkit-scrollbar]:w-1.5 
                [&::-webkit-scrollbar-track]:bg-transparent 
                [&::-webkit-scrollbar-thumb]:bg-muted-foreground/10 
                [&::-webkit-scrollbar-thumb]:rounded-full 
                hover:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/20
                transition-colors">
                 {filteredCustomers.length === 0 ? (
                     <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3">
                         <Search className="h-10 w-10 opacity-10" />
                         <span className="text-xs font-medium opacity-50">Nenhum resultado</span>
                     </div>
                 ) : (
                     <div className="flex flex-col gap-1">
                         {filteredCustomers.map(customer => (
                             <button
                                key={customer.id}
                                onClick={() => onSelectCustomer(selectedCustomerId === customer.id ? "" : customer.id)}
                                className={cn(
                                    "w-full flex items-center text-left px-4 py-3 rounded-lg border transition-all duration-200 group relative",
                                    selectedCustomerId === customer.id 
                                        ? "bg-primary/5 border-primary ring-1 ring-primary/20 shadow-sm z-10" 
                                        : "bg-transparent border-transparent hover:bg-muted/50 hover:border-border/40"
                                )}
                             >
                                 <div className={cn(
                                     "h-9 w-9 shrink-0 rounded-full flex items-center justify-center font-bold text-xs transition-colors mr-3 border",
                                     selectedCustomerId === customer.id 
                                        ? "bg-primary text-primary-foreground border-primary" 
                                        : "bg-white dark:bg-muted text-muted-foreground border-border group-hover:border-primary/30"
                                 )}>
                                     {customer.name.substring(0, 2).toUpperCase()}
                                 </div>
                                  <div className="flex-1 min-w-0 flex items-center justify-between">
                                       <div className="flex flex-col min-w-0">
                                            <span className={cn(
                                                "font-semibold text-sm truncate transition-colors", 
                                                selectedCustomerId === customer.id ? "text-primary" : "text-foreground/80 group-hover:text-foreground"
                                            )}>
                                                {customer.name}
                                            </span>
                                            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                                                <span className="font-mono opacity-70">ID: {customer.id.slice(0, 8)}</span>
                                            </div>
                                       </div>

                                       {/* Aditional columns only when no customer is selected (Full width mode) */}
                                       {!selectedCustomer && (
                                           <div className="hidden lg:flex items-center gap-6 text-xs text-muted-foreground">
                                               <div className="w-32 truncate">
                                                   <span className="font-mono text-[10px] opacity-50 block uppercase">Documento</span>
                                                   <span className="text-foreground/70 font-medium whitespace-nowrap">
                                                       {customer.document 
                                                          ? (formatCPF(customer.document) || formatCNPJ(customer.document) || customer.document) 
                                                          : "—"}
                                                   </span>
                                               </div>
                                               <div className="w-28 truncate">
                                                   <span className="font-mono text-[10px] opacity-50 block uppercase">Telefone</span>
                                                   <span className="text-foreground/70 font-medium whitespace-nowrap">{customer.phone || "—"}</span>
                                               </div>
                                               <div className="w-48 truncate">
                                                   <span className="font-mono text-[10px] opacity-50 block uppercase">Email</span>
                                                   <span className="text-foreground/70 font-medium truncate italic" title={customer.email}>{customer.email || "—"}</span>
                                               </div>
                                               <div className="w-32 truncate">
                                                   <span className="font-mono text-[10px] opacity-50 block uppercase">Cidade</span>
                                                   <span className="text-foreground/70 font-medium truncate">{customer.city || "—"}</span>
                                               </div>
                                           </div>
                                       )}

                                       {selectedCustomerId === customer.id && (
                                            <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0 animate-pulse ml-4" />
                                       )}
                                  </div>
                             </button>
                         ))}
                     </div>
                 )}
             </div>
        </Card>

      </div>

      {/* NO EXTERNAL EDIT DIALOG - LOGIC IS NOW INLINE */}
    </div>
  </div>
  );
}
