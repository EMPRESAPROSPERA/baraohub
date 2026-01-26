import { useState, useEffect, useMemo, useRef } from "react";
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { toast } from "@/core/ui/hooks/useToast";
import { useAuth } from "@/core/systems/auth/context/AuthContext";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { addDays, format } from "date-fns";
import { useDebounce } from "@/core/hooks/useDebounce";
import { useWoodStockByLength } from "@/modules/comercial/crm/nicho/madereira/comercial/shared/hooks/useWoodStockByLength";

export interface QuoteForm {
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  payment_terms: string;
  payment_method_id: string;
  valid_until: string;
  delivery_forecast: string;
  notes: string;
  discount: number;
}

export interface WoodItem {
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
  dof_lote?: any;
  planingSurchargePercent?: number;
  isPlaned?: boolean;
  basePrice?: number;
  furniture_finish?: string;
  furniture_dimensions?: string;
  furniture_accessories?: string;
  is_custom_manual?: boolean;
  description_manual?: string;
  width?: number;
  height?: number;
  length?: number;
}

interface UseSalesQuotationFormProps {
  userCompany: string;
  quotationToEdit?: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function useSalesQuotationForm({ userCompany, quotationToEdit, open, onOpenChange, onSuccess }: UseSalesQuotationFormProps) {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const { data: companyScopeData } = useCompanyScope();

  // Basic Form State
  const [quotationForm, setQuotationForm] = useState<QuoteForm>({
    customer_id: "",
    customer_name: "",
    customer_phone: "",
    valid_until: "",
    delivery_forecast: "",
    payment_terms: "",
    payment_method_id: "",
    notes: "",
    discount: 0
  });

  const [items, setItems] = useState<WoodItem[]>([]);
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const draftWasSavedRef = useRef(false);
  const lastCheckedCompanyId = useRef<string | null>(null);
  const [showResumeAlert, setShowResumeAlert] = useState(false);
  const [reservedQuote, setReservedQuote] = useState<{ id: string; document_number: number; company_id: string } | null>(null);

  const [activeTab, setActiveTab] = useState("catalog");
  const [isProductDetailsOpen, setIsProductDetailsOpen] = useState(true);
  const [productSearchFilters, setProductSearchFilters] = useState({
    name: '',
    sku: '',
    category_essence: '',
    dof: ''
  });
  const debouncedProductFilters = useDebounce(productSearchFilters, 500);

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
    furniture_finish: "",
    furniture_dimensions: "",
    is_custom_manual: false,
    description_manual: ""
  });
  const [selectedProductId, setSelectedProductId] = useState<string>("");

  const DRAFT_KEY = `wood_quote_draft_${userCompany}`;

  // Fetch Products via RPC
  const { 
      data: productsPageData, 
      fetchNextPage, 
      hasNextPage, 
      isFetchingNextPage, 
      isLoading: isLoadingProducts 
  } = useInfiniteQuery({
      initialPageParam: 0,
      queryKey: ['products', userCompany, debouncedProductFilters],
      queryFn: async ({ pageParam = 0 }: { pageParam: any }) => {
          if (!userCompany) return { products: [], nextCursor: undefined };
          
          const { data, error } = await supabase.rpc('get_hydrated_catalog_items', {
              p_company_id: userCompany,
              p_name: debouncedProductFilters.name || null,
              p_sku: debouncedProductFilters.sku || null,
              p_limit: 50,
              p_offset: (pageParam as number) * 50
          });

          if (error) throw error;

          const products = (data || []).map((item: any) => ({
              ...item,
              categoryName: item.category_name || "Comercial",
              essence: item.essence_name || "",
              hasStock: item.has_stock,
              stockQuantity: item.stock_quantity,
              price: item.sale_price || 0,
              unit: (item.unit || 'un').toLowerCase()
          }));

          return {
              products,
              nextCursor: products.length === 50 ? (pageParam as number) + 1 : undefined
          };
      },
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      staleTime: 1000 * 60 * 5,
      enabled: !!userCompany && open
  });

  const allLoadedProducts = useMemo(() => {
      return productsPageData?.pages.flatMap(page => page.products) || [];
  }, [productsPageData]);

  // Handlers
  const handleProductSelect = (product: any) => {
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
        unit: (product.unit || 'un').toLowerCase(),
        is_custom_manual: false,
        essence: product.essence,
        caliber: product.caliber,
        categoryName: product.categoryName,
        description_manual: product.description || '',
        code: product.sku
    });
    setIsProductDetailsOpen(false);
  };

  const addItem = () => {
    if (!currentItem.is_custom_manual && (!selectedProductId || !currentItem.productName)) {
      toast({ title: "Selecione um produto", variant: "destructive" });
      return;
    }
    setItems([...items, currentItem]);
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
    setItems(items.filter((_, i) => i !== index));
  };

  const handleQuantityChange = (qty: number) => {
    setCurrentItem(prev => ({
      ...prev,
      quantity: qty,
      total: qty * prev.price
    }));
  };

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

  const resetFormToDefaults = () => {
    const today = new Date();
    const validityDays = quotationSettings?.default_validity_days || 7;
    const deliveryDays = quotationSettings?.default_delivery_days || 15;

    setQuotationForm({
      customer_id: "",
      customer_name: "",
      customer_phone: "",
      valid_until: format(addDays(today, validityDays), 'yyyy-MM-dd'),
      delivery_forecast: format(addDays(today, deliveryDays), 'yyyy-MM-dd'),
      payment_terms: "",
      payment_method_id: "",
      notes: "",
      discount: 0
    });
    setItems([]);
    setSelectedCustomerId("");
    setCurrentStep(1);
    draftWasSavedRef.current = false;
  };

  // Initialization & Draft Logic
  useEffect(() => {
    if (open) {
      if (quotationToEdit) {
        setShowResumeAlert(false);
        setQuotationForm({
          customer_id: quotationToEdit.customer_id || "",
          customer_name: quotationToEdit.customer_name || "",
          customer_phone: quotationToEdit.customer_phone || "",
          valid_until: quotationToEdit.valid_until ? quotationToEdit.valid_until.split('T')[0] : "",
          delivery_forecast: quotationToEdit.delivery_forecast ? quotationToEdit.delivery_forecast.split('T')[0] : "",
          payment_terms: quotationToEdit.payment_terms || "",
          payment_method_id: quotationToEdit.payment_method_id || "", 
          notes: quotationToEdit.notes || "",
          discount: quotationToEdit.discount_amount || 0
        });
        setSelectedCustomerId(quotationToEdit.customer_id || "");
        
        if (quotationToEdit.quote_items) {
          const mappedItems = quotationToEdit.quote_items.map((item: any) => {
             let descriptionDetails: any = {};
             try {
               if (item.description) descriptionDetails = JSON.parse(item.description);
             } catch (e) {}

             return {
                id: item.id,
                productId: item.product_id || item.product_id_calc || undefined,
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
                furniture_dimensions: descriptionDetails.furniture_dimensions,
                furniture_finish: descriptionDetails.furniture_finish,
                is_custom_manual: descriptionDetails.is_custom_manual,
                description_manual: descriptionDetails.description_manual
             };
          });
          setItems(mappedItems);
        }
      } else {
         if (lastCheckedCompanyId.current !== userCompany) {
             lastCheckedCompanyId.current = userCompany || null;
             const savedDraft = localStorage.getItem(DRAFT_KEY);
             if (savedDraft) {
                 setShowResumeAlert(true);
             } else {
                 resetFormToDefaults();
             }
         }
      }
    } else {
        lastCheckedCompanyId.current = null;
        setShowResumeAlert(false);
    }
  }, [open, quotationToEdit, userCompany, quotationSettings]);

  // Reservation Logic
  useEffect(() => {
     let isMounted = true;
     async function reserveQuote() {
        if (!open || quotationToEdit || reservedQuote || !userCompany || !quotationForm.customer_id) return;

        try {
            const { data: documentNumber, error: seqError } = await supabase.rpc('get_next_sequence_value', {
                p_company_id: userCompany,
                p_entity_type: 'QUOTATION'
            });
            if (seqError) throw seqError;

            const { data: quote, error: quoteError } = await supabase
              .from(TABLES.PROPOSALS || 'vw_mod_crm_proposals')
              .insert([{
                company_id: userCompany,
                hub_company_id: userCompany,
                document_number: documentNumber,
                status: 'draft',
                salesperson_id: session?.user?.id,
                customer_id: quotationForm.customer_id,
                customer_name: quotationForm.customer_name || 'Rascunho (Reservado)',
                quote_type: companyScopeData?.companyCode?.toUpperCase() === "MOVEIS" ? 'furniture' : 'wood',
                total: 0
              }])
              .select('id, document_number')
              .single();

            if (quoteError) throw quoteError;
            if (isMounted) {
                setReservedQuote({ id: quote.id, document_number: quote.document_number, company_id: userCompany });
            }
        } catch (error) {
            console.error("Error reserving quote:", error);
        }
     }
     reserveQuote();
     return () => { isMounted = false; };
  }, [open, quotationToEdit, userCompany, quotationForm.customer_id]);

  // Cleanup Reservation
  useEffect(() => {
    if (!open && reservedQuote && !quotationToEdit) {
        if (draftWasSavedRef.current) {
            draftWasSavedRef.current = false;
            return;
        }
        const voidId = reservedQuote.id;
        setReservedQuote(null);
        supabase.from(TABLES.PROPOSALS || 'vw_mod_crm_proposals').delete().eq('id', voidId);
    }
  }, [open, reservedQuote, quotationToEdit]);

  const handleSaveAsDraft = async () => {
    if (!userCompany) return;
    const quoteId = quotationToEdit?.id || reservedQuote?.id;
    if (!quoteId) {
        toast({ title: "Erro ao salvar rascunho", variant: "destructive" });
        return;
    }

    setIsSavingDraft(true);
    try {
        const toUUID = (val: string | null | undefined) => {
            if (!val || typeof val !== 'string' || val.trim() === '') return null;
            const uuidRegex = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;
            return uuidRegex.test(val) ? val : null;
        };

        await supabase.from(TABLES.PROPOSALS || 'vw_mod_crm_proposals').update({
            customer_id: toUUID(quotationForm.customer_id),
            customer_name: quotationForm.customer_name,
            customer_phone: quotationForm.customer_phone,
            payment_terms: toUUID(quotationForm.payment_terms),
            payment_method_id: toUUID(quotationForm.payment_method_id),
            valid_until: quotationForm.valid_until || null,
            delivery_forecast: quotationForm.delivery_forecast || null,
            notes: quotationForm.notes,
            discount_amount: quotationForm.discount || 0,
            total: items.reduce((acc, item) => acc + item.total, 0) - (quotationForm.discount || 0),
            status: 'draft',
            quote_type: companyScopeData?.companyCode?.toUpperCase() === "MOVEIS" ? 'furniture' : 'wood',
        }).eq('id', quoteId);

        await supabase.from(TABLES.PROPOSAL_ITEMS || 'vw_mod_crm_quote_items').delete().eq('quote_id', quoteId);
        if (items.length > 0) {
            const itemsData = items.map(item => ({
                quote_id: quoteId,
                product_code: item.is_custom_manual ? "MANUAL" : (item.code || "MANUAL"),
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
                    category: item.categoryName,
                    furniture_dimensions: item.furniture_dimensions,
                    furniture_finish: item.furniture_finish,
                    is_custom_manual: item.is_custom_manual,
                    description_manual: item.description_manual
                })
            }));
            await supabase.from(TABLES.PROPOSAL_ITEMS || 'vw_mod_crm_quote_items').insert(itemsData);
        }

        draftWasSavedRef.current = true;
        localStorage.removeItem(DRAFT_KEY);
        toast({ title: "Rascunho salvo!" });
        onOpenChange(false);
        queryClient.invalidateQueries({ queryKey: ["quotes"] });
    } catch (error: any) {
        toast({ title: "Erro ao salvar rascunho", description: error.message, variant: "destructive" });
    } finally {
        setIsSavingDraft(false);
    }
  };

  return {
    quotationForm,
    setQuotationForm,
    items,
    setItems,
    currentStep,
    setCurrentStep,
    selectedCustomerId,
    setSelectedCustomerId,
    isSavingDraft,
    handleSaveAsDraft,
    showResumeAlert,
    setShowResumeAlert,
    reservedQuote,
    resetFormToDefaults,
    DRAFT_KEY,
    // Catalog & Search
    allLoadedProducts,
    isLoadingProducts,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    productSearchFilters,
    setProductSearchFilters,
    activeTab,
    setActiveTab,
    isProductDetailsOpen,
    setIsProductDetailsOpen,
    selectedProductId,
    setSelectedProductId,
    currentItem,
    setCurrentItem,
    // Handlers
    handleProductSelect,
    addItem,
    removeItem,
    handleQuantityChange
  };
}
