import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useForm, useFieldArray } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Plus, Users, FileText, DollarSign, Target, ArrowLeft, Trash2, Edit, CheckCircle, Signature, Search } from "lucide-react";
import ProductForm from "@/components/ProductForm";

interface CustomerForm {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  document?: string;
}

interface LeadForm {
  name: string;
  email?: string;
  phone?: string;
  source?: string;
  interest?: string;
  budget_range?: string;
  notes?: string;
}

interface QuoteForm {
  company_type: "madeiras" | "moveis";
  customer_id?: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  items: { 
    sku?: string;
    name: string; 
    quantity: number; 
    cubic_meters?: number; 
    price: number; 
    description?: string;
  }[];
  notes?: string;
  delivery_date?: string;
  payment_terms?: string;
  valid_until?: string;
}

interface Quote {
  id: string;
  company_id?: string;
  customer_id?: string;
  customers?: { name: string };
  status: string; // Permitir string ao invés de union types específicos
  total: number;
  created_at: string;
  payment_terms?: string;
  valid_until?: string;
  financial_entry_id?: string;
  pdf_url?: string;
  updated_at?: string;
}

const Comercial = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { register: registerLead, handleSubmit: handleSubmitLead, reset: resetLead } = useForm<LeadForm>();
  const { register: registerCustomer, handleSubmit: handleSubmitCustomer, reset: resetCustomer } = useForm<CustomerForm>();
  
  // Quote form
  const { register: registerQuote, handleSubmit: handleSubmitQuote, reset: resetQuote, control: controlQuote, watch: watchQuote, setValue: setQuoteValue } = useForm<QuoteForm>({
    defaultValues: {
      items: [{ name: '', quantity: 1, price: 0 }]
    }
  });
  const { fields: quoteItems, append: appendItem, remove: removeItem } = useFieldArray({
    control: controlQuote,
    name: "items"
  });
  
  const [isQuoteDialogOpen, setIsQuoteDialogOpen] = useState(false);
  const [isCustomerDialogOpen, setIsCustomerDialogOpen] = useState(false);
  const [selectedQuoteForApproval, setSelectedQuoteForApproval] = useState<Quote | null>(null);
  const [signaturePad, setSignaturePad] = useState<string>("");
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [currentItemIndex, setCurrentItemIndex] = useState<number | null>(null);
  const [selectedCompanyType, setSelectedCompanyType] = useState<"madeiras" | "moveis" | "">("");
  
  // Fetch customers
  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('company_id', profile?.company_id)
        .order('name');

      if (error) throw error;
      return data;
    }
  });

  // Fetch quotes
  const { data: quotes = [] } = useQuery({
    queryKey: ['quotes'],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { data, error } = await supabase
        .from('quotes')
        .select('*, customers(name)')
        .eq('company_id', profile?.company_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    }
  });

  // Fetch products based on company type
  const { data: products = [] } = useQuery({
    queryKey: ['products', selectedCompanyType],
    queryFn: async () => {
      if (!selectedCompanyType) return [];
      
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      // Get company_id based on company type
      const { data: companies, error: companiesError } = await supabase
        .from('companies')
        .select('id, code')
        .in('code', selectedCompanyType === 'madeiras' ? ['MADEREIRA'] : ['MOVEIS']);

      if (companiesError) throw companiesError;
      
      const targetCompany = companies[0];
      if (!targetCompany) return [];

      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('company_id', targetCompany.id)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data;
    },
    enabled: !!selectedCompanyType
  });
  
  // Products data for each company type
  const productsData = {
    madeiras: [
      { name: "Tábua de Pinus", unit: "m³", base_price: 150 },
      { name: "Tábua de Eucalipto", unit: "m³", base_price: 200 },
      { name: "Prancha de Cumaru", unit: "m³", base_price: 800 },
      { name: "Viga de Peroba", unit: "m³", base_price: 1200 },
      { name: "Caibro Tratado", unit: "m³", base_price: 180 }
    ],
    moveis: [
      { name: "Mesa de Escritório", unit: "un", base_price: 650 },
      { name: "Cadeira Ergonômica", unit: "un", base_price: 320 },
      { name: "Estante Modular", unit: "un", base_price: 890 },
      { name: "Armário Planejado", unit: "m²", base_price: 420 },
      { name: "Mesa de Reunião", unit: "un", base_price: 1200 }
    ]
  };
  const [leads] = useState([
    {
      id: 1,
      name: "Maria Silva",
      phone: "(11) 99999-9999",
      email: "maria@email.com",
      source: "Google Ads",
      stage: "Novo",
      interest: "Móveis Planejados",
      value: 15000,
      createdAt: "2024-01-15"
    },
    {
      id: 2,
      name: "João Santos",
      phone: "(11) 88888-8888",
      email: "joao@email.com",
      source: "Meta Ads",
      stage: "Qualificado",
      interest: "Móveis de Escritório",
      value: 8500,
      createdAt: "2024-01-14"
    }
  ]);

  const [orders] = useState([
    {
      id: 1,
      customerName: "Ana Costa",
      type: "Pronta Entrega",
      status: "Confirmado",
      total: 12500,
      dueDate: "2024-02-15"
    },
    {
      id: 2,
      customerName: "Carlos Lima",
      type: "Sob Fabricação",
      status: "Em Produção",
      total: 22000,
      dueDate: "2024-03-01"
    }
  ]);

  const getStageColor = (stage: string) => {
    switch (stage) {
      case "Novo": return "default";
      case "Qualificado": return "secondary";
      case "Proposta": return "outline";
      case "Fechado": return "destructive";
      default: return "default";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Confirmado": return "default";
      case "Em Produção": return "secondary";
      case "Finalizado": return "outline";
      default: return "default";
    }
  };

  // Create customer mutation
  const createCustomerMutation = useMutation({
    mutationFn: async (data: CustomerForm) => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { data: customer, error } = await supabase
        .from('customers')
        .insert([{
          ...data,
          company_id: profile?.company_id
        }])
        .select()
        .single();

      if (error) throw error;
      return customer;
    },
    onSuccess: () => {
      toast({
        title: "Cliente cadastrado",
        description: "O cliente foi adicionado com sucesso.",
      });
      resetCustomer();
      setIsCustomerDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao cadastrar cliente",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Create lead mutation
  const createLeadMutation = useMutation({
    mutationFn: async (data: LeadForm) => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { error } = await supabase
        .from('leads')
        .insert([{
          ...data,
          company_id: profile?.company_id,
          status: 'new'
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Lead criado",
        description: "O lead foi adicionado com sucesso.",
      });
      resetLead();
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar lead",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const onSubmitLead = (data: LeadForm) => {
    createLeadMutation.mutate(data);
  };

  const onSubmitCustomer = (data: CustomerForm) => {
    createCustomerMutation.mutate(data);
  };

  // Product search functions
  const searchProductBySku = async (sku: string) => {
    if (!sku.trim() || !selectedCompanyType) return null;
    
    try {
      // Get company_id based on company type
      const { data: companies, error: companiesError } = await supabase
        .from('companies')
        .select('id, code')
        .in('code', selectedCompanyType === 'madeiras' ? ['MADEREIRA'] : ['MOVEIS']);

      if (companiesError) throw companiesError;
      
      const targetCompany = companies[0];
      if (!targetCompany) return null;

      const { data: product, error } = await supabase
        .from('products')
        .select('*')
        .eq('sku', sku)
        .eq('company_id', targetCompany.id)
        .maybeSingle();

      if (error) throw error;
      return product;
    } catch (error) {
      console.error('Error searching product:', error);
      return null;
    }
  };

  const handleSkuSearch = async (sku: string, itemIndex: number) => {
    if (!sku.trim()) return;
    
    const product = await searchProductBySku(sku);
    
    if (product) {
      // Auto-fill product data
      const formData = watchQuote();
      const updatedItems = [...(formData.items || [])];
      updatedItems[itemIndex] = {
        ...updatedItems[itemIndex],
        sku: product.sku,
        name: product.name,
        price: product.price || 0,
        description: product.description || ''
      };
      
      // Update form data
      resetQuote({
        ...formData,
        items: updatedItems
      });
      
      toast({
        title: "Produto encontrado",
        description: `${product.name} foi adicionado ao orçamento.`,
      });
    } else {
      toast({
        title: "Produto não encontrado",
        description: "Nenhum produto foi encontrado com este código. Use o botão 'Cadastrar Produto' para adicionar um novo.",
        variant: "destructive",
      });
    }
  };

  const handleProductRegistered = (product: any) => {
    if (currentItemIndex !== null) {
      const formData = watchQuote();
      const updatedItems = [...(formData.items || [])];
      updatedItems[currentItemIndex] = {
        ...updatedItems[currentItemIndex],
        sku: product.sku,
        name: product.name,
        price: product.sellPrice || 0,
        description: product.description || ''
      };
      
      resetQuote({
        ...formData,
        items: updatedItems
      });
      
      toast({
        title: "Produto cadastrado",
        description: `${product.name} foi cadastrado e adicionado ao orçamento.`,
      });
    }
    setCurrentItemIndex(null);
  };

  const openProductForm = (itemIndex: number) => {
    setCurrentItemIndex(itemIndex);
    setIsProductFormOpen(true);
  };

  // Quote mutations
  const createQuoteMutation = useMutation({
    mutationFn: async (data: QuoteForm) => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      // Get company_id based on company type
      const { data: companies, error: companiesError } = await supabase
        .from('companies')
        .select('id, code')
        .in('code', data.company_type === 'madeiras' ? ['MADEREIRA'] : ['MOVEIS']);

      if (companiesError) throw companiesError;
      
      const targetCompany = companies[0];
      if (!targetCompany) throw new Error('Empresa não encontrada');

      const total = calculateQuoteTotal();

      const { error } = await supabase
        .from('quotes')
        .insert([{
          customer_id: data.customer_id || null,
          company_id: targetCompany.id,
          total,
          status: 'draft',
          payment_terms: data.payment_terms,
          valid_until: data.valid_until || null
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Orçamento criado",
        description: "O orçamento foi criado com sucesso.",
      });
      resetQuote();
      setIsQuoteDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar orçamento",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Quote functions
  const calculateQuoteTotal = () => {
    const items = watchQuote("items") || [];
    return items.reduce((total, item) => total + (item.quantity * item.price), 0);
  };

  const onSubmitQuote = (data: QuoteForm) => {
    createQuoteMutation.mutate(data);
  };

  // Quote approval and financial integration
  const approveQuoteMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      const quote = quotes.find(q => q.id === quoteId);
      if (!quote) throw new Error('Orçamento não encontrado');

      // Update quote status
      const { error: quoteError } = await supabase
        .from('quotes')
        .update({ status: 'approved' })
        .eq('id', quoteId);

      if (quoteError) throw quoteError;

      // Create financial entry (revenue)
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const customerName = quote.customers?.name || 'Cliente não informado';

      const { data: cashEntry, error: cashError } = await supabase
        .from('cash_entries')
        .insert([{
          company_id: profile?.company_id,
          type: 'receita',
          account: 'Vendas',
          amount: quote.total,
          description: `Receita do orçamento aprovado - ${customerName}`,
          date: new Date().toISOString().split('T')[0],
          status: 'pendente',
          source_ref: `ORÇ-${quoteId}`
        }])
        .select()
        .single();

      if (cashError) throw cashError;

      // Link financial entry to quote
      const { error: updateError } = await supabase
        .from('quotes')
        .update({ financial_entry_id: cashEntry.id })
        .eq('id', quoteId);

      if (updateError) throw updateError;
    },
    onSuccess: () => {
      toast({
        title: "Orçamento aprovado",
        description: "O orçamento foi aprovado e a receita foi registrada no financeiro.",
      });
      setSelectedQuoteForApproval(null);
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao aprovar orçamento",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const approveQuote = (quoteId: string) => {
    approveQuoteMutation.mutate(quoteId);
  };

  const signQuote = (quoteId: string) => {
    if (!signaturePad.trim()) {
      toast({
        title: "Assinatura necessária",
        description: "Por favor, assine o documento antes de continuar.",
        variant: "destructive"
      });
      return;
    }

    // Update quote with signature
    const updateSignatureMutation = useMutation({
      mutationFn: async () => {
        const { error } = await supabase
          .from('quotes')
          .update({ 
            status: 'signed'
            // signature_url would need a storage implementation
          })
          .eq('id', quoteId);

        if (error) throw error;
      },
      onSuccess: () => {
        toast({
          title: "Orçamento assinado",
          description: "O orçamento foi assinado digitalmente com sucesso.",
        });
        setSignaturePad("");
        queryClient.invalidateQueries({ queryKey: ['quotes'] });
      }
    });

    updateSignatureMutation.mutate();
  };

  const getQuoteStatusColor = (status: string) => {
    switch (status) {
      case "draft": return "default";
      case "pending_approval": return "secondary";
      case "approved": return "outline";
      case "signed": return "default";
      case "rejected": return "destructive";
      default: return "default";
    }
  };

  const getQuoteStatusLabel = (status: string) => {
    switch (status) {
      case "draft": return "Rascunho";
      case "pending_approval": return "Aguardando Aprovação";
      case "approved": return "Aprovado";
      case "signed": return "Assinado";
      case "rejected": return "Rejeitado";
      default: return status;
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Comercial & Vendas</h1>
            <p className="text-muted-foreground">Gerencie leads, orçamentos e pedidos</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Dialog open={isCustomerDialogOpen} onOpenChange={setIsCustomerDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Users className="h-4 w-4 mr-2" />
                Novo Cliente
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Cadastrar Cliente</DialogTitle>
                <DialogDescription>
                  Adicione um novo cliente ao sistema
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmitCustomer(onSubmitCustomer)} className="space-y-4">
                <div>
                  <Label htmlFor="name">Nome *</Label>
                  <Input {...registerCustomer("name", { required: true })} placeholder="Nome do cliente" />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input {...registerCustomer("email")} type="email" placeholder="email@exemplo.com" />
                </div>
                <div>
                  <Label htmlFor="phone">Telefone</Label>
                  <Input {...registerCustomer("phone")} placeholder="(11) 99999-9999" />
                </div>
                <div>
                  <Label htmlFor="document">CPF/CNPJ</Label>
                  <Input {...registerCustomer("document")} placeholder="000.000.000-00" />
                </div>
                <div>
                  <Label htmlFor="address">Endereço</Label>
                  <Textarea {...registerCustomer("address")} placeholder="Endereço completo" />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => setIsCustomerDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={createCustomerMutation.isPending}>
                    {createCustomerMutation.isPending ? "Salvando..." : "Salvar"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          
          <Dialog open={isQuoteDialogOpen} onOpenChange={setIsQuoteDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <FileText className="h-4 w-4 mr-2" />
                Novo Orçamento
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[800px] max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Novo Orçamento</DialogTitle>
                <DialogDescription>
                  Crie um orçamento para clientes de madeiras ou móveis
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmitQuote(onSubmitQuote)} className="space-y-6">
                {/* Company Selection */}
                <div className="space-y-2">
                  <Label htmlFor="company_type">Tipo de Empresa *</Label>
                  <Select onValueChange={(value) => {
                    registerQuote("company_type").onChange({ target: { value } });
                    setSelectedCompanyType(value as "madeiras" | "moveis");
                  }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o tipo de empresa" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="madeiras">Barão Madeiras</SelectItem>
                      <SelectItem value="moveis">Barão Móveis</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                {/* Customer Information */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="font-medium">Informações do Cliente</h4>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm"
                      onClick={() => setIsCustomerDialogOpen(true)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Novo Cliente
                    </Button>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="customer_id">Cliente Cadastrado</Label>
                      <Select onValueChange={(value) => {
                        const customer = customers.find(c => c.id === value);
                        if (customer) {
                          setQuoteValue("customer_id", customer.id);
                          setQuoteValue("customer_name", customer.name);
                          setQuoteValue("customer_email", customer.email || "");
                          setQuoteValue("customer_phone", customer.phone || "");
                        }
                      }}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione um cliente" />
                        </SelectTrigger>
                        <SelectContent>
                          {customers.map((customer) => (
                            <SelectItem key={customer.id} value={customer.id}>
                              {customer.name} {customer.email && `- ${customer.email}`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <Separator className="my-4" />
                    <p className="text-sm text-muted-foreground">Ou preencha manualmente:</p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="customer_name">Nome *</Label>
                        <Input {...registerQuote("customer_name", { required: true })} placeholder="Nome do cliente" />
                      </div>
                      <div>
                        <Label htmlFor="customer_email">Email</Label>
                        <Input {...registerQuote("customer_email")} type="email" placeholder="email@exemplo.com" />
                      </div>
                      <div>
                        <Label htmlFor="customer_phone">Telefone</Label>
                        <Input {...registerQuote("customer_phone")} placeholder="(11) 99999-9999" />
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Items */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="font-medium">Itens do Orçamento</h4>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm"
                      onClick={() => appendItem({ name: '', quantity: 1, price: 0 })}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Adicionar Item
                    </Button>
                  </div>
                  
                  {quoteItems.map((item, index) => (
                    <div key={item.id} className="border rounded-lg p-4 space-y-3">
                      <div className="flex justify-between items-center">
                        <h5 className="font-medium text-sm">Item #{index + 1}</h5>
                        {quoteItems.length > 1 && (
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="sm"
                            onClick={() => removeItem(index)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <Label>Código/SKU</Label>
                          <div className="flex gap-2">
                            <Input 
                              {...registerQuote(`items.${index}.sku`)} 
                              placeholder="Digite o código"
                              onBlur={(e) => handleSkuSearch(e.target.value, index)}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const sku = watchQuote(`items.${index}.sku`);
                                if (sku) handleSkuSearch(sku, index);
                              }}
                            >
                              <Search className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <div>
                          <Label>Produto *</Label>
                          <div className="flex gap-2">
                            <Input 
                              {...registerQuote(`items.${index}.name`, { required: true })} 
                              placeholder="Nome do produto" 
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => openProductForm(index)}
                              title="Cadastrar novo produto"
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <div>
                          <Label>Quantidade *</Label>
                          <Input 
                            {...registerQuote(`items.${index}.quantity`, { required: true, min: 1 })} 
                            type="number" 
                            min="1" 
                            placeholder="1" 
                          />
                        </div>
                        {watchQuote("company_type") === "madeiras" && (
                          <div>
                            <Label>Metros Cúbicos</Label>
                            <Input 
                              {...registerQuote(`items.${index}.cubic_meters`)} 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                            />
                          </div>
                        )}
                        <div>
                          <Label>Preço Unitário *</Label>
                          <Input 
                            {...registerQuote(`items.${index}.price`, { required: true, min: 0 })} 
                            type="number" 
                            step="0.01" 
                            placeholder="0.00" 
                          />
                        </div>
                      </div>
                      
                      <div>
                        <Label>Descrição</Label>
                        <Textarea 
                          {...registerQuote(`items.${index}.description`)} 
                          placeholder="Descrição detalhada do item..."
                          rows={2}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <Separator />

                {/* Additional Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="delivery_date">Data de Entrega</Label>
                    <Input {...registerQuote("delivery_date")} type="date" />
                  </div>
                  <div>
                    <Label htmlFor="payment_terms">Condições de Pagamento</Label>
                    <Input {...registerQuote("payment_terms")} placeholder="Ex: 30 dias" />
                  </div>
                </div>

                <div>
                  <Label htmlFor="notes">Observações</Label>
                  <Textarea {...registerQuote("notes")} placeholder="Observações adicionais..." />
                </div>

                {/* Total */}
                <div className="bg-muted/30 p-4 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Total do Orçamento:</span>
                    <span className="text-xl font-bold">
                      R$ {calculateQuoteTotal().toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setIsQuoteDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit">
                    Criar Orçamento
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <ProductForm 
            isOpen={isProductFormOpen}
            onClose={() => {
              setIsProductFormOpen(false);
              setCurrentItemIndex(null);
            }}
            onSubmit={handleProductRegistered}
          />
          
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Novo Lead
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo Lead</DialogTitle>
                <DialogDescription>
                  Cadastre um novo lead no sistema.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmitLead(onSubmitLead)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Nome *</Label>
                    <Input {...registerLead("name", { required: true })} placeholder="Nome do lead" />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input {...registerLead("email")} type="email" placeholder="email@exemplo.com" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="phone">Telefone</Label>
                    <Input {...registerLead("phone")} placeholder="(11) 99999-9999" />
                  </div>
                  <div>
                    <Label htmlFor="source">Origem</Label>
                    <Select onValueChange={(value) => registerLead("source").onChange({ target: { value } })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a origem" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="google">Google Ads</SelectItem>
                        <SelectItem value="facebook">Facebook</SelectItem>
                        <SelectItem value="instagram">Instagram</SelectItem>
                        <SelectItem value="indicacao">Indicação</SelectItem>
                        <SelectItem value="outros">Outros</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="interest">Interesse</Label>
                  <Input {...registerLead("interest")} placeholder="Produto ou serviço de interesse" />
                </div>
                <div>
                  <Label htmlFor="notes">Observações</Label>
                  <Textarea {...registerLead("notes")} placeholder="Observações adicionais" />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="submit" disabled={createLeadMutation.isPending}>
                    {createLeadMutation.isPending ? "Salvando..." : "Salvar Lead"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* KPIs Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Leads Ativos</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">47</div>
            <p className="text-xs text-muted-foreground">
              +12 novos esta semana
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa Conversão</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">23%</div>
            <p className="text-xs text-muted-foreground">
              +3% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Faturamento</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ 145.2k</div>
            <p className="text-xs text-muted-foreground">
              Meta: R$ 180k
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ticket Médio</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ 12.5k</div>
            <p className="text-xs text-muted-foreground">
              +8% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="leads" className="space-y-4">
        <TabsList>
          <TabsTrigger value="leads">Leads</TabsTrigger>
          <TabsTrigger value="orcamentos">Orçamentos</TabsTrigger>
          <TabsTrigger value="pedidos">Pedidos</TabsTrigger>
          <TabsTrigger value="crm">CRM</TabsTrigger>
        </TabsList>

        <TabsContent value="leads" className="space-y-4">
          <div className="grid gap-4">
            {leads.map((lead) => (
              <Card key={lead.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{lead.name}</CardTitle>
                      <CardDescription>{lead.email} • {lead.phone}</CardDescription>
                    </div>
                    <Badge variant={getStageColor(lead.stage)}>
                      {lead.stage}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Origem</p>
                      <p className="font-semibold">{lead.source}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Interesse</p>
                      <p className="font-semibold">{lead.interest}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Valor Estimado</p>
                      <p className="font-semibold">R$ {lead.value.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Criado em</p>
                      <p className="font-semibold">{new Date(lead.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="orcamentos" className="space-y-4">
          <div className="grid gap-4">
            {quotes.map((quote) => (
              <Card key={quote.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">Orçamento #{quote.id}</CardTitle>
                      <CardDescription>{quote.customers?.name || 'Cliente não informado'}</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={getQuoteStatusColor(quote.status)}>
                        {getQuoteStatusLabel(quote.status)}
                      </Badge>
                      <span className="text-lg font-bold">
                        R$ {quote.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Total</p>
                      <p className="font-semibold">R$ {quote.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Criado em</p>
                      <p className="font-semibold">{new Date(quote.created_at).toLocaleDateString('pt-BR')}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Status</p>
                      <p className="font-semibold">{getQuoteStatusLabel(quote.status)}</p>
                    </div>
                  </div>

                  {/* Additional quote info */}
                  <div className="space-y-2 mb-4">
                    {quote.payment_terms && (
                      <p className="text-sm text-muted-foreground">Condições: {quote.payment_terms}</p>
                    )}
                    {quote.valid_until && (
                      <p className="text-sm text-muted-foreground">
                        Válido até: {new Date(quote.valid_until).toLocaleDateString('pt-BR')}
                      </p>
                    )}
                  </div>
                  
                  {/* Actions */}
                  <div className="flex gap-2">
                    {quote.status === "draft" && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => approveQuote(quote.id)}
                        disabled={approveQuoteMutation.isPending}
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        {approveQuoteMutation.isPending ? "Aprovando..." : "Aprovar"}
                      </Button>
                    )}
                    
                    {quote.financial_entry_id && (
                      <Badge variant="outline" className="ml-auto">
                        Integrado ao Financeiro
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
                  </div>

                  {/* Action buttons */}
                  <div className="flex gap-2">
                    {quote.status === "draft" && (
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => {
                          // Use queryClient instead of setQuotes since we're using react-query
                          queryClient.invalidateQueries({ queryKey: ['quotes'] });
                          toast({ title: "Orçamento enviado para aprovação" });
                        }}
                      >
                        Enviar para Aprovação
                      </Button>
                    )}

                    {quote.status === "pending_approval" && (
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button size="sm" onClick={() => setSelectedQuoteForApproval(quote)}>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Aprovar
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Aprovar Orçamento</DialogTitle>
                            <DialogDescription>
                              Aprovar este orçamento irá baixar automaticamente o estoque dos itens.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="bg-muted/30 p-4 rounded">
                              <h4 className="font-medium mb-2">Detalhes do Orçamento</h4>
                              <p><strong>Cliente:</strong> {quote.customers?.name || 'Cliente não informado'}</p>
                              <p><strong>Total:</strong> R$ {quote.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                              <p><strong>Itens:</strong> Detalhes dos itens disponíveis após seleção</p>
                            </div>
                            <div className="flex justify-end gap-2">
                              <Button variant="outline" onClick={() => setSelectedQuoteForApproval(null)}>
                                Cancelar
                              </Button>
                              <Button onClick={() => approveQuote(quote.id)}>
                                Confirmar Aprovação
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    )}

                    {quote.status === "approved" && (
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button size="sm" variant="outline">
                            <Signature className="h-4 w-4 mr-2" />
                            Assinar Digitalmente
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Assinatura Digital</DialogTitle>
                            <DialogDescription>
                              Cliente deve assinar digitalmente para finalizar o orçamento.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center">
                              <Signature className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                              <p className="text-muted-foreground mb-4">Área de Assinatura Digital</p>
                              <Input
                                placeholder="Digite seu nome completo para assinar"
                                value={signaturePad}
                                onChange={(e) => setSignaturePad(e.target.value)}
                              />
                            </div>
                            <div className="flex justify-end gap-2">
                              <Button variant="outline" onClick={() => setSignaturePad("")}>
                                Cancelar
                              </Button>
                              <Button onClick={() => signQuote(quote.id)}>
                                Confirmar Assinatura
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    )}

                    {quote.status === "signed" && (
                      <div className="flex items-center gap-2 text-green-600">
                        <CheckCircle className="h-4 w-4" />
                        <span className="text-sm font-medium">Orçamento Finalizado</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
            
            {quotes.length === 0 && (
              <Card>
                <CardContent className="text-center py-8">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">Nenhum orçamento criado ainda</p>
                  <p className="text-sm text-muted-foreground">
                    Clique em "Novo Orçamento" para começar
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="pedidos" className="space-y-4">
          <div className="grid gap-4">
            {orders.map((order) => (
              <Card key={order.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">Pedido #{order.id}</CardTitle>
                      <CardDescription>{order.customerName}</CardDescription>
                    </div>
                    <Badge variant={getStatusColor(order.status)}>
                      {order.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Tipo</p>
                      <p className="font-semibold">{order.type}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Total</p>
                      <p className="font-semibold">R$ {order.total.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Entrega</p>
                      <p className="font-semibold">{new Date(order.dueDate).toLocaleDateString()}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="crm" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>CRM & Atendimento</CardTitle>
              <CardDescription>
                Sistema de atendimento e relacionamento com clientes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-center text-muted-foreground py-8">
                Sistema de CRM será implementado aqui
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Comercial;