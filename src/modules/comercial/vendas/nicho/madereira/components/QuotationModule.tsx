
import React, { useState, useEffect } from 'react';
import { pdf } from '@react-pdf/renderer';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Badge } from "@/core/ui/library/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/core/ui/library/dialog";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/core/ui/library/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { 
  Plus, 
  FileText, 
  Edit2, // Changed from Edit to Edit2 for consistency with WoodQuotationModule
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
  Wrench,
  Coins,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  FileDown,
  Eraser,
  Search,
  List,
  Target,
  Settings,
  BarChart3,
  CheckSquare,
  Square,
  Trash,
  Info, // Added
  ShieldAlert, // Added
  AlertTriangle, // Added for potential use
  X // Added
} from 'lucide-react';
import { 
  Alert,
  AlertTitle,
  AlertDescription 
} from "@/core/ui/library/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/core/ui/library/alert-dialog";
import { 
  Checkbox 
} from "@/core/ui/library/checkbox";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { useToast } from "@/core/ui/hooks/useToast";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { cn } from "@/core/ui/utils";
import { TABLES } from "@/core/utils/supabase-tables";
import { PaymentTermsSelect } from "@/modules/comercial/comum/financeiro/components/PaymentTermsSelect";
import { formatCPF, formatCNPJ } from '@/core/utils/formatUtils';
import { QuotationViewDialog } from './QuotationViewDialog';
import { WoodQuotationModule } from "./WoodQuotationModule";
import { useFinancialIntegration } from "@/modules/financeiro/financeiro/hooks/useFinancialIntegration";
import { usePricingCalculation } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-madeiras/hooks/usePricingCalculation";
import { MadereiraOrderPDF, MadereiraProposalPDF } from '@/modules/gestao/comercial/nicho/madereira/components/MadereiraPDFTemplates';
import { SalesQuotationDialog } from './SalesQuotationDialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/core/ui/library/card";
import { Separator } from "@/core/ui/library/separator";
import { ModuleListEmptyState } from "@/core/ui/Layout/ModuleListEmptyState";
import { ModuleListContent } from "@/core/ui/Layout/ModuleListContent";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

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
  customer_address?: string;
  customer_document?: string;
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
  pdf_url?: string;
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



interface QuotationModuleProps {
  quotes?: any[];
  searchTerm?: string;
  onAdd?: () => void;
  isLoading?: boolean;
  viewMode?: 'list' | 'grid';
}

