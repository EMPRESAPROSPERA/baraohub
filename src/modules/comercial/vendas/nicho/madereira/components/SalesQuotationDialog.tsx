
import React, { useCallback, useEffect, useMemo } from "react";
import { GenericSalesWizard } from "@/modules/comercial/vendas/_base/components/SalesWizard";
import { FURNITURE_SALES_CONFIG, WOOD_SALES_CONFIG, registerMadereiraModule } from "../registerModule";
import { ModuleConfig } from "@/core/registry/ModuleConfig";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/core/ui/hooks/useToast";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

import {
  type Quotation,
  SalesRepository,
} from "@/modules/comercial/vendas/shared/repositories/SalesRepository";
import {
  rehydrateWoodQuoteItem,
  serializeWoodQuoteItem,
} from "../utils/woodQuoteSnapshot";

const WOOD_ALLOWED_STATUSES = new Set(['draft', 'sent', 'cancelled', 'rejected']);
const UNSAFE_LEGACY_QUOTE_MESSAGE =
  'Este orçamento foi criado em uma versão anterior e não possui dados operacionais suficientes para edição segura. Revise ou recrie o orçamento antes de continuar.';
type QuoteUpdatePayload = Partial<Quotation> & { items?: unknown[]; amount_net?: number };

interface SalesQuotationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userCompany: string; // ID da empresa
  onSuccess: () => void;
  quotationToEdit?: unknown; // Se passado, modo edição
}

