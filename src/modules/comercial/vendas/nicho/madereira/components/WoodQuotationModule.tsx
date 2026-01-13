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
import { toast } from "@/core/ui/hooks/useToast";
import { Plus, Trash2, FileText, Check, ChevronsUpDown, UserPlus, AlertTriangle, Printer, Eye, Edit2, ThumbsUp, ThumbsDown, Send, X, FileDown, Info } from "lucide-react";
import { cn } from "@/core/ui/utils";
import { PaymentTermsSelect } from "@/modules/comercial/crm/nicho/madereira/comercial/shared/components/PaymentTermsSelect";
import { Badge } from "@/core/ui/library/badge";
import { Alert, AlertDescription, AlertTitle } from "@/core/ui/library/alert"; // Restore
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
import { useWoodStockByLength, isWoodProductWithLengthStock, calculateLengthSuggestions, deductStockByLength } from "@/modules/comercial/crm/nicho/madereira/comercial/shared/hooks/useWoodStockByLength";
import type { StockByLength } from "@/modules/comercial/crm/nicho/madereira/comercial/shared/hooks/useWoodStockByLength";
import { DofLoteSelector } from "@/modules/operacional/estoque/nicho/madereira/components/dof/DofLoteSelector";
import { DofIntegrationBadge } from "@/modules/operacional/estoque/nicho/madereira/components/dof/DofIntegrationBadge";
import { checkProductRequiresDof } from "@/modules/operacional/estoque/nicho/madereira/hooks/useDofIntegrationQuotes";
// Removido import de DofLote - não é mais necessário
import { formatCPF, formatCNPJ, stringToDate, dateToString } from "@/core/utils/formatUtils";
import { Calendar } from "@/core/ui/library/calendar";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar as CalendarIcon } from "lucide-react";
import logoBaraoMadeiras from "@/assets/barao-madeiras-logo.jpg";
import { DEFAULT_WOOD_ORDER_TEMPLATE, DEFAULT_WOOD_QUOTE_TEMPLATE } from "./WoodDefaultTemplates";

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

interface DofLote {
  id: string;
  dof_number: string;
  color_tag: string;
  available_quantity: number;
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
}

interface WoodItem {
  id?: string;
  code: string;
  productName: string;
  categoryName?: string;
  essence: string;
  caliber: string;
  price: number;
  quantity: number;
  total: number;
  unit: string; // Unidade de medida
  requestedLength?: number; // Tamanho solicitado
  selectedLength?: number; // Tamanho selecionado do estoque
  productId?: string; // ID do produto para verificação de estoque
  hasStockByLength?: boolean; // Se produto usa sistema de estoque por tamanho
  availableStock?: number; // Estoque disponível do tamanho selecionado
  wastePercent?: number; // Percentual de desperdício caso use tamanho maior
  dof_lote_id?: string; // ID do lote DOF
  dof_lote?: Pick<DofLote, 'dof_number' | 'color_tag'>; // Dados do lote DOF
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

// Constantes movidas para src/lib/constants/wood.ts

const EMPTY_STOCK: StockByLength[] = [];

export function WoodQuotationModule() {
  const queryClient = useQueryClient();
  const { data: companyData, isAdmin } = useCompanyScope();
  const userCompany = companyData?.companyId;
  const userRole = companyData?.role;
  
  
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("default");
  const { templates } = usePDFTemplates();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCustomerDialogOpen, setIsCustomerDialogOpen] = useState(false);
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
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
  const [dofSelectorOpen, setDofSelectorOpen] = useState(false);
  const [tempItemForDof, setTempItemForDof] = useState<WoodItem | null>(null);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [validationErrors, setValidationErrors] = useState<{
    customer?: boolean;
    items?: boolean;
    paymentTerms?: boolean;
  }>({});
  const [showValidation, setShowValidation] = useState(false);
  const [isCreating, setIsCreating] = useState(false); // ✅ Flag para prevenir duplo clique
  
  const [quotationForm, setQuotationForm] = useState({
    customer_id: "",
    customer_name: "",
    customer_phone: "",
    valid_until: "",
    delivery_forecast: "",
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
    city: "",
    reference: ""
  });

