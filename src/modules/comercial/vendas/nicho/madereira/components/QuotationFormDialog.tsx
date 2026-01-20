
import React, { useState, useEffect } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter
} from "@/core/ui/library/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Textarea } from "@/core/ui/library/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Separator } from "@/core/ui/library/separator";
import { Badge } from "@/core/ui/library/badge";
import { 
  User, 
  Package, 
  CreditCard, 
  Check, 
  ArrowRight, 
  ArrowLeft,
  Plus,
  Trash2,
  Search,
  UserPlus,
  FileText
} from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { PaymentTermsSelect } from '@/modules/comercial/crm/nicho/madereira/comercial/shared/components/PaymentTermsSelect';
import { ProductSourceModal } from '@/modules/comercial/crm/nicho/madereira/comercial/shared/components/ProductSourceModal';
import { StockProductSearch } from '@/modules/comercial/crm/nicho/madereira/comercial/shared/components/StockProductSearch';
import { CustomProductForm, CustomProductData } from '@/modules/comercial/crm/nicho/madereira/comercial/shared/components/CustomProductForm';
import { FurnitureInventoryModal } from '@/modules/comercial/crm/nicho/madereira/components/FurnitureInventoryModal';

// Interfaces (Duplicadas temporariamente para desacoplamento)
export interface FurnitureItem {
  id: string;
  furniture_type: string;
  dimensions: string;
  essence: string;
  height?: string;
  width?: string;
  length?: string;
  finish: string;
  doors: number;
  accessories: string;
  unit_price: number;
  quantity: number;
  total: number;
  unit: string;
  product_id?: string;
  is_custom?: boolean;
  calc_snapshot?: any;
}

interface QuotationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string;
  quotationToEdit?: any; // Se passado, entra em modo edição
  onSuccess?: () => void;
}

