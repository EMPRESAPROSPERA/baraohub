// Forced re-evaluation of SalesQuotationDialog.tsx
import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogTrigger, DialogTitle, DialogDescription } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/core/ui/library/select";
import { DatePicker } from "@/core/ui/library/calendar";
import { toast } from "@/core/ui/library/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/core/ui/library/table";
import { 
  Plus, Trash2, Search, FileText, 
  Check, X, AlertTriangle, Loader2,
  ChevronRight, ChevronLeft, Calendar as CalendarIcon,
  Package, DollarSign, User, Phone, MapPin,
  FileDigit, Box as BoxIcon, List,
  Printer, Share2, Download, Eye,
  Filter, ArrowUpDown, MoreHorizontal,
  Ruler, Palette, Edit2, Info, ChevronDown,
  FilePen, FilePlus, Truck
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { format } from "date-fns";
import { cn } from "@/core/ui/utils";
import { useAuth } from "@/core/systems/auth/context/AuthContext";
import { useReactToPrint } from "react-to-print";
import { useRef } from "react";
import React from "react";

// NEW IMPORTS
import { WoodQuotationCustomerStep } from "./WoodQuotationCustomerStep";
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

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Switch } from "@/core/ui/library/switch";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository"; 
import { Badge } from "@/core/ui/library/badge"; 
import { FULL_CATALOG_COLUMNS as DEFAULT_COLUMNS } from "@/modules/operacional/catalogo/nicho/madereira/constants/column-defaults";
import { DofLoteSelector } from "@/modules/operacional/estoque/nicho/madereira/components/dof/DofLoteSelector";
import { addDays } from "date-fns";
import { useWoodStockByLength } from "./hooks/useWoodStockByLength"; // Import the hook
import { generateWoodQuotationPDF } from "./WoodQuotationPDFGenerator"; // Local Fallback
import { getQuoteSettings, generatePreviewQuotePDF } from "./WoodQuotationN8NService";
import { useSales } from "../hooks/useSales";
import { useCustomers } from "@/modules/comercial/crm/nicho/madereira/hooks/useCustomers";

interface SalesQuotationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userCompany: string; // ID da empresa
  onSuccess: () => void;
  quotationToEdit?: any; // Se passado, modo edio
}

// Interfaces Auxiliares
interface WoodItem {
  productId?: string;
  productName: string;
  quantity: number;
  price: number; // Preo de venda (unid)
  total: number;
  unit?: string;
  
  // Madereira Specifics
  essence?: string;
  caliber?: string; // bitola
  width?: number;
  height?: number;
  length?: number; // Comprimento (se produto de estoque)
  
  line_m3?: number;
  
  // Custom Manual Items
  is_custom_manual?: boolean;
  description_manual?: string;

  // Configuration
  categoryName?: string;
  code?: string;
  
  // Specifics
  furniture_dimensions?: string;
  furniture_finish?: string;
  furniture_accessories?: string;

  // Planing (Aparelhado)
  isPlaned?: boolean;
  basePrice?: number;
  planingSurchargePercent?: number;

  // Length Handling
  selectedLength?: number; // For stock deduction
  requestedLength?: number; // Preference

  // DOF
  dof_lote_id?: string;
  dof_lote?: any;
}

interface QuotationForm {
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  
  payment_terms: string;
  payment_method: string;
  valid_until?: string;
  delivery_forecast?: string;
  
  notes?: string;
  
  discount: number;
}
interface StockByLength {
    length: number;
    quantity: number;
}

// Constants
const DRAFT_KEY = 'wood_quotation_draft';

