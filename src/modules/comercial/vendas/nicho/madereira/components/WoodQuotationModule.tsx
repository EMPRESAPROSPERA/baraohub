import { useState, useMemo, useEffect } from "react";
import { WOOD_ESSENCES, WOOD_CALIBERS } from "@/modules/operacional/estoque-erp/nicho/madereira/constants/wood";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from "@/core/ui/library/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/core/ui/library/command";
import { Checkbox } from "@/core/ui/library/checkbox";
import { toast } from "@/core/ui/hooks/useToast";
import { Plus, Trash2, FileText, Check, ChevronsUpDown, UserPlus, AlertTriangle, Printer, Eye, Edit2, ThumbsUp,
  ThumbsDown,
  Wrench,
  Package,
  Coins,
  Send, X, FileDown, Info, MoreVertical, ChevronLeft, ChevronRight, Trash } from "lucide-react";
import { cn } from "@/core/ui/utils";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { PaymentTermsSelect } from "@/modules/comercial/comum/financeiro/components/PaymentTermsSelect";
import { Badge } from "@/core/ui/library/badge";
import { Alert, AlertDescription, AlertTitle } from "@/core/ui/library/alert"; // Restore
import { deductStockByLength } from "@/modules/comercial/crm/nicho/madereira/comercial/shared/hooks/useWoodStockByLength";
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
import { Eraser, ShieldAlert } from "lucide-react";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { generateWoodQuotationPDF } from "./WoodQuotationPDFGenerator";
import { calculateWoodVolume } from "@/core/utils/wood-calculations";
import { generatePDFFromTemplate } from "@/core/modules/pdf-designer/utils/PDFRendererEngine";
import { PDFTemplateSelector } from "./PDFTemplateSelector";
import { usePDFTemplates, type SmartTemplateContent } from "../hooks/usePDFTemplates";
import { pdf } from '@react-pdf/renderer';
import { SmartPDFDocument } from "@/core/modules/document-editor/pdf-generator/SmartPDFRenderer";
import { SalesQuotationDialog } from "./SalesQuotationDialog";
import { getQuoteSettings } from "./WoodQuotationN8NService";
import { ModuleListEmptyState } from "@/core/ui/Layout/ModuleListEmptyState"; // Core Empty State
import { ModuleListContent } from "@/core/ui/Layout/ModuleListContent"; // Core List Container
import { Search } from "lucide-react"; // Ensure Search is imported if not already

// Removido import de DofLote - não é mais necessário
import { formatCPF, formatCNPJ, stringToDate, dateToString } from "@/core/utils/formatUtils";
import { Calendar } from "@/core/ui/library/calendar";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import logoBaraoMadeiras from "@/assets/barao-madeiras-logo.jpg";
import { DEFAULT_WOOD_ORDER_TEMPLATE, DEFAULT_WOOD_QUOTE_TEMPLATE } from "./WoodDefaultTemplates";
import { QuotationViewDialog } from "./QuotationViewDialog";

// Helper to chunk items for pagination
const chunkItems = (items: any[], itemsPerPage: number) => {
  const chunks = [];
  for (let i = 0; i < items.length; i += itemsPerPage) {
    chunks.push(items.slice(i, i + itemsPerPage));
  }
  return chunks;
};

// Helper to convert image URL to Base64 (needed for PDF rendering)
const getBase64FromUrl = async (url: string): Promise<string> => {
    const data = await fetch(url);
    const blob = await data.blob();
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => {
            const base64data = reader.result as string;
            resolve(base64data);
        };
    });
};

const PAGE_ITEM_LIMIT = 18; // Adjust based on table height available



interface Customer {
  id: string;
  name: string;
  document: string;
  phone: string;
  email: string;
  customer_type: string;
  street_type?: string;
  street_name?: string;
  number?: string;
  block?: string;
  lot?: string;
  neighborhood?: string;
  condominium?: string;
  km?: string;
  city?: string;
  reference?: string;
}


interface QuoteWithDetails {
  id: string;
  customer_id?: string;
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  total_price: number;
  total?: number;
  total_value?: number;
  status: string;
  created_at: string;
  valid_until?: string;
  payment_condition?: string;
  payment_terms?: string;
  payment_method_id?: string;
  notes?: string;
  quote_items?: any[];
  mod_comercial_orcamentos_itens?: any[];
  document_number?: string;
}
export interface WoodQuotationModuleProps {
  quotes?: QuoteWithDetails[];
  searchTerm?: string;
  onEdit?: (quote: QuoteWithDetails) => void;
  isLoading?: boolean;
  onAdd?: () => void;
}

