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
  UserPlus,
  PackagePlus,
  ThumbsUp,
  ThumbsDown,
  Wrench
} from 'lucide-react';
import ProductForm from '@/modules/operacional/estoque-erp/nicho/madereira/components/ProductForm';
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
import { FurnitureInventoryModal } from '@/modules/comercial/crm/nicho/madereira/components/FurnitureInventoryModal';
import { ProductSourceModal } from '@/modules/comercial/crm/nicho/madereira/comercial/shared/components/ProductSourceModal';
import { StockProductSearch } from '@/modules/comercial/crm/nicho/madereira/comercial/shared/components/StockProductSearch';
import { CustomProductForm } from '@/modules/comercial/crm/nicho/madereira/comercial/shared/components/CustomProductForm';
import { MadereiraOrderPDF, MadereiraProposalPDF } from '@/modules/gestao/comercial/nicho/madereira/components/MadereiraPDFTemplates';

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

interface QuotationData {
  customer_id?: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  observations: string;
  payment_terms: string;
  valid_until?: string;
  discount: number;
  items: FurnitureItem[];
  subtotal: number;
  total: number;
  number?: string;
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

interface CustomProductData {
  furniture_type: string;
  dimensions: string;
  essence?: string;
  height?: string;
  width?: string;
  length?: string;
  finish?: string;
  doors?: number;
  accessories?: string;
  unit_price: number;
  quantity: number;
  total: number;
}

const QuotationModule: React.FC = () => {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isNewCustomerDialogOpen, setIsNewCustomerDialogOpen] = useState(false);
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [selectedQuotation, setSelectedQuotation] = useState<Quotation | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  
  // NOVOS Estados para modais de produto
  const [sourceModalOpen, setSourceModalOpen] = useState(false);
  const [stockSearchOpen, setStockSearchOpen] = useState(false);
  const [customFormOpen, setCustomFormOpen] = useState(false);
  
  const [quotationForm, setQuotationForm] = useState({
    customer_id: '',
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    observations: '',
    payment_terms: '',
    valid_until: '',
    discount: 0,
    street_type: '',
    street_name: '',
    number: '',
    block: '',
    lot: '',
    km: '',
    neighborhood: '',
    condominium: '',
    city: ''
  });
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
  const [items, setItems] = useState<FurnitureItem[]>([]);
  const [currentFurniture, setCurrentFurniture] = useState<Partial<FurnitureItem>>({
    furniture_type: '',
    dimensions: '',
    essence: '',
    height: '',
    width: '',
    length: '',
    finish: '',
    doors: 1,
    accessories: '',
    unit_price: 0,
    quantity: 1
  });
  const [openCustomerCombo, setOpenCustomerCombo] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [inventoryModalOpen, setInventoryModalOpen] = useState(false);

  const { data: companyData, isAdmin, companies } = useCompanyScope();
  const userCompany = companyData?.companyId;
  const userRole = companyData?.role;
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { calculatePrice } = usePricingCalculation(companyData?.companyId || '');

  const isVendedor = userRole === 'gerente_comercial' || userRole === 'colaborador';

