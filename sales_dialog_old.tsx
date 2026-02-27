
import { useEffect, useMemo, useRef, useState } from "react";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/core/hooks/useDebounce";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/core/ui/library/command";
import { toast } from "@/core/ui/hooks/useToast";
import { AlertTriangle, BoxIcon, Calendar as CalendarIcon, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ChevronsUpDown, Edit2, Eye, FilePen, FilePlus, FileText, Filter, Hammer, Info, List, Loader2, Package, PaintBucket, Palette, Plane, Plus, Ruler, Search, ShoppingCart, Trash2, Truck, User, UserPlus, X } from "lucide-react";
import { cn } from "@/core/ui/utils";
import { PaymentTermsSelect } from "@/modules/comercial/comum/financeiro/components/PaymentTermsSelect";
import { Badge } from "@/core/ui/library/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Alert, AlertDescription, AlertTitle } from "@/core/ui/library/alert";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/core/ui/library/alert-dialog";
import { calculateWoodVolume } from "@/core/utils/wood-calculations";
import { DatePicker } from "@/core/ui/library/calendar";
import { PDFTemplateSelector } from "./PDFTemplateSelector";
import { usePDFTemplates } from "../hooks/usePDFTemplates";
import { calculateLengthSuggestions, isWoodProductWithLengthStock, useWoodStockByLength } from "@/modules/comercial/crm/nicho/madereira/comercial/shared/hooks/useWoodStockByLength";
import type { StockByLength } from "@/modules/comercial/crm/nicho/madereira/comercial/shared/hooks/useWoodStockByLength";
import { DofLoteSelector } from "@/modules/operacional/estoque/nicho/madereira/components/dof/DofLoteSelector";
import { WoodQuotationCustomerStep } from "./WoodQuotationCustomerStep";

import { addDays } from "date-fns";
import { DofIntegrationBadge } from "@/modules/operacional/estoque/nicho/madereira/components/dof/DofIntegrationBadge";
import { dateToString, formatCNPJ, formatCPF, stringToDate } from "@/core/utils/formatUtils";
import { Calendar } from "@/core/ui/library/calendar";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";

import { generateWoodQuotationPDF } from "./WoodQuotationPDFGenerator";
import { FULL_CATALOG_COLUMNS as DEFAULT_COLUMNS } from "@/modules/operacional/catalogo/nicho/madereira/constants/column-defaults";
import { ModuleColumnConfig as ColumnConfig } from "@/core/ui/Layout/module-ui";
import { generatePreviewQuotePDF, getQuoteSettings } from "./WoodQuotationN8NService";

interface QuoteForm {
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  payment_terms: string;
  valid_until: string;
  delivery_forecast: string;
  notes: string;
  discount: number;
}

interface QuoteWithDetails {
  id: string;
  dof_number: string;
  color_tag: string;
  available_quantity: number;
}

interface DofLote {
  id: string;
  dof_number: string;
  color_tag: string;
  available_quantity: number;
}

const EMPTY_STOCK: StockByLength[] = [];
const ITEMS_PER_PAGE = 50;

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
  unit: string;
  requestedLength?: number;
  selectedLength?: number;
  productId?: string;
  hasStockByLength?: boolean;
  availableStock?: number;
  wastePercent?: number;
  dof_lote_id?: string;
  dof_lote?: Pick<DofLote, 'dof_number' | 'color_tag'>;
  planingSurchargePercent?: number;
  isPlaned?: boolean;
  basePrice?: number;
  
  // Furniture / Unified Fields
  furniture_finish?: string;
  furniture_dimensions?: string; // alt x larg x prof
  furniture_accessories?: string;
  is_custom_manual?: boolean;
  description_manual?: string;

  // Measurement props for stock
  width?: number;
  height?: number;
  length?: number;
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
  zip_code?: string;
  cep?: string;
}

interface AlternativeSuggestion {
  originalLength: number;
  alternativeProduct: unknown;
  piecesNeeded: number;
  wastePercentage: number;
  rendimento: number;
}

interface SalesQuotationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userCompany: string;
  onSuccess: () => void;
  quotationToEdit?: unknown; // Add prop for edit mode
}

import { Switch } from "@/core/ui/library/switch";
import { useAuth } from "@/core/systems/auth/context/AuthContext";

// ... imports