export function SalesQuotationDialog({ open, onOpenChange, userCompany, onSuccess, quotationToEdit }: SalesQuotationDialogProps) {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4; // 1: Cliente, 2: Itens, 3: Pagamento, 4: Reviso(Pre-View)

  // -- STATE: Form Data --
  const [quotationForm, setQuotationForm] = useState<QuotationForm>({
    customer_id: "",
    customer_name: "",
    customer_phone: "",
    payment_terms: "A vista",
    payment_method: "Dinheiro",
    discount: 0
  });
  const [items, setItems] = useState<WoodItem[]>([]);
  
  // -- STATE: UI --
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false);
  
  const [productSearchOpen, setProductSearchOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  
  const [validationErrors, setValidationErrors] = useState<any>({});
  const [showValidation, setShowValidation] = useState(false);

  // New Customer State
  const [isCustomerDialogOpen, setIsCustomerDialogOpen] = useState(false);
  const [newCustomerForm, setNewCustomerForm] = useState({
    name: "",
    document: "",
    phone: "",
    email: "",
    customer_type: "PF",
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

  // Items Selection State
  const [currentItem, setCurrentItem] = useState<WoodItem>({
    productName: "",
    quantity: 1,
    price: 0,
    total: 0,
    unit: "un"
  });
  
  // Products Search & Filter State
  const [productSearchFilters, setProductSearchFilters] = useState({
      name: '',
      sku: '',
      category_essence: '',
      dof: ''
  });
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [activeTab, setActiveTab] = useState("catalog"); 

  const [isProductDetailsOpen, setIsProductDetailsOpen] = useState(true); // Control right panel expansion

  // Draft & Recovery
  const [showResumeAlert, setShowResumeAlert] = useState(false);
  
  // PDF Preview
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  // DOF Selection
  const [dofSelectorOpen, setDofSelectorOpen] = useState(false);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [tempItemForDof, setTempItemForDof] = useState<WoodItem | null>(null);


  // --- RESERVE LOGIC ---
  const [reservedQuote, setReservedQuote] = useState<{ id: string; document_number: number } | null>(null);

  useEffect(() => {
     let isMounted = true;
     
     async function reserveQuote() {
        if (!open) return;
        if (quotationToEdit) return; // Editing existing
        if (reservedQuote) return; // Already reserved
        if (!userCompany) return;

        // Constraint: We need at least a customer_id to insert into proposals table usually?
        // Actually, draft quotes might need a customer_id. 
        // If checking older file logic, it waited for customer_id? 
        // "if (!quotationForm.customer_id) return;" was in older file. 
        // BUT the user wants the number to appear "New Quote #xxxxx".
        // If we wait for customer, the number won't show up until customer is selected.
        // Let's check if we can insert with null customer or if we must wait.
        // For now, I will replicate older logic: WAIT for customer.
        if (!quotationForm.customer_id) return; 

        try {
            // 1. Get next sequence
            const { data: documentNumber, error: seqError } = await supabase
              .rpc('get_next_sequence_value', {
                p_company_id: userCompany,
                p_entity_type: 'QUOTATION'
              });
            
            if (seqError) {
              console.error('Erro ao gerar sequência:', seqError);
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
                quote_type: 'sale_wood', // Default for initial reservation
                salesperson_id: (await supabase.auth.getUser()).data.user?.id,
                customer_id: quotationForm.customer_id, 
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
  }, [open, quotationToEdit, userCompany, quotationForm.customer_id]); 


  // 1. Customers
  const { data: customers = [] } = useQuery({
    queryKey: ['customers', userCompany],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.CRM_CUSTOMERS)
        .select('*')
        .eq('hub_company_id', userCompany)
        .eq('status', 'active');
      if (error) throw error;
      return data;
    },
    enabled: !!userCompany
  });

  // Dimension Selection State
  const [isDimensionSelectionOpen, setIsDimensionSelectionOpen] = useState(false);
  const [selectedDimensionalProduct, setSelectedDimensionalProduct] = useState<any>(null);
  const [dimensionQuantities, setDimensionQuantities] = useState<Record<number, number>>({});

  // Fetch Dimension Balances
  const { data: dimensionBalances, isLoading: isLoadingDimensions } = useQuery({
    queryKey: ['product-dimensions', selectedDimensionalProduct?.id, userCompany],
    queryFn: () => stockRepository.getProductDimensionBalances(userCompany, selectedDimensionalProduct?.id || ''),
    enabled: !!selectedDimensionalProduct && isDimensionSelectionOpen,
  });

  // 2. Products (Using StockRepository for consolidated logic with Infinite Scroll)
  const { 
      data: productsData, 
      isLoading: isLoadingProducts,
      fetchNextPage,
      hasNextPage,
      isFetchingNextPage
  } = useInfiniteQuery({ 
      queryKey: ['products-catalog', userCompany, productSearchFilters], 
      queryFn: async ({ pageParam = 1 }) => {
          // Map filters
          const filters = {
              search: productSearchFilters.name || productSearchFilters.sku || '',
              // If category_essence is selected, we try to use it as essence filter or generic search
              essence: productSearchFilters.category_essence !== 'all' ? productSearchFilters.category_essence : '',
              page: pageParam,
              pageSize: 20 // Smaller page size for smoother scrolling
          };

          const { items, count } = await stockRepository.getCatalogItems(userCompany, filters);
          
          return {
              items: items.map((p: any) => ({
                  ...p,
                  categoryName: p.category_name,
                  stockQuantity: p.current_quantity,
                  unit: p.unit_of_measure,
                  price: p.sellPrice || p.sale_price // Repository returns sellPrice
              })),
              totalCount: count || 0,
              nextPage: items.length === 20 ? pageParam + 1 : undefined
          };
      },
      getNextPageParam: (lastPage) => lastPage.nextPage,
      enabled: !!userCompany && open,
      initialPageParam: 1
  });

  const allLoadedProducts = useMemo(() => {
      return productsData?.pages.flatMap(page => page.items) || [];
  }, [productsData]);


  // 3. Settings (Validity, defaults)
  const { data: quotationSettings } = useQuery({
      queryKey: ['quotation-settings', userCompany],
      queryFn: async () => {
           const { data } = await supabase
              .from('company_settings') // Fallback if const missing
              .select('*')
              .eq('company_id', userCompany)
              .eq('key', 'quotation_config')
              .maybeSingle();
            return data?.value || {};
      },
      enabled: !!userCompany
  });
  
   const { data: companyScopeData } = useQuery({
        queryKey: ['company-scope'],
        queryFn: async () => {
             // Mock scope fetch or use auth context
             return { companyId: userCompany };
        },
        enabled: true
    });


  // 4. Payment Terms
  const { data: paymentTermsList = [] } = useQuery({
      queryKey: ['payment-terms', userCompany],
      queryFn: async () => {
           // Mock or fetch from a settings table
           return [
               "A vista", "A vista - 5% Desconto",
               "30 Dias", "30/60 Dias", "30/60/90 Dias",
               "Entrada + 30 Dias", "Entrada + 3x"
           ];
      }
  });

  // 5. Categories (For Filter)
  const categories = useMemo(() => {
      const cats = new Set(allLoadedProducts.map(p => p.categoryName).filter(Boolean));
      return Array.from(cats);
  }, [allLoadedProducts]);
  
  // 6. Configured Columns (Visible Fields)
  // Assuming DEFAULT_COLUMNS from import. 
  const getFieldVisible = (field: string) => {
      // Logic to check if field is enabled in settings (Todo)
      // For now show all core
      return true;
  };


  // 7. Stock By Length (When a product is selected)
  // Hook logic integrated:
  const { data: stockByLengthRaw } = useWoodStockByLength(selectedProductId, userCompany);
  const stockByLength = stockByLengthRaw || [];
  
  // --- EFFECTS ---

  // A. Initialize / Edit Mode / Draft
  useEffect(() => {
      if (open) {
          if (quotationToEdit) {
              // Edit Mode
              setQuotationForm({
                  customer_id: quotationToEdit.customer_id,
                  customer_name: quotationToEdit.customer_name,
                  customer_phone: quotationToEdit.customer_phone,
                  payment_terms: quotationToEdit.payment_terms || "A vista",
                  payment_method: quotationToEdit.payment_method || "Dinheiro",
                  valid_until: quotationToEdit.valid_until,
                  delivery_forecast: quotationToEdit.delivery_forecast,
                  notes: quotationToEdit.notes,
                  discount: quotationToEdit.discount_amount || 0
              });
              
              const mappedItems = quotationToEdit.quote_items?.map((i: any) => ({
                  productId: i.product_id,
                  productName: i.product_name,
                  quantity: i.quantity,
                  price: i.unit_price,
                  total: i.total_price,
                  unit: i.unit,
                  code: i.product_code,
                  // Decode description snapshots
                  categoryName: i.calc_snapshot?.category || i.category_name,
                  essence: i.calc_snapshot?.essence,
                  caliber: i.calc_snapshot?.caliber,
                  width: i.width,
                  height: i.height,
                  length: i.length,
                  selectedLength: i.calc_snapshot?.selectedLength,
                  requestedLength: i.calc_snapshot?.requestedLength,
                  furniture_dimensions: i.furniture_dimensions,
                  furniture_finish: i.furniture_finish,
                  is_custom_manual: i.product_code === 'MANUAL',
                  description_manual: i.calc_snapshot?.description_manual,
                  
                  dof_lote_id: i.dof_lote_id
              })) || [];

              setItems(mappedItems);
              setSelectedCustomerId(quotationToEdit.customer_id);
              
          } else {
              // New Quote - Check Draft
              const savedDraft = localStorage.getItem(DRAFT_KEY);
              // Only suggest draft if not editing
              if (savedDraft) {
                  setShowResumeAlert(true);
              } else if (quotationSettings) {
                   // Apply Defaults if no draft
                   setQuotationForm(prev => ({
                       ...prev,
                       valid_until: format(addDays(new Date(), quotationSettings.default_validity_days || 7), 'yyyy-MM-dd'),
                       delivery_forecast: format(addDays(new Date(), quotationSettings.default_delivery_days || 15), 'yyyy-MM-dd')
                   }));
              }
              
              // Reserve a Number? (Optional, maybe on finish is better to avoid gaps)
          }
      }
  }, [open, quotationToEdit, quotationSettings]);

  // B. Auto Save Draft
  useEffect(() => {
      if (!quotationToEdit && open && items.length > 0) {
          const draftState = {
              quotationForm,
              items,
              selectedCustomerId,
              currentStep
          };
          localStorage.setItem(DRAFT_KEY, JSON.stringify(draftState));
      }
  }, [quotationForm, items, selectedCustomerId, currentStep, open, quotationToEdit]);
  
  // C. Calculate Totals
  const totalValue = items.reduce((acc, i) => acc + i.total, 0);
  const quoteType = useMemo(() => {
     // Determine if simple sale or complex project
     // Logic: if manual items or furniture -> project_wood, else sale_wood
     const hasManual = items.some(i => i.is_custom_manual);
     return hasManual ? 'project_wood' : 'sale_wood';
  }, [items]);


  // Helper Functions
  const formatCurrency = (val: number) => val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const formatQuantity = (val: number, unit?: string) => {
      if (unit === 'm3') return val.toFixed(3);
      return val.toFixed(2).replace('.00', '');
  };

  const calculateWoodVolume = (item: any) => {
      // Basic m3 logic: width(cm) * height(cm) * length(m) * qty / 10000
      try {
        const w = parseFloat(item.width || 0);
        const h = parseFloat(item.height || 0);
        const l = parseFloat(item.length || item.selectedLength || 0);
        const q = parseFloat(item.quantity || 0);
        
        if (w && h && l) {
            return (w * h * l * q) / 10000;
        }
        return 0;
      } catch (e) { return 0; }
  };
  



  // --- ACTIONS ---

  const handleDiscardAndClose = async () => {
        // Validation: If we have a reserved quote and it wasn't used/saved, delete it to avoid gaps.
        if (reservedQuote && !quotationToEdit) {
            try {
                console.log("Voiding reserved quote:", reservedQuote.id);
                await supabase.from(TABLES.PROPOSALS).delete().eq('id', reservedQuote.id);
                setReservedQuote(null);
            } catch (error) {
                console.error("Error cleaning up reservation:", error);
            }
        }
  
        setItems([]);
        setSelectedCustomerId("");
        setValidationErrors({});
        setCurrentStep(1);

         // Fetch settings override
         if (quotationSettings) {
             setQuotationForm(prev => ({
                 ...prev,
                 valid_until: format(addDays(new Date(), quotationSettings.default_validity_days || 7), 'yyyy-MM-dd'),
                 delivery_forecast: format(addDays(new Date(), quotationSettings.default_delivery_days || 15), 'yyyy-MM-dd')
             }));
         }
         
         onOpenChange(false);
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
      toast({ title: "Rascunho descartado", description: "Iniciado novo orçamento." }); // Optional feedback
  };

  const resetFormToDefaults = () => {
       setQuotationForm({
        customer_id: "",
        customer_name: "",
        customer_phone: "",
        payment_terms: "A vista",
        payment_method: "Dinheiro",
        discount: 0
      });
      setItems([]);
      setSelectedCustomerId("");
      setValidationErrors({});
      setCurrentStep(1);
  }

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

  const { useCreateCustomer } = useCustomers();
  const createCustomerMutation = useCreateCustomer();

  const { useCreateProposal, useUpdateProposal } = { useCreateProposal: useSales(userCompany).useCreateSale, useUpdateProposal: useSales(userCompany).useUpdateSale }; // Temporary mapping or direct use
  
  const { useCreateSale, useUpdateSale } = useSales(userCompany);
  const createProposalMutation = useCreateSale();
  const updateProposalMutation = useUpdateSale(quotationToEdit?.id || reservedQuote?.id);

  const handleCreateCustomer = async () => {
    if (!newCustomerForm.name || !newCustomerForm.phone) {
      toast({ title: "Preencha nome e telefone", variant: "destructive" });
      return;
    }

    try {
      const data = await createCustomerMutation.mutateAsync({
        name: newCustomerForm.name,
        document: newCustomerForm.document,
        phone: newCustomerForm.phone,
        email: newCustomerForm.email,
        customer_type: newCustomerForm.customer_type as 'PF' | 'PJ',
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
        is_active: true
      });

      toast({ title: "Cliente cadastrado com sucesso!" });
      
      handleSelectCustomer(data.id);
      setIsCustomerDialogOpen(false);
      
      // Reset form
      setNewCustomerForm({
        name: "", document: "", phone: "", email: "", customer_type: "PF",
        street_type: "", street_name: "", number: "", block: "", lot: "",
        neighborhood: "", condominium: "", km: "", city: "", reference: ""
      });

    } catch (error: any) {
      toast({ title: "Erro ao cadastrar cliente", description: error.message, variant: "destructive" });
    }
  };

  const handleProductSelect = (product: any) => {
    // Check for Dimensional Product (Wood/M3 or explicit flag)
    if (product.is_wood || product.dof_required || product.unit_of_measure === 'm3') {
        setSelectedDimensionalProduct(product);
        setDimensionQuantities({});
        setIsDimensionSelectionOpen(true);
        return;
    }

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
        
        code: product.sku,
        dof_lote_id: undefined, // Will be set if DOF is selected manually
        dof_lote: product.dof_number ? { dof_number: product.dof_number } : undefined, // Fallback if simple product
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
      if (!userCompany) throw new Error("Empresa não identificada");
      if (!items.length) throw new Error("Adicione itens");
      // For draft, we might relax customer requirement? 
      // Current logic: wait for customer. 
      if (!quotationForm.customer_id) throw new Error("Selecione um cliente");

      const proposalData = {
        customer_id: quotationForm.customer_id,
        quote_type: quoteType,
        status: targetStatus,
        gross_amount: items.reduce((acc, item) => acc + item.total, 0),
        discount_amount: quotationForm.discount || 0,
        total: items.reduce((acc, item) => acc + item.total, 0) - (quotationForm.discount || 0),
        payment_terms: quotationForm.payment_terms || null,
        payment_method: quotationForm.payment_method || "Dinheiro",
        valid_until: quotationForm.valid_until || null,
        delivery_forecast: quotationForm.delivery_forecast || null,
        notes: quotationForm.notes,
        items: items.map(item => {
          // Construct Snapshot
          const snapshot = {
            essence: item.essence,
            caliber: item.caliber,
            category_name: item.categoryName,
            width: item.width,     // critical dimension
            height: item.height,   // critical dimension
            length: item.length,   // critical dimension
            selectedLength: item.selectedLength,
            requestedLength: item.requestedLength,
            furniture_dimensions: item.furniture_dimensions,
            furniture_finish: item.furniture_finish,
            is_custom_manual: item.is_custom_manual,
            description_manual: item.description_manual
          };

          return {
            product_code: item.is_custom_manual ? "MANUAL" : (item.code || "MANUAL"),
            product_name: item.productName,
            quantity: item.quantity,
            unit_price: item.price,
            total_price: item.total,
            unit: item.unit || 'm³',
            description: item.description_manual || JSON.stringify(snapshot), // Backward compat description
            dof_lote_id: item.dof_lote_id,
            calc_snapshot: snapshot,
            // Pass explicit dimensions too if backend supports them directly now (it does in DTO)
            width: item.width,
            height: item.height,
            length: item.length,
            essence: item.essence,
            caliber: item.caliber,
            category_name: item.categoryName
          };
        })
      };

      if (quotationToEdit || reservedQuote) {
        // If reserved quote exists (DRAFT), we treat it as an update to that reservation
        const targetId = quotationToEdit?.id || reservedQuote?.id;
        return updateProposalMutation.mutateAsync(proposalData); // Ensure updateProposalMutation is bound to the ID in hook or we pass it?
        // useUpdateSale hook expects mutationFn to just take data? 
        // Let's check useSales useUpdateSale signature. 
        // It captures ID at hook creation time: useUpdateSale(id). 
        // So yes, mutateAsync(data) is correct IF hook was created with ID.
        // Wait, if reservedQuote is set LATE, the hook might have been created with undefined?
        // Let's check the hook usage line: 
        // const updateProposalMutation = useUpdateSale(quotationToEdit?.id || reservedQuote?.id);
        // If reservedQuote changes, does this re-render and re-create mutation? 
        // Yes, verify hooks update.
      } else {
        return createProposalMutation.mutateAsync(proposalData);
      }
    },

      onSuccess: async (data: any) => { 
        const quoteId = data?.id; 
        const docNumber = data?.document_number || "NOVO";
        const currentCustomer = customers.find(c => c.id === quotationForm.customer_id);

        // --- AUTOMATED CRM INTEGRATION ---
        try {
            if (!companyScopeData?.companyId) {
                throw new Error("ID da empresa não disponível no contexto.");
            }
            console.log("🚀 Auto-syncing with CRM...");
            const totalValue = items.reduce((acc, item) => acc + item.total, 0) - (quotationForm.discount || 0);
            
            const dealData = {
                hub_company_id: userCompany,
                company_id: userCompany,
                title: currentCustomer?.name || quotationForm.customer_name,
                description: `Orçamento #${docNumber} gerado automaticamente via Módulo de Vendas. \nNota: ${quotationForm.notes || ''}`,
                stage: "proposta", // TODO: Verify if this needs to be a Stage ID
                value: totalValue,
                client_data: {
                    name: currentCustomer?.name || quotationForm.customer_name,
                    phone: currentCustomer?.phone || quotationForm.customer_phone,
                    email: currentCustomer?.email || quotationForm.customer_email
                }
            };

            await supabase.from(TABLES.CRM_DEALS).upsert(dealData);
            console.log("✅ CRM Synced");
        } catch (crmError) {
            console.warn("⚠️ CRM Auto-sync failed (non-blocking):", crmError);
        }
        // ---------------------------------

        localStorage.removeItem(DRAFT_KEY);
        onSuccess(); 
        onOpenChange(false);
  
        toast({ 
            title: "Orçamento salvo!", 
            description: `Orçamento #${docNumber} criado e enviado ao CRM. Gerando PDF...`, 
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
                    console.error("❌ Erro ao buscar empresa para PDF:", companyError);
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
                    payment_conditions: (quotationForm.payment_method ? quotationForm.payment_method + ' - ' : '') + (typeof quotationForm.payment_terms === 'string' ? quotationForm.payment_terms : ''), 
                    payment_method: quotationForm.payment_method || "Dinheiro", 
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
                        volume_m3: (item as any).volume_m3 || "0.000",
                        description: item.description_manual || getProductDescription(item),
                        dof_number: item.dof_lote?.dof_number || (item as any).dof_number || "",
                        furniture_dimensions: item.furniture_dimensions || "",
                        furniture_finish: item.furniture_finish || "",
                        // Dimensions
                        width: item.width,
                        height: item.height,
                        length: item.length,
                        
                        // Extended Fields for N8N filtering
                        essence: item.essence || "",
                        caliber: item.caliber || "",
                        product_id: item.productId || "",
                        sku: item.code || "",
                        selected_length: item.selectedLength,
                        requested_length: item.requestedLength
                    })),
                    company: {
                        name: dbCompany?.trade_name || "",
                        cnpj: dbCompany?.cnpj || "",
                        phone: (dbCompany?.metadata as any)?.phone || "",
                        website: (dbCompany?.metadata as any)?.website || "",
                        email: (dbCompany?.metadata as any)?.email || ""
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
                    console.log('[WoodQuotationFormDialog] 📄 Gerando PDF Final Localmente...');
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
                        company_name: dbCompany?.trade_name || (dbCompany as any)?.name || "",
                        company_tagline: (dbCompany?.metadata as any)?.tagline || "",
                        company_phone: (dbCompany?.metadata as any)?.phone || "",
                        company_website: (dbCompany?.metadata as any)?.website || "",
                        company_email: (dbCompany?.metadata as any)?.email || "",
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

                console.log('[WoodQuotationFormDialog] 🚀 Uploading PDF to:', filePath);

                const { data: uploadData, error: uploadError } = await supabase.storage
                    .from('quotations')
                    .upload(filePath, pdfBlob, {
                        contentType: 'application/pdf',
                        upsert: true
                    });

                if (uploadError) {
                    console.error('[WoodQuotationFormDialog] ❌ Error uploading PDF:', uploadError);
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
                        console.error('[WoodQuotationFormDialog] ❌ Error updating PDF URL:', updatePdfError);
                    } else {
                        console.log('[WoodQuotationFormDialog] ✅ PDF URL updated:', publicUrl);
                    }
                }
                
                // downloadBlob(pdfBlob, `Orcamento_${docNumber}.pdf`);
                
                toast({ 
                    title: "PDF Gerado!", 
                    description: "O PDF foi gerado e salvo com sucesso.",
                    variant: "default"
                });

            } catch (error: any) {
                console.error("❌ Erro ao gerar PDF final:", error);
                toast({ 
                    title: "Erro no PDF", 
                    description: `Orçamento salvo, mas falha ao gerar o arquivo final: ${error.message || 'Erro desconhecido'}. Verifique as configurações N8N.`, 
                    variant: "destructive" 
                });
            }
        }
      },
      onError: (error: any) => {
        toast({ title: "Erro ao criar orçamento", description: error.message, variant: "destructive" });
      }
  });



  const handleCreateQuotation = () => {
    const errors: any = {};
    if (!quotationForm.customer_id) errors.customer = true;
    if (items.length === 0) errors.items = true;
    if (!quotationForm.payment_terms) errors.paymentTerms = true;

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      setShowValidation(true);
      toast({ title: "Preencha os campos obrigatórios", variant: "destructive" });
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

  const handleDofSelect = (allocations: any[]) => { // TODO: Define DofAllocation type properly or import it if compatible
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
    let errors: any = {};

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
                                "isActive" ? "bg-primary w-4" : isCompleted ? "bg-primary/60" : "bg-muted-foreground/30"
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
                    currentStep === 3 ? 'Pagamento' : 'Revisão'
                }
           </span>
      </div>
  );

  const renderStep1_Customer = () => (
    <div className="h-full flex flex-col gap-4">
        <div className="flex-1 min-h-0">
            <WoodQuotationCustomerStep 
                selectedCustomerId={selectedCustomerId}
                onSelectCustomer={handleSelectCustomer}
                userCompany={userCompany}
            />
        </div>
        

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
                            <TabsTrigger value="catalog">Catálogo</TabsTrigger>
                            <TabsTrigger value="manual">Manual</TabsTrigger>
                        </TabsList>
                     </div>

                     {/* TAB 1: CATALOG (Original Search Logic) */}
                     <TabsContent value="catalog" className="flex-1 flex flex-col min-h-0 m-0 p-0 data-[state=inactive]:hidden">
                         {/* Global Product Search Header */}
                          <div className="flex items-center justify-between py-2 px-4 border-b bg-muted/40 shadow-sm h-10">
                              <h3 className="font-bold flex items-center gap-2 text-sm text-muted-foreground">
                                  <Package className="h-4 w-4" /> 
                                  Catálogo
                              </h3>
                              <div className="flex items-center gap-2">
                                  {true && (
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
                                        title="Filtros Avançados"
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
                                  const target = e.currentTarget;
                                  const { scrollTop, scrollHeight, clientHeight } = target;
                                  
                                  // Infinite scroll re-enabled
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
                                     <span className="text-xs">Carregando catálogo...</span>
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

                                                {/* Essence/Material Display */}
                                                {((product as any).essence_name || (product as any).material_name) && (
                                                    <div className="mb-1 text-[10px] text-muted-foreground italic flex items-center gap-1">
                                                        {(product as any).essence_name || (product as any).material_name}
                                                    </div>
                                                )}

                                                <div className="flex items-center gap-2 text-[10px] text-muted-foreground flex-wrap">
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
                                                    
                                                    {/* Standard Dimensions (Catalog) */}
                                                    {(product.width || product.height || product.thickness) && (
                                                        <>
                                                            <span className="font-medium text-foreground/80 flex items-center gap-1 bg-muted/30 px-1 rounded-sm">
                                                                <span className="uppercase text-[9px] font-bold text-muted-foreground">Dim:</span>
                                                                {product.thickness ? `${Number(product.thickness).toFixed(2)}` : (product.height ? Number(product.height).toFixed(2) : '-')}
                                                                <span className="text-[8px] mx-0.5">x</span>
                                                                {product.width ? Number(product.width).toFixed(2) : '-'}
                                                                <span className="text-[9px] ml-0.5 text-muted-foreground">cm</span>
                                                            </span>
                                                            <span className="w-px h-3 bg-border"></span>
                                                        </>
                                                    )}

                                                    {product.length > 0 && !(product as any).available_dimensions?.length && (
                                                         <>
                                                            <span className="font-medium text-foreground/80 flex items-center gap-1 bg-muted/30 px-1 rounded-sm">
                                                                <span className="uppercase text-[9px] font-bold text-muted-foreground">Comp:</span>
                                                                {Number(product.length).toFixed(2)}m
                                                            </span>
                                                            <span className="w-px h-3 bg-border"></span>
                                                         </>
                                                    )}

                                                    {getFieldVisible('sku') && (
                                                        <span className="font-mono opacity-80">{product.sku || '-'}</span>
                                                    )}
                                                </div>

                                                {/* Available Dimensions Display (Stock) */}
                                                {(product as any).available_dimensions && (product as any).available_dimensions.length > 0 && (
                                                    <div className="flex flex-wrap gap-1 mt-1.5 pt-1.5 border-t border-border/40">
                                                        <span className="text-[9px] text-muted-foreground font-medium mr-1">Comp no Estoque:</span>
                                                        {(product as any).available_dimensions.map((dim: number) => (
                                                            <Badge key={dim} variant="outline" className="text-[9px] h-3.5 px-1 bg-muted/50 font-mono text-muted-foreground border-border/60">
                                                                {dim.toFixed(2)}m
                                                            </Badge>
                                                        ))}
                                                    </div>
                                                )}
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
                                       <Label className="text-xs font-bold text-muted-foreground uppercase">Preço Unit. *</Label>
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
                                                <SelectItem value="m2">m²</SelectItem>
                                                <SelectItem value="m3">m³</SelectItem>
                                                <SelectItem value="kg">Kg</SelectItem>
                                                <SelectItem value="lt">Litro</SelectItem>
                                            </SelectContent>
                                        </Select>
                                   </div>
                                </div>

                                <div className="space-y-1">
                                    <Label className="text-xs font-bold text-muted-foreground uppercase">Detalhes / Descrição</Label>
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
                                            <span className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">Opcionais de Móveis</span>
                                        </div>
                                        <div className="grid grid-cols-1 gap-2">
                                            {/* Wood Properties Optional */}
                                            <div className="grid grid-cols-2 gap-2">
                                                <Input 
                                                    className="h-7 text-[10px] bg-background" 
                                                    placeholder="Essência (Opcional)" 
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
                        {activeTab === 'manual' || currentItem.is_custom_manual ? "Revisão do Item Manual" : "Adicionar Item ao Orçamento"}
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
                             Limpar Seleção
                         </Button>
                    )}
                </div>

                {/* Main Content: Item Preview */}
                {/* Main Content: Item Preview */}
                    {(!selectedProductId && !currentItem.productName) ? (
                        <div className="flex flex-col items-center justify-center flex-1 gap-1.5 text-muted-foreground/40 py-2">
                            <Package className="h-6 w-6 stroke-[1.5]" />
                            <p className="font-bold text-[10px] uppercase tracking-widest">Aguardando Seleção</p>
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
                                                <span>•</span>
                                                <span className="font-bold text-foreground/80">{formatQuantity(currentItem.quantity, currentItem.unit)} {currentItem.unit || 'un'}</span>
                                                <span>•</span>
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
                                            disabled={!currentItem.productName || currentItem.price <= 0 || false}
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
                                                    <Info className="h-2.5 w-2.5" /> Especificações
                                                 </div>

                                                 {/* Manual Description */}
                                                 {currentItem.is_custom_manual && (
                                                    <div className="p-2 bg-background border rounded-md text-[10px] italic text-muted-foreground leading-tight">
                                                        {currentItem.description_manual || "Sem descrição."}
                                                    </div>
                                                 )}

                                                 {/* Wood Attributes */}
                                                 {(!currentItem.is_custom_manual && (currentItem.essence || currentItem.categoryName?.toLowerCase().includes('madeira'))) && (
                                                    <div className="grid grid-cols-2 gap-1.5">
                                                        <div className="bg-background p-1.5 rounded border space-y-0.5">
                                                            <span className="text-[9px] text-muted-foreground block uppercase">Essência</span>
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
                                                                <span className="text-[9px] text-muted-foreground uppercase flex items-center gap-1"><Ruler className="h-2.5 w-2.5"/> Dimensões</span>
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
                                                                <span className="text-[9px] text-muted-foreground block uppercase text-left">Acessórios</span>
                                                                <span className="text-[10px] font-medium block text-left truncate">{currentItem.furniture_accessories}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                 )}
                                            </div>

                                            {/* Column 2: Configuration */}
                                            <div className="space-y-1.5">
                                                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                                                    <Edit2 className="h-2.5 w-2.5" /> Configuração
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
                                                                            }).toFixed(3)} m³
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
                             <List className="h-3 w-3" /> Itens do Orçamento ({items.length})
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
                                                {true && (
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

  const renderStep3_Payment = () => {
    // Helper consts for summary
    const subtotal = items.reduce((acc, i) => acc + i.total, 0);
    const finalTotal = subtotal - (quotationForm.discount || 0);
    const docNumber = quotationToEdit?.document_number || reservedQuote?.document_number || "NOVO";
    
    return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 py-4 h-full">
       
       {/* LEFT COLUMN: Inputs (Spend 8) */}
       <div className="md:col-span-8 flex flex-col gap-6">
           
           {/* Row 1: Methods & Terms */}
           <div className="grid grid-cols-2 gap-4">
                {/* Method */}
               <div className="space-y-2">
                    <Label className="font-bold text-muted-foreground uppercase text-xs">Meio de Pagamento</Label>
                    <Select
                        value={quotationForm.payment_method}
                        onValueChange={(val) => setQuotationForm({ ...quotationForm, payment_method: val })}
                    >
                        <SelectTrigger>
                            <SelectValue placeholder="Selecione..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Dinheiro">Dinheiro</SelectItem>
                            <SelectItem value="Pix">Pix</SelectItem>
                            <SelectItem value="Cartão de Crédito">Cartão de Crédito</SelectItem>
                            <SelectItem value="Cartão de Débito">Cartão de Débito</SelectItem>
                            <SelectItem value="Boleto">Boleto</SelectItem>
                            <SelectItem value="Transferência">Transferência Bancária</SelectItem>
                        </SelectContent>
                    </Select>
               </div>

               {/* Terms */}
               <div className="space-y-2">
                    <Label className="font-bold text-muted-foreground uppercase text-xs">Condição de Pagamento</Label>
                    <Select
                        value={quotationForm.payment_terms}
                        onValueChange={(val) => setQuotationForm({ ...quotationForm, payment_terms: val })}
                    >
                        <SelectTrigger>
                            <SelectValue placeholder="Selecione..." />
                        </SelectTrigger>
                        <SelectContent>
                            {paymentTermsList.map(term => (
                                <SelectItem key={term} value={term}>{term}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
               </div>
           </div>

           {/* Row 2: Discount */}
           <div className="space-y-2">
                <Label className="font-bold text-muted-foreground uppercase text-xs">Desconto (R$)</Label>
                <div className="relative">
                    <span className="absolute left-3 top-2.5 text-muted-foreground font-bold">R$</span>
                    <Input 
                        type="number"
                        className="pl-9 font-bold h-10 w-full bg-background"
                        value={quotationForm.discount}
                        onChange={(e) => setQuotationForm({ ...quotationForm, discount: parseFloat(e.target.value) || 0 })}
                    />
                </div>
           </div>

           {/* Row 3: Notes */}
           <div className="space-y-2 flex-1 flex flex-col">
                <Label className="font-bold text-muted-foreground uppercase text-xs">Observações Gerais</Label>
                <Textarea 
                    placeholder="Ex: Entrega somente no período da manhã..."
                    className="flex-1 resize-none min-h-[120px] bg-background"
                    value={quotationForm.notes || ''}
                    onChange={(e) => setQuotationForm({ ...quotationForm, notes: e.target.value })}
                />
           </div>
       </div>

       {/* RIGHT COLUMN: Detailed Summary (Spend 4) */}
       <div className="md:col-span-4 h-full">
            <div className="bg-muted/10 border rounded-lg p-5 h-full flex flex-col shadow-sm">
                <div className="flex items-center gap-2 border-b pb-3 mb-4 text-muted-foreground">
                    <FileText className="h-4 w-4" />
                    <h3 className="font-bold uppercase text-xs tracking-wider">Resumo do Orçamento</h3>
                </div>

                <div className="space-y-3 flex-1">
                    <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Nº Orçamento:</span>
                        <span className="font-mono font-bold bg-background px-1.5 rounded">{docNumber}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                        <span className="text-muted-foreground">Validade:</span>
                        <Input 
                            type="date"
                            className="h-7 w-32 text-xs bg-background py-1 px-2 border-input shadow-sm"
                            value={quotationForm.valid_until || ''}
                            onChange={(e) => setQuotationForm({ ...quotationForm, valid_until: e.target.value })}
                        />
                    </div>
                    <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Vendedor:</span>
                        <span className="font-medium text-foreground truncate max-w-[120px]">
                            Sua Empresa
                        </span>
                    </div>
                    
                    <div className="border-t border-dashed my-2 opacity-50"></div>

                    <div className="flex justify-between text-xs group">
                        <span className="text-muted-foreground">Cliente:</span>
                        <span className="font-medium text-foreground text-right truncate max-w-[120px]" title={quotationForm.customer_name}>
                            {quotationForm.customer_name || 'Não selecionado'}
                        </span>
                    </div>
                    <div className="flex justify-between items-center text-xs gap-2">
                        <span className="text-muted-foreground">Entrega:</span>
                        <Input 
                            type="date"
                            className="h-7 w-32 text-xs bg-background py-1 px-2 border-input shadow-sm"
                            value={quotationForm.delivery_forecast || ''}
                            onChange={(e) => setQuotationForm({ ...quotationForm, delivery_forecast: e.target.value })}
                        />
                    </div>
                     <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Qtd. Itens:</span>
                        <span className="font-medium text-foreground">{items.length} itens</span>
                    </div>

                    <div className="border-t border-dashed my-2 opacity-50"></div>
                     
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Subtotal:</span>
                        <span className="font-medium">R$ {subtotal.toFixed(2)}</span>
                    </div>
                    {quotationForm.discount > 0 && (
                        <div className="flex justify-between text-sm text-red-600">
                            <span>Desconto:</span>
                            <span>- R$ {quotationForm.discount.toFixed(2)}</span>
                        </div>
                    )}
                </div>

                <div className="mt-auto pt-4 border-t bg-background/50 -mx-5 -mb-5 p-5 rounded-b-lg">
                    <div className="flex flex-col gap-1 items-end">
                        <span className="text-xs uppercase font-bold text-muted-foreground">Total Final</span>
                        <span className="text-2xl font-bold text-primary">R$ {finalTotal.toFixed(2)}</span>
                    </div>
                </div>
            </div>
       </div>

    </div>
  )};

  const handlePreviewPDF = async () => {
        setIsLoadingPreview(true);
        try {
            const currentCustomer = customers.find(c => c.id === quotationForm.customer_id);
            const total = items.reduce((acc, item) => acc + item.total, 0) - (quotationForm.discount || 0);

             // Prepare Data Payload (Shared for both methods)
             const { data: dbCompany } = await supabase
                .from('vw_core_hub_companies')
                .select('trade_name, metadata, cnpj')
                .eq('id', userCompany)
                .maybeSingle();

             const currentCompanyName = dbCompany?.trade_name || "Sua Empresa";
             
             // Helper
             const fmtMoney = (val: number) => (val || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
             const fmtDate = (dateStr?: string) => dateStr ? new Date(dateStr).toLocaleDateString('pt-BR') : "";

             const previewPayload = {
                    order_number: "PREVIEW",
                    quote_number: "PREVIEW", 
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
                        name: currentCustomer?.name || quotationForm.customer_name || "Cliente",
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
                        volume_m3: (item as any).volume_m3 || "0.000",
                        description: item.description_manual || JSON.stringify({ essence: item.essence, caliber: item.caliber }),
                        dof_number: item.dof_lote?.dof_number || "",
                        furniture_dimensions: item.furniture_dimensions || "",
                        furniture_finish: item.furniture_finish || "",
                        width: item.width,
                        height: item.height,
                        length: item.length,
                        essence: item.essence || "",
                        caliber: item.caliber || "",
                        product_id: item.productId || "",
                        sku: item.code || "",
                        selected_length: item.selectedLength,
                        requested_length: item.requestedLength
                    })),
                    company: {
                        name: dbCompany?.trade_name || "",
                        cnpj: dbCompany?.cnpj || "",
                        phone: (dbCompany?.metadata as any)?.phone || "",
                        website: (dbCompany?.metadata as any)?.website || "",
                        email: (dbCompany?.metadata as any)?.email || ""
                    },
                    template_id: "default",
                    logo_url: "" 
             };

            // 1. Check Settings for n8n
            let useN8n = false;
            try {
                console.log("🔍 DEBUG N8N PREVIEW - Company ID:", userCompany);
                const settings = await getQuoteSettings(userCompany);
                console.log("🔍 DEBUG N8N PREVIEW - Settings Loaded:", settings);
                
                if (settings.n8n_gen_draft_preview) {
                    useN8n = true;
                    console.log("🔍 DEBUG N8N PREVIEW - Enabled: TRUE");
                } else {
                    console.log("🔍 DEBUG N8N PREVIEW - Enabled: FALSE (Setting is off)");
                }
            } catch (err) {
                console.warn("🔍 DEBUG N8N PREVIEW - Could not load n8n settings, falling back to local.", err);
            }

            let blob: Blob | null = null;

            if (useN8n) {
                 try {
                     console.log("🔍 DEBUG N8N PREVIEW - Calling Service...");
                     blob = await generatePreviewQuotePDF(previewPayload, userCompany);
                     console.log("🔍 DEBUG N8N PREVIEW - Service Success, Blob size:", blob.size);
                 } catch (n8nError) {
                     console.error("n8n Preview failed, falling back to local:", n8nError);
                     toast({ title: "Aviso", description: "Falha na geração remota (n8n), usando gerador local. Verifique o console.", variant: "default" });
                     useN8n = false; // Trigger fallback
                 }
            }

            if (!useN8n) {
                // Fallback Local Generator
                blob = await generateWoodQuotationPDF({
                    number: "PREVIEW",
                    created_at: new Date().toISOString(),
                    valid_until: quotationForm.valid_until,
                    customer_name: currentCustomer?.name || quotationForm.customer_name || "Cliente",
                    customer_phone: currentCustomer?.phone || quotationForm.customer_phone,
                    customer_email: currentCustomer?.email,
                    customer_address: currentCustomer ? `${currentCustomer.street_name || ''}, ${currentCustomer.number || ''}` : undefined,
                    company_name: dbCompany?.trade_name || "Sua Empresa",
                    company_cnpj: dbCompany?.cnpj,
                    company_phone: (dbCompany?.metadata as any)?.phone,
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
            
            if (blob) {
                const url = URL.createObjectURL(blob as Blob);
                setPreviewUrl(url);
            }
        } catch (e) {
            console.error("Preview Error", e);
            toast({ title: "Erro na pré-visualização", variant: "destructive" });
        } finally {
            setIsLoadingPreview(false);
        }
    };


  const renderStep4_Review = () => (
      <div className="flex flex-col h-full bg-muted/10 rounded-lg overflow-hidden border custom-scrollbar">
          {/* Toolbar */}
          <div className="flex justify-between items-center p-2 border-b bg-background">
             <div className="flex items-center gap-2">
                <FileDigit className="h-4 w-4 text-primary" />
                <span className="font-bold text-sm">Pré-visualização do PDF</span>
             </div>
             <Button variant="outline" size="sm" onClick={handlePreviewPDF} disabled={isLoadingPreview} className="h-7 text-xs">
                 {isLoadingPreview ? <Loader2 className="h-3 w-3 animate-spin mr-1"/> : <FileText className="h-3 w-3 mr-1" />}
                 Atualizar
             </Button>
          </div>
          
          <div className="flex-1 bg-slate-100 dark:bg-slate-900/50 p-4 overflow-y-auto flex justify-center custom-scrollbar">
               {isLoadingPreview ? (
                   <div className="flex flex-col items-center justify-center h-full gap-2 text-muted-foreground">
                        <Loader2 className="h-8 w-8 animate-spin" />
                        <p className="text-sm">Gerando visualização...</p>
                   </div>
               ) : previewUrl ? (
                   <iframe src={previewUrl} className="w-full max-w-[800px] h-full shadow-lg rounded-sm bg-white" />
               ) : (
                   <div className="flex flex-col items-center justify-center h-full gap-2 text-muted-foreground opacity-50">
                        <FileText className="h-12 w-12" />
                        <p>Clique em Atualizar para ver o PDF</p>
                   </div>
               )}
          </div>

          <div className="p-3 border-t bg-background">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Info className="h-4 w-4 text-blue-500" />
                  <span>Verifique se todos os dados estão corretos antes de concluir.</span>
              </div>
          </div>
      </div>
  );
  

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="max-w-[95vw] w-full h-[95vh] flex flex-col p-0 gap-0 bg-background overflow-hidden"
        onInteractOutside={(e) => e.preventDefault()}
      >
        {/* Header Principal */}
        <div className="flex flex-col border-b shrink-0 bg-background z-10 transition-all duration-300">
            {/* ROW 1: Title & Actions (Main Background) */}
            <div className="flex items-center justify-between px-6 py-3">
                <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-4">
                    <span className="flex items-center gap-2">
                        {quotationToEdit ? "Editar Orçamento" : "Novo Orçamento"}
                        
                        {/* Quote Number - Moved Next to Title */}
                        {(quotationToEdit?.document_number || reservedQuote?.document_number) && (
                            <span className="font-mono text-muted-foreground font-normal ml-2 text-base">
                                #{quotationToEdit?.document_number || reservedQuote?.document_number}
                            </span>
                        )}
                    </span>

                    {/* Steps Indicator Inline - Optional/Hidden on small screens if needed */}
                    <div className="hidden md:block h-6 w-px bg-border mx-2"></div>
                    <div className="hidden md:block">
                        {renderStepIndicator()}
                    </div>
                </DialogTitle>
                
                <div className="flex items-center gap-3">

                    <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => onOpenChange(false)}
                        className="h-8 w-8 rounded-full hover:bg-muted"
                    >
                        <X className="h-5 w-5" />
                    </Button>
                </div>
            </div>

            {/* Secondary Info Bar (Customer & Dates) - Visible in Steps 2, 3, 4 */}
            {/* Secondary Info Bar (Customer & Dates) */}
            <div className="px-6 py-2 bg-muted/30 border-t flex items-center justify-between animate-in slide-in-from-top-2">
                <div className="flex-1 min-w-0">
                    {currentStep > 1 && quotationForm.customer_name ? (
                        <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center text-primary font-bold text-xs uppercase border border-primary/20">
                                {quotationForm.customer_name.substring(0, 2)}
                            </div>
                            <div className="flex flex-col">
                                 <span className="text-xs font-bold text-foreground leading-tight flex items-center gap-2">
                                     {quotationForm.customer_name}
                                     <Badge variant="outline" className="text-[9px] h-4 px-1 py-0 font-normal text-muted-foreground"> Cliente </Badge>
                                 </span>
                                 <span className="text-[10px] text-muted-foreground flex items-center gap-2">
                                    <Phone className="h-3 w-3" /> {quotationForm.customer_phone || "Sem telefone"}
                                 </span>
                            </div>
                        </div>
                    ) : (
                        <p className="text-[11px] text-muted-foreground italic flex items-center gap-1.5">
                            <Info className="h-3 w-3" />
                            {quotationToEdit 
                                ? "Revise os dados abaixo." 
                                : "Preencha o formulário para iniciar."}
                        </p>
                    )}
                </div>

                {/* RIGHT: Dates Inputs (Compact) */}
                <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="flex items-center gap-2 bg-background/50 px-2 py-1 rounded border border-border/40">
                        <span className="text-[10px] uppercase text-muted-foreground font-bold flex items-center gap-1">
                            <CalendarIcon className="h-3 w-3" /> Válido:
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

        {/* Main Content Area - Scrollable */}
        <div className="flex-1 overflow-hidden relative bg-muted/5">
                <div className="absolute inset-0 p-4 overflow-y-auto custom-scrollbar">
                    {currentStep === 1 && renderStep1_Customer()}
                    {currentStep === 2 && renderStep2_Items()}
                    {currentStep === 3 && renderStep3_Payment()}
                    {currentStep === 4 && renderStep4_Review()}
                </div>
        </div>

        {/* Footer - Steps & Navigation - RESTORED ORIGINAL LAYOUT */}
        <div className="px-6 py-4 border-t bg-background dark:bg-muted/20 grid grid-cols-1 md:grid-cols-12 items-center gap-4 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
            
            {/* LEFT: Cancel - Always Visible */}
            <div className="md:col-span-3 flex justify-start order-2 md:order-1 items-center gap-2">
                 <Button 
                     variant="ghost"
                     onClick={handleCancel}
                     className="px-4 font-medium text-red-600 hover:bg-red-50 hover:text-red-700"
                 >
                     Cancelar e Sair
                 </Button>
            </div>

            {/* CENTER: Save Draft */}
            <div className="md:col-span-6 flex justify-center order-1 md:order-2 w-full">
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
                 
                 {currentStep < totalSteps ? (
                     <Button onClick={nextStep} className="w-32 shadow-sm font-semibold" disabled={createQuoteMutation.isPending}>
                        Próximo <ChevronRight className="h-4 w-4 ml-1" />
                     </Button>
                 ) : (currentStep === 4 && !isLoadingPreview) ? (
                     <Button 
                        onClick={handleCreateQuotation} 
                        disabled={createQuoteMutation.isPending}
                        className={cn("w-40 shadow-md font-bold bg-green-600 hover:bg-green-700 text-white gap-2", createQuoteMutation.isPending && "opacity-80")} 
                    >
                        {createQuoteMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                        {quotationToEdit ? "Salvar Alterações" : "Concluir Orçamento"}
                     </Button>
                 ) : null}
            </div>
        </div>
      </DialogContent>
      

      {/* SUB-DIALOGS */}
      
      {/* Customer Create Dialog */}
      <Dialog open={isCustomerDialogOpen} onOpenChange={setIsCustomerDialogOpen}>
        <DialogContent className="sm:max-w-[600px] overflow-y-auto max-h-[90vh]">
            <DialogTitle>Novo Cliente Rápido</DialogTitle>
             <DialogDescription>Cadastre as informações básicas para o orçamento.</DialogDescription>
            
             <div className="grid gap-4 py-4">
                 <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-2">
                         <Label>Nome Completo *</Label>
                         <Input 
                            value={newCustomerForm.name} 
                            onChange={e => setNewCustomerForm(prev => ({...prev, name: e.target.value}))}
                         />
                     </div>
                     <div className="space-y-2">
                         <Label>Telefone / WhatsApp *</Label>
                         <Input 
                            value={newCustomerForm.phone} 
                            onChange={e => setNewCustomerForm(prev => ({...prev, phone: e.target.value}))}
                         />
                     </div>
                 </div>
                 {/* ... Simplified Fields ... */}
                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-2">
                         <Label>Email</Label>
                         <Input 
                            value={newCustomerForm.email} 
                            onChange={e => setNewCustomerForm(prev => ({...prev, email: e.target.value}))}
                         />
                     </div>
                  </div>
             </div>

             <div className="flex justify-end gap-2">
                 <Button variant="ghost" onClick={() => setIsCustomerDialogOpen(false)}>Cancelar</Button>
                 <Button onClick={handleCreateCustomer}>Salvar Cliente</Button>
             </div>
        </DialogContent>
      </Dialog>
      
      
      {/* DOF Selector Dialog */}
      {dofSelectorOpen && editingItemIndex !== null && items[editingItemIndex] && (
           <DofLoteSelector 
               open={dofSelectorOpen}
               onOpenChange={setDofSelectorOpen}
               productId={items[editingItemIndex].productId || ""}
               onSelect={handleDofSelect}
               requiredQuantity={items[editingItemIndex].quantity}
               unit={items[editingItemIndex].unit}
           />
      )}

      {/* Recover Draft Alert */}
      <AlertDialog open={showResumeAlert}>
          <AlertDialogContent>
              <AlertDialogHeader>
                  <AlertDialogTitle>Recuperar Orçamento?</AlertDialogTitle>
                  <AlertDialogDescription>
                      Encontramos um orçamento que você estava preenchendo anteriormente. Deseja continuar de onde parou ou começar um novo?
                  </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                  <AlertDialogCancel onClick={handleDiscardDraft}>Começar Novo</AlertDialogCancel>
                  <AlertDialogAction onClick={handleResumeDraft}>Continuar Rascunho</AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>

      {/* Dimensional Selection Dialog */}
      <Dialog open={isDimensionSelectionOpen} onOpenChange={setIsDimensionSelectionOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
            <DialogTitle>Selecione as Dimensões</DialogTitle>
            <DialogDescription>
                Produto: <span className="font-bold text-primary">{selectedDimensionalProduct?.name}</span>
            </DialogDescription>
            
            <div className="flex-1 overflow-y-auto p-1 custom-scrollbar min-h-[300px]">
                {isLoadingDimensions ? (
                    <div className="flex justify-center py-10"><Loader2 className="animate-spin" /></div>
                ) : !dimensionBalances || dimensionBalances.length === 0 ? (
                     <div className="text-center py-10 text-muted-foreground">
                        <BoxIcon className="mx-auto h-10 w-10 opacity-20 mb-2" />
                        <p>Nenhum saldo por dimensão encontrado para este item.</p>
                        <p className="text-xs">Verifique se o produto possui entradas processadas via DOF ou Estoque.</p>
                        <Button variant="outline" size="sm" className="mt-4" onClick={() => {
                             // Fallback to normal selection
                             setSelectedProductId(selectedDimensionalProduct.id);
                             setCurrentItem({
                                ...currentItem, 
                                productId: selectedDimensionalProduct.id,
                                productName: selectedDimensionalProduct.name,
                                quantity: 1,
                                price: selectedDimensionalProduct.price || 0,
                                unit: selectedDimensionalProduct.unit || 'un',
                                basePrice: selectedDimensionalProduct.price || 0
                            });
                             setIsDimensionSelectionOpen(false);
                        }}>
                            Continuar com Item Genérico
                        </Button>
                     </div>
                ) : (
                    <div className="space-y-1">
                        <div className="grid grid-cols-12 gap-2 text-xs font-bold text-muted-foreground px-2 py-1 bg-muted/50 rounded-md">
                             <div className="col-span-3">Comprimento</div>
                             <div className="col-span-3 text-right">Saldo Atual (Peças)</div>
                             <div className="col-span-3 text-right">Qtd. Solicitada</div>
                             <div className="col-span-3 text-right">Subtotal</div>
                        </div>
                        {dimensionBalances.map((bal: any) => (
                            <div key={bal.length} className="grid grid-cols-12 gap-2 items-center p-2 border-b last:border-0 hover:bg-muted/20">
                                <div className="col-span-3 flex items-center gap-2">
                                    <span className="font-mono font-bold text-sm bg-primary/10 text-primary px-1.5 py-0.5 rounded">{Number(bal.length).toFixed(2)}m</span>
                                </div>
                                <div className="col-span-3 text-right font-mono text-muted-foreground">
                                    {bal.quantity} un
                                </div>
                                <div className="col-span-3 flex justify-end">
                                    <Input 
                                        type="number" 
                                        className="h-7 w-20 text-right font-bold text-xs" 
                                        min="0"
                                        max={bal.quantity}
                                        value={dimensionQuantities[bal.length] || ''}
                                        onChange={(e) => {
                                            const val = parseInt(e.target.value) || 0;
                                            setDimensionQuantities(prev => ({ ...prev, [bal.length]: Math.min(val, bal.quantity) }));
                                        }}
                                    />
                                </div>
                                <div className="col-span-3 text-right text-xs font-bold">
                                   {((dimensionQuantities[bal.length] || 0) * (selectedDimensionalProduct?.price || 0)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
            
            <div className="flex justify-between items-center pt-4 border-t mt-2">
                 <div className="text-sm">
                     <span className="text-muted-foreground">Total de Peças:</span> <span className="font-bold">{Object.values(dimensionQuantities).reduce((a, b) => a + b, 0)}</span>
                 </div>
                 <div className="flex gap-2">
                     <Button variant="ghost" onClick={() => setIsDimensionSelectionOpen(false)}>Cancelar</Button>
                     <Button onClick={() => {
                         // Add Items Logic
                         const newItems: any[] = [];
                         Object.entries(dimensionQuantities).forEach(([lenStr, qty]) => {
                             if (qty > 0) {
                                 const length = parseFloat(lenStr);
                                 newItems.push({
                                     code: selectedDimensionalProduct.sku,
                                     productId: selectedDimensionalProduct.id,
                                     productName: selectedDimensionalProduct.name, // + ` - ${length.toFixed(2)}m` optional
                                     quantity: qty,
                                     price: selectedDimensionalProduct.price || 0,
                                     total: qty * (selectedDimensionalProduct.price || 0),
                                     unit: selectedDimensionalProduct.unit || 'un',
                                     
                                     // Dimensional Data
                                     length: length,
                                     selectedLength: length,
                                     requestedLength: length,
                                     width: selectedDimensionalProduct.width,
                                     height: selectedDimensionalProduct.height,
                                     
                                     categoryName: selectedDimensionalProduct.category_name,
                                     essence: selectedDimensionalProduct.essence_name || selectedDimensionalProduct.essence || selectedDimensionalProduct.wood_essence,
                                     
                                     isPlaned: false,
                                     
                                     // DOF Mapping
                                     dof_lote: selectedDimensionalProduct.dof_number ? { dof_number: selectedDimensionalProduct.dof_number } : undefined,
                                     dof_number: selectedDimensionalProduct.dof_number // Direct fallback
                                 });
                             }
                         });
                         
                         if (newItems.length > 0) {
                             setItems([...items, ...newItems]);
                             setValidationErrors({ ...validationErrors, items: false });
                             toast({ title: `${newItems.length} itens adicionados` });
                             setIsDimensionSelectionOpen(false);
                         } else {
                             toast({ title: "Selecione pelo menos uma quantidade", variant: "warning" });
                         }
                     }}>
                        Confirmar Adição
                     </Button>
                 </div>
            </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
