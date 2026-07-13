import { useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { toast } from "@/core/ui/hooks/useToast";
import { useAuth } from "@/core/systems/auth/context/AuthContext";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { addDays, format } from "date-fns";
import { useDebounce } from "@/core/hooks/useDebounce";
import { useWoodStockByLength } from "@/modules/comercial/crm/_base/hooks/useWoodStockByLength";
import { SalesRepository } from "@/modules/comercial/vendas/shared/repositories/SalesRepository";
import { calculateItemM3 } from "@/core/utils/wood-calculations";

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
  dof_lote?: unknown;
  dof_number?: string | null;
  dof_color_tag?: string | null;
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
  thickness?: number;
  is_wood?: boolean;
  dof_required?: boolean;
  volume_m3?: number;
}

interface UseSalesQuotationFormProps {
  userCompany: string;
  quotationToEdit?: unknown;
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
      queryFn: async ({ pageParam = 0 }: { pageParam: unknown }) => {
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
              price: Number(item.sale_price ?? item.sellPrice ?? item.price ?? 0),
              sellPrice: Number(item.sale_price ?? item.sellPrice ?? item.price ?? 0),
              unit: String(item.unit || item.uom || 'un').toLowerCase()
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
  const isMoveis = companyScopeData?.companyCode?.toUpperCase() === 'MOVEIS';

  const handleProductSelect = (product: any) => {
    // P0 — MOVEIS: validação estrita do contrato canônico
    // (sale_price + uom_code + sku obrigatórios, sem fallback silencioso).
    if (isMoveis) {
      const sku = (product.sku as string | undefined)?.trim();
      const uomCode = (product.uom_code as string | undefined)?.trim();
      const salePrice = Number(product.sale_price);

      if (!sku) {
        toast({
          title: 'Produto sem SKU cadastrado',
          description: 'Cadastre um SKU em Catálogo antes de usar este produto no orçamento.',
          variant: 'destructive',
        });
        return;
      }
      if (!uomCode) {
        toast({
          title: 'Produto sem unidade cadastrada',
          description: 'Cadastre a unidade (uom_code) em Catálogo antes de usar este produto no orçamento.',
          variant: 'destructive',
        });
        return;
      }
      if (!Number.isFinite(salePrice) || salePrice <= 0) {
        toast({
          title: 'Produto sem preço de venda cadastrado',
          description: 'Cadastre o preço de venda (sale_price) em Catálogo antes de usar este produto no orçamento.',
          variant: 'destructive',
        });
        return;
      }

      setSelectedProductId(product.id);
      setCurrentItem({
        ...currentItem,
        productId: product.id,
        productName: product.name,
        quantity: 1,
        price: salePrice,
        basePrice: salePrice,
        planingSurchargePercent: product.planing_surcharge_percent || 0,
        total: salePrice,
        unit: uomCode,
        is_custom_manual: false,
        essence: product.essence,
        caliber: product.caliber,
        categoryName: product.categoryName,
        description_manual: product.description || '',
        code: sku,
      });
      setIsProductDetailsOpen(false);
      return;
    }

    // MADEIRAS — caminho original preservado.
    const resolvedPrice = Number(product.sellPrice ?? product.sale_price ?? product.price ?? 0);
    const isWood = !!(product.is_wood || product.dof_required || ['m3','m³','m2','m²'].includes(String(product.uom_code || product.uom || product.unit || '').toLowerCase()));
    setSelectedProductId(product.id);
    const baseItem: WoodItem = {
        ...currentItem,
        productId: product.id,
        productName: product.name,
        quantity: 1,
        price: resolvedPrice,
        basePrice: resolvedPrice,
        planingSurchargePercent: product.planing_surcharge_percent || 0,
        isPlaned: false,
        total: resolvedPrice,
        unit: String(product.uom_code || product.unit || product.uom || 'un').toLowerCase(),
        is_custom_manual: false,
        essence: product.essence,
        caliber: product.caliber,
        categoryName: product.categoryName,
        description_manual: product.description || '',
        code: product.sku,
        width: product.width ?? undefined,
        thickness: product.thickness ?? undefined,
        height: product.height ?? undefined,
        length: product.length ?? undefined,
        is_wood: isWood,
        dof_required: !!product.dof_required,
    };
    baseItem.volume_m3 = calculateItemM3({
        is_wood: baseItem.is_wood,
        uom_code: baseItem.unit,
        length: baseItem.length,
        width: baseItem.width,
        thickness: baseItem.thickness,
        height: baseItem.height,
        quantity: baseItem.quantity,
    });
    setCurrentItem(baseItem);
    setIsProductDetailsOpen(false);
  };

  const addItem = () => {
    if (currentItem.is_custom_manual) {
      if (!currentItem.productName?.trim() && !currentItem.description_manual?.trim()) {
        toast({ title: "Item personalizado requer nome ou descrição", variant: "destructive" });
        return;
      }
    } else if (!selectedProductId || !currentItem.productName) {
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
    setCurrentItem(prev => {
      const next = { ...prev, quantity: qty, total: qty * prev.price };
      next.volume_m3 = calculateItemM3({
        is_wood: next.is_wood,
        uom_code: next.unit,
        length: next.length,
        width: next.width,
        thickness: next.thickness,
        height: next.height,
        quantity: qty,
      });
      return next;
    });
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
          const mappedItems = quotationToEdit.quote_items.map((item: unknown) => {
             let descriptionDetails: unknown = {};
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
                length: descriptionDetails.length,
                width: descriptionDetails.width,
                height: descriptionDetails.height,
                thickness: descriptionDetails.thickness,
                volume_m3: descriptionDetails.volume_m3,
                dof_lote_id: item.dof_lote_id,
                dof_lote: item.dof_lote,
                dof_number: descriptionDetails.dof_number,
                dof_color_tag: descriptionDetails.dof_color_tag,
                furniture_dimensions: descriptionDetails.furniture_dimensions,
                furniture_finish: descriptionDetails.furniture_finish,
                is_custom_manual: descriptionDetails.is_custom_manual,
                description_manual: descriptionDetails.description_manual
             };
          });
          setItems(mappedItems);
        }
      } else {
         // Always reset when opening in "new quotation" mode to prevent
         // leaking state (customer, items, dates) from a previous edit session.
         const savedDraft = localStorage.getItem(DRAFT_KEY);
         const isNewCompany = lastCheckedCompanyId.current !== userCompany;
         lastCheckedCompanyId.current = userCompany || null;

         if (savedDraft && isNewCompany) {
             // Only prompt to resume on first open per company to avoid duplicate prompts.
             setShowResumeAlert(true);
         } else {
             setShowResumeAlert(false);
             resetFormToDefaults();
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
            const quote = await SalesRepository.create({
                customer_id: quotationForm.customer_id,
                customer_name: quotationForm.customer_name || 'Rascunho (Reservado)',
                quote_type: companyScopeData?.companyCode?.toUpperCase() === "MOVEIS" ? 'furniture' : 'wood',
                status: 'draft',
                salesperson_id: session?.user?.id,
                total: 0
            }, userCompany);

            if (isMounted) {
                setReservedQuote({ id: quote.id, document_number: Number(quote.number || 0), company_id: userCompany });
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
        SalesRepository.delete(voidId, userCompany);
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

        // MADEIRAS — DOF guard: bloqueia rascunho/aprovação se item exige DOF mas não tem lote.
        if (!isMoveis) {
          const dofMissing = items.find(it => it.dof_required && !it.dof_lote_id);
          if (dofMissing) {
            throw new Error(
              `Item "${dofMissing.productName}" exige DOF. Selecione um lote DOF antes de salvar.`
            );
          }
        }

        const mappedItems = items.map(item => {
            // P0 — MOVEIS: item de catálogo deve carregar product_code = sku
            // (G1 já bloqueia ausência no select). Item manual mantém caminho explícito.
            let product_code: string | null;
            if (isMoveis) {
              if (item.is_custom_manual) {
                product_code = null;
              } else {
                if (!item.code) {
                  throw new Error(
                    'Item de catálogo sem SKU/product_code. Selecione novamente o produto.'
                  );
                }
                product_code = item.code;
              }
            } else {
              // MADEIRAS — caminho original preservado.
              product_code = item.is_custom_manual ? 'MANUAL' : (item.code || 'MANUAL');
            }

            // Snapshot de cálculo (apenas Madeiras grava dados de m³/aparelhado).
            const itemVolume = !isMoveis
              ? (item.volume_m3 ?? calculateItemM3({
                  is_wood: item.is_wood,
                  uom_code: item.unit,
                  length: item.length,
                  width: item.width,
                  thickness: item.thickness,
                  height: item.height,
                  quantity: item.quantity,
                  selectedLength: item.selectedLength,
                }))
              : undefined;

            const calcSnapshot = !isMoveis ? {
              volume_m3: itemVolume ?? 0,
              is_wood: !!item.is_wood,
              dof_required: !!item.dof_required,
              is_planed: !!item.isPlaned,
              base_price: item.basePrice ?? item.price,
              planing_surcharge_percent: item.planingSurchargePercent ?? 0,
              dims: {
                length: item.length ?? null,
                width: item.width ?? null,
                thickness: item.thickness ?? null,
                height: item.height ?? null,
              },
              dof_number: item.dof_number || (item.dof_lote as { dof_number?: string } | undefined)?.dof_number || null,
              dof_color_tag: item.dof_color_tag || (item.dof_lote as { color_tag?: string } | undefined)?.color_tag || null,
            } : undefined;

            // P0 — MOVEIS: garantir product_name não-vazio (PDF e RPC dependem dele).
            const safeProductName =
              (item.productName && String(item.productName).trim()) ||
              (item as unknown as { name?: string }).name ||
              (isMoveis ? (item.description_manual || product_code || 'Produto sem nome') : (product_code || 'Item'));
            if (isMoveis && !safeProductName) {
              throw new Error('Item sem nome de produto. Selecione novamente ou preencha a descrição.');
            }
            return {
              product_id: item.productId,
              product_code,
              product_name: safeProductName,
              quantity: item.quantity,
              unit_price: item.price,
              total_price: item.total,
              unit: item.unit,
              description: JSON.stringify({
                  essence: item.essence,
                  caliber: item.caliber,
                  requestedLength: item.requestedLength,
                  selectedLength: item.selectedLength,
                  length: item.length,
                  width: item.width,
                  height: item.height,
                  thickness: item.thickness,
                  volume_m3: itemVolume,
                  category: item.categoryName,
                  furniture_dimensions: item.furniture_dimensions,
                  furniture_finish: item.furniture_finish,
                  is_custom_manual: item.is_custom_manual,
                  description_manual: item.description_manual,
                  dof_number: item.dof_number || (item.dof_lote as { dof_number?: string } | undefined)?.dof_number || null,
                  dof_color_tag: item.dof_color_tag || (item.dof_lote as { color_tag?: string } | undefined)?.color_tag || null
              }),
              dof_lote_id: item.dof_lote_id,
              ...(calcSnapshot ? { calc_snapshot: calcSnapshot } : {}),
            };
        });

        const grossTotal = items.reduce((acc, item) => acc + item.total, 0);
        const discountTotal = quotationForm.discount || 0;
        const netTotal = Math.max(grossTotal - discountTotal, 0);

        await SalesRepository.update(quoteId, {
            customer_id: toUUID(quotationForm.customer_id) || undefined,
            customer_name: quotationForm.customer_name,
            customer_phone: quotationForm.customer_phone,
            payment_terms: toUUID(quotationForm.payment_terms) || undefined,
            payment_method_id: toUUID(quotationForm.payment_method_id) || undefined,
            valid_until: quotationForm.valid_until || undefined,
            delivery_forecast: quotationForm.delivery_forecast || undefined,
            notes: quotationForm.notes,
            discount_amount: discountTotal,
            total: isMoveis ? netTotal : grossTotal,
            amount_net: netTotal,
            status: 'draft',
            quote_type: companyScopeData?.companyCode?.toUpperCase() === "MOVEIS" ? 'furniture' : 'wood',
            quote_items: mappedItems as unknown
        }, userCompany);

        draftWasSavedRef.current = true;
        localStorage.removeItem(DRAFT_KEY);
        toast({ title: "Rascunho salvo!" });
        onOpenChange(false);
        queryClient.invalidateQueries({ queryKey: ["quotes"] });
    } catch (error: unknown) {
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
