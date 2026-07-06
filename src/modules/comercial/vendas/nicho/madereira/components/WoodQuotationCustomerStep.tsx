import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/core/ui/library/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Building2, Check, ChevronsUpDown, Edit2, Loader2, Mail, MapPin, Phone, Save, Search, Settings2, User, UserPlus } from "lucide-react";
import { DynamicAttributeManager } from '@/modules/comercial/_base/components/DynamicAttributeManager';
import { EntityRelationSelector } from '@/modules/comercial/_base/components/EntityRelationSelector';
import type { ContactAttribute } from '@/modules/comercial/_base/types/Contact';
import { cn } from "@/core/ui/utils";
import { useQueryClient } from "@tanstack/react-query";
import { type Customer, useCustomers } from "@/modules/comercial/crm/nicho/madereira/hooks/useCustomers";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/core/ui/hooks/useToast";
import { formatCNPJ, formatCPF } from "@/core/utils/formatUtils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Switch } from "@/core/ui/library/switch";
import { MessageSquare } from "lucide-react";
import { NewCustomerModal } from "./NewCustomerModal";

interface WoodQuotationCustomerStepProps {
  selectedCustomerId: string;
  onSelectCustomer: (customerId: string) => void;
  userCompany: string;
}

const looksLikeCep = (value?: string | null): boolean => {
  if (!value) return false;
  const digits = value.replace(/\D/g, '');
  return digits.length === 8 && /^\d{5}-?\d{3}$/.test(value.trim());
};

const normalizeCustomerContact = (customer: Customer): Customer => {
  if (!looksLikeCep(customer.phone)) return customer;

  return {
    ...customer,
    zip_code: customer.zip_code || customer.phone,
    phone: null,
  };
};