export function SalesQuotationDialog({ open, onOpenChange, userCompany, onSuccess, quotationToEdit }: SalesQuotationDialogProps) {
  const { session } = useAuth();
  const { data: companyScopeData, isAdmin } = useCompanyScope();

  // READ-ONLY LOGIC FOR ITEMS
  // If editing an existing quote that is NOT a draft, items are locked.
  const isItemsReadOnly = useMemo(() => {
    if (!quotationToEdit) return false;
    return quotationToEdit.status !== 'draft';
  }, [quotationToEdit]);

  const queryClient = useQueryClient();
  
  // Detect Niche from Company Code
  const companyCode = companyScopeData?.companyCode?.toUpperCase();
  const isFurniture = companyCode === "MOVEIS";
  const quoteType = isFurniture ? "furniture" : "wood";
  
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("default");
  const { templates } = usePDFTemplates();

  const [isCustomerDialogOpen, setIsCustomerDialogOpen] = useState(false);
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4;
  
  const [dofSelectorOpen, setDofSelectorOpen] = useState(false);
  const [tempItemForDof, setTempItemForDof] = useState<WoodItem | null>(null);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);

  const [validationErrors, setValidationErrors] = useState<{
    customer?: boolean;
    items?: boolean;
    paymentTerms?: boolean;
  }>({});

  const [showValidation, setShowValidation] = useState(false);
  const [activeTab, setActiveTab] = useState("catalog");
  const [fieldsConfig, setFieldsConfig] = useState<ColumnConfig[]>(DEFAULT_COLUMNS);

  // Load field settings
  useEffect(() => {
    async function loadSettings() {
      if (!userCompany) return;

      try {
        const { data } = await supabase
          .from('mod_stock_field_settings')
          .select('settings')
          .eq('hub_company_id', userCompany)
          .single();

        if (data?.settings?.columns) {
           const savedCols = data.settings.columns as ColumnConfig[];
           const mergedColumns = DEFAULT_COLUMNS.map(defCol => {
               const saved = savedCols.find(s => s.id === defCol.id);
               return saved ? { ...defCol, visible: saved.visible } : defCol;
           });
           setFieldsConfig(mergedColumns);
        }
      } catch (err) {
        console.error("Error loading field settings:", err);
      }
    }
    loadSettings();
  }, [userCompany]);

  const getFieldVisible = (fieldId: string) => {
      const field = fieldsConfig.find(c => c.id === fieldId);
      return field ? field.visible : true;
  }; // catalog, manual, cart
  const [isProductDetailsOpen, setIsProductDetailsOpen] = useState(true);
  
  // Fetch Quotation Settings
  const { data: quotationSettings } = useQuery({
    queryKey: ['quotation-settings', userCompany],
    queryFn: async () => {
        if (!userCompany) return null;
        const { data, error } = await supabase
            .from('mod_comercial_vendas_quotation_settings')
            .select('*')
            .eq('hub_company_id', userCompany)
            .maybeSingle();
        if (error) throw error;
        return data;
    },
    enabled: !!userCompany
  });

  const enableCustomItems = quotationSettings?.enable_custom_items ?? false;


  const formatCurrency = (val: number) => 
    (val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const formatQuantity = (qty: number, unit?: string) => {
    if (!qty && qty !== 0) return "0";
    const u = (unit || 'un').toLowerCase().trim();
    // Consider empty or common variants as unit (no decimals)
    const isUnit = u === 'un' || u === 'und' || u === 'unidade' || u === 'unid' || u === 'unid.' || u === '';
    
    if (isUnit) {
      return Math.floor(qty).toString();
    }
    
    return qty.toLocaleString('pt-BR', { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    });
  };

  // Form State
  const [quotationForm, setQuotationForm] = useState<QuoteForm>({
    customer_id: "",
    customer_name: "",
    customer_phone: "",
    valid_until: "",
    delivery_forecast: "",
    payment_terms: "",
    notes: "",
    discount: 0
  });

  // NEW: Reset Wizards and Queries on Company Switch
  useEffect(() => {
    if (userCompany) {
      console.log('[SalesQuotationDialog] ?? Context switch detected! Company:', userCompany);
      queryClient.invalidateQueries({ queryKey: ['products', userCompany] });
      queryClient.invalidateQueries({ queryKey: ['customers', userCompany] });
      // Reset Wizard
      if (!quotationToEdit) {
        setCurrentStep(1);
        setItems([]);
      }
    }
  }, [userCompany, queryClient, quotationToEdit]);

  /* -------------------------------------------------------------------------- */
  /*                                RESERVE LOGIC                               */
  /* -------------------------------------------------------------------------- */
  // Store reserved quote info (id and number)
  const [reservedQuote, setReservedQuote] = useState<{ id: string; document_number: number } | null>(null);

  // Reserve a number on open (only if new quote)
  useEffect(() => {
     let isMounted = true;
     
     async function reserveQuote() {
        if (!open) return;
        if (quotationToEdit) return; // Editing existing, no need to reserve
        if (reservedQuote) return; // Already reserved
        if (!userCompany) return;
        if (!quotationForm.customer_id) return; // WAIT FOR CUSTOMER SELECTION (DB Constraint)

        try {
            // 1. Get next sequence
            const { data: documentNumber, error: seqError } = await supabase
              .rpc('get_next_sequence_value', {
                p_company_id: userCompany,
                p_entity_type: 'QUOTATION'
              });
            
            if (seqError) {
              console.error('Erro ao gerar sequ�ncia:', seqError);
              return;
            }

            // 2. Create DRAFT reservation
            const { data: quote, error: quoteError } = await supabase
              .from(TABLES.PROPOSALS)
              .insert([{
                company_id: userCompany,
                hub_company_id: userCompany,
                document_number: documentNumber,
                status: 'draft',
                quote_type: quoteType, // FIX: Use dynamic quoteType here
                salesperson_id: (await supabase.auth.getUser()).data.user?.id,
                customer_id: quotationForm.customer_id, // REQUIRED BY DB
                customer_name: quotationForm.customer_name || 'Rascunho (Reservado)',
                total: 0
              }])
              .select('id, document_number')
              .single();

            if (quoteError) throw quoteError;

            if (isMounted) {
                console.log("Quote Reserved:", quote);
                setReservedQuote(quote);
            }
        } catch (error) {
            console.error("Error reserving quote:", error);
        }
     }

     reserveQuote();

     return () => { isMounted = false; };
  }, [open, quotationToEdit, userCompany, quotationForm.customer_id, quoteType]); // Added dependency on customer_id and quoteType

  // Cleanup on Cancel/Close without Saving
  // FIX: Discard Draft Logic (Delete from DB if it was a new reservation)
  const handleDiscardAndClose = async () => {
      // If we have a reserved quote and it wasn't used, and we are cancelling/exiting:
      // DELETE it (VOID strategy) to prevent ghost drafts.
      if (reservedQuote && !quotationToEdit) {
          try {
              console.log("Voiding reserved quote:", reservedQuote.id);
              await supabase.from(TABLES.PROPOSALS).delete().eq('id', reservedQuote.id);
              setReservedQuote(null);
          } catch (error) {
              console.error("Error cleaning up reservation:", error);
          }
      }
      onOpenChange(false);
  };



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
    unit: "un",
    // Furniture Defaults
    furniture_finish: "",
    furniture_dimensions: "",
    is_custom_manual: false,
    description_manual: ""
  });
  
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  // productSearchOpen duplicate removed
  const [availableLengths, setAvailableLengths] = useState<{ length: number; quantity: number }[]>([]);
  const [lengthSuggestions, setLengthSuggestions] = useState<AlternativeSuggestion[]>([]);
  const [showProductDetails, setShowProductDetails] = useState(false);



  // Fetch Customers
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

  /* -------------------------------------------------------------------------- */
  /*                       PAYMENT TERMS DATA (For N8N)                         */
  /* -------------------------------------------------------------------------- */
  // We need these to map the UUID to a Label for the PDF
  const { data: paymentMethods = [] } = useQuery({
    queryKey: ['payment-methods', userCompany],
    queryFn: async () => {
      if (!userCompany) return [];
      const { data, error } = await supabase
        // .schema('mod_finance') // REMOVIDO: Views est�o no schema public
        .from('vw_mod_finance_payment_methods')
        .select('*')
        .eq('hub_company_id', userCompany)
        .eq('is_active', true);
      if (error) throw error;
      return data || [];
    },
    enabled: !!userCompany
  });

  const { data: paymentRules = [] } = useQuery({
    queryKey: ['payment-rules', userCompany],
    queryFn: async () => {
      if (!userCompany) return [];
      const { data, error } = await supabase
        // .schema('mod_finance') // REMOVIDO: Views est�o no schema public
        .from('vw_mod_finance_payment_rules')
        .select('*')
        .eq('hub_company_id', userCompany);
      if (error) throw error;
      return data || [];
    },
    enabled: !!userCompany
  });

  const { data: paymentConfigs = [] } = useQuery({
    queryKey: ['payment-configs', userCompany],
    queryFn: async () => {
        if (!userCompany) return [];
        const { data, error } = await supabase
          // .schema('mod_finance') // REMOVIDO: Views est�o no schema public
          .from('vw_mod_finance_payment_configurations')
          .select('*')
          .eq('hub_company_id', userCompany)
          .eq('is_active', true);
        if (error) throw error;
        return data || [];
    },
    enabled: !!userCompany
  });

  // Legacy 'all-wood-products' query removed.
  // Legacy 'productOptions' removed.

  // selectedProductHasStock moved below allLoadedProducts definition


  // Stock By Length Hook
  const stockByLengthQuery = useWoodStockByLength(
    selectedProductId,
    userCompany || ''
  );
  const stockByLength: StockByLength[] = stockByLengthQuery.data ?? EMPTY_STOCK;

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

  // NEW: Structured Product Search
  const [productSearchFilters, setProductSearchFilters] = useState({
    name: '',
    sku: '',
    category_essence: '',
    dof: ''
  });
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [productSearchOpen, setProductSearchOpen] = useState(false);


  // Debounced Filter State
  const debouncedProductFilters = useDebounce(productSearchFilters, 500);

  // Fetch Categories directly from the dedicated table
  const { data: categories = [] } = useQuery({
      queryKey: ['categories', userCompany],
      queryFn: async () => {
          if (!userCompany) return [];
          console.log('[SalesQuotationDialog] ?? Fetching categories directly...', userCompany);
          
          const { data, error } = await supabase
              .from(TABLES.CATEGORIES || 'categories')
              .select('name')
              .eq('hub_company_id', userCompany)
              .eq('is_active', true)
              .order('name');
          
          if (error) {
              console.error('[SalesQuotationDialog] ? Categories Fetch Error:', error);
              throw error;
          }
          
          return Array.from(new Set(data?.map((c: unknown) => c.name) || [])).sort();
      },
      enabled: !!userCompany,
      staleTime: 1000 * 60 * 5
  });

  // Fetch Products (Infinite Scroll + Server Side Search)
  const { 
      data: productsPageData, 
      fetchNextPage, 
      hasNextPage, 
      isFetchingNextPage, 
      isLoading: isLoadingProducts 
  } = useInfiniteQuery({
      initialPageParam: 0,
      queryKey: ['products', userCompany, debouncedProductFilters],
      queryFn: async ({ pageParam = 0 }: { pageParam: unknown }) => {
          const ITEMS_PER_PAGE_QUERY = 50;
          const from = (pageParam as number) * ITEMS_PER_PAGE_QUERY;
          const to = from + ITEMS_PER_PAGE_QUERY - 1;

          // 1. Fetch Products (Raw)
          console.log('[SalesQuotationDialog] ?? Fetching products (infinite)...', { 
            company: userCompany, 
            filters: debouncedProductFilters,
            tableCatalog: TABLES.CATALOG_ITEMS,
            tableProposal: TABLES.PROPOSALS 
          });
          
          let query = supabase
              .from(TABLES.CATALOG_ITEMS)
              .select('*', { count: 'exact' })
              .eq('hub_company_id', userCompany)
              .range(from, to);

          // Apply Filters
          if (debouncedProductFilters.name) {
              query = query.ilike('name', `%${debouncedProductFilters.name}%`);
          }
          if (debouncedProductFilters.sku) {
              query = query.ilike('sku', `%${debouncedProductFilters.sku}%`);
          }

          const { data, error, count } = await query;
          
          if (error) {
              console.error('[SalesQuotationDialog] ? Products Query Error:', error);
              throw error;
          }
          console.log('[SalesQuotationDialog] ? Products Data:', data?.length || 0, 'rows, total count:', count);

          // Hydrate with Stock, Category, and Essence
          if (!data || data.length === 0) return { products: [], nextCursor: undefined };

          const productIds = data.map(p => p.id);
          const categoryIds = [...new Set(data.map(p => p.category_id).filter(Boolean))];
          // Try 'madeira_id' (new schema) or 'wood_essence_id' (legacy/potential)
          const woodIds = [...new Set(data.map(p => p.madeira_id || p.wood_essence_id).filter(Boolean))];

          // DEBUG: Verify Tables and IDs
          console.log('[SalesQuotationDialog] ?? Hydrating Products...', { 
            tableStock: TABLES.STOCK_BALANCES, 
            count: data.length,
            ids: productIds.slice(0, 5) 
          });

          const [stocksRes, categoriesRes, woodsRes] = await Promise.all([
             supabase
                .from(TABLES.STOCK_BALANCES || 'vw_mod_stock_balances')
                .select('product_id, quantity')
                .eq('hub_company_id', userCompany)
                .in('product_id', productIds),
             categoryIds.length > 0 
                ? supabase.from(TABLES.CATEGORIES || 'mod_stock_categories').select('id, name').in('id', categoryIds)
                : Promise.resolve({ data: [] }),
             woodIds.length > 0
                ? supabase.from(TABLES.WOOD_TYPES || 'mod_stock_wood_types').select('id, name:nome_popular').in('id', woodIds)
                : Promise.resolve({ data: [] })
          ]);

          if (stocksRes.error) console.error('[SalesQuotationDialog] ? Stock Fetch Error:', stocksRes.error);
          console.log('[SalesQuotationDialog] ?? Stock Rows found:', stocksRes.data?.length || 0);

          const stockMap = new Map<string, number>();
          stocksRes.data?.forEach((s: unknown) => {
              const current = stockMap.get(s.product_id) || 0;
              const qty = typeof s.quantity === 'string' ? parseFloat(s.quantity) : (s.quantity || 0);
              stockMap.set(s.product_id, current + qty);
          });
          
          const categoryMap = new Map<string, string>(categoriesRes.data?.map((c: unknown) => [c.id, c.name] as [string, string]) || []);
          const woodMap = new Map<string, string>(woodsRes.data?.map((w: unknown) => [w.id, w.name] as [string, string]) || []);

          const productsWithStock = data.map((item: unknown) => {
              // Priority: Realtime Stock Map (if queried) -> Direct Field (stock_quantity) -> 0
              const realtimeStock = stockMap.get(item.id);
              const directStock = item.stock_quantity;
              
              // Use direct stock if realtime is missing/undefined, assuming single-warehouse simple logic first
              const effectiveStock = (realtimeStock !== undefined) ? realtimeStock : (directStock || 0);

              return {
                  ...item,
                  categoryName: categoryMap.get(item.category_id) || item.category_name || "Madeira",
                  // Try to resolve essence name from ID, fallback to material text, then legacy fields
                  essence: woodMap.get(item.madeira_id || item.wood_essence_id) || item.material || item.wood_essence || item.essence || "", 
                  hasStock: effectiveStock > 0,
                  stockQuantity: effectiveStock,
                  // Fix Price Mapping (Undefined Error) - Try all potential field names
                  price: item.sale_price ?? item.price ?? item.price_unit ?? 0,
                  // Map Unit (Force un if null/empty)
                  unit: (item.unit_of_measure?.trim() || item.unit?.trim() || 'un').toLowerCase()
              };
          });
          
          // Sort locally for this page (optional, better to sort in DB)
           productsWithStock.sort((a: unknown, b: unknown) => {
               if (a.hasStock && !b.hasStock) return -1;
               if (!a.hasStock && b.hasStock) return 1;
               return 0;
           });

          return {
              products: productsWithStock,
              nextCursor: data.length === ITEMS_PER_PAGE_QUERY ? pageParam + 1 : undefined
          };
      },
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      staleTime: 1000 * 60 * 5 // Cache results for 5 mins
  });

  // Flatten Pages
  const allLoadedProducts = useMemo(() => {
      return productsPageData?.pages.flatMap(page => page.products) || [];
  }, [productsPageData]);

  const selectedProductHasStock = selectedProductId 
    ? allLoadedProducts.find((p: unknown) => p.id === selectedProductId)?.hasStock 
    : true;

  // Use allLoadedProducts instead of filteredProducts in the UI render mapping
  // We don't need 'filteredProducts' state memo anymore as the query does it.


  // Draft Logic
  // Draft Logic
  const [showResumeAlert, setShowResumeAlert] = useState(false);
  const DRAFT_KEY = `wood_quote_draft_${userCompany}`; // Dynamic Key per Company
  const hasCheckedDraft =  useRef(false); // Single Check Ref

  // Auto-save draft
  useEffect(() => {
    if (open && !quotationToEdit && (quotationForm.customer_id || items.length > 0)) {
        const timer = setTimeout(() => {
            const draftData = {
                quotationForm,
                items,
                selectedCustomerId,
                currentStep
            };
            localStorage.setItem(DRAFT_KEY, JSON.stringify(draftData));
        }, 800);
        return () => clearTimeout(timer);
    }
  }, [quotationForm, items, selectedCustomerId, currentStep, open, quotationToEdit]);

  // Combined Effect for Initialization and Defaults
  // Combined Effect for Initialization and Defaults
  useEffect(() => {
    if (open) {
      if (quotationToEdit) {
        // ... (edit logic unchanged)
        // console.log('Populating form for edit:', quotationToEdit);
        setShowResumeAlert(false); // No resume for edits
        setQuotationForm({
          customer_id: quotationToEdit.customer_id || "",
          customer_name: quotationToEdit.customer_name || "",
          customer_phone: quotationToEdit.customer_phone || "",
          valid_until: quotationToEdit.valid_until ? quotationToEdit.valid_until.split('T')[0] : "",
          delivery_forecast: quotationToEdit.delivery_forecast ? quotationToEdit.delivery_forecast.split('T')[0] : "",
          payment_terms: quotationToEdit.payment_terms || "",
          notes: quotationToEdit.notes || "",
          discount: quotationToEdit.discount_amount || 0
        });
        setSelectedCustomerId(quotationToEdit.customer_id || "");
        // Map items...
        if (quotationToEdit.quote_items) {
          const mappedItems = quotationToEdit.quote_items.map((item: unknown) => {
             let descriptionDetails: unknown = {};
             try {
               if (item.description) descriptionDetails = JSON.parse(item.description);
             } catch (e) {}

             return {
               id: item.id,
               productId: item.product_id || item.product_id_calc || undefined, // Ensure ID is mapped
               code: item.product_code || "",
               productName: item.product_name || "",
               categoryName: descriptionDetails.category || "",
               essence: descriptionDetails.essence || "",
               caliber: descriptionDetails.caliber || "",
               price: item.unit_price || 0,
               quantity: item.quantity || 1,
               total: item.total_price || 0,
               unit: item.unit || "un",
               requestedLength: descriptionDetails.requestedLength,
               selectedLength: descriptionDetails.selectedLength,
               dof_lote_id: item.dof_lote_id,
               dof_lote: item.dof_lote,
               // Restore unified fields
               furniture_dimensions: descriptionDetails.furniture_dimensions,
               furniture_finish: descriptionDetails.furniture_finish,
               is_custom_manual: descriptionDetails.is_custom_manual,
               description_manual: descriptionDetails.description_manual
             };
          });
          setItems(mappedItems);
        }
      } else {
         // NEW QUOTE CHECKS
         
         // Only check draft if we haven't checked yet on this mount
         if (!hasCheckedDraft.current) {
             hasCheckedDraft.current = true;
             const savedDraft = localStorage.getItem(DRAFT_KEY);
             
             if (savedDraft) {
                 // Found a draft! Ask user.
                 console.log("Found draft for company", userCompany);
                 setShowResumeAlert(true);
                 // DO NOT restore automatically.
             } else {
                 resetFormToDefaults();
             }
         }
      }
    } else {
        // Reset ref when dialog closes so next open checks again
        hasCheckedDraft.current = false;
        setShowResumeAlert(false);
    }
  }, [open, quotationToEdit, session, userCompany]); // Added userCompany to dep checking

  const resetFormToDefaults = () => {
         const today = new Date();
         setQuotationForm({
          customer_id: "",
          customer_name: "",
          customer_phone: "",
          valid_until: format(addDays(today, 7), 'yyyy-MM-dd'),
          delivery_forecast: format(addDays(today, 15), 'yyyy-MM-dd'),
          payment_terms: "",
          notes: "",
          discount: 0
        });
        setItems([]);
        setSelectedCustomerId("");
        setValidationErrors({});
        setCurrentStep(1);

         // Fetch settings override (Dates only, custom items handled by query)
         if (quotationSettings) {
             setQuotationForm(prev => ({
                 ...prev,
                 valid_until: format(addDays(new Date(), quotationSettings.default_validity_days || 7), 'yyyy-MM-dd'),
                 delivery_forecast: format(addDays(new Date(), quotationSettings.default_delivery_days || 15), 'yyyy-MM-dd')
             }));
         }
  };

  const handleResumeDraft = () => {
      try {
          const savedDraft = localStorage.getItem(DRAFT_KEY);
          if (savedDraft) {
              const parsed = JSON.parse(savedDraft);
              setQuotationForm(parsed.quotationForm);
              setItems(parsed.items);
              setSelectedCustomerId(parsed.selectedCustomerId);
              setCurrentStep(parsed.currentStep || 1);
              setShowResumeAlert(false);
              toast({ title: "Rascunho recuperado", description: "Seu progresso foi restaurado." });
          }
      } catch (e) {
          console.error("Error resuming draft", e);
          resetFormToDefaults();
      }
  };

  const handleDiscardDraft = () => {
      localStorage.removeItem(DRAFT_KEY);
      setShowResumeAlert(false);
      resetFormToDefaults();
      toast({ title: "Rascunho descartado", description: "Iniciado novo or�amento." }); // Optional feedback
  };

  const handleCancel = () => {
       // User Request: Cancel = Cancelar e Sair "mesmo".
       // Descartar tudo e fechar.
       handleDiscardAndClose();
  };


  // Handlers
  const handleSelectCustomer = (customerId: string) => {
    if (!customerId) {
      setSelectedCustomerId("");
      setQuotationForm({
        ...quotationForm,
        customer_id: "",
        customer_name: "",
        customer_phone: "",
      });
      return;
    }

    const customer = customers.find((c) => c.id === customerId);
    if (customer) {
      setSelectedCustomerId(customerId);
      setQuotationForm({
        ...quotationForm,
        customer_id: customer.id,
        customer_name: customer.name,
        customer_phone: customer.phone,
      });
      setCustomerSearchOpen(false);
      setValidationErrors({ ...validationErrors, customer: false });
    }
  };

  const handleCreateCustomer = async () => {
    if (!newCustomerForm.name || !newCustomerForm.phone) {
      toast({ title: "Preencha nome e telefone", variant: "destructive" });
      return;
    }

    try {
      const { data, error } = await supabase
        .from(TABLES.CLIENTES)
        .insert([{
            hub_company_id: userCompany,
            company_id: userCompany,
            name: newCustomerForm.name,
            document: newCustomerForm.document,
            phone: newCustomerForm.phone,
            email: newCustomerForm.email,
            customer_type: newCustomerForm.customer_type,
            street_type: newCustomerForm.street_type,
            street_name: newCustomerForm.street_name,
            number: newCustomerForm.number,
            block: newCustomerForm.block,
            lot: newCustomerForm.lot,
            neighborhood: newCustomerForm.neighborhood,
            condominium: newCustomerForm.condominium,
            km: newCustomerForm.km,
            city: newCustomerForm.city,
            reference: newCustomerForm.reference,
            status: 'active'
        }])
        .select()
        .single();

      if (error) throw error;

      toast({ title: "Cliente cadastrado com sucesso!" });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      
      handleSelectCustomer(data.id);
      setIsCustomerDialogOpen(false);
      
      // Reset form
      setNewCustomerForm({
        name: "", document: "", phone: "", email: "", customer_type: "PF",
        street_type: "", street_name: "", number: "", block: "", lot: "",
        neighborhood: "", condominium: "", km: "", city: "", reference: ""
      });

    } catch (error: unknown) {
      toast({ title: "Erro ao cadastrar cliente", description: error.message, variant: "destructive" });
    }
  };

  const handleProductSelect = (product: unknown) => {
    setSelectedProductId(product.id);
    setCurrentItem({
        ...currentItem, 
        productId: product.id,
        productName: product.name,
        quantity: 1,
        price: product.price || 0,
        basePrice: product.price || 0,
        planingSurchargePercent: product.planing_surcharge_percent || 0,
        total: product.price || 0,
        unit: (product.unit_of_measure?.trim() || product.unit?.trim() || 'un').toLowerCase(),
        is_custom_manual: false,
        
        essence: product.essence,
        caliber: product.caliber,
        categoryName: product.categoryName,
        
        description_manual: product.description || '',
        furniture_dimensions: '',
        furniture_finish: '',

        width: product.width,
        height: product.height,
        length: product.length,
        
        code: product.sku
    });
    setIsProductDetailsOpen(false); // Default to collapsed view as per feedback
  };

  const handleToggleManualMode = () => {
    // If we are currently in manual mode, we are toggling OFF
    if (currentItem.is_custom_manual) {
        setSelectedProductId(""); // Just in case
        setCurrentItem({
            ...currentItem,
            code: "",
            productName: "",
            categoryName: "",
            essence: "",
            caliber: "",
            price: 0,
            quantity: 1,
            total: 0,
            unit: "un",
            is_custom_manual: false,
            description_manual: "",
            furniture_dimensions: "",
            furniture_finish: ""
        });
    } else {
        // Toggling ON Manual Mode
        setSelectedProductId(""); // Clear selected catalog product
        setProductSearchOpen(false);
        setCurrentItem({
            ...currentItem,
            code: "MANUAL",
            productName: "Item Personalizado",
            categoryName: "Item Livre",
            is_custom_manual: true,
            quantity: 1,
            price: 0,
            total: 0,
            unit: "un"
        });
    }
  };

  const handleQuantityChange = (qty: number) => {
    const newTotal = qty * currentItem.price;
    setCurrentItem({
      ...currentItem,
      quantity: qty,
      total: newTotal
    });
  };

  const handleLengthChange = (value: string) => {
    const length = parseFloat(value);
    setCurrentItem({
      ...currentItem,
      selectedLength: length,
      requestedLength: length
    });
  };

  const togglePlaning = (checked: boolean) => {
      // Logic for planing toggle
      const basePrice = currentItem.basePrice || currentItem.price;
      const surcharge = (currentItem.planingSurchargePercent || 0) / 100;
      const newPrice = checked ? basePrice * (1 + surcharge) : basePrice;

      setCurrentItem({
          ...currentItem,
          isPlaned: checked,
          price: newPrice,
          total: newPrice * currentItem.quantity
      });
  };

  const addItem = () => {
    // Validation: Custom Manual Item OR Selected Catalog Product
    if (!currentItem.is_custom_manual && (!selectedProductId || !currentItem.productName)) {
      toast({ title: "Selecione um produto", variant: "destructive" });
      return;
    }
    
    if (currentItem.is_custom_manual && !currentItem.productName) {
        toast({ title: "Informe o nome do item", variant: "destructive" });
        return;
    }

    setItems([...items, currentItem]);
    setValidationErrors({ ...validationErrors, items: false });
    
    // Reset Current Item but keep category if useful? No, reset all.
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

  const removeItem = (index: number) => {
    const newItems = [...items];
    newItems.splice(index, 1);
    setItems(newItems);
  };

  const createQuoteMutation = useMutation({
    mutationFn: async (targetStatus: string = 'pending') => {
      if (!userCompany) throw new Error("Empresa n�o identificada");
      
      const { data: dbCompany, error: companyError } = await supabase
          .from('vw_core_hub_companies')
          .select('cnpj, trade_name, metadata')
          .eq('id', userCompany)
          .maybeSingle();
      
      if (companyError) {
          console.error("? Erro ao buscar empresa:", companyError);
          throw new Error("Erro ao buscar dados da empresa: " + companyError.message);
      }
      
      if (!dbCompany) {
           throw new Error("N�o foi poss�vel carregar as informa��es da empresa. Verifique as configura��es.");
      }

      if (!items.length) throw new Error("Adicione itens");
      if (!quotationForm.customer_id) throw new Error("Selecione um cliente");

      // Verify and get latest customer data
      const currentCustomer = customers.find(c => c.id === quotationForm.customer_id);
      const customerName = currentCustomer?.name || quotationForm.customer_name;
      const customerPhone = currentCustomer?.phone || quotationForm.customer_phone;

      
      let quoteId = quotationToEdit?.id || reservedQuote?.id;

      if (quotationToEdit || reservedQuote) {
        // UPDATE existing quote (or the reserved draft)
        const { error: updateError } = await supabase
          .from(TABLES.PROPOSALS)
          .update({
             customer_id: quotationForm.customer_id,
             customer_name: customerName,
             customer_phone: customerPhone,
             payment_terms: quotationForm.payment_terms,
             valid_until: quotationForm.valid_until || null,
             delivery_forecast: quotationForm.delivery_forecast || null,
             notes: quotationForm.notes,
             discount_amount: quotationForm.discount || 0,
             total: items.reduce((acc, item) => acc + item.total, 0) - (quotationForm.discount || 0),
             status: targetStatus, // Use dynamic status
             quote_type: quoteType
          })
          .eq('id', quoteId);
        
        if (updateError) throw updateError;

        // Delete existing items to re-insert (simplest strategy for now)
        const { error: deleteError } = await supabase
          .from(TABLES.PROPOSAL_ITEMS)
          .delete()
          .eq('quote_id', quoteId);
        
        if (deleteError) throw deleteError;

      } else {
        // Fallback CREATE (should rarely happen if reservation works)
        // Gerar n�mero sequencial
        const { data: documentNumber, error: seqError } = await supabase
          .rpc('get_next_sequence_value', {
            p_company_id: userCompany,
            p_entity_type: 'QUOTATION'
          });

        if (seqError) console.error(seqError);

        const { data: quote, error: quoteError } = await supabase
          .from(TABLES.PROPOSALS)
          .insert([{
            company_id: userCompany,
            hub_company_id: userCompany,
            document_number: documentNumber,
            customer_id: quotationForm.customer_id,
            customer_name: customerName,
            customer_phone: customerPhone,
            payment_terms: quotationForm.payment_terms || null,
            valid_until: quotationForm.valid_until || null,
            delivery_forecast: quotationForm.delivery_forecast || null,
            notes: quotationForm.notes,
            discount_amount: quotationForm.discount || 0, 
            total: items.reduce((acc, item) => acc + item.total, 0) - (quotationForm.discount || 0),
            quote_type: quoteType,
            status: targetStatus,
            salesperson_id: (await supabase.auth.getUser()).data.user?.id
          }])
          .select()
          .single();
        
        if (quoteError) throw quoteError;
        quoteId = quote.id;
      }
      
      // Return stub for items insertion to use
      // The original code had `return quote;` here, which would be `return { id: quoteId };` now.
      // The provided snippet has `return { id: quoteId };ms` which seems like a typo.
      // Assuming the intention is to return the quote object or its ID for subsequent item insertion.
      // I will use `quoteId` directly for the itemsData      // Items
      const itemsData = items.map(item => {
         const snapshot = {
            essence: item.essence,
            caliber: item.caliber,
            requestedLength: item.requestedLength,
            selectedLength: item.selectedLength,
            category: item.categoryName,
            furniture_dimensions: item.furniture_dimensions,
            furniture_finish: item.furniture_finish,
            is_custom_manual: item.is_custom_manual,
            description_manual: item.description_manual
         };

         return {
            quote_id: quoteId, 
            product_code: item.is_custom_manual ? "MANUAL" : (item.code || "MANUAL"),
            product_name: item.productName,
            quantity: item.quantity,
            unit_price: item.price,
            total_price: item.total,
            unit: item.unit,
            description: JSON.stringify(snapshot),
            dof_lote_id: item.dof_lote_id,
            product_id: item.is_custom_manual ? null : (item.productId || null), 
            calc_snapshot: snapshot
         };
      });

      const { error: itemsError } = await supabase
        .from(TABLES.PROPOSAL_ITEMS)
        .insert(itemsData);
      
      if (itemsError) throw itemsError;

      return { id: quoteId };
    },

      onSuccess: async (data: unknown) => { 
        const quoteId = data?.id; 
        const docNumber = data?.document_number || "NOVO";
        const currentCustomer = customers.find(c => c.id === quotationForm.customer_id);

        // --- AUTOMATED CRM INTEGRATION ---
        try {
            if (!companyScopeData?.companyId) {
                throw new Error("ID da empresa n�o dispon�vel no contexto.");
            }
            console.log("?? Auto-syncing with CRM...");
            const totalValue = items.reduce((acc, item) => acc + item.total, 0) - (quotationForm.discount || 0);
            
            const dealData = {
                hub_company_id: userCompany,
                company_id: userCompany,
                title: currentCustomer?.name || quotationForm.customer_name,
                description: `Or�amento #${docNumber} gerado automaticamente via M�dulo de Vendas. \nNota: ${quotationForm.notes || ''}`,
                stage: "proposta", // TODO: Verify if this needs to be a Stage ID
                value: totalValue,
                client_data: {
                    name: currentCustomer?.name || quotationForm.customer_name,
                    phone: currentCustomer?.phone || quotationForm.customer_phone,
                    email: currentCustomer?.email || quotationForm.customer_email
                }
            };

            await supabase.from(TABLES.CRM_DEALS).upsert(dealData);
            console.log("? CRM Synced");
        } catch (crmError) {
            console.warn("?? CRM Auto-sync failed (non-blocking):", crmError);
        }
        // ---------------------------------

        localStorage.removeItem(DRAFT_KEY);
        onSuccess(); 
        onOpenChange(false);
  
        toast({ 
            title: "Or�amento salvo!", 
            description: `Or�amento #${docNumber} criado e enviado ao CRM. Gerando PDF...`, 
            duration: 4000 
        });

        if (quoteId) {
            try {
                // Helper to format currency
                const fmtMoney = (val: number) => (val || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                const fmtDate = (dateStr?: string) => dateStr ? new Date(dateStr).toLocaleDateString('pt-BR') : "";

                const total = items.reduce((acc, item) => acc + item.total, 0) - (quotationForm.discount || 0);

                const getProductDescription = (item: WoodItem) => {
                    const parts = [
                        item.essence, 
                        item.caliber, 
                        item.isPlaned ? 'Aparelhado' : ''
                    ];
                    if (item.requestedLength) parts.push(item.requestedLength + 'm');
                    return parts.filter(Boolean).join(' ');
                };


                // Fetch Company Data
                const { data: dbCompany, error: companyError } = await supabase
                    .from('vw_core_hub_companies')
                    .select('cnpj, trade_name, metadata')
                    .eq('id', userCompany)
                    .maybeSingle();

                if (companyError || !dbCompany) {
                    console.error("? Erro ao buscar empresa para PDF:", companyError);
                     // Fallback if fetch fails, though unlikely if userCompany is valid
                }

                const currentCompanyName = dbCompany?.trade_name || "Empresa Desconhecida";

                const finalPayload = {
                    order_number: docNumber.toString(),
                    quote_number: docNumber.toString(), 
                    created_at: new Date().toLocaleDateString('pt-BR'),
                    valid_until: fmtDate(quotationForm.valid_until),
                    delivery_forecast: fmtDate(quotationForm.delivery_forecast),
                    notes: quotationForm.notes || "",
                    total_amount: fmtMoney(total),
                    discount_amount: fmtMoney(quotationForm.discount || 0),
                    total: fmtMoney(total - (quotationForm.discount || 0)),
                    seller_name: currentCompanyName, 
                    payment_conditions: typeof quotationForm.payment_terms === 'string' ? quotationForm.payment_terms : '', 
                    customer: {
                        name: currentCustomer?.name || quotationForm.customer_name || "",
                        phone: currentCustomer?.phone || quotationForm.customer_phone || "",
                        document: currentCustomer?.document || "",
                        email: currentCustomer?.email || "",
                        address: currentCustomer ? `${currentCustomer.street_name || ''}, ${currentCustomer.number || ''} - ${currentCustomer.neighborhood || ''}` : "",
                        street_name: currentCustomer?.street_name || "",
                        number: currentCustomer?.number || "",
                        neighborhood: currentCustomer?.neighborhood || "",
                        city: currentCustomer?.city || "",
                        zip_code: currentCustomer?.cep || currentCustomer?.zip_code || "",
                        contact_name: currentCustomer?.name || ""
                    },
                    items: items.map((item, idx) => ({
                        index: idx + 1,
                        product_code: item.code || "", 
                        product_name: item.productName,
                        category_name: item.categoryName || "",
                        quantity: item.quantity,
                        unit_price: fmtMoney(item.price),
                        total_price: fmtMoney(item.total),
                        unit: item.unit,
                        volume_m3: (item as unknown).volume_m3 || "0.000",
                        description: item.description_manual || getProductDescription(item),
                        dof_number: item.dof_lote?.dof_number || "",
                        furniture_dimensions: item.furniture_dimensions || "",
                        furniture_finish: item.furniture_finish || "",
                        // Dimensions
                        width: item.width,
                        height: item.height,
                        length: item.length
                    })),
                    company: {
                        name: dbCompany?.trade_name || "",
                        cnpj: dbCompany?.cnpj || "",
                        phone: (dbCompany?.metadata as unknown)?.phone || "",
                        website: (dbCompany?.metadata as unknown)?.website || "",
                        email: (dbCompany?.metadata as unknown)?.email || ""
                    },
                    template_id: "default",
                    logo_url: "" 
                };

                const { generateRemoteQuotePDF, downloadBlob } = await import('./WoodQuotationN8NService');
                
                // Call N8N with is_preview implicit (or explicit if needed, but payload suggests final)
                // Note: generateRemoteQuotePDF usually expects (payload). Verify signature if needed, but based on recent edits to SERVICE it likely mirrors preview.
                // Actually, I should verify the signature of generateRemoteQuotePDF. 
                // 1. Check Settings
                const settings = await getQuoteSettings(userCompany);
                
                let pdfBlob: Blob;

                if (settings.n8n_gen_final_quote) {
                    // Use N8N (Direct)
                    const { generateRemoteQuotePDF } = await import('./WoodQuotationN8NService');
                    pdfBlob = await generateRemoteQuotePDF(finalPayload, userCompany);
                } else {
                    // Use Local Generator
                    console.log('[WoodQuotationFormDialog] ?? Gerando PDF Final Localmente...');
                    pdfBlob = await generateWoodQuotationPDF({
                        number: docNumber,
                        created_at: new Date().toISOString(),
                        valid_until: quotationForm.valid_until,
                        customer_name: currentCustomer?.name || quotationForm.customer_name || "",
                        customer_phone: currentCustomer?.phone || quotationForm.customer_phone,
                        customer_email: currentCustomer?.email,
                        customer_address: currentCustomer ? `${currentCustomer.street_name || ''}, ${currentCustomer.number || ''}` : undefined,
                        customer_document: currentCustomer?.document,
                        company_cnpj: dbCompany?.cnpj || "",
                        company_name: dbCompany?.trade_name || (dbCompany as unknown)?.name || "",
                        company_tagline: (dbCompany?.metadata as unknown)?.tagline || "",
                        company_phone: (dbCompany?.metadata as unknown)?.phone || "",
                        company_website: (dbCompany?.metadata as unknown)?.website || "",
                        company_email: (dbCompany?.metadata as unknown)?.email || "",
                        total: total,
                        payment_terms: typeof quotationForm.payment_terms === 'string' ? quotationForm.payment_terms : '',
                        observations: quotationForm.notes,
                        quote_items: items.map(i => ({
                            product_name: i.productName,
                            quantity: i.quantity,
                            unit_price: i.price,
                            total_price: i.total,
                            unit: i.unit,
                            description: JSON.stringify({ essence: i.essence, caliber: i.caliber }),
                            dof_number: i.dof_lote?.dof_number
                        }))
                    }, 'open') as Blob;
                }
                
                // Upload PDF to Storage (ALWAYS)
                const date = new Date();
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                
                // Path: quotations/{company_id}/{customer_id}/{year}/{month}/{quote_number}.pdf
                const customerId = quotationForm.customer_id;
                const filePath = `${userCompany}/${customerId}/${year}/${month}/${docNumber}.pdf`;

                console.log('[WoodQuotationFormDialog] ?? Uploading PDF to:', filePath);

                const { data: uploadData, error: uploadError } = await supabase.storage
                    .from('quotations')
                    .upload(filePath, pdfBlob, {
                        contentType: 'application/pdf',
                        upsert: true
                    });

                if (uploadError) {
                    console.error('[WoodQuotationFormDialog] ? Error uploading PDF:', uploadError);
                    toast({
                        title: "Erro no Upload",
                        description: "Falha ao salvar o arquivo PDF no servidor, mas o registro foi criado.",
                        variant: "destructive"
                    });
                } else {
                    // Get Public URL
                    const { data: { publicUrl } } = supabase.storage
                        .from('quotations')
                        .getPublicUrl(filePath);

                    // Update Proposal with PDF URL
                    const { error: updatePdfError } = await supabase
                        .from(TABLES.ORCAMENTOS_PROPOSTAS)
                        .update({ pdf_url: publicUrl })
                        .eq('id', quoteId);

                    if (updatePdfError) {
                        console.error('[WoodQuotationFormDialog] ? Error updating PDF URL:', updatePdfError);
                    } else {
                        console.log('[WoodQuotationFormDialog] ? PDF URL updated:', publicUrl);
                    }
                }
                
                // downloadBlob(pdfBlob, `Orcamento_${docNumber}.pdf`);
                
                toast({ 
                    title: "PDF Gerado!", 
                    description: "O PDF foi gerado e salvo com sucesso.",
                    variant: "default"
                });

            } catch (error: unknown) {
                console.error("? Erro ao gerar PDF final:", error);
                toast({ 
                    title: "Erro no PDF", 
                    description: `Or�amento salvo, mas falha ao gerar o arquivo final: ${error.message || 'Erro desconhecido'}. Verifique as configura��es N8N.`, 
                    variant: "destructive" 
                });
            }
        }
      },
      onError: (error: unknown) => {
        toast({ title: "Erro ao criar or�amento", description: error.message, variant: "destructive" });
      }
  });



  const handleCreateQuotation = () => {
    const errors: unknown = {};
    if (!quotationForm.customer_id) errors.customer = true;
    if (items.length === 0) errors.items = true;
    if (!quotationForm.payment_terms) errors.paymentTerms = true;

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      setShowValidation(true);
      toast({ title: "Preencha os campos obrigat�rios", variant: "destructive" });
      return;
    }

    createQuoteMutation.mutate('pending');
  };

  // NEW: Save Draft Function
  const handleSaveDraft = () => {
      if (!quotationForm.customer_id) {
          toast({ title: "Selecione um cliente para salvar rascunho", variant: "destructive" });
          return;
      }
      createQuoteMutation.mutate('draft');
  };
  
  // Handlers for DOF
  const handleEditDof = (index: number) => {
      setEditingItemIndex(index);
      setTempItemForDof(items[index]);
      setDofSelectorOpen(true);
  };

  const handleDofSelect = (allocations: unknown[]) => { // TODO: Define DofAllocation type properly or import it if compatible
    if (editingItemIndex !== null && tempItemForDof && allocations.length > 0) {
        const lote = allocations[0].lote || allocations[0]; // Handle if allocation wrapper or direct lote
        const newItems = [...items];
        newItems[editingItemIndex] = {
            ...newItems[editingItemIndex],
            dof_lote_id: lote.id,
            dof_lote: lote
        };
        setItems(newItems);
        setDofSelectorOpen(false);
        setEditingItemIndex(null);
        setTempItemForDof(null);
    }
  };

  // Wizard State


  const nextStep = () => {
    let isValid = true;
    const errors: unknown = {};

    if (currentStep === 1) {
        if (!quotationForm.customer_id) errors.customer = true;
        
        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            isValid = false;
            toast({ title: "Selecione um cliente para continuar", variant: "destructive" });
        }
    } else if (currentStep === 2) {
        if (items.length === 0) {
            isValid = false;
            toast({ title: "Adicione pelo menos um item", variant: "destructive" });
        }
    }

    if (isValid) {
        const next = Math.min(currentStep + 1, totalSteps);
        setCurrentStep(next);
        setValidationErrors({});
        
        // Auto-trigger preview when moving to preview step
        if (next === 4 && !previewUrl && !isLoadingPreview) {
            handlePreviewPDF();
        }
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };





  // Render Step Indicator - COMPACT VERSION for Header
  const renderStepIndicator = () => (
      <div className="flex items-center gap-2">
           {/* Steps as small dots/text */}
           <div className="flex items-center gap-1">
                {[1, 2, 3, 4].map((step) => {
                    const isActive = currentStep === step;
                    const isCompleted = currentStep > step;
                    return (
                        <div 
                            key={step} 
                            className={cn(
                                "w-2 h-2 rounded-full transition-all duration-300",
                                isActive ? "bg-primary w-4" : isCompleted ? "bg-primary/60" : "bg-muted-foreground/30"
                            )}
                            title={`Etapa ${step}`}
                        />
                    );
                })}
           </div>
           {/* Text Label */}
           <span className="text-xs font-medium text-muted-foreground ml-2">
                Etapa {currentStep} de {totalSteps}: {
                    currentStep === 1 ? 'Cliente' :
                    currentStep === 2 ? 'Itens' :
                    currentStep === 3 ? 'Pagamento' : 'Revis�o'
                }
           </span>
      </div>
  );

  const renderStep1_Customer = () => (
    <div className="h-full">
        <WoodQuotationCustomerStep 
            selectedCustomerId={selectedCustomerId}
            onSelectCustomer={handleSelectCustomer}
            userCompany={userCompany}
        />
    </div>
  );


  /* New Layout Implementation */
  const renderStep2_Items = () => {
    // Legacy pagination slicing removed - using allLoadedProducts directly from infinite query
    const visibleProducts = allLoadedProducts;
    
    return (
    <div className="flex flex-col h-full w-full overflow-hidden">
    <div className="flex-1 min-h-0 flex flex-col gap-4 overflow-hidden">
        


        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 flex-1 overflow-hidden min-h-0">
            
            {/* LEFT COLUMN (5/12): Tabs Container */}
            <div className="md:col-span-5 flex flex-col h-full border rounded-lg bg-background shadow-sm overflow-hidden">
                 <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col h-full">
                     {/* No Visible Tabs List - Controlled via Internal Buttons */}
                     <div className="hidden">
                        <TabsList>
                            <TabsTrigger value="catalog">Cat�logo</TabsTrigger>
                            <TabsTrigger value="manual">Manual</TabsTrigger>
                        </TabsList>
                     </div>

                     {/* TAB 1: CATALOG (Original Search Logic) */}
                     <TabsContent value="catalog" className="flex-1 flex flex-col min-h-0 m-0 p-0 data-[state=inactive]:hidden">
                         {/* Global Product Search Header */}
                          <div className="flex items-center justify-between py-2 px-4 border-b bg-muted/40 shadow-sm h-10">
                              <h3 className="font-bold flex items-center gap-2 text-sm text-muted-foreground">
                                  <Package className="h-4 w-4" /> 
                                  Cat�logo
                              </h3>
                              <div className="flex items-center gap-2">
                                  {enableCustomItems && (
                                  <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      className="h-6 text-xs text-muted-foreground hover:text-primary rounded-md px-2 hover:bg-muted"
                                      onClick={() => setActiveTab('manual')}
                                  >
                                      <BoxIcon className="mr-1.5 h-3.5 w-3.5" />
                                      Item Personalizado
                                  </Button>
                                  )}

                                  {/* Pagination Controls Removed - Infinite Scroll Active */}
                              </div>
                          </div>
                             
                             {/* Search & Filters Area */}
                             <div className="p-3 space-y-3 bg-background border-b shadow-[0_2px_4px_-2px_rgba(0,0,0,0.05)] relative z-0">
                                <div className="flex gap-2 items-center">
                                    <div className="relative flex-1">
                                        <Search className="absolute left-2 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                                        <Input 
                                            className="h-9 pl-8 bg-muted/30 focus-visible:bg-background transition-all font-medium text-xs"
                                            placeholder="Digite o nome do produto..." 
                                            value={productSearchFilters.name}
                                            onChange={e => setProductSearchFilters(prev => ({ ...prev, name: e.target.value }))}
                                            autoFocus
                                        />
                                    </div>
                                    
                                    <Button 
                                        variant={showAdvancedFilters ? "secondary" : "outline"} 
                                        size="icon" 
                                        className="h-9 w-9 shrink-0"
                                        onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                                        title="Filtros Avan�ados"
                                    >
                                        <Filter className="h-4 w-4" />
                                    </Button>

                                    <Button 
                                        variant="default" 
                                        size="icon" 
                                        className="h-9 w-9 shrink-0"
                                        onClick={() => {}} // Live search, button is visual reinforcement or force focus
                                        title="Buscar"
                                    >
                                        <Search className="h-4 w-4" />
                                    </Button>
                                    
                                    {(productSearchFilters.name || productSearchFilters.sku || productSearchFilters.category_essence) && (
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                                            onClick={() => setProductSearchFilters({ name: '', sku: '', category_essence: '', dof: '' })}
                                            title="Limpar Filtros"
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
    
                                {showAdvancedFilters && (
                                    <div className="flex gap-2 animate-in slide-in-from-top-2 fade-in duration-200">
                                        <div className="w-[120px] space-y-0.5">
                                            {/* <Label className="text-[9px] uppercase text-muted-foreground font-bold">SKU</Label> */}
                                            <Input 
                                                className="h-8 font-mono text-[10px]"
                                                placeholder="Filtrar SKU..."
                                                value={productSearchFilters.sku}
                                                onChange={e => setProductSearchFilters(prev => ({ ...prev, sku: e.target.value }))}
                                            />
                                        </div>
                                        <div className="flex-1 space-y-0.5">
                                            {/* <Label className="text-[9px] uppercase text-muted-foreground font-bold">Categoria</Label> */}
                                            <Select 
                                                value={productSearchFilters.category_essence} 
                                                onValueChange={(val) => setProductSearchFilters(prev => ({ ...prev, category_essence: val === 'all' ? '' : val }))}
                                            >
                                                <SelectTrigger className="h-8 text-[10px] w-full">
                                                    <SelectValue placeholder="Todas as Categorias" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="all" className="text-[10px]">Todas</SelectItem>
                                                    {categories.map((cat: string) => (
                                                        <SelectItem key={cat} value={cat} className="text-[10px]">{cat}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                )}

                             </div>

                         
                         {/* Product List */}
                         <div className="flex-1 overflow-y-auto p-1.5 bg-background/50 dark:bg-muted/5 space-y-1.5 custom-scrollbar"
                              onScroll={(e) => {
                                  const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
                                  if (scrollHeight - scrollTop <= clientHeight * 1.5) {
                                      if (hasNextPage && !isFetchingNextPage) {
                                          fetchNextPage();
                                      }
                                  }
                              }}
                         >
                             {isLoadingProducts && visibleProducts.length === 0 ? (
                                 <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
                                     <Loader2 className="h-6 w-6 animate-spin" />
                                     <span className="text-xs">Carregando cat�logo...</span>
                                 </div>
                             ) : visibleProducts.length === 0 ? (
                                 <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
                                     <Package className="h-8 w-8 opacity-20" />
                                     <span className="text-xs">Nenhum produto encontrado.</span>
                                     <Button variant="link" size="sm" onClick={() => setProductSearchFilters({name: '', sku: '', category_essence: '', dof: ''})} className="text-xs h-auto p-0 text-primary">
                                         Limpar filtros
                                     </Button>
                                 </div>
                             ) : (
                                 <>
                                    {visibleProducts.map((product) => {
                                     const isSelected = selectedProductId === product.id;
                                     const isAdded = items.some(i => i.productId === product.id);
                                     
                                     return (
                                         <div 
                                             key={product.id}
                                             onClick={() => handleProductSelect(product)}
                                             className={cn(
                                                 "group flex items-stretch border rounded-[4px] cursor-pointer transition-all hover:shadow-sm relative overflow-hidden bg-background",
                                                 isSelected 
                                                     ? "border-primary ring-1 ring-primary/20 bg-primary/5 shadow-sm" 
                                                     : "border-border/60 hover:border-primary/40 hover:bg-muted/30"
                                             )}
                                         >
                                            {isSelected && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />}
                                            
                                             <div className="flex-1 min-w-0 p-2 flex flex-col justify-center pl-3">
                                                <div className="flex items-center justify-between gap-2 mb-1">
                                                    <span className={cn("font-bold text-xs truncate leading-none text-foreground", isSelected && "text-primary", isAdded && "text-green-700 dark:text-green-400")}>
                                                        {product.name}
                                                    </span>
                                                    {getFieldVisible('category') && product.type && (
                                                        <span className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground bg-muted dark:bg-muted/50 px-1.5 py-0.5 rounded-[2px] border border-border/50 flex-shrink-0">
                                                            {product.type}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                                                    {getFieldVisible('current_quantity') && (
                                                        <>
                                                        {product.stockQuantity > 0 ? (
                                                            <span className="text-green-600 font-medium font-mono flex items-center justify-between min-w-[80px]">
                                                                <BoxIcon className="h-3 w-3 flex-shrink-0" /> 
                                                                <span className="flex items-center">
                                                                        {formatQuantity(product.stockQuantity || 0, product.unit)} 
                                                                    {getFieldVisible('unit_of_measure') && <span className="ml-1 text-[9px] uppercase">{product.unit || 'un'}</span>}
                                                                </span>
                                                            </span>
                                                        ) : (
                                                            <span className="text-red-500 font-medium font-mono text-[9px] min-w-[80px] text-right flex items-center justify-end gap-1">
                                                                <BoxIcon className="h-3 w-3 opacity-50" /> Sem Estoque
                                                            </span>
                                                        )}
                                                        <span className="w-px h-3 bg-border"></span>
                                                        </>
                                                    )}
                                                    
                                                    {getFieldVisible('sku') && (
                                                        <span className="font-mono opacity-80">{product.sku || '-'}</span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex flex-col justify-center items-end px-3 bg-muted/10 border-l border-dashed border-border/60 min-w-[100px]">
                                                {getFieldVisible('sellPrice') && (
                                                    <div className="text-xs font-bold text-primary whitespace-nowrap font-mono text-right w-full">
                                                        R$ {(product.price || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </div>
                                                )}
                                                {isAdded && (
                                                     <Badge variant="secondary" className="mt-1 h-4 px-1 text-[9px] bg-green-100 text-green-700 pointer-events-none">
                                                         Item Add
                                                     </Badge>
                                                )}
                                            </div>
                                         </div>
                                     );
                                 })}
                                 
                                 {/* Loading Indicator for Infinite Scroll */}
                                 {isFetchingNextPage && (
                                     <div className="py-4 flex justify-center w-full">
                                         <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                                     </div>
                                 )}
                                </>
                             )}
                         </div>
                     </TabsContent>

                     {/* TAB 2: MANUAL FORM (New Location) */}
                     <TabsContent value="manual" className="flex-1 flex flex-col min-h-0 m-0 p-0 overflow-y-auto data-[state=inactive]:hidden">
                                                  
                        {/* Standardized Header for Manual Tab */}
                        <div className="flex items-center justify-between py-2 px-4 border-b bg-muted/40 shadow-sm h-10">
                              <h3 className="font-bold flex items-center gap-2 text-sm text-muted-foreground">
                                  <BoxIcon className="h-4 w-4" /> 
                                  Item Personalizado
                              </h3>
                              <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="h-6 text-xs text-muted-foreground hover:text-primary rounded-md px-2 hover:bg-muted"
                                  onClick={() => setActiveTab('catalog')}
                              >
                                  <ChevronLeft className="mr-1 h-3.5 w-3.5" />
                                  Voltar
                              </Button>
                        </div>

                        <div className="p-4 space-y-4">
                            {/* Deleted old header block */}
                            

                            
                            <div className="space-y-3">
                                <div className="space-y-1">
                                    <Label className="text-xs font-bold text-muted-foreground uppercase">Nome do Produto *</Label>
                                    <Input 
                                        className="h-8 text-xs font-medium bg-amber-50/50 border-amber-200 focus-visible:ring-amber-500"
                                        placeholder="Digite o nome do produto..."
                                        value={currentItem.productName}
                                        onChange={(e) => {
                                             setCurrentItem(prev => ({ ...prev, productName: e.target.value, is_custom_manual: true }));
                                        }}
                                        autoFocus
                                    />
                                </div>

                                <div className="space-y-1">
                                   <Label className="text-xs font-bold text-muted-foreground uppercase">Categoria</Label>
                                     <Input 
                                         className="h-8 text-xs bg-background"
                                         placeholder="Ex: Madeira, Ferragem..."
                                         value={currentItem.categoryName || ""}
                                         onChange={(e) => setCurrentItem(prev => ({ ...prev, categoryName: e.target.value }))}
                                     />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                   <div className="space-y-1">
                                       <Label className="text-xs font-bold text-muted-foreground uppercase">Pre�o Unit. *</Label>
                                       <div className="relative">
                                           <span className="absolute left-2 top-1.5 text-xs font-bold text-muted-foreground">R$</span>
                                            <Input 
                                                type="number"
                                                className="h-8 pl-7 text-xs font-bold"
                                                value={currentItem.price}
                                                onChange={(e) => {
                                                     const price = parseFloat(e.target.value) || 0;
                                                     setCurrentItem(prev => ({ ...prev, price, total: price * prev.quantity }))
                                                }}
                                            />
                                       </div>
                                   </div>
                                   <div className="space-y-1">
                                       <Label className="text-xs font-bold text-muted-foreground uppercase">Unidade</Label>
                                        <Select 
                                            value={currentItem.unit} 
                                            onValueChange={(val) => setCurrentItem(prev => ({ ...prev, unit: val }))}
                                        >
                                            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="un">Unidade</SelectItem>
                                                <SelectItem value="cj">Conjunto</SelectItem>
                                                <SelectItem value="m">Metro</SelectItem>
                                                <SelectItem value="m2">m�</SelectItem>
                                                <SelectItem value="m3">m�</SelectItem>
                                                <SelectItem value="kg">Kg</SelectItem>
                                                <SelectItem value="lt">Litro</SelectItem>
                                            </SelectContent>
                                        </Select>
                                   </div>
                                </div>

                                <div className="space-y-1">
                                    <Label className="text-xs font-bold text-muted-foreground uppercase">Detalhes / Descri��o</Label>
                                    <Input 
                                        className="h-8 text-xs"
                                        placeholder="Cor, marca, modelo, etc..."
                                        value={currentItem.description_manual || ""}
                                        onChange={(e) => setCurrentItem(prev => ({ ...prev, description_manual: e.target.value }))}
                                    />
                                </div>
                                
                                <div className="py-2">
                                    <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800 rounded-md p-3">
                                        <div className="flex items-center gap-2 mb-2">
                                            <div className="h-1.5 w-1.5 rounded-full bg-blue-500"></div>
                                            <span className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">Opcionais de M�veis</span>
                                        </div>
                                        <div className="grid grid-cols-1 gap-2">
                                            {/* Wood Properties Optional */}
                                            <div className="grid grid-cols-2 gap-2">
                                                <Input 
                                                    className="h-7 text-[10px] bg-background" 
                                                    placeholder="Ess�ncia (Opcional)" 
                                                    value={currentItem.essence || ""}
                                                    onChange={(e) => setCurrentItem(prev => ({ ...prev, essence: e.target.value }))}
                                                />
                                                <Input 
                                                    className="h-7 text-[10px] bg-background" 
                                                    placeholder="Calibre (Opcional)" 
                                                    value={currentItem.caliber || ""}
                                                    onChange={(e) => setCurrentItem(prev => ({ ...prev, caliber: e.target.value }))}
                                                />
                                            </div>

                                            {/* Dimensions Optional */}
                                            <div className="grid grid-cols-3 gap-1">
                                                <Input 
                                                    className="h-7 text-[10px] bg-background" 
                                                    placeholder="Larg (cm)" 
                                                    type="number"
                                                    value={currentItem.width || ""}
                                                    onChange={(e) => setCurrentItem(prev => ({ ...prev, width: parseFloat(e.target.value) || 0 }))}
                                                />
                                                <Input 
                                                    className="h-7 text-[10px] bg-background" 
                                                    placeholder="Esp (cm)" 
                                                    type="number"
                                                    value={currentItem.height || ""}
                                                    onChange={(e) => setCurrentItem(prev => ({ ...prev, height: parseFloat(e.target.value) || 0 }))}
                                                />
                                                <Input 
                                                    className="h-7 text-[10px] bg-background" 
                                                    placeholder="Comp (m)" 
                                                    type="number"
                                                    value={currentItem.length || ""}
                                                    onChange={(e) => setCurrentItem(prev => ({ ...prev, length: parseFloat(e.target.value) || 0 }))}
                                                />
                                            </div>

                                            <Input 
                                                className="h-7 text-[10px] bg-background" 
                                                placeholder="Medidas (AxLxP)" 
                                                value={currentItem.furniture_dimensions || ""}
                                                onChange={(e) => setCurrentItem(prev => ({ ...prev, furniture_dimensions: e.target.value }))}
                                            />
                                            <Input 
                                                className="h-7 text-[10px] bg-background" 
                                                placeholder="Acabamento" 
                                                value={currentItem.furniture_finish || ""}
                                                onChange={(e) => setCurrentItem(prev => ({ ...prev, furniture_finish: e.target.value }))}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                     </TabsContent>

                     {/* TAB 3: CART (Cart List Logic - Movida da Direita) */}

                 </Tabs>
            </div>

            {/* RIGHT COLUMN (7/12): Staging Area (Preview & Add) - Fixed Split Layout */}
            <div className="md:col-span-7 flex flex-col h-full bg-muted/10 rounded-lg border ml-1 overflow-hidden">
                
                {/* TOP PANEL: Add Item / Review (Dynamic Stability) */}
                <div className={cn(
                    "flex flex-col shrink-0 border-b bg-background/50 transition-all duration-300 ease-in-out",
                    (isProductDetailsOpen && (selectedProductId || currentItem.is_custom_manual)) ? "h-auto max-h-[75%] overflow-y-auto" : "h-[100px]"
                )}>
                    {/* Header */}
                    <div className="py-2 px-4 border-b bg-muted/40 flex justify-between items-center h-10 shadow-sm shrink-0">
                    <h3 className="font-bold flex items-center gap-2 text-sm text-muted-foreground">
                        <List className="h-4 w-4" /> 
                        {activeTab === 'manual' || currentItem.is_custom_manual ? "Revis�o do Item Manual" : "Adicionar Item ao Or�amento"}
                    </h3>
                    {(selectedProductId || currentItem.is_custom_manual) && (
                         <Button 
                             variant="outline" 
                             size="sm" 
                             onClick={() => { 
                                 setSelectedProductId(""); 
                                 setIsProductDetailsOpen(true);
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
                                    furniture_finish: "",
                                    furniture_dimensions: "",
                                    is_custom_manual: false,
                                    description_manual: ""
                                });
                                 // Force reset manual tab if active
                                 if(activeTab === 'manual') {
                                     setActiveTab('catalog');
                                 }
                             }}
                             className="h-6 text-xs bg-muted/50 hover:bg-muted text-muted-foreground border-transparent hover:border-border/50 rounded-md px-3"
                         >
                             Limpar Sele��o
                         </Button>
                    )}
                </div>

                {/* Main Content: Item Preview */}
                {/* Main Content: Item Preview */}
                    {(!selectedProductId && !currentItem.productName) ? (
                        <div className="flex flex-col items-center justify-center flex-1 gap-1.5 text-muted-foreground/40 py-2">
                            <Package className="h-6 w-6 stroke-[1.5]" />
                            <p className="font-bold text-[10px] uppercase tracking-widest">Aguardando Sele��o</p>
                        </div>
                    ) : (
                         <div className="w-full space-y-2 animate-in fade-in duration-300">
                            {/* Compact Expandable Row Design */}
                            <div className="w-full bg-background overflow-hidden transition-all duration-300">
                                
                                {/* 1. Main Interactive Row (Always Visible) */}
                                <div className="flex items-center gap-2 p-2 pr-2">
                                    
                                    {/* Expand Toggle */}
                                    <Button 
                                        variant="ghost" size="icon" 
                                        className="h-8 w-8 rounded-full shrink-0 text-muted-foreground hover:bg-muted"
                                        onClick={() => setIsProductDetailsOpen(!isProductDetailsOpen)}
                                    >
                                        {isProductDetailsOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                    </Button>

                                    {/* Product Name & Code */}
                                    <div 
                                        className="flex-1 min-w-0 cursor-pointer select-none"
                                        onClick={() => setIsProductDetailsOpen(!isProductDetailsOpen)}
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-sm text-foreground truncate">
                                                {currentItem.productName || "Sem Nome"}
                                            </span>
                                            {currentItem.is_custom_manual && (
                                                <Badge variant="outline" className="text-[10px] h-4 px-1 bg-amber-50 text-amber-700 border-amber-200">Manual</Badge>
                                            )}
                                        </div>
                                        {(!isProductDetailsOpen && currentItem.unit) && (
                                             <div className="text-[10px] text-muted-foreground truncate flex gap-2">
                                                <span>{currentItem.code}</span>
                                                <span>�</span>
                                                <span className="font-bold text-foreground/80">{formatQuantity(currentItem.quantity, currentItem.unit)} {currentItem.unit || 'un'}</span>
                                                <span>�</span>
                                                <span>{formatCurrency(currentItem.price)}</span>
                                             </div>
                                        )}
                                    </div>

                                    {/* Spacer to push actions to right */}
                                    <div className="w-2" />

                                    {/* Quick Actions (Inline) */}
                                    <div className="flex items-center gap-2 bg-muted/30 rounded-lg p-1 border border-transparent hover:border-border/50 transition-colors">
                                        
                                        {/* Planing Switch (Wood Only) - Inline */}
                                        {(!currentItem.is_custom_manual && (currentItem.essence || currentItem.categoryName?.toLowerCase().includes('madeira'))) && (
                                            <div className="flex items-center gap-1.5 px-2 border-r border-border/50 h-5 my-auto">
                                                <Switch 
                                                    checked={currentItem.isPlaned}
                                                    onCheckedChange={togglePlaning}
                                                    className="scale-75"
                                                />
                                                <span className="text-[10px] font-bold text-muted-foreground w-[60px]">
                                                    {currentItem.isPlaned ? "Aparelhado" : "Bruto"}
                                                </span>
                                            </div>
                                        )}

                                        {/* Quantity */}
                                        <div className="flex items-center bg-background rounded-md border h-8 shadow-sm">
                                            <Input 
                                                className="w-12 h-full border-0 bg-transparent text-center font-bold text-sm p-0 focus-visible:ring-0 [&::-webkit-inner-spin-button]:hidden"
                                                value={currentItem.quantity}
                                                onChange={(e) => handleQuantityChange(parseFloat(e.target.value) || 1)}
                                            />
                                            <span className="text-[10px] text-muted-foreground font-medium pr-2 border-l pl-1 h-4 flex items-center">
                                                {currentItem.unit || 'un'}
                                            </span>
                                        </div>

                                        {/* Total (Small) */}
                                        <div className="text-right min-w-[70px] hidden sm:block">
                                            <div className="text-[10px] text-muted-foreground leading-none">Total</div>
                                            <div className="font-bold text-sm text-primary leading-tight">
                                                {currentItem.total.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                            </div>
                                        </div>

                                        {/* Add Button (Plus Only) */}
                                        <Button 
                                            size="icon" 
                                            className="h-8 w-8 rounded-lg shadow-sm bg-primary hover:bg-primary/90 text-white shrink-0"
                                            disabled={!currentItem.productName || currentItem.price <= 0 || isItemsReadOnly}
                                            onClick={() => {
                                                addItem();
                                                toast({ title: "Item adicionado!", className: "bg-green-500 text-white border-none h-12" });
                                            }}
                                        >
                                            <Plus className="h-5 w-5" />
                                        </Button>
                                    </div>
                                </div>

                                {/* 2. Expanded Details Section (Collapsible) */}
                                {isProductDetailsOpen && (
                                    <div className="bg-muted/10 border-t border-dashed p-2 space-y-2 animate-in slide-in-from-top-1 rounded-b-md">
                                        
                                        {/* Header Tags - Compact */}
                                        <div className="flex flex-wrap gap-1.5 items-center pb-1.5 border-b border-border/50">
                                            <Badge variant="secondary" className="h-4 text-[9px] font-mono tracking-wide px-1.5">{currentItem.code || "SKU N/A"}</Badge>
                                            
                                            {currentItem.categoryName && (
                                                <Badge variant="outline" className="bg-background h-4 text-[9px] gap-1 px-1.5">
                                                    <BoxIcon className="h-2.5 w-2.5 opacity-50" />
                                                    {currentItem.categoryName}
                                                </Badge>
                                            )}

                                            <div className="flex items-center gap-1 ml-auto">
                                                <Badge variant="outline" className="bg-background h-4 text-[9px] text-muted-foreground border-dashed px-1.5">
                                                    {currentItem.unit}
                                                </Badge>
                                                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 h-4 text-[9px] font-bold px-1.5">
                                                    R$ {currentItem.price.toFixed(2)}
                                                </Badge>
                                            </div>
                                        </div>

                                        {/* Content Grid - Compact */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                            
                                            {/* Column 1: Attributes & Details */}
                                            <div className="space-y-1.5">
                                                 <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                                                    <Info className="h-2.5 w-2.5" /> Especifica��es
                                                 </div>

                                                 {/* Manual Description */}
                                                 {currentItem.is_custom_manual && (
                                                    <div className="p-2 bg-background border rounded-md text-[10px] italic text-muted-foreground leading-tight">
                                                        {currentItem.description_manual || "Sem descri��o."}
                                                    </div>
                                                 )}

                                                 {/* Wood Attributes */}
                                                 {(!currentItem.is_custom_manual && (currentItem.essence || currentItem.categoryName?.toLowerCase().includes('madeira'))) && (
                                                    <div className="grid grid-cols-2 gap-1.5">
                                                        <div className="bg-background p-1.5 rounded border space-y-0.5">
                                                            <span className="text-[9px] text-muted-foreground block uppercase">Ess�ncia</span>
                                                            <span className="text-[10px] font-medium block truncate" title={currentItem.essence}>{currentItem.essence || "-"}</span>
                                                        </div>
                                                        <div className="bg-background p-1.5 rounded border space-y-0.5">
                                                            <span className="text-[9px] text-muted-foreground block uppercase">Calibre</span>
                                                            <span className="text-[10px] font-medium block truncate" title={currentItem.caliber}>{currentItem.caliber || "-"}</span>
                                                        </div>
                                                        {(currentItem.width || 0) > 0 && (
                                                            <div className="bg-background p-1.5 rounded border space-y-0.5">
                                                                <span className="text-[9px] text-muted-foreground block uppercase">Largura</span>
                                                                <span className="text-[10px] font-medium block truncate">{currentItem.width} cm</span>
                                                            </div>
                                                        )}
                                                        {(currentItem.height || 0) > 0 && (
                                                            <div className="bg-background p-1.5 rounded border space-y-0.5">
                                                                <span className="text-[9px] text-muted-foreground block uppercase">Espessura</span>
                                                                <span className="text-[10px] font-medium block truncate">{currentItem.height} cm</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                 )}

                                                 {/* Furniture Attributes */}
                                                 {(!currentItem.is_custom_manual && !currentItem.essence && !currentItem.categoryName?.toLowerCase().includes('madeira')) && (
                                                    <div className="space-y-1.5">
                                                        {(currentItem.furniture_dimensions || currentItem.width || currentItem.height || currentItem.length) && (
                                                            <div className="bg-background p-1.5 rounded border flex items-center justify-between">
                                                                <span className="text-[9px] text-muted-foreground uppercase flex items-center gap-1"><Ruler className="h-2.5 w-2.5"/> Dimens�es</span>
                                                                <span className="text-[10px] font-medium">
                                                                    {currentItem.furniture_dimensions || `${currentItem.width || '?'}x${currentItem.height || '?'}x${currentItem.length || '?'}`}
                                                                </span>
                                                            </div>
                                                        )}
                                                        {currentItem.furniture_finish && (
                                                            <div className="bg-background p-1.5 rounded border flex items-center justify-between">
                                                                <span className="text-[9px] text-muted-foreground uppercase flex items-center gap-1"><Palette className="h-2.5 w-2.5"/> Acabamento</span>
                                                                <span className="text-[10px] font-medium">{currentItem.furniture_finish}</span>
                                                            </div>
                                                        )}
                                                         {currentItem.furniture_accessories && (
                                                            <div className="bg-background p-1.5 rounded border space-y-0.5">
                                                                <span className="text-[9px] text-muted-foreground block uppercase text-left">Acess�rios</span>
                                                                <span className="text-[10px] font-medium block text-left truncate">{currentItem.furniture_accessories}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                 )}
                                            </div>

                                            {/* Column 2: Configuration */}
                                            <div className="space-y-1.5">
                                                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                                                    <Edit2 className="h-2.5 w-2.5" /> Configura��o
                                                 </div>

                                                <div className="bg-background rounded-md border p-2 space-y-2 h-full flex flex-col justify-center">
                                                    
                                                    {/* Wood Config */}
                                                     {(!currentItem.is_custom_manual && (currentItem.essence || currentItem.categoryName?.toLowerCase().includes('madeira'))) ? (
                                                        <>  
                                                            {/* Length Selection - Side by Side with Stock Badge */}
                                                            <div className="space-y-1">
                                                                <div className="flex justify-between items-center">
                                                                    <Label className="text-[9px] uppercase font-bold text-muted-foreground">Comprimento</Label>
                                                                    {stockByLength.length > 0 && <Badge variant="secondary" className="text-[8px] h-3.5 px-1">Estoque OK</Badge>}
                                                                </div>
                                                                {stockByLength.length > 0 ? (
                                                                     <Select 
                                                                        value={currentItem.selectedLength?.toString() || ""} 
                                                                        onValueChange={handleLengthChange}
                                                                    >
                                                                        <SelectTrigger className="h-7 text-[10px] w-full">
                                                                            <SelectValue placeholder="Selecione..." />
                                                                        </SelectTrigger>
                                                                        <SelectContent>
                                                                            {stockByLength.map((s) => (
                                                                                <SelectItem key={s.length} value={s.length.toString()} className="text-[10px]">
                                                                                    {s.length.toFixed(2)}m ({s.quantity})
                                                                                </SelectItem>
                                                                            ))}
                                                                        </SelectContent>
                                                                     </Select>
                                                                ) : (
                                                                    <div className="relative">
                                                                        <Input 
                                                                            type="number" 
                                                                            className="h-7 text-[10px] bg-muted/50 text-muted-foreground"
                                                                            placeholder="-"
                                                                            value={currentItem.requestedLength || ""}
                                                                            disabled={true}
                                                                        />
                                                                        <span className="absolute right-2 top-1.5 text-[9px] text-muted-foreground italic">
                                                                            Sem Estoque
                                                                        </span>
                                                                    </div>
                                                                )}
                                                            </div>

                                                            {/* Volume - Inline Row */}
                                                            <div className="flex items-center justify-end pt-1.5 border-t border-dashed gap-2">
                                                                {/* Volume */}
                                                                {currentItem.selectedLength && (
                                                                    <div className="flex items-center gap-1.5 bg-muted/30 px-2 py-0.5 rounded border border-dashed">
                                                                        <span className="text-[9px] font-medium text-muted-foreground">Vol.</span>
                                                                        <span className="text-[10px] font-mono font-bold">
                                                                            {calculateWoodVolume({
                                                                                unitOfMeasure: currentItem.unit || 'un',
                                                                                woodCaliber: currentItem.caliber,
                                                                                woodLength: currentItem.selectedLength,
                                                                                quantity: currentItem.quantity,
                                                                                width: typeof currentItem.width === 'string' ? parseFloat(currentItem.width) : currentItem.width || 0,
                                                                                height: typeof currentItem.height === 'string' ? parseFloat(currentItem.height) : currentItem.height || 0
                                                                            }).toFixed(3)} m�
                                                                        </span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </>
                                                     ) : (
                                                        /* Furniture/Other Config */
                                                        <div className="flex items-center justify-center gap-2 py-1 opacity-60">
                                                            <Check className="h-4 w-4 text-primary/50" />
                                                            <span className="text-[10px] text-muted-foreground">Item pronto</span>
                                                        </div>
                                                     )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                        </div>
                    )}


                </div>

                {/* 2. Added Items List (Remaining Space) */}
                <div className="flex-1 overflow-hidden flex flex-col min-h-0 bg-background relative transition-all duration-300">
                    <div className="py-2 px-3 border-b bg-muted/20 flex justify-between items-center h-8 flex-shrink-0">
                        <h3 className="font-semibold text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                             <List className="h-3 w-3" /> Itens do Or�amento ({items.length})
                        </h3>
                    </div>
                    <div className="flex-1 overflow-y-auto p-0">
                        {items.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center p-4 text-center text-muted-foreground/60 text-xs text-[10px]">
                                <Package className="h-6 w-6 mb-1 opacity-20" />
                                <p>Sem itens adicionados.</p>
                            </div>
                        ) : (
                            <div className="divide-y relative">
                                {items.map((item, idx) => (
                                    <div key={idx} className="p-2 hover:bg-muted/10 flex gap-3 group relative items-center">
                                         <div className="mt-0 h-5 w-5 flex items-center justify-center bg-muted/30 rounded text-[10px] font-mono text-muted-foreground flex-shrink-0">
                                            {idx + 1}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="font-medium text-xs truncate text-[11px]" title={item.productName}>{item.productName}</div>
                                            <div className="text-[10px] text-muted-foreground flex gap-2 mt-0.5">
                                                <span className="font-mono bg-muted/50 px-1 rounded">{formatQuantity(item.quantity, item.unit)} {item.unit || 'un'}</span>
                                                <span>x R$ {item.price.toFixed(2)}</span>
                                            </div>
                                        </div>
                                        <div className="text-right flex items-center gap-4 pr-3">
                                            <div className="font-bold text-sm text-primary">R$ {item.total.toFixed(2)}</div>
                                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                {!isItemsReadOnly && (
                                                    <>
                                                        <Button 
                                                            variant="ghost" size="icon" className="h-6 w-6 text-blue-600"
                                                            onClick={(e) => { 
                                                                e.stopPropagation(); 
                                                                setCurrentItem(item);
                                                                if (item.is_custom_manual) { setActiveTab('manual'); setSelectedProductId(''); } 
                                                                else { setActiveTab('catalog'); if (item.productId) setSelectedProductId(item.productId); }
                                                                removeItem(idx);
                                                                toast({ title: "Editando item..." });
                                                            }}
                                                        >
                                                            <Edit2 className="h-3 w-3" />
                                                        </Button>
                                                        <Button 
                                                            variant="ghost" 
                                                            size="icon" 
                                                            className="h-6 w-6 text-red-600"
                                                            onClick={(e) => { e.stopPropagation(); removeItem(idx); }}
                                                        >
                                                            <Trash2 className="h-3 w-3" />
                                                        </Button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                
                    {/* Compact Footer Summary */}
                    {items.length > 0 && (
                        <div className="p-2 border-t bg-muted/10 flex-shrink-0">
                            <div className="flex justify-between items-center text-sm font-bold">
                                <span>Total Geral</span>
                                <span className="text-lg text-primary">R$ {items.reduce((acc, item) => acc + item.total, 0).toFixed(2)}</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            </div>
        </div>
    </div>
    );
  };

  const renderStep3_Finalize = () => (
    <div className="space-y-6 py-4 h-full overflow-y-auto pr-2
        [&::-webkit-scrollbar]:w-1.5 
        [&::-webkit-scrollbar-track]:bg-transparent 
        [&::-webkit-scrollbar-thumb]:bg-muted-foreground/10 
        [&::-webkit-scrollbar-thumb]:rounded-full 
        hover:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/20
        transition-colors">
        <div className="grid grid-cols-2 gap-6">
            <div className="space-y-4">
                <h3 className="font-semibold flex items-center text-lg">
                    <Info className="h-5 w-5 mr-2 text-primary" /> Detalhes do Pagamento
                </h3>
                <div className="space-y-2">
                    <Label className={showValidation && validationErrors.paymentTerms ? "text-destructive" : ""}>Condi��es de Pagamento *</Label>
                    <PaymentTermsSelect
                        value={quotationForm.payment_terms}
                        onValueChange={(value) => {
                            setQuotationForm({ ...quotationForm, payment_terms: value });
                            setValidationErrors({ ...validationErrors, paymentTerms: false });
                        }}
                        companyId={userCompany}
                    />
                </div>

                <div className="space-y-2">
                    <Label>Desconto (R$)</Label>
                    <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={quotationForm.discount}
                        onChange={(e) => setQuotationForm({ ...quotationForm, discount: parseFloat(e.target.value) || 0 })}
                        placeholder="0.00"
                    />
                </div>
                
                <div className="space-y-2">
                    <Label>Observa��es Gerais</Label>
                    <Input
                        value={quotationForm.notes}
                        onChange={(e) => setQuotationForm({ ...quotationForm, notes: e.target.value })}
                        placeholder="Ex: Entrega no per�odo da manh�..."
                        className="h-20" // Should be Textarea ideally but Input works for now
                    />
                </div>
            </div>

            <div className="space-y-4 bg-muted/30 p-6 rounded-lg border">
                 <h3 className="font-semibold text-lg">Resumo do Or�amento</h3>
                 
                 <div className="space-y-3 pt-2">
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Cliente:</span>
                        <span className="font-medium">{quotationForm.customer_name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Itens:</span>
                        <span className="font-medium">{items.length} produto(s)</span>
                    </div>
                    
                    <div className="border-t pt-3 mt-3">
                        <div className="flex justify-between items-center">
                            <span className="font-semibold text-lg">Total Final:</span>
                            <span className="font-bold text-xl text-primary">R$ {(totalQuotation - quotationForm.discount).toFixed(2)}</span>
                        </div>
                    </div>
                 </div>

                {/* PDF Template Selector could go here */}
            </div>
        </div>
    </div>
  );

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  // Clean up preview URL on unmount or when dialog closes/opens
  useEffect(() => {
     if (!open) {
         setPreviewUrl(null);
         setIsLoadingPreview(false);
     }
     return () => {
         if (previewUrl) window.URL.revokeObjectURL(previewUrl);
     }
  }, [previewUrl, open]);

  // Force reset when editing changes
  useEffect(() => {
     setPreviewUrl(null);
  }, [quotationToEdit, reservedQuote]);

  const handlePreviewPDF = async () => {
    // Immediate feedback: Switch to step 4 and show loader
    setCurrentStep(4);
    setIsLoadingPreview(true);
    setPreviewUrl(null); // Clear previous preview

    try {
        const customer = customers.find(c => c.id === quotationForm.customer_id);
        const total = items.reduce((acc, item) => acc + item.total, 0);
        
        if (!userCompany) {
            console.error("? empresa n�o identificada no contexto (userCompany vazio).");
            throw new Error("Empresa n�o identificada. Recarregue a p�gina.");
        }

        const { data: dbCompany, error: companyError } = await supabase
            .from('vw_core_hub_companies')
            .select('cnpj, trade_name, metadata')
            .eq('id', userCompany)
            .maybeSingle();
        
        if (companyError) {
             console.error("? Erro ao buscar empresa:", companyError);
             throw new Error("Erro ao buscar dados da empresa: " + companyError.message);
        }

        if (!dbCompany) {
             console.error("? Empresa n�o encontrada (ID v�lido mas sem registro).");
             throw new Error("Registro da empresa n�o encontrado.");
        }

        // Helper to format currency
        const fmtMoney = (val: number) => val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        // Helper to format date DD/MM/YYYY
        const fmtDate = (dateStr?: string) => {
            if (!dateStr) return "";
            return new Date(dateStr).toLocaleDateString('pt-BR');
        };

        // Resolve Payment Terms Label
        let paymentConditionLabel = "";
        if (typeof quotationForm.payment_terms === 'string' && quotationForm.payment_terms) {
            // Find just the rule name first
            const rule = paymentRules?.find((r: unknown) => r.id === quotationForm.payment_terms);
            if (rule) {
                // Find method name if possible
                const config = paymentConfigs?.find((c: unknown) => c.payment_rule_id === rule.id);
                const method = config ? paymentMethods?.find((m: unknown) => m.id === config.payment_method_id) : null;
                
                if (method) {
                     paymentConditionLabel = `${method.name} - ${rule.name}`;
                } else {
                     paymentConditionLabel = rule.name;
                }
            } else {
                paymentConditionLabel = "A Combinar"; 
            }
        }

        const currentCompanyName = dbCompany.trade_name || "";

        const previewPayload = {
            order_number: quotationToEdit?.document_number?.toString() || reservedQuote?.document_number?.toString() || "RASCUNHO",
            quote_number: quotationToEdit?.document_number?.toString() || reservedQuote?.document_number?.toString() || "RASCUNHO",
            created_at: new Date().toLocaleDateString('pt-BR'),
            valid_until: fmtDate(quotationForm.valid_until),
            delivery_forecast: fmtDate(quotationForm.delivery_forecast),
            notes: quotationForm.notes || "",
            total_amount: fmtMoney(total),
            discount_amount: fmtMoney(quotationForm.discount || 0),
            total: fmtMoney(total - (quotationForm.discount || 0)),
            seller_name: currentCompanyName, 
            payment_conditions: paymentConditionLabel || "A Combinar",
            customer: {
                name: customer?.name || quotationForm.customer_name || "",
                phone: customer?.phone || quotationForm.customer_phone || "",
                document: customer?.document || "",
                email: customer?.email || "",
                address: `${customer?.street_name || ''}, ${customer?.number || ''} - ${customer?.neighborhood || ''}`,
                street_name: customer?.street_name || "",
                number: customer?.number || "",
                neighborhood: customer?.neighborhood || "",
                city: customer?.city || "",
                zip_code: customer?.cep || customer?.zip_code || "",
                contact_name: customer?.name || ""
            },
            items: items.map((item, idx) => ({
                index: idx + 1,
                product_code: item.is_custom_manual ? "MANUAL" : (item.code || "S/COD"), 
                product_name: item.productName,
                category_name: item.categoryName || "",
                quantity: item.quantity,
                unit_price: fmtMoney(item.price),
                total_price: fmtMoney(item.total),
                unit: item.unit,
                volume_m3: (item as unknown).volume_m3 || "0.000",
                description: item.description_manual || `${item.essence || ''} ${item.caliber || ''} ${item.requestedLength ? item.requestedLength + 'm' : ''}`.trim(),
                dof_number: item.dof_lote?.dof_number || "",
                furniture_dimensions: item.furniture_dimensions || "",
                furniture_finish: item.furniture_finish || "",
                // New Raw Fields
                essence: item.essence,
                caliber: item.caliber,
                sku: item.code,
                category_id: (item as unknown).category_id,
                product_id: item.productId,
                requested_length: item.requestedLength,
                selected_length: item.selectedLength,

                // Dimensions
                width: item.width,
                height: item.height,
                length: item.length
            })),
            company: {
                name: dbCompany.trade_name || "",
                cnpj: dbCompany.cnpj || "",
                phone: (dbCompany.metadata as unknown)?.phone || "",
                website: (dbCompany.metadata as unknown)?.website || "",
                email: (dbCompany.metadata as unknown)?.email || ""
            },
            template_id: "default",
            logo_url: "" 
        };

        // toast({ 
        //     title: "Gerando Pr�-visualiza��o...", 
        //     description: "Aguarde enquanto geramos o PDF de rascunho.", 
        //     duration: 3000 
        // });

        const settings = await getQuoteSettings(userCompany);
        let pdfBlob: Blob;

        if (settings.n8n_gen_draft_preview) {
            // Use static import
            pdfBlob = await generatePreviewQuotePDF(previewPayload, userCompany);
        } else {
             console.log('[WoodQuotationFormDialog] ?? Gerando Preview Localmente...');
             // Map payload to local structure
             pdfBlob = await generateWoodQuotationPDF({
                number: "PREVIEW",
                created_at: new Date().toISOString(),
                valid_until: quotationForm.valid_until,
                customer_name: customer?.name || quotationForm.customer_name || "",
                customer_phone: customer?.phone,
                customer_document: customer?.document,
                company_cnpj: dbCompany.cnpj || "",
                company_name: dbCompany.trade_name || "",
                company_tagline: (dbCompany.metadata as unknown)?.tagline || "",
                company_phone: (dbCompany.metadata as unknown)?.phone || "",
                company_website: (dbCompany.metadata as unknown)?.website || "",
                company_email: (dbCompany.metadata as unknown)?.email || "",
                total: total,
                payment_terms: typeof quotationForm.payment_terms === 'string' ? quotationForm.payment_terms : '',
                observations: quotationForm.notes,
                quote_items: items.map(i => ({
                    product_name: i.productName,
                    quantity: i.quantity,
                    unit_price: i.price,
                    total_price: i.total,
                    unit: i.unit,
                    dof_number: i.dof_lote?.dof_number
                }))
             }, 'open') as Blob;
        }
        
        const url = window.URL.createObjectURL(pdfBlob);
        setPreviewUrl(url);

    } catch (error) {
        console.error("Erro ao gerar preview:", error);
        toast({ 
            title: "Erro na Pr�-visualiza��o", 
            description: "N�o foi poss�vel gerar o PDF. Verifique o console.", 
            variant: "destructive" 
        });
        // Go back to previous step on error so user can retry
        setCurrentStep(3);
    } finally {
        setIsLoadingPreview(false);
    }
  };


  const renderStep4_Preview = () => (
      <div className="flex flex-col h-full bg-slate-50 dark:bg-background/50">
          <div className="bg-white dark:bg-muted/10 p-4 border-b flex justify-between items-center shadow-sm z-10">
              <div>
                  <h3 className="font-semibold text-lg">Pr�-visualiza��o do PDF</h3>
                  <p className="text-sm text-muted-foreground">Verifique se todos os dados est�o corretos antes de finalizar.</p>
              </div>
          </div>
          <div className="flex-1 w-full h-full p-4 overflow-hidden relative">
              {isLoadingPreview ? (
                  <div className="flex items-center justify-center h-full">
                      <div className="flex flex-col items-center gap-4 text-muted-foreground">
                        <Loader2 className="h-10 w-10 animate-spin text-primary" />
                        <p>Gerando PDF de pr�- visualiza��o...</p>
                      </div>
                  </div>
              ) : previewUrl ? (
                  <iframe 
                      src={previewUrl} 
                      className="w-full h-full border rounded-lg shadow-inner bg-white"
                      title="PDF Preview"
                  />
              ) : (
                  <div className="flex items-center justify-center h-full">
                      <div className="flex flex-col items-center gap-4 text-muted-foreground">
                        <p>Nenhuma pr�-visualiza��o dispon�vel.</p>
                        <Button variant="outline" onClick={handlePreviewPDF}>Tentar Novamente</Button>
                      </div>
                  </div>
              )}
          </div>
      </div>
  );

  const totalQuotation = items.reduce((acc, item) => acc + item.total, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* FIX: Prevent Closing on Outside Click */}
      <DialogContent 
        className="w-full max-w-[95vw] lg:max-w-6xl h-[90vh] flex flex-col p-0 overflow-hidden gap-0 [&>button:last-child]:hidden"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogDescription className="sr-only">
          Formul�rio de cria��o e edi��o de or�amentos de madeira
        </DialogDescription>
        
        {/* Draft Resume Alert Overlay */}
        {showResumeAlert && (
            <div className="absolute inset-0 z-[100] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
                <Alert className="max-w-md border-primary/20 bg-background shadow-lg">
                    <AlertTriangle className="h-5 w-5 text-primary" />
                    <AlertTitle className="ml-2 text-lg font-bold text-primary">Rascunho Encontrado</AlertTitle>
                    <AlertDescription className="mt-2 text-sm text-muted-foreground">
                        Encontramos um or�amento em andamento que n�o foi finalizado. Deseja continuar de onde parou?
                    </AlertDescription>
                    <div className="flex gap-4 mt-6 justify-end">
                        <Button variant="outline" onClick={handleDiscardDraft} className="text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/20">
                            Descartar
                        </Button>
                        <Button onClick={handleResumeDraft} className="bg-primary text-primary-foreground">
                            Continuar Rascunho
                        </Button>
                    </div>
                </Alert>
            </div>
        )}
        
        {/* Close Button X - Custom positioning */}
        
        {/* Header - Compact 2-Row Design with Edge-to-Edge Colors */}
        <div className="flex flex-col border-b z-10 w-full p-0">
            
            {/* ROW 1: Title & Actions (Main Background) */}
            <div className="px-5 py-3 bg-background flex items-center justify-between border-b border-border/40">
                <div className="flex items-center gap-3">
                     <div className="bg-primary/10 p-1.5 rounded-md flex-shrink-0">
                         {quotationToEdit ? <FilePen className="h-4 w-4 text-primary" /> : <FilePlus className="h-4 w-4 text-primary" />}
                     </div>
                     <div className="flex items-center gap-2">
                        <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-4">
                            {quotationToEdit ? "Editar Or�amento" : "Novo Or�amento"} 

                            {/* COMPACT STEPS IN TITLE AREA */}
                            <div className="hidden md:block opacity-80 scale-90 origin-left border-l pl-4 ml-2">
                                {renderStepIndicator()}
                            </div>
                        </DialogTitle>
                        
                         {/* Quote Number - Show if Editing OR Reserved */}
                         {(quotationToEdit?.document_number || reservedQuote?.document_number) && (
                             <div className="flex items-center gap-2 text-muted-foreground select-none border-l pl-3 ml-1 h-5 animate-in fade-in slide-in-from-left-2">
                                <FileText className="h-3.5 w-3.5 opacity-70" />
                                <span className="font-mono font-bold text-sm">#{quotationToEdit?.document_number || reservedQuote?.document_number}</span>
                             </div>
                         )}
                     </div>
                </div>

                <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={handleSaveDraft}
                    className="h-8 w-8 p-0 rounded-full text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors -mr-2"
                    title="Salvar Rascunho e Sair"
                >
                    <X className="h-4 w-4" />
                </Button>
            </div>

            {/* ROW 2: Context Info (Contrasting Background) */}
            <div className="px-5 py-2 bg-muted/30 flex items-center justify-between gap-4">
                
                {/* LEFT: Customer Info */}
                <div className="flex-1 min-w-0">
                    {currentStep > 1 && quotationForm.customer_name ? (
                        <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                            <User className="h-3.5 w-3.5 text-primary" />
                            <span className="truncate max-w-[300px]" title={quotationForm.customer_name}>
                                {quotationForm.customer_name}
                            </span>
                             {quotationForm.customer_phone && (
                                <span className="text-muted-foreground border-l pl-2 ml-2">{quotationForm.customer_phone}</span>
                            )}
                        </div>
                    ) : (
                        <p className="text-[11px] text-muted-foreground italic flex items-center gap-1.5">
                            <Info className="h-3 w-3" />
                            {quotationToEdit 
                                ? "Revise os dados abaixo." 
                                : "Preencha o formul�rio para iniciar."}
                        </p>
                    )}
                </div>

                {/* RIGHT: Dates Inputs (Compact) */}
                <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="flex items-center gap-2 bg-background/50 px-2 py-1 rounded border border-border/40">
                        <span className="text-[10px] uppercase text-muted-foreground font-bold flex items-center gap-1">
                            <CalendarIcon className="h-3 w-3" /> V�lido:
                        </span>
                        <DatePicker 
                            date={quotationForm.valid_until ? new Date(quotationForm.valid_until + 'T12:00:00') : undefined}
                            onDateChange={(date) => {
                                setQuotationForm({
                                    ...quotationForm, 
                                    valid_until: date ? format(date, 'yyyy-MM-dd') : ''
                                });
                            }}
                            placeholder="Data..."
                            className="w-[150px] h-6 !bg-transparent !border-none !shadow-none p-0 text-xs focus:ring-0"
                        />
                    </div>
                    <div className="flex items-center gap-2 bg-background/50 px-2 py-1 rounded border border-border/40">
                        <span className="text-[10px] uppercase text-muted-foreground font-bold flex items-center gap-1">
                            <Truck className="h-3 w-3" /> Entrega:
                        </span>
                        <DatePicker 
                            date={quotationForm.delivery_forecast ? new Date(quotationForm.delivery_forecast + 'T12:00:00') : undefined}
                            onDateChange={(date) => {
                                setQuotationForm({
                                    ...quotationForm, 
                                    delivery_forecast: date ? format(date, 'yyyy-MM-dd') : ''
                                });
                            }}
                            placeholder="Data..."
                            className="w-[150px] h-6 !bg-transparent !border-none !shadow-none p-0 text-xs focus:ring-0"
                        />
                    </div>
                </div>

            </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden bg-slate-50/50 dark:bg-background">
             <div className="max-w-6xl mx-auto px-6 py-6 h-full"> 
                {currentStep === 1 && renderStep1_Customer()}
                {currentStep === 2 && renderStep2_Items()}
                {currentStep === 3 && renderStep3_Finalize()}
                {currentStep === 4 && renderStep4_Preview()}
            </div>
        </div>

        {/* Footer - Steps & Navigation */}
        <div className="px-6 py-4 border-t bg-background dark:bg-muted/20 grid grid-cols-1 md:grid-cols-12 items-center gap-4 z-20">
            
            {/* LEFT: Cancel - Always Visible */}
            {/* CANCEL BUTTON - DESTROYS DRAFT IF NEW */}
            <div className="md:col-span-3 flex justify-start order-2 md:order-1 items-center gap-2">
                 <Button 
                     variant="ghost"
                     onClick={handleCancel}
                     className="px-4 font-medium text-red-600 hover:bg-red-50 hover:text-red-700"
                 >
                     Cancelar e Sair
                 </Button>
            </div>

            {/* CENTER: Step Indicator (REMOVED FROM HERE, MOVED TO HEADER) */}
            <div className="md:col-span-6 flex justify-center order-1 md:order-2 w-full">
                 {/* Optional: Add Save Draft Button Here */}
                 <Button
                    variant="outline"
                    onClick={handleSaveDraft}
                    className="border-primary/30 text-primary hover:bg-primary/5 gap-2"
                    disabled={createQuoteMutation.isPending}
                 >
                    <FilePen className="w-3.5 h-3.5" />
                    Salvar Rascunho
                 </Button>
            </div>

            {/* RIGHT: Navigation */}
            <div className="md:col-span-3 flex gap-3 justify-end order-3">
                 {currentStep > 1 && (
                     <Button 
                        variant="ghost" 
                        onClick={() => {
                            if (currentStep === 4 && isLoadingPreview) {
                                onOpenChange(false);
                                return;
                            }
                            prevStep();
                        }}
                        className="hover:bg-muted text-muted-foreground"
                    >
                        Voltar
                    </Button>
                 )}
                 
                 {currentStep < 4 ? (
                     <Button onClick={nextStep} className="w-32 shadow-sm font-semibold">
                        Pr�ximo
                     </Button>
                 ) : (currentStep === 4 && !isLoadingPreview) ? (
                     <Button 
                        onClick={handleCreateQuotation} 
                        className="w-40 shadow-md font-bold bg-green-600 hover:bg-green-700 text-white" 
                        disabled={createQuoteMutation.isPending}
                    >
                        {createQuoteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {quotationToEdit ? "Salvar Altera��es" : "Concluir Or�amento"}
                     </Button>
                 ) : null}
            </div>
        </div>

      {/* Draft Resume Alert */}
      <AlertDialog open={showResumeAlert}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Recuperar Or�amento?</AlertDialogTitle>
                <AlertDialogDescription>
                    Encontramos um or�amento que voc� estava preenchendo anteriormente. Deseja continuar de onde parou ou come�ar um novo?
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={handleDiscardDraft}>Come�ar Novo</AlertDialogCancel>
                <AlertDialogAction onClick={handleResumeDraft}>Continuar Rascunho</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* DOF Selector Component - has its own Dialog */}
      {dofSelectorOpen && tempItemForDof && tempItemForDof.productId && (
         <DofLoteSelector 
            productId={tempItemForDof.productId}
            open={dofSelectorOpen}
            onOpenChange={setDofSelectorOpen}
            onSelect={handleDofSelect}
            requiredQuantity={tempItemForDof.quantity}
            unit={tempItemForDof.unit}
            existingDofLoteId={tempItemForDof.dof_lote_id}
         />
      )}
      </DialogContent>
    </Dialog>
  );
}