const QuotationModule = ({ quotes: externalQuotes = [], searchTerm = "", onAdd, isLoading = false, viewMode = 'list' }: QuotationModuleProps) => {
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
  
  // Estados para Seleção em Massa
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkActionLoading, setIsBulkActionLoading] = useState(false);

  // New States for Sync Actions
  const [showHardDeleteConfirm, setShowHardDeleteConfirm] = useState(false);
  const [quoteToHardDelete, setQuoteToHardDelete] = useState<any>(null); // Using any safely here or QuoteWithDetails if available
  
  const [showPreview, setShowPreview] = useState(false);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  
  // CRM & Approval confirmations could also use states if needed, relying on simple confirms for now or existing logic.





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
          table: 'quotes', // Escutar a tabela base
          filter: userCompany ? `hub_company_id=eq.${userCompany}` : undefined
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
  const { data: internalQuotes = [] } = useQuery({
    queryKey: ['quotations', userCompany, userRole],
    enabled: !externalQuotes && ((!!userCompany || isAdmin === true) && companyData !== undefined),
    queryFn: async () => {
      console.warn('[QuotationModule] 🔍 Buscando orçamentos de MÓVEIS');
      console.warn('[QuotationModule] 👤 Usuário é superadmin?', isAdmin);
      console.warn('[QuotationModule] 📋 Dados completos:', { userCompany, userRole, isAdmin });

      // Query simplificada e direta
      const query = supabase
        .from(TABLES.PROPOSALS || 'vw_mod_crm_proposals')
        .select('*')
        .eq('quote_type', 'furniture'); // Apenas móveis

      // Sempre filtrar por empresa (mesmo para superadmin) no contexto de navegação
      if (userCompany) {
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

      const quoteIds = quotes.map(q => q.id);

      // Buscar IDs de orçamentos que já possuem ordens de produção (MÓVEIS usa FK via `quote_id`)
      const { data: existingProdOrders } = await supabase
        .from(TABLES.PRODUCTION_ORDERS)
        .select('quote_id')
        .in('quote_id', quoteIds);

      const quotesWithProdOrders = new Set(existingProdOrders?.map(o => o.quote_id) || []);

      // Buscar IDs de orçamentos que já possuem movimentos de estoque
      const { data: existingStockMovements } = await supabase
        .from(TABLES.STOCK_MOVEMENTS)
        .select('order_reference')
        .in('order_reference', quoteIds);

      const quotesWithStock = new Set(existingStockMovements?.map(m => m.order_reference) || []);

      console.warn('[QuotationModule] 🔍 Sincronização detectada:', {
        producao: quotesWithProdOrders.size,
        estoque: quotesWithStock.size
      });

      // Buscar itens separadamente para evitar ambiguidade de relações
      const { data: items, error: itemsError } = await supabase
        .from(TABLES.PROPOSAL_ITEMS || 'vw_mod_crm_quote_items')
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
          .from(TABLES.CLIENTES || 'vw_mod_crm_customers')
          .select('id, name, phone, email, address, document')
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
          .from(TABLES.PAYMENT_TERMS)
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
          customer_name: customer?.name || quote.customer_name || 'Cliente (Recuperado)',
          customer_phone: customer?.phone || quote.customer_phone || '',
          customer_email: customer?.email || quote.customer_email || '',
          customer_address: customer?.address || quote.customer_address || '',
          customer_document: customer?.document || quote.customer_document || '',
          payment_terms_description: paymentTermsMap.get(quote.payment_terms) || 'A combinar',
          subtotal: quote.total || 0,
          discount: 0,
          has_production_order: quotesWithProdOrders.has(quote.id),
          has_stock_movement: quotesWithStock.has(quote.id)
        };
      });

      console.warn('[QuotationModule] ✅ Dados combinados:', dataWithItems.length);
      return dataWithItems;
    },
  });

  const quotations = (externalQuotes || internalQuotes || [])
     .filter((q: any) => {
        if (!searchTerm) return true;
        const search = searchTerm.toLowerCase();
        return (
            q.customer_name?.toLowerCase().includes(search) ||
            q.number?.toLowerCase().includes(search) ||
            String(q.id).toLowerCase().includes(search)
        );
     });





  const { approveQuoteWithFinancialIntegration } = useFinancialIntegration();

  const updateQuotationStatusMutation = useMutation({
    mutationFn: async ({ quoteId, status }: { quoteId: string; status: string }) => {
      const { error } = await supabase
        .from(TABLES.PROPOSALS_TABLE)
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
      // Ao marcar como ganho, criar OS automaticamente
      if (variables.status === 'won') {
        createProductionOrderMutation.mutate(variables.quoteId);
        toast({
          title: "✅ Orçamento marcado como GANHO!",
          description: "Gerando Ordem de Serviço automaticamente...",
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
      if (!companyData?.companyId) {
        throw new Error('Empresa não identificada');
      }

      // Evitar duplicidade: se já existir OS para este orçamento (MÓVEIS usa quote_id), não recriar
      const { data: existingOrders, error: checkError } = await supabase
        .schema('mod_production')
        .from('orders')
        .select('id')
        .eq('quote_id', quoteId)
        .limit(1);

      if (checkError) throw checkError;
      if (existingOrders && existingOrders.length > 0) {
        return 0;
      }

      // ✅ CORREÇÃO: Buscar orçamento DIRETAMENTE do banco (não depender do cache React Query)
      const { data: quote, error: quoteError } = await supabase
        .from(TABLES.PROPOSALS)
        .select('*')
        .eq('id', quoteId)
        .single();

      if (quoteError || !quote) {
        throw new Error('Orçamento não encontrado no banco de dados');
      }

      // ✅ CORREÇÃO: Buscar itens DIRETAMENTE do banco (garante todos os produtos)
      const { data: quoteItems, error: itemsError } = await supabase
        .from(TABLES.PROPOSAL_ITEMS)
        .select('*')
        .eq('quote_id', quoteId);

      if (itemsError) {
        throw new Error('Erro ao buscar itens do orçamento');
      }

      // VALIDAÇÃO DEFENSIVA: Verificar se o orçamento tem itens
      if (!quoteItems || quoteItems.length === 0) {
        throw new Error('Este orçamento não possui itens. Adicione produtos antes de criar a ordem de serviço.');
      }

      console.warn('🏭 Criando ordem de produção para empresa:', companyData.companyId, companyData.companyCode);
      console.warn('📦 Itens do orçamento (do banco):', quoteItems.length);

      const productionItems = quoteItems.map((item: QuoteItem) => ({
        company_id: companyData.companyId,
        hub_company_id: companyData.companyId, // Manter compatibilidade
        quote_id: quoteId, // ✅ MÓVEIS: FK via quote_id -> mod_comercial.orcamentos_propostas
        mod_quote_id: null, // ✅ Evita FK legacy (mod_crm.orcamentos)
        mod_customer_id: quote.customer_id, // ✅ CORRIGIDO: Usar campo correto (FK para mod_comercial_clientes)
        customer_id: null, // ✅ Limpar campo antigo (FK para customers_deprecated)
        product_name: item.product_name,
        quantity: item.quantity,
        status: 'aguardando',
        payment_terms: quote.payment_terms,
        quality_notes: `${item.description || ''}\n\nCriado do orçamento ORC-${new Date(quote.created_at).getFullYear()}-${quoteId.slice(0, 4).toUpperCase()}`
      }));

      console.warn('✅ Criando', productionItems.length, 'ordem(ns) de serviço');

      const { error } = await supabase
        .schema('mod_production')
        .from('orders')
        .insert(productionItems);

      if (error) throw error;
      
      return productionItems.length;
    },
    onSuccess: (itemCount) => {
      queryClient.invalidateQueries({ queryKey: ['production-orders', companyData?.companyId] });
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      toast({
        title: "Ordem de Serviço Criada!",
        description: itemCount === 0
          ? 'A Ordem de Serviço já existia para este orçamento.'
          : `${itemCount} ${itemCount === 1 ? 'ordem de serviço foi criada' : 'ordens de serviço foram criadas'} com sucesso.`,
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

  // Exclusão (MÓVEIS): remover dependências de produção via quote_id, depois deletar o orçamento
  const deleteQuoteWithDependencies = async (quoteId: string) => {
    // 1) Remover OS (e históricos/steps já estão com ON DELETE CASCADE)
    const { error: prodErr } = await supabase
      .schema('mod_production')
      .from('orders')
      .delete()
      .or(`quote_id.eq.${quoteId},mod_quote_id.eq.${quoteId}`);
    if (prodErr) throw prodErr;

    // 2) Deletar orçamento (itens caem via FK ON DELETE CASCADE em mod_comercial.orcamentos_itens)
    const { error: quoteErr } = await supabase
      .schema('mod_comercial')
      .from('orcamentos_propostas')
      .delete()
      .eq('id', quoteId);
    if (quoteErr) throw quoteErr;
  };

  const deleteQuotationMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      await deleteQuoteWithDependencies(quoteId);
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

  // --- NEW MUTATIONS & FUNCTIONS FOR SYNC ---

  // HARD DELETE - Exclusão profunda
  const hardDeleteQuoteMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      console.log('[QuotationModule] ☢️ Iniciando Hard Delete para quote:', quoteId);

      // 1. DELETE PDF FROM STORAGE
      const { data: quoteData } = await supabase
        .from(TABLES.PROPOSALS_TABLE)
        .select('pdf_url')
        .eq('id', quoteId)
        .single();

      if (quoteData?.pdf_url) {
          const url = quoteData.pdf_url;
          const bucketName = 'quotations';
          const pathParts = url.split(`/${bucketName}/`);
          
          if (pathParts.length > 1) {
             const filePath = decodeURIComponent(pathParts[1]);
             console.log('[QuotationModule] Deletando arquivo do storage:', filePath);
             await supabase.storage.from(bucketName).remove([filePath]);
          }
      }

      // 2. DELETE DEPENDENCIES + QUOTE (centralizado)
      await deleteQuoteWithDependencies(quoteId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      setShowHardDeleteConfirm(false);
      setQuoteToHardDelete(null);
      toast({
        title: "HARD DELETE REALIZADO",
        description: "Orçamento e todos os dados vinculados foram apagados permanentemente.",
        variant: "destructive",
      });
    },
    onError: (error: any) => {
      console.error('Hard delete failed:', error);
      toast({
        title: "Erro no Hard Delete",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // --- MANUAL SYNC MUTATIONS ---

  const manualFinanceSyncMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      const quote = quotations.find((q: any) => q.id === quoteId);
      if (!quote || !companyData?.companyId) throw new Error("Dados incompletos");

      return await approveQuoteWithFinancialIntegration.mutateAsync({
        quoteId,
        amount: quote.total || 0,
        customerName: quote.customer_name || 'Cliente',
        companyId: companyData.companyId,
        customerId: quote.customer_id,
        quoteItems: quote.quote_items
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast({ title: "Financeiro sincronizado com sucesso!" });
    },
    onError: (error: any) => {
      toast({ title: "Erro na sincronização financeira", description: error.message, variant: "destructive" });
    }
  });

  const manualStockSyncMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      const quote = quotations.find((q: any) => q.id === quoteId);
      if (!quote || !quote.quote_items || quote.quote_items.length === 0) {
        throw new Error("Orçamento sem itens para baixar estoque");
      }

      const movements = quote.quote_items
        .filter((item: any) => item.product_id)
        .map((item: any) => ({
          product_id: item.product_id,
          hub_company_id: companyData?.companyId,
          movement_type: 'saida',
          quantity: item.quantity,
          reason: `Baixa manual - Orçamento #${quote.number || quoteId}`,
          order_reference: `ORÇ-${quoteId}`,
          created_at: new Date().toISOString()
        }));

      if (movements.length === 0) throw new Error("Nenhum item vinculado a produto físico encontrado");

      const { error } = await supabase
        .from(TABLES.STOCK_MOVEMENTS)
        .insert(movements);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast({ title: "Estoque baixado com sucesso!" });
    },
    onError: (error: any) => {
      toast({ title: "Erro na baixa de estoque", description: error.message, variant: "destructive" });
    }
  });

  // Enviar para CRM
  const sendToCRMMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      const quote = quotations.find((q: any) => q.id === quoteId);
      if (!quote) throw new Error("Orçamento não encontrado");

      // Criar/atualizar lead no CRM
      // Ensuring company_id is set.
      if (!userCompany) throw new Error("Empresa não identificada");

      const { error } = await supabase
        .from("commercial_leads")
        .upsert({
          company_id: userCompany, // Assuming this table uses company_id (UUID)
          name: quote.customer_name,
          phone: quote.customer_phone,
          stage: "proposta",
          value: quote.total || quote.subtotal || 0, // Using total
          notes: `Orçamento de Móveis #${quote.number} enviado para CRM`,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Enviado para CRM com sucesso!" });
    },
    onError: (error: any) => {
       toast({ 
        title: "Erro ao enviar para CRM", 
        description: error.message,
        variant: 'destructive'
      });
    }
  });

  const handlePreviewQuote = async (quoteId: string) => {
    const quote = quotations.find((q: any) => q.id === quoteId);
    if (!quote) return;

    if (quote.pdf_url) {
        setPreviewPdfUrl(quote.pdf_url);
        setShowPreview(true);
        return;
    }

    // Generate on the fly if no URL (same logic as handleGeneratePDF but 'open' action essentially)
    // For simplicity, we can reuse handleGeneratePDF with 'open', BUT we want to show it in OUR modal if possible,
    // OR just stick to opening in new tab if that's easier.
    // Wood module uses an iframe in a dialog.
    
    // Let's try to get a blob/url to show in iframe.
    // Reusing handleGeneratePDF to get the Blob url is tricky because it voids return or opens window.
    // Let's modify handleGeneratePDF slightly or just use it as is? 
    // The Wood module implementation has a dedicated generate logic inside preview... 
    // Let's just use handleGeneratePDF(..., 'open') for now as it aligns with 'Eye' usually meaning "See details" 
    // but here we want "See PDF".
    
    // If we want exact parity with Wood's "Preview" Modal:
    // It generates the PDF blob and sets the URL to state.
    
    // Call generate PDF but intercept it? Not easy without refactoring handleGeneratePDF.
    // For now, let's open in new tab for "Preview" which is robust, OR implementing the iframe logic duplicatively.
    // Given the complexity of `handleGeneratePDF` (n8n vs local), let's invoke it with 'open'.
    // ideally we would want to show it in the modal.
    
    // Let's just open in new tab for now to be safe and quick, matching the 'FileText' behavior of Wood which *checks* for URL first.
    // Wait, Wood has `handlePreviewQuote` which explicitly sets `showPreviewForApproval` or `showPreview` dialog.
    // I will implement a simplified version that tries to open the PDF.
    
    await handleGeneratePDF(quote, 'open');
  };

  const handleSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['quotations', userCompany, userRole] });
  };

const handleGeneratePDF = async (quotation: Quotation, action: 'download' | 'print' | 'open' = 'download') => {
    try {
        if (!quotation.quote_items || quotation.quote_items.length === 0) {
            toast({
                title: "Não é possível gerar PDF",
                description: "Este orçamento não possui itens. Adicione produtos antes de gerar o PDF.",
                variant: "destructive"
            });
            return;
        }

        // 1. Lazy Persistence Check
        if ((quotation as any).pdf_url) { // Cast as any because interface might not have it yet
             console.log('[QuotationModule] 📄 PDF URL encontrada, abrindo...', (quotation as any).pdf_url);
             window.open((quotation as any).pdf_url, '_blank');
             return;
        }

        toast({ title: "Gerando PDF...", description: "Aguarde um momento." });

        // 2. Fetch Settings
        const { getQuoteSettings, generateRemoteQuotePDF } = await import('./WoodQuotationN8NService');
        const settings = await getQuoteSettings(userCompany || '');

        const { data: dbCompany, error: companyError } = await supabase
            .from('vw_core_hub_companies')
            .select('cnpj, name, trade_name, legal_name, metadata')
            .eq('id', userCompany)
            .single();
        
        if (companyError || !dbCompany) {
            throw new Error("Não foi possível carregar as informações da empresa. Verifique as configurações.");
        }

        const currentCompanyName = dbCompany.trade_name || dbCompany.name || dbCompany.legal_name || "Empresa";

        let pdfBlob: Blob;

        // 3. Decide Generator
        if (settings.n8n_gen_list_actions) {
             console.log('[QuotationModule] ☁️ Usando N8N para lista...');
             
             // Construct generic payload (Furniture specific fields in description)
             const payload = {
                  order_number: quotation.number,
                  quote_number: quotation.number,
                  created_at: new Date(quotation.created_at).toLocaleDateString('pt-BR'),
                  valid_until: (quotation as any).valid_until ? new Date((quotation as any).valid_until).toLocaleDateString('pt-BR') : '',
                  delivery_forecast: (quotation as any).delivery_forecast ? new Date((quotation as any).delivery_forecast).toLocaleDateString('pt-BR') : '',
                  notes: quotation.notes || (quotation as any).observations || "",
                  total_amount: quotation.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
                  seller_name: currentCompanyName,
                  payment_conditions: (quotation as any).payment_terms_description || quotation.payment_terms || "",
                  customer: {
                      name: quotation.customer_name,
                      phone: quotation.customer_phone,
                      document: "", // Fetch if needed
                      address: "", // Fetch if needed, or pass empty if not critical for list view
                      city: "",
                      contact_name: quotation.customer_name
                  },
                  items: (quotation.quote_items || []).map((item, idx) => ({
                      index: idx + 1,
                      product_code: "",
                      product_name: item.product_name,
                      category_name: "Móveis",
                      quantity: item.quantity,
                      price: item.unit_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
                      total_price: item.total_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
                      unit: "un",
                      description: item.description || ""
                  })),
                  logo_url: ""
             };

             pdfBlob = await generateRemoteQuotePDF(payload, userCompany || '');

             // Upload and Save URL (Persist)
             const date = new Date();
             const year = date.getFullYear();
             const month = String(date.getMonth() + 1).padStart(2, '0');
             const docNumber = quotation.number;
             const custId = quotation.customer_id || 'unknown';
             const filePath = `${userCompany}/${custId}/${year}/${month}/${docNumber}.pdf`;
             
             const { error: uploadError } = await supabase.storage
                 .from('quotations')
                 .upload(filePath, pdfBlob, { contentType: 'application/pdf', upsert: true });

             if (!uploadError) {
                 const { data: { publicUrl } } = supabase.storage.from('quotations').getPublicUrl(filePath);
                 await supabase.from(TABLES.PROPOSALS_TABLE).update({ pdf_url: publicUrl }).eq('id', quotation.id);
             }

        } else {
             console.log('[QuotationModule] 🏠 Usando Local (React-PDF) para lista...');
             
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

            // Dados para o PDF Local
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
              seller_name: currentCompanyName,
              company: {
                name: currentCompanyName,
                cnpj: dbCompany.cnpj || '',
                phone: (dbCompany.metadata as any)?.phone || '',
                email: (dbCompany.metadata as any)?.email || '',
                website: (dbCompany.metadata as any)?.website || '',
              },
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

            const isOrder = quotation.status === 'approved' || quotation.status === 'won';
            const pdfElement = isOrder 
              ? <MadereiraOrderPDF data={pdfDataForTemplate} logoUrl="/barao-madeiras-logo.jpg" />
              : <MadereiraProposalPDF data={pdfDataForTemplate} logoUrl="/barao-madeiras-logo.jpg" />;
            
            const pdfInstance = pdf(pdfElement);
            pdfBlob = await pdfInstance.toBlob();
        }

        // Action
        const url = URL.createObjectURL(pdfBlob);
        if (action === 'print' || action === 'open') {
            window.open(url, '_blank');
        } else {
            const link = document.createElement('a');
            link.href = url;
            link.download = `Orçamento-${quotation.number}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
        setTimeout(() => URL.revokeObjectURL(url), 100);

    } catch (error: any) {
        console.error("PDF Gen Error", error);
        toast({ title: "Erro na geração do PDF", description: error.message, variant: "destructive" });
    }
  };

  const handlePrint = async (quotation: Quotation) => {
    await handleGeneratePDF(quotation, 'print');
    return;
  };

  // Função auxiliar para status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft':
        return <Badge variant="secondary">Rascunho</Badge>;
      case 'sent':
        return <Badge className="bg-blue-500 hover:bg-blue-600">Enviado</Badge>;
      case 'approved':
      case 'won':
        return <Badge className="bg-green-500 hover:bg-green-600">Aprovado</Badge>;
      case 'rejected':
      case 'lost':
        return <Badge variant="destructive">Rejeitado</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Funções de Seleção
  const toggleSelectAll = () => {
    if (selectedIds.size === quotations.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(quotations.map((q: any) => q.id)));
    }
  };

  const toggleSelectId = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Tem certeza que deseja excluir ${selectedIds.size} orçamentos?`)) return;
    
    setIsBulkActionLoading(true);
    try {
      const idsArray = Array.from(selectedIds);

      for (const id of idsArray) {
        await deleteQuoteWithDependencies(id);
      }

      toast({ title: `${selectedIds.size} orçamentos excluídos.` });
      setSelectedIds(new Set());
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
    } catch (error: any) {
      toast({ 
        title: "Erro na exclusão em massa", 
        description: error.message, 
        variant: "destructive" 
      });
    } finally {
      setIsBulkActionLoading(false);
    }
  };

  const handleBulkStatusUpdate = async (newStatus: string) => {
    setIsBulkActionLoading(true);
    try {
      const idsArray = Array.from(selectedIds);
      const { error } = await supabase
        .from(TABLES.PROPOSALS)
        .update({ status: newStatus })
        .in('id', idsArray);

      if (error) throw error;

      toast({ title: `Status de ${selectedIds.size} orçamentos atualizado para ${newStatus}.` });
      setSelectedIds(new Set());
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
    } catch (error: any) {
      toast({ 
        title: "Erro ao atualizar status", 
        description: error.message, 
        variant: "destructive" 
      });
    } finally {
      setIsBulkActionLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header removido - gerenciado pelo módulo pai */}

      {/* Lista de Orçamentos - Tabela */}
      {/* Lista de Orçamentos - Grid de Cards */}
      <ModuleListContent>
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-2">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <p className="text-sm text-muted-foreground">Carregando orçamentos...</p>
            </div>
          </div>
        ) : quotations.length === 0 ? (
          <ModuleListEmptyState 
            title="Nenhum orçamento encontrado"
            description="Crie seu primeiro orçamento para começar a gerenciar suas propostas comerciais."
            actionLabel="Novo Orçamento"
            onAction={onAdd}
          />
        ) : viewMode === 'list' ? (
          <div className="flex-1 min-h-0 flex flex-col border border-border/40 border-t-0 rounded-b-lg overflow-hidden bg-background">
            <ScrollArea 
                className="flex-1" 
                scrollbarClassName="z-50"
                scrollbarStyle={{ top: '40px', bottom: 0, height: 'auto' }}
            >
              <table className="relative w-full table-auto border-collapse text-sm">
                <TableHeader className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b shadow-sm">
                <TableRow>
                  <TableHead className="w-[48px] border-r border-border/40 sticky top-0 bg-background/95 backdrop-blur-sm z-30 h-10 px-4">
                    <Checkbox 
                      checked={quotations.length > 0 && selectedIds.size === quotations.length}
                      onCheckedChange={toggleSelectAll}
                    />
                  </TableHead>
                  <TableHead className="w-[100px] font-bold border-r border-border/40 text-[10px] uppercase tracking-wider text-muted-foreground sticky top-0 bg-background/95 backdrop-blur-sm z-30 h-10">Número</TableHead>
                  <TableHead className="font-bold border-r border-border/40 text-[10px] uppercase tracking-wider text-muted-foreground sticky top-0 bg-background/95 backdrop-blur-sm z-30 h-10">Cliente</TableHead>
                  <TableHead className="w-[120px] font-bold border-r border-border/40 text-center text-[10px] uppercase tracking-wider text-muted-foreground sticky top-0 bg-background/95 backdrop-blur-sm z-30 h-10">Telefone</TableHead>
                  <TableHead className="w-[100px] font-bold border-r border-border/40 text-center text-[10px] uppercase tracking-wider text-muted-foreground sticky top-0 bg-background/95 backdrop-blur-sm z-30 h-10">Data</TableHead>
                  <TableHead className="w-[100px] font-bold border-r border-border/40 text-center text-[10px] uppercase tracking-wider text-muted-foreground sticky top-0 bg-background/95 backdrop-blur-sm z-30 h-10">Previsão</TableHead>
                  <TableHead className="w-[80px] font-bold text-center border-r border-border/40 text-[10px] uppercase tracking-wider text-muted-foreground sticky top-0 bg-background/95 backdrop-blur-sm z-30 h-10">Itens</TableHead>
                  <TableHead className="w-[120px] font-bold text-right border-r border-border/40 text-[10px] uppercase tracking-wider text-muted-foreground sticky top-0 bg-background/95 backdrop-blur-sm z-30 h-10">Total</TableHead>
                  <TableHead className="w-[150px] font-bold text-center border-r border-border/40 text-[10px] uppercase tracking-wider text-muted-foreground sticky top-0 right-0 bg-background/95 backdrop-blur-sm z-40 shadow-[-12px_0_12px_-4px_rgba(0,0,0,0.05)] border-l h-10 px-4">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quotations.map((quotation: any) => (
                  <TableRow key={quotation.id} className={cn(
                    "group hover:bg-muted/30 odd:bg-muted/5 transition-colors border-b last:border-0 relative",
                    selectedIds.has(quotation.id) && "bg-primary/5 hover:bg-primary/10"
                  )}>
                    <TableCell className="border-r border-border/40 py-2.5 px-4 w-[48px]">
                      <Checkbox 
                        checked={selectedIds.has(quotation.id)}
                        onCheckedChange={() => toggleSelectId(quotation.id)}
                      />
                    </TableCell>
                    <TableCell className="font-mono font-medium border-r border-border/40 py-2.5 px-3">{quotation.number}</TableCell>
                    <TableCell className="border-r border-border/40 py-2.5 px-3">
                        <span className="font-medium">{quotation.customer_name}</span>
                    </TableCell>
                    <TableCell className="border-r border-border/40 text-center py-2.5 px-3 text-xs text-muted-foreground">
                        {quotation.customer_phone || '-'}
                    </TableCell>
                    <TableCell className="border-r border-border/40 text-center py-2.5 px-3 text-xs">
                      {format(new Date(quotation.created_at), "dd/MM/yyyy", { locale: ptBR })}
                    </TableCell>
                    <TableCell className="border-r border-border/40 text-center py-2.5 px-3 text-xs text-muted-foreground">
                      {quotation.delivery_forecast ? format(new Date(quotation.delivery_forecast), "dd/MM/yyyy", { locale: ptBR }) : '-'}
                    </TableCell>
                    <TableCell className="text-center border-r border-border/40 py-2.5 px-3 text-xs">{quotation.quote_items?.length || 0}</TableCell>
                    <TableCell className="text-right font-bold text-primary border-r border-border/40 py-2.5 px-3">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(quotation.total || 0)}
                    </TableCell>
                    <TableCell className="text-center border-r border-border/40 py-2.5 px-4 sticky right-0 bg-background/95 backdrop-blur-sm z-20 shadow-[-12px_0_12px_-4px_rgba(0,0,0,0.05)] border-l">
                      <div className="relative flex items-center justify-center w-full h-full">
                        <div className="flex justify-center scale-90">
                          {getStatusBadge(quotation.status)}
                        </div>
                        
                        {/* Integrated Actions Overlay */}
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center justify-center h-full pl-2">
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-background/95 backdrop-blur-sm border rounded-full shadow-sm scale-90 max-w-[320px] overflow-x-auto custom-scrollbar-hide pointer-events-none group-hover:pointer-events-auto">
                            <Button 
                              variant="ghost" 
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-foreground rounded-full"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedQuotation(quotation);
                                setViewDialogOpen(true);
                              }}
                              title="Visualizar Dados"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                            


                            {quotation.status === 'draft' && (
                                <Button 
                                variant="ghost" 
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-blue-600 rounded-full"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setQuotationToEdit(quotation);
                                    setFormDialogOpen(true);
                                }}
                                title="Editar"
                                >
                                <Edit2 className="h-3.5 w-3.5" />
                                </Button>
                            )}

                            <Button 
                              variant="ghost" 
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-green-600 rounded-full"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleGeneratePDF(quotation, 'download');
                              }}
                              title="Baixar PDF"
                            >
                              <FileDown className="h-3.5 w-3.5" />
                            </Button>
                            
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 rounded-full hover:bg-muted text-foreground"
                              onClick={(e) => { e.stopPropagation(); sendToCRMMutation.mutate(quotation.id); }}
                              title="Enviar para CRM"
                              disabled={quotation.status === "approved" || quotation.status === "rejected"}
                            >
                              <Send className="h-3.5 w-3.5" />
                            </Button>

                            <Button 
                              variant="ghost" 
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-green-600 rounded-full"
                              disabled={!quotation.quote_items || quotation.quote_items.length === 0 || quotation.status === 'won' || quotation.status === 'approved'}
                              onClick={async (e) => {
                                e.stopPropagation();
                                if (window.confirm(`Marcar como GANHO e gerar Ordem de Serviço?`)) {
                                  await updateQuotationStatusMutation.mutateAsync({ 
                                    quoteId: quotation.id, 
                                    status: 'won' 
                                  });
                                  createProductionOrderMutation.mutate(quotation.id);
                                }
                              }}
                              title="Marcar como Ganho"
                            >
                              <ThumbsUp className="h-3.5 w-3.5" />
                            </Button>

                            <Button 
                              variant="ghost" 
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-red-500 rounded-full"
                              disabled={quotation.status === 'won' || quotation.status === 'approved' || quotation.status === 'lost' || quotation.status === 'rejected'}
                              onClick={(e) => {
                                e.stopPropagation();
                                updateQuotationStatusMutation.mutate({ 
                                  quoteId: quotation.id, 
                                  status: 'lost' 
                                });
                              }}
                              title="Marcar como Perdido"
                            >
                              <ThumbsDown className="h-3.5 w-3.5" />
                            </Button>

                            {/* Ações de Sincronização Manual (Apenas se falhar o automático) */}
                            {(quotation.status === 'won' || quotation.status === 'approved') && (
                              <div className="flex gap-1 border-l pl-1 ml-1 border-muted">
                                {!quotation.has_production_order && (
                                  <Button 
                                    variant="ghost" 
                                    size="icon"
                                    className="h-7 w-7 text-orange-600 hover:bg-orange-50 rounded-full"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (confirm(`Deseja criar a Ordem de Produção manualmente para o orçamento ${quotation.number}?`)) {
                                        createProductionOrderMutation.mutate(quotation.id);
                                      }
                                    }}
                                    title="Sincronizar Produção Manual"
                                  >
                                    <Wrench className="h-3.5 w-3.5" />
                                  </Button>
                                )}

                                {!quotation.financial_entry_id && (
                                  <Button 
                                    variant="ghost" 
                                    size="icon"
                                    className="h-7 w-7 text-emerald-600 hover:bg-emerald-50 rounded-full"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (confirm(`Deseja sincronizar o Financeiro manualmente para o orçamento ${quotation.number}?`)) {
                                        manualFinanceSyncMutation.mutate(quotation.id);
                                      }
                                    }}
                                    title="Sincronizar Financeiro Manual"
                                  >
                                    <Coins className="h-3.5 w-3.5" />
                                  </Button>
                                )}

                                {!quotation.has_stock_movement && (
                                  <Button 
                                    variant="ghost" 
                                    size="icon"
                                    className="h-7 w-7 text-purple-600 hover:bg-purple-50 rounded-full"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (confirm(`Deseja baixar o estoque manualmente para o orçamento ${quotation.number}?`)) {
                                        manualStockSyncMutation.mutate(quotation.id);
                                      }
                                    }}
                                    title="Baixar Estoque Manual"
                                  >
                                    <Package className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                              </div>
                            )}

                            <Button 
                              variant="ghost" 
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-red-600 rounded-full"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (window.confirm("Tem certeza que deseja excluir este orçamento?")) {
                                  deleteQuotationMutation.mutate(quotation.id);
                                }
                              }}
                              title="Excluir"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                            
                            {isAdmin && ( /* Using isAdmin as proxy for Superadmin/privileged role */
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7 rounded-full hover:bg-red-900 hover:text-white text-red-700"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setQuoteToHardDelete(quotation);
                                  setShowHardDeleteConfirm(true);
                                }}
                                title="HARD DELETE (Irreversível)"
                              >
                                <Eraser className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>

                          <div className="flex justify-center items-center group-hover:opacity-0 transition-opacity bg-background/50 rounded-full p-1">
                            <MoreVertical className="h-4 w-4 text-muted-foreground" />
                          </div>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              </table>
            </ScrollArea>

            {/* Barra de Ações em Massa */}
            {selectedIds.size > 0 && (
              <div className="absolute bottom-16 left-1/2 -translate-x-1/2 bg-background/95 backdrop-blur-md border border-primary/20 shadow-[-1px_10px_30px_-5px_rgba(0,0,0,0.3)] rounded-xl px-6 py-4 flex items-center gap-8 z-50 animate-in slide-in-from-bottom-10 fade-in duration-500 ring-4 ring-primary/5">
                <div className="flex flex-col border-r pr-8 border-border/60">
                  <div className="flex items-center gap-2">
                    <div className="h-5 w-5 rounded-md bg-primary flex items-center justify-center">
                      <Check className="h-3 w-3 text-primary-foreground" />
                    </div>
                    <span className="text-sm font-black text-foreground tracking-tight">{selectedIds.size} selecionados</span>
                  </div>
                  <button 
                    onClick={() => setSelectedIds(new Set())}
                    className="text-[10px] text-primary hover:text-primary/70 font-bold uppercase tracking-widest mt-1 text-left transition-colors"
                  >
                    Desmarcar todos
                  </button>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">Alterar Status</span>
                    <Select onValueChange={handleBulkStatusUpdate} disabled={isBulkActionLoading}>
                      <SelectTrigger className="h-10 px-4 text-xs w-[160px] bg-muted/30 border-none shadow-inner font-medium">
                        <SelectValue placeholder="Selecionar..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft" className="text-xs">Rascunho</SelectItem>
                        <SelectItem value="sent" className="text-xs">Enviado</SelectItem>
                        <SelectItem value="approved" className="text-xs">Aprovado</SelectItem>
                        <SelectItem value="rejected" className="text-xs">Rejeitado</SelectItem>
                        <SelectItem value="won" className="text-xs">Ganho</SelectItem>
                        <SelectItem value="lost" className="text-xs">Perdido</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">Ações</span>
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      className="h-10 px-5 gap-2 shadow-lg shadow-red-500/20 font-bold hover:scale-105 transition-transform"
                      onClick={handleBulkDelete}
                      disabled={isBulkActionLoading}
                    >
                      {isBulkActionLoading ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      ) : (
                        <Trash className="h-4 w-4" />
                      )}
                      Excluir Seleção
                    </Button>
                  </div>
                </div>
              </div>
            )}

          {/* Integrated Pagination Footer */}
          <div className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-between gap-4 py-3 px-6 border-t bg-muted/20 transition-colors rounded-b-lg">
            <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
              <span className="opacity-60">Mostrando</span> <span className="text-foreground">{quotations.length > 0 ? 1 : 0}</span> <span className="opacity-60">a</span> <span className="text-foreground">{quotations.length}</span> <span className="opacity-60">de</span> <span className="text-foreground font-bold">{quotations.length}</span> <span className="opacity-60 text-xs uppercase ml-1">orçamentos</span>
            </span>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled
                className="h-7 w-7 p-0 border-border/40 bg-background/50"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>

              <div className="flex items-center px-3 h-7">
                <span className="text-[10px] font-bold uppercase tracking-tight">
                  Página <span className="text-primary">1</span> <span className="text-muted-foreground/60 mx-1">/</span> 1
                </span>
              </div>

              <Button
                variant="outline"
                size="sm"
                disabled
                className="h-7 w-7 p-0 border-border/40 bg-background/50"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-in fade-in duration-500">
            {quotations.map((quotation: any) => (
              <Card 
                key={quotation.id} 
                className={cn(
                  "group hover:shadow-lg transition-all duration-300 border-l-4 overflow-hidden flex flex-col relative rounded-lg",
                  selectedIds.has(quotation.id) && "ring-2 ring-primary bg-primary/5"
                )}
                style={{ 
                  borderLeftColor: 
                    quotation.status === 'won' || quotation.status === 'approved' ? '#22c55e' : 
                    quotation.status === 'rejected' || quotation.status === 'lost' ? '#ef4444' : 
                    quotation.status === 'sent' ? '#3b82f6' : 
                    '#a8a29e'
                }}
              >
                <div className="absolute top-2 left-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Checkbox 
                    checked={selectedIds.has(quotation.id)}
                    onCheckedChange={() => toggleSelectId(quotation.id)}
                    className="bg-background shadow-md border-primary/20"
                  />
                </div>
                {selectedIds.has(quotation.id) && (
                   <div className="absolute top-2 left-2 z-10">
                    <Checkbox 
                      checked={true}
                      onCheckedChange={() => toggleSelectId(quotation.id)}
                      className="bg-background shadow-md"
                    />
                  </div>
                )}
                <CardHeader className="pb-2 bg-muted/20 pl-10">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg font-bold flex items-center gap-2">
                        {quotation.number}
                      </CardTitle>
                      <CardDescription className="line-clamp-1 mt-1 font-medium text-foreground/80">
                        {quotation.customer_name}
                      </CardDescription>
                    </div>
                    {getStatusBadge(quotation.status)}
                  </div>
                </CardHeader>
                
                <CardContent className="py-4 flex-1">
                  <div className="grid gap-2 text-sm">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Data:</span>
                      <span className="font-medium text-foreground">{format(new Date(quotation.created_at), "dd/MM/yyyy", { locale: ptBR })}</span>
                    </div>
                    {quotation.customer_phone && (
                       <div className="flex justify-between text-muted-foreground">
                        <span>Telefone:</span>
                        <span className="font-medium text-foreground">{quotation.customer_phone}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-muted-foreground">
                      <span>Itens:</span>
                      <span className="font-medium text-foreground">{quotation.quote_items?.length || 0}</span>
                    </div>
                    {quotation.delivery_forecast && (
                       <div className="flex justify-between text-muted-foreground">
                        <span>Previsão:</span>
                        <span className="font-medium text-foreground">{format(new Date(quotation.delivery_forecast), "dd/MM/yyyy", { locale: ptBR })}</span>
                      </div>
                    )}
                  </div>
                </CardContent>

                <Separator />

                <CardFooter className="pt-4 bg-muted/10 flex flex-col gap-4">
                  <div className="w-full flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Valor Total</span>
                    <span className="text-xl font-bold text-primary">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(quotation.total || 0)}
                    </span>
                  </div>

                  <div className="flex justify-end gap-1 w-full">
                    <Button 
                      variant="ghost" 
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        setSelectedQuotation(quotation);
                        setViewDialogOpen(true);
                      }}
                      title="Visualizar"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>

                    {quotation.status === 'draft' && (
                        <Button 
                        variant="ghost" 
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-blue-600"
                        onClick={() => {
                            setQuotationToEdit(quotation);
                            setFormDialogOpen(true);
                        }}
                        title="Editar"
                        >
                        <Edit2 className="h-4 w-4" />
                        </Button>
                    )}



                    {quotation.status === 'draft' || quotation.status === 'sent' ? (
                      <>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-green-600"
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
                    ) : null}
                    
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
                </CardFooter>
            </Card>
            ))}
          </div>
        )}
      </ModuleListContent>
      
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
      {/* Novo Dialog de Formulário Unificado */}
      <SalesQuotationDialog
        open={formDialogOpen}
        onOpenChange={setFormDialogOpen}
        userCompany={companyData?.companyId || ''}
        quotationToEdit={quotationToEdit}
        onSuccess={handleSuccess}
      />

      {/* Modal de Preview do PDF */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-5xl max-h-[95vh] flex flex-col p-0">
          <div className="p-6 pb-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Preview do Orçamento
              </DialogTitle>
              <DialogDescription>
                Visualize o documento atual gerado pelo sistema.
              </DialogDescription>
            </DialogHeader>
          </div>
          
          <div className="flex-1 overflow-auto border-x bg-muted min-h-0" style={{ maxHeight: 'calc(95vh - 200px)' }}>
            {!previewPdfUrl ? (
              <div className="flex flex-col items-center justify-center h-full gap-4 min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                <p className="text-muted-foreground">Carregando preview...</p>
              </div>
            ) : (
              <iframe
                src={previewPdfUrl}
                className="w-full h-full"
                title="Preview do Orçamento"
                style={{ minHeight: '600px' }}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showHardDeleteConfirm} onOpenChange={setShowHardDeleteConfirm}>
        <AlertDialogContent className="border-red-600 border-2">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-red-600 flex items-center gap-2">
              <ShieldAlert className="h-6 w-6" />
              CONFIRMAR HARD DELETE?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-foreground">
              Esta ação é <span className="font-bold text-red-600">IRREVERSÍVEL</span>.
              <br /><br />
              Isso excluirá permanentemente:
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li>O Orçamento <strong>#{quoteToHardDelete?.number || quoteToHardDelete?.id?.slice(0, 8)}</strong></li>
                <li>Todas as Ordens de Produção vinculadas</li>
                <li>Todas as Transações Financeiras vinculadas</li>
                <li>Todos os Itens do orçamento</li>
              </ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setShowHardDeleteConfirm(false);
              setQuoteToHardDelete(null);
            }}>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => quoteToHardDelete && hardDeleteQuoteMutation.mutate(quoteToHardDelete.id)}
              className="bg-red-700 hover:bg-red-800 text-white"
            >
              SIM, DELETAR TUDO
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default QuotationModule;