export function WoodQuotationCustomerStep({ selectedCustomerId, onSelectCustomer, userCompany }: WoodQuotationCustomerStepProps) {
  const queryClient = useQueryClient();
  const [openCombobox, setOpenCombobox] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  // Cliente "hidratado" buscado diretamente da view vw_mod_crm_customers,
  // garantindo TODOS os campos de endereço, independente do cache da lista.
  const [hydratedCustomer, setHydratedCustomer] = useState<Customer | null>(null);
  const addressBlockRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [addressHighlight, setAddressHighlight] = useState(false);
  // Quando true, recolhe Identificação/Contato e amplia o bloco de Endereço,
  // garantindo visibilidade mesmo em modais compactos (ex.: Móveis).
  const [addressExpanded, setAddressExpanded] = useState(false);

  // Rolagem determinística: usa o container rolável real (ref) e calcula
  // a posição do bloco relativa a ele, respeitando o scroll máximo.
  const scrollToAddress = useCallback(() => {
    const el = addressBlockRef.current;
    if (!el) return;
    const container = scrollContainerRef.current;
    const offset = 8;

    if (container) {
      const containerRect = container.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const desired = container.scrollTop + (elRect.top - containerRect.top) - offset;
      const max = Math.max(0, container.scrollHeight - container.clientHeight);
      const top = Math.min(Math.max(0, desired), max);
      if (typeof container.scrollTo === 'function') {
        container.scrollTo({ top, behavior: 'smooth' });
      } else {
        container.scrollTop = top;
      }
    } else if (typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Destaque visual temporário para confirmar a rota ao usuário.
    setAddressHighlight(true);
    window.setTimeout(() => setAddressHighlight(false), 1600);

    if (isEditing) {
      requestAnimationFrame(() => {
        el.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
      });
    }
  }, [isEditing]);

  // Toggle do botão "Ver endereço": amplia (recolhe os outros blocos) e rola até o endereço.
  const toggleAddress = useCallback(() => {
    setAddressExpanded((prev) => {
      const next = !prev;
      if (next) {
        // Após o React aplicar o colapso dos outros blocos, calcula o scroll.
        requestAnimationFrame(() => {
          requestAnimationFrame(() => scrollToAddress());
        });
      }
      return next;
    });
  }, [scrollToAddress]);

  // Quando entra em modo edição, rola até o bloco de endereço UMA VEZ.
  // IMPORTANTE: NÃO depender de `editingCustomer` — isso causaria re-foco a cada
  // tecla digitada, jogando o cursor de volta para o primeiro input (Rua/Logradouro).
  useEffect(() => {
    if (isEditing) {
      const id = window.setTimeout(() => scrollToAddress(), 50);
      return () => window.clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing]);

  // OPTIMIZATION: Debounce state for search filters
  const [searchFilters, setSearchFilters] = useState({
    name: '',
    document: '',
    contact: '',
    id: ''
  });

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);



  // Fetch Customers
  const { data: customers = [] } = useCustomers(userCompany);

  const listCustomer = useMemo(() =>
    customers.find(c => c.id === selectedCustomerId),
    [customers, selectedCustomerId]
  );

  // Hidrata o cliente selecionado direto da view para garantir TODOS os campos
  // de endereço, mesmo que a lista em cache esteja resumida ou desatualizada.
  useEffect(() => {
    let cancelled = false;
    if (!selectedCustomerId) {
      setHydratedCustomer(null);
      return;
    }
    (async () => {
      try {
        const { data, error } = await supabase
          .from('vw_mod_crm_customers')
          .select('id,name,document,phone,email,customer_type,street_type,street_name,number,complement,neighborhood,city,state,zip_code,block,lot,condominium,km,reference,phone_secondary,address,full_address')
          .eq('id', selectedCustomerId)
          .maybeSingle();
        if (!cancelled && !error && data) {
          setHydratedCustomer(normalizeCustomerContact(data as unknown as Customer));
        }
      } catch (err) {
        console.warn('[WoodQuotationCustomerStep] Falha ao hidratar cliente', err);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedCustomerId]);

  // Mescla: prioriza dados frescos da view, com fallback para a lista.
  const selectedCustomer = useMemo(() => {
    if (!selectedCustomerId) return undefined;
    if (hydratedCustomer && hydratedCustomer.id === selectedCustomerId) {
      return normalizeCustomerContact({ ...(listCustomer || {}), ...hydratedCustomer } as Customer);
    }
    return listCustomer ? normalizeCustomerContact(listCustomer) : undefined;
  }, [hydratedCustomer, listCustomer, selectedCustomerId]);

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

  const { useUpdateCustomer } = useCustomers();
  const updateCustomerMutation = useUpdateCustomer(selectedCustomerId);

  // OPTIMIZATION: useCallback for handling new customer creation
  const handleNewCustomerCreated = useCallback((customerId: string) => {
    onSelectCustomer(customerId);
    setIsCreateModalOpen(false);
  }, [onSelectCustomer]);

  const getAddressString = (c: Customer) => {
    const parts: string[] = [];
    if (c.street_name) parts.push(`${c.street_type || ''} ${c.street_name}`.trim());
    if (c.number) parts.push(`nº ${c.number}`);
    if (c.complement) parts.push(c.complement);
    if (c.neighborhood) parts.push(c.neighborhood);
    if (c.city) parts.push(c.city + (c.state ? ` - ${c.state}` : ''));
    if (c.zip_code) parts.push(`CEP: ${c.zip_code}`);

    const extras: string[] = [];
    if (c.block) extras.push(`Quadra: ${c.block}`);
    if (c.lot) extras.push(`Lote: ${c.lot}`);
    if (c.condominium) extras.push(`Cond: ${c.condominium}`);
    if (c.km) extras.push(`km ${c.km}`);

    let base = parts.join(', ');
    if (!base) base = c.full_address || c.address || 'Endereço não cadastrado';
    if (extras.length > 0) base += ` (${extras.join(', ')})`;
    if (c.reference) base += ` [Ref: ${c.reference}]`;

    return base;
  };

  const customerDocument = selectedCustomer?.document ? (formatCPF(selectedCustomer.document) || formatCNPJ(selectedCustomer.document) || selectedCustomer.document) : null;
  const customerPhone = selectedCustomer?.phone;
  const customerEmail = selectedCustomer?.email;

  const handleStartEdit = useCallback(async () => {
    if (!selectedCustomerId) return;
    setIsEditing(true);
    // Otimista: popula com o que já temos para feedback imediato
    if (selectedCustomer) setEditingCustomer(selectedCustomer);
    // Busca fresca direto da view para garantir TODOS os campos de endereço,
    // independente de cache antigo do React Query ou da lista filtrada.
    try {
      const { data, error } = await supabase
        .from('vw_mod_crm_customers')
        .select('id,name,document,phone,email,customer_type,street_type,street_name,number,complement,neighborhood,city,state,zip_code,block,lot,condominium,km,reference,phone_secondary')
        .eq('id', selectedCustomerId)
        .maybeSingle();
      if (!error && data) {
        setEditingCustomer(normalizeCustomerContact(data as unknown as Customer));
      }
    } catch (err) {
      console.warn('[WoodQuotationCustomerStep] Falha ao recarregar cliente para edição', err);
    }
  }, [selectedCustomerId, selectedCustomer]);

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
        phone_secondary: editingCustomer.phone_secondary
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
                {/* OPTIMIZATION: Separated NewCustomerModal component prevents re-renders */}
                <NewCustomerModal
                  open={isCreateModalOpen}
                  onOpenChange={setIsCreateModalOpen}
                  onCustomerCreated={handleNewCustomerCreated}
                  companyId={userCompany}
                />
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
          <div className={cn(
            "text-card-foreground mp-glass-card-hover-safe border shadow-sm rounded-xl overflow-hidden flex flex-col h-full relative transition-colors duration-500",
            (selectedCustomer && isEditing) 
             ? "bg-primary/5 dark:bg-blue-900/60 border-primary/30 dark:border-primary/50 shadow-md ring-2 ring-primary/30"
             : "bg-background"
          )}>
          {selectedCustomer ? (
            <div className="flex flex-col h-full animate-in fade-in duration-300">
                      <div className="shrink-0 p-3 border-b bg-gradient-to-r from-muted/20 to-transparent">
                           <div className="flex justify-between items-center">
                                <div className="flex items-center gap-3">
                                     {isEditing ? (
                                         <div className="h-10 w-10 rounded-lg bg-primary/10 dark:bg-primary/20 border border-primary/20 dark:border-primary/40 flex items-center justify-center">
                                             <Edit2 className="h-5 w-5 text-primary dark:text-primary/80 animate-pulse" />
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
                                                className="flex w-full rounded-md py-2 ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:outline-none duration-200 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm h-7 text-base font-bold bg-white dark:bg-black/40 border-2 border-primary/20 dark:border-primary/20 focus-visible:border-blue-600 focus-visible:ring-0 px-2 transition-all"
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
                                            <button 
                                                className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-all duration-300 focus:outline-none focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 relative overflow-hidden rounded-xl px-4 h-8 text-xs text-muted-foreground hover:bg-primary/50/10 hover:text-primary dark:text-muted-foreground dark:hover:text-primary border border-transparent hover:border-primary/20 dark:hover:border-blue-800"
                                                onClick={() => { setIsEditing(false); setAddressExpanded(false); }}
                                            >
                                                Cancelar
                                            </button>
                                            <button 
                                                className="inline-flex items-center justify-center whitespace-nowrap font-semibold transition-all duration-300 focus:outline-none focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 relative overflow-hidden hover:shadow-lg rounded-xl px-4 h-8 text-xs bg-primary hover:bg-primary/90 text-white gap-2 shadow-sm border-0"
                                                onClick={handleSaveEdit}
                                                disabled={updateCustomerMutation.isPending}
                                            >
                                                {updateCustomerMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                                                Salvar
                                                <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 translate-x-[-100%] hover:translate-x-[100%] transition-transform duration-700 ease-out"></div>
                                            </button>
                                        </>
                                    ) : null}
                                    <button
                                        type="button"
                                        data-testid="ver-endereco-button"
                                        aria-controls="quotation-customer-address"
                                        aria-expanded={addressExpanded}
                                        className={cn(
                                            "inline-flex items-center justify-center whitespace-nowrap duration-300 focus:outline-none focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 relative overflow-hidden border-2 rounded-xl px-4 gap-2 h-8 text-xs shadow-sm transition-all font-semibold",
                                            addressExpanded
                                                ? "bg-primary text-primary-foreground border-primary hover:bg-primary/90"
                                                : "dark:border-border/50 bg-background/50 dark:bg-background/30 dark:hover:bg-accent/80 text-foreground dark:text-foreground border-muted-foreground/20 hover:bg-primary/5 hover:text-primary hover:border-primary/30"
                                        )}
                                        onClick={toggleAddress}
                                        title={addressExpanded ? "Voltar e mostrar todos os blocos" : "Ampliar e mostrar o endereço"}
                                    >
                                        <MapPin className="h-3.5 w-3.5" />
                                        {addressExpanded ? "Ocultar endereço" : "Ver endereço"}
                                    </button>
                                    {!isEditing && (
                                        <button
                                            className="inline-flex items-center justify-center whitespace-nowrap duration-300 focus:outline-none focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 relative overflow-hidden border-2 dark:border-border/50 bg-background/50 dark:bg-background/30 dark:hover:bg-accent/80 text-foreground dark:text-foreground rounded-xl px-4 gap-2 h-8 text-xs shadow-sm border-muted-foreground/20 hover:bg-primary/5 hover:text-primary hover:border-primary/30 transition-all font-semibold"
                                            onClick={() => { setAddressExpanded(false); handleStartEdit(); }}
                                        >
                                            <Edit2 className="h-3.5 w-3.5" />
                                            Editar
                                        </button>
                                    )}
                                </div>
                           </div>
                      </div>

                     {/* Details Content - SCROLL SYNCED WITH LIST */}
                     <div className="flex-1 p-3 overflow-hidden min-h-0 flex flex-col h-full bg-transparent">
                          <div ref={scrollContainerRef} className="flex-1 overflow-y-auto pr-2 flex flex-col gap-3 min-h-[420px]
                            [scrollbar-gutter:stable]
                            [&::-webkit-scrollbar]:w-2
                            [&::-webkit-scrollbar-track]:bg-muted/20
                            [&::-webkit-scrollbar-thumb]:bg-muted-foreground/30
                            [&::-webkit-scrollbar-thumb]:rounded-full
                            hover:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/50
                            transition-colors">
                               {/* Identification */}
                               <div className={cn("space-y-0 rounded-md border bg-background overflow-hidden shrink-0", addressExpanded && "hidden")}>
                                   <div className="flex items-center gap-2 py-1.5 px-3 border-b bg-muted/30 shadow-sm h-8 shrink-0">
                                       <User className="h-3.5 w-3.5 text-muted-foreground" />
                                       <span className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Identificação</span>
                                   </div>
                                   <div className="p-3">
                                   <div className={cn(
                                       "p-3 rounded-lg border border-border/50 transition-colors",
                                       (selectedCustomer && isEditing) 
                                        ? "bg-white dark:bg-primary/50/5 border-primary/20 dark:border-primary/50/30 shadow-sm" 
                                        : "bg-muted/10 dark:bg-muted/5"
                                   )}>
                                       <label className="text-[10px] text-muted-foreground block mb-0.5">Documento (CPF/CNPJ)</label>
                                       {isEditing ? (
                                           <Input 
                                               className="h-8 font-mono text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-primary/20 dark:border-primary/20 rounded-md bg-white dark:bg-black/40 transition-all"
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
                               </div>
                              
                               <div className={cn("space-y-0 rounded-md border bg-background overflow-hidden shrink-0", addressExpanded && "hidden")}>
                                   <div className="flex items-center gap-2 py-1.5 px-3 border-b bg-muted/30 shadow-sm h-8 shrink-0">
                                       <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                                       <span className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Contato</span>
                                   </div>
                                   <div className="p-3">
                                   <div className={cn(
                                       "p-3 rounded-lg border border-border/50 flex flex-col gap-3 transition-colors",
                                       (selectedCustomer && isEditing) 
                                        ? "bg-white dark:bg-primary/50/5 border-primary/20 dark:border-primary/50/30 shadow-sm" 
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
                                                       <Input 
                                                            className="h-8 text-xs font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-primary/20 dark:border-primary/20 rounded-md bg-white dark:!bg-slate-900/40 transition-all w-full"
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
                                                    ) : (
                                                       <div className="flex items-center gap-2">
                                                           <div className="text-xs font-semibold">{selectedCustomer?.phone || "—"}</div>
                                                       </div>
                                                    )}
                                                </div>

                                               {/* Secondary Phone */}
                                               <div className="space-y-1">
                                                   <label className="text-[10px] text-muted-foreground block mb-0.5 uppercase tracking-wider">Telefone Secundário</label>
                                                   {isEditing ? (
                                                       <Input 
                                                            className="h-8 text-xs font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-primary/20 dark:border-primary/20 rounded-md bg-white dark:!bg-slate-900/40 transition-all w-full"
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
                                                    ) : (
                                                       <div className="flex items-center gap-2">
                                                           <div className="text-xs font-semibold">{selectedCustomer?.phone_secondary || "—"}</div>
                                                       </div>
                                                    )}
                                                </div>
                                           </div>

                                           {/* Email Side */}
                                           <div className="space-y-1">
                                               <label className="text-[10px] text-muted-foreground block mb-0.5 uppercase tracking-wider">E-mail de Contato</label>
                                               {isEditing ? (
                                                   <Input 
                                                       className="h-8 text-xs font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-primary/20 dark:border-primary/20 rounded-md bg-white dark:bg-black/40 truncate transition-all w-full"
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
                                </div>

                                <div
                                  ref={addressBlockRef}
                                 id="quotation-customer-address"
                                 data-testid="address-block"
                                 data-highlight={addressHighlight ? 'true' : 'false'}
                                 className={cn(
                                   "col-span-1 md:col-span-2 space-y-0 rounded-md border bg-background overflow-hidden scroll-mt-4 transition-all",
                                   addressHighlight ? "ring-2 ring-primary/60 shadow-lg border-primary/40" : ""
                                 )}
                               >
                                   {isEditing && (
                                     <div className="px-3 py-1 bg-primary/10 border-b border-primary/20 text-[10px] text-primary font-semibold uppercase tracking-wider">
                                       ✓ Endereço carregado — edite os campos abaixo
                                     </div>
                                   )}
                                   <div className="flex items-center gap-2 py-1.5 px-3 border-b bg-muted/30 shadow-sm h-8 shrink-0">
                                       <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                                       <span className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Endereço de Entrega / Faturamento</span>
                                   </div>
                                   <div className="p-3">
                                   <div className={cn(
                                       "p-3 rounded-lg border border-border/50 flex flex-col gap-3 transition-colors",
                                       (selectedCustomer && isEditing) 
                                        ? "bg-white dark:bg-primary/50/5 border-primary/20 dark:border-primary/50/30 shadow-sm" 
                                        : "bg-muted/10 dark:bg-muted/5"
                                   )}>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            <div className="space-y-1">
                                                <label className="text-[10px] text-muted-foreground block mb-0.5">Rua/Logradouro</label>
                                                {isEditing ? (
                                                    <Input 
                                                        className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-primary/20 dark:border-primary/20 rounded-md bg-white dark:bg-black/40 transition-all"
                                                        value={editingCustomer?.street_name || ''}
                                                        onChange={(e) => setEditingCustomer(prev => prev ? {...prev, street_name: e.target.value} : null)}
                                                    />
                                                 ) : (
                                                     <div className="font-semibold text-sm leading-tight italic">
                                                         {(() => {
                                                             const c = selectedCustomer || ({} as Customer);
                                                             const composed = [c.street_type, c.street_name]
                                                                 .filter(Boolean)
                                                                 .join(' ')
                                                                 .trim();
                                                             // Mostrar APENAS rua/logradouro neste campo.
                                                             // Bairro, Número, Cidade, UF e CEP têm campos próprios.
                                                             return composed || "—";
                                                         })()}
                                                     </div>
                                                 )}
                                            </div>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-1">
                                                    <label className="text-[10px] text-muted-foreground block mb-0.5">Número</label>
                                                    {isEditing ? (
                                                        <Input 
                                                            className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-primary/20 dark:border-primary/20 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                            className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-primary/20 dark:border-primary/20 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-primary/20 dark:border-primary/20 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-primary/20 dark:border-primary/20 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-primary/20 dark:border-primary/20 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-primary/20 dark:border-primary/20 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-primary/20 dark:border-primary/20 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-primary/20 dark:border-primary/20 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-primary/20 dark:border-primary/20 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-primary/20 dark:border-primary/20 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-primary/20 dark:border-primary/20 rounded-md bg-white dark:bg-black/40 transition-all"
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
                </div>
          ) : null}
          </div>
        </div>

      {/* RIGHT COLUMN: LIST (The Expanding Area) */}
      <div className={cn(
        "transition-all duration-500 ease-in-out flex flex-col min-w-0",
        selectedCustomer ? "flex-1" : "flex-[1.5]"
      )}>
        <Card className="bg-background border shadow-sm rounded-xl overflow-hidden flex flex-col h-full ring-1 ring-border/5">
             <div className="flex items-center justify-between py-2 px-4 border-b bg-muted/40 shadow-sm h-10 shrink-0">
                 <div className="flex items-center gap-2">
                     <User className="h-4 w-4 text-muted-foreground" />
                     <h3 className="font-bold uppercase text-[10px] tracking-wider text-muted-foreground">Lista de Clientes ({filteredCustomers.length})</h3>
                 </div>
                 <Settings2 className="h-3.5 w-3.5 text-muted-foreground/40" />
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
