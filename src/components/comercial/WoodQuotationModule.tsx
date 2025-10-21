import { useState, useMemo } from "react";
import { WOOD_ESSENCES, WOOD_TYPES, WOOD_CALIBERS } from "@/lib/constants/wood";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { toast } from "@/hooks/use-toast";
import { Plus, Trash2, FileText, Check, ChevronsUpDown, UserPlus, AlertTriangle, Printer, Eye, Edit2, ThumbsUp, ThumbsDown, Send, X, FileDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { PaymentTermsSelect } from "./PaymentTermsSelect";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useCompanyScope } from "@/hooks/useCompanyScope";
import { generateWoodQuotationPDF } from "./WoodQuotationPDFGenerator";

interface WoodItem {
  id?: string;
  code: string;
  essence: string;
  type: string;
  caliber: string;
  price: number;
  quantity: number;
  total: number;
  requestedLength?: number;
}

interface AlternativeSuggestion {
  originalLength: number;
  alternativeProduct: any;
  piecesNeeded: number;
  wastePercentage: number;
  rendimento: number;
}

interface Customer {
  id: string;
  name: string;
  document: string;
  phone: string;
  email: string;
  customer_type: string;
}

// Constantes movidas para src/lib/constants/wood.ts

export function WoodQuotationModule() {
  const queryClient = useQueryClient();
  const { data: companyData } = useCompanyScope();
  const userCompany = companyData?.companyId;
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCustomerDialogOpen, setIsCustomerDialogOpen] = useState(false);
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  
  const [quotationForm, setQuotationForm] = useState({
    customer_id: "",
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    valid_until: "",
    payment_terms: "",
    notes: "",
  });

  const [newCustomerForm, setNewCustomerForm] = useState({
    name: "",
    document: "",
    phone: "",
    email: "",
    customer_type: "PF" as "PF" | "PJ",
    street_type: "",
    street_name: "",
    number: "",
    block: "",
    lot: "",
    neighborhood: "",
    condominium: "",
    km: "",
    city: ""
  });

  const [items, setItems] = useState<WoodItem[]>([]);
  const [currentItem, setCurrentItem] = useState<WoodItem>({
    code: "",
    essence: "",
    type: "",
    caliber: "",
    price: 0,
    quantity: 1,
    total: 0,
  });
  const [viewingQuote, setViewingQuote] = useState<any>(null);

  const { data: customers = [] } = useQuery({
    queryKey: ["customers", userCompany],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .eq("company_id", userCompany)
        .order("name");
      if (error) throw error;
      return data as Customer[];
    },
    enabled: !!userCompany,
  });

  // Buscar orçamentos criados
  const { data: quotes = [] } = useQuery({
    queryKey: ["quotes", userCompany],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quotes")
        .select("*, quote_items(*)")
        .eq("company_id", userCompany)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!userCompany,
  });

  // Buscar TODOS os produtos de madeira (com e sem estoque)
  const { data: allWoodProducts = [] } = useQuery({
    queryKey: ["all-wood-products", userCompany],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("company_id", userCompany)
        .or("wood_essence.not.is.null,wood_type.not.is.null,wood_caliber.not.is.null");
      if (error) throw error;
      return data;
    },
    enabled: !!userCompany,
  });

  // Buscar produtos COM estoque (para verificação e alternativas)
  const { data: inStockProducts = [] } = useQuery({
    queryKey: ["wood-products-stock", userCompany],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("company_id", userCompany)
        .or("wood_essence.not.is.null,wood_type.not.is.null,wood_caliber.not.is.null")
        .gt("stock_quantity", 0);
      if (error) throw error;
      return data;
    },
    enabled: !!userCompany,
  });

  // Extrair essências únicas dos produtos cadastrados
  const availableEssences = useMemo(() => {
    const essences = allWoodProducts
      .map(p => p.wood_essence)
      .filter((e): e is string => !!e && e.trim() !== "");
    return Array.from(new Set(essences)).sort();
  }, [allWoodProducts]);

  // Extrair tipos únicos dos produtos cadastrados
  const availableTypes = useMemo(() => {
    const types = allWoodProducts
      .map(p => p.wood_type)
      .filter((t): t is string => !!t && t.trim() !== "");
    return Array.from(new Set(types)).sort();
  }, [allWoodProducts]);

  const createCustomerMutation = useMutation({
    mutationFn: async (customerData: typeof newCustomerForm) => {
      const { data, error } = await supabase
        .from("customers")
        .insert([{
          company_id: userCompany,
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
        }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      setQuotationForm({
        ...quotationForm,
        customer_id: data.id,
        customer_name: data.name,
        customer_phone: data.phone,
      });
      setSelectedCustomerId(data.id);
      setIsCustomerDialogOpen(false);
      toast({ title: "Cliente cadastrado com sucesso!" });
    },
  });

  const createQuoteMutation = useMutation({
    mutationFn: async () => {
      const total = items.reduce((sum, item) => sum + item.total, 0);
      
      // Preparar itens no formato correto
      const quoteItems = items.map((item) => ({
        product_name: `${item.essence} - ${item.type} - ${item.caliber}`,
        quantity: item.quantity,
        unit_price: item.price,
        total_price: item.total,
        description: item.code || ''
      }));

      // Chamar RPC para criar orçamento com itens transacionalmente
      const { data: quoteId, error } = await supabase
        .rpc('create_quote_with_items', {
          p_company_id: userCompany,
          p_customer_id: quotationForm.customer_id || null,
          p_quote_type: 'wood',
          p_total: total,
          p_status: 'draft',
          p_notes: quotationForm.notes || '',
          p_items: quoteItems
        });

      if (error) throw error;

      // Atualizar o orçamento com dados adicionais - converter strings vazias para null
      const { error: updateError } = await supabase
        .from('quotes')
        .update({
          total: total,
          total_value: total,
          customer_name: quotationForm.customer_name || null,
          customer_phone: quotationForm.customer_phone || null,
          customer_email: quotationForm.customer_email || null,
          payment_terms: quotationForm.payment_terms || null,
          valid_until: quotationForm.valid_until || null,
        })
        .eq('id', quoteId);

      if (updateError) throw updateError;

      return { id: quoteId };
    },
    onSuccess: () => {
      toast({ title: "Orçamento criado com sucesso!" });
      queryClient.invalidateQueries({ queryKey: ["quotes", userCompany, 'wood'] });
      setQuotationForm({
        customer_id: "",
        customer_name: "",
        customer_phone: "",
        customer_email: "",
        valid_until: "",
        payment_terms: "",
        notes: "",
      });
      setItems([]);
      setIsDialogOpen(false);
    },
  });

  // Atualizar status do orçamento
  const updateQuoteStatusMutation = useMutation({
    mutationFn: async ({ quoteId, status }: { quoteId: string; status: string }) => {
      const { error } = await supabase
        .from("quotes")
        .update({ status })
        .eq("id", quoteId);
      if (error) throw error;

      // Se ganho, criar itens de produção baseado nos itens do orçamento
      if (status === "approved") {
        const quote = quotes.find(q => q.id === quoteId);
        if (quote && quote.quote_items) {
          const productionItems = quote.quote_items.map((item: any) => ({
            company_id: userCompany,
            product_name: item.product_name,
            quantity: item.quantity,
            status: "aguardando",
            execution_process: item.observations || "Produzir conforme especificações do produto",
          }));
          
          const { error: prodError } = await supabase
            .from("production_orders")
            .insert(productionItems);
          if (prodError) throw prodError;
        }
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["quotes", userCompany, 'wood'] });
      queryClient.invalidateQueries({ queryKey: ["production_orders"] });
      const statusLabel = variables.status === "approved" ? "ganho" : "perdido";
      toast({ 
        title: `Orçamento marcado como ${statusLabel}!`,
        description: variables.status === "approved" ? "Ordem de produção criada." : undefined
      });
    },
  });

  // Enviar para CRM
  const sendToCRMMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      const quote = quotes.find(q => q.id === quoteId);
      if (!quote) throw new Error("Orçamento não encontrado");

      // Criar/atualizar lead no CRM
      const { error } = await supabase
        .from("commercial_leads")
        .upsert({
          company_id: userCompany,
          name: quote.customer_name,
          phone: quote.customer_phone,
          stage: "proposta",
          value: quote.total_value,
          notes: `Orçamento #${quote.id} enviado para CRM`,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Enviado para CRM com sucesso!" });
    },
  });

  // Excluir orçamento
  const deleteQuoteMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      // Primeiro deleta os itens do orçamento
      const { error: itemsError } = await supabase
        .from("quote_items")
        .delete()
        .eq("quote_id", quoteId);
      
      if (itemsError) throw itemsError;

      // Depois deleta o orçamento
      const { error } = await supabase
        .from("quotes")
        .delete()
        .eq("id", quoteId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      toast({
        title: "Orçamento excluído",
        description: "O orçamento foi excluído com sucesso",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao excluir orçamento",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleExportPDF = async (quote: any) => {
    try {
      // Buscar dados completos do cliente
      let customerAddress = '';
      if (quote.customer_id) {
        const { data: customer } = await supabase
          .from('customers')
          .select('*')
          .eq('id', quote.customer_id)
          .single();

        if (customer) {
          const parts = [];
          if (customer.street_type && customer.street_name) {
            parts.push(`${customer.street_type} ${customer.street_name}`);
          }
          if (customer.number) parts.push(`nº ${customer.number}`);
          if (customer.block) parts.push(`Quadra ${customer.block}`);
          if (customer.lot) parts.push(`Lote ${customer.lot}`);
          if (customer.km) parts.push(`KM ${customer.km}`);
          if (customer.condominium) parts.push(`Cond. ${customer.condominium}`);
          if (customer.neighborhood) parts.push(customer.neighborhood);
          if (customer.city) parts.push(customer.city);
          customerAddress = parts.join(', ');
        }
      }

      const pdfData = {
        number: quote.id.slice(0, 8).toUpperCase(),
        created_at: quote.created_at,
        valid_until: quote.valid_until,
        customer_name: quote.customer_name,
        customer_phone: quote.customer_phone,
        customer_email: quote.customer_email,
        customer_address: customerAddress,
        quote_items: quote.quote_items || [],
        total: quote.total || quote.total_value || 0,
        payment_terms: quote.payment_terms,
        observations: quote.notes,
      };

      await generateWoodQuotationPDF(pdfData, 'download');
      
      toast({
        title: "PDF gerado com sucesso!",
        description: "A proposta comercial foi baixada.",
      });
    } catch (error: any) {
      toast({
        title: "Erro ao gerar PDF",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  // Função auxiliar para extrair comprimento da bitola (ex: "5x10x300" => 3.00m)
  const extractLengthFromCaliber = (caliber: string): number | null => {
    const parts = caliber.split('x');
    if (parts.length === 3) {
      const lengthCm = parseFloat(parts[2]);
      if (!isNaN(lengthCm)) {
        return lengthCm / 100; // Converter cm para metros
      }
    }
    return null;
  };

  // Filtrar bitolas baseado em essência e tipo selecionados (TODAS, com status de estoque)
  const availableCalibers = allWoodProducts
    .filter((p) => {
      // Se nenhum filtro foi aplicado, mostrar todos com caliber
      if (!currentItem.essence && !currentItem.type) {
        return p.wood_caliber;
      }
      
      const matchEssence = !currentItem.essence || p.wood_essence === currentItem.essence;
      const matchType = !currentItem.type || p.wood_type === currentItem.type;
      return matchEssence && matchType && p.wood_caliber;
    })
    .map((p) => {
      const hasStock = (p.stock_quantity || 0) > 0;
      const lengthInCaliber = extractLengthFromCaliber(p.wood_caliber || "");
      
      return {
        caliber: p.wood_caliber || "",
        price: p.price || 0,
        code: p.sku || p.id,
        hasStock,
        stockQuantity: p.stock_quantity || 0,
        length: lengthInCaliber || p.wood_length || 0, // Prioriza comprimento da bitola
        hasLengthInName: lengthInCaliber !== null, // Flag para saber se bitola já tem comprimento
        productId: p.id,
        productName: p.name, // Adicionar nome do produto
      };
    })
    .filter((item, index, self) => 
      item.caliber && self.findIndex(i => i.caliber === item.caliber) === index
    );

  // Verificar se bitola selecionada já tem comprimento no nome
  const selectedCaliberInfo = availableCalibers.find(c => c.caliber === currentItem.caliber);
  const needsLengthInput = selectedCaliberInfo && !selectedCaliberInfo.hasLengthInName;

  // Atualizar preço automaticamente quando selecionar bitola
  const handleCaliberChange = (caliber: string) => {
    const selectedProduct = availableCalibers.find((c) => c.caliber === caliber);
    if (selectedProduct) {
      const total = (selectedProduct.price || 0) * currentItem.quantity;
      
      // Se a bitola já tem comprimento, usar esse comprimento
      const autoLength = selectedProduct.hasLengthInName ? selectedProduct.length : undefined;
      
      setCurrentItem({
        ...currentItem,
        caliber,
        code: selectedProduct.code,
        price: selectedProduct.price || 0,
        total,
        requestedLength: autoLength, // Auto-preencher se bitola tem comprimento
      });
    } else {
      setCurrentItem({ ...currentItem, caliber });
    }
  };

  // Atualizar total quando quantidade mudar
  const handleQuantityChange = (quantity: number) => {
    const total = currentItem.price * quantity;
    setCurrentItem({ ...currentItem, quantity, total });
  };

  // Função para encontrar alternativas de peças maiores
  const findAlternatives = (
    essence: string,
    type: string,
    caliber: string,
    requestedLength: number,
    requestedQuantity: number
  ): AlternativeSuggestion[] => {
    if (!requestedLength || requestedLength <= 0) return [];

    const alternatives = inStockProducts
      .filter((p) => 
        p.wood_essence === essence &&
        p.wood_type === type &&
        p.wood_caliber === caliber &&
        (p.wood_length || 0) > requestedLength &&
        (p.stock_quantity || 0) > 0
      )
      .map((p) => {
        const productLength = p.wood_length || 0;
        const piecesPerAlternative = Math.floor(productLength / requestedLength);
        const piecesNeeded = Math.ceil(requestedQuantity / piecesPerAlternative);
        const waste = (productLength % requestedLength) / productLength;
        
        return {
          originalLength: requestedLength,
          alternativeProduct: p,
          piecesNeeded,
          wastePercentage: waste * 100,
          rendimento: piecesPerAlternative,
        };
      })
      .filter((alt) => (alt.alternativeProduct.stock_quantity || 0) >= alt.piecesNeeded)
      .sort((a, b) => a.wastePercentage - b.wastePercentage);
    
    return alternatives.slice(0, 3); // Máximo 3 sugestões
  };

  // Verificar se a bitola selecionada tem estoque
  const selectedCaliberHasStock = selectedCaliberInfo?.hasStock || false;
  
  // Calcular alternativas se não houver estoque E houver comprimento definido
  const effectiveLength = currentItem.requestedLength || selectedCaliberInfo?.length || 0;
  const alternatives = !selectedCaliberHasStock && currentItem.caliber && currentItem.essence && currentItem.type && effectiveLength > 0
    ? findAlternatives(currentItem.essence, currentItem.type, currentItem.caliber, effectiveLength, currentItem.quantity)
    : [];

  // Função para usar alternativa
  const useAlternative = (alternative: AlternativeSuggestion) => {
    setCurrentItem({
      ...currentItem,
      code: alternative.alternativeProduct.sku || alternative.alternativeProduct.id,
      price: alternative.alternativeProduct.price || 0,
      quantity: alternative.piecesNeeded,
      requestedLength: alternative.alternativeProduct.wood_length,
      total: (alternative.alternativeProduct.price || 0) * alternative.piecesNeeded,
    });
    
    toast({
      title: "Alternativa aplicada!",
      description: `Usando ${alternative.piecesNeeded} peça(s) de ${alternative.alternativeProduct.wood_length}m para corte`,
    });
  };

  const addItem = () => {
    if (!currentItem.code || !currentItem.essence || !currentItem.type || !currentItem.caliber || currentItem.price <= 0) {
      toast({ title: "Preencha todos os campos do item", variant: "destructive" });
      return;
    }

    const total = currentItem.price * currentItem.quantity;
    setItems([...items, { ...currentItem, total }]);
    setCurrentItem({
      code: "",
      essence: "",
      type: "",
      caliber: "",
      price: 0,
      quantity: 1,
      total: 0,
    });
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleSelectCustomer = (customerId: string) => {
    const customer = customers.find((c) => c.id === customerId);
    if (customer) {
      setSelectedCustomerId(customerId);
      setQuotationForm({
        ...quotationForm,
        customer_id: customer.id,
        customer_name: customer.name,
        customer_phone: customer.phone,
      });
    }
    setCustomerSearchOpen(false);
  };

  const handleCreateCustomer = () => {
    if (!newCustomerForm.name || !newCustomerForm.phone) {
      toast({ title: "Preencha os campos obrigatórios", variant: "destructive" });
      return;
    }
    createCustomerMutation.mutate(newCustomerForm);
  };

  const totalQuotation = items.reduce((sum, item) => sum + item.total, 0);

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; variant: any }> = {
      pending: { label: 'Pendente', variant: 'secondary' },
      approved: { label: 'Ganho', variant: 'default' },
      rejected: { label: 'Perdido', variant: 'destructive' },
      sent: { label: 'Enviado', variant: 'outline' },
    };
    return statusMap[status] || statusMap.pending;
  };

  return (
    <div className="space-y-6">
      {/* Lista de Orçamentos */}
      <Card>
        <CardHeader>
          <CardTitle>Orçamentos Criados</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {quotes.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">Nenhum orçamento criado ainda.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Telefone</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {quotes.map((quote: any) => {
                    const status = getStatusBadge(quote.status);
                    return (
                      <TableRow key={quote.id}>
                        <TableCell className="font-mono text-xs">
                          {quote.id.slice(0, 8).toUpperCase()}
                        </TableCell>
                        <TableCell>{quote.customer_name}</TableCell>
                        <TableCell>{quote.customer_phone}</TableCell>
                        <TableCell className="font-semibold">
                          R$ {quote.total_value.toFixed(2)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={status.variant}>{status.label}</Badge>
                        </TableCell>
                        <TableCell>
                          {new Date(quote.created_at).toLocaleDateString('pt-BR')}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1 justify-end">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setViewingQuote(quote)}
                              title="Visualizar"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleExportPDF(quote)}
                              title="Exportar PDF Profissional"
                            >
                              <FileDown className="h-4 w-4 text-green-600" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => sendToCRMMutation.mutate(quote.id)}
                              title="Enviar para CRM"
                              disabled={quote.status === "approved" || quote.status === "rejected"}
                            >
                              <Send className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => updateQuoteStatusMutation.mutate({ quoteId: quote.id, status: "approved" })}
                              title="Marcar como Ganho"
                              disabled={quote.status === "approved" || quote.status === "rejected"}
                            >
                              <ThumbsUp className="h-4 w-4 text-green-600" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => updateQuoteStatusMutation.mutate({ quoteId: quote.id, status: "rejected" })}
                              title="Marcar como Perdido"
                              disabled={quote.status === "approved" || quote.status === "rejected"}
                            >
                              <ThumbsDown className="h-4 w-4 text-red-600" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => deleteQuoteMutation.mutate(quote.id)}
                              title="Excluir Orçamento"
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Formulário de Novo Orçamento */}
      <Card>
        <CardHeader>
          <CardTitle>Criar Novo Orçamento</CardTitle>
        </CardHeader>
        <CardContent>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full">
                <Plus className="mr-2 h-4 w-4" />
                Novo Orçamento de Madeira
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Criar Orçamento de Madeira</DialogTitle>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Cliente *</Label>
                    <div className="flex gap-2">
                      <Popover open={customerSearchOpen} onOpenChange={setCustomerSearchOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={customerSearchOpen}
                            className="flex-1 justify-between"
                          >
                            {selectedCustomerId
                              ? customers.find((c) => c.id === selectedCustomerId)?.name
                              : "Selecione o cliente..."}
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
                                  onSelect={() => handleSelectCustomer(customer.id)}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      selectedCustomerId === customer.id ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {customer.name} - {customer.phone}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <Dialog open={isCustomerDialogOpen} onOpenChange={setIsCustomerDialogOpen}>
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
                            <div className="space-y-2">
                              <Label>Tipo de Cliente</Label>
                              <Select
                                value={newCustomerForm.customer_type}
                                onValueChange={(value: "PF" | "PJ") =>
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
                            <div className="space-y-2">
                              <Label>Nome *</Label>
                              <Input
                                value={newCustomerForm.name}
                                onChange={(e) =>
                                  setNewCustomerForm({ ...newCustomerForm, name: e.target.value })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>{newCustomerForm.customer_type === "PF" ? "CPF" : "CNPJ"}</Label>
                              <Input
                                value={newCustomerForm.document}
                                onChange={(e) =>
                                  setNewCustomerForm({ ...newCustomerForm, document: e.target.value })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Telefone *</Label>
                              <Input
                                value={newCustomerForm.phone}
                                onChange={(e) =>
                                  setNewCustomerForm({ ...newCustomerForm, phone: e.target.value })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Email</Label>
                              <Input
                                type="email"
                                value={newCustomerForm.email}
                                onChange={(e) =>
                                  setNewCustomerForm({ ...newCustomerForm, email: e.target.value })
                                }
                              />
                            </div>

                            <div className="text-sm font-semibold text-muted-foreground mt-4">
                              Endereço (Opcional)
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                              <div className="space-y-2">
                                <Label>Tipo</Label>
                                <Select
                                  value={newCustomerForm.street_type}
                                  onValueChange={(value) => setNewCustomerForm({ ...newCustomerForm, street_type: value })}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Tipo" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="Rua">Rua</SelectItem>
                                    <SelectItem value="Avenida">Avenida</SelectItem>
                                    <SelectItem value="Rodovia">Rodovia</SelectItem>
                                    <SelectItem value="Estrada">Estrada</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="col-span-2 space-y-2">
                                <Label>Nome</Label>
                                <Input
                                  value={newCustomerForm.street_name}
                                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, street_name: e.target.value })}
                                  placeholder="Nome da rua/avenida"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-4 gap-2">
                              <div className="space-y-2">
                                <Label>Número</Label>
                                <Input
                                  value={newCustomerForm.number}
                                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, number: e.target.value })}
                                  placeholder="123"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label>Quadra</Label>
                                <Input
                                  value={newCustomerForm.block}
                                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, block: e.target.value })}
                                  placeholder="A"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label>Lote</Label>
                                <Input
                                  value={newCustomerForm.lot}
                                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, lot: e.target.value })}
                                  placeholder="15"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label>KM</Label>
                                <Input
                                  value={newCustomerForm.km}
                                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, km: e.target.value })}
                                  placeholder="12.5"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-2">
                                <Label>Bairro</Label>
                                <Input
                                  value={newCustomerForm.neighborhood}
                                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, neighborhood: e.target.value })}
                                  placeholder="Nome do bairro"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label>Condomínio</Label>
                                <Input
                                  value={newCustomerForm.condominium}
                                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, condominium: e.target.value })}
                                  placeholder="Nome do condomínio"
                                />
                              </div>
                            </div>

                            <div className="space-y-2">
                              <Label>Cidade</Label>
                              <Input
                                value={newCustomerForm.city}
                                onChange={(e) => setNewCustomerForm({ ...newCustomerForm, city: e.target.value })}
                                placeholder="Nome da cidade"
                              />
                            </div>

                            <Button onClick={handleCreateCustomer} className="w-full">
                              Cadastrar Cliente
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Telefone</Label>
                    <Input
                      value={quotationForm.customer_phone}
                      onChange={(e) =>
                        setQuotationForm({ ...quotationForm, customer_phone: e.target.value })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Válido até</Label>
                    <Input
                      type="date"
                      value={quotationForm.valid_until}
                      onChange={(e) =>
                        setQuotationForm({ ...quotationForm, valid_until: e.target.value })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Condições de Pagamento</Label>
                    <PaymentTermsSelect
                      value={quotationForm.payment_terms}
                      onValueChange={(value) =>
                        setQuotationForm({ ...quotationForm, payment_terms: value })
                      }
                      companyId={userCompany}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Observações</Label>
                  <Input
                    value={quotationForm.notes}
                    onChange={(e) =>
                      setQuotationForm({ ...quotationForm, notes: e.target.value })
                    }
                  />
                </div>

                <div className="border-t pt-4">
                  <h3 className="font-semibold mb-4">Adicionar Item</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Código *</Label>
                      <Input
                        value={currentItem.code}
                        onChange={(e) => setCurrentItem({ ...currentItem, code: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Essência *</Label>
                      <Select
                        value={currentItem.essence}
                        onValueChange={(value) => setCurrentItem({ ...currentItem, essence: value, caliber: "" })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent className="z-[100] bg-background">
                          {availableEssences.map((essence) => (
                            <SelectItem key={essence} value={essence}>
                              {essence}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Tipo *</Label>
                      <Select
                        value={currentItem.type}
                        onValueChange={(value) => setCurrentItem({ ...currentItem, type: value, caliber: "" })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent className="z-[100] bg-background">
                          {availableTypes.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Bitola *</Label>
                      <Select
                        value={currentItem.caliber}
                        onValueChange={handleCaliberChange}
                        disabled={availableCalibers.length === 0}
                      >
                        <SelectTrigger className={!selectedCaliberHasStock && currentItem.caliber ? "border-red-500" : ""}>
                          <SelectValue placeholder={
                            availableCalibers.length === 0 
                              ? "Selecione essência e tipo primeiro" 
                              : "Selecione a bitola"
                          } />
                        </SelectTrigger>
                        <SelectContent className="z-[100] bg-background">
                          {availableCalibers.length > 0 ? (
                            availableCalibers.map((item) => (
                              <SelectItem 
                                key={item.caliber} 
                                value={item.caliber}
                                className={cn(
                                  "cursor-pointer",
                                  !item.hasStock && "text-red-600"
                                )}
                              >
                                <div className="flex items-center justify-between w-full gap-2">
                                  <div className="flex flex-col items-start">
                                    <span className="font-medium">{item.caliber}</span>
                                    {item.productName && (
                                      <span className="text-xs text-muted-foreground">{item.productName}</span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2">
                                    {!item.hasStock && (
                                      <Badge variant="destructive" className="text-xs">
                                        SEM ESTOQUE
                                      </Badge>
                                    )}
                                    {item.hasStock && (
                                      <span className="text-xs text-green-600 font-medium">
                                        {item.stockQuantity} un
                                      </span>
                                    )}
                                    <span className="text-xs text-muted-foreground">
                                      R$ {item.price.toFixed(2)}
                                    </span>
                                  </div>
                                </div>
                              </SelectItem>
                            ))
                          ) : (
                            <SelectItem value="no-stock" disabled>
                              Nenhuma bitola disponível
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                      {currentItem.essence && currentItem.type && (
                        <p className="text-xs text-muted-foreground">
                          {availableCalibers.length} bitola(s) disponível(is) para {currentItem.essence} - {currentItem.type}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label>Quantidade *</Label>
                      <Input
                        type="number"
                        min="1"
                        value={currentItem.quantity}
                        onChange={(e) => handleQuantityChange(parseFloat(e.target.value) || 1)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Preço Unitário (R$) *</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={currentItem.price}
                        readOnly
                        className="bg-muted"
                      />
                    </div>

                    {needsLengthInput && (
                      <div className="space-y-2">
                        <Label>Comprimento Desejado (m)</Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.1"
                          value={currentItem.requestedLength || ""}
                          onChange={(e) => setCurrentItem({ ...currentItem, requestedLength: parseFloat(e.target.value) || 0 })}
                          placeholder="Ex: 2.5, 3.0, 5.0"
                        />
                      </div>
                    )}
                    
                    {selectedCaliberInfo?.hasLengthInName && (
                      <div className="col-span-2">
                        <Alert>
                          <AlertTriangle className="h-4 w-4" />
                          <AlertTitle>Comprimento Pré-definido</AlertTitle>
                          <AlertDescription>
                            Esta bitola já possui comprimento de <strong>{selectedCaliberInfo.length}m</strong> cadastrado.
                          </AlertDescription>
                        </Alert>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label>Preço Total (R$)</Label>
                      <Input
                        type="number"
                        value={currentItem.total.toFixed(2)}
                        readOnly
                        className="bg-muted font-semibold"
                      />
                    </div>
                  </div>

                  {/* Alerta de sem estoque com sugestões */}
                  {!selectedCaliberHasStock && currentItem.caliber && (
                    <Alert className="mt-4">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertTitle>Produto sem estoque!</AlertTitle>
                      <AlertDescription>
                        {needsLengthInput && !currentItem.requestedLength ? (
                          <p className="text-sm mt-2">
                            Informe o comprimento desejado para ver sugestões de alternativas.
                          </p>
                        ) : alternatives.length > 0 ? (
                          <div className="mt-2 space-y-2">
                            <p className="font-semibold">Sugestões de peças alternativas (podem ser cortadas):</p>
                            {alternatives.map((alt, idx) => (
                              <div key={idx} className="p-3 bg-green-50 dark:bg-green-950 rounded border border-green-200 dark:border-green-800">
                                <p className="text-sm font-medium">
                                  ✅ Usar <strong>{alt.piecesNeeded} peça(s)</strong> de{" "}
                                  <strong>{alt.alternativeProduct.wood_length}m</strong>
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  • Rende {alt.rendimento} peça(s) de {alt.originalLength}m cada
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  • Sobra: {alt.wastePercentage.toFixed(1)}% por peça
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  • Estoque disponível: {alt.alternativeProduct.stock_quantity} peças
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  • Preço: R$ {(alt.alternativeProduct.price || 0).toFixed(2)}/un
                                </p>
                                <Button 
                                  size="sm" 
                                  variant="outline" 
                                  className="mt-2"
                                  onClick={() => useAlternative(alt)}
                                  type="button"
                                >
                                  Usar esta alternativa
                                </Button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm mt-2">
                            {currentItem.requestedLength 
                              ? "Não há peças maiores disponíveis para corte. Você pode encomendar este produto."
                              : "Informe o comprimento desejado para ver sugestões de alternativas."}
                          </p>
                        )}
                      </AlertDescription>
                    </Alert>
                  )}

                  <Button onClick={addItem} className="mt-4">
                    <Plus className="mr-2 h-4 w-4" />
                    Adicionar Item
                  </Button>
                </div>

                {items.length > 0 && (
                  <div className="border-t pt-4">
                    <h3 className="font-semibold mb-4">Itens do Orçamento</h3>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Código</TableHead>
                          <TableHead>Essência</TableHead>
                          <TableHead>Tipo</TableHead>
                          <TableHead>Bitola</TableHead>
                          <TableHead>Qtd</TableHead>
                          <TableHead>Preço Unit.</TableHead>
                          <TableHead>Total</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {items.map((item, index) => (
                          <TableRow key={index}>
                            <TableCell>{item.code}</TableCell>
                            <TableCell>{item.essence}</TableCell>
                            <TableCell>{item.type}</TableCell>
                            <TableCell>{item.caliber}</TableCell>
                            <TableCell>{item.quantity}</TableCell>
                            <TableCell>R$ {item.price.toFixed(2)}</TableCell>
                            <TableCell>R$ {item.total.toFixed(2)}</TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeItem(index)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <div className="text-right mt-4">
                      <p className="text-lg font-semibold">
                        Total: R$ {totalQuotation.toFixed(2)}
                      </p>
                    </div>
                  </div>
                )}

                <Button
                  onClick={() => createQuoteMutation.mutate()}
                  disabled={items.length === 0 || !quotationForm.customer_name}
                  className="w-full"
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Criar Orçamento
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      {/* Modal de Visualização do Orçamento */}
      <Dialog open={!!viewingQuote} onOpenChange={() => setViewingQuote(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Orçamento #{viewingQuote?.id?.slice(0, 8).toUpperCase()}</span>
              <Button size="sm" variant="ghost" onClick={() => setViewingQuote(null)}>
                <X className="h-4 w-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>
          
          {viewingQuote && (
            <div className="space-y-6">
              {/* Informações do Cliente */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                <div>
                  <Label className="text-muted-foreground">Cliente</Label>
                  <p className="font-medium">{viewingQuote.customer_name}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Data</Label>
                  <p>{new Date(viewingQuote.created_at).toLocaleDateString('pt-BR')}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Telefone</Label>
                  <p>{viewingQuote.customer_phone || '-'}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Status</Label>
                  <Badge variant={getStatusBadge(viewingQuote.status).variant}>
                    {getStatusBadge(viewingQuote.status).label}
                  </Badge>
                </div>
              </div>

              {/* Itens do Orçamento */}
              <div>
                <h3 className="font-semibold mb-3">Itens do Orçamento</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Código</TableHead>
                      <TableHead>Produto</TableHead>
                      <TableHead className="text-right">Quantidade</TableHead>
                      <TableHead className="text-right">Preço Unit.</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewingQuote.quote_items?.map((item: any, idx: number) => (
                      <TableRow key={idx}>
                        <TableCell className="font-mono text-xs">{item.product_code}</TableCell>
                        <TableCell>{item.product_name}</TableCell>
                        <TableCell className="text-right">{item.quantity}</TableCell>
                        <TableCell className="text-right">
                          R$ {Number(item.unit_price).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          R$ {Number(item.total_price).toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Total */}
              <div className="flex justify-end">
                <div className="bg-primary/10 p-4 rounded-lg">
                  <Label className="text-muted-foreground">Valor Total</Label>
                  <p className="text-2xl font-bold text-primary">
                    R$ {Number(viewingQuote.total || viewingQuote.total_value || 0).toFixed(2)}
                  </p>
                </div>
              </div>

              {/* Condições de Pagamento */}
              {viewingQuote.payment_terms && (
                <div className="p-4 bg-muted rounded-lg">
                  <Label className="text-muted-foreground">Condições de Pagamento</Label>
                  <p className="mt-1">{viewingQuote.payment_terms}</p>
                </div>
              )}

              {/* Observações */}
              {viewingQuote.notes && (
                <div className="p-4 bg-muted rounded-lg">
                  <Label className="text-muted-foreground">Observações</Label>
                  <p className="mt-1">{viewingQuote.notes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
