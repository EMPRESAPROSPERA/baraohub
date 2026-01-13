import React, { useState, useEffect } from 'react';
import { pdf } from '@react-pdf/renderer';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Badge } from "@/core/ui/library/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/core/ui/library/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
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
  ThumbsUp,
  ThumbsDown,
  Wrench
} from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { cn } from "@/core/ui/utils";
import { TABLES } from "@/core/utils/supabase-tables";
import { PaymentTermsSelect } from '@/modules/comercial/crm/nicho/madereira/comercial/shared/components/PaymentTermsSelect';
import { formatCPF, formatCNPJ } from '@/core/utils/formatUtils';
import { QuotationViewDialog } from './QuotationViewDialog';
import { WoodQuotationModule } from "./WoodQuotationModule";
import { useFinancialIntegration } from "@/modules/financeiro/financeiro/hooks/useFinancialIntegration";
import { usePricingCalculation } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-madeiras/hooks/usePricingCalculation";
import { MadereiraOrderPDF, MadereiraProposalPDF } from '@/modules/gestao/comercial/nicho/madereira/components/MadereiraPDFTemplates';
import { QuotationFormDialog } from './QuotationFormDialog';

interface FurnitureItem {
  id: string;
  furniture_type: string;
  dimensions: string;
  essence: string;
  height?: string; // Altura / Espessura
  width?: string;  // Largura
  length?: string; // Comprimento
  gauge?: string;  // Mantido para compatibilidade, mas preterido
  size?: string;   // Mantido para compatibilidade, mas preterido
  finish: string;
  doors: number;
  accessories: string;
  unit_price: number;
  quantity: number;
  total: number;
  unit: string;
  product_id?: string;
  is_custom?: boolean; // NOVO: Flag para produtos a fabricar
  calc_snapshot?: {
    price: number;
    direct_cost: number;
    var_costs: number;
    mc_value: number;
    mc_percent: number;
    markup: number;
    taxes: number;
    fees: number;
    commission: number;
  };
}

interface QuoteItem {
  id?: string;
  quote_id: string;
  product_code?: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  description?: string;
  calc_snapshot?: unknown;
}

interface Quotation {
  id: string;
  number: string;
  customer_id?: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  status: 'draft' | 'sent' | 'approved' | 'rejected' | 'won' | 'lost';
  items: FurnitureItem[];
  quote_items?: QuoteItem[];
  subtotal: number;
  discount: number;
  total: number;
  observations: string;
  notes?: string;
  payment_terms: string;
  valid_until: string;
  created_at: string;
  created_by: string;
}



interface Product {
  id: string;
  name: string;
  furniture_type?: string;
  dimensions?: string;
  finish?: string;
  doors?: number;
  accessories?: string;
  price: number;
  unit_of_measure?: string;
}