export const QuotationFormDialog = ({
  open,
  onOpenChange,
  companyId,
  quotationToEdit,
  onSuccess
}: QuotationFormDialogProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  // Estados dos Modais Auxiliares
  const [sourceModalOpen, setSourceModalOpen] = useState(false);
  const [stockSearchOpen, setStockSearchOpen] = useState(false);
  const [customFormOpen, setCustomFormOpen] = useState(false);
  const [inventoryModalOpen, setInventoryModalOpen] = useState(false);
  
  // Estado do Formulário (Dados Gerais)
  const [formData, setFormData] = useState({
    customer_id: '',
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    street_type: '',
    street_name: '',
    number: '',
    block: '',
    lot: '',
    neighborhood: '',
    condominium: '',
    city: '',
    km: '',
    payment_terms: '',
    valid_until: '',
    observations: '',
    discount: 0
  });

  // Novo Cliente State
  const [isNewCustomerDialogOpen, setIsNewCustomerDialogOpen] = useState(false);
  const [newCustomerForm, setNewCustomerForm] = useState({
    name: '',
    document: '',
    phone: '',
    email: '',
    customer_type: 'PF' as 'PF' | 'PJ',
    street_type: '',
    street_name: '',
    number: '',
    block: '',
    lot: '',
    neighborhood: '',
    condominium: '',
    km: '',
    city: ''
  });

  // Estado dos Itens
  const [items, setItems] = useState<FurnitureItem[]>([]);

  // Inicializar em Edição
  useEffect(() => {
    if (open && quotationToEdit) {
      // Mapear dados existentes...
      setFormData({
        customer_id: quotationToEdit.customer_id || '',
        customer_name: quotationToEdit.customer_name || '',
        customer_phone: quotationToEdit.customer_phone || '',
        customer_email: quotationToEdit.customer_email || '',
        street_type: '', // Faltam esses dados no objeto base da quotation na listagem, idealmente buscar pelo ID
        street_name: '',
        number: '',
        block: '',
        lot: '',
        neighborhood: '',
        condominium: '',
        city: '',
        km: '',
        payment_terms: quotationToEdit.payment_terms || '',
        valid_until: quotationToEdit.valid_until || '',
        observations: quotationToEdit.notes || '',
        discount: 0
      });
      // Mapear itens...
      // NOTA: A lógica de parsing dos itens deve ser movida para cá ou recebida pronta
      // Para simplificar, assumimos que quotationToEdit já venha com quote_items populados
      if (quotationToEdit.quote_items) {
          const parsedItems = quotationToEdit.quote_items.map((item: any, idx: number) => {
            const description = item.description || '';
            const essence = description.match(/Essência: ([^|]+)/)?.[1]?.trim() || '';
            const height = description.match(/Alt: ([^|]+)/)?.[1]?.trim() || '';
            const width = description.match(/Larg: ([^|]+)/)?.[1]?.trim() || '';
            const length = description.match(/Comp: ([^|]+)/)?.[1]?.trim() || '';
            const acabamento = description.match(/Acabamento: ([^|]+)/)?.[1]?.trim() || '';
            const portas = parseInt(description.match(/Portas\/Gavetas: (\d+)/)?.[1] || '0');
            const acessorios = description.match(/Acessórios: (.+)$/)?.[1]?.trim() || '';

            return {
                id: `edit-${idx}`,
                furniture_type: item.product_name?.split(' - ')[0] || item.product_name,
                dimensions: item.product_name?.split(' - ')[1] || '',
                essence,
                height,
                width,
                length,
                finish: acabamento,
                doors: portas,
                accessories: acessorios || '',
                unit_price: item.unit_price || 0,
                quantity: item.quantity || 1,
                total: item.total_price || 0,
                unit: 'un',
                product_id: item.product_code
            };
          });
          setItems(parsedItems);
      }
    } else if (open && !quotationToEdit) {
      // Reset no Create
      setStep(1);
      setItems([]);
      setFormData({
        customer_id: '',
        customer_name: '',
        customer_phone: '',
        customer_email: '',
        street_type: '',
        street_name: '',
        number: '',
        block: '',
        lot: '',
        neighborhood: '',
        condominium: '',
        city: '',
        km: '',
        payment_terms: '',
        valid_until: '',
        observations: '',
        discount: 0
      });
    }
  }, [open, quotationToEdit]);


  // Queries Auxiliares (Clientes)
  const { data: customers = [] } = useQuery({
    queryKey: ['customers', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase
        .from(TABLES.CLIENTES)
        .select('id, name, phone, email, document, customer_type, street_type, street_name, number, block, lot, km, neighborhood, condominium, city')
        .eq('hub_company_id', companyId)
        .order('name');
      if (error) throw error;
      return data || [];
    },
    enabled: open && !!companyId
  });

  // Mutations (Clientes)
  const createCustomerMutation = useMutation({
    mutationFn: async (customerData: typeof newCustomerForm) => {
      if (!companyId) throw new Error('Empresa não encontrada');

      const { data, error } = await supabase
        .from(TABLES.CLIENTES)
        .insert({
          hub_company_id: companyId,
          company_id: companyId, // Manter compatibilidade
          name: customerData.name,
          document: customerData.document,
          phone: customerData.phone || null,
          email: customerData.email || null,
          customer_type: customerData.customer_type,
          street_type: customerData.street_type || null,
          street_name: customerData.street_name || null,
          number: customerData.number || null,
          block: customerData.block || null,
          lot: customerData.lot || null,
          neighborhood: customerData.neighborhood || null,
          condominium: customerData.condominium || null,
          km: customerData.km || null,
          city: customerData.city || null
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['customers', companyId] });
      setFormData(prev => ({
        ...prev,
        customer_id: data.id,
        customer_name: data.name,
        customer_phone: data.phone || '',
        customer_email: data.email || '',
        street_type: data.street_type || '',
        street_name: data.street_name || '',
        number: data.number || '',
        block: data.block || '',
        lot: data.lot || '',
        neighborhood: data.neighborhood || '',
        condominium: data.condominium || '',
        city: data.city || '',
        km: data.km || ''
      }));
      setIsNewCustomerDialogOpen(false);
      setNewCustomerForm({
        name: '',
        document: '',
        phone: '',
        email: '',
        customer_type: 'PF',
        street_type: '',
        street_name: '',
        number: '',
        block: '',
        lot: '',
        neighborhood: '',
        condominium: '',
        km: '',
        city: ''
      });
      toast({
        title: "Cliente cadastrado!",
        description: "Cliente cadastrado e selecionado com sucesso."
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao cadastrar cliente",
        description: error.message || 'Erro desconhecido',
        variant: "destructive"
      });
    }
  });

  // Handlers de Clientes
  const handleSelectCustomer = (customerId: string) => {
    const customer = customers.find(c => c.id === customerId);
    if (customer) {
      setFormData(prev => ({
        ...prev,
        customer_id: customer.id,
        customer_name: customer.name,
        customer_phone: customer.phone || '',
        customer_email: customer.email || '',
        street_type: customer.street_type || '',
        street_name: customer.street_name || '',
        number: customer.number || '',
        block: customer.block || '',
        lot: customer.lot || '',
        neighborhood: customer.neighborhood || '',
        condominium: customer.condominium || '',
        city: customer.city || '',
        km: customer.km || ''
      }));
    }
  };

  // Handlers de Produtos
  const handleSelectSource = (source: 'stock' | 'custom') => {
    setSourceModalOpen(false);
    if (source === 'stock') {
      setStockSearchOpen(true);
    } else {
      setCustomFormOpen(true);
    }
  };

  const handleSelectStockProduct = (product: any, quantity: number) => {
    const newItem: FurnitureItem = {
      id: Date.now().toString(),
      furniture_type: product.furniture_type || product.name,
      dimensions: product.dimensions || '',
      essence: product.wood_essence || product.essence || '',
      height: product.wood_caliber || product.gauge || '', 
      width: '', 
      length: product.wood_length || product.size || '',
      finish: product.finish || '',
      doors: product.doors || 0,
      accessories: product.accessories || '',
      unit_price: product.price || 0,
      quantity,
      total: (product.price || 0) * quantity,
      unit: product.unit_of_measure || 'un',
      product_id: product.id,
      is_custom: false
    };
    setItems([...items, newItem]);
    toast({ title: "Produto adicionado!", description: `${product.name} foi adicionado.` });
  };

  const handleCreateCustomProduct = (productData: CustomProductData) => {
    const newItem: FurnitureItem = {
      id: Date.now().toString(),
      furniture_type: productData.furniture_type,
      dimensions: productData.dimensions,
      essence: productData.essence || '',
      height: productData.height || '',
      width: productData.width || '',
      length: productData.length || '',
      finish: productData.finish || '',
      doors: productData.doors || 0,
      accessories: productData.accessories || '',
      unit_price: productData.unit_price,
      quantity: productData.quantity,
      total: productData.total,
      unit: 'un',
      is_custom: true
    };
    setItems([...items, newItem]);
    toast({ title: "Produto sob medida adicionado!" });
  };

  const removeItem = (id: string) => {
    setItems(items.filter(i => i.id !== id));
  };
    
  const updateItem = (id: string, field: keyof FurnitureItem, value: any) => {
      setItems(items.map(item => {
          if (item.id === id) {
              const updated = { ...item, [field]: value };
              if (field === 'quantity' || field === 'unit_price') {
                  updated.total = updated.quantity * updated.unit_price;
              }
              return updated;
          }
          return item;
      }));
  };

  const calculateTotal = () => {
      return items.reduce((acc, item) => acc + item.total, 0) - (formData.discount || 0);
  };

  // Mutation de Salvar
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!companyId) throw new Error("Sem Company ID");
      setIsLoading(true);
      
      try {
        let quoteId = quotationToEdit?.id;

        // Se for criação, gerar sequência e inserir header
        if (!quoteId) {
             const { data: documentNumber } = await supabase.rpc('get_next_sequence_value', {
                p_company_id: companyId,
                p_entity_type: 'QUOTATION'
             });

             const { data: newQuote, error: createError } = await supabase
                .from(TABLES.PROPOSALS)
                .insert([{
                    company_id: companyId,
                    hub_company_id: companyId,
                    document_number: documentNumber || null,
                    customer_id: formData.customer_id || null,
                    customer_name: formData.customer_name,
                    customer_phone: formData.customer_phone,
                    customer_email: formData.customer_email,
                    payment_terms: formData.payment_terms,
                    valid_until: formData.valid_until || null,
                    total: calculateTotal(),
                    notes: formData.observations,
                    quote_type: 'furniture',
                    status: 'draft'
                }])
                .select()
                .single();
            
            if (createError) throw createError;
            quoteId = newQuote.id;
        } else {
            // Update
             const { error: updateError } = await supabase
                .from(TABLES.PROPOSALS)
                .update({
                    customer_name: formData.customer_name,
                    customer_phone: formData.customer_phone,
                    customer_email: formData.customer_email,
                    payment_terms: formData.payment_terms,
                    valid_until: formData.valid_until || null,
                    total: calculateTotal(),
                    notes: formData.observations
                })
                .eq('id', quoteId);
                
             if (updateError) throw updateError;
             
             // Limpar itens antigos para recriar (estratégia simples)
             await supabase.from(TABLES.PROPOSAL_ITEMS).delete().eq('quote_id', quoteId);
        }

        // Inserir Itens
        const itemsData = items.map(item => ({
            quote_id: quoteId,
            product_code: item.product_id || null,
            product_name: `${item.furniture_type} ${item.essence ? `(${item.essence})` : ''} - ${item.dimensions}`,
            quantity: item.quantity,
            unit_price: item.unit_price,
            total_price: item.total,
            description: `Essência: ${item.essence || 'N/A'} | Alt: ${item.height || 'N/A'} | Larg: ${item.width || 'N/A'} | Comp: ${item.length || 'N/A'} | Acabamento: ${item.finish} | Portas/Gavetas: ${item.doors} | Acessórios: ${item.accessories || 'N/A'}`,
            calc_snapshot: item.calc_snapshot || null
        }));

        const { error: itemsError } = await supabase.from(TABLES.PROPOSAL_ITEMS).insert(itemsData);
        if (itemsError) throw itemsError;

        return quoteId;

      } catch (error) {
          throw error;
      } finally {
          setIsLoading(false);
      }
    },
    onSuccess: () => {
        toast({ title: "Sucesso", description: "Orçamento salvo com sucesso." });
        if (onSuccess) onSuccess();
        onOpenChange(false);
    },
    onError: (err) => {
        toast({ title: "Erro", description: "Falha ao salvar orçamento.", variant: "destructive" });
        console.error(err);
    }
  });

  // Renderização dos Passos
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto flex flex-col">
        <DialogHeader>
          <DialogTitle>
             {quotationToEdit ? `Editar Orçamento ${quotationToEdit.number || ''}` : 'Novo Orçamento'}
          </DialogTitle>
          {/* Stepper Header */}
          <div className="flex items-center justify-center space-x-4 py-4">
             <div className={`flex items-center ${step >= 1 ? 'text-primary' : 'text-muted-foreground'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center border mr-2 ${step >= 1 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>1</div>
                <span>Cliente</span>
             </div>
             <div className="h-[1px] w-12 bg-border" />
             <div className={`flex items-center ${step >= 2 ? 'text-primary' : 'text-muted-foreground'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center border mr-2 ${step >= 2 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>2</div>
                <span>Itens</span>
             </div>
             <div className="h-[1px] w-12 bg-border" />
             <div className={`flex items-center ${step >= 3 ? 'text-primary' : 'text-muted-foreground'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center border mr-2 ${step >= 3 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>3</div>
                <span>Fechamento</span>
             </div>
          </div>
        </DialogHeader>

        <div className="flex-1 py-4">
           {/* STEP 1: CLIENTE */}
           {step === 1 && (
             <div className="space-y-6">
               <Card>
                 <CardHeader><CardTitle className="flex items-center gap-2"><User className="h-5 w-5"/> Dados do Cliente</CardTitle></CardHeader>
                 <CardContent className="space-y-4">
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div>
                        <Label>Buscar Cliente</Label>
                        <div className="flex gap-2">
                             <Select onValueChange={handleSelectCustomer} value={formData.customer_id}>
                                <SelectTrigger className="flex-1"><SelectValue placeholder="Selecione um cliente..." /></SelectTrigger>
                                <SelectContent>
                                  {customers.map(c => (
                                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                  ))}
                                </SelectContent>
                             </Select>
                             <Button 
                                variant="outline" 
                                size="icon"
                                onClick={() => setIsNewCustomerDialogOpen(true)}
                                title="Novo Cliente"
                             >
                                <UserPlus className="h-4 w-4" />
                             </Button>
                         </div>
                     </div>
                     <div>
                        <Label>Nome do Cliente *</Label>
                        <Input 
                          value={formData.customer_name} 
                          onChange={e => setFormData({...formData, customer_name: e.target.value})}
                          placeholder="Nome completo ou Razão Social"
                        />
                     </div>
                     <div>
                        <Label>Telefone</Label>
                        <Input 
                          value={formData.customer_phone} 
                          onChange={e => setFormData({...formData, customer_phone: e.target.value})}
                        />
                     </div>
                     <div>
                        <Label>Email</Label>
                        <Input 
                          value={formData.customer_email} 
                          onChange={e => setFormData({...formData, customer_email: e.target.value})}
                        />
                     </div>
                   </div>
                 </CardContent>
               </Card>

               <Card className="bg-muted/30">
                 <CardHeader><CardTitle className="text-sm">Endereço de Entrega (Opcional)</CardTitle></CardHeader>
                 <CardContent>
                    <div className="grid grid-cols-3 gap-3">
                        <div className="col-span-2">
                             <Label className="text-xs">Rua/Logradouro</Label>
                             <Input 
                               value={formData.street_name} 
                               onChange={e => setFormData({...formData, street_name: e.target.value})} 
                               className="h-8 text-sm"
                             />
                        </div>
                        <div>
                             <Label className="text-xs">Número</Label>
                             <Input 
                               value={formData.number} 
                               onChange={e => setFormData({...formData, number: e.target.value})}
                               className="h-8 text-sm"
                             />
                        </div>
                         <div>
                             <Label className="text-xs">Bairro</Label>
                             <Input 
                               value={formData.neighborhood} 
                               onChange={e => setFormData({...formData, neighborhood: e.target.value})}
                               className="h-8 text-sm"
                             />
                        </div>
                         <div>
                             <Label className="text-xs">Cidade</Label>
                             <Input 
                               value={formData.city} 
                               onChange={e => setFormData({...formData, city: e.target.value})}
                               className="h-8 text-sm"
                             />
                        </div>
                    </div>
                 </CardContent>
               </Card>
             </div>
           )}

           {/* STEP 2: ITENS */}
           {step === 2 && (
             <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-full min-h-[400px]">
                {/* Main Content - Table */}
                <div className="md:col-span-2 flex flex-col h-full border rounded-lg bg-background overflow-hidden shadow-sm">
                    <div className="p-4 border-b bg-muted/40 flex justify-between items-center">
                        <h3 className="font-semibold flex items-center gap-2">
                            <Package className="h-4 w-4" /> Produtos
                        </h3>
                        <span className="text-xs text-muted-foreground">{items.length} item(s)</span>
                    </div>
                    
                    <div className="flex-1 overflow-auto">
                        {items.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full p-8 text-center text-muted-foreground">
                                <Package className="h-12 w-12 mb-4 opacity-20" />
                                <p className="mb-2 font-medium">Nenhum item adicionado</p>
                                <p className="text-sm">Clique em "Adicionar Produto" para começar a compor o orçamento.</p>
                            </div>
                        ) : (
                            <Table>
                                <TableHeader className="bg-muted/20">
                                    <TableRow>
                                        <TableHead>Produto</TableHead>
                                        <TableHead className="w-[80px] text-center">Qtd</TableHead>
                                        <TableHead className="w-[100px] text-right">Unitário</TableHead>
                                        <TableHead className="w-[100px] text-right">Total</TableHead>
                                        <TableHead className="w-[50px]"></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {items.map((item) => (
                                        <TableRow key={item.id} className="group hover:bg-muted/5">
                                            <TableCell className="align-top py-3">
                                                <div className="font-medium text-sm">{item.furniture_type}</div>
                                                <div className="text-xs text-muted-foreground">{item.dimensions}</div>
                                                <div className="text-[10px] text-muted-foreground mt-1 flex flex-wrap gap-1">
                                                    {item.essence && <Badge variant="secondary" className="text-[9px] px-1 h-4">{item.essence}</Badge>}
                                                    {item.finish && <Badge variant="outline" className="text-[9px] px-1 h-4">{item.finish}</Badge>}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center align-top py-3">
                                                <Input 
                                                    type="number" 
                                                    min="1" 
                                                    value={item.quantity} 
                                                    onChange={(e) => updateItem(item.id, 'quantity', parseInt(e.target.value) || 1)}
                                                    className="h-7 w-16 text-center mx-auto"
                                                />
                                            </TableCell>
                                            <TableCell className="text-right align-top py-3">
                                                <Input 
                                                    type="number" 
                                                    step="0.01"
                                                    value={item.unit_price} 
                                                    onChange={(e) => updateItem(item.id, 'unit_price', parseFloat(e.target.value) || 0)}
                                                    className="h-7 w-24 text-right ml-auto"
                                                />
                                            </TableCell>
                                            <TableCell className="text-right font-medium align-top py-3 text-sm">
                                                R$ {item.total.toFixed(2)}
                                            </TableCell>
                                            <TableCell className="align-top py-3">
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    className="h-7 w-7 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                                    onClick={() => removeItem(item.id)}
                                                    title="Remover item"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </div>
                </div>

                {/* Sidebar - Actions & Summary */}
                <div className="md:col-span-1 space-y-4">
                    <Card className="bg-primary/5 border-primary/20 shadow-sm">
                        <CardHeader className="pb-3 pt-4 px-4">
                            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-primary">Ações</CardTitle>
                        </CardHeader>
                        <CardContent className="px-4 pb-4">
                            <Button className="w-full shadow-md transition-all hover:shadow-lg" onClick={() => setSourceModalOpen(true)}>
                                <Plus className="mr-2 h-4 w-4" /> Adicionar Produto
                            </Button>
                        </CardContent>
                    </Card>

                    <Card className="shadow-sm">
                        <CardHeader className="pb-3 pt-4 px-4 bg-muted/40 border-b">
                            <CardTitle className="text-sm font-semibold uppercase tracking-wider">Resumo do Pedido</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 space-y-4">
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between items-center text-muted-foreground">
                                    <span>Total de Itens:</span>
                                    <span className="font-medium text-foreground">{items.reduce((acc, i) => acc + i.quantity, 0)}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="font-medium">Subtotal:</span>
                                    <span className="font-bold text-lg text-primary">R$ {items.reduce((acc, i) => acc + i.total, 0).toFixed(2)}</span>
                                </div>
                            </div>
                            
                            <Separator />
                            
                            <div className="pt-2">
                                <p className="text-xs text-muted-foreground text-center">
                                    Avance para o próximo passo para configurar pagamento e entrega.
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
             </div>
           )}

           {/* STEP 3: FECHAMENTO */}
           {step === 3 && (
             <div className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                    <Card>
                        <CardHeader><CardTitle className="flex items-center gap-2"><CreditCard className="h-5 w-5"/> Pagamento</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <Label>Condições de Pagamento</Label>
                                <PaymentTermsSelect 
                                   value={formData.payment_terms}
                                   onValueChange={v => setFormData({...formData, payment_terms: v})}
                                   companyId={companyId}
                                />
                            </div>
                            <div>
                                <Label>Validade da Proposta</Label>
                                <Input 
                                   type="date"
                                   value={formData.valid_until}
                                   onChange={e => setFormData({...formData, valid_until: e.target.value})}
                                />
                            </div>
                            <div>
                                <Label>Desconto (R$)</Label>
                                <Input 
                                   type="number"
                                   value={formData.discount}
                                   onChange={e => setFormData({...formData, discount: parseFloat(e.target.value) || 0})}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                         <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5"/> Observações</CardTitle></CardHeader>
                         <CardContent>
                             <Textarea 
                                value={formData.observations}
                                onChange={e => setFormData({...formData, observations: e.target.value})}
                                placeholder="Observações internas ou para o cliente..."
                                className="h-[200px]"
                             />
                         </CardContent>
                    </Card>
                </div>

                <div className="bg-primary/5 p-6 rounded-lg border flex flex-col items-end">
                    <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-right">
                         <span className="text-muted-foreground">Subtotal:</span>
                         <span className="font-semibold">R$ {items.reduce((acc, i) => acc + i.total, 0).toFixed(2)}</span>
                         
                         <span className="text-muted-foreground">Desconto:</span>
                         <span className="font-semibold text-destructive">- R$ {formData.discount.toFixed(2)}</span>
                         
                         <div className="h-[1px] bg-border col-span-2 my-2" />
                         
                         <span className="text-xl font-bold">Total Final:</span>
                         <span className="text-xl font-bold text-primary">R$ {calculateTotal().toFixed(2)}</span>
                    </div>
                </div>
             </div>
           )}
        </div>

        <DialogFooter className="flex justify-between items-center w-full border-t pt-4">
           {step > 1 ? (
             <Button variant="outline" onClick={() => setStep(step - 1)}>
               <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
             </Button>
           ) : (
             <div /> // Spacer
           )}
           
           <div className="flex gap-2">
               <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
               {step < 3 ? (
                 <Button onClick={() => setStep(step + 1)}>
                   Próximo <ArrowRight className="ml-2 h-4 w-4" />
                 </Button>
               ) : (
                 <Button onClick={() => saveMutation.mutate()} disabled={isLoading}>
                   {isLoading ? 'Salvando...' : 'Finalizar Orçamento'} <Check className="ml-2 h-4 w-4" />
                 </Button>
               )}
           </div>
        </DialogFooter>
      </DialogContent>

      {/* Modais Auxiliares */}
      <ProductSourceModal
        open={sourceModalOpen}
        onOpenChange={setSourceModalOpen}
        onSelectSource={handleSelectSource}
      />

      <StockProductSearch
        open={stockSearchOpen}
        onOpenChange={setStockSearchOpen}
        onSelectProduct={handleSelectStockProduct}
      />

      <CustomProductForm
        open={customFormOpen}
        onOpenChange={setCustomFormOpen}
        onCreateProduct={handleCreateCustomProduct}
      />
      
      <FurnitureInventoryModal
        open={inventoryModalOpen}
        onOpenChange={setInventoryModalOpen}
        onSelect={(product: any) => {
             // Lógica para adicionar do inventário...
             const newItem: FurnitureItem = {
                id: Date.now().toString(),
                furniture_type: product.furniture_type || product.name,
                dimensions: product.dimensions || '',
                essence: product.wood_essence || product.essence || '',
                height: product.wood_caliber || product.gauge || '', 
                width: '', 
                length: product.wood_length || product.size || '',
                finish: product.finish || '',
                doors: product.doors || 0,
                accessories: product.accessories || '',
                unit_price: product.price || 0,
                quantity: 1,
                total: (product.price || 0),
                unit: product.unit_of_measure || 'un',
                product_id: product.id,
                is_custom: false
             };
             setItems([...items, newItem]);
             toast({
              title: "Móvel selecionado!",
              description: `${product.name} adicionado ao formulário`
             });
             setInventoryModalOpen(false);
        }}
      />

      {/* Dialog Novo Cliente */}
      <Dialog open={isNewCustomerDialogOpen} onOpenChange={setIsNewCustomerDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cadastrar Novo Cliente</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto px-1">
            <div>
              <Label>Tipo</Label>
              <Select
                value={newCustomerForm.customer_type}
                onValueChange={(value: 'PF' | 'PJ') => 
                  setNewCustomerForm({ ...newCustomerForm, customer_type: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PF">Pessoa Física</SelectItem>
                  <SelectItem value="PJ">Pessoa Jurídica</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Nome / Razão Social *</Label>
              <Input
                value={newCustomerForm.name}
                onChange={(e) => setNewCustomerForm({ ...newCustomerForm, name: e.target.value })}
                placeholder="Nome completo"
              />
            </div>
            
            <div>
              <Label>{newCustomerForm.customer_type === 'PF' ? 'CPF' : 'CNPJ'}</Label>
              <Input
                value={newCustomerForm.document}
                onChange={(e) => setNewCustomerForm({ ...newCustomerForm, document: e.target.value })}
                placeholder={newCustomerForm.customer_type === 'PF' ? '000.000.000-00' : '00.000.000/0000-00'}
              />
            </div>
            
            <div>
              <Label>Telefone</Label>
              <Input
                value={newCustomerForm.phone}
                onChange={(e) => setNewCustomerForm({ ...newCustomerForm, phone: e.target.value })}
                placeholder="(11) 99999-9999"
              />
            </div>
            
            <div>
              <Label>E-mail</Label>
              <Input
                type="email"
                value={newCustomerForm.email}
                onChange={(e) => setNewCustomerForm({ ...newCustomerForm, email: e.target.value })}
                placeholder="email@exemplo.com"
              />
            </div>

            <div className="pt-2 border-t mt-2">
                 <h4 className="text-sm font-semibold mb-2">Endereço (Opcional)</h4>
                 <div className="grid grid-cols-2 gap-3">
                    <Input placeholder="CEP" className="h-8 text-sm" />
                    <Input 
                        placeholder="Rua" 
                        value={newCustomerForm.street_name}
                        onChange={(e) => setNewCustomerForm({...newCustomerForm, street_name: e.target.value})}
                        className="h-8 text-sm" 
                    />
                    <Input 
                        placeholder="Número" 
                        value={newCustomerForm.number}
                        onChange={(e) => setNewCustomerForm({...newCustomerForm, number: e.target.value})}
                        className="h-8 text-sm" 
                    />
                    <Input 
                        placeholder="Bairro" 
                        value={newCustomerForm.neighborhood}
                        onChange={(e) => setNewCustomerForm({...newCustomerForm, neighborhood: e.target.value})}
                        className="h-8 text-sm" 
                    />
                     <Input 
                        placeholder="Cidade" 
                        value={newCustomerForm.city}
                        onChange={(e) => setNewCustomerForm({...newCustomerForm, city: e.target.value})}
                        className="h-8 text-sm" 
                    />
                 </div>
            </div>
            
            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setIsNewCustomerDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                onClick={() => {
                  if (!newCustomerForm.name) {
                    toast({
                      title: "Campo obrigatório",
                      description: "Nome é obrigatório",
                      variant: "destructive"
                    });
                    return;
                  }
                  createCustomerMutation.mutate(newCustomerForm);
                }}
                disabled={createCustomerMutation.isPending}
              >
                {createCustomerMutation.isPending ? 'Salvando...' : 'Salvar'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
};