  // Buscar clientes
  const { data: customers = [] } = useQuery({
    queryKey: ['customers', companyData?.companyId],
    queryFn: async () => {
      if (!companyData?.companyId) return [];
      
      const { data, error } = await supabase
        .from(TABLES.CLIENTES)
        .select('id, name, phone, email, document, customer_type, street_type, street_name, number, block, lot, km, neighborhood, condominium, city')
        .eq('hub_company_id', companyData.companyId)
        .order('name');
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyData?.companyId
  });

  // Buscar categorias
  const { data: categories = [] } = useQuery({
    queryKey: ['product-categories', companyData?.companyId],
    queryFn: async () => {
      if (!companyData?.companyId) return [];
      
      const { data, error } = await supabase
        
        .from(TABLES.CATEGORIES)
        .select('*')
        .eq('hub_company_id', companyData.companyId)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data || [];
    },
    enabled: !!companyData?.companyId
  });

  // Buscar produtos reais do estoque com TODOS os campos de móveis
  const { data: allProducts = [] } = useQuery({
    queryKey: ['products-for-quotation', companyData?.companyId],
    queryFn: async () => {
      if (!companyData?.companyId) return [];
      
      const { data, error } = await supabase
        
        .from(TABLES.CATALOG_ITEMS)
        .select('id, name, sku, price, cost, stock_quantity, furniture_type, dimensions, finish, doors, accessories, image_url, category_id, unit_of_measure')
        .eq('hub_company_id', companyData.companyId)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data;
    },
    enabled: !!companyData?.companyId
  });

  // Filtrar produtos por categoria selecionada
  const products = selectedCategory && selectedCategory !== 'all'
    ? allProducts.filter(p => p.category_id === selectedCategory)
    : allProducts;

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

  // Criar novo cliente
  const createCustomerMutation = useMutation({
    mutationFn: async (customerData: typeof newCustomerForm) => {
      if (!companyData?.companyId) throw new Error('Empresa não encontrada');

      const { data, error } = await supabase
        .from(TABLES.CLIENTES)
        .insert({
          hub_company_id: companyData.companyId,
          company_id: companyData.companyId,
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
      queryClient.invalidateQueries({ queryKey: ['customers', companyData?.companyId] });
      setQuotationForm({
        ...quotationForm,
        customer_id: data.id,
        customer_name: data.name,
        customer_phone: data.phone || '',
        customer_email: data.email || '',
        street_type: data.street_type || '',
        street_name: data.street_name || '',
        number: data.number || '',
        block: data.block || '',
        lot: data.lot || '',
        km: data.km || '',
        neighborhood: data.neighborhood || '',
        condominium: data.condominium || '',
        city: data.city || ''
      });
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
    onError: (error: unknown) => {
      toast({
        title: "Erro ao cadastrar cliente",
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        variant: "destructive"
      });
    }
  });

  const createQuotationMutation = useMutation({
    mutationFn: async (quotationData: QuotationData) => {
      if (!companyData?.companyId) {
        throw new Error('Company ID não encontrado');
      }
      
      // Gerar número sequencial
      const { data: documentNumber, error: seqError } = await supabase
        .rpc('get_next_sequence_value', {
          p_company_id: companyData.companyId,
          p_entity_type: 'QUOTATION'
        });

      if (seqError) {
        console.error('Erro ao gerar sequencia:', seqError);
        // Fallback não bloqueante (opcional, mas recomendado)
      }

      // Usar tabela base para INSERT (não a view)
      const { data: quote, error: quoteError } = await supabase
        .from(TABLES.PROPOSALS)
        .insert([{
          company_id: companyData.companyId, // ✅ Corrigido: usar company_id
          document_number: documentNumber || null, // ✅ Novo campo sequencial
          hub_company_id: companyData.companyId, // Manter compatibilidade se necessario
          customer_id: quotationData.customer_id,
          customer_name: quotationData.customer_name,
          customer_phone: quotationData.customer_phone,
          customer_email: quotationData.customer_email,
          payment_terms: quotationData.payment_terms,
          valid_until: quotationData.valid_until || null,
          total: quotationData.total,
          notes: quotationData.observations,
          quote_type: 'furniture',
          status: 'draft'
        }])
        .select()
        .single();

      if (quoteError) throw quoteError;

      // Inserir itens com calc_snapshot
      const itemsData = quotationData.items.map((item: FurnitureItem) => ({
        quote_id: quote.id,
        product_code: item.product_id || null,
        product_name: `${item.furniture_type} ${item.essence ? `(${item.essence})` : ''} - ${item.dimensions}`,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.total,
        description: `Essência: ${item.essence || 'N/A'} | Alt: ${item.height || 'N/A'} | Larg: ${item.width || 'N/A'} | Comp: ${item.length || 'N/A'} | Acabamento: ${item.finish} | Portas/Gavetas: ${item.doors} | Acessórios: ${item.accessories || 'N/A'}`,
        calc_snapshot: item.calc_snapshot || null
      }));

      const { error: itemsError } = await supabase
        .from(TABLES.PROPOSAL_ITEMS)
        .insert(itemsData);

      if (itemsError) throw itemsError;

      return { id: quote.id };
    },
    onSuccess: async () => {
      // Invalidar cache com keys corretas
      await queryClient.invalidateQueries({ 
        queryKey: ['quotations', userCompany, userRole],
        refetchType: 'active'
      });
      
      toast({
        title: "Orçamento criado!",
        description: "O orçamento foi criado com sucesso."
      });
      setIsCreateDialogOpen(false);
      resetForm();
    },
    onError: (error) => {
      console.error('Erro ao criar orçamento:', error);
      toast({
        title: "Erro ao criar orçamento",
        description: error instanceof Error ? error.message : "Erro desconhecido",
        variant: "destructive"
      });
    }
  });

  const updateQuotationMutation = useMutation({
    mutationFn: async (quotationData: QuotationData) => {
      if (!companyData?.companyId || !selectedQuotation?.id) {
        throw new Error('Dados incompletos para atualização');
      }

      // Deletar itens antigos
      const { error: deleteError } = await supabase
        .from(TABLES.PROPOSAL_ITEMS)
        .delete()
        .eq('quote_id', selectedQuotation.id);

      if (deleteError) throw deleteError;

      // Atualizar orçamento
      const { error: updateError } = await supabase
        .from(TABLES.PROPOSALS)
        .update({
          customer_id: quotationData.customer_id,
          customer_name: quotationData.customer_name,
          customer_phone: quotationData.customer_phone,
          customer_email: quotationData.customer_email,
          payment_terms: quotationData.payment_terms,
          valid_until: quotationData.valid_until || null, // FIX: null se vazio
          total: quotationData.total,
          notes: quotationData.observations,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedQuotation.id);

      if (updateError) throw updateError;

      // Inserir novos itens com calc_snapshot
      const itemsData = quotationData.items.map((item: FurnitureItem) => ({
        quote_id: selectedQuotation.id,
        product_code: item.product_id || null,
        product_name: `${item.furniture_type} ${item.essence ? `(${item.essence})` : ''} - ${item.dimensions}`,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.total,
        description: `Essência: ${item.essence || 'N/A'} | Alt: ${item.height || 'N/A'} | Larg: ${item.width || 'N/A'} | Comp: ${item.length || 'N/A'} | Acabamento: ${item.finish} | Portas/Gavetas: ${item.doors} | Acessórios: ${item.accessories || 'N/A'}`,
        calc_snapshot: item.calc_snapshot || null
      }));

      const { error: insertError } = await supabase
        .from(TABLES.PROPOSAL_ITEMS)
        .insert(itemsData);

      if (insertError) throw insertError;

      return { id: selectedQuotation.id };
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ 
        queryKey: ['quotations', userCompany, userRole],
        refetchType: 'active'
      });
      
      toast({
        title: "Orçamento atualizado!",
        description: "O orçamento foi atualizado com sucesso."
      });
      setEditDialogOpen(false);
      setSelectedQuotation(null);
      resetForm();
    },
    onError: (error) => {
      console.error('Erro ao atualizar orçamento:', error);
      toast({
        title: "Erro ao atualizar orçamento",
        description: error instanceof Error ? error.message : "Erro desconhecido",
        variant: "destructive"
      });
    }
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
        variant: "destructive",
      });
    },
  });