const QuotationModule: React.FC = () => {
  const [selectedQuotation, setSelectedQuotation] = useState<Quotation | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  
  // Dialog de Criação/Edição (Unificado)
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [quotationToEdit, setQuotationToEdit] = useState<any>(null); // Dados para edição
  
  const { data: companyData, isAdmin, companies } = useCompanyScope();
  const userCompany = companyData?.companyId;
  const userRole = companyData?.role;
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { calculatePrice } = usePricingCalculation(companyData?.companyId || '');

  const isVendedor = userRole === 'gerente_comercial' || userRole === 'colaborador';





  // Realtime subscription para orçamentos de móveis
  useEffect(() => {
    if (!userCompany) return;

    console.log('[QuotationModule] 🔄 Configurando Realtime para orçamentos');

    const channel = supabase
      .channel('quotations-furniture-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: TABLES.PROPOSALS,
          filter: isAdmin ? undefined : `company_id=eq.${userCompany}`
        },
        (payload) => {
          console.log('[QuotationModule] 🔔 Mudança detectada em orçamentos:', payload);
          queryClient.invalidateQueries({ queryKey: ['quotations', userCompany, userRole] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: TABLES.PROPOSAL_ITEMS
        },
        (payload) => {
          console.log('[QuotationModule] 🔔 Mudança detectada em itens de orçamento:', payload);
          queryClient.invalidateQueries({ queryKey: ['quotations', userCompany, userRole] });
        }
      )
      .subscribe();

    return () => {
      console.log('[QuotationModule] 🔌 Desconectando Realtime');
      supabase.removeChannel(channel);
    };
  }, [userCompany, userRole, isAdmin, queryClient]);

  // Buscar orçamentos reais
  const { data: quotations = [] } = useQuery({
    queryKey: ['quotations', userCompany, userRole],
    queryFn: async () => {
      console.warn('[QuotationModule] 🔍 Buscando orçamentos de MÓVEIS');
      console.warn('[QuotationModule] 👤 Usuário é superadmin?', isAdmin);
      console.warn('[QuotationModule] 📋 Dados completos:', { userCompany, userRole, isAdmin });

      // Query simplificada e direta
      const query = supabase
        .from(TABLES.PROPOSALS)
        .select('*')
        .eq('quote_type', 'furniture'); // Apenas móveis

      if (!isAdmin && userCompany) {
        // Filtro padrão por empresa
        query.eq('hub_company_id', userCompany);
      }

      const { data: quotes, error } = await query.order('created_at', { ascending: false });

      if (error) {
        console.error('[QuotationModule] ❌ Erro ao buscar orçamentos:', error);
        throw error;
      }
      
      console.log(`[QuotationModule] 📋 ${quotes?.length || 0} orçamentos encontrados.`);
      
      console.warn('[QuotationModule] 📊 Resultado da query (sem join):', { 
        dataLength: quotes?.length || 0
      });
      
      if (!quotes || quotes.length === 0) {
        console.warn('[QuotationModule] ⚠️ Nenhum orçamento encontrado');
        return [];
      }

      console.warn('[QuotationModule] ✅ Orçamentos encontrados:', quotes.length);

      // Buscar itens separadamente para evitar ambiguidade de relações
      const quoteIds = quotes.map(q => q.id);
      const { data: items, error: itemsError } = await supabase
        .from(TABLES.PROPOSAL_ITEMS)
        .select('*')
        .in('quote_id', quoteIds);

      if (itemsError) {
        console.error('[QuotationModule] ❌ Erro ao buscar itens:', itemsError);
      } else {
        console.warn('[QuotationModule] 📦 Itens encontrados:', items?.length || 0);
      }

      // Agrupar itens por quote_id
      const itemsByQuoteId = new Map<string, QuoteItem[]>();
      (items || []).forEach(item => {
        if (!itemsByQuoteId.has(item.quote_id)) {
          itemsByQuoteId.set(item.quote_id, []);
        }
        itemsByQuoteId.get(item.quote_id)!.push(item);
      });

      // Buscar clientes separadamente
      const customerIds = quotes
        .map(q => q.customer_id)
        .filter(Boolean) as string[];
      
      let customersMap = new Map<string, any>();
      if (customerIds.length > 0) {
        const { data: customersData } = await supabase
          .from(TABLES.CLIENTES)
          .select('id, name, phone, email')
          .in('id', customerIds);
        
        if (customersData) {
          customersData.forEach(c => {
            customersMap.set(c.id, c);
          });
        }
      }

      // Buscar payment_terms separadamente se houver IDs
      const paymentTermsIds = quotes
        .map(q => q.payment_terms)
        .filter(Boolean);

      let paymentTermsMap = new Map();
      
      if (paymentTermsIds.length > 0) {
        const { data: paymentTermsData } = await supabase
          .from('payment_terms')
          .select('id, name, description')
          .in('id', paymentTermsIds);
        
        if (paymentTermsData) {
          paymentTermsData.forEach(pt => {
            paymentTermsMap.set(pt.id, pt.description || pt.name);
          });
        }
      }

      // Combinar dados
      const dataWithItems = quotes.map((quote) => {
        const customer = customersMap.get(quote.customer_id);
        return {
          ...quote,
          number: `ORC-${new Date(quote.created_at).getFullYear()}-${quote.id.slice(0, 4).toUpperCase()}`,
          quote_items: itemsByQuoteId.get(quote.id) || [],
          customer_name: customer?.name || quote.customer_name || 'Cliente não identificado',
          customer_phone: customer?.phone || quote.customer_phone || '',
          customer_email: customer?.email || quote.customer_email || '',
          payment_terms_description: paymentTermsMap.get(quote.payment_terms) || 'A combinar',
          subtotal: quote.total || 0,
          discount: 0
        };
      });

      console.warn('[QuotationModule] ✅ Dados combinados:', dataWithItems.length);
      return dataWithItems;
    },
    enabled: (!!userCompany || isAdmin === true) && companyData !== undefined
  });





  const { approveQuoteWithFinancialIntegration } = useFinancialIntegration();

  const updateQuotationStatusMutation = useMutation({
    mutationFn: async ({ quoteId, status }: { quoteId: string; status: string }) => {
      const { error } = await supabase
        .from(TABLES.PROPOSALS)
        .update({ status })
        .eq('id', quoteId);
      
      if (error) throw error;

      // Se o status mudou para 'won', integrar com financeiro
      if (status === 'won' && companyData?.companyId) {
        const quote = quotations.find(q => q.id === quoteId);
        if (quote) {
          await approveQuoteWithFinancialIntegration.mutateAsync({
            quoteId,
            amount: quote.total || 0,
            customerName: quote.customer_name || 'Cliente não identificado',
            companyId: companyData.companyId,
            customerId: quote.customer_id,
            quoteItems: quote.quote_items
          });
        }
      }
      
      return quoteId;
    },
    onSuccess: (_, variables) => {
      // ✅ CORRIGIDO: Usar queryKey consistente (userCompany = companyData?.companyId)
      queryClient.invalidateQueries({ queryKey: ['quotations', userCompany, userRole] });
      // Toast específico para status 'won' com orientação clara
      if (variables.status === 'won') {
        toast({
          title: "✅ Orçamento marcado como GANHO!",
          description: "Clique no botão 🔧 para enviar à produção.",
          duration: 6000,
        });
      } else {
        toast({
          title: "Status atualizado",
          description: "O status do orçamento foi atualizado com sucesso",
        });
      }
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro ao atualizar status",
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        variant: "destructive",
      });
    },
  });

  const createProductionOrderMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      const quote = quotations.find(q => q.id === quoteId);
      if (!quote || !companyData?.companyId) {
        throw new Error('Orçamento não encontrado');
      }

      // VALIDAÇÃO DEFENSIVA: Verificar se o orçamento tem itens
      if (!quote.quote_items || quote.quote_items.length === 0) {
        throw new Error('Este orçamento não possui itens. Adicione produtos antes de criar a ordem de serviço.');
      }

      console.warn('🏭 Criando ordem de produção para empresa:', companyData.companyId, companyData.companyCode);
      console.warn('📦 Itens do orçamento:', quote.quote_items.length);

      const productionItems = quote.quote_items.map((item: QuoteItem) => ({
        company_id: companyData.companyId,
        hub_company_id: companyData.companyId, // Manter compatibilidade
        mod_quote_id: quoteId, // ✅ CORREÇÃO: Usar mod_quote_id para consistência com WoodQuotationModule
        mod_customer_id: quote.customer_id, // ✅ CORRIGIDO: Usar campo correto (FK para mod_comercial_clientes)
        customer_id: null, // ✅ Limpar campo antigo (FK para customers_deprecated)
        product_name: item.product_name,
        quantity: item.quantity,
        status: 'aguardando',
        payment_terms: quote.payment_terms,
        quality_notes: `${item.description || ''}\n\nCriado do orçamento ${quote.number}`
      }));

      console.warn('✅ Criando', productionItems.length, 'ordem(ns) de serviço');

      const { error } = await supabase
        .from(TABLES.PRODUCTION_ORDERS)
        .insert(productionItems);

      if (error) throw error;
      
      return productionItems.length;
    },
    onSuccess: (itemCount) => {
      queryClient.invalidateQueries({ queryKey: ['production-orders', companyData?.companyId] });
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      toast({
        title: "Ordem de Serviço Criada!",
        description: `${itemCount} ${itemCount === 1 ? 'ordem de serviço foi criada' : 'ordens de serviço foram criadas'} com sucesso.`,
      });
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro ao criar ordem de serviço",
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        variant: "destructive",
      });
    },
  });

  const deleteQuotationMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      // Primeiro deleta os itens do orçamento
      const { error: itemsError } = await supabase
        .from(TABLES.PROPOSAL_ITEMS)
        .delete()
        .eq("quote_id", quoteId);
      
      if (itemsError) throw itemsError;

      // Depois deleta o orçamento
      const { error } = await supabase
        .from(TABLES.PROPOSALS)
        .delete()
        .eq("id", quoteId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      // ✅ CORRIGIDO: Usar queryKey consistente
      queryClient.invalidateQueries({ queryKey: ['quotations', userCompany, userRole] });
      toast({
        title: "Orçamento excluído",
        description: "O orçamento foi excluído com sucesso",
      });
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro ao excluir orçamento",
        description: error instanceof Error ? error.message : 'Erro desconhecido',
          description: error instanceof Error ? error.message : 'Erro desconhecido',
        variant: "destructive",
      });
    },
  });

  const handleSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['quotations', userCompany, userRole] });
  };

  const handleGeneratePDF = async (quotation: Quotation, action: 'download' | 'print' | 'open' = 'download') => {
    if (!quotation.quote_items || quotation.quote_items.length === 0) {
      toast({
        title: "Não é possível gerar PDF",
        description: "Este orçamento não possui itens. Adicione produtos antes de gerar o PDF.",
        variant: "destructive"
      });
      return;
    }

    // Buscar dados do cliente no banco para garantir campos atualizados
    let customerAddress = '';
    let customerDocument = '';

    if (quotation.customer_id) {
      const { data: customer } = await supabase
        .from(TABLES.CLIENTES)
        .select('*')
        .eq('id', quotation.customer_id)
        .single();

      if (customer) {
        const parts = [];
        if (customer.street_type && customer.street_name) {
          parts.push(`${customer.street_type} ${customer.street_name}`);
        }
        if (customer.number) parts.push(`nº ${customer.number}`);
        if (customer.neighborhood) parts.push(customer.neighborhood);
        if (customer.city) parts.push(customer.city);
        customerAddress = parts.join(', ');
        customerDocument = customer.document || '';
      }
    }

    // Dados para o PDF
    const pdfDataForTemplate = {
      order_number: quotation.number || 'N/A',
      id: quotation.id,
      customer: {
        name: quotation.customer_name,
        phone: quotation.customer_phone,
        document: customerDocument,
        address: customerAddress || (quotation as any).customer_address,
      },
      valid_until: (quotation as any).valid_until,
      payment_method: (quotation as any).payment_terms_description || quotation.payment_terms,
      notes: quotation.notes || (quotation as any).observations,
      seller_name: companies?.find(c => c.id === companyData?.companyId)?.name || 'Vendedor',
      created_at: quotation.created_at,
      total_amount: quotation.total || 0,
      items: (quotation.quote_items || []).map(item => ({
        product: {
          code: (item as any).product_code || '-',
          name: item.product_name || '-',
        },
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.total_price,
      }))
    };

    // Gerar PDF (usar Pedido se estiver ganho ou won, senão Proposta)
    const isOrder = quotation.status === 'approved' || quotation.status === 'won';
    const pdfElement = isOrder 
      ? <MadereiraOrderPDF data={pdfDataForTemplate} logoUrl="/barao-madeiras-logo.jpg" />
      : <MadereiraProposalPDF data={pdfDataForTemplate} logoUrl="/barao-madeiras-logo.jpg" />;
    
    const pdfInstance = pdf(pdfElement);
    const pdfBlob = await pdfInstance.toBlob();

    const url = URL.createObjectURL(pdfBlob);
    if (action === 'print' || action === 'open') {
      window.open(url, '_blank');
    } else {
      const link = document.createElement('a');
      link.href = url;
      link.download = `${isOrder ? 'Pedido' : 'Proposta'}-Moveis-${quotation.number}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    setTimeout(() => URL.revokeObjectURL(url), 100);
  };

  const handlePrint = async (quotation: Quotation) => {
    await handleGeneratePDF(quotation, 'print');
    return;
  };

  // Função auxiliar para status badge
  const getStatusBadge = (status: string) => {
    const statusMap = {
      draft: { label: 'Rascunho', variant: 'secondary' as const },
      sent: { label: 'Enviado', variant: 'default' as const },
      approved: { label: 'Aprovado', variant: 'default' as const },
      rejected: { label: 'Rejeitado', variant: 'destructive' as const },
      won: { label: 'Ganho', variant: 'default' as const },
      lost: { label: 'Perdido', variant: 'destructive' as const }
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
        
        <Dialog open={formDialogOpen} onOpenChange={setFormDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => {
              setQuotationToEdit(null); // Clear any previous edit data
              setFormDialogOpen(true);
            }}>
              <Plus className="h-4 w-4 mr-2" />
              Novo Orçamento
            </Button>
          </DialogTrigger>
          {/* The content of this DialogTrigger is now handled by QuotationFormDialog */}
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
              <Button onClick={() => {
                setQuotationToEdit(null);
                setFormDialogOpen(true);
              }}>
                <Plus className="h-4 w-4 mr-2" />
                Novo Orçamento
              </Button>
            </CardContent>
          </Card>
        ) : (
          quotations.map((quotation: Quotation) => (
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
                      onClick={() => handleGeneratePDF(quotation)}
                      title="Baixar PDF"
                    >
                      <Download className="h-4 w-4 mr-1" />
                      PDF
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handlePrint(quotation)}
                      title="Imprimir"
                    >
                      <Printer className="h-4 w-4 mr-1" />
                      Imprimir
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        console.warn('📋 Visualizando orçamento:', quotation.id, 'Itens:', quotation.quote_items?.length);
                        setSelectedQuotation(quotation);
                        setViewDialogOpen(true);
                      }}
                      title="Visualizar"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          setQuotationToEdit(quotation);
                          setFormDialogOpen(true);
                        }}
                        title="Editar"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    
                    {/* Botões de Ganho/Perdido */}
                    {quotation.status !== 'won' && quotation.status !== 'lost' && (
                      <>
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="text-green-600 hover:bg-green-50"
                          disabled={!quotation.quote_items || quotation.quote_items.length === 0}
                          onClick={async () => {
                            // VALIDAÇÃO PREVENTIVA: Verificar novamente antes de prosseguir
                            if (!quotation.quote_items || quotation.quote_items.length === 0) {
                              toast({
                                title: "Orçamento sem itens",
                                description: "Este orçamento não possui produtos. Adicione itens antes de marcar como ganho.",
                                variant: "destructive"
                              });
                              return;
                            }

                            await updateQuotationStatusMutation.mutateAsync({ 
                              quoteId: quotation.id, 
                              status: 'won' 
                            });
                            // Perguntar se quer criar OS
                            if (window.confirm(`Orçamento ganho! Deseja criar ${quotation.quote_items.length} ordem(ns) de serviço agora?`)) {
                              createProductionOrderMutation.mutate(quotation.id);
                            }
                          }}
                          title={
                            !quotation.quote_items || quotation.quote_items.length === 0
                              ? "Adicione itens ao orçamento primeiro"
                              : "Marcar como Ganho e criar OS"
                          }
                        >
                          <ThumbsUp className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => updateQuotationStatusMutation.mutate({ 
                            quoteId: quotation.id, 
                            status: 'lost' 
                          })}
                          title="Marcar como Perdido"
                        >
                          <ThumbsDown className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                    
                    {quotation.status === 'won' && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        className="text-blue-600 hover:bg-blue-50"
                        disabled={!quotation.quote_items || quotation.quote_items.length === 0}
                        onClick={() => {
                          // VALIDAÇÃO PREVENTIVA
                          if (!quotation.quote_items || quotation.quote_items.length === 0) {
                            toast({
                              title: "Orçamento sem itens",
                              description: "Este orçamento não possui produtos. Adicione itens antes de criar a ordem de serviço.",
                              variant: "destructive"
                            });
                            return;
                          }
                          createProductionOrderMutation.mutate(quotation.id);
                        }}
                        title={
                          !quotation.quote_items || quotation.quote_items.length === 0
                            ? "Adicione itens ao orçamento primeiro"
                            : `Criar ${quotation.quote_items.length} ordem(ns) de serviço`
                        }
                      >
                        <Wrench className="h-4 w-4" />
                      </Button>
                    )}
                    
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => deleteQuotationMutation.mutate(quotation.id)}
                      title="Excluir"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
      
      {/* Dialog de Visualização */}
      <QuotationViewDialog
        open={viewDialogOpen}
        onOpenChange={setViewDialogOpen}
        quotation={selectedQuotation ? {
          ...selectedQuotation,
          number: selectedQuotation.number || `ORC-${selectedQuotation.id.slice(0, 8)}`,
          status: selectedQuotation.status || 'draft',
          quote_items: selectedQuotation.quote_items || []
        } : null}
      />

      {/* Novo Dialog de Formulário Unificado */}
      <QuotationFormDialog
        open={formDialogOpen}
        onOpenChange={setFormDialogOpen}
        companyId={companyData?.companyId || ''}
        quotationToEdit={quotationToEdit}
        onSuccess={handleSuccess}
      />
    </div>
  );
};

export default QuotationModule;
