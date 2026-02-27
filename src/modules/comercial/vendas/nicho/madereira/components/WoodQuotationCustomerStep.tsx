import React, { useMemo, useState } from "react";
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
import { toast } from "@/core/ui/hooks/useToast";
import { formatCNPJ, formatCPF } from "@/core/utils/formatUtils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Switch } from "@/core/ui/library/switch";
import { MessageSquare } from "lucide-react";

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
  const [newCustomer, setNewCustomer] = useState<Partial<Customer> & { related_pj_id?: string | null; attributes?: Partial<ContactAttribute>[] }>({
    name: '',
    document: '',
    phone: '',
    email: '',
    customer_type: 'PF',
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
    related_pj_id: null,
    attributes: []
  });



  // Fetch Customers
  const { data: customers = [] } = useCustomers(userCompany);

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

  const { useUpdateCustomer } = useCustomers();
  const updateCustomerMutation = useUpdateCustomer(selectedCustomerId);

  const { useCreateCustomer } = useCustomers();
  const createCustomerMutation = useCreateCustomer();

  const handleCreateCustomer = async (customerData: Partial<Customer>) => {
    try {
      const { 
        customer_type: rawType, // Alias to avoid conflict
        attributes, 
        related_pj_id, 
        block, 
        lot, 
        condominium, 
        km, 
        reference, 
        complement, 
        phone_secondary,
        ...cleanData 
      } = customerData as unknown;

      const customer_type = (rawType ?? 'PF') as string;

      const result = await createCustomerMutation.mutateAsync({
        ...cleanData,
        customer_type,
        // We keep the other fields if the backend supports them, 
        // but for now we follow the same logic as the original implementation
        // which was stripping them before sending to Supabase view.
      });

      onSelectCustomer(result.id);
      setIsCreateModalOpen(false);
      setNewCustomer({
        name: '', document: '', phone: '', email: '', customer_type: 'PF',
        street_type: '', street_name: '', number: '', complement: '',
        neighborhood: '', city: '', state: '', zip_code: '',
        block: '', lot: '', condominium: '', km: '', reference: ''
      });
      toast({ title: "Cliente criado com sucesso!" });
    } catch (error: unknown) {
      toast({ title: "Erro ao criar cliente", description: error.message, variant: "destructive" });
    }
  };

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
                                    value={newCustomer.customer_type || 'PF'}
                                    onValueChange={(value: 'PF' | 'PJ') => setNewCustomer({ ...newCustomer, customer_type: value })}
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
                                <Label htmlFor="new_name">
                                    Nome {newCustomer.customer_type === 'PJ' ? 'da Empresa' : 'Completo'} *
                                </Label>
                                <Input
                                    id="new_name"
                                    value={newCustomer.name || ''}
                                    onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                                    placeholder={newCustomer.customer_type === 'PJ' ? 'Nome da empresa' : 'Nome completo'}
                                    required
                                />
                            </div>

                            {/* Documento */}
                            <div className="space-y-2">
                                <Label htmlFor="new_document">
                                    {newCustomer.customer_type === 'PJ' ? 'CNPJ' : 'CPF'}
                                </Label>
                                <Input
                                    id="new_document"
                                    value={newCustomer.document || ''}
                                    onChange={(e) => setNewCustomer({ ...newCustomer, document: e.target.value.replace(/\D/g, '') })}
                                    placeholder={newCustomer.customer_type === 'PJ' ? '00.000.000/0000-00' : '000.000.000-00'}
                                />
                            </div>

                            {/* Telefone */}
                            <div className="space-y-2">
                                <Label htmlFor="new_phone">Telefone</Label>
                                <Input
                                    id="new_phone"
                                    value={newCustomer.phone || ''}
                                    onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                                    placeholder="(00) 00000-0000"
                                />
                            </div>

                            {/* Email */}
                            <div className="space-y-2">
                                <Label htmlFor="new_email">Email</Label>
                                <Input
                                    id="new_email"
                                    type="email"
                                    value={newCustomer.email || ''}
                                    onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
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
                                            value={newCustomer.street_type || ''}
                                            onValueChange={(value) => setNewCustomer({ ...newCustomer, street_type: value })}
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
                                            value={newCustomer.street_name || ''}
                                            onChange={(e) => setNewCustomer({ ...newCustomer, street_name: e.target.value })}
                                            placeholder="Nome da rua/avenida"
                                        />
                                    </div>
                                    
                                    {/* Número */}
                                    <div className="space-y-2">
                                        <Label htmlFor="new_number">Número</Label>
                                        <Input
                                            id="new_number"
                                            value={newCustomer.number || ''}
                                            onChange={(e) => setNewCustomer({ ...newCustomer, number: e.target.value })}
                                            placeholder="Nº"
                                        />
                                    </div>
                                    
                                    {/* Complemento */}
                                    <div className="space-y-2">
                                        <Label htmlFor="new_complement">Complemento</Label>
                                        <Input
                                            id="new_complement"
                                            value={newCustomer.complement || ''}
                                            onChange={(e) => setNewCustomer({ ...newCustomer, complement: e.target.value })}
                                            placeholder="Apto, Sala, etc."
                                        />
                                    </div>
                                    
                                    {/* Bairro */}
                                    <div className="space-y-2">
                                        <Label htmlFor="new_neighborhood">Bairro</Label>
                                        <Input
                                            id="new_neighborhood"
                                            value={newCustomer.neighborhood || ''}
                                            onChange={(e) => setNewCustomer({ ...newCustomer, neighborhood: e.target.value })}
                                            placeholder="Bairro"
                                        />
                                    </div>
                                    
                                    {/* Cidade */}
                                    <div className="space-y-2">
                                        <Label htmlFor="new_city">Cidade</Label>
                                        <Input
                                            id="new_city"
                                            value={newCustomer.city || ''}
                                            onChange={(e) => setNewCustomer({ ...newCustomer, city: e.target.value })}
                                            placeholder="Cidade"
                                        />
                                    </div>
                                    
                                    {/* Estado */}
                                    <div className="space-y-2">
                                        <Label htmlFor="new_state">Estado</Label>
                                        <Input
                                            id="new_state"
                                            value={newCustomer.state || ''}
                                            onChange={(e) => setNewCustomer({ ...newCustomer, state: e.target.value.toUpperCase().slice(0, 2) })}
                                            placeholder="UF"
                                            maxLength={2}
                                        />
                                    </div>
                                    
                                    {/* CEP */}
                                    <div className="space-y-2">
                                        <Label htmlFor="new_zip_code">CEP</Label>
                                        <Input
                                            id="new_zip_code"
                                            value={newCustomer.zip_code || ''}
                                            onChange={(e) => setNewCustomer({ ...newCustomer, zip_code: e.target.value.replace(/\D/g, '').slice(0, 8) })}
                                            placeholder="00000-000"
                                        />
                                    </div>
                                </div>
                                
                                {/* Campos adicionais para contexto Madereira */}
                                <div className="mt-4 pt-4 border-t">
                                    <p className="text-xs font-medium text-muted-foreground mb-3">Campos adicionais</p>
                                    <div className="grid grid-cols-2 gap-4">
                                        {/* Quadra */}
                                        <div className="space-y-2">
                                            <Label htmlFor="new_block">Quadra</Label>
                                            <Input
                                                id="new_block"
                                                value={newCustomer.block || ''}
                                                onChange={(e) => setNewCustomer({ ...newCustomer, block: e.target.value })}
                                                placeholder="Quadra"
                                            />
                                        </div>
                                        
                                        {/* Lote */}
                                        <div className="space-y-2">
                                            <Label htmlFor="new_lot">Lote</Label>
                                            <Input
                                                id="new_lot"
                                                value={newCustomer.lot || ''}
                                                onChange={(e) => setNewCustomer({ ...newCustomer, lot: e.target.value })}
                                                placeholder="Lote"
                                            />
                                        </div>
                                        
                                        {/* Condomínio */}
                                        <div className="space-y-2">
                                            <Label htmlFor="new_condominium">Condomínio</Label>
                                            <Input
                                                id="new_condominium"
                                                value={newCustomer.condominium || ''}
                                                onChange={(e) => setNewCustomer({ ...newCustomer, condominium: e.target.value })}
                                                placeholder="Nome do condomínio"
                                            />
                                        </div>
                                        
                                        {/* km */}
                                        <div className="space-y-2">
                                            <Label htmlFor="new_km">Km</Label>
                                            <Input
                                                id="new_km"
                                                value={newCustomer.km || ''}
                                                onChange={(e) => setNewCustomer({ ...newCustomer, km: e.target.value })}
                                                placeholder="km"
                                            />
                                        </div>
                                        
                                        {/* Referência */}
                                        <div className="space-y-2 col-span-2">
                                            <Label htmlFor="new_reference">Ponto de Referência</Label>
                                            <Input
                                                id="new_reference"
                                                value={newCustomer.reference || ''}
                                                onChange={(e) => setNewCustomer({ ...newCustomer, reference: e.target.value })}
                                                placeholder="Próximo a..."
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                            </div>

                            {/* Vínculo Corporativo - Enterprise Gold */}
                            {newCustomer.customer_type === 'PF' && (
                                <div className="bg-purple-50/50 p-4 rounded-xl border border-purple-100 space-y-4">
                                    <h3 className="text-sm font-semibold flex items-center gap-2 text-purple-700">
                                        <Building2 className="h-4 w-4" />
                                        Vínculo Corporativo
                                    </h3>
                                    <EntityRelationSelector
                                        selectedPjId={newCustomer.related_pj_id || null}
                                        onSelect={(id) => setNewCustomer({ ...newCustomer, related_pj_id: id })}
                                    />
                                </div>
                            )}

                            {/* Atributos Adicionais - Enterprise Gold */}
                            <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100">
                                <DynamicAttributeManager
                                    attributes={newCustomer.attributes || []}
                                    onChange={(attr) => setNewCustomer({ ...newCustomer, attributes: attr as unknown })}
                                />
                            </div>

                        <DialogFooter>
                            <Button
                                variant="outline"
                                onClick={() => setIsCreateModalOpen(false)}
                                disabled={createCustomerMutation.isPending}
                            >
                                Cancelar
                            </Button>
                            <Button
                                onClick={() => handleCreateCustomer(newCustomer)}
                                disabled={createCustomerMutation.isPending || !newCustomer.name}
                            >
                                {createCustomerMutation.isPending ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        Criando...
                                    </>
                                ) : (
                                    <>
                                        <UserPlus className="h-4 w-4 mr-2" />
                                        Criar Cliente
                                    </>
                                )}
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
          <div className={cn(
            "text-card-foreground mp-glass-card-hover-safe border shadow-sm rounded-xl overflow-hidden flex flex-col h-full relative transition-colors duration-500",
            (selectedCustomer && isEditing) 
             ? "bg-blue-50 dark:bg-blue-900/60 border-blue-300 dark:border-blue-500/50 shadow-md ring-2 ring-blue-500/30"
             : "bg-background"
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
                                                className="flex w-full rounded-md py-2 ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:outline-none duration-200 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm h-7 text-base font-bold bg-white dark:bg-black/40 border-2 border-blue-200 dark:border-blue-800 focus-visible:border-blue-600 focus-visible:ring-0 px-2 transition-all"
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
                                                className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-all duration-300 focus:outline-none focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 relative overflow-hidden rounded-xl px-4 h-8 text-xs text-muted-foreground hover:bg-blue-500/10 hover:text-blue-600 dark:text-muted-foreground dark:hover:text-blue-600 border border-transparent hover:border-blue-200 dark:hover:border-blue-800"
                                                onClick={() => setIsEditing(false)}
                                            >
                                                Cancelar
                                            </button>
                                            <button 
                                                className="inline-flex items-center justify-center whitespace-nowrap font-semibold transition-all duration-300 focus:outline-none focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 relative overflow-hidden hover:shadow-lg rounded-xl px-4 h-8 text-xs bg-blue-600 hover:bg-blue-700 text-white gap-2 shadow-sm border-0"
                                                onClick={handleSaveEdit}
                                                disabled={updateCustomerMutation.isPending}
                                            >
                                                {updateCustomerMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                                                Salvar
                                                <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 translate-x-[-100%] hover:translate-x-[100%] transition-transform duration-700 ease-out"></div>
                                            </button>
                                        </>
                                    ) : (
                                        <button 
                                            className="inline-flex items-center justify-center whitespace-nowrap duration-300 focus:outline-none focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 relative overflow-hidden border-2 dark:border-border/50 bg-background/50 dark:bg-background/30 dark:hover:bg-accent/80 text-foreground dark:text-foreground rounded-xl px-4 gap-2 h-8 text-xs shadow-sm border-muted-foreground/20 hover:bg-primary/5 hover:text-primary hover:border-primary/30 transition-all font-semibold"
                                            onClick={() => {
                                                setEditingCustomer(selectedCustomer);
                                                setIsEditing(true);
                                            }}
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
                          <div className="flex-1 overflow-y-auto pr-2 flex flex-col gap-3
                            [&::-webkit-scrollbar]:w-1.5 
                            [&::-webkit-scrollbar-track]:bg-transparent 
                            [&::-webkit-scrollbar-thumb]:bg-muted-foreground/10 
                            [&::-webkit-scrollbar-thumb]:rounded-full 
                            hover:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/20
                            transition-colors">
                               {/* Identification */}
                               <div className="space-y-0 rounded-md border bg-background overflow-hidden shrink-0">
                                   <div className="flex items-center gap-2 py-1.5 px-3 border-b bg-muted/30 shadow-sm h-8 shrink-0">
                                       <User className="h-3.5 w-3.5 text-muted-foreground" />
                                       <span className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Identificação</span>
                                   </div>
                                   <div className="p-3">
                                   <div className={cn(
                                       "p-3 rounded-lg border border-border/50 transition-colors",
                                       (selectedCustomer && isEditing) 
                                        ? "bg-white dark:bg-blue-500/5 border-blue-200 dark:border-blue-500/30 shadow-sm" 
                                        : "bg-muted/10 dark:bg-muted/5"
                                   )}>
                                       <label className="text-[10px] text-muted-foreground block mb-0.5">Documento (CPF/CNPJ)</label>
                                       {isEditing ? (
                                           <Input 
                                               className="h-8 font-mono text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-blue-200 dark:border-blue-800 rounded-md bg-white dark:bg-black/40 transition-all"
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
                              
                               <div className="space-y-0 rounded-md border bg-background overflow-hidden shrink-0">
                                   <div className="flex items-center gap-2 py-1.5 px-3 border-b bg-muted/30 shadow-sm h-8 shrink-0">
                                       <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                                       <span className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Contato</span>
                                   </div>
                                   <div className="p-3">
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
                                                       <Input 
                                                            className="h-8 text-xs font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-blue-200 dark:border-blue-800 rounded-md bg-white dark:!bg-slate-900/40 transition-all w-full"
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
                                                            className="h-8 text-xs font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-blue-200 dark:border-blue-800 rounded-md bg-white dark:!bg-slate-900/40 transition-all w-full"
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
                                                       className="h-8 text-xs font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-blue-200 dark:border-blue-800 rounded-md bg-white dark:bg-black/40 truncate transition-all w-full"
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

                               <div className="col-span-1 md:col-span-2 space-y-0 rounded-md border bg-background overflow-hidden">
                                   <div className="flex items-center gap-2 py-1.5 px-3 border-b bg-muted/30 shadow-sm h-8 shrink-0">
                                       <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                                       <span className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Endereço de Entrega / Faturamento</span>
                                   </div>
                                   <div className="p-3">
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
                                                        className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-blue-200 dark:border-blue-800 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                            className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-blue-200 dark:border-blue-800 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                            className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-blue-200 dark:border-blue-800 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-blue-200 dark:border-blue-800 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-blue-200 dark:border-blue-800 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-blue-200 dark:border-blue-800 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-blue-200 dark:border-blue-800 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-blue-200 dark:border-blue-800 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-blue-200 dark:border-blue-800 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-blue-200 dark:border-blue-800 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-blue-200 dark:border-blue-800 rounded-md bg-white dark:bg-black/40 transition-all"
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
                                                         className="h-8 text-sm font-semibold px-3 focus-visible:ring-0 focus-visible:border-blue-600 border-2 border-blue-200 dark:border-blue-800 rounded-md bg-white dark:bg-black/40 transition-all"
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

