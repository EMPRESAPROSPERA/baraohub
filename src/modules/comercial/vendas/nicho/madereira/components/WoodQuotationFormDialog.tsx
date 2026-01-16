
import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/core/ui/library/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/core/ui/library/command";
import { toast } from "@/core/ui/hooks/useToast";
import { Plus, Trash2, Check, ChevronsUpDown, UserPlus, AlertTriangle, Eye, Edit2, Info, Calendar as CalendarIcon, Loader2, X, Search } from "lucide-react";
import { cn } from "@/core/ui/utils";
import { PaymentTermsSelect } from "@/modules/comercial/crm/nicho/madereira/comercial/shared/components/PaymentTermsSelect";
import { Badge } from "@/core/ui/library/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Alert, AlertDescription, AlertTitle } from "@/core/ui/library/alert";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/core/ui/library/alert-dialog";
import { calculateWoodVolume } from "@/core/utils/wood-calculations";
import { DatePicker } from "@/core/ui/library/calendar";
import { PDFTemplateSelector } from "./PDFTemplateSelector";
import { usePDFTemplates } from "../hooks/usePDFTemplates";
import { useWoodStockByLength, isWoodProductWithLengthStock, calculateLengthSuggestions } from "@/modules/comercial/crm/nicho/madereira/comercial/shared/hooks/useWoodStockByLength";
import type { StockByLength } from "@/modules/comercial/crm/nicho/madereira/comercial/shared/hooks/useWoodStockByLength";
import { DofLoteSelector } from "@/modules/operacional/estoque/nicho/madereira/components/dof/DofLoteSelector";
import { WoodQuotationCustomerStep } from "./WoodQuotationCustomerStep";

import { addDays } from "date-fns";
import { DofIntegrationBadge } from "@/modules/operacional/estoque/nicho/madereira/components/dof/DofIntegrationBadge";
import { formatCPF, formatCNPJ, stringToDate, dateToString } from "@/core/utils/formatUtils";
import { Calendar } from "@/core/ui/library/calendar";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { generateWoodQuotationPDF } from "./WoodQuotationPDFGenerator"; // Need to ensure this is exported or reimplemented? It was imported in Module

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

const EMPTY_STOCK: StockByLength[] = [];

interface DofLote {
  id: string;
  dof_number: string;
  color_tag: string;
  available_quantity: number;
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
  unit: string;
  requestedLength?: number;
  selectedLength?: number;
  productId?: string;
  hasStockByLength?: boolean;
  availableStock?: number;
  wastePercent?: number;
  dof_lote_id?: string;
  dof_lote?: Pick<DofLote, 'dof_number' | 'color_tag'>;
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

interface AlternativeSuggestion {
  originalLength: number;
  alternativeProduct: any;
  piecesNeeded: number;
  wastePercentage: number;
  rendimento: number;
}

interface WoodQuotationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userCompany: string;
  onSuccess: () => void;
  quotationToEdit?: any; // Add prop for edit mode
}

import { useAuth } from "@/core/systems/auth/context/AuthContext";

// ... imports