export function SalesQuotationDialog(props: SalesQuotationDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: companyScope } = useCompanyScope();
  const companyCode = companyScope?.companyCode?.toUpperCase();
  const isMoveis = companyCode === 'MOVEIS';

  // Ensure Module is Registered (Idempotent usually, or use a init hook)
  useEffect(() => {
      registerMadereiraModule();
  }, []);

  // Detect if quotation is in non-draft status (readonly)
  const isReadOnly = !!(props.quotationToEdit?.status && !['draft', 'sent'].includes(props.quotationToEdit.status));

  // Branding por nicho — Móveis (azul, "Orçamento Móveis") vs Madeiras (verde, "Orçamento Madeireira").
  const config: ModuleConfig = useMemo(() => ({
      module_niche: isMoveis ? 'moveis' : 'madereira',
      sales_flow: isMoveis ? FURNITURE_SALES_CONFIG : WOOD_SALES_CONFIG,
      stock_module: { enabled: true, tabs: [] } // Placeholder
  }), [isMoveis]);

  const [reservedQuote, setReservedQuote] = React.useState<{ id: string; document_number: string | number; customer_id?: string } | null>(null);

  // OPTIMIZATION: useCallback to prevent recreating function on every render
  const reserveQuote = useCallback(async (customerId: string, customerName: string) => {
      // Avoid if already editing (especially if readonly), or reserved
      if (props.quotationToEdit || isReadOnly || reservedQuote) return;

      try {
        console.log("Reserving Quote for customer via API:", customerName);

        const { data: { user } } = await supabase.auth.getUser();

        const quote = await SalesRepository.create({
            customer_id: customerId,
            customer_name: customerName,
            status: 'draft',
            quote_type: isMoveis ? 'furniture' : 'wood',
            salesperson_id: user?.id || null,
            total: 0.01, // ✅ Backend requires positive number (0 rejected)
            items: [] // ✅ CREATE endpoint expects 'items' (not 'quote_items')
        }, props.userCompany);

        console.log("Quote Reserved via API:", quote);
        console.log("All quote fields:", Object.keys(quote));

        // Try different possible field names for quote number
        // If document_number is null, use UUID prefix as temporary number
        const quoteNumber = String(
          quote.number ||
          quote.quote_number ||
          (quote.document_number && quote.document_number !== null ? quote.document_number : null) ||
          quote.doc_number ||
          (quote.id ? quote.id.substring(0, 8).toUpperCase() : '---')  // Fallback: use UUID prefix
        );
        console.log("Quote number detected as:", quoteNumber, "from fields:", {
          number: quote.number,
          quote_number: quote.quote_number,
          document_number: quote.document_number,
          id_prefix: quote.id ? quote.id.substring(0, 8) : undefined
        });

        setReservedQuote({
          id: quote.id,
          document_number: quoteNumber,
          customer_id: customerId // ✅ Store customer_id for fallback in update
        });

      } catch (error) {
          console.error("Error reserving quote:", error);
          // Log specific error details
          if (error instanceof Error) {
            console.error("Error message:", error.message);
          }
      }
  }, [props.userCompany]);

  const updateQuoteMutation = useMutation({
    mutationFn: async (quoteData: unknown) => {
        // Check if quotation is readonly
        if (isReadOnly) {
            throw new Error("Este orçamento não pode ser editado. Apenas orçamentos em rascunho podem ser modificados.");
        }
        if (!isMoveis && quoteData.status && !WOOD_ALLOWED_STATUSES.has(quoteData.status)) {
            throw new Error(`Status não permitido para orçamento Madeiras nesta etapa: ${quoteData.status}`);
        }

        const quoteId = props.quotationToEdit?.id || reservedQuote?.id;
        if (!quoteId) throw new Error("ID do orçamento não encontrado (nem edição, nem reserva)");

        // 1. Prepare Items — pass RAW fields so SalesRepository.buildItemInsertPayload
        // can enrich `description` JSON with measurement/width/height/length/essence/etc.
        // DO NOT pre-serialize description here, otherwise the repo's enrichment is bypassed.
        const mappedItems = (quoteData.items || []).map((item: unknown) => {
          const it = item as Record<string, unknown>;
          // Preserva nome digitado pelo usuário (productName camelCase do form/CustomProductDialog).
          const preservedName =
            (it.productName as string | undefined) ||
            (it.product_name as string | undefined) ||
            (it.name as string | undefined) ||
            null;
          const productId =
            it.product_id ||
            (isMoveis ? it.id : (it.productId || it.id)) ||
            null;
          const mappedItem = {
            product_id: productId,
            product_name: preservedName,
            productName: preservedName,
            product_code: it.product_code || it.sku || it.code || null,
            quantity: it.quantity || 1,
            unit_price: it.price ?? it.unit_price ?? 0,
            total_price: it.total ?? it.total_price ?? 0,
            unit: it.unit || 'UN',
            dof_lote_id: it.dof_lote_id || null,
            dof_number: it.dof_number || (it.dof_lote as { dof_number?: string } | undefined)?.dof_number || null,
            dof_color_tag: it.dof_color_tag || (it.dof_lote as { color_tag?: string } | undefined)?.color_tag || null,
            // Raw metadata — repository serializes into description JSON.
            measurement: it.measurement || it.medida || it.dimensions || null,
            width: it.width ?? null,
            height: it.height ?? null,
            thickness: it.thickness ?? null,
            length: it.length ?? it.depth ?? null,
            volume_m3: it.volume_m3 ?? null,
            essence: it.essence ?? null,
            caliber: it.caliber ?? null,
            categoryName: it.categoryName ?? it.category_name ?? it.category ?? null,
            description_manual: it.description_manual ?? null,
            furniture_finish: (it.furniture_finish as string | undefined) ?? (it.description_manual as string | undefined) ?? null,
            furniture_dimensions: it.furniture_dimensions ?? null,
            is_custom_manual: it.is_custom_manual ?? null,
          };
          return isMoveis
            ? mappedItem
            : {
                ...mappedItem,
                calc_snapshot: serializeWoodQuoteItem({
                  ...it,
                  product_id: mappedItem.product_id,
                  product_name: mappedItem.product_name,
                  product_code: mappedItem.product_code,
                  unit_price: mappedItem.unit_price,
                  total_price: mappedItem.total_price,
                  unit: mappedItem.unit,
                }),
              };
        });

        // 2. Prepare Payload (Sanitize)
        // ⚠️ IMPORTANT: UPDATE endpoint has different field requirements than CREATE
        const discount = Number(quoteData.payment?.discount || 0);
        const subtotal = (quoteData.items || []).reduce((acc: number, item: unknown) => {
          const it = item as Record<string, unknown>;
          return acc + Number(it.total ?? it.total_price ?? 0);
        }, 0);
        const netTotal = Math.max(subtotal - discount, 0.01);
        const commercialTotal = isMoveis ? netTotal : Math.max(subtotal, 0.01);

        // Resolve current user for salesperson tracking
        const { data: { user } } = await supabase.auth.getUser();

        const payload: QuoteUpdatePayload = {
             customer_id: quoteData.customer?.id || reservedQuote?.customer_id || null,
             customer_name: quoteData.customer?.name || null,
             customer_phone: quoteData.customer?.phone || null,
             // Móveis usa amount_total como valor comercial final. Madeiras preserva
             // amount_total bruto e amount_net líquido para compatibilidade do fluxo atual.
             total: commercialTotal,
             // Prioritize the human-readable label for the PDF, fallback to terms ID if legacy
             payment_terms: quoteData.payment?.terms_label || quoteData.payment?.terms || null,
             salesperson_id: user?.id || null,
             // Status transitions are: draft → sent, draft → cancelled
             notes: quoteData.payment?.notes || null,
             amount_net: netTotal,
        };

        if (quoteData.status) {
            payload.status = quoteData.status;
        }

        // Only include payment_method_id if it looks like a UUID (avoid invalid values)
        if (quoteData.payment?.method && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(quoteData.payment.method)) {
            payload.payment_method_id = quoteData.payment.method;
        } else {
            payload.payment_method_id = null; // Backend explicitly demands null or valid UUID
        }

        // Only include discount_amount if > 0 (backend requires positive number)
        if (discount > 0) {
            payload.discount_amount = discount;
        } else {
            payload.discount_amount = 0;
        }

        // For UPDATE: Use 'items' not 'quote_items'
        if (mappedItems.length > 0) {
            payload.items = mappedItems;
        }

        // Handle Dates safely
        if (quoteData.valid_date) {
            try { payload.valid_until = new Date(quoteData.valid_date.split('/').reverse().join('-')).toISOString(); } catch { payload.valid_until = null; }
        } else {
            payload.valid_until = null;
        }

        if (quoteData.delivery_date) {
            try { payload.delivery_forecast = new Date(quoteData.delivery_date.split('/').reverse().join('-')).toISOString(); } catch { payload.delivery_forecast = null; }
        } else {
            payload.delivery_forecast = null;
        }

        // 3. Update Quote via Repository
        await SalesRepository.update(quoteId, payload, props.userCompany);
    },
    onSuccess: () => {
        toast({ title: "Orçamento Salvo!", description: "Dados gravados com sucesso." });
        queryClient.invalidateQueries({ queryKey: ["quotes"] });
        props.onSuccess();
        props.onOpenChange(false);
    },
    onError: (error: unknown) => {
         console.error("Erro ao salvar:", error);
         toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
    }
  });

  // OPTIMIZATION: useCallback to prevent recreating function on every render
  const handleFinish = useCallback((data: unknown) => {
      // Always Update (Edit Mode OR Reserved Mode)
      if (props.quotationToEdit || reservedQuote) {
          const currentStatus = (props.quotationToEdit as { status?: string } | undefined)?.status || 'draft';
          const newStatus = currentStatus === 'draft' ? 'sent' : currentStatus;
          updateQuoteMutation.mutate({ ...data, status: newStatus });
      } else {
          toast({ title: "Erro", description: "Orçamento não iniciado corretamente.", variant: "destructive" });
      }
  }, [props.quotationToEdit, reservedQuote, updateQuoteMutation, toast]);

  const handleCancel = useCallback((data: unknown) => {
      if (props.quotationToEdit || reservedQuote) {
          updateQuoteMutation.mutate({ ...data, status: 'cancelled' });
      } else {
          props.onOpenChange(false);
      }
  }, [props.quotationToEdit, reservedQuote, updateQuoteMutation, props.onOpenChange]);

  const handleSaveDraft = useCallback((data: unknown) => {
      if (props.quotationToEdit || reservedQuote) {
          updateQuoteMutation.mutate({ ...data, status: 'draft' });
      } else {
          toast({ title: "Erro", description: "Orçamento não iniciado.", variant: "destructive" });
      }
  }, [props.quotationToEdit, reservedQuote, updateQuoteMutation, toast]);

  const initialDataResult = useMemo(() => {
    if (!props.quotationToEdit) {
      return {
        data: {
          hub_company_id: props.userCompany,
          items: [],
          customer: null,
          payment: null,
          budget_number: 'NOVO',
          valid_date: new Date(Date.now() + 7 * 86400000).toLocaleDateString('pt-BR'),
          delivery_date: new Date(Date.now() + 15 * 86400000).toLocaleDateString('pt-BR'),
        },
        error: null,
      };
    }

    try {
      const quote = props.quotationToEdit as Record<string, unknown>;
      const customerSource = ((quote.clientes || quote.customer || {}) as Record<string, unknown>);
      const customer = {
        ...customerSource,
        id: quote.customer_id || customerSource.id,
        name: customerSource.name || quote.customer_name,
        phone: customerSource.phone || quote.customer_phone,
        email: customerSource.email || quote.customer_email,
        address: customerSource.address || quote.customer_address,
        document: customerSource.document || quote.customer_document,
        category: customerSource.category,
      };

      const quoteItems = Array.isArray(quote.quote_items) ? quote.quote_items : [];
      const items = quoteItems.map((i: unknown) => {
        const it = i as Record<string, unknown>;
        // Parse description JSON to recover persisted metadata
        let parsed: Record<string, unknown> = {};
        if (typeof it.description === 'string') {
          const trimmed = (it.description as string).trim();
          if (trimmed.startsWith('{')) {
            try { parsed = JSON.parse(trimmed); } catch { /* ignore */ }
          }
        } else if (it.description && typeof it.description === 'object') {
          parsed = it.description as Record<string, unknown>;
        }
        const dim = (parsed.furniture_dimensions || {}) as Record<string, unknown>;
        const legacyItem = {
          ...it,
          id: it.product_id || it.id,
          name: it.product_name,
          price: it.unit_price,
          total: it.total_price,
          product_code: it.product_code || parsed.product_code,
          unit: it.unit,
          width: it.width ?? parsed.width ?? dim.width,
          height: it.height ?? parsed.height ?? dim.height,
          thickness: it.thickness ?? parsed.thickness,
          length: it.length ?? parsed.length ?? dim.depth ?? dim.length,
          volume_m3: it.volume_m3 ?? parsed.volume_m3,
          dof_number: it.dof_number ?? parsed.dof_number,
          dof_color_tag: it.dof_color_tag ?? parsed.dof_color_tag,
          essence: it.essence ?? parsed.essence,
          caliber: it.caliber ?? parsed.caliber,
          categoryName: parsed.category,
          description_manual: parsed.description_manual,
          measurement: parsed.measurement,
        };
        return isMoveis ? legacyItem : rehydrateWoodQuoteItem(legacyItem);
      }) || [];

      return {
        data: {
          customer,
          items,
          payment: {
            terms: quote.payment_rule_id || quote.payment_terms,
            terms_label: quote.payment_terms,
            method: quote.payment_method_id,
            notes: quote.notes,
            discount: quote.discount_amount || quote.amount_discount || 0,
          },
          hub_company_id: props.userCompany,
          budget_number: quote.quote_number || quote.number || '---',
          valid_date: quote.valid_until ? new Date(quote.valid_until as string).toLocaleDateString('pt-BR') : '',
          delivery_date: quote.delivery_forecast ? new Date(quote.delivery_forecast as string).toLocaleDateString('pt-BR') : '',
        },
        error: null,
      };
    } catch (error) {
      if (isMoveis) throw error;

      console.error('Reabertura segura do orçamento Madeiras bloqueada:', error);
      return {
        data: null,
        error: UNSAFE_LEGACY_QUOTE_MESSAGE,
      };
    }
  }, [isMoveis, props.quotationToEdit, props.userCompany]);

  useEffect(() => {
    if (!props.open || !initialDataResult.error) return;

    toast({
      title: 'Edição bloqueada',
      description: initialDataResult.error,
      variant: 'destructive',
    });
    props.onOpenChange(false);
  }, [initialDataResult.error, props.open, props.onOpenChange, toast]);

  if (initialDataResult.error || !initialDataResult.data) {
    return null;
  }

  return (
    <GenericSalesWizard
        open={props.open}
        onOpenChange={props.onOpenChange}
        config={config}
        onFinish={handleFinish}
        onCancel={handleCancel}
        onSaveDraft={handleSaveDraft}
        generatedBudgetNumber={reservedQuote?.document_number}
        onDataChange={(data) => {
            // Trigger Reservation on Customer Select
            if (data.customer?.id && !reservedQuote && !props.quotationToEdit) {
                const customerName = data.customer.name || data.customer.customer_name || 'Cliente';
                reserveQuote(data.customer.id, customerName);
            }
        }}
        initialData={initialDataResult.data}
    />
  );
}
