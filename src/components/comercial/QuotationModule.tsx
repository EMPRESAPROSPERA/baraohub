import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { 
  Plus, 
  FileText, 
  Edit, 
  Send, 
  Eye,
  Trash2,
  Calculator,
  User,
  Download,
  Printer,
  Package,
  Check,
  ChevronsUpDown,
  UserPlus
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/hooks/useCompanyScope';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { cn } from '@/lib/utils';

interface QuotationItem {
  id: string;
  product_id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number;
  discount_percent: number;
  total: number;
}

interface Quotation {
  id: string;
  number: string;
  customer_id?: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  status: 'draft' | 'sent' | 'approved' | 'rejected';
  items: QuotationItem[];
  subtotal: number;
  discount: number;
  total: number;
  observations: string;
  payment_terms: string;
  valid_until: string;
  created_at: string;
  created_by: string;
}

const QuotationModule: React.FC = () => {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isNewCustomerDialogOpen, setIsNewCustomerDialogOpen] = useState(false);
  const [selectedQuotation, setSelectedQuotation] = useState<Quotation | null>(null);
  const [quotationForm, setQuotationForm] = useState({
    customer_id: '',
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    observations: '',
    payment_terms: '',
    valid_until: '',
    discount: 0
  });
  const [newCustomerForm, setNewCustomerForm] = useState({
    name: '',
    document: '',
    phone: '',
    email: '',
    customer_type: 'PF' as 'PF' | 'PJ'
  });
  const [items, setItems] = useState<QuotationItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [openCustomerCombo, setOpenCustomerCombo] = useState(false);

  const { data: companyData } = useCompanyScope();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Buscar role do usuário
  const { data: userRole } = useQuery({
    queryKey: ['user-role'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .single();
      
      return data?.role;
    }
  });

  const isVendedor = userRole === 'gerente_comercial' || userRole === 'colaborador';

  // Buscar clientes
  const { data: customers = [] } = useQuery({
    queryKey: ['customers', companyData?.companyId],
    queryFn: async () => {
      if (!companyData?.companyId) return [];
      
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('company_id', companyData.companyId)
        .order('name');
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyData?.companyId
  });

  // Buscar produtos reais do estoque
  const { data: products = [] } = useQuery({
    queryKey: ['products-for-quotation', companyData?.companyId],
    queryFn: async () => {
      if (!companyData?.companyId) return [];
      
      const { data, error } = await supabase
        .from('products')
        .select('id, name, sku, price, cost, stock_quantity')
        .eq('company_id', companyData.companyId)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data;
    },
    enabled: !!companyData?.companyId
  });

  // Buscar orçamentos reais
  const { data: quotations = [] } = useQuery({
    queryKey: ['quotations', companyData?.companyId],
    queryFn: async () => {
      if (!companyData?.companyId) return [];
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.id)
        .single();

      if (!profile?.company_id) return [];

      const { data, error } = await supabase
        .from('quotes')
        .select('*')
        .eq('customer_id', profile.company_id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Parse observations JSON para recuperar itens
      return data.map((quote: any) => {
        try {
          const obs = JSON.parse(quote.observations || '{}');
          return {
            ...quote,
            number: obs.number || `ORC-${new Date(quote.created_at).getFullYear()}-${quote.id.slice(0, 4).toUpperCase()}`,
            quote_items: obs.items || [],
            subtotal: obs.subtotal || 0,
            discount: obs.discount || 0,
            customer_name: quote.customer_name || obs.customer_name || 'N/A'
          };
        } catch {
          return {
            ...quote,
            number: `ORC-${new Date(quote.created_at).getFullYear()}-${quote.id.slice(0, 4).toUpperCase()}`,
            quote_items: [],
            subtotal: 0,
            discount: 0
          };
        }
      });
    },
    enabled: !!companyData?.companyId
  });

  // Criar novo cliente
  const createCustomerMutation = useMutation({
    mutationFn: async (customerData: typeof newCustomerForm) => {
      if (!companyData?.companyId) throw new Error('Empresa não encontrada');

      const { data, error } = await supabase
        .from('customers')
        .insert({
          company_id: companyData.companyId,
          name: customerData.name,
          document: customerData.document,
          phone: customerData.phone || null,
          email: customerData.email || null,
          customer_type: customerData.customer_type
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setQuotationForm({
        ...quotationForm,
        customer_id: data.id,
        customer_name: data.name,
        customer_phone: data.phone || '',
        customer_email: data.email || ''
      });
      setIsNewCustomerDialogOpen(false);
      setNewCustomerForm({
        name: '',
        document: '',
        phone: '',
        email: '',
        customer_type: 'PF'
      });
      toast({
        title: "Cliente cadastrado!",
        description: "Cliente cadastrado e selecionado com sucesso."
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao cadastrar cliente",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const createQuotationMutation = useMutation({
    mutationFn: async (quotationData: any) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Criar orçamento
      const { data: quote, error: quoteError } = await supabase
        .from('quotes')
        .insert({
          customer_id: quotationData.customer_id,
          customer_name: quotationData.customer_name,
          customer_phone: quotationData.customer_phone,
          customer_email: quotationData.customer_email,
          status: 'draft',
          total: quotationData.total,
          observations: quotationData.observations,
          payment_terms: quotationData.payment_terms,
          valid_until: quotationData.valid_until
        } as any)
        .select()
        .single();

      if (quoteError) throw quoteError;

      // Criar itens do orçamento (armazenar como JSONB em observations temporariamente)
      // Atualizar com os dados dos itens
      const itemsData = quotationData.items.map((item: QuotationItem) => ({
        product_id: item.product_id,
        product_name: item.product_name,
        product_sku: item.product_sku,
        quantity: item.quantity,
        unit_price: item.unit_price,
        discount_percent: item.discount_percent,
        total: item.total
      }));

      const { error: updateError } = await supabase
        .from('quotes')
        .update({
          observations: JSON.stringify({
            notes: quotationData.observations,
            items: itemsData,
            number: quotationData.number,
            subtotal: quotationData.subtotal,
            discount: quotationData.discount
          })
        } as any)
        .eq('id', quote.id);

      if (updateError) throw updateError;

      return quote;
    },
    onSuccess: () => {
      toast({
        title: "Orçamento criado!",
        description: "O orçamento foi criado com sucesso."
      });
      setIsCreateDialogOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar orçamento",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const addProductToQuote = () => {
    if (!selectedProduct) return;

    const product = products.find(p => p.id === selectedProduct);
    if (!product) return;

    // Verificar se produto já está na lista
    if (items.some(item => item.product_id === product.id)) {
      toast({
        title: "Produto já adicionado",
        description: "Este produto já está no orçamento.",
        variant: "destructive"
      });
      return;
    }

    const newItem: QuotationItem = {
      id: Date.now().toString(),
      product_id: product.id,
      product_name: product.name,
      product_sku: product.sku || '',
      quantity: 1,
      unit_price: product.price || 0,
      discount_percent: 0,
      total: product.price || 0
    };

    setItems([...items, newItem]);
    setSelectedProduct('');
  };

  const updateItem = (id: string, field: keyof QuotationItem, value: any) => {
    setItems(items.map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value };
        
        // Recalcular total considerando desconto
        if (field === 'quantity' || field === 'unit_price' || field === 'discount_percent') {
          const subtotal = updatedItem.quantity * updatedItem.unit_price;
          const discountAmount = subtotal * (updatedItem.discount_percent / 100);
          updatedItem.total = subtotal - discountAmount;
        }
        
        return updatedItem;
      }
      return item;
    }));
  };

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const calculateSubtotal = () => {
    return items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  };

  const calculateTotal = () => {
    const itemsTotal = items.reduce((sum, item) => sum + item.total, 0);
    return itemsTotal - quotationForm.discount;
  };

  const resetForm = () => {
    setQuotationForm({
      customer_id: '',
      customer_name: '',
      customer_phone: '',
      customer_email: '',
      observations: '',
      payment_terms: '',
      valid_until: '',
      discount: 0
    });
    setItems([]);
    setSelectedProduct('');
  };

  const handleCreateQuotation = () => {
    if (!quotationForm.customer_name || items.length === 0) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha o nome do cliente e adicione ao menos um produto.",
        variant: "destructive"
      });
      return;
    }

    const year = new Date().getFullYear();
    const count = (quotations?.length || 0) + 1;
    const number = `ORC-${year}-${String(count).padStart(4, '0')}`;

    const quotationData = {
      ...quotationForm,
      items,
      subtotal: calculateSubtotal(),
      total: calculateTotal(),
      number
    };

    createQuotationMutation.mutate(quotationData);
  };

  const generatePDF = (quotation: any) => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text('ORÇAMENTO', 105, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.text(`Número: ${quotation.number}`, 20, 35);
    doc.text(`Data: ${new Date(quotation.created_at).toLocaleDateString('pt-BR')}`, 20, 42);
    if (quotation.valid_until) {
      doc.text(`Válido até: ${new Date(quotation.valid_until).toLocaleDateString('pt-BR')}`, 20, 49);
    }

    // Cliente
    doc.setFontSize(14);
    doc.text('Cliente', 20, 62);
    doc.setFontSize(11);
    doc.text(`Nome: ${quotation.customer_name}`, 20, 70);
    if (quotation.customer_phone) doc.text(`Telefone: ${quotation.customer_phone}`, 20, 77);
    if (quotation.customer_email) doc.text(`Email: ${quotation.customer_email}`, 20, 84);

    // Itens
    const tableData = items.map(item => [
      item.product_sku,
      item.product_name,
      item.quantity.toString(),
      `R$ ${item.unit_price.toFixed(2)}`,
      `${item.discount_percent}%`,
      `R$ ${item.total.toFixed(2)}`
    ]);

    autoTable(doc, {
      startY: 95,
      head: [['SKU', 'Produto', 'Qtd', 'Valor Unit.', 'Desc.', 'Total']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [66, 139, 202] }
    });

    // Totais
    const finalY = (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(11);
    doc.text(`Subtotal: R$ ${calculateSubtotal().toFixed(2)}`, 140, finalY);
    doc.text(`Desconto: R$ ${quotationForm.discount.toFixed(2)}`, 140, finalY + 7);
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text(`TOTAL: R$ ${calculateTotal().toFixed(2)}`, 140, finalY + 17);

    // Observações
    if (quotationForm.observations) {
      doc.setFontSize(11);
      doc.setFont(undefined, 'normal');
      doc.text('Observações:', 20, finalY + 30);
      const splitObs = doc.splitTextToSize(quotationForm.observations, 170);
      doc.text(splitObs, 20, finalY + 37);
    }

    // Salvar
    doc.save(`orcamento-${quotation.number}.pdf`);
  };

  const handlePrint = () => {
    window.print();
  };

  const getStatusBadge = (status: string) => {
    const statusMap = {
      draft: { label: 'Rascunho', variant: 'secondary' as const },
      sent: { label: 'Enviado', variant: 'default' as const },
      approved: { label: 'Aprovado', variant: 'default' as const },
      rejected: { label: 'Rejeitado', variant: 'destructive' as const }
    };
    return statusMap[status as keyof typeof statusMap] || statusMap.draft;
  };

  return (
    <div className="h-full p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Sistema de Orçamentos</h2>
          <p className="text-muted-foreground">Gerencie seus orçamentos e propostas comerciais</p>
        </div>
        
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Novo Orçamento
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Criar Novo Orçamento</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-6">
              {/* Dados do Cliente */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Dados do Cliente
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="col-span-2">
                      <Label>Cliente *</Label>
                      <div className="flex gap-2">
                        <Popover open={openCustomerCombo} onOpenChange={setOpenCustomerCombo}>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              role="combobox"
                              aria-expanded={openCustomerCombo}
                              className="flex-1 justify-between"
                            >
                              {quotationForm.customer_id
                                ? customers.find(c => c.id === quotationForm.customer_id)?.name
                                : "Selecione um cliente..."}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[400px] p-0">
                            <Command>
                              <CommandInput placeholder="Buscar cliente..." />
                              <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                              <CommandGroup>
                                {customers.map((customer) => (
                                  <CommandItem
                                    key={customer.id}
                                    value={customer.name}
                                    onSelect={() => {
                                      setQuotationForm({
                                        ...quotationForm,
                                        customer_id: customer.id,
                                        customer_name: customer.name,
                                        customer_phone: customer.phone || '',
                                        customer_email: customer.email || ''
                                      });
                                      setOpenCustomerCombo(false);
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        quotationForm.customer_id === customer.id ? "opacity-100" : "opacity-0"
                                      )}
                                    />
                                    <div className="flex flex-col">
                                      <span>{customer.name}</span>
                                      <span className="text-xs text-muted-foreground">{customer.phone}</span>
                                    </div>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </Command>
                          </PopoverContent>
                        </Popover>
                        
                        <Dialog open={isNewCustomerDialogOpen} onOpenChange={setIsNewCustomerDialogOpen}>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="icon">
                              <UserPlus className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Cadastrar Novo Cliente</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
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
                                <Label>{newCustomerForm.customer_type === 'PF' ? 'CPF' : 'CNPJ'} *</Label>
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
                              
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="outline"
                                  onClick={() => setIsNewCustomerDialogOpen(false)}
                                >
                                  Cancelar
                                </Button>
                                <Button
                                  onClick={() => {
                                    if (!newCustomerForm.name || !newCustomerForm.document) {
                                      toast({
                                        title: "Campos obrigatórios",
                                        description: "Nome e CPF/CNPJ são obrigatórios",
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
                      </div>
                    </div>
                    
                    <div>
                      <Label htmlFor="customer_phone">Telefone</Label>
                      <Input
                        id="customer_phone"
                        value={quotationForm.customer_phone}
                        onChange={(e) => setQuotationForm(prev => ({ ...prev, customer_phone: e.target.value }))}
                        placeholder="(11) 99999-9999"
                        disabled
                      />
                    </div>
                    <div>
                      <Label htmlFor="customer_email">Email</Label>
                      <Input
                        id="customer_email"
                        type="email"
                        value={quotationForm.customer_email}
                        onChange={(e) => setQuotationForm(prev => ({ ...prev, customer_email: e.target.value }))}
                        placeholder="email@exemplo.com"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="valid_until">Válido até</Label>
                      <Input
                        id="valid_until"
                        type="date"
                        value={quotationForm.valid_until}
                        onChange={(e) => setQuotationForm(prev => ({ ...prev, valid_until: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="payment_terms">Condições de Pagamento</Label>
                      <Input
                        id="payment_terms"
                        value={quotationForm.payment_terms}
                        onChange={(e) => setQuotationForm(prev => ({ ...prev, payment_terms: e.target.value }))}
                        placeholder="Ex: À vista, 30/60 dias"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Adicionar Produtos */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Adicionar Produtos
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-2">
                    <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Selecione um produto" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.name} - {product.sku} - R$ {product.price?.toFixed(2)}
                            {!isVendedor && ` (Custo: R$ ${product.cost?.toFixed(2)})`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button onClick={addProductToQuote} disabled={!selectedProduct}>
                      <Plus className="h-4 w-4 mr-1" />
                      Adicionar
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Itens do Orçamento */}
              {items.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Calculator className="h-5 w-5" />
                      Itens do Orçamento
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {items.map((item) => (
                        <div key={item.id} className="grid grid-cols-12 gap-2 items-end p-3 border rounded-lg">
                          <div className="col-span-4">
                            <Label className="text-xs">Produto</Label>
                            <p className="font-medium">{item.product_name}</p>
                            <p className="text-xs text-muted-foreground">SKU: {item.product_sku}</p>
                          </div>
                          <div className="col-span-2">
                            <Label>Qtd</Label>
                            <Input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => updateItem(item.id, 'quantity', Number(e.target.value))}
                            />
                          </div>
                          <div className="col-span-2">
                            <Label>Valor Unit.</Label>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.unit_price}
                              onChange={(e) => updateItem(item.id, 'unit_price', Number(e.target.value))}
                            />
                          </div>
                          <div className="col-span-1">
                            <Label>Desc. %</Label>
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              value={item.discount_percent}
                              onChange={(e) => updateItem(item.id, 'discount_percent', Number(e.target.value))}
                            />
                          </div>
                          <div className="col-span-2">
                            <Label>Total</Label>
                            <Input
                              value={`R$ ${item.total.toFixed(2)}`}
                              disabled
                            />
                          </div>
                          <div className="col-span-1">
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => removeItem(item.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Totais */}
                    <div className="mt-6 space-y-2 border-t pt-4">
                      <div className="flex justify-between text-lg">
                        <span>Subtotal:</span>
                        <span>R$ {calculateSubtotal().toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span>Desconto Adicional:</span>
                        <div className="flex items-center gap-2">
                          <span>R$</span>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={quotationForm.discount}
                            onChange={(e) => setQuotationForm(prev => ({ ...prev, discount: Number(e.target.value) }))}
                            className="w-32"
                          />
                        </div>
                      </div>
                      <div className="flex justify-between font-bold text-xl border-t pt-2">
                        <span>TOTAL:</span>
                        <span>R$ {calculateTotal().toFixed(2)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Observações */}
              <Card>
                <CardContent className="pt-6">
                  <Label htmlFor="observations">Observações</Label>
                  <Textarea
                    id="observations"
                    value={quotationForm.observations}
                    onChange={(e) => setQuotationForm(prev => ({ ...prev, observations: e.target.value }))}
                    placeholder="Informações adicionais, prazos de entrega, garantias..."
                    rows={3}
                  />
                </CardContent>
              </Card>

              {/* Ações */}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleCreateQuotation} disabled={createQuotationMutation.isPending}>
                  {createQuotationMutation.isPending ? 'Criando...' : 'Criar Orçamento'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Lista de Orçamentos */}
      <div className="grid gap-4">
        {quotations.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhum orçamento ainda</h3>
              <p className="text-muted-foreground mb-4">
                Crie seu primeiro orçamento para começar a gerenciar suas propostas comerciais.
              </p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Criar Primeiro Orçamento
              </Button>
            </CardContent>
          </Card>
        ) : (
          quotations.map((quotation: any) => (
            <Card key={quotation.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div>
                      <h3 className="font-semibold">{quotation.number}</h3>
                      <p className="text-sm text-muted-foreground">{quotation.customer_name}</p>
                      <p className="text-xs text-muted-foreground">{quotation.customer_phone}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(quotation.created_at).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <Badge {...getStatusBadge(quotation.status)}>
                      {getStatusBadge(quotation.status).label}
                    </Badge>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-lg font-bold">R$ {quotation.total?.toFixed(2)}</p>
                    <p className="text-sm text-muted-foreground">
                      {quotation.quote_items?.length || 0} item{(quotation.quote_items?.length || 0) > 1 ? 's' : ''}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setSelectedQuotation(quotation);
                        setItems(quotation.quote_items || []);
                        generatePDF(quotation);
                      }}
                    >
                      <Download className="h-4 w-4 mr-1" />
                      PDF
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={handlePrint}
                    >
                      <Printer className="h-4 w-4 mr-1" />
                      Imprimir
                    </Button>
                    <Button variant="outline" size="sm">
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm">
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default QuotationModule;