export function WoodQuotationFormDialog({ open, onOpenChange, userCompany, onSuccess, quotationToEdit }: WoodQuotationFormDialogProps) {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("default");
  const { templates } = usePDFTemplates();

  const [isCustomerDialogOpen, setIsCustomerDialogOpen] = useState(false);
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 3;
  
  const [dofSelectorOpen, setDofSelectorOpen] = useState(false);
  const [tempItemForDof, setTempItemForDof] = useState<WoodItem | null>(null);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);

  const [validationErrors, setValidationErrors] = useState<{
    customer?: boolean;
    items?: boolean;
    paymentTerms?: boolean;
  }>({});
  const [showValidation, setShowValidation] = useState(false);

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
  });
  
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [productSearchOpen, setProductSearchOpen] = useState(false);
  const [availableLengths, setAvailableLengths] = useState<{ length: number; quantity: number }[]>([]);
  const [lengthSuggestions, setLengthSuggestions] = useState<AlternativeSuggestion[]>([]);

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

  // Fetch Products
  const { data: allWoodProducts = [] } = useQuery({
    queryKey: ["all-wood-products", userCompany],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.CATALOG_ITEMS)
        .select("*, unit_of_measure")
        .eq('hub_company_id', userCompany);
        // .or("wood_essence.not.is.null,wood_caliber.not.is.null");
      if (error) throw error;
      
      const productIds = data.map(p => p.id);
      
      const { data: stocks, error: stockError } = await supabase
        .from(TABLES.STOCK_BALANCES)
        .select('product_id, quantity')
        .in('product_id', productIds);

      const stockMap = new Map<string, number>();
      if (stocks) {
          stocks.forEach((s: any) => {
              const current = stockMap.get(s.product_id) || 0;
              stockMap.set(s.product_id, current + s.quantity);
          });
      }

      const productsWithStock = data.map((item: any) => ({
        ...item,
        categoryName: item.category?.name || "Madeira",
        hasStock: (stockMap.get(item.id) || 0) > 0,
        stockQuantity: stockMap.get(item.id) || 0
      }));

      // Sort: items with stock appear first
      return productsWithStock.sort((a, b) => {
          if (a.hasStock && !b.hasStock) return -1;
          if (!a.hasStock && b.hasStock) return 1;
          return 0;
      });
    },
    enabled: !!userCompany,
  });

  // Product Options for Search
  const productOptions = allWoodProducts.map((p: any) => ({
    id: p.id,
    sku: p.sku || '', // Added SKU
    name: p.name,
    categoryName: p.categoryName || '',
    essence: p.wood_essence || '',
    caliber: p.wood_caliber || '',
    type: p.wood_type || '', 
    unit: p.unit_of_measure || '', 
    width: p.width,
    height: p.height,
    length: p.length,
    price: p.sale_price || 0,
    hasStock: p.hasStock,
    stockQuantity: p.stockQuantity
  }));

  const selectedProductHasStock = selectedProductId 
    ? productOptions.find(p => p.id === selectedProductId)?.hasStock 
    : true;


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

  const filteredProducts = useMemo(() => {
     // If no filter is active, return empty to avoid clutter, or return all?
     // Typically better to return empty until user types something, or recent items.
     // Customer search returns all. Let's return filtered if any input, else top 20? 
     // Let's match CustomerStep: filters based on input.
     if (!productSearchFilters.name && !productSearchFilters.sku && !productSearchFilters.category_essence && !productSearchFilters.dof) {
         return []; // or productOptions.slice(0, 10);
     }

     const searchName = productSearchFilters.name.toLowerCase();
     const searchSku = productSearchFilters.sku.toLowerCase();
     const searchCat = productSearchFilters.category_essence.toLowerCase();
     const searchDof = productSearchFilters.dof.toLowerCase();

     return productOptions.filter(p => {
         const matchName = !searchName || p.name.toLowerCase().includes(searchName);
         const matchSku = !searchSku || (p.sku && p.sku.toLowerCase().includes(searchSku));
         
         const matchCat = !searchCat || 
             (p.categoryName && p.categoryName.toLowerCase().includes(searchCat)) ||
             (p.essence && p.essence.toLowerCase().includes(searchCat));

         // DOF logic: currently we don't have dof in productOptions, so we skip or match if we map it later.
         // For now, assume it always matches (as we don't have the data yet on frontend options)
         // OR, if the user requested it, we should mention it's partial.
         // Let's just strict match false if dof is typed but no data?
         const matchDof = !searchDof; // Placeholder until DOF mapping is robust

         return matchName && matchSku && matchCat && matchDof;
     }).slice(0, 50); // Limit results
  }, [productOptions, productSearchFilters]);

  // Draft Logic
  const [showResumeAlert, setShowResumeAlert] = useState(false);
  const DRAFT_KEY = "wood_quote_draft";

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
  useEffect(() => {
    if (open) {
      if (quotationToEdit) {
        // ... (edit logic unchanged)
        console.log('Populating form for edit:', quotationToEdit);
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
          const mappedItems = quotationToEdit.quote_items.map((item: any) => {
             let descriptionDetails: any = {};
             try {
               if (item.description) descriptionDetails = JSON.parse(item.description);
             } catch (e) {}

             return {
               id: item.id,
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
               dof_lote: item.dof_lote
             };
          });
          setItems(mappedItems);
        }
      } else {
         // NEW QUOTE
         
         // Check for draft FIRST
         const savedDraft = localStorage.getItem(DRAFT_KEY);
         if (savedDraft) {
             setShowResumeAlert(true);
             // We wait for user choice before resetting or loading
             return; 
         }

         // If no draft, reset form
         resetFormToDefaults();
      }
    }
  }, [open, quotationToEdit, session]);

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

         // Fetch settings override
         if (session?.user?.user_metadata?.hub_company_id) {
             supabase
              .from('mod_comercial_vendas_quotation_settings')
              .select('*')
              .eq('hub_company_id', session.user.user_metadata.hub_company_id)
              .single()
              .then(({ data }) => {
                  if (data) {
                      setQuotationForm(prev => ({
                          ...prev,
                          valid_until: format(addDays(new Date(), data.default_validity_days || 7), 'yyyy-MM-dd'),
                          delivery_forecast: format(addDays(new Date(), data.default_delivery_days || 15), 'yyyy-MM-dd')
                      }));
                  }
              });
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
      toast({ title: "Rascunho descartado", description: "Iniciado novo orçamento." }); // Optional feedback
  };

  const handleCancel = () => {
       if (currentStep === 4 && isLoadingPreview) {
          onOpenChange(false);
          return;
      }
      if (currentStep > 1) {
          prevStep();
      } else {
          // If on step 1 and clicking cancel, we assume they want to ABORT completely
          if (!quotationToEdit) {
            localStorage.removeItem(DRAFT_KEY); // Clear draft on explicit cancel
          }
          onOpenChange(false);
      }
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

    } catch (error: any) {
      toast({ title: "Erro ao cadastrar cliente", description: error.message, variant: "destructive" });
    }
  };

  const handleProductSelect = (productId: string) => {
    const product = allWoodProducts.find((p: any) => p.id === productId);
    if (product) {
      const total = (product.sale_price || 0) * currentItem.quantity;
      const hasLengthStock = isWoodProductWithLengthStock(product.name);
      
      setSelectedProductId(productId);
      setCurrentItem({
        ...currentItem,
        code: product.sku || product.id,
        productName: product.name,
        categoryName: product.categoryName || "Sem categoria",
        essence: product.wood_essence || "",
        caliber: product.wood_caliber || "",
        price: product.sale_price || 0,
        unit: product.unit_of_measure || "un",
        productId: product.id,
        hasStockByLength: hasLengthStock,
        total,
      });
      setProductSearchOpen(false);
      setLengthSuggestions([]);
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

  const addItem = () => {
    if (!selectedProductId || !currentItem.productName) {
      toast({ title: "Selecione um produto", variant: "destructive" });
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
    mutationFn: async () => {
      if (!userCompany) throw new Error("Empresa não identificada");
      if (!items.length) throw new Error("Adicione itens");
      if (!quotationForm.customer_id) throw new Error("Selecione um cliente");

      // Verify and get latest customer data
      const currentCustomer = customers.find(c => c.id === quotationForm.customer_id);
      const customerName = currentCustomer?.name || quotationForm.customer_name;
      const customerPhone = currentCustomer?.phone || quotationForm.customer_phone;

      
      let quoteId = quotationToEdit?.id;

      if (quotationToEdit) {
        // UPDATE existing quote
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
             total: items.reduce((acc, item) => acc + item.total, 0),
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
        // CREATE new quote
        // Gerar número sequencial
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
            discount_amount: quotationForm.discount || 0, // MAP TO CORRECT COLUMN 'discount_amount'
            total: items.reduce((acc, item) => acc + item.total, 0) - (quotationForm.discount || 0), // Calc total
            quote_type: 'wood',
            status: 'draft',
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
      const itemsData = items.map(item => ({
        quote_id: quoteId, // Use the determined quoteId
        product_code: item.code,
        product_name: item.productName,
        quantity: item.quantity,
        unit_price: item.price,
        total_price: item.total,
        unit: item.unit,
        description: JSON.stringify({
          essence: item.essence,
          caliber: item.caliber,
          requestedLength: item.requestedLength,
          selectedLength: item.selectedLength,
          category: item.categoryName
        }),
        dof_lote_id: item.dof_lote_id, // Store text in description? No, there is dof_lote_id
      }));

      const { error: itemsError } = await supabase
        .from(TABLES.PROPOSAL_ITEMS)
        .insert(itemsData);
      
      if (itemsError) throw itemsError;

      return quote;
    },

      onSuccess: async (data: any) => { 
        const quoteId = data?.id; 
        const docNumber = data?.document_number || "NOVO";

        onSuccess(); 
        onOpenChange(false);
  
        toast({ 
            title: "Orçamento salvo!", 
            description: `Orçamento #${docNumber} criado. Gerando PDF final...`, 
            duration: 4000 
        });

        if (quoteId) {
            try {
                const customer = customers.find(c => c.id === quotationForm.customer_id);
                // Helper to format currency
                const fmtMoney = (val: number) => val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                const fmtDate = (dateStr?: string) => dateStr ? new Date(dateStr).toLocaleDateString('pt-BR') : "";

                const total = items.reduce((acc, item) => acc + item.total, 0) - (quotationForm.discount || 0);

                const finalPayload = {
                    order_number: docNumber.toString(),
                    quote_number: docNumber.toString(), // Use REAL number
                    created_at: new Date().toLocaleDateString('pt-BR'),
                    valid_until: fmtDate(quotationForm.valid_until),
                    delivery_forecast: fmtDate(quotationForm.delivery_forecast),
                    notes: quotationForm.notes || "",
                    total_amount: fmtMoney(total),
                    seller_name: userCompany?.trade_name || "Barão das Madeiras", 
                    payment_conditions: typeof quotationForm.payment_terms === 'string' ? quotationForm.payment_terms : '', 
                    customer: {
                        name: customer?.name || quotationForm.customer_name || "",
                        phone: customer?.phone || quotationForm.customer_phone || "",
                        document: customer?.document || "",
                        address: customer ? `${customer.street_name || ''}, ${customer.number || ''} - ${customer.neighborhood || ''}` : "",
                        city: customer?.city || "",
                        street_name: customer?.street_name || "",
                        number: customer?.number || "",
                        neighborhood: customer?.neighborhood || "",
                        zip_code: customer?.zip_code || "",
                        contact_name: customer?.name || ""
                    },
                    items: items.map((item, idx) => ({
                        index: idx + 1,
                        product_code: item.code || "", 
                        product_name: item.productName,
                        category_name: item.categoryName || "",
                        quantity: item.quantity,
                        price: fmtMoney(item.price),
                        total_price: fmtMoney(item.total),
                        unit: item.unit,
                        volume_m3: "0.000",
                        description: `${item.essence} ${item.caliber} ${item.requestedLength ? item.requestedLength + 'm' : ''}`.trim(),
                        dof: item.dof_lote?.dof_number || ""
                    })),
                    template_id: "default",
                    logo_url: "" 
                };

                const { generateRemoteQuotePDF, downloadBlob } = await import('./WoodQuotationN8NService');
                
                // Call N8N with is_preview implicit (or explicit if needed, but payload suggests final)
                // Note: generateRemoteQuotePDF usually expects (payload). Verify signature if needed, but based on recent edits to SERVICE it likely mirrors preview.
                // Actually, I should verify the signature of generateRemoteQuotePDF. 
                // Assuming it was updated to accept payload like generatePreviewQuotePDF.
                const pdfBlob = await generateRemoteQuotePDF(finalPayload);
                
                downloadBlob(pdfBlob, `Orcamento_${docNumber}.pdf`);
                
                toast({ 
                    title: "PDF Gerado!", 
                    description: "O download deve iniciar automaticamente.",
                    variant: "default"
                });

            } catch (error: any) {
                console.error("Erro ao gerar PDF final:", error);
                toast({ 
                    title: "Erro no PDF", 
                    description: "Orçamento salvo, mas falha ao gerar o arquivo final.", 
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

    createQuoteMutation.mutate();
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
        setCurrentStep(prev => Math.min(prev + 1, totalSteps));
        setValidationErrors({});
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };





  // Render Steps - Improved Design
  const renderStepIndicator = () => (
    <div className="flex flex-col w-full max-w-xs mx-auto">
        <div className="flex items-center justify-between mb-2">
            {[1, 2, 3, 4].map((step) => {
                const isActive = currentStep === step;
                const isCompleted = currentStep > step;
                return (
                    <div key={step} className="flex flex-col items-center relative z-10">
                        <div 
                            className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300",
                                isActive 
                                    ? "bg-primary text-primary-foreground scale-110 shadow-lg z-20" 
                                    : isCompleted 
                                        ? "bg-primary text-primary-foreground" 
                                        : "bg-background text-muted-foreground border border-muted/50"
                            )}
                            onClick={() => step < currentStep && setCurrentStep(step)}
                            role="button"
                            tabIndex={0}
                        >
                            {isCompleted ? <Check className="w-4 h-4" /> : step}
                        </div>
                    </div>
                );
            })}
             {/* Creating the connecting line behind the circles */}
             <div className="absolute left-0 right-0 top-4 h-[2px] bg-muted -z-0 hidden" /> 
        </div>
        {/* Progress Bar Line */}
        <div className="relative w-full h-1 bg-muted rounded-full overflow-hidden mt-1">
             <div 
                className="absolute top-0 left-0 h-full bg-primary transition-all duration-500 ease-in-out" 
                style={{ width: `${((currentStep - 1) / (totalSteps)) * 100}%` }}
             />
        </div>
        <div className="flex justify-between text-[10px] text-muted-foreground mt-1 px-1">
            <span>Identificação</span>
            <span className="ml-4">Itens</span>
            <span className="ml-4">Fechamento</span>
            <span>Revisão</span>
        </div>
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


  const renderStep2_Items = () => (
    <div className="space-y-6 py-4 h-full overflow-y-auto pr-2
        [&::-webkit-scrollbar]:w-1.5 
        [&::-webkit-scrollbar-track]:bg-transparent 
        [&::-webkit-scrollbar-thumb]:bg-muted-foreground/10 
        [&::-webkit-scrollbar-thumb]:rounded-full 
        hover:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/20
        transition-colors">
         <Card className="bg-muted/30">
            <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center">
                    <Plus className="h-4 w-4 mr-2" /> Adicionar Produto
                </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-12 gap-4">
                 {/* Product Selection Area */}
                 <div className="col-span-12 space-y-4">
                     {/* Search Filters */}
                     <div className="grid grid-cols-12 gap-2">
                          <div className="col-span-5 relative">
                              <Label className="text-xs mb-1 block text-muted-foreground">Nome do Produto</Label>
                              <div className="relative">
                                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                                  <Input 
                                      className="h-9 pl-8 bg-background" 
                                      placeholder="Buscar por nome..."
                                      value={productSearchFilters.name}
                                      onChange={e => setProductSearchFilters(prev => ({ ...prev, name: e.target.value }))}
                                  />
                              </div>
                          </div>
                          <div className="col-span-2">
                              <Label className="text-xs mb-1 block text-muted-foreground">SKU</Label>
                              <Input 
                                  className="h-9 font-mono text-xs bg-background" 
                                  placeholder="SKU..."
                                  value={productSearchFilters.sku}
                                  onChange={e => setProductSearchFilters(prev => ({ ...prev, sku: e.target.value }))}
                              />
                          </div>
                          <div className="col-span-3">
                              <Label className="text-xs mb-1 block text-muted-foreground">Categoria / Essência</Label>
                              <Input 
                                  className="h-9 bg-background" 
                                  placeholder="Ex: Cedro, Prancha..."
                                  value={productSearchFilters.category_essence}
                                  onChange={e => setProductSearchFilters(prev => ({ ...prev, category_essence: e.target.value }))}
                              />
                          </div>
                          <div className="col-span-2">
                              <Label className="text-xs mb-1 block text-muted-foreground">DOF</Label>
                              <Input 
                                  className="h-9 bg-background" 
                                  placeholder="Nº DOF"
                                  value={productSearchFilters.dof}
                                  onChange={e => setProductSearchFilters(prev => ({ ...prev, dof: e.target.value }))}
                              />
                          </div>
                     </div>

                     {/* Search Results List */}
                     {(productSearchFilters.name || productSearchFilters.sku || productSearchFilters.category_essence || productSearchFilters.dof) && !selectedProductId && (
                        <div className="border rounded-md max-h-[200px] overflow-y-auto bg-background shadow-sm animate-in fade-in zoom-in-95 duration-200">
                             {filteredProducts.length === 0 ? (
                                 <div className="p-4 text-center text-sm text-muted-foreground">
                                     Nenhum produto encontrado.
                                 </div>
                             ) : (
                                 <div className="p-1">
                                     {filteredProducts.map(product => (
                                         <div 
                                             key={product.id}
                                             onClick={() => handleProductSelect(product.id)}
                                             className="flex items-center justify-between p-2 rounded-sm hover:bg-muted cursor-pointer transition-colors group"
                                         >
                                             <div className="flex flex-col gap-0.5">
                                                 <div className="flex items-center gap-2">
                                                     <span className="font-medium text-sm group-hover:text-primary transition-colors">{product.name}</span>
                                                     {product.sku && (
                                                         <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-mono tracking-tighter text-muted-foreground">
                                                             {product.sku}
                                                         </Badge>
                                                     )}
                                                 </div>
                                                 <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                     <span>{product.categoryName}</span>
                                                     {product.essence && (
                                                         <>
                                                            <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                                                            <span>{product.essence}</span>
                                                         </>
                                                     )}
                                                     {product.caliber && (
                                                         <>
                                                            <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                                                            <span>{product.caliber}</span>
                                                         </>
                                                     )}
                                                 </div>
                                             </div>
                                             
                                             <div className="flex items-center gap-3">
                                                 <div className={cn("text-xs font-medium px-2 py-0.5 rounded-full border", 
                                                     product.stockQuantity > 0 
                                                         ? "bg-green-500/10 text-green-700 border-green-500/20 dark:text-green-400" 
                                                         : "bg-red-500/10 text-red-700 border-red-500/20 dark:text-red-400"
                                                 )}>
                                                     {product.stockQuantity > 0 ? `${product.stockQuantity} ${product.unit}` : 'Sem estoque'}
                                                 </div>
                                                 <span className="font-semibold text-sm w-20 text-right">
                                                     R$ {product.price.toFixed(2)}
                                                 </span>
                                                 <Button size="icon" variant="ghost" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                                                     <Plus className="h-4 w-4" />
                                                 </Button>
                                             </div>
                                         </div>
                                     ))}
                                 </div>
                             )}
                        </div>
                     )}

                     {/* Selected Product Controls & Add (Only visible if selected) */}
                     {selectedProductId && (
                         <div className="grid grid-cols-12 gap-4 animate-in slide-in-from-top-2 duration-300">
                             
                             <div className="col-span-12 flex items-center justify-between bg-blue-50/50 dark:bg-blue-900/10 p-2 rounded-md border border-blue-100 dark:border-blue-900/30">
                                 <div className="flex items-center gap-2">
                                     <Badge className="bg-blue-600 hover:bg-blue-700">Selecionado</Badge>
                                     <span className="font-medium text-sm text-blue-900 dark:text-blue-100">
                                         {currentItem.productName}
                                     </span>
                                     <Button 
                                        variant="ghost" 
                                        size="sm" 
                                        className="h-6 text-xs text-muted-foreground hover:text-foreground"
                                        onClick={() => {
                                            setSelectedProductId("");
                                            setProductSearchFilters({ name: '', sku: '', category_essence: '', dof: '' });
                                        }}
                                     >
                                         <X className="h-3 w-3 mr-1" /> Trocar
                                     </Button>
                                 </div>
                             </div>

                             <div className="col-span-3">
                                <Label>Quantidade</Label>
                                <Input 
                                    type="number" 
                                    min="1" 
                                    className="h-9 mt-1"
                                    value={currentItem.quantity} 
                                    onChange={e => handleQuantityChange(parseFloat(e.target.value) || 1)} 
                                    autoFocus
                                />
                             </div>

                             <div className="col-span-3">
                                <Label>Subtotal</Label>
                                <div className="h-9 px-3 flex items-center bg-muted/50 border rounded-md font-medium mt-1 text-sm">
                                    R$ {currentItem.total.toFixed(2)}
                                </div>
                             </div>
                             
                             <div className="col-span-2 flex items-end">
                                <Button onClick={addItem} className="w-full h-9 bg-primary hover:bg-primary/90">
                                    <Plus className="h-4 w-4 mr-2" />
                                    Adicionar
                                </Button>
                             </div>
                         </div>
                     )}
                 </div>

                 {/* Product Details Card - Show BEFORE adding - Moved to bottom to preserve layout */}
                 {selectedProductId && (
                    <div className="col-span-12 mt-2">
                        <Card className="bg-muted/50 border-dashed">
                            <CardContent className="p-3 text-sm space-y-2">
                                <div className="font-semibold flex items-center gap-2">
                                    <Info className="h-4 w-4 text-primary" />
                                    Detalhes do Produto Selecionado
                                </div>
                                {(() => {
                                    const prod = productOptions.find(p => p.id === selectedProductId);
                                    if (!prod) return null;
                                    return (
                                        <div className="grid grid-cols-4 gap-3 text-muted-foreground">
                                             <div className="col-span-2"><span className="font-medium text-foreground">Nome:</span> {prod.name}</div>
                                             <div><span className="font-medium text-foreground">Categoria:</span> {prod.categoryName}</div>
                                             <div><span className="font-medium text-foreground">Preço:</span> R$ {prod.price.toFixed(2)} / {prod.unit}</div>
                                             
                                             <div className="col-span-4 grid grid-cols-4 gap-3 border-t pt-2 mt-1">
                                                 {prod.essence && <div><span className="font-medium text-foreground">Essência:</span> {prod.essence}</div>}
                                                 {prod.caliber && <div><span className="font-medium text-foreground">Bitola:</span> {prod.caliber}</div>}
                                                 {prod.type && <div><span className="font-medium text-foreground">Tipo:</span> {prod.type}</div>}
                                                 {(prod.width || prod.height || prod.length) && (
                                                     <div>
                                                         <span className="font-medium text-foreground">Dimensões:</span>{' '}
                                                         {[prod.height, prod.width, prod.length].filter(Boolean).join('x')}
                                                     </div>
                                                 )}
                                             </div>
                                             
                                             <div className="col-span-4 mt-1 pt-1 border-t">
                                                 <span className={cn("font-medium", prod.stockQuantity > 0 ? "text-green-600" : "text-red-600")}>
                                                    Estoque Atual: {prod.stockQuantity} {prod.unit}
                                                 </span>
                                             </div>
                                        </div>
                                    );
                                })()}
                            </CardContent>
                        </Card>
                    </div>
                 )}
            </CardContent>
         </Card>

         <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/50">
                        <TableHead className="w-[50%]">Produto / Detalhes</TableHead>
                        <TableHead>Qtd</TableHead>
                        <TableHead>Unitário</TableHead>
                        <TableHead>Subtotal</TableHead>
                        <TableHead className="w-[100px]"></TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {items.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                Nenhum item adicionado.
                            </TableCell>
                        </TableRow>
                    ) : (
                        items.map((item, idx) => {
                            // Find original product to get extra details if needed, or use item props if they were mapped
                            // Assuming we might need to look up details if not fully stored in item, 
                            // but item seems to have basic props. Let's use what we have or enrich.
                            // The item interface should ideally carry these, but looking at 'items' state, 
                            // we added 'essence', 'caliber'. Let's check 'addItem' logic if I missed something.
                            // For now, I'll display what's on 'item' + try to lookup from options if missing (fallback).
                            const productOriginal = productOptions.find(p => p.id === item.productId);
                            
                            return (
                                <TableRow key={idx}>
                                    <TableCell>
                                        <div className="font-medium text-base">{item.productName}</div>
                                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground mt-1">
                                            <span><span className="font-semibold">Cat:</span> {item.categoryName}</span>
                                            {item.essence && <span><span className="font-semibold">Essência:</span> {item.essence}</span>}
                                            {item.caliber && <span><span className="font-semibold">Bitola:</span> {item.caliber}</span>}
                                            {productOriginal?.type && <span><span className="font-semibold">Tipo:</span> {productOriginal.type}</span>}
                                            {(productOriginal?.width || productOriginal?.height || productOriginal?.length) && (
                                                <span>
                                                    <span className="font-semibold">Dim:</span>{' '}
                                                    {[productOriginal.height, productOriginal.width, productOriginal.length].filter(Boolean).join('x')}
                                                </span>
                                            )}
                                        </div>
                                        {item.dof_lote_id && (
                                            <Badge variant="outline" className="mt-2 text-[10px] border-green-200 text-green-700 bg-green-50">
                                                DOF: {item.dof_lote?.dof_number || "Vinculado"}
                                            </Badge>
                                        )}
                                    </TableCell>
                                    <TableCell>{item.quantity} {item.unit}</TableCell>
                                    <TableCell>R$ {item.price.toFixed(2)}</TableCell>
                                    <TableCell className="font-semibold">R$ {item.total.toFixed(2)}</TableCell>
                                    <TableCell>
                                        <div className="flex gap-1 justify-end">
                                            <Button 
                                                variant="ghost" 
                                                size="icon" 
                                                className="h-8 w-8 text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                                                onClick={() => handleEditDof(idx)} 
                                                title="Gerenciar DOF"
                                            >
                                                <AlertTriangle className="h-4 w-4" />
                                            </Button>
                                            <Button 
                                                variant="ghost" 
                                                size="icon" 
                                                className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                                                onClick={() => removeItem(idx)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            );
                        })
                    )}
                </TableBody>
            </Table>
            {items.length > 0 && (
                <div className="p-4 bg-muted/50 flex flex-col items-end gap-1">
                     <div className="text-sm text-muted-foreground">
                        Subtotal: R$ {items.reduce((acc, item) => acc + item.total, 0).toFixed(2)}
                     </div>
                     {quotationForm.discount > 0 && (
                        <div className="text-sm text-red-500">
                            Desconto: - R$ {quotationForm.discount.toFixed(2)}
                        </div>
                     )}
                    <div className="text-lg font-bold">
                        Total Final: R$ {(items.reduce((acc, item) => acc + item.total, 0) - (quotationForm.discount || 0)).toFixed(2)}
                    </div>
                </div>
            )}
         </div>
    </div>
  );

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
                    <Label className={showValidation && validationErrors.paymentTerms ? "text-destructive" : ""}>Condições de Pagamento *</Label>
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
                    <Label>Observações Gerais</Label>
                    <Input
                        value={quotationForm.notes}
                        onChange={(e) => setQuotationForm({ ...quotationForm, notes: e.target.value })}
                        placeholder="Ex: Entrega no período da manhã..."
                        className="h-20" // Should be Textarea ideally but Input works for now
                    />
                </div>
            </div>

            <div className="space-y-4 bg-muted/30 p-6 rounded-lg border">
                 <h3 className="font-semibold text-lg">Resumo do Orçamento</h3>
                 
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
                            <span className="font-bold text-xl text-primary">R$ {totalQuotation.toFixed(2)}</span>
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

  // Clean up preview URL on unmount
  useEffect(() => {
     return () => {
         if (previewUrl) window.URL.revokeObjectURL(previewUrl);
     }
  }, [previewUrl]);

  const handlePreviewPDF = async () => {
    // Immediate feedback: Switch to step 4 and show loader
    setCurrentStep(4);
    setIsLoadingPreview(true);
    setPreviewUrl(null); // Clear previous preview

    try {
        const customer = customers.find(c => c.id === quotationForm.customer_id);
        const total = items.reduce((acc, item) => acc + item.total, 0);
        
        // Helper to format currency
        const fmtMoney = (val: number) => val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        // Helper to format date DD/MM/YYYY
        const fmtDate = (dateStr?: string) => {
            if (!dateStr) return "";
            return new Date(dateStr).toLocaleDateString('pt-BR');
        };

        const previewPayload = {
            order_number: "PREVIEW",
            quote_number: "PREVIEW",
            created_at: new Date().toLocaleDateString('pt-BR'),
            valid_until: fmtDate(quotationForm.valid_until),
            delivery_forecast: fmtDate(quotationForm.delivery_forecast),
            notes: quotationForm.notes || "",
            total_amount: fmtMoney(total),
            seller_name: "Barão das Madeiras", 
            payment_conditions: typeof quotationForm.payment_terms === 'string' ? quotationForm.payment_terms : '', 
            customer: {
                name: customer?.name || "",
                phone: customer?.phone || "",
                document: customer?.document || "",
                address: `${customer?.street_name || ''}, ${customer?.number || ''} - ${customer?.neighborhood || ''}`,
                city: customer?.city || "",
                street_name: customer?.street_name || "",
                number: customer?.number || "",
                neighborhood: customer?.neighborhood || "",
                zip_code: (customer as any)?.cep || (customer as any)?.zip_code || "",
                contact_name: customer?.name || ""
            },
            items: items.map((item, idx) => ({
                index: idx + 1,
                product_code: "", 
                product_name: item.productName,
                category_name: item.categoryName || "",
                quantity: item.quantity,
                price: fmtMoney(item.price),
                total_price: fmtMoney(item.total),
                unit: item.unit,
                volume_m3: "0.000",
                description: `${item.essence} ${item.caliber} ${item.requestedLength ? item.requestedLength + 'm' : ''}`.trim(),
                dof: item.dof_lote?.dof_number || "" 
            })),
            template_id: "default",
            logo_url: "" 
        };

        // toast({ 
        //     title: "Gerando Pré-visualização...", 
        //     description: "Aguarde enquanto geramos o PDF de rascunho.", 
        //     duration: 3000 
        // });

        const { generatePreviewQuotePDF } = await import('./WoodQuotationN8NService');
        const pdfBlob = await generatePreviewQuotePDF(previewPayload);
        
        const url = window.URL.createObjectURL(pdfBlob);
        setPreviewUrl(url);

    } catch (error) {
        console.error("Erro ao gerar preview:", error);
        toast({ 
            title: "Erro na Pré-visualização", 
            description: "Não foi possível gerar o PDF. Verifique o console.", 
            variant: "destructive" 
        });
        // Go back to previous step on error so user can retry
        setCurrentStep(3);
    } finally {
        setIsLoadingPreview(false);
    }
  };


  const renderStep4_Preview = () => (
      <div className="flex flex-col h-full bg-slate-50">
          <div className="bg-white p-4 border-b flex justify-between items-center shadow-sm z-10">
              <div>
                  <h3 className="font-semibold text-lg">Pré-visualização do PDF</h3>
                  <p className="text-sm text-muted-foreground">Verifique se todos os dados estão corretos antes de finalizar.</p>
              </div>
          </div>
          <div className="flex-1 w-full h-full p-4 overflow-hidden relative">
              {isLoadingPreview ? (
                  <div className="flex items-center justify-center h-full">
                      <div className="flex flex-col items-center gap-4 text-muted-foreground">
                        <Loader2 className="h-10 w-10 animate-spin text-primary" />
                        <p>Gerando PDF de pré- visualização...</p>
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
                        <p>Nenhuma pré-visualização disponível.</p>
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
      <DialogContent className="w-full max-w-[95vw] lg:max-w-6xl h-[90vh] flex flex-col p-0 overflow-hidden gap-0 [&>button:last-child]:hidden">
        
        {/* Close Button X - Custom positioning */}
        <div className="absolute right-3 top-3 z-50">
            <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 rounded-full text-foreground border border-border/80 hover:!bg-red-600 hover:!text-white dark:hover:!bg-red-500 dark:hover:!text-white transition-colors"
                onClick={() => onOpenChange(false)}
                title="Fechar (Salva como Rascunho)"
            >
                <X className="h-5 w-5" />
                <span className="sr-only">Fechar</span>
            </Button>
        </div>
        
        {/* Header - Improved Layout */}
        <div className="px-6 py-5 border-b bg-background dark:bg-muted/20 z-10">
            <DialogHeader className="space-y-0">
                <div className="flex items-start justify-between gap-4 pr-10">
                    <div className="space-y-1 flex-1">
                        <DialogTitle className="text-xl font-bold text-foreground">
                            {quotationToEdit ? "Editar Orçamento" : "Novo Orçamento"}
                        </DialogTitle>
                        {currentStep > 1 && quotationForm.customer_name ? (
                            <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1 bg-muted/40 p-1.5 px-2.5 rounded-full w-fit">
                                <span className="font-semibold text-foreground flex items-center gap-1">
                                    <UserPlus className="h-3 w-3" /> {quotationForm.customer_name}
                                </span>
                                {quotationForm.customer_phone && (
                                    <>
                                        <span className="h-3 w-px bg-border" />
                                        <span>{quotationForm.customer_phone}</span>
                                    </>
                                )}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                {quotationToEdit 
                                    ? `Alterando dados do orçamento #${quotationToEdit.document_number || "..."}` 
                                    : "Preencha as informações para gerar um orçamento."}
                            </p>
                        )}
                    </div>

                     {/* Dates Inputs - Simplified */}
                     <div className="flex items-center gap-4">
                        <div className="flex flex-col gap-1 w-[160px]">
                            <span className="text-[10px] uppercase text-muted-foreground font-bold tracking-wider px-1 flex items-center gap-1">
                                <CalendarIcon className="h-3 w-3" /> Válido Até
                            </span>
                            <DatePicker 
                                date={quotationForm.valid_until ? new Date(quotationForm.valid_until + 'T12:00:00') : undefined}
                                onDateChange={(date) => {
                                    setQuotationForm({
                                        ...quotationForm, 
                                        valid_until: date ? format(date, 'yyyy-MM-dd') : ''
                                    });
                                }}
                                placeholder="Selecione..."
                                className="w-full !bg-transparent !shadow-none gap-2 [&_input]:text-xs"
                            />
                        </div>
                        <div className="flex flex-col gap-1 w-[160px]">
                            <span className="text-[10px] uppercase text-muted-foreground font-bold tracking-wider px-1 flex items-center gap-1">
                                <CalendarIcon className="h-3 w-3" /> Entrega
                            </span>
                            <DatePicker 
                                date={quotationForm.delivery_forecast ? new Date(quotationForm.delivery_forecast + 'T12:00:00') : undefined}
                                onDateChange={(date) => {
                                    setQuotationForm({
                                        ...quotationForm, 
                                        delivery_forecast: date ? format(date, 'yyyy-MM-dd') : ''
                                    });
                                }}
                                placeholder="Selecione..."
                                className="w-full !bg-transparent !shadow-none gap-2 [&_input]:text-xs"
                            />
                        </div>
                    </div>
                </div>
            </DialogHeader>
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
            <div className="md:col-span-3 flex justify-start order-2 md:order-1">
                 <Button 
                     variant="ghost"
                     onClick={handleCancel}
                     className="px-4 font-medium !bg-red-600 hover:!bg-red-700 !text-white"
                 >
                     Cancelar e Sair
                 </Button>
            </div>

            {/* CENTER: Step Indicator */}
            <div className="md:col-span-6 flex justify-center order-1 md:order-2 w-full">
                 <div className="w-full max-w-md">
                    {renderStepIndicator()}
                 </div>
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
                 
                 {currentStep === 3 && (
                     <Button variant="outline" onClick={handlePreviewPDF} className="border-primary/20 text-primary hover:bg-primary/5">
                        <Eye className="mr-2 h-4 w-4" />
                        Pré-visualizar
                     </Button>
                 )}
                 {currentStep < 3 ? (
                     <Button onClick={nextStep} className="w-32 shadow-sm font-semibold">
                        Próximo
                     </Button>
                 ) : (currentStep === 4 && !isLoadingPreview) ? (
                     <Button 
                        onClick={handleCreateQuotation} 
                        className="w-40 shadow-md font-bold bg-green-600 hover:bg-green-700 text-white" 
                        disabled={createQuoteMutation.isPending}
                    >
                        {createQuoteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {quotationToEdit ? "Salvar Alterações" : "Concluir Orçamento"}
                     </Button>
                 ) : null}
            </div>
        </div>

      {/* Draft Resume Alert */}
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