export function WoodQuotationModule({ quotes: externalQuotes, searchTerm = "", onEdit, isLoading: externalLoading, onAdd }: WoodQuotationModuleProps) {
  const queryClient = useQueryClient();
  const { data: companyData, isAdmin } = useCompanyScope();

  const userCompany = companyData?.companyId;
  const userRole = companyData?.role;

  const { templates, isLoading: templatesLoading } = usePDFTemplates();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("default");
  const [isCreating, setIsCreating] = useState(false);
  
  

  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showPreviewForApproval, setShowPreviewForApproval] = useState(false);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [previewPdfBlob, setPreviewPdfBlob] = useState<Blob | null>(null);
  const [previewPdfUrlForApproval, setPreviewPdfUrlForApproval] = useState<string | null>(null);
  const [pendingApprovalQuoteId, setPendingApprovalQuoteId] = useState<string | null>(null);
  const [showApprovalConfirm, setShowApprovalConfirm] = useState(false);
  const [quoteToApprove, setQuoteToApprove] = useState<QuoteWithDetails | null>(null);
  const [quoteToHardDelete, setQuoteToHardDelete] = useState<QuoteWithDetails | null>(null);
  const [showHardDeleteConfirm, setShowHardDeleteConfirm] = useState(false);
  const [showDeleteAllConfirm, setShowDeleteAllConfirm] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkActionLoading, setIsBulkActionLoading] = useState(false);

  const toggleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(quotes.map((q: any) => q.id)));
    } else {
      setSelectedIds(new Set());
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
  
  const handleBulkStatusUpdate = async (newStatus: string) => {
    if (selectedIds.size === 0) return;
    
    setIsBulkActionLoading(true);
    try {
      const ids = Array.from(selectedIds);
      const { error } = await supabase
        .from(TABLES.ORCAMENTOS_PROPOSTAS)
        .update({ status: newStatus })
        .in('id', ids);

      if (error) throw error;

      toast({
        title: "Status atualizado!",
        description: `${ids.length} orçamentos foram atualizados para "${newStatus}".`,
      });
      
      setSelectedIds(new Set());
      refetchQuotes();
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
    } catch (error: any) {
      console.error("Erro ao atualizar status em massa:", error);
      toast({
        title: "Erro ao atualizar",
        description: "Não foi possível atualizar os orçamentos selecionados.",
        variant: "destructive"
      });
    } finally {
      setIsBulkActionLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    
    if (!window.confirm(`Tem certeza que deseja excluir ${selectedIds.size} orçamentos permanentemente?`)) {
        return;
    }

    setIsBulkActionLoading(true);
    try {
      const ids = Array.from(selectedIds);
      const { error } = await supabase
        .from(TABLES.ORCAMENTOS_PROPOSTAS)
        .delete()
        .in('id', ids);

      if (error) throw error;

      toast({
        title: "Excluídos com sucesso!",
        description: `${ids.length} orçamentos foram removidos.`,
      });
      
      setSelectedIds(new Set());
      refetchQuotes();
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
    } catch (error: any) {
      console.error("Erro ao excluir em massa:", error);
      toast({
        title: "Erro ao excluir",
        description: "Não foi possível excluir os orçamentos selecionados.",
        variant: "destructive"
      });
    } finally {
      setIsBulkActionLoading(false);
    }
  };
  
  const [viewingQuote, setViewingQuote] = useState<QuoteWithDetails | null>(null);
  const [quotationToEdit, setQuotationToEdit] = useState<QuoteWithDetails | null>(null);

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

  // Realtime subscription para orçamentos de madeiras
  useEffect(() => {
    if (!userCompany) return;

    console.log('[WoodQuotationModule] 🔄 Configurando Realtime para orçamentos de madeiras');

    const channel = supabase
      .channel('quotations-wood-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'quotes', // Escutar a tabela base diretamente para Realtime
          filter: userCompany ? `hub_company_id=eq.${userCompany}` : undefined
        },
        (payload) => {
          console.log('[WoodQuotationModule] 🔔 Mudança detectada em orçamentos:', payload);
          queryClient.invalidateQueries({ queryKey: ["quotes", userCompany, userRole] });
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
          console.log('[WoodQuotationModule] 🔔 Mudança detectada em itens de orçamento:', payload);
          queryClient.invalidateQueries({ queryKey: ["quotes", userCompany, userRole] });
        }
      )
      .subscribe();

    return () => {
      console.log('[WoodQuotationModule] 🔌 Desconectando Realtime');
      supabase.removeChannel(channel);
    };
  }, [userCompany, userRole, queryClient]);

  // Buscar orçamentos criados - TODOS OS STATUS
  const { data: internalQuotes = [], refetch: refetchQuotes } = useQuery({
    queryKey: ["quotes", userCompany, userRole],
    queryFn: async () => {
      console.log('[WoodQuotationModule] 🔍 Buscando TODOS os orçamentos de MADEIRAS para empresa:', userCompany);
      console.log('[WoodQuotationModule] 👤 Usuário é superadmin?', userRole === 'superadmin');
      console.log('[WoodQuotationModule] 📋 Dados completos:', { userCompany, userRole, isAdmin });
      
      // Construir query base - buscar TODOS os status
      let query = supabase
        .from(TABLES.PROPOSALS)
        .select('*') // Removendo embeddings de clientes/payment_terms para evitar erros de relação em Views. Usaremos colunas planas.
        .eq('quote_type', 'wood');
      
      // Sempre filtrar por empresa (mesmo para superadmin) no contexto de navegação
      if (userCompany) {
        console.log('[WoodQuotationModule] 🔒 Aplicando filtro de empresa:', userCompany);
        query = query.eq('hub_company_id', userCompany);
      } else {
        console.log('[WoodQuotationModule] ⚠️ Sem empresa definida no contexto');
      }
      
      const { data, error } = await query.order("created_at", { ascending: false });
      
      console.log('[WoodQuotationModule] 📊 Resultado da query:', { 
        dataLength: data?.length, 
        error: error?.message,
        hasError: !!error,
        statusDistribution: data?.reduce((acc: any, q: any) => {
          acc[q.status] = (acc[q.status] || 0) + 1;
          return acc;
        }, {}),
        firstQuote: data?.[0]
      });
      
      if (error) {
        console.error('[WoodQuotationModule] ❌ Erro na query:', error);
        throw error;
      }

      // Se conseguiu buscar, agora buscar itens separadamente
      if (data && data.length > 0) {
        const quoteIds = data.map(q => q.id);

      // Buscar IDs de orçamentos que já possuem ordens de produção
      const { data: existingProdOrders } = await supabase
        .from(TABLES.PRODUCTION_ORDERS || 'vw_mod_production_orders')
        .select('mod_quote_id')
        .in('mod_quote_id', quoteIds);

      const quotesWithProdOrders = new Set(existingProdOrders?.map((o: any) => o.mod_quote_id) || []);

      // Buscar IDs de orçamentos que já possuem movimentos de estoque
      // NOTE: Using a simpler query or checking filter validity. 
      // If reference_id is TEXT/UUID, the IN filter is correct. 
      // Ensuring we select specific column to optimize.
      const { data: existingStockMovements } = await supabase
        .from(TABLES.STOCK_MOVEMENTS || 'vw_mod_stock_movements')
        .select('quote_id')
        .in('quote_id', quoteIds); // Changed from reference_id to quote_id based on dof.types.ts

      const quotesWithStock = new Set(existingStockMovements?.map((m: any) => m.quote_id) || []);

      // Buscar itens
      const { data: itemsData, error: itemsError } = await supabase
          .from(TABLES.PROPOSAL_ITEMS)
          .select('*')
          .in('quote_id', quoteIds);
        
        console.log('[WoodQuotationModule] 📦 Itens encontrados:', itemsData?.length || 0);
        
        // Agrupar itens por quote_id
        const itemsByQuoteId = new Map();
        (itemsData || []).forEach((item: any) => {
          if (!itemsByQuoteId.has(item.quote_id)) {
            itemsByQuoteId.set(item.quote_id, []);
          }
          itemsByQuoteId.get(item.quote_id).push(item);
        });
        
        // Adicionar itens aos orçamentos
        return data.map((quote: any) => {
          const customer = customers.find(c => c.id === quote.customer_id);
          
          return {
            ...quote,
            clientes: quote.clientes || {
              name: customer?.name || quote.customer_name || 'Cliente (Recuperado)',
              phone: customer?.phone || quote.customer_phone,
              email: customer?.email || quote.customer_email,
              address: quote.customer_address || '',
              document: customer?.document || quote.customer_document || ''
            },
            customer_address: quote.customer_address || '',
            customer_document: quote.customer_document || '',
          total_price: quote.total || 0,
          payment_condition: quote.payment_terms?.description || quote.payment_terms?.name || quote.payment_terms || 'A combinar',
          quote_items: itemsByQuoteId.get(quote.id) || [],
          mod_comercial_orcamentos_itens: (itemsByQuoteId.get(quote.id) || []).map((item: any) => ({
            ...item,
            total_price: item.total_price || (item.quantity * item.unit_price) || 0
          })),
          has_production_order: quotesWithProdOrders.has(quote.id),
          has_stock_movement: quotesWithStock.has(quote.id)
          };
        });
      }
      
      return [];
    },
    enabled: !externalQuotes && ((!!userCompany || isAdmin === true) && companyData !== undefined),
  });
  
  const quotes = externalQuotes || internalQuotes;

  // Buscar TODOS os produtos de madeira (com e sem estoque) com categoria
  const { data: allWoodProducts = [] } = useQuery({
    queryKey: ["all-wood-products", userCompany],
    queryFn: async () => {
      const { data, error } = await supabase
        
        .from(TABLES.CATALOG_ITEMS)
        .select("*, unit_of_measure")
        .eq('hub_company_id', userCompany);
      if (error) throw error;
      
      // Buscar categorias separadamente
      const categoryIds = [...new Set(data.map(p => p.category_id).filter(Boolean))];
      const { data: categories } = await supabase
        
        .from(TABLES.CATEGORIES)
        .select("id, name")
        .in("id", categoryIds);
      
      const categoryMap = new Map(categories?.map(c => [c.id, c.name]) || []);
      return data.map(p => ({
        ...p,
        categoryName: p.category_id ? categoryMap.get(p.category_id) || "Sem categoria" : "Sem categoria"
      }));
    },
    enabled: !!userCompany,
  });

  // Buscar produtos COM estoque (para verificação e alternativas)
  const { data: inStockProducts = [] } = useQuery({
    queryKey: ["wood-products-stock", userCompany],
    queryFn: async () => {
      const { data, error } = await supabase
        
        .from(TABLES.CATALOG_ITEMS)
        .select("*")
        .eq('hub_company_id', userCompany)
        .gt("stock_quantity", 0);
      if (error) throw error;
      return data;
    },
    enabled: !!userCompany,
  });

  // Produtos agrupados por nome e categoria para o seletor
  const productOptions = useMemo(() => {
    return allWoodProducts.map(p => ({
      id: p.id,
      name: p.name,
      categoryName: p.categoryName || "Sem categoria",
      essence: p.wood_essence || "",
      caliber: p.wood_caliber || "",
      price: p.price || 0,
      sku: p.sku || "",
      stockQuantity: p.stock_quantity || 0,
      hasStock: (p.stock_quantity || 0) > 0
    })).sort((a, b) => a.name.localeCompare(b.name));
  }, [allWoodProducts]);





  // Helper to create multi-page template dynamically
  const createMultiPageTemplate = (baseTemplate: any, items: any[], logoBase64: string) => {
    const pages = [];
    const itemChunks = chunkItems(items, PAGE_ITEM_LIMIT);
    const totalPages = itemChunks.length;

    // Deep clone the base page definition from the template
    // Assuming the template has at least one page defined in 'pages' array or we fallback
    const basePageDef = baseTemplate.pages?.[0] || { elements: baseTemplate.elements || [], pageSize: 'a4' };

    for (let i = 0; i < totalPages; i++) {
        const isLastPage = i === totalPages - 1;
        const currentItems = itemChunks[i];
        
        // Clone elements
        let pageElements = JSON.parse(JSON.stringify(basePageDef.elements));

        // 1. Inject Logo (if needed override)
        // The engine handles {{logo_url}} replacement, but we can also force it here if we want to be sure
        // or we rely on the data injection. Let's rely on data injection for simplicity, 
        // BUT we need to make sure the "items_table" has the correct data for THIS page.
        
        // 2. Adjust Table for this page
        const tableElement = pageElements.find((el: any) => el.id === 'items_table');
        if (tableElement) {
             // We need to create a unique dataKey for this page's items or Replace the table data directly?
             // The engine looks for 'items' in the data object. 
             // IF we use the SAME data object for all pages, it will print ALL items on ALL pages.
             // AUTOMATIC PAGINATION support in the engine would be best, but here we are doing MANUAL pagination
             // by creating multiple pages in the template.
             // SO, we must point the table to a unique key, e.g., "items_page_0", "items_page_1"
             // OR we hardcode the data into the element (not supported by engine interface easily)
             
             if (tableElement.tableData) {
                 tableElement.tableData.dataKey = `items_page_${i}`;
             }
        }
        
        // 3. Hide Totals/Signature on non-last pages
        if (!isLastPage) {
            const elementsToHide = [
                "total_products", "total_order", "total_paid", "payment_method",
                "sig_line_seller", "sig_text_seller", "sig_line_client", "sig_text_client",
                "footer_note", "obs_title", "obs_div", "obs_content", 
                "total_lbl", "total_val", "cond_title", "cond_div", "cond_pay", "cond_valid",
                "footer_at", "footer_seller", "footer_dept"
            ];
            pageElements = pageElements.filter((el: any) => !elementsToHide.includes(el.id));
        }

        pages.push({
            ...basePageDef,
            elements: pageElements
        });
    }

    return {
        ...baseTemplate,
        pages: pages
    };
  };

  const cancelPreview = () => {
    setShowPreview(false);
    setPreviewPdfUrl(null);
  };

  const handleConfirmCreate = () => {
    toast({ 
      title: "Recurso em transição", 
      description: "A criação de orçamentos agora é feita via SalesQuotationDialog.",
      variant: "destructive"
    });
  };

  const createQuoteMutation = { isPending: false }; // Placeholder for dead JSX



  const cancelPreviewForApproval = () => {
    setPreviewPdfUrlForApproval(null);
    setShowPreviewForApproval(false);
    setPendingApprovalQuoteId(null);
  };

  const confirmApproval = async () => {
    if (!pendingApprovalQuoteId) {
      toast({
        title: "Erro",
        description: "Nenhum orçamento selecionado para aprovação.",
        variant: "destructive"
      });
      return;
    }

    try {
      await updateQuoteStatusMutation.mutateAsync({
        quoteId: pendingApprovalQuoteId,
        status: "approved"
      });
      
      // Fechar preview após aprovação
      cancelPreviewForApproval();
    } catch (error) {
      console.error('Erro ao aprovar orçamento:', error);
      toast({
        title: "Erro ao aprovar orçamento",
        description: error.message || error.details || "Erro desconhecido",
        variant: "destructive"
      });
    }
  };

  // ✅ Abrir modal de confirmação de aprovação (sem preview de PDF)
  const handleOpenApprovalConfirm = (quote: QuoteWithDetails) => {
    setQuoteToApprove(quote);
    setShowApprovalConfirm(true);
  };

  // ✅ Cancelar confirmação de aprovação
  const handleCancelApprovalConfirm = () => {
    setShowApprovalConfirm(false);
    setQuoteToApprove(null);
  };

  // ✅ Confirmar aprovação diretamente (sem preview de PDF)
  const handleConfirmApprovalDirect = async () => {
    if (!quoteToApprove) return;

    try {
      await updateQuoteStatusMutation.mutateAsync({
        quoteId: quoteToApprove.id,
        status: "approved"
      });
      
      setShowApprovalConfirm(false);
      setQuoteToApprove(null);
      
      toast({
        title: "Orçamento aprovado com sucesso!",
        description: "O orçamento foi marcado como ganho.",
      });
    } catch (error) {
      console.error('Erro ao aprovar orçamento:', error);
      toast({
        title: "Erro ao aprovar orçamento",
        description: error.message || error.details || "Erro desconhecido",
        variant: "destructive"
      });
    }
  };

  // ✅ Função para preview simples sem aprovação
  const handlePreviewQuote = async (quoteId: string) => {
    const quote = quotes.find(q => q.id === quoteId);
    if (!quote) {
      toast({
        title: "Erro",
        description: "Orçamento não encontrado.",
        variant: "destructive"
      });
      return;
    }

    if (quote.pdf_url) {
        console.log('[WoodQuotationModule] 📂 Abrindo PDF Salvo:', quote.pdf_url);
        window.open(quote.pdf_url, '_blank');
        return;
    }

    // Buscar descrição das condições de pagamento se houver ID
    let paymentTermsDescription = quote.payment_terms;
    
    if (quote.payment_terms) {
      const { data: pt } = await supabase.from(TABLES.ORCAMENTOS_CONDICOES_PAGAMENTO)
        .select('description, name, installments, payment_method_id')
        .eq('id', quote.payment_terms)
        .maybeSingle();
      
      if (pt) {
        let methodName = '';
        if (pt.payment_method_id) {
            const { data: pm } = await supabase.from('mod_finance.payment_methods').select('name').eq('id', pt.payment_method_id).maybeSingle();
            if (pm) methodName = pm.name;
        }
        
        if (pt.payment_method_id && pt.installments) {
            paymentTermsDescription = `${methodName} - ${pt.installments}x ${pt.description ? `(${pt.description})` : ''}`;
        } else {
            paymentTermsDescription = pt.description || pt.name;
        }
      }
    }

    // Preview para aprovação de orçamento existente
    setShowPreviewForApproval(true);
    setPreviewPdfUrlForApproval(null);
    setPendingApprovalQuoteId(quoteId);

    try {
      // 1. Fetch auxiliary data
      // Buscar CNPJ e Nome da empresa
      let companyName = '';
      let companyTagline = '';
      let companyPhone = '';
      let companyWebsite = '';
      let companyEmail = '';

      if (userCompany) {
        const { data: dbCompany } = await supabase
            .from('vw_core_hub_companies')
            .select('cnpj, name, trade_name, legal_name, metadata')
            .eq('id', userCompany)
            .single();

         if (dbCompany) {
          companyCnpj = dbCompany.cnpj || '';
          companyName = dbCompany.trade_name || dbCompany.name || dbCompany.legal_name || '';
          
          const meta = (dbCompany.metadata as any) || {};
          companyTagline = meta.tagline || '';
          companyPhone = meta.phone || '';
          companyWebsite = meta.website || '';
          companyEmail = meta.email || '';

          if (!companyName) {
              throw new Error("Nome da empresa não configurado no sistema.");
          }
        } else {
            throw new Error("Informações da empresa não encontradas para gerar o PDF.");
        }
      } else {
          throw new Error("ID da empresa não disponível no contexto de vendas.");
      }

      let customerDocument = '';
      let customerAddress = '';
      let customerFullData: any = {};
      
      if (quote.customer_id) {
        const { data: cd } = await supabase.from(TABLES.CLIENTES).select('*').eq('id', quote.customer_id).single();
        if (cd) {
          customerFullData = cd;
          customerDocument = cd.document || '';
          const addressParts = [];
          if (cd.street_type && cd.street_name) addressParts.push(`${cd.street_type} ${cd.street_name}`);
          if (cd.number) addressParts.push(`nº ${cd.number}`);
          if (cd.neighborhood) addressParts.push(cd.neighborhood);
          if (cd.city) addressParts.push(cd.city);
          customerAddress = addressParts.join(', ');
        }
      }

      // Format Document
      let formattedDocument = customerDocument;
      if (customerDocument) {
         const cleaned = customerDocument.replace(/\D/g, '');
         if (cleaned.length === 11) formattedDocument = formatCPF(customerDocument);
         else if (cleaned.length === 14) formattedDocument = formatCNPJ(customerDocument);
      }

      // 2. Prepare Data using Helper
      // Need to map quote items to WoodItem structure expected by helper? 
      // Or just map them directly to template structure here. 
      // The helper `generateQuotePDFData` expects WoodItem[].
      // The `quote.quote_items` might have different keys.
      
      const logoBase64 = await getBase64FromUrl(logoBaraoMadeiras);
      
      const pdfData: any = {
          number: quote.order_number || quote.id.slice(0, 8),
          created_at: quote.created_at,
          valid_until: quote.valid_until,
          customer_name: quote.customer_name || quote.customer?.name,
          customer_phone: quote.customer_phone || quote.customer?.phone,
          customer_email: (quote.customer as any)?.email,
          customer_address: customerAddress,
          customer_document: formattedDocument,
          company_cnpj: companyCnpj,
          company_name: companyName,
          company_tagline: companyTagline,
          company_phone: companyPhone,
          company_website: companyWebsite,
          company_email: companyEmail,
          quote_items: [], // Will populate below
          total: quote.total_price || quote.total || 0,
          payment_terms: paymentTermsDescription,
          observations: quote.notes
      };
      
      const mappedItems = (quote.quote_items || []).map((item: any, index: number) => ({
          index: index + 1,
          product_code: item.product_code || '-',
          product_name: item.product_name || item.name || `Item ${index + 1}`,
          category_name: item.category_name || '', // Need to fetch or join if missing
          quantity: item.quantity,
          price: (item.unit_price || item.price || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
          total_price: (item.total_price || item.total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
          unit: item.unit || 'un',
          volume_m3: (() => {
            let woodLength = undefined;
            try {
              if (item.description) {
                const desc = JSON.parse(item.description);
                woodLength = desc.selectedLength || desc.requestedLength;
              }
            } catch (e) {}
            
            return calculateWoodVolume({
              unitOfMeasure: item.unit || item.product?.unit_of_measure,
              woodCaliber: item.product?.wood_caliber || item.product_name,
              woodLength: woodLength,
              quantity: item.quantity
            }).toFixed(3);
          })()
      }));

      const fullData = {
          ...pdfData,
          logo_url: logoBase64,
          created_at: format(new Date(quote.created_at), "dd/mm/yyyy HH:mm"),
          valid_until: quote.valid_until ? format(new Date(quote.valid_until), "dd/MM/yyyy") : '',
          delivery_forecast: quote.delivery_forecast ? format(new Date(quote.delivery_forecast), "dd/MM/yyyy") : '',
          customer: {
              ...pdfData.customer,
              name: pdfData.customer_name,
              phone: pdfData.customer_phone,
              document: formattedDocument,
              address: customerAddress,
              contact_name: pdfData.customer_name,
              zip_code: customerFullData.zip_code || '',
              neighborhood: customerFullData.neighborhood || '',
              city: customerFullData.city || '',
              reference: customerFullData.reference || '',
              street_type: customerFullData.street_type || '',
              street_name: customerFullData.street_name || '',
              number: customerFullData.number || '',
              block: customerFullData.block || '',
              lot: customerFullData.lot || '',
              condominium: customerFullData.condominium || '',
              km: customerFullData.km || '',
          },
          payment_method: paymentTermsDescription,
          payment_conditions: paymentTermsDescription,
          total_amount: (quote.total_price || quote.total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
      };

      // === GENERATION LOGIC ===
      const settings = await getQuoteSettings(userCompany);
      
      if (settings.n8n_gen_list_actions) {
          // N8N GENERATION & LAZY PERSISTENCE
          console.log('[WoodQuotationModule] 🚀 Gerando via N8N com Lazy Persistence...');
          const { generateRemoteQuotePDF } = await import('./WoodQuotationN8NService');
          
          // Construct payload for N8N (matches structure in Dialog)
          const n8nPayload = {
              ...fullData,
              items: mappedItems.map((i: any) => ({
                 ...i,
                 price: i.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
                 total_price: i.total_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })
              })),
              customer: {
                 ...fullData.customer,
                 contact_name: fullData.customer.name
              }
          };

          const blob = await generateRemoteQuotePDF(n8nPayload, userCompany);
          
          // Upload & Update
          const date = new Date();
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const docNumber = fullData.quote_number;
          const customerId = quote.customer_id || 'unknown';
          const filePath = `${userCompany}/${customerId}/${year}/${month}/${docNumber}.pdf`;

          console.log('[WoodQuotationModule] 📤 Uploading Lazy PDF:', filePath);
          const { error: uploadError } = await supabase.storage
             .from('quotations')
             .upload(filePath, blob, { contentType: 'application/pdf', upsert: true });

          if (!uploadError) {
             const { data: { publicUrl } } = supabase.storage.from('quotations').getPublicUrl(filePath);
             
             await supabase.from(TABLES.ORCAMENTOS_PROPOSTAS)
                .update({ pdf_url: publicUrl })
                .eq('id', quoteId);
                
             console.log('[WoodQuotationModule] ✅ Lazy Persistence concluída:', publicUrl);
          }

          const url = URL.createObjectURL(blob);
          setPreviewPdfUrlForApproval(url);

      } else {

      // 3. Select Template - Determine if Order (Approved) or Quote (Pending)
      // If status is 'approved' or 'won', use Order Template
      let templateToUse = DEFAULT_WOOD_QUOTE_TEMPLATE;
      if (quote.status === 'approved' || quote.status === 'won') {
          templateToUse = DEFAULT_WOOD_ORDER_TEMPLATE;
      }
      
      // Check for Selected Template Override
       let isSmartTemplate = false;
       let smartContent: SmartTemplateContent | null = null;
      
      if (selectedTemplateId && selectedTemplateId !== 'default') {
          const t = templates.find(t => t.id === selectedTemplateId);
          if (t) {
              if (t.type === 'smart') {
                  isSmartTemplate = true;
                  smartContent = t.content as SmartTemplateContent;
              } else if (t.content) {
                  templateToUse = t.content;
              }
          }
      }

      if (isSmartTemplate && smartContent) {
            console.log('[WoodQuotationModule] 🧠 Generating Smart PDF (Existing Quote)');
            const smartData = {
                ...fullData,
                items: mappedItems,
                quote: {
                    number: fullData.order_number,
                    date: fullData.created_at,
                    total: fullData.total_amount,
                    observations: fullData.notes
                }
            };

            const blob = await pdf(
                <SmartPDFDocument 
                    content={smartContent} 
                    data={smartData} 
                />
            ).toBlob();
            
            const url = URL.createObjectURL(blob);
            setPreviewPdfUrlForApproval(url);
            return;
      }

      // Generate Multi-Page
      const multiPageTemplate = createMultiPageTemplate(templateToUse, mappedItems, logoBase64);

      // Add paged items
      const itemChunks = chunkItems(mappedItems, PAGE_ITEM_LIMIT);
      itemChunks.forEach((chunk, i) => {
           (fullData as any)[`items_page_${i}`] = chunk;
      });

      // 4. Render
      const pdfBytes = await generatePDFFromTemplate(multiPageTemplate, fullData);
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setPreviewPdfUrlForApproval(url);
      }

    } catch (error) {
      console.error('Erro ao gerar preview:', error);
      setShowPreviewForApproval(false);
      setPreviewPdfUrlForApproval(null);
      toast({ title: "Erro", description: "Falha ao gerar PDF" });
    }
  };




  // Atualizar status do orçamento
  const updateQuoteStatusMutation = useMutation({
    mutationFn: async ({ quoteId, status }: { quoteId: string; status: string }) => {
      let statusToApply = status;
      const quote = quotes.find(q => q.id === quoteId);
      
      if (status === "approved" && quote && checkInsufficientStock(quote)) {
        statusToApply = "encomendar";
      }

      const { error } = await supabase
        .from(TABLES.ORCAMENTOS_PROPOSTAS)
        .update({ status: statusToApply })
        .eq("id", quoteId);
      if (error) throw error;


      // Se ganho ou encomendar, criar itens de produção E deduzir estoque por tamanho
      if (statusToApply === "approved" || statusToApply === "encomendar") {
        console.log('[WoodQuotationModule] 🎯 Orçamento aprovado - iniciando criação de ordens');
        
        const quote = quotes.find(q => q.id === quoteId);
        console.log('[WoodQuotationModule] 📋 Quote encontrado:', !!quote);
        console.log('[WoodQuotationModule] 📦 Itens do quote:', quote?.quote_items?.length);
        
        if (quote && quote.quote_items) {
          // Validar que temos empresa antes de criar ordem de produção
          if (!userCompany) {
            throw new Error('Empresa não identificada. Não é possível criar ordem de produção.');
          }

          // ✅ VERIFICAR SE JÁ EXISTE ORDEM DE PRODUÇÃO PARA ESTE ORÇAMENTO
          const { data: existingOrders, error: checkError } = await supabase
            .from(TABLES.PRODUCTION_ORDERS)
            .select('id')
            .eq('mod_quote_id', quoteId)
            .limit(1);

          if (checkError) {
            console.error('[WoodQuotationModule] ❌ Erro ao verificar ordens existentes:', checkError);
            throw new Error(`Falha ao verificar ordens de produção: ${checkError.message}`);
          }

          if (existingOrders && existingOrders.length > 0) {
            console.log('[WoodQuotationModule] ⚠️ Ordem de produção já existe para este orçamento');
            // Não criar novamente, mas não é um erro
            return;
          }

          console.log('[WoodQuotationModule] 📋 Criando ordens de produção para empresa:', userCompany);
          console.log('[WoodQuotationModule] 📊 Itens a processar:', quote.quote_items?.length);

          // Usar mod_customer_id (tabela modular) em vez de customer_id (tabela legada)
          // O customer_id do orçamento está em mod_comercial_clientes, não em customers
          const productionItems = quote.quote_items.map((item: any) => ({
            company_id: userCompany,
            hub_company_id: userCompany, // ✅ Campo obrigatório para RLS
            mod_quote_id: quoteId, // ✅ Vincular ao orçamento para evitar duplicação
            mod_customer_id: quote.customer_id || null, // ✅ Usar mod_customer_id (referencia mod_comercial_clientes)
            // Não passar customer_id (referencia customers legado) para evitar erro de FK
            product_name: item.product_name,
            quantity: item.quantity,
            status: "aguardando",
            execution_process: item.observations || "Produzir conforme especificações do produto",
            // ✅ Propagar DOF para rastreabilidade na produção
            dof_lote_id: item.dof_lote_id || null,
            dof_number: item.dof_number || null,
            dof_color_tag: item.dof_color_tag || null,
          }));

          // Validate existing production orders logic was correct, removing temporary logging if verified

          const { data: prodData, error: prodError } = await supabase
            .from(TABLES.PRODUCTION_ORDERS)
            .insert(productionItems)
            .select();
          
          if (prodError) {
            console.error('[WoodQuotationModule] ❌ Erro ao criar ordem de produção:', prodError);
            toast({
              title: "Erro ao criar ordem de produção",
              description: prodError.message,
              variant: "destructive"
            });
            throw new Error(`Falha ao criar ordem de produção: ${prodError.message}`);
          }

          if (prodData) {
             console.log('[WoodQuotationModule] ✅ Ordens de produção criadas:', prodData.length);
             toast({
               title: "Ordens criadas com sucesso",
               description: `${prodData.length} ordens de produção criadas!`
             });
          }

          // Deduzir estoque por tamanho para produtos que usam esse sistema
          for (const item of quote.quote_items) {
            // Verificar se o item tem informações de tamanho no description (JSON)
            try {
              const itemData = JSON.parse(item.description || '{}');
              if (itemData.productId && itemData.selectedLength && itemData.quantityToDeduct) {
                await deductStockByLength(
                  itemData.productId,
                  userCompany!,
                  itemData.selectedLength,
                  itemData.quantityToDeduct
                );
              }
            } catch (e) {
              // Item não tem dados de tamanho, pular
              console.log('Item sem dados de tamanho:', item.product_name);
            }
          }

          // ✅ CRIAR ENTRADA FINANCEIRA
          console.log('[WoodQuotationModule] 💰 Criando entrada financeira para orçamento ganho');
          
          // Verificar se já existe entrada financeira para este orçamento
          const { data: existingFinancialEntry } = await supabase
            .from(TABLES.FINANCIAL_TRANSACTIONS)
            .select('id')
            .eq('source_ref', `ORÇ-${quoteId}`)
            .limit(1);

          if (!existingFinancialEntry || existingFinancialEntry.length === 0) {
            // Buscar descrição das condições de pagamento
            let paymentTermsDescription = quote.payment_terms || 'A combinar';
            
            const isValidUUID = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

            if (quote.payment_terms && typeof quote.payment_terms === 'string' && quote.payment_terms.length < 100 && isValidUUID(quote.payment_terms)) {
              // Se payment_terms é um ID VÁLIDO, buscar descrição
              const { data: paymentTermData } = await supabase
                .from(TABLES.ORCAMENTOS_CONDICOES_PAGAMENTO)
                .select('description, name')
                .eq('id', quote.payment_terms)
                .maybeSingle();
              
              if (paymentTermData) {
                paymentTermsDescription = paymentTermData.description || paymentTermData.name || paymentTermsDescription;
              }
            }

            // Determinar status baseado nas condições de pagamento
            // Se for "À vista" ou similar, status pode ser 'concluída', senão 'pendente'
            const isCashPayment = paymentTermsDescription.toLowerCase().includes('à vista') || 
                                  paymentTermsDescription.toLowerCase().includes('a vista') ||
                                  paymentTermsDescription.toLowerCase().includes('vista');
            
            const financialStatus = isCashPayment ? 'concluída' : 'pendente';

            // Criar entrada financeira
            const { data: financialEntry, error: financialError } = await supabase
              .from(TABLES.FINANCIAL_TRANSACTIONS)
              .insert({
                hub_company_id: userCompany,
                company_id: userCompany,
                date: new Date().toISOString().split('T')[0],
                type: 'receita',
                account: 'Vendas',
                amount: quote.total || quote.total_value || 0,
                description: `Receita do orçamento aprovado - ${quote.customer_name || 'Cliente'}`,
                source_ref: `ORÇ-${quoteId}`,
                status: financialStatus,
                customer_supplier_id: quote.customer_id || null,
                payment_method_id: quote.payment_method_id || null,
              })
              .select()
              .single();

            if (financialError) {
              console.error('[WoodQuotationModule] ❌ Erro ao criar entrada financeira:', financialError);
              // Não bloquear o processo, apenas registrar erro
              toast({
                title: 'Aviso',
                description: 'Orçamento marcado como ganho, mas houve erro ao criar entrada financeira. Você pode criar manualmente.',
                variant: 'default',
              });
            } else {
              console.log('[WoodQuotationModule] ✅ Entrada financeira criada:', financialEntry.id);

              // Atualizar orçamento com financial_entry_id
              const { error: updateFinancialError } = await supabase
                .from(TABLES.ORCAMENTOS_PROPOSTAS)
                .update({ financial_entry_id: financialEntry.id })
                .eq('id', quoteId);

              if (updateFinancialError) {
                console.error('[WoodQuotationModule] ❌ Erro ao atualizar financial_entry_id:', updateFinancialError);
              }

              // Se não for à vista, criar parcelas baseado nas condições de pagamento
              if (!isCashPayment && paymentTermsDescription) {
                // Tentar extrair número de parcelas da descrição (ex: "3x sem juros", "30/60/90 dias")
                const installmentsMatch = paymentTermsDescription.match(/(\d+)\s*x/i) || 
                                         paymentTermsDescription.match(/(\d+)\s*parcela/i);
                
                if (installmentsMatch) {
                  const numInstallments = parseInt(installmentsMatch[1], 10);
                  const totalAmount = quote.total || quote.total_value || 0;
                  const installmentAmount = totalAmount / numInstallments;

                  // Criar parcelas
                  const installments = [];
                  const today = new Date();
                  
                  for (let i = 1; i <= numInstallments; i++) {
                    // Calcular data de vencimento (30 dias por parcela, ajustar conforme necessário)
                    const dueDate = new Date(today);
                    dueDate.setDate(dueDate.getDate() + (i * 30));
                    
                    installments.push({
                      company_id: userCompany,
                      mod_quote_id: quoteId, // Usar mod_quote_id para referenciar mod_comercial_orcamentos_propostas
                      installment_number: i,
                      due_date: dueDate.toISOString().split('T')[0],
                      amount: i === numInstallments 
                        ? totalAmount - (installmentAmount * (numInstallments - 1)) // Última parcela ajusta diferenças de arredondamento
                        : installmentAmount,
                      payment_method_id: quote.payment_method_id || null,
                      status: 'pending',
                    });
                  }

                  if (installments.length > 0) {
                    // Verificar se a tabela order_installments existe e usar estrutura correta
                    // Nota: order_installments usa company_id (legado), não hub_company_id
                    const { error: installmentsError } = await supabase
                      .from('order_installments')
                      .insert(installments.map(inst => ({
                        ...inst,
                        // Garantir que company_id está presente (pode ser igual a hub_company_id)
                        company_id: inst.company_id || userCompany,
                      })));


                    if (installmentsError) {
                      console.error('[WoodQuotationModule] ❌ Erro ao criar parcelas:', installmentsError);
                      // Não bloquear o processo se falhar criar parcelas
                    } else {
                      console.log('[WoodQuotationModule] ✅ Parcelas criadas:', installments.length);
                    }
                  }
                }
              }
            }
          } else {
            console.log('[WoodQuotationModule] ⚠️ Entrada financeira já existe para este orçamento');
          }
        }
      }
    },
    onSuccess: (_, variables) => {
      // Invalida TODAS as queries de orçamentos para garantir refresh completo
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      queryClient.invalidateQueries({ queryKey: ["production-orders", userCompany] });
      
      const statusLabel = variables.status === "approved" ? "ganho" : "perdido";
      const quote = quotes.find(q => q.id === variables.quoteId);
      const itemCount = quote?.quote_items?.length || 0;

      toast({ 
        title: `Orçamento marcado como ${statusLabel}!`,
        description: variables.status === "approved" 
          ? `${itemCount} ${itemCount === 1 ? 'ordem' : 'ordens'} de produção ${itemCount === 1 ? 'criada' : 'criadas'} e entrada financeira registrada com sucesso.` 
          : undefined
      });
      
      // Aguardar um pouco e fazer refetch manual para garantir
      setTimeout(() => {
        queryClient.refetchQueries({ queryKey: ["quotes", userCompany, userRole] });
        queryClient.refetchQueries({ queryKey: ["production-orders", userCompany] });
      }, 500);
    },
    onError: (error: any) => {
      console.error('[WoodQuotationModule] ❌ Erro ao atualizar status/criar OP:', error);
      toast({
        title: 'Erro ao marcar orçamento',
        description: error?.message || 'Falha ao atualizar status ou criar ordens de produção',
        variant: 'destructive',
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
        .from(TABLES.PROPOSAL_ITEMS_TABLE)
        .delete()
        .eq("quote_id", quoteId);
      
      if (itemsError) throw itemsError;

      // Depois deleta o orçamento
      const { error } = await supabase
        .from(TABLES.PROPOSALS_TABLE)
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

  // HARD DELETE - Exclusão profunda
  const hardDeleteQuoteMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      console.log('[WoodQuotationModule] ☢️ Iniciando Hard Delete para quote:', quoteId);

      // 1. DELETE PDF FROM STORAGE
      const { data: quoteData } = await supabase
        .from(TABLES.PROPOSALS_TABLE)
        .select('pdf_url')
        .eq('id', quoteId)
        .single();

      if (quoteData?.pdf_url) {
          const url = quoteData.pdf_url;
          // Extract path from public URL (e.g., .../quotations/COMPANY/CUSTOMER/YEAR/MONTH/QUOTE.pdf)
          const bucketName = 'quotations';
          // Split by bucket name to get relative path
          const pathParts = url.split(`/${bucketName}/`);
          if (pathParts.length > 1) {
              const filePath = decodeURIComponent(pathParts[1]);
              console.log('[WoodQuotationModule] 🗑️ Deletando PDF do Storage:', filePath);
              const { error: storageError } = await supabase.storage
                .from(bucketName)
                .remove([filePath]);
              
              if (storageError) console.error('Erro ao deletar PDF:', storageError);
          }
      }

      // 2. Deletar Ordens de Produção (Modulares e Legado)
      await supabase.from(TABLES.PRODUCTION_ORDERS).delete().eq('mod_quote_id', quoteId);
      await supabase.from('mod_production_orders').delete().eq('mod_quote_id', quoteId);

      // 3. Deletar Transações Financeiras refereciadas
      await supabase.from(TABLES.FINANCIAL_TRANSACTIONS).delete().eq('source_ref', `ORÇ-${quoteId}`);

      // 4. Deletar Parcelas
      await supabase.from('order_installments').delete().eq('mod_quote_id', quoteId);

      // 5. Deletar Itens do Orçamento
      const { error: itemsError } = await supabase
        .from(TABLES.PROPOSAL_ITEMS_TABLE)
        .delete()
        .eq("quote_id", quoteId);
      if (itemsError) throw itemsError;

      // 6. Deletar o Orçamento
      const { error } = await supabase
        .from(TABLES.PROPOSALS_TABLE)
        .delete()
        .eq("id", quoteId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      setShowHardDeleteConfirm(false);
      setQuoteToHardDelete(null);
      toast({
        title: "Orçamento EXTERMINADO",
        description: "Todos os rastros do orçamento foram removidos permanentemente.",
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

  // DELETE ALL - Excluir TUDO
  const deleteAllQuotesMutation = useMutation({
    mutationFn: async () => {
      console.log('[WoodQuotationModule] ☢️☢️☢️ INICIANDO DELETE GLOBAL ☢️☢️☢️');

      // Buscar IDs de orçamentos de madeira a serem deletados
      let query = supabase.from(TABLES.PROPOSALS).select('id, pdf_url').eq('quote_type', 'wood');
      if (userCompany && userRole !== 'superadmin') {
         query = query.eq('hub_company_id', userCompany);
      }
      
      const { data: quotesToDelete, error: fetchError } = await query;
      
      if (fetchError) throw fetchError;
      if (!quotesToDelete || quotesToDelete.length === 0) return;

      const ids = quotesToDelete.map(q => q.id);

      // 1. Deletar Arquivos PDF do Storage (Bulk)
      const filesToDelete: string[] = [];
      const bucketName = 'quotations';
      quotesToDelete.forEach(q => {
          if (q.pdf_url) {
             const pathParts = q.pdf_url.split(`/${bucketName}/`);
             if (pathParts.length > 1) {
                 filesToDelete.push(decodeURIComponent(pathParts[1]));
             }
          }
      });

      if (filesToDelete.length > 0) {
          console.log('[WoodQuotationModule] 🗑️ Deletando arquivos PDF em massa:', filesToDelete.length);
          const { error: storageError } = await supabase.storage
             .from(bucketName)
             .remove(filesToDelete);
          
          if (storageError) console.error('Erro ao deletar PDFs em massa:', storageError);
      }

      // 2. Limpar Dependentes em Batch
      await supabase.from(TABLES.PRODUCTION_ORDERS).delete().in('mod_quote_id', ids);
      await supabase.from('mod_production_orders').delete().in('mod_quote_id', ids);
      await supabase.from('order_installments').delete().in('mod_quote_id', ids);
      
      const financialRefs = ids.map(id => `ORÇ-${id}`);
      await supabase.from(TABLES.FINANCIAL_TRANSACTIONS).delete().in('source_ref', financialRefs);

      // 3. Deletar Itens
      await supabase.from(TABLES.PROPOSAL_ITEMS_TABLE).delete().in('quote_id', ids);

      // 4. Deletar Orçamentos
      const { error } = await supabase.from(TABLES.PROPOSALS_TABLE).delete().in('id', ids);
      
      if (error) throw error;
      
      return ids.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      setShowDeleteAllConfirm(false);
      toast({ 
        title: "LIMPEZA COMPLETA", 
        description: `${count} orçamentos e dependências removidos.`,
        variant: "destructive"
      });
    },
  });

  const createProductionOrderMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      const quote = quotes.find(q => q.id === quoteId);
      if (!quote || !userCompany) {
        throw new Error('Orçamento não encontrado ou empresa não identificada');
      }

      const productionItems = (quote.quote_items || []).map((item: any) => ({
        company_id: userCompany,
        hub_company_id: userCompany,
        mod_quote_id: quoteId,
        mod_customer_id: quote.customer_id || null,
        product_name: item.product_name,
        quantity: item.quantity,
        status: "aguardando",
        execution_process: item.observations || "Produzir conforme especificações do produto",
        dof_lote_id: item.dof_lote_id || null,
        dof_number: item.dof_number || null,
        dof_color_tag: item.dof_color_tag || null,
      }));

      if (productionItems.length === 0) throw new Error("Orçamento sem itens");

      const { data, error } = await supabase
        .from(TABLES.PRODUCTION_ORDERS)
        .insert(productionItems)
        .select();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      queryClient.invalidateQueries({ queryKey: ["production-orders", userCompany] });
      toast({
        title: "Ordens de produção criadas!",
        description: `${data?.length} ordens criadas com sucesso.`
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao criar produção",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // --- MANUAL SYNC MUTATIONS ---

  const manualFinanceSyncMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      const quote = (quotes || []).find((q: any) => q.id === quoteId);
      if (!quote || !userCompany) throw new Error("Dados incompletos");

      // No WoodQuotationModule, o hook de integração financeira às vezes é interno ou via useFinancialIntegration
      // Vamos usar a lógica de criação de transação financeira
      const { error: transError } = await supabase
        .from(TABLES.FINANCIAL_TRANSACTIONS)
        .insert([{
          hub_company_id: userCompany,
          company_id: userCompany,
          type: 'receita',
          account: 'Vendas (Madeira)',
          amount: quote.total_value || 0,
          description: `Receita do orçamento aprovado - ${quote.customer_name}`,
          date: new Date().toISOString().split('T')[0],
          status: 'efetivado',
          source_ref: `ORÇ-${quote.id}`,
          customer_supplier_id: quote.customer_id
        }]);

      if (transError) throw transError;

      // Atualizar o orçamento com finance_id se necessário (opcional se a view já resolve)
      return quoteId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      toast({ title: "Financeiro sincronizado com sucesso!" });
    },
    onError: (error: any) => {
      toast({ title: "Erro na sincronização financeira", description: error.message, variant: "destructive" });
    }
  });

  const manualStockSyncMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      const quote = (quotes || []).find((q: any) => q.id === quoteId);
      if (!quote || !quote.quote_items || quote.quote_items.length === 0) {
        throw new Error("Orçamento sem itens para baixar estoque");
      }

      const movements = quote.quote_items
        .filter((item: any) => item.product_id)
        .map((item: any) => ({
          product_id: item.product_id,
          hub_company_id: userCompany,
          movement_type: 'saida',
          quantity: item.quantity,
          reason: `Baixa manual - Orçamento #${quote.id} ganho`,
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
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      toast({ title: "Estoque baixado com sucesso!" });
    },
    onError: (error: any) => {
      toast({ title: "Erro na baixa de estoque", description: error.message, variant: "destructive" });
    }
  });

  const handleExportPDF = async (quote: any) => {
    try {
      const isOrder = quote.status === 'approved' || quote.status === 'won';
      
      // Buscar CNPJ e Nome da empresa
      let companyCnpj = '';
      let companyName = '';

      if (userCompany) {
        const { data: dbCompany } = await supabase
          .from('vw_core_hub_companies')
          .select('cnpj, name, trade_name')
          .eq('id', userCompany)
          .single();
        if (dbCompany) {
          companyCnpj = dbCompany.cnpj || '';
          companyName = dbCompany.trade_name || dbCompany.name || '';
        } else {
            throw new Error("Configuração da empresa não encontrada para exportar o PDF.");
        }
      } else {
          throw new Error("ID da empresa não disponível no contexto.");
      }

      // Buscar dados completos do cliente
      let customerAddress = '';
      let customerDocument = '';
      let customerFullData: any = {};

      if (quote.customer_id) {
        const { data: customer } = await supabase
          .from(TABLES.CLIENTES)
          .select('*')
          .eq('id', quote.customer_id)
          .single();

        if (customer) {
          customerFullData = customer;
          customerDocument = customer.document || '';
          
          // Formatar CPF/CNPJ
          if (customerDocument) {
            const cleaned = customerDocument.replace(/\D/g, '');
            if (cleaned.length === 11) {
              customerDocument = formatCPF(customerDocument);
            } else if (cleaned.length === 14) {
              customerDocument = formatCNPJ(customerDocument);
            }
          }
          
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

      // Buscar descrição das condições de pagamento se houver ID
      let paymentTermsDescription = quote.payment_terms;
      
      if (quote.payment_terms) {
        const { data: paymentTermData } = await supabase
          .from(TABLES.ORCAMENTOS_CONDICOES_PAGAMENTO)
          .select('description, name')
          .eq('id', quote.payment_terms)
          .maybeSingle();
        
        if (paymentTermData) {
          paymentTermsDescription = paymentTermData.description || paymentTermData.name;
        }
      }

      // Gerar número da proposta (apenas números, primeiros 8 caracteres do ID sem hífens)
      const proposalNumber = quote.id ? quote.id.replace(/-/g, '').slice(0, 8) : 'N/A';

      // ✅ BUSCAR ITENS ATUALIZADOS DO BANCO (importante para DOF após ganhar orçamento)
      const { data: updatedItems, error: itemsError } = await supabase
        .from(TABLES.PROPOSAL_ITEMS)
        .select('*, product:mod_estoque_produto(*)')
        .eq('quote_id', quote.id)
        .order('created_at', { ascending: true });

      if (itemsError) {
        console.error('[WoodQuotationModule] Erro ao buscar itens atualizados:', itemsError);
      }

      // Mapear itens garantindo que dados DOF e unit sejam incluídos
      // Usar itens atualizados do banco se disponível, senão usar do estado local
      const itemsToUse = updatedItems && updatedItems.length > 0 
        ? updatedItems 
        : (quote.quote_items || quote.mod_comercial_orcamentos_itens || []);
      
      let totalVolume = 0;
      
      const mappedItems = itemsToUse.map((item: any, index: number) => {
        let woodLength = undefined;
        try {
          if (item.description) {
            const desc = JSON.parse(item.description);
            woodLength = desc.selectedLength || desc.requestedLength;
          }
        } catch (e) {}

        const calculatedVol = calculateWoodVolume({
          unitOfMeasure: item.unit || item.product?.unit_of_measure,
          woodCaliber: item.product?.wood_caliber || item.product_name,
          woodLength: woodLength,
          quantity: item.quantity
        });

        if (calculatedVol > 0) {
          totalVolume += calculatedVol;
        } else if (item.volume_m3) {
          totalVolume += parseFloat(item.volume_m3) || 0;
        }

        return {
          index: index + 1,
          product_code: item.product_code || item.product?.code || '-',
          product_name: item.product_name || item.product?.name || item.name || '-',
          category_name: item.category_name || '',
          quantity: item.quantity,
          price: (item.unit_price || item.price || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
          total_price: (item.total_price || item.total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
          unit: item.unit || 'm³',
          volume_m3: calculatedVol > 0 ? calculatedVol.toFixed(3) : (item.volume_m3 || "0.00")
        };
      });

      // 1. Lazy Persistence / URL Check
      if (quote.pdf_url) {
        console.log('[WoodQuotationModule] 📄 PDF URL encontrada, abrindo...', quote.pdf_url);
        window.open(quote.pdf_url, '_blank');
        return;
      }

      toast({ title: "Preparando PDF...", description: "Consultando integrador n8n." });

      // 2. Fetch Settings
      const { getQuoteSettings, generateRemoteQuotePDF } = await import('./WoodQuotationN8NService');
      const settings = await getQuoteSettings(userCompany || '');

      // Prepare common data
      const logoBase64 = await getBase64FromUrl(logoBaraoMadeiras);
      
      const quoteDataForTemplate = {
        logo_url: logoBase64,
        order_number: proposalNumber,
        quote_number: proposalNumber,
        id: quote.id,
        customer: {
          name: quote.customer_name,
          phone: quote.customer_phone,
          document: customerDocument,
          address: customerAddress || "",
          contact_name: quote.customer?.contact_name || quote.customer_name,
          zip_code: customerFullData.zip_code || '',
          neighborhood: customerFullData.neighborhood || '',
          city: customerFullData.city || '',
        },
        valid_until: quote.valid_until,
        payment_method: paymentTermsDescription,
        payment_conditions: paymentTermsDescription,
        notes: quote.notes,
        seller_name: companyName,
        created_at: format(new Date(quote.created_at), "dd/MM/yyyy HH:mm"),
        total_amount: (quote.total || quote.total_value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
        total_volume: totalVolume.toFixed(3),
        total_volume_formatted: `${totalVolume.toFixed(3)} m³`,
        items: mappedItems
      };

      if (settings.n8n_gen_list_actions || settings.n8n_gen_final_quote) {
        console.log('[WoodQuotationModule] ☁️ Usando N8N para geração de PDF...');
        
        try {
          const pdfBlob = await generateRemoteQuotePDF(quoteDataForTemplate, userCompany || '');
          
          // Upload and Save URL (Persist)
          const date = new Date();
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const docNumber = proposalNumber;
          const custId = quote.customer_id || 'unknown';
          const filePath = `${userCompany}/${custId}/${year}/${month}/${docNumber}.pdf`;
          
          const { error: uploadError } = await supabase.storage
              .from('quotations')
              .upload(filePath, pdfBlob, { contentType: 'application/pdf', upsert: true });

          if (!uploadError) {
              const { data: { publicUrl } } = supabase.storage.from('quotations').getPublicUrl(filePath);
              await supabase.from(TABLES.ORCAMENTOS_PROPOSTAS).update({ pdf_url: publicUrl }).eq('id', quote.id);
          }

          const url = URL.createObjectURL(pdfBlob);
          window.open(url, '_blank');
          return;
        } catch (err) {
          console.error('[WoodQuotationModule] Erro n8n, fallback para local:', err);
        }
      }

      // === FALLBACK PARA GERAÇÃO LOCAL (EXISTENTE) ===

      // Select Template
      let templateToUse = DEFAULT_WOOD_QUOTE_TEMPLATE;
      
      if (selectedTemplateId && selectedTemplateId !== 'default') {
          const t = templates.find(t => t.id === selectedTemplateId);
          if (t && t.content) templateToUse = t.content;
      }
      
      if (!templateToUse) {
           // Direct fallback to local constants to avoid stale DB templates
           templateToUse = isOrder ? DEFAULT_WOOD_ORDER_TEMPLATE : DEFAULT_WOOD_QUOTE_TEMPLATE;
      }

      console.log('[WoodQuotationModule] 🖨️ Exportando com template:', templateToUse?.name || 'Unknown');

      // Generate Multi-Page
      const multiPageTemplate = createMultiPageTemplate(templateToUse, mappedItems, logoBase64);

      // Add paged items
      const itemChunks = chunkItems(mappedItems, PAGE_ITEM_LIMIT);
      itemChunks.forEach((chunk, i) => {
           (quoteDataForTemplate as any)[`items_page_${i}`] = chunk;
      });

      // Generate PDF Bytes
      const pdfBytes = await generatePDFFromTemplate(multiPageTemplate, quoteDataForTemplate);
      const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(pdfBlob);
      
      // Download
      const link = document.createElement('a');
      link.href = url;
      link.download = `${isOrder ? 'Pedido' : 'Proposta'}-Madeiras-${proposalNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    
      toast({
        title: "PDF gerado com sucesso!",
        description: "O documento foi baixado.",
      });
    } catch (error: any) {
      console.error('Erro ao gerar PDF:', error);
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



  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; variant: any }> = {
      pending: { label: 'Pendente', variant: 'secondary' },
      approved: { label: 'Ganho', variant: 'default' },
      rejected: { label: 'Perdido', variant: 'destructive' },
      sent: { label: 'Enviado', variant: 'outline' },
      encomendar: { label: 'Encomendar', variant: 'destructive' },
    };
    return statusMap[status] || statusMap.pending;
  };

  const checkInsufficientStock = (quote: any) => {
    const items = quote.quote_items || quote.mod_comercial_orcamentos_itens || [];
    return items.some((item: any) => {
      const product = allWoodProducts.find(p => p.id === (item.product_id || item.productId));
      return product && (product.stock_quantity || 0) < (item.quantity || 0);
    });
  };


  return (
    <div className="h-full flex flex-col">
       <ModuleListContent>


            {quotes.length === 0 ? (
                <ModuleListEmptyState
                    title={searchTerm ? "Nenhum orçamento encontrado" : "Comece suas vendas agora"}
                    description={searchTerm 
                      ? `Não encontramos resultados para "${searchTerm}". Tente buscar por outros termos.` 
                      : "Crie seu primeiro orçamento de madeira para este cliente e inicie o processo de venda."}
                    icon={searchTerm ? Search : FileText}
                    actionLabel="Criar Novo Orçamento"
                    onAction={!searchTerm && onAdd ? onAdd : undefined}
                    showAction={!searchTerm && !!onAdd}
                />
            ) : (
              <div className="flex-1 min-h-0 flex flex-col border border-border/40 border-t-0 rounded-b-lg overflow-hidden bg-background">
                <ScrollArea 
                    className="flex-1" 
                    scrollbarClassName="z-50"
                    scrollbarStyle={{ top: '40px', bottom: 0, height: 'auto' }}
                >
                  <table className="relative w-full table-auto border-collapse text-sm">
                    <TableHeader className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b shadow-sm">
                      <TableRow className="hover:bg-transparent">
                          <TableHead className="w-[48px] border-r border-border/40 sticky top-0 bg-background/95 backdrop-blur-sm z-30 h-10 px-4">
                            <Checkbox 
                              checked={quotes.length > 0 && selectedIds.size === quotes.length}
                              onCheckedChange={toggleSelectAll}
                            />
                          </TableHead>
                        <TableHead className="w-[100px] font-bold border-r border-border/40 text-[10px] uppercase tracking-wider text-muted-foreground sticky top-0 bg-background/95 backdrop-blur-sm z-30 h-10">Número</TableHead>
                        <TableHead className="font-bold border-r border-border/40 text-[10px] uppercase tracking-wider text-muted-foreground sticky top-0 bg-background/95 backdrop-blur-sm z-30 h-10">Cliente</TableHead>
                        <TableHead className="w-[120px] font-bold border-r border-border/40 text-[10px] uppercase tracking-wider text-muted-foreground sticky top-0 bg-background/95 backdrop-blur-sm z-30 h-10">Telefone</TableHead>
                        <TableHead className="w-[100px] font-bold border-r border-border/40 text-[10px] uppercase tracking-wider text-muted-foreground sticky top-0 bg-background/95 backdrop-blur-sm z-30 h-10">Data</TableHead>
                        <TableHead className="w-[100px] font-bold border-r border-border/40 text-[10px] uppercase tracking-wider text-muted-foreground sticky top-0 bg-background/95 backdrop-blur-sm z-30 h-10">Previsão</TableHead>
                        <TableHead className="w-[80px] font-bold text-center border-r border-border/40 text-[10px] uppercase tracking-wider text-muted-foreground sticky top-0 bg-background/95 backdrop-blur-sm z-30 h-10">Itens</TableHead>
                        <TableHead className="w-[120px] font-bold text-right border-r border-border/40 text-[10px] uppercase tracking-wider text-muted-foreground sticky top-0 bg-background/95 backdrop-blur-sm z-30 h-10">Total</TableHead>
                        <TableHead className="w-[150px] font-bold text-center border-r border-border/40 text-[10px] uppercase tracking-wider text-muted-foreground sticky top-0 right-0 bg-background/95 backdrop-blur-sm z-40 shadow-[-12px_0_12px_-4px_rgba(0,0,0,0.05)] border-l h-10 px-4">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {quotes.map((quote: any) => {
                        const isInsufficient = checkInsufficientStock(quote);
                        const status = getStatusBadge(quote.status);
                        const itemsCount = quote.quote_items?.length || quote.mod_comercial_orcamentos_itens?.length || 0;

                        return (
                          <TableRow 
                            key={quote.id}
                            className={cn(
                              "group hover:bg-muted/30 odd:bg-muted/5 transition-colors border-b last:border-0 relative",
                              isInsufficient ? "text-red-600 font-medium" : "",
                              selectedIds.has(quote.id) && "bg-primary/5 hover:bg-primary/10"
                            )}
                          >
                            <TableCell className="border-r border-border/40 py-2.5 px-4 w-[48px]">
                              <Checkbox 
                                checked={selectedIds.has(quote.id)}
                                onCheckedChange={() => toggleSelectId(quote.id)}
                              />
                            </TableCell>
                            <TableCell className="font-mono text-xs border-r border-border/40 py-2.5 px-3 font-medium">
                              {quote.number || quote.id.slice(0, 8).toUpperCase()}
                            </TableCell>
                            <TableCell className="border-r border-border/40 py-2.5 px-3">
                                <span className="font-medium">{quote.customer_name}</span>
                            </TableCell>
                            <TableCell className="border-r border-border/40 py-2.5 px-3 text-xs text-muted-foreground text-center">
                                {quote.customer_phone || '-'}
                            </TableCell>
                            <TableCell className="border-r border-border/40 text-center py-2.5 px-3 text-xs">
                              {format(new Date(quote.created_at), "dd/MM/yyyy", { locale: ptBR })}
                            </TableCell>
                            <TableCell className="border-r border-border/40 text-center py-2.5 px-3 text-xs text-muted-foreground"> 
                                {quote.delivery_forecast ? format(new Date(quote.delivery_forecast), "dd/MM/yyyy", { locale: ptBR }) : '-'} 
                            </TableCell>
                            <TableCell className="text-center border-r border-border/40 py-2.5 px-3 text-xs">
                                {itemsCount}
                            </TableCell>
                            <TableCell className="text-right font-bold text-primary border-r border-border/40 py-2.5 px-3">
                              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(quote.total || 0)}
                            </TableCell>
                            <TableCell className="border-r border-border/40 py-2.5 px-4 sticky right-0 bg-background/95 backdrop-blur-sm z-20 shadow-[-12px_0_12px_-4px_rgba(0,0,0,0.05)] border-l">
                              <div className="relative flex items-center justify-center w-full h-full">
                                <div className="flex justify-center scale-90">
                                  <Badge variant={status.variant}>{status.label}</Badge>
                                </div>
                                
                                {/* Integrated Actions Overlay */}
                                <div className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center justify-center h-full pl-2">
                                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-background/95 backdrop-blur-sm border rounded-full shadow-sm scale-90 max-w-[320px] overflow-x-auto custom-scrollbar-hide pointer-events-none group-hover:pointer-events-auto">
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground"
                                      onClick={async (e) => {
                                        e.stopPropagation();
                                        let paymentTermsDescription = quote.payment_terms;
                                        if (quote.payment_terms && quote.payment_terms.length > 20) {
                                          const { data: paymentTermData } = await supabase
                                            .from(TABLES.ORCAMENTOS_CONDICOES_PAGAMENTO)
                                            .select('description, name')
                                            .eq('id', quote.payment_terms)
                                            .maybeSingle();
                                          if (paymentTermData) {
                                            paymentTermsDescription = paymentTermData.description || paymentTermData.name;
                                          }
                                        }
                                        setViewingQuote({
                                          ...quote,
                                          payment_terms: paymentTermsDescription
                                        });
                                      }}
                                      title="Visualizar Dados"
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                    </Button>

                                    {quote.status === 'draft' && (
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-7 w-7 rounded-full hover:bg-blue-50 text-blue-600"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setQuotationToEdit(quote);
                                          setIsDialogOpen(true);
                                        }}
                                        title="Editar"
                                      >
                                        <Edit2 className="h-3.5 w-3.5" />
                                      </Button>
                                    )}

                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 rounded-full hover:bg-muted text-green-600"
                                      onClick={(e) => { e.stopPropagation(); handleExportPDF(quote); }}
                                      title="Baixar PDF"
                                    >
                                      <FileDown className="h-3.5 w-3.5" />
                                    </Button>

                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 rounded-full hover:bg-muted text-foreground"
                                      onClick={(e) => { e.stopPropagation(); sendToCRMMutation.mutate(quote.id); }}
                                      title="CRM"
                                      disabled={quote.status === "approved" || quote.status === "rejected"}
                                    >
                                      <Send className="h-3.5 w-3.5" />
                                    </Button>

                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 rounded-full hover:bg-green-50 text-green-600"
                                      onClick={(e) => { e.stopPropagation(); handleOpenApprovalConfirm(quote); }}
                                      title="Ganho"
                                      disabled={quote.status === "approved" || quote.status === "rejected"}
                                    >
                                      <ThumbsUp className="h-3.5 w-3.5" />
                                    </Button>

                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 rounded-full hover:bg-red-50 text-red-600"
                                      onClick={(e) => { e.stopPropagation(); updateQuoteStatusMutation.mutate({ quoteId: quote.id, status: "rejected" }); }}
                                      title="Perdido"
                                      disabled={quote.status === "approved" || quote.status === "rejected"}
                                    >
                                      <ThumbsDown className="h-3.5 w-3.5" />
                                    </Button>

                                    {/* Botões de Sincronização Manual (Apenas se falhar o automático) */}
                                    {(quote.status === 'won' || quote.status === 'approved') && (
                                      <div className="flex items-center border-l ml-1 pl-1 border-muted/30">
                                        {!quote.has_production_order && (
                                          <Button
                                            size="icon"
                                            variant="ghost"
                                            className="h-7 w-7 rounded-full hover:bg-orange-50 text-orange-600"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              if (confirm("Criar Ordem de Produção manualmente?")) {
                                                createProductionOrderMutation.mutate(quote.id);
                                              }
                                            }}
                                            title="Sincronizar Produção Manual"
                                          >
                                            <Wrench className="h-3.5 w-3.5" />
                                          </Button>
                                        )}

                                        {!quote.financial_entry_id && (
                                          <Button
                                            size="icon"
                                            variant="ghost"
                                            className="h-7 w-7 rounded-full hover:bg-emerald-50 text-emerald-600"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              if (confirm("Sincronizar Financeiro manualmente?")) {
                                                manualFinanceSyncMutation.mutate(quote.id);
                                              }
                                            }}
                                            title="Sincronizar Financeiro Manual"
                                          >
                                            <Coins className="h-3.5 w-3.5" />
                                          </Button>
                                        )}

                                        {!quote.has_stock_movement && (
                                          <Button
                                            size="icon"
                                            variant="ghost"
                                            className="h-7 w-7 rounded-full hover:bg-purple-50 text-purple-600"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              if (confirm("Baixar estoque manualmente?")) {
                                                manualStockSyncMutation.mutate(quote.id);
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
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 rounded-full hover:bg-red-600 hover:text-white text-destructive"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (window.confirm("Deseja excluir este orçamento?")) {
                                          deleteQuoteMutation.mutate(quote.id);
                                        }
                                      }}
                                      title="Excluir"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                    
                                    {userRole === 'superadmin' && (
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-7 w-7 rounded-full hover:bg-red-900 hover:text-white text-red-700"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setQuoteToHardDelete(quote);
                                          setShowHardDeleteConfirm(true);
                                        }}
                                        title="HARD DELETE"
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
                        );
                      })}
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

                <div className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-between gap-4 py-3 px-6 border-t bg-muted/20 transition-colors rounded-b-lg">
                  <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                    <span className="opacity-60">Mostrando</span> <span className="text-foreground">{quotes.length > 0 ? 1 : 0}</span> <span className="opacity-60">a</span> <span className="text-foreground">{quotes.length}</span> <span className="opacity-60">de</span> <span className="text-foreground font-bold">{quotes.length}</span> <span className="opacity-60 text-xs uppercase ml-1">orçamentos</span>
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
            )}
       </ModuleListContent>
    
    {/* Dialogs logic kept for Edit/Delete actions, but New Quote is handled by parent */}
    {/* Dialogs logic kept for Edit/Delete actions, but New Quote is handled by parent */}
    <SalesQuotationDialog 
        open={isDialogOpen} 
        onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) setQuotationToEdit(null);
        }} 
        userCompany={userCompany}
        quotationToEdit={quotationToEdit}
        onSuccess={() => {
            refetchQuotes();
            queryClient.invalidateQueries({ queryKey: ["quotes"] });
            setQuotationToEdit(null);
        }}
    />

      {/* Modal de Confirmação de Aprovação (sem PDF) */}
      <Dialog open={showApprovalConfirm} onOpenChange={handleCancelApprovalConfirm}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Confirmar Aprovação do Orçamento</DialogTitle>
          </DialogHeader>
          
          {quoteToApprove && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">Cliente</p>
                  <p className="font-medium">{quoteToApprove.customer_name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Valor Total</p>
                  <p className="font-medium">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(quoteToApprove.total_price || 0)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Data</p>
                  <p className="font-medium">
                    {quoteToApprove.created_at ? new Date(quoteToApprove.created_at).toLocaleDateString('pt-BR') : 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Condição de Pagamento</p>
                  <p className="font-medium">{quoteToApprove.payment_condition || 'N/A'}</p>
                </div>
              </div>

              {checkInsufficientStock(quoteToApprove) && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm font-medium flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Este orçamento possui itens com estoque insuficiente e será marcado para encomenda.
                </div>
              )}

              <div>
                <h4 className="font-medium mb-2">Itens do Orçamento</h4>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted">
                      <tr>
                        <th className="text-left p-2">Produto</th>
                        <th className="text-right p-2">Vol (m³)</th>
                        <th className="text-right p-2">Qtd</th>
                        <th className="text-right p-2">Valor Unit.</th>
                        <th className="text-right p-2">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {quoteToApprove.mod_comercial_orcamentos_itens?.map((item, idx) => (
                        <tr key={idx} className="border-t">
                          <td className="p-2">{item.product_name || 'N/A'}</td>
                          <td className="text-right p-2 font-mono text-xs">
                            {(() => {
                                let woodLength = undefined;
                                try {
                                  if (item.description) {
                                    const desc = JSON.parse(item.description);
                                    woodLength = desc.selectedLength || desc.requestedLength;
                                  }
                                } catch (e) {}
                                
                                const vol = calculateWoodVolume({
                                  unitOfMeasure: item.unit || item.product?.unit_of_measure,
                                  woodCaliber: item.product?.wood_caliber || item.product_name,
                                  woodLength: woodLength,
                                  quantity: item.quantity
                                });
                                return vol > 0 ? vol.toFixed(3) : '-';
                            })()}
                          </td>
                          <td className="text-right p-2">{item.quantity || 0}</td>
                          <td className="text-right p-2">
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.unit_price || 0)}
                          </td>
                          <td className="text-right p-2">
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format((item.quantity || 0) * (item.unit_price || 0))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  <strong>Atenção:</strong> Ao confirmar, este orçamento será marcado como aprovado/ganho e será criada uma ordem de produção automaticamente.
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={handleCancelApprovalConfirm}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleConfirmApprovalDirect}
              className="bg-green-600 hover:bg-green-700"
            >
              <Check className="h-4 w-4 mr-2" />
              Confirmar Aprovação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Preview do PDF */}
      <Dialog open={showPreview} onOpenChange={(open) => {
        if (!open) {
          cancelPreview();
        }
      }}>
        <DialogContent className="max-w-5xl max-h-[95vh] flex flex-col p-0">
          <div className="p-6 pb-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Preview do Orçamento
              </DialogTitle>
              <DialogDescription>
                Revise os dados antes de confirmar a criação
              </DialogDescription>
            </DialogHeader>
          </div>
          
          <div className="flex-1 overflow-auto border-x bg-muted min-h-0" style={{ maxHeight: 'calc(95vh - 280px)' }}>
            {!previewPdfUrl ? (
              <div className="flex flex-col items-center justify-center h-full gap-4 min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                <p className="text-muted-foreground">Gerando preview do PDF...</p>
              </div>
            ) : (
              <iframe
                src={previewPdfUrl}
                className="w-full h-full"
                title="Preview do Orçamento"
                style={{ minHeight: '400px' }}
                onError={(e) => {
                  console.error('Erro ao carregar iframe:', e);
                  toast({
                    title: "Erro ao carregar preview",
                    description: "Não foi possível exibir o PDF. Tente fechar e abrir novamente.",
                    variant: "destructive"
                  });
                }}
              />
            )}
          </div>

          <div className="p-6 pt-4 border-t flex-shrink-0">
            {previewPdfUrl ? (
              <>
                <Alert className="mb-4">
                  <Info className="h-4 w-4" />
                  <AlertTitle>Revise os dados antes de confirmar</AlertTitle>
                  <AlertDescription>
                    Verifique se todas as informações estão corretas no preview acima. Após confirmar, o orçamento será criado no sistema.
                  </AlertDescription>
                </Alert>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={cancelPreview}
                    className="flex-1"
                    disabled={createQuoteMutation.isPending || isCreating}
                  >
                    <Edit2 className="mr-2 h-4 w-4" />
                    Voltar para Editar
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                        if (previewPdfUrl) {
                            const link = document.createElement('a');
                            link.href = previewPdfUrl;
                            link.download = `Orcamento-Preview-${new Date().getTime()}.pdf`;
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                        }
                    }}
                    className="flex-1"
                  >
                    <FileDown className="mr-2 h-4 w-4" />
                    Baixar PDF
                  </Button>
                  <Button
                    onClick={handleConfirmCreate}
                    disabled={createQuoteMutation.isPending || isCreating}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                  >
                    <ThumbsUp className="mr-2 h-4 w-4" />
                    {(createQuoteMutation.isPending || isCreating) ? "Criando..." : "Confirmar e Criar Orçamento"}
                  </Button>
                </div>
              </>
            ) : (
              <div className="text-center text-sm text-muted-foreground">
                Aguardando geração do preview...
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <QuotationViewDialog 
        open={!!viewingQuote} 
        onOpenChange={() => setViewingQuote(null)}
        quotation={viewingQuote}
        onOpenChange={() => setViewingQuote(null)}
        quotation={viewingQuote}
        generatePDF={generateWoodQuotationPDF}
        onEdit={() => {
            setViewingQuote(null);
            setQuotationToEdit(viewingQuote);
            setIsDialogOpen(true);
        }}
      />

      {/* Modal de Preview PDF para aprovar orçamento existente */}
      <Dialog open={showPreviewForApproval} onOpenChange={(open) => {
        if (!open) {
          cancelPreviewForApproval();
        }
      }}>
        <DialogContent className="max-w-5xl max-h-[95vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Preview do Orçamento para Aprovação
            </DialogTitle>
            <DialogDescription>
              Revise o orçamento antes de confirmar a aprovação
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden border rounded-lg bg-muted min-h-[70vh]">
            {!previewPdfUrlForApproval ? (
              <div className="flex flex-col items-center justify-center h-full gap-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                <p className="text-muted-foreground">Gerando preview do PDF...</p>
              </div>
            ) : (
              <iframe
                src={previewPdfUrlForApproval}
                className="w-full h-full"
                title="Preview do Orçamento"
                style={{ minHeight: '70vh' }}
                onError={(e) => {
                  console.error('Erro ao carregar iframe:', e);
                  toast({
                    title: "Erro ao carregar preview",
                    description: "Não foi possível exibir o PDF. Tente fechar e abrir novamente.",
                    variant: "destructive"
                  });
                }}
              />
            )}
          </div>

          {previewPdfUrlForApproval && (
            <>
              <Alert className="mt-4">
                <Info className="h-4 w-4" />
                <AlertTitle>Revise os dados antes de confirmar</AlertTitle>
                <AlertDescription>
                  Verifique se todas as informações estão corretas no preview acima. Após confirmar, o orçamento será aprovado no sistema.
                </AlertDescription>
              </Alert>

              <div className="flex gap-3 mt-4">
                <Button
                  variant="outline"
                  onClick={cancelPreviewForApproval}
                  className="flex-1"
                  disabled={updateQuoteStatusMutation.isPending}
                >
                  <X className="mr-2 h-4 w-4" />
                  Cancelar
                </Button>
                <Button
                  onClick={confirmApproval}
                  disabled={updateQuoteStatusMutation.isPending}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  <Check className="mr-2 h-4 w-4" />
                  {updateQuoteStatusMutation.isPending ? "Aprovando..." : "Confirmar Aprovação"}
                </Button>
              </div>
            </>
          )}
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
                <li>O Orçamento <strong>#{quoteToHardDelete?.id.slice(0, 8)}</strong></li>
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

      <AlertDialog open={showDeleteAllConfirm} onOpenChange={setShowDeleteAllConfirm}>
        <AlertDialogContent className="border-red-800 border-4 bg-red-50 dark:bg-red-950/30">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-red-800 dark:text-red-400 flex items-center gap-2 text-xl font-black uppercase">
              <ShieldAlert className="h-8 w-8" />
              PERIGO: DELETAR TODOS OS ORÇAMENTOS?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-foreground font-medium text-lg">
              Você está prestes a excluir <span className="font-bold underline text-red-600">TODOS</span> os orçamentos de madeira do sistema.
              <br /><br />
              Isso limpará completamente o banco de dados de:
              <ul className="list-disc pl-5 mt-2 space-y-1 font-normal text-base">
                <li>Todos os orçamentos de madeira</li>
                <li>Todas as ordens de produção de madeira</li>
                <li>Todas as transações financeiras geradas por orçamentos</li>
                <li>Todos os itens e históricos</li>
              </ul>
              <br />
              <span className="font-bold text-red-600">NÃO HÁ COMO DESFAZER ESTA AÇÃO.</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setShowDeleteAllConfirm(false)}>
              CANCELAR IMEDIATAMENTE
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteAllQuotesMutation.mutate()}
              className="bg-red-900 hover:bg-red-950 text-white font-black tracking-widest border-2 border-red-400"
            >
              EXECUTAR PROTOCOLO NUKE
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