  const [items, setItems] = useState<WoodItem[]>([]);
  const [currentItem, setCurrentItem] = useState<WoodItem>({
    code: "",
    productName: "",
    categoryName: "",
    essence: "",
    caliber: "",
    price: 0,
    quantity: 1,
    total: 0,
    unit: "un", // Unidade padrão
  });
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [productSearchOpen, setProductSearchOpen] = useState(false);
  const [viewingQuote, setViewingQuote] = useState<any>(null);
  const [availableLengths, setAvailableLengths] = useState<{ length: number; quantity: number }[]>([]);
  const [lengthSuggestions, setLengthSuggestions] = useState<AlternativeSuggestion[]>([]);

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
          table: TABLES.PROPOSALS,
          filter: undefined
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
  const { data: quotes = [], refetch: refetchQuotes } = useQuery({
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
      
      // Superadmin pode ver TODOS os orçamentos (sem filtro de empresa)
      // Usuários normais só veem orçamentos da sua empresa
      if (userRole !== 'superadmin' && userCompany) {
        console.log('[WoodQuotationModule] 🔒 Aplicando filtro de empresa:', userCompany);
        query = query.eq('hub_company_id', userCompany);
      } else {
        console.log('[WoodQuotationModule] 🔓 Superadmin ou sem empresa - sem filtro de empresa');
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
        const quoteIds = data.map((q: any) => q.id);
        const { data: itemsData, error: itemsError } = await supabase
          .from(TABLES.PROPOSAL_ITEMS)
          .select('*, product:catalog_items(*)')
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
        const dataWithItems = (data || []).map((quote: any) => ({
          ...quote,
          clientes: quote.clientes || {
            name: quote.customer_name || 'Cliente (Recuperado)',
            phone: quote.customer_phone,
            email: quote.customer_email
          },
          total_price: quote.total || 0, // Normalizar campo de total para o modal
          payment_condition: quote.payment_terms?.description || quote.payment_terms?.name || quote.payment_terms || 'N/A', // Mapear nome da condição
          quote_items: itemsByQuoteId.get(quote.id) || [],
          mod_comercial_orcamentos_itens: (itemsByQuoteId.get(quote.id) || []).map((item: any) => ({
            ...item,
            total_price: item.total_price || (item.quantity * item.unit_price) || 0 // Garantir total_price no item
          }))
        }));
        
        console.log('[WoodQuotationModule] ✅ Orçamentos encontrados por status:');
        const byStatus = dataWithItems.reduce((acc: any, q: any) => {
          acc[q.status] = (acc[q.status] || 0) + 1;
          return acc;
        }, {});
        console.log('[WoodQuotationModule] 📊 Distribuição:', byStatus);
        
        return dataWithItems;
      }
      
      // Se não encontrou nada, retornar array vazio
      console.log('[WoodQuotationModule] ⚠️ Nenhum orçamento encontrado');
      return [];
    },
    enabled: (!!userCompany || isAdmin === true) && companyData !== undefined,
  });

  // Buscar TODOS os produtos de madeira (com e sem estoque) com categoria
  const { data: allWoodProducts = [] } = useQuery({
    queryKey: ["all-wood-products", userCompany],
    queryFn: async () => {
      const { data, error } = await supabase
        
        .from(TABLES.CATALOG_ITEMS)
        .select("*, unit_of_measure")
        .eq('hub_company_id', userCompany)
        .or("wood_essence.not.is.null,wood_caliber.not.is.null");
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
        .or("wood_essence.not.is.null,wood_caliber.not.is.null")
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

  const createCustomerMutation = useMutation({
    mutationFn: async (customerData: typeof newCustomerForm) => {
      const { data, error } = await supabase
        .from(TABLES.CLIENTES)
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
          city: customerData.city || null,
          reference: customerData.reference || null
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

  const validateForm = () => {
    const errors: typeof validationErrors = {};
    
    if (!quotationForm.customer_name || !selectedCustomerId) {
      errors.customer = true;
    }
    
    if (items.length === 0) {
      errors.items = true;
    }
    
    if (!quotationForm.payment_terms) {
      errors.paymentTerms = true;
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };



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

  const generateQuotePDFData = async (
    quoteForm: typeof quotationForm, 
    itemsList: WoodItem[], 
    customerDoc: string, 
    customerAddr: string, 
    companyData: any,
    paymentTermsDesc: string,
    sellerName: string = 'Vendedor',
    quoteId: string = 'PREVIEW',
    quoteNumber: string
  ) => {
       // Convert Logo to Base64
       const logoBase64 = await getBase64FromUrl(logoBaraoMadeiras);

       // Prepare Base Data
       const baseData = {
        logo_url: logoBase64,
        order_number: quoteNumber,
        created_at: new Date().toISOString(), // Will be formatted by engine or use format here? Engine uses raw replace.
        // Format date for display
        created_at_formatted: format(new Date(), "dd/mm/yyyy HH:mm"), 
        
        customer: {
          name: quoteForm.customer_name,
          phone: quoteForm.customer_phone,
          document: customerDoc, // Formatted CPF/CNPJ
          address: customerAddr,
          contact_name: quoteForm.customer_name, // Fallback if no specific contact
          zip_code: "", // Need to extract if available
          neighborhood: "", // Need to extract
          city: "",
          street: "",
          number: ""
        },
        seller_name: sellerName,
        payment_method: paymentTermsDesc,
        notes: quoteForm.notes,
        total_amount: itemsList.reduce((sum, item) => sum + item.total, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
       };

       // Prepare Items with Category
       const mappedItems = itemsList.map((item, index) => ({
          index: index + 1,
          product_code: item.code || '-',
          product_name: item.productName || `${item.essence} - ${item.caliber}`,
          category_name: item.categoryName || '', 
          quantity: item.quantity,
          price: item.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
          total_price: item.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
          unit: item.unit,
          volume_m3: calculateWoodVolume({
            unitOfMeasure: item.unit,
            woodCaliber: item.caliber,
            woodLength: item.selectedLength || item.requestedLength,
            quantity: item.quantity
          }).toFixed(3)
        }));

       // Create Paged Data Keys
       const pagedData: any = {};
       const chunks = chunkItems(mappedItems, PAGE_ITEM_LIMIT);
       chunks.forEach((chunk, i) => {
           pagedData[`items_page_${i}`] = chunk;
       });

       return { ...baseData, ...pagedData };
  };

  const handleGeneratePreview = async () => {
    if (!validateForm()) {
      toast({
        title: "Campos obrigatórios faltando",
        description: "Preencha todos os campos obrigatórios antes de visualizar o PDF.",
        variant: "destructive"
      });
      return;
    }

    setShowPreview(true);
    setPreviewPdfUrl(null);

    try {
      // 1. Fetch auxiliary data (Payment Terms, Company CNPJ, Customer Details)
      let paymentTermsDescription = quotationForm.payment_terms;

      // Buscar CNPJ e Nome da empresa
      let companyCnpj = '00.661.616/0001-03';
      let companyName = 'Barão das Madeiras';

      if (userCompany) {
        const { data: dbCompany } = await supabase
          .from('core_hub_companies')
          .select('cnpj, name')
          .eq('id', userCompany)
          .single();
        if (dbCompany) {
          if (dbCompany.cnpj) companyCnpj = dbCompany.cnpj;
          if (dbCompany.name) companyName = dbCompany.name;
        }
      }
      if (quotationForm.payment_terms) {
        const { data: pt } = await supabase.from(TABLES.ORCAMENTOS_CONDICOES_PAGAMENTO)
          .select('description, name, installments, payment_method_id')
          .eq('id', quotationForm.payment_terms)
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

      let customerDocument = '';
      let customerAddress = '';
      let customerFullData: any = {};

      if (selectedCustomerId) {
        const { data: cd } = await supabase.from(TABLES.CLIENTES).select('*').eq('id', selectedCustomerId).single();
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

      const previewNumber = Date.now().toString().slice(-8);

      // 2. Prepare Data
      const logoBase64 = await getBase64FromUrl(logoBaraoMadeiras);

      const mappedItems = items.map((item, index) => ({
          index: index + 1,
          product_code: item.code || '-',
          product_name: item.productName || `${item.essence} - ${item.caliber}`,
          category_name: item.categoryName || '', 
          quantity: item.quantity,
          price: item.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
          total_price: item.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
          unit: item.unit,
          volume_m3: calculateWoodVolume({
            unitOfMeasure: item.unit,
            woodCaliber: item.caliber,
            woodLength: item.selectedLength || item.requestedLength,
            quantity: item.quantity
          }).toFixed(3)
      }));

      const fullData = {
          logo_url: logoBase64,
          order_number: previewNumber,
          quote_number: previewNumber,
          created_at: format(new Date(), "dd/mm/yyyy"),
          customer: {
              name: quotationForm.customer_name,
              phone: quotationForm.customer_phone,
              document: formattedDocument,
              address: customerAddress,
              contact_name: quotationForm.customer_name,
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
          seller_name: companyName,
          payment_method: paymentTermsDescription,
          payment_conditions: paymentTermsDescription,
          valid_until: quotationForm.valid_until ? format(stringToDate(quotationForm.valid_until) || new Date(), "dd/MM/yyyy") : '',
          delivery_forecast: quotationForm.delivery_forecast ? format(stringToDate(quotationForm.delivery_forecast) || new Date(), "dd/MM/yyyy") : '',
          notes: quotationForm.notes,
          total_amount: items.reduce((sum, item) => sum + item.total, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
      };

      // 3. Send to Webhook & Get PDF
      console.log('[WoodQuotationModule] 🚀 Sending data to N8N Webhook for PDF Generation');
      
      const webhookPayload = {
        ...fullData,
        items: mappedItems,
        template_id: selectedTemplateId,
        is_preview: true
      };

      const response = await fetch('https://webhookn8n.chatprospero.com.br/webhook/barao-orcamento', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(webhookPayload)
      });

      if (!response.ok) {
        throw new Error(`Webhook error: ${response.status} ${response.statusText}`);
      }

      const blob = await response.blob();
      setPreviewPdfBlob(blob);
      const url = URL.createObjectURL(blob);
      setPreviewPdfUrl(url);

    } catch (error: any) {
       console.error('Erro ao gerar preview:', error);
       setShowPreview(false);
       toast({ 
         title: "Erro ao gerar PDF", 
         description: error.message || "Falha na comunicação com o gerador de PDF.", 
         variant: "destructive" 
       });
    }
  };

  const handleConfirmCreate = async () => {
    // ✅ Prevenir chamadas múltiplas
    if (isCreating) {
      console.log('[WoodQuotationModule] ⚠️ Criação já em andamento, ignorando clique');
      return;
    }

    setIsCreating(true);
    
    try {
      // Limpar preview (data URL não precisa ser revogada como blob URL)
      setPreviewPdfUrl(null);
      setShowPreview(false);
      
      // Criar orçamento
      await createQuoteMutation.mutateAsync();
    } catch (error) {
      console.error('Erro ao confirmar criação:', error);
      toast({
        title: "Erro ao criar orçamento",
        description: error.message || error.details || "Erro desconhecido",
        variant: "destructive"
      });
    } finally {
      setIsCreating(false);
    }
  };

  const cancelPreview = () => {
    // Limpar preview (data URL não precisa ser revogada como blob URL)
    setPreviewPdfUrl(null);
    setShowPreview(false);
    setPendingApprovalQuoteId(null);
  };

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
      let companyCnpj = '00.661.616/0001-03';
      let companyName = 'Barão das Madeiras';

      if (userCompany) {
        const { data: dbCompany } = await supabase.from('core_hub_companies').select('cnpj, name').eq('id', userCompany).single();
         if (dbCompany) {
          if (dbCompany.cnpj) companyCnpj = dbCompany.cnpj;
          if (dbCompany.name) companyName = dbCompany.name;
        }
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
          logo_url: logoBase64,
          order_number: quote.order_number || quote.id.slice(0, 8),
          quote_number: quote.order_number || quote.id.slice(0, 8),
          created_at: format(new Date(quote.created_at), "dd/mm/yyyy HH:mm"),
          customer: {
              name: quote.customer_name || quote.customer?.name,
              phone: quote.customer_phone || quote.customer?.phone,
              document: formattedDocument,
              address: customerAddress,
              contact_name: quote.customer_name,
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

          seller_name: companyName, // Or fetch specific seller
          payment_method: paymentTermsDescription,
          payment_conditions: paymentTermsDescription,
          valid_until: quote.valid_until ? format(new Date(quote.valid_until), "dd/MM/yyyy") : '',
          delivery_forecast: quote.delivery_forecast ? format(new Date(quote.delivery_forecast), "dd/MM/yyyy") : '',
          notes: quote.notes,
          total_amount: (quote.total_price || quote.total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
      };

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

    } catch (error) {
      console.error('Erro ao gerar preview:', error);
      setShowPreviewForApproval(false);
      setPreviewPdfUrlForApproval(null);
      toast({ title: "Erro", description: "Falha ao gerar PDF" });
    }
  };


  const createQuoteMutation = useMutation({
    mutationFn: async () => {
      const total = items.reduce((sum, item) => sum + item.total, 0);
      
      // Preparar itens no formato correto
      const quoteItems = items.map((item) => {
        // Armazenar dados de tamanho no campo description como JSON
        const itemData: any = {
          code: item.code || '',
          productId: item.productId,
          hasStockByLength: item.hasStockByLength,
          requestedLength: item.requestedLength,
          selectedLength: item.selectedLength,
          wastePercent: item.wastePercent,
          dof_lote_id: item.dof_lote_id // Salvar ID do lote DOF
        };

        // Se usa estoque por tamanho, calcular quantas peças deduzir do estoque
        if (item.hasStockByLength && item.selectedLength && item.requestedLength) {
          const piecesPerStock = Math.floor(item.selectedLength / item.requestedLength);
          const stockPiecesNeeded = Math.ceil(item.quantity / piecesPerStock);
          itemData.quantityToDeduct = stockPiecesNeeded;
          itemData.piecesPerStock = piecesPerStock;
        }

        return {
          product_name: item.productName || `${item.essence} - ${item.caliber}`,
          quantity: item.quantity,
          unit_price: item.price,
          total_price: item.total,
          description: JSON.stringify(itemData),
          observations: item.selectedLength 
            ? `Tamanho: ${item.requestedLength}m (usando ${item.selectedLength}m${item.wastePercent ? `, ${item.wastePercent.toFixed(1)}% desperdício` : ''})`
            : undefined,
          // ✅ Campos DOF para rastreabilidade completa
          dof_lote_id: item.dof_lote_id || null,
          dof_number: item.dof_lote?.dof_number || null,
          dof_color_tag: item.dof_lote?.color_tag || null,
          // ✅ Campo unit (unidade de medida)
          unit: item.unit || 'm³',
        };
      });

      // Debug: Verificar dados DOF antes de enviar
      console.log('[WoodQuotationModule] 📦 Itens com DOF antes de criar orçamento:', 
        quoteItems.map(item => ({
          product_name: item.product_name,
          dof_lote_id: item.dof_lote_id,
          dof_number: item.dof_number,
          dof_color_tag: item.dof_color_tag
        }))
      );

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

      // Atualizar o orçamento com dados adicionais
      const { error: updateError } = await supabase
        .from(TABLES.ORCAMENTOS_PROPOSTAS)
        .update({
          total: total,
          customer_name: quotationForm.customer_name || null,
          customer_phone: quotationForm.customer_phone || null,
          payment_terms: quotationForm.payment_terms || null,
          valid_until: quotationForm.valid_until || null,
          delivery_forecast: quotationForm.delivery_forecast || null,
        })
        .eq('id', quoteId);

      if (updateError) throw updateError;

      return { id: quoteId };
    },
    onSuccess: () => {
      toast({ title: "Orçamento criado com sucesso!" });
      queryClient.invalidateQueries({ queryKey: ["quotes", userCompany, userRole] });
      setQuotationForm({
        customer_id: "",
        customer_name: "",
        customer_phone: "",
        valid_until: "",
        payment_terms: "",
        notes: "",
      });
      setItems([]);
      setSelectedCustomerId("");
      setValidationErrors({});
      setShowValidation(false);
      setIsDialogOpen(false);
    },
    onError: (error) => {
      console.error('Erro ao criar orçamento:', error);
      toast({ 
        title: "Erro ao criar orçamento",
        description: error instanceof Error ? error.message : "Erro desconhecido",
        variant: "destructive"
      });
    },
  });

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
        .from(TABLES.PROPOSAL_ITEMS)
        .delete()
        .eq("quote_id", quoteId);
      
      if (itemsError) throw itemsError;

      // Depois deleta o orçamento
      const { error } = await supabase
        .from(TABLES.ORCAMENTOS_PROPOSTAS)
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

      // 1. Deletar Ordens de Produção (Modulares e Legado)
      await supabase.from(TABLES.PRODUCTION_ORDERS).delete().eq('mod_quote_id', quoteId);
      await supabase.from('mod_production_orders').delete().eq('mod_quote_id', quoteId); // Garantir limpar tabela específica se diferente

      // 2. Deletar Transações Financeiras refereciadas
      await supabase.from(TABLES.FINANCIAL_TRANSACTIONS).delete().eq('source_ref', `ORÇ-${quoteId}`);

      // 3. Deletar Parcelas
      await supabase.from('order_installments').delete().eq('mod_quote_id', quoteId);

      // 4. Deletar Itens do Orçamento
      const { error: itemsError } = await supabase
        .from(TABLES.PROPOSAL_ITEMS)
        .delete()
        .eq("quote_id", quoteId);
      if (itemsError) throw itemsError;

      // 5. Deletar o Orçamento
      const { error } = await supabase
        .from(TABLES.ORCAMENTOS_PROPOSTAS)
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
      // Se superadmin, deleta TUDO do tipo wood. Se não, filtra por empresa (embora botão só deva aparecer pra superadmin)
      let query = supabase.from(TABLES.PROPOSALS).select('id').eq('quote_type', 'wood');
      if (userCompany && userRole !== 'superadmin') {
         query = query.eq('hub_company_id', userCompany);
      }
      
      const { data: quotesToDelete, error: fetchError } = await query;
      
      if (fetchError) throw fetchError;
      if (!quotesToDelete || quotesToDelete.length === 0) return;

      const ids = quotesToDelete.map(q => q.id);

      // 1. Limpar Dependentes em Batch
      await supabase.from(TABLES.PRODUCTION_ORDERS).delete().in('mod_quote_id', ids);
      await supabase.from('mod_production_orders').delete().in('mod_quote_id', ids);
      await supabase.from('order_installments').delete().in('mod_quote_id', ids);
      
      // Para transações financeiras, precisamos dos refs
      const financialRefs = ids.map(id => `ORÇ-${id}`);
      await supabase.from(TABLES.FINANCIAL_TRANSACTIONS).delete().in('source_ref', financialRefs);

      // 2. Deletar Itens
      await supabase.from(TABLES.PROPOSAL_ITEMS).delete().in('quote_id', ids);

      // 3. Deletar Orçamentos
      const { error } = await supabase.from(TABLES.ORCAMENTOS_PROPOSTAS).delete().in('id', ids);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      setShowDeleteAllConfirm(false);
      toast({
        title: "LIMPEZA COMPLETA REALIZADA",
        description: "Todos os orçamentos de madeira e dados relacionados foram excluídos.",
        variant: "destructive",
      });
    },
    onError: (error: any) => {
       console.error('Delete ALL failed:', error);
      toast({
        title: "Erro no Delete All",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleExportPDF = async (quote: any) => {
    try {
      const isOrder = quote.status === 'approved' || quote.status === 'won';
      
      // Buscar CNPJ e Nome da empresa
      let companyCnpj = '00.661.616/0001-03'; // CNPJ fixo da Barão das Madeiras
      let companyName = 'Barão das Madeiras';

      if (userCompany) {
        const { data: dbCompany } = await supabase
          .from('core_hub_companies')
          .select('cnpj, name')
          .eq('id', userCompany)
          .single();
        if (dbCompany) {
          if (dbCompany.cnpj) companyCnpj = dbCompany.cnpj;
          if (dbCompany.name) companyName = dbCompany.name;
        }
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

      // Convert Logo
      const logoBase64 = await getBase64FromUrl(logoBaraoMadeiras);

      // Preparar dados do orçamento para o template (Unificado)
      const quoteDataForTemplate = {
        logo_url: logoBase64,
        order_number: proposalNumber,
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
        notes: quote.notes,
        seller_name: companyName, // Use fetched name
        created_at: format(new Date(quote.created_at), "dd/mm/yyyy HH:mm"),
        total_amount: (quote.total || quote.total_value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
        total_volume: totalVolume.toFixed(3),
        total_volume_formatted: `${totalVolume.toFixed(3)} m³`,
      };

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

  // Hook para buscar estoque por tamanho do produto selecionado (usar default estável)
  const stockByLengthQuery = useWoodStockByLength(
    selectedProductId,
    userCompany || ''
  );
  const stockByLength: StockByLength[] = stockByLengthQuery.data ?? EMPTY_STOCK;

  // Atualizar tamanhos disponíveis quando produto mudar (evita loops de setState)
  useEffect(() => {
    if (selectedProductId && stockByLength.length > 0) {
      setAvailableLengths(prev => {
        if (prev.length !== stockByLength.length) return stockByLength;
        for (let i = 0; i < prev.length; i++) {
          if (prev[i].length !== stockByLength[i].length || prev[i].quantity !== stockByLength[i].quantity) {
            return stockByLength;
          }
        }
        return prev;
      });
    } else {
      setAvailableLengths(prev => (prev.length > 0 ? EMPTY_STOCK : prev));
    }
  }, [selectedProductId, stockByLength]);

  // Handler para quando selecionar um produto
  const handleProductSelect = (productId: string) => {
    const product = allWoodProducts.find(p => p.id === productId);
    if (product) {
      const total = (product.price || 0) * currentItem.quantity;
      const hasLengthStock = isWoodProductWithLengthStock(product.name);
      
      setSelectedProductId(productId);
      setCurrentItem({
        ...currentItem,
        code: product.sku || product.id,
        productName: product.name,
        categoryName: product.categoryName || "Sem categoria",
        essence: product.wood_essence || "",
        caliber: product.wood_caliber || "",
        price: product.price || 0,
        unit: product.unit_of_measure || "un",
        productId: product.id,
        hasStockByLength: hasLengthStock,
        total,
      });
      setProductSearchOpen(false);
      setLengthSuggestions([]);
    }
  };

  // Handler para quando selecionar tamanho solicitado
  const handleRequestedLengthChange = (length: number) => {
    if (!currentItem.hasStockByLength || availableLengths.length === 0) {
      setCurrentItem({ ...currentItem, requestedLength: length });
      return;
    }

    const suggestions = calculateLengthSuggestions(
      length,
      availableLengths,
      currentItem.quantity
    );

    setCurrentItem({
      ...currentItem,
      requestedLength: length,
      selectedLength: suggestions.exactMatch?.length || suggestions.alternatives[0]?.stock.length,
      availableStock: suggestions.exactMatch?.quantity || suggestions.alternatives[0]?.stock.quantity,
      wastePercent: suggestions.exactMatch ? 0 : suggestions.alternatives[0]?.wastePercent
    });

    // Mostrar sugestões se não houver match exato
    if (!suggestions.exactMatch && suggestions.alternatives.length > 0) {
      toast({
        title: "Tamanho não disponível",
        description: `Sugerimos usar ${suggestions.alternatives[0].stock.length}m (${suggestions.alternatives[0].wastePercent.toFixed(1)}% desperdício)`,
      });
    }
  };

  // Verificar se produto selecionado tem estoque
  const selectedProduct = allWoodProducts.find(p => p.id === selectedProductId);
  const selectedProductHasStock = selectedProduct ? (selectedProduct.stock_quantity || 0) > 0 : false;

  // Atualizar total quando quantidade mudar
  const handleQuantityChange = (quantity: number) => {
    const total = currentItem.price * quantity;
    setCurrentItem({ ...currentItem, quantity, total });
  };

  const addItem = async () => {
    console.log('[WoodQuotationModule] ➕ Adicionar item chamado', {
      productName: currentItem.productName,
      quantity: currentItem.quantity,
      productId: currentItem.productId
    });

    if (!currentItem.productName || currentItem.quantity <= 0) {
      toast({
        title: "Campos obrigatórios",
        description: "Selecione um produto e quantidade.",
        variant: "destructive",
      });
      return;
    }

    // Verificar se produto requer DOF (apenas para madeiras nativas)
    if (currentItem.productId) {
      const requiresDof = await checkProductRequiresDof(currentItem.productId);
      console.log('[WoodQuotationModule] 🔍 Produto requer DOF?', {
        productId: currentItem.productId,
        productName: currentItem.productName,
        requiresDof
      });
      if (requiresDof) {
        // Verificar se userCompany está definido
        if (!userCompany) {
          toast({
            title: "Erro",
            description: "Empresa não identificada. Não é possível processar DOF.",
            variant: "destructive",
          });
          return;
        }

        // Buscar alocação FIFO automaticamente
        try {
          const { data: allocations, error } = await supabase.rpc('fn_calculate_dof_allocation_fifo', {
            p_product_id: currentItem.productId,
            p_quantity_needed: currentItem.quantity,
            p_hub_company_id: userCompany,
          });

          if (error) {
            console.error('[WoodQuotationModule] Erro ao buscar alocação FIFO:', error);
            // Se der erro, abrir modal manual
            setTempItemForDof({ ...currentItem });
            setDofSelectorOpen(true);
            return;
          }

          console.log('[WoodQuotationModule] 📊 Alocações recebidas:', allocations);

          if (allocations && allocations.length > 0) {
            // Filtrar apenas alocações válidas
            const validAllocations = allocations.filter(
              (a: any) => a.dof_number !== 'INSUFICIENTE'
            );

            console.log('[WoodQuotationModule] ✅ Alocações válidas:', validAllocations);

            if (validAllocations.length > 0) {
              // Aplicar alocação FIFO automaticamente
              // Definir tempItemForDof antes de chamar handleDofLoteSelected
              setTempItemForDof({ ...currentItem });
              console.log('[WoodQuotationModule] 🚀 Chamando handleDofLoteSelected com', validAllocations.length, 'alocações');
              await handleDofLoteSelected(validAllocations);
              return;
            } else {
              // Sem estoque suficiente, abrir modal para seleção manual
              setTempItemForDof({ ...currentItem });
              setDofSelectorOpen(true);
              return;
            }
          } else {
            // Sem alocações, abrir modal
            setTempItemForDof({ ...currentItem });
            setDofSelectorOpen(true);
            return;
          }
        } catch (error) {
          console.error('[WoodQuotationModule] Erro ao processar DOF:', error);
          toast({
            title: "Erro ao buscar DOF",
            description: "Não foi possível buscar alocação FIFO. Abrindo seletor manual.",
            variant: "destructive",
          });
          // Em caso de erro, abrir modal manual
          setTempItemForDof({ ...currentItem });
          setDofSelectorOpen(true);
          return;
        }
      }
    }

    // Se não requer DOF, adicionar normalmente
    setItems([...items, { ...currentItem }]);
    
    // Limpar erro de validação de itens quando um item é adicionado
    if (validationErrors.items) {
      setValidationErrors({ ...validationErrors, items: false });
    }
    
    // Limpar form
    setCurrentItem({
      code: "",
      productName: "",
      categoryName: "",
      essence: "",
      caliber: "",
      price: 0,
      quantity: 1,
      total: 0,
      unit: "un",
    });
    setSelectedProductId("");
  };

  const handleDofLoteSelected = async (allocations: Array<{
    carga_id: string;
    dof_lote_id: string;
    dof_number: string;
    color_tag: string;
    available_quantity: number;
    allocated_quantity: number;
    entry_date: string;
  }>) => {
    // Usar tempItemForDof se disponível, senão usar currentItem (quando chamado automaticamente)
    const itemToUse = tempItemForDof || currentItem;
    
    if (!itemToUse || allocations.length === 0) {
      console.error('[WoodQuotationModule] ❌ Erro: itemToUse ou allocations vazios', {
        tempItemForDof,
        currentItem,
        allocations
      });
      return;
    }

    console.log('[WoodQuotationModule] 🎯 Alocações DOF selecionadas:', allocations);

    // Calcular quantidade total alocada
    const totalAllocated = allocations.reduce((sum, alloc) => sum + alloc.allocated_quantity, 0);
    
    // Se está editando um item existente
    if (editingItemIndex !== null) {
      // Remover item original e adicionar novos itens com DOF
      const newItems = [...items];
      newItems.splice(editingItemIndex, 1);

      // Criar novos itens com DOF
      const itemsWithDof: WoodItem[] = allocations.map((alloc) => {
        const itemQuantity = alloc.allocated_quantity;
        const itemPrice = itemToUse.price;
        const itemTotal = itemQuantity * itemPrice;

        return {
          ...itemToUse,
          quantity: itemQuantity,
          total: itemTotal,
          dof_lote_id: alloc.dof_lote_id,
          dof_lote: {
            dof_number: alloc.dof_number,
            color_tag: alloc.color_tag
          }
        };
      });

      setItems([...newItems, ...itemsWithDof]);
      setEditingItemIndex(null);
    } else {
      // Se múltiplos DOFs, criar múltiplos itens (um por DOF)
      // Se apenas um DOF, criar um único item
      const newItems: WoodItem[] = allocations.map((alloc, index) => {
        const isFirst = index === 0;
        const itemQuantity = alloc.allocated_quantity;
        const itemPrice = itemToUse.price;
        const itemTotal = itemQuantity * itemPrice;

        return {
          ...itemToUse,
          // Se primeiro item, manter quantidade original, senão usar quantidade alocada
          quantity: isFirst && allocations.length === 1 ? itemToUse.quantity : itemQuantity,
          total: isFirst && allocations.length === 1 ? itemToUse.total : itemTotal,
          dof_lote_id: alloc.dof_lote_id,
          dof_lote: {
            dof_number: alloc.dof_number,
            color_tag: alloc.color_tag
          }
        };
      });

      console.log('[WoodQuotationModule] ✅ Itens com DOF criados:', newItems);

      setItems([...items, ...newItems]);
    }
    
    // Limpar erro de validação de itens quando um item é adicionado
    if (validationErrors.items) {
      setValidationErrors({ ...validationErrors, items: false });
    }

    // Limpar form e estados temporários
    setCurrentItem({
      code: "",
      productName: "",
      categoryName: "",
      essence: "",
      caliber: "",
      price: 0,
      quantity: 1,
      total: 0,
      unit: "un",
    });
    setSelectedProductId("");
    setTempItemForDof(null);
    setDofSelectorOpen(false);

    if (editingItemIndex === null) {
      toast({
        title: "Item(s) adicionado(s) com DOF",
        description: `${allocations.length} lote(s) DOF selecionado(s) - Total: ${totalAllocated.toFixed(2)} ${itemToUse.unit}`,
      });
    } else {
      toast({
        title: "DOF atualizado",
        description: `${allocations.length} lote(s) DOF selecionado(s)`,
      });
    }
  };

  const handleEditDof = (index: number) => {
    const item = items[index];
    if (!item.productId) {
      toast({
        title: "Erro",
        description: "Item não possui produto vinculado.",
        variant: "destructive",
      });
      return;
    }

    setEditingItemIndex(index);
    setTempItemForDof(item);
    setDofSelectorOpen(true);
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
      // Limpar erro de validação do cliente quando selecionado
      if (validationErrors.customer) {
        setValidationErrors({ ...validationErrors, customer: false });
      }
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
    <div className="space-y-6">
      {/* Lista de Orçamentos */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Orçamentos Criados</CardTitle>
          {userRole === 'superadmin' && (
            <Button 
              variant="destructive" 
              size="sm" 
              className="bg-red-800 hover:bg-red-900 text-white border-2 border-red-950 shadow-lg"
              onClick={() => setShowDeleteAllConfirm(true)}
            >
              <ShieldAlert className="mr-2 h-4 w-4" />
              NUKE: Excluir TUDO
            </Button>
          )}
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
                    const isInsufficient = checkInsufficientStock(quote);
                    const status = getStatusBadge(quote.status);
                    return (
                      <TableRow 
                        key={quote.id}
                        className={cn(isInsufficient ? "text-red-600 font-medium" : "")}
                      >
                        <TableCell className="font-mono text-xs">
                          {quote.id.slice(0, 8).toUpperCase()}
                        </TableCell>
                        <TableCell>{quote.customer_name}</TableCell>
                        <TableCell>{quote.customer_phone}</TableCell>
                        <TableCell className="font-semibold">
                          R$ {(quote.total || 0).toFixed(2)}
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
                              onClick={async () => {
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
                                
                                setViewingQuote({
                                  ...quote,
                                  payment_terms: paymentTermsDescription
                                });
                              }}
                              title="Visualizar Dados"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handlePreviewQuote(quote.id)}
                              title="Preview do PDF"
                            >
                              <FileText className="h-4 w-4 text-blue-600" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleExportPDF(quote)}
                              title="Baixar PDF"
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
                              onClick={() => handleOpenApprovalConfirm(quote)}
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
                            
                            {userRole === 'superadmin' && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setQuoteToHardDelete(quote);
                                    setShowHardDeleteConfirm(true);
                                  }}
                                  title="HARD DELETE (Limpeza Profunda)"
                                  className="hover:bg-red-100 dark:hover:bg-red-900/20"
                                >
                                  <Eraser className="h-4 w-4 text-red-700 dark:text-red-400 font-bold" />
                                </Button>
                            )}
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
            <DialogContent className="max-w-[95vw] max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Criar Orçamento de Madeira</DialogTitle>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className={showValidation && validationErrors.customer ? "text-destructive" : ""}>
                      Cliente * {showValidation && validationErrors.customer && <span className="text-xs">(obrigatório)</span>}
                    </Label>
                    <div className="flex gap-2">
                      <Popover open={customerSearchOpen} onOpenChange={setCustomerSearchOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={customerSearchOpen}
                            className={cn(
                              "flex-1 justify-between",
                              showValidation && validationErrors.customer && "border-destructive focus:ring-destructive"
                            )}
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
                                value={newCustomerForm.name || ''}
                                onChange={(e) =>
                                  setNewCustomerForm({ ...newCustomerForm, name: e.target.value })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>{newCustomerForm.customer_type === "PF" ? "CPF" : "CNPJ"}</Label>
                              <Input
                                value={newCustomerForm.document || ''}
                                onChange={(e) =>
                                  setNewCustomerForm({ ...newCustomerForm, document: e.target.value })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Telefone *</Label>
                              <Input
                                value={newCustomerForm.phone || ''}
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
                            <div className="space-y-2 col-span-2">
                              <Label>Referência</Label>
                              <Input
                                value={newCustomerForm.reference}
                                onChange={(e) => setNewCustomerForm({ ...newCustomerForm, reference: e.target.value })}
                                placeholder="Ponto de referência"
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
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !quotationForm.valid_until && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {quotationForm.valid_until ? (
                            format(stringToDate(quotationForm.valid_until) || new Date(), "dd/MM/yyyy", { locale: ptBR })
                          ) : (
                            <span>Selecione uma data</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={stringToDate(quotationForm.valid_until || '')}
                          onSelect={(date) => {
                            // Converter Date para YYYY-MM-DD
                            const isoDate = dateToString(date);
                            setQuotationForm({ ...quotationForm, valid_until: isoDate });
                          }}
                          disabled={(date) => date < new Date("1900-01-01")}
                          initialFocus
                          className="p-3 pointer-events-auto"
                          locale={ptBR}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="space-y-2">
                    <Label>Previsão de Entrega</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !quotationForm.delivery_forecast && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {quotationForm.delivery_forecast ? (
                            format(stringToDate(quotationForm.delivery_forecast) || new Date(), "dd/MM/yyyy", { locale: ptBR })
                          ) : (
                            <span>Selecione uma data</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={stringToDate(quotationForm.delivery_forecast || '')}
                          onSelect={(date) => {
                            const isoDate = dateToString(date);
                            setQuotationForm({ ...quotationForm, delivery_forecast: isoDate });
                          }}
                          initialFocus
                          className="p-3 pointer-events-auto"
                          locale={ptBR}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="space-y-2">
                    <Label className={showValidation && validationErrors.paymentTerms ? "text-destructive" : ""}>
                      Condições de Pagamento * {showValidation && validationErrors.paymentTerms && <span className="text-xs">(obrigatório)</span>}
                    </Label>
                    <div className={showValidation && validationErrors.paymentTerms ? "border-2 border-destructive rounded-md" : ""}>
                      <PaymentTermsSelect
                        value={quotationForm.payment_terms}
                        onValueChange={(value) => {
                          setQuotationForm({ ...quotationForm, payment_terms: value });
                          if (validationErrors.paymentTerms) {
                            setValidationErrors({ ...validationErrors, paymentTerms: false });
                          }
                        }}
                        companyId={userCompany}
                      />
                    </div>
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
                  <div className="flex items-center justify-between mb-4">
                    <h3 className={cn(
                      "font-semibold",
                      showValidation && validationErrors.items && "text-destructive"
                    )}>
                      Adicionar Item * {showValidation && validationErrors.items && <span className="text-xs font-normal">(adicione pelo menos 1 item)</span>}
                    </h3>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="col-span-2 space-y-2">
                      <Label>Nome do Produto *</Label>
                      <Popover open={productSearchOpen} onOpenChange={setProductSearchOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={productSearchOpen}
                            className="w-full justify-between"
                          >
                            {selectedProductId
                              ? productOptions.find((p) => p.id === selectedProductId)?.name
                              : "Digite ou selecione o produto..."}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[600px] p-0">
                          <Command>
                            <CommandInput placeholder="Buscar produto por nome..." />
                            <CommandEmpty>Nenhum produto encontrado.</CommandEmpty>
                            <CommandGroup className="max-h-[300px] overflow-auto">
                              {productOptions.map((product) => (
                                <CommandItem
                                  key={product.id}
                                  value={`${product.name} ${product.categoryName} ${product.essence} ${product.caliber}`}
                                  onSelect={() => handleProductSelect(product.id)}
                                  className="cursor-pointer"
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      selectedProductId === product.id ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  <div className="flex items-center justify-between w-full gap-2">
                                    <div className="flex flex-col items-start">
                                      <span className="font-medium">{product.name}</span>
                                      <span className="text-xs text-muted-foreground">
                                        {product.categoryName} | {product.essence} - {product.caliber}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      {!product.hasStock && (
                                        <Badge variant="destructive" className="text-xs">
                                          SEM ESTOQUE
                                        </Badge>
                                      )}
                                      {product.hasStock && (
                                        <span className="text-xs text-green-600 font-medium">
                                          {product.stockQuantity} un
                                        </span>
                                      )}
                                      <span className="text-xs text-muted-foreground">
                                        R$ {product.price.toFixed(2)}
                                      </span>
                                    </div>
                                  </div>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div className="space-y-2">
                      <Label>Categoria</Label>
                      <Input
                        value={currentItem.categoryName}
                        readOnly
                        className="bg-muted"
                        placeholder="Auto"
                      />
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

                    {/* Seleção de tamanho - apenas para produtos com estoque por tamanho */}
                    {currentItem.hasStockByLength && (
                      <>
                        <div className="space-y-2">
                          <Label>Tamanho Solicitado (metros) *</Label>
                          <Input
                            type="number"
                            min="0.5"
                            step="0.5"
                            value={currentItem.requestedLength || ''}
                            onChange={(e) => handleRequestedLengthChange(parseFloat(e.target.value))}
                            placeholder="Ex: 3.0"
                          />
                        </div>

                        {availableLengths.length > 0 && currentItem.requestedLength && (
                          <div className="col-span-3 space-y-2">
                            <Label>Tamanho Disponível em Estoque</Label>
                            <Select
                              value={currentItem.selectedLength?.toString()}
                              onValueChange={(value) => {
                                const length = parseFloat(value);
                                const stock = availableLengths.find(s => s.length === length);
                                if (stock && currentItem.requestedLength) {
                                  const piecesPerStock = Math.floor(length / currentItem.requestedLength);
                                  const wastePercent = ((length - (piecesPerStock * currentItem.requestedLength)) / length) * 100;
                                  setCurrentItem({
                                    ...currentItem,
                                    selectedLength: length,
                                    availableStock: stock.quantity,
                                    wastePercent
                                  });
                                }
                              }}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Selecione o tamanho do estoque" />
                              </SelectTrigger>
                              <SelectContent>
                                {availableLengths.map((stock) => {
                                  const piecesPerStock = Math.floor(stock.length / (currentItem.requestedLength || 1));
                                  const wastePercent = ((stock.length - (piecesPerStock * (currentItem.requestedLength || 1))) / stock.length) * 100;
                                  const isExactMatch = Math.abs(stock.length - (currentItem.requestedLength || 0)) < 0.01;
                                  
                                  return (
                                    <SelectItem key={stock.length} value={stock.length.toString()}>
                                      <div className="flex items-center justify-between w-full">
                                        <span>{stock.length}m</span>
                                        <div className="flex gap-2 items-center ml-4">
                                          <Badge variant={isExactMatch ? "default" : "secondary"} className="text-xs">
                                            {isExactMatch ? "Exato" : `${wastePercent.toFixed(1)}% desperdício`}
                                          </Badge>
                                          <span className="text-xs text-muted-foreground">
                                            {stock.quantity} peças
                                          </span>
                                        </div>
                                      </div>
                                    </SelectItem>
                                  );
                                })}
                              </SelectContent>
                            </Select>
                          </div>
                        )}

                        {currentItem.selectedLength && currentItem.availableStock !== undefined && (
                          <div className="col-span-3">
                            <Alert>
                              <Info className="h-4 w-4" />
                              <AlertTitle>Informações de Estoque</AlertTitle>
                              <AlertDescription>
                                <div className="space-y-1 text-sm mt-2">
                                  <p>
                                    <strong>Estoque disponível:</strong> {currentItem.availableStock} peças de {currentItem.selectedLength}m
                                  </p>
                                  {currentItem.requestedLength && currentItem.selectedLength !== currentItem.requestedLength && (
                                    <>
                                      <p>
                                        <strong>Rendimento:</strong> {Math.floor(currentItem.selectedLength / currentItem.requestedLength)} peças de {currentItem.requestedLength}m por peça de estoque
                                      </p>
                                      <p>
                                        <strong>Desperdício:</strong> {currentItem.wastePercent?.toFixed(1)}%
                                      </p>
                                      <p>
                                        <strong>Peças necessárias do estoque:</strong> {Math.ceil(currentItem.quantity / Math.floor(currentItem.selectedLength / currentItem.requestedLength))} peças de {currentItem.selectedLength}m
                                      </p>
                                    </>
                                  )}
                                </div>
                              </AlertDescription>
                            </Alert>
                          </div>
                        )}
                      </>
                    )}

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

                  {/* Alerta de sem estoque */}
                  {!selectedProductHasStock && selectedProductId && (
                    <Alert className="mt-4">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertTitle>Produto sem estoque!</AlertTitle>
                      <AlertDescription>
                        <p className="text-sm mt-2">
                          Este produto não possui estoque disponível. Você pode adicioná-lo ao orçamento mesmo assim.
                        </p>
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
                          <TableHead>Produto</TableHead>
                          <TableHead>Categoria</TableHead>
                          <TableHead>Essência</TableHead>
                          <TableHead>Bitola</TableHead>
                          <TableHead>Tamanho</TableHead>
                          <TableHead>Vol (m³)</TableHead>
                          <TableHead>DOF</TableHead>
                          <TableHead>Qtd</TableHead>
                          <TableHead>Preço Unit.</TableHead>
                          <TableHead>Total</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {items.map((item, index) => (
                          <TableRow key={index}>
                            <TableCell>{item.productName}</TableCell>
                            <TableCell>{item.categoryName}</TableCell>
                            <TableCell>{item.essence}</TableCell>
                            <TableCell>{item.caliber}</TableCell>
                            <TableCell>
                              {item.requestedLength ? (
                                <div className="text-xs">
                                  <div>{item.requestedLength}m</div>
                                  {item.selectedLength && item.selectedLength !== item.requestedLength && (
                                    <div className="text-muted-foreground">
                                      (de {item.selectedLength}m)
                                    </div>
                                  )}
                                </div>
                                ) : '-'}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {(() => {
                                const vol = calculateWoodVolume({
                                  unitOfMeasure: item.unit,
                                  woodCaliber: item.caliber,
                                  woodLength: item.selectedLength || item.requestedLength,
                                  quantity: item.quantity
                                });
                                return vol > 0 ? vol.toFixed(3) : '-';
                              })()}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                {item.dof_lote ? (
                                  <DofIntegrationBadge lote={item.dof_lote} />
                                ) : (
                                  <span className="text-xs text-muted-foreground">-</span>
                                )}
                                {item.productId && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleEditDof(index)}
                                    className="h-6 px-2 text-xs"
                                  >
                                    <Edit2 className="h-3 w-3 mr-1" />
                                    Editar DOF
                                  </Button>
                                )}
                              </div>
                            </TableCell>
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

                {showValidation && Object.keys(validationErrors).length > 0 && (
                  <Alert variant="destructive" className="mb-4">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Campos obrigatórios faltando</AlertTitle>
                    <AlertDescription>
                      <ul className="list-disc list-inside space-y-1 mt-2">
                        {validationErrors.customer && <li>Selecione um cliente</li>}
                        {validationErrors.items && <li>Adicione pelo menos 1 item ao orçamento</li>}
                        {validationErrors.paymentTerms && <li>Selecione uma condição de pagamento</li>}
                      </ul>
                    </AlertDescription>
                  </Alert>
                )}

                <div className="flex flex-col gap-2 mt-4">
                  <Label>Template do PDF</Label>
                  <PDFTemplateSelector 
                    selectedId={selectedTemplateId} 
                    onSelect={setSelectedTemplateId} 
                  />
                </div>

                <Button
                  onClick={() => {
                    setShowValidation(true);
                    handleGeneratePreview();
                  }}
                  disabled={createQuoteMutation.isPending}
                  className="w-full"
                >
                  <Eye className="mr-2 h-4 w-4" />
                  Visualizar e Criar Orçamento
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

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

      {/* Seletor de Lote DOF para Madeiras Nativas */}
      {tempItemForDof && (
        <DofLoteSelector
          productId={tempItemForDof.productId || ''}
          open={dofSelectorOpen}
          onOpenChange={(open) => {
            setDofSelectorOpen(open);
            if (!open) {
              setEditingItemIndex(null);
              setTempItemForDof(null);
            }
          }}
          onSelect={handleDofLoteSelected}
          requiredQuantity={tempItemForDof.quantity}
          unit={tempItemForDof.unit}
          existingDofLoteId={tempItemForDof.dof_lote_id}
          existingQuantity={editingItemIndex !== null ? tempItemForDof.quantity : undefined}
        />
      )}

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