  const addFurnitureItem = async () => {
    if (!currentFurniture.furniture_type || !currentFurniture.dimensions || !currentFurniture.finish) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha tipo, dimensões e acabamento.",
        variant: "destructive"
      });
      return;
    }

    // Calcular snapshot de precificação se tiver produto vinculado
    let calcSnapshot = null;
    if (currentFurniture.unit_price && currentFurniture.unit_price > 0) {
      try {
        // Usar product_id se disponível, senão calcular manualmente
        if ((currentFurniture as any).product_id) {
          const pricingResult = await calculatePrice({
            productId: (currentFurniture as any).product_id,
            quantity: currentFurniture.quantity || 1,
            sellUnit: 'pc',
            channel: 'balcao',
            targetMargin: 25
          });

          calcSnapshot = {
            price: pricingResult.price,
            direct_cost: pricingResult.directCost,
            var_costs: pricingResult.varCosts,
            mc_value: pricingResult.mcValue,
            mc_percent: pricingResult.mcPercent,
            markup: pricingResult.markup,
            taxes: pricingResult.taxes,
            fees: pricingResult.fees,
            commission: pricingResult.commission
          };
        }
      } catch (error) {
        console.warn('Erro ao calcular snapshot de precificação:', error);
      }
    }

    const newItem: FurnitureItem = {
      id: Date.now().toString(),
      furniture_type: currentFurniture.furniture_type!,
      dimensions: currentFurniture.dimensions!,
      essence: (currentFurniture as any).essence || '',
      gauge: (currentFurniture as any).gauge || '',
      size: (currentFurniture as any).size || '',
      finish: currentFurniture.finish!,
      doors: currentFurniture.doors || 1,
      accessories: currentFurniture.accessories || '',
      unit_price: currentFurniture.unit_price || 0,
      quantity: currentFurniture.quantity || 1,
      total: (currentFurniture.unit_price || 0) * (currentFurniture.quantity || 1),
      unit: (currentFurniture as any).unit || 'un', // Unidade do produto selecionado ou padrão
      product_id: (currentFurniture as any).product_id,
      calc_snapshot: calcSnapshot || undefined
    };

    setItems([...items, newItem]);
    setCurrentFurniture({
      furniture_type: '',
      dimensions: '',
      finish: '',
      doors: 1,
      accessories: '',
      unit_price: 0,
      quantity: 1
    });
  };

  const updateItem = (id: string, field: keyof FurnitureItem, value: unknown) => {
    setItems(items.map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value };
        
        // Recalcular total
        if (field === 'quantity' || field === 'unit_price') {
          updatedItem.total = updatedItem.quantity * updatedItem.unit_price;
        }
        
        return updatedItem;
      }
      return item;
    }));
  };

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  // NOVOS Handlers para modais de produto
  const handleSelectSource = (source: 'stock' | 'custom') => {
    setSourceModalOpen(false);
    if (source === 'stock') {
      setStockSearchOpen(true);
    } else {
      setCustomFormOpen(true);
    }
  };

  const handleSelectStockProduct = (product: Product, quantity: number) => {
    const newItem: FurnitureItem = {
      id: Date.now().toString(),
      furniture_type: product.furniture_type || product.name,
      dimensions: product.dimensions || '',
      essence: (product as any).wood_essence || (product as any).essence || '',
      height: (product as any).wood_caliber || (product as any).gauge || '', // Mapping caliber/gauge to height for now
      width: '', // No direct mapping from old stock yet
      length: (product as any).wood_length || (product as any).size || '',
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
    toast({
      title: "Produto adicionado!",
      description: `${product.name} foi adicionado ao orçamento`
    });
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
    toast({
      title: "Produto a Fabricar adicionado!",
      description: `${productData.furniture_type} foi adicionado como produto sob medida`
    });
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
      discount: 0,
      street_type: '',
      street_name: '',
      number: '',
      block: '',
      lot: '',
      km: '',
      neighborhood: '',
      condominium: '',
      city: ''
    });
    setItems([]);
    setCurrentFurniture({
      furniture_type: '',
      dimensions: '',
      essence: '',
      gauge: '',
      size: '',
      finish: '',
      doors: 1,
      accessories: '',
      unit_price: 0,
      quantity: 1
    });
  };

  const handleCreateQuotation = () => {
    console.log('[DEBUG] handleCreateQuotation chamado');
    console.log('[DEBUG] customer_name:', quotationForm.customer_name);
    console.log('[DEBUG] items.length:', items.length);
    
    if (!quotationForm.customer_name || items.length === 0) {
      console.log('[DEBUG] Validação falhou');
      toast({
        title: "Campos obrigatórios",
        description: "Preencha o nome do cliente e adicione ao menos um produto.",
        variant: "destructive"
      });
      return;
    }

    console.log('[DEBUG] Validação passou, criando orçamento...');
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

    console.log('[DEBUG] Chamando mutação com dados:', quotationData);
    createQuotationMutation.mutate(quotationData);
  };

  const handleUpdateQuotation = () => {
    if (!quotationForm.customer_name || items.length === 0) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha o nome do cliente e adicione ao menos um produto.",
        variant: "destructive"
      });
      return;
    }

    const quotationData = {
      ...quotationForm,
      items,
      subtotal: calculateSubtotal(),
      total: calculateTotal()
    };

    updateQuotationMutation.mutate(quotationData);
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
                                        customer_email: customer.email || '',
                                        street_type: customer.street_type || '',
                                        street_name: customer.street_name || '',
                                        number: customer.number || '',
                                        block: customer.block || '',
                                        lot: customer.lot || '',
                                        km: customer.km || '',
                                        neighborhood: customer.neighborhood || '',
                                        condominium: customer.condominium || '',
                                        city: customer.city || ''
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
                        
                        <Button 
                          variant="outline" 
                          size="icon"
                          onClick={() => setIsNewCustomerDialogOpen(true)}
                        >
                          <UserPlus className="h-4 w-4" />
                        </Button>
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
                </CardContent>
              </Card>

              {/* Seção de Endereço de Entrega */}
              <Card className="bg-blue-50/30 dark:bg-blue-950/10 border-blue-200 dark:border-blue-800">
                <CardHeader>
                  <CardTitle className="text-sm text-blue-700 dark:text-blue-400">
                    📍 Endereço de Entrega (Opcional)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label className="text-xs">Tipo</Label>
                      <Input
                        value={quotationForm.street_type}
                        onChange={(e) => setQuotationForm(prev => ({ ...prev, street_type: e.target.value }))}
                        placeholder="Rua, Avenida..."
                        className="text-sm"
                      />
                    </div>
                    <div className="col-span-2">
                      <Label className="text-xs">Nome do Logradouro</Label>
                      <Input
                        value={quotationForm.street_name}
                        onChange={(e) => setQuotationForm(prev => ({ ...prev, street_name: e.target.value }))}
                        placeholder="Nome da rua/avenida"
                        className="text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-3">
                    <div>
                      <Label className="text-xs">Número</Label>
                      <Input
                        value={quotationForm.number}
                        onChange={(e) => setQuotationForm(prev => ({ ...prev, number: e.target.value }))}
                        placeholder="123"
                        className="text-sm"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Quadra</Label>
                      <Input
                        value={quotationForm.block}
                        onChange={(e) => setQuotationForm(prev => ({ ...prev, block: e.target.value }))}
                        placeholder="A"
                        className="text-sm"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Lote</Label>
                      <Input
                        value={quotationForm.lot}
                        onChange={(e) => setQuotationForm(prev => ({ ...prev, lot: e.target.value }))}
                        placeholder="15"
                        className="text-sm"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">KM</Label>
                      <Input
                        value={quotationForm.km}
                        onChange={(e) => setQuotationForm(prev => ({ ...prev, km: e.target.value }))}
                        placeholder="12.5"
                        className="text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">Bairro</Label>
                      <Input
                        value={quotationForm.neighborhood}
                        onChange={(e) => setQuotationForm(prev => ({ ...prev, neighborhood: e.target.value }))}
                        placeholder="Nome do bairro"
                        className="text-sm"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Condomínio</Label>
                      <Input
                        value={quotationForm.condominium}
                        onChange={(e) => setQuotationForm(prev => ({ ...prev, condominium: e.target.value }))}
                        placeholder="Nome do condomínio"
                        className="text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <Label className="text-xs">Cidade</Label>
                    <Input
                      value={quotationForm.city}
                      onChange={(e) => setQuotationForm(prev => ({ ...prev, city: e.target.value }))}
                      placeholder="Nome da cidade"
                      className="text-sm"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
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
                    <div className="col-span-2">
                      <PaymentTermsSelect
                        value={quotationForm.payment_terms}
                        onValueChange={(value) => setQuotationForm(prev => ({ ...prev, payment_terms: value }))}
                        companyId={companyData?.companyId}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Adicionar Móveis */}
              <Card className="bg-green-50/50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-green-700 dark:text-green-400">
                    <Package className="h-5 w-5" />
                    Adicionar Móvel ao Orçamento
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-3">
                    <p className="text-sm text-muted-foreground">
                      Escolha como deseja adicionar os itens ao orçamento
                    </p>
                    <div className="flex gap-2">
                      <Button 
                        onClick={() => setSourceModalOpen(true)} 
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white h-auto py-4"
                      >
                        <Plus className="h-5 w-5 mr-2" />
                        <div className="text-left">
                          <div className="font-semibold">Adicionar Item ao Orçamento</div>
                          <div className="text-xs opacity-90">Produto de estoque ou sob medida</div>
                        </div>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsProductFormOpen(true)}
                        className="border-blue-600 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 h-auto py-4 px-6"
                      >
                        <PackagePlus className="h-5 w-5 mr-2" />
                        <div className="text-left">
                          <div className="font-semibold">Cadastrar</div>
                          <div className="text-xs">no Estoque</div>
                        </div>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Product Form Dialog */}
              <ProductForm
                isOpen={isProductFormOpen}
                onClose={() => setIsProductFormOpen(false)}
                onSubmit={() => {
                  setIsProductFormOpen(false);
                  queryClient.invalidateQueries({ queryKey: ['products-for-quotation'] });
                }}
                currentCompanyId={companyData?.companyId}
                currentCompanyCode={companyData?.companyCode}
              />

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
                        <div key={item.id} className="grid grid-cols-12 gap-2 items-end p-3 border border-green-200 dark:border-green-800 rounded-lg bg-green-50/30 dark:bg-green-950/10">
                          <div className="col-span-5">
                            <Label className="text-xs">Móvel</Label>
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-blue-700 dark:text-blue-400">{item.furniture_type}</p>
                              {item.is_custom ? (
                                <Badge variant="outline" className="text-xs border-blue-500 text-blue-600 dark:text-blue-400">
                                  <Wrench className="h-3 w-3 mr-1" />
                                  A FABRICAR
                                </Badge>
                              ) : item.product_id ? (
                                <Badge variant="outline" className="text-xs border-blue-500 text-blue-600 dark:text-blue-400">
                                  <Package className="h-3 w-3 mr-1" />
                                  ESTOQUE
                                </Badge>
                              ) : null}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {item.essence && `Essência: ${item.essence} • `}
                              {item.gauge && `Bitola: ${item.gauge} • `}
                              {item.size && `Tam: ${item.size} • `}
                              {item.dimensions && `Dim: ${item.dimensions}`}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {item.finish} • {item.doors} portas/gavetas
                            </p>
                            {item.accessories && (
                              <p className="text-xs text-muted-foreground">Acessórios: {item.accessories}</p>
                            )}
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
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsCreateDialogOpen(false)}
                >
                  Cancelar
                </Button>
                <Button 
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('[DEBUG] Botão Criar Orçamento clicado');
                    handleCreateQuotation();
                  }} 
                  disabled={createQuotationMutation.isPending}
                >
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
                        // IMPORTANTE: Setar o quotation selecionado ANTES de abrir o dialog
                        setSelectedQuotation(quotation);
                        
                        // Preencher formulário com dados do orçamento
                        setQuotationForm({
                          customer_id: quotation.customer_id || '',
                          customer_name: quotation.customer_name || '',
                          customer_phone: quotation.customer_phone || '',
                          customer_email: quotation.customer_email || '',
                          observations: quotation.notes || '',
                          payment_terms: quotation.payment_terms || '',
                          valid_until: quotation.valid_until || '',
                          discount: 0,
                          street_type: '',
                          street_name: '',
                          number: '',
                          block: '',
                          lot: '',
                          km: '',
                          neighborhood: '',
                          condominium: '',
                          city: ''
                        });

                        // Converter quote_items para FurnitureItem format
                        const furnitureItems: FurnitureItem[] = (quotation.quote_items || []).map((item: QuoteItem, idx: number) => {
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
                            essence, // Extracted or default
                            height,
                            width,
                            length,
                            finish: acabamento,
                            doors: portas,
                            accessories: acessorios || '', // Use parsed accessories only
                            unit_price: item.unit_price || 0,
                            quantity: item.quantity || 1,
                            total: item.total_price || 0,
                            unit: 'un'
                          };
                        });

                        setItems(furnitureItems);
                        setEditDialogOpen(true);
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

      {/* Dialog de Edição - Reutiliza o mesmo formulário de criação */}
      <Dialog open={editDialogOpen} onOpenChange={(open) => {
        setEditDialogOpen(open);
        if (!open) {
          setSelectedQuotation(null);
          resetForm();
        }
      }}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Orçamento {selectedQuotation?.number}</DialogTitle>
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
                    <Input
                      value={quotationForm.customer_name}
                      onChange={(e) => setQuotationForm(prev => ({ ...prev, customer_name: e.target.value }))}
                      placeholder="Nome do cliente"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit_customer_phone">Telefone</Label>
                    <Input
                      id="edit_customer_phone"
                      value={quotationForm.customer_phone}
                      onChange={(e) => setQuotationForm(prev => ({ ...prev, customer_phone: e.target.value }))}
                      placeholder="(11) 99999-9999"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit_customer_email">Email</Label>
                    <Input
                      id="edit_customer_email"
                      type="email"
                      value={quotationForm.customer_email}
                      onChange={(e) => setQuotationForm(prev => ({ ...prev, customer_email: e.target.value }))}
                      placeholder="email@exemplo.com"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Seção de Endereço de Entrega - Edição */}
            <Card className="bg-blue-50/30 dark:bg-blue-950/10 border-blue-200 dark:border-blue-800">
              <CardHeader>
                <CardTitle className="text-sm text-blue-700 dark:text-blue-400">
                  📍 Endereço de Entrega (Opcional)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="text-xs">Tipo</Label>
                    <Input
                      value={quotationForm.street_type}
                      onChange={(e) => setQuotationForm(prev => ({ ...prev, street_type: e.target.value }))}
                      placeholder="Rua, Avenida..."
                      className="text-sm"
                    />
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs">Nome do Logradouro</Label>
                    <Input
                      value={quotationForm.street_name}
                      onChange={(e) => setQuotationForm(prev => ({ ...prev, street_name: e.target.value }))}
                      placeholder="Nome da rua/avenida"
                      className="text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-3">
                  <div>
                    <Label className="text-xs">Número</Label>
                    <Input
                      value={quotationForm.number}
                      onChange={(e) => setQuotationForm(prev => ({ ...prev, number: e.target.value }))}
                      placeholder="123"
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Quadra</Label>
                    <Input
                      value={quotationForm.block}
                      onChange={(e) => setQuotationForm(prev => ({ ...prev, block: e.target.value }))}
                      placeholder="A"
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Lote</Label>
                    <Input
                      value={quotationForm.lot}
                      onChange={(e) => setQuotationForm(prev => ({ ...prev, lot: e.target.value }))}
                      placeholder="15"
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">KM</Label>
                    <Input
                      value={quotationForm.km}
                      onChange={(e) => setQuotationForm(prev => ({ ...prev, km: e.target.value }))}
                      placeholder="12.5"
                      className="text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Bairro</Label>
                    <Input
                      value={quotationForm.neighborhood}
                      onChange={(e) => setQuotationForm(prev => ({ ...prev, neighborhood: e.target.value }))}
                      placeholder="Nome do bairro"
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Condomínio</Label>
                    <Input
                      value={quotationForm.condominium}
                      onChange={(e) => setQuotationForm(prev => ({ ...prev, condominium: e.target.value }))}
                      placeholder="Nome do condomínio"
                      className="text-sm"
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-xs">Cidade</Label>
                  <Input
                    value={quotationForm.city}
                    onChange={(e) => setQuotationForm(prev => ({ ...prev, city: e.target.value }))}
                    placeholder="Nome da cidade"
                    className="text-sm"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit_valid_until">Válido até</Label>
                    <Input
                      id="edit_valid_until"
                      type="date"
                      value={quotationForm.valid_until}
                      onChange={(e) => setQuotationForm(prev => ({ ...prev, valid_until: e.target.value }))}
                    />
                  </div>
                  <div className="col-span-2">
                    <PaymentTermsSelect
                      value={quotationForm.payment_terms}
                      onValueChange={(value) => setQuotationForm(prev => ({ ...prev, payment_terms: value }))}
                      companyId={companyData?.companyId}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Lista de Itens */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Itens do Orçamento
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Formulário para adicionar novo item */}
                <div className="p-4 border rounded-lg space-y-3 bg-background">
                  <h4 className="font-medium text-sm">Adicionar Item</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">Tipo de Móvel *</Label>
                      <Input
                        placeholder="Ex: Guarda-roupa, Cozinha..."
                        value={currentFurniture.furniture_type}
                        onChange={(e) => setCurrentFurniture({...currentFurniture, furniture_type: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Dimensões *</Label>
                      <Input
                        placeholder="Ex: 2.50m x 2.20m"
                        value={currentFurniture.dimensions}
                        onChange={(e) => setCurrentFurniture({...currentFurniture, dimensions: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Acabamento *</Label>
                      <Input
                        placeholder="Ex: MDF Branco"
                        value={currentFurniture.finish}
                        onChange={(e) => setCurrentFurniture({...currentFurniture, finish: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Portas/Gavetas</Label>
                      <Input
                        type="number"
                        min="0"
                        value={currentFurniture.doors}
                        onChange={(e) => setCurrentFurniture({...currentFurniture, doors: e.target.value === '' ? 0 : parseInt(e.target.value)})}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Acessórios</Label>
                      <Input
                        placeholder="Ex: Puxadores cromados"
                        value={currentFurniture.accessories}
                        onChange={(e) => setCurrentFurniture({...currentFurniture, accessories: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Valor Unitário *</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={currentFurniture.unit_price}
                        onChange={(e) => setCurrentFurniture({...currentFurniture, unit_price: parseFloat(e.target.value) || 0})}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Quantidade *</Label>
                      <Input
                        type="number"
                        min="1"
                        value={currentFurniture.quantity}
                        onChange={(e) => setCurrentFurniture({...currentFurniture, quantity: parseInt(e.target.value) || 1})}
                      />
                    </div>
                    <div className="flex items-end">
                      <Button onClick={addFurnitureItem} className="w-full">
                        <Plus className="h-4 w-4 mr-2" />
                        Adicionar Item
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Lista de itens adicionados */}
                {items.map((item) => (
                  <div key={item.id} className="p-4 border rounded-lg space-y-2 bg-muted/50">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex gap-2 items-center mb-1">
                          <p className="font-medium text-base">{item.furniture_type}</p>
                          <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                            {item.dimensions}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          {item.essence && <span>Essência: <span className="text-foreground">{item.essence}</span></span>}
                          {item.height && <span>Alt: <span className="text-foreground">{item.height}</span></span>}
                          {item.width && <span>Larg: <span className="text-foreground">{item.width}</span></span>}
                          {item.length && <span>Comp: <span className="text-foreground">{item.length}</span></span>}
                          
                          <span className="col-span-2 mt-1 border-t pt-1">
                             {item.finish} | Portas: {item.doors} | {item.accessories || 'Sem acessórios'}
                          </span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeItem(item.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <Label className="text-xs">Quantidade</Label>
                        <Input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateItem(item.id, 'quantity', parseInt(e.target.value) || 1)}
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Valor Unitário</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={item.unit_price}
                          onChange={(e) => updateItem(item.id, 'unit_price', parseFloat(e.target.value) || 0)}
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Total</Label>
                        <Input
                          value={`R$ ${item.total.toFixed(2)}`}
                          disabled
                          className="bg-muted"
                        />
                      </div>
                    </div>
                  </div>
                ))}

                {items.length === 0 && (
                  <p className="text-center text-muted-foreground py-4">
                    Nenhum item adicionado ainda
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Resumo e Ações */}
            <div className="flex justify-between items-center pt-4 border-t">
              <div className="text-xl font-bold">
                Total: R$ {calculateTotal().toFixed(2)}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditDialogOpen(false);
                    setSelectedQuotation(null);
                    resetForm();
                  }}
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleUpdateQuotation}
                  disabled={updateQuotationMutation.isPending}
                >
                  {updateQuotationMutation.isPending ? 'Salvando...' : 'Salvar Alterações'}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de Cadastrar Novo Cliente - Movido para fora do dialog principal */}
      <Dialog open={isNewCustomerDialogOpen} onOpenChange={setIsNewCustomerDialogOpen}>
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

            <div className="col-span-2 text-sm font-semibold text-muted-foreground mt-4">
              Endereço (Opcional)
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Tipo</Label>
                <Select
                  value={newCustomerForm.street_type}
                  onValueChange={(value) => setNewCustomerForm({ ...newCustomerForm, street_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Rua">Rua</SelectItem>
                    <SelectItem value="Avenida">Avenida</SelectItem>
                    <SelectItem value="Rodovia">Rodovia</SelectItem>
                    <SelectItem value="Estrada">Estrada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label>Nome</Label>
                <Input
                  value={newCustomerForm.street_name}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, street_name: e.target.value })}
                  placeholder="Nome da rua/avenida"
                />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3">
              <div>
                <Label>Número</Label>
                <Input
                  value={newCustomerForm.number}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, number: e.target.value })}
                  placeholder="123"
                />
              </div>
              <div>
                <Label>Quadra</Label>
                <Input
                  value={newCustomerForm.block}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, block: e.target.value })}
                  placeholder="A"
                />
              </div>
              <div>
                <Label>Lote</Label>
                <Input
                  value={newCustomerForm.lot}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, lot: e.target.value })}
                  placeholder="15"
                />
              </div>
              <div>
                <Label>KM</Label>
                <Input
                  value={newCustomerForm.km}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, km: e.target.value })}
                  placeholder="12.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Bairro</Label>
                <Input
                  value={newCustomerForm.neighborhood}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, neighborhood: e.target.value })}
                  placeholder="Nome do bairro"
                />
              </div>
              <div>
                <Label>Condomínio</Label>
                <Input
                  value={newCustomerForm.condominium}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, condominium: e.target.value })}
                  placeholder="Nome do condomínio"
                />
              </div>
            </div>

            <div>
              <Label>Cidade</Label>
              <Input
                value={newCustomerForm.city}
                onChange={(e) => setNewCustomerForm({ ...newCustomerForm, city: e.target.value })}
                placeholder="Nome da cidade"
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

      {/* NOVOS Modais de Produto */}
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

      {/* Modal de Inventário de Móveis */}
      <FurnitureInventoryModal
        open={inventoryModalOpen}
        onOpenChange={setInventoryModalOpen}
        // Removed unsupported props 'products' and 'categoryName'
        onSelect={(product) => {
          setCurrentFurniture({
            furniture_type: product.furniture_type || product.name,
            dimensions: product.dimensions || '',
            finish: product.finish || '',
            doors: product.doors || 1,
            accessories: product.accessories || '',
            unit_price: product.price || 0,
            quantity: 1,
            unit: product.unit_of_measure || 'un',
            product_id: product.id
          } as any);
          toast({
            title: "Móvel selecionado!",
            description: `${product.name} adicionado ao formulário`
          });
        }}
        companyId={companyData?.companyId || ''}
      />
    </div>
  );
};

export default QuotationModule;
