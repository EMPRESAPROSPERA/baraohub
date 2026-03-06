
import React, { useEffect, useMemo, useCallback } from "react";
import { GenericSalesWizard } from "@/modules/comercial/vendas/_base/components/SalesWizard";
import { WOOD_SALES_CONFIG, registerMadereiraModule } from "../registerModule";
import { ModuleConfig } from "@/core/registry/ModuleConfig";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useToast } from "@/core/ui/hooks/useToast";
import { Loader2 } from "lucide-react";

import { SalesRepository } from "@/modules/comercial/vendas/shared/repositories/SalesRepository";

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

  // Ensure Module is Registered (Idempotent usually, or use a init hook)
  useEffect(() => {
      registerMadereiraModule();
  }, []);

  // Detect if quotation is in non-draft status (readonly)
  const isReadOnly = !!(props.quotationToEdit?.status && props.quotationToEdit.status !== 'draft');

  // OPTIMIZATION: Memoize config to prevent unnecessary re-renders
  const config: ModuleConfig = useMemo(() => ({
      module_niche: 'madereira',
      sales_flow: WOOD_SALES_CONFIG,
      stock_module: { enabled: true, tabs: [] } // Placeholder
  }), []);

  const [reservedQuote, setReservedQuote] = React.useState<{ id: string; document_number: string | number; customer_id?: string } | null>(null);

  // OPTIMIZATION: useCallback to prevent recreating function on every render
  const reserveQuote = useCallback(async (customerId: string, customerName: string) => {
      // Avoid if already editing (especially if readonly), or reserved
      if (props.quotationToEdit || isReadOnly || reservedQuote) return;

      try {
        console.log("Reserving Quote for customer via API:", customerName);

        const quote = await SalesRepository.create({
            customer_id: customerId,
            customer_name: customerName,
            status: 'draft',
            quote_type: 'furniture', // Specific to this dialog context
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

  const createQuoteMutation = useMutation({
    mutationFn: async (quoteData: unknown) => {
        throw new Error("Should not reach here with reservation strategy");
    }
  });

  const updateQuoteMutation = useMutation({
    mutationFn: async (quoteData: unknown) => {
        // Check if quotation is readonly
        if (isReadOnly) {
            throw new Error("Este orçamento não pode ser editado. Apenas orçamentos em rascunho podem ser modificados.");
        }

        const quoteId = props.quotationToEdit?.id || reservedQuote?.id;
        if (!quoteId) throw new Error("ID do orçamento não encontrado (nem edição, nem reserva)");

        // 1. Prepare Items
        const mappedItems = (quoteData.items || []).map((item: unknown) => ({
            product_id: item.id,
            product_name: item.name,
            quantity: item.quantity,
            unit_price: item.price,
            total_price: item.total,
            unit: item.unit || 'UN',
            dof_lote_id: item.dof_lote_id,
            description: JSON.stringify({
                essence: item.essence,
                category: item.categoryName,
                description_manual: item.description_manual
            })
        }));

        // 2. Prepare Payload (Sanitize)
        // ⚠️ IMPORTANT: UPDATE endpoint has different field requirements than CREATE
        const discount = quoteData.payment?.discount || 0;
        const total = (quoteData.items || []).reduce((acc: number, item: unknown) => acc + (item.total || 0), 0) - discount;

        const payload: any = {
             customer_id: quoteData.customer?.id || reservedQuote?.customer_id,
             customer_name: quoteData.customer?.name,
             customer_phone: quoteData.customer?.phone,
             total: Math.max(total, 0.01), // Ensure minimum positive value
             payment_terms: quoteData.payment?.terms,
             // ⚠️ Don't update status in UPDATE - backend rejects "draft → draft"
             // Status transitions are: draft → sent, draft → cancelled
             notes: quoteData.payment?.notes,
        };

        // Only include payment_method_id if it looks like a UUID (avoid invalid values)
        if (quoteData.payment?.method && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(quoteData.payment.method)) {
            payload.payment_method_id = quoteData.payment.method;
        }

        // Only include discount_amount if > 0 (backend requires positive number)
        if (discount > 0) {
            payload.discount_amount = discount;
        }

        // For UPDATE: Use 'items' not 'quote_items'
        if (mappedItems.length > 0) {
            payload.items = mappedItems;
        }

        // Handle Dates safely
        if (quoteData.valid_date) {
            try { payload.valid_until = new Date(quoteData.valid_date.split('/').reverse().join('-')).toISOString(); } catch(e){}
        }
        if (quoteData.delivery_date) {
            try { payload.delivery_forecast = new Date(quoteData.delivery_date.split('/').reverse().join('-')).toISOString(); } catch(e){}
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
          updateQuoteMutation.mutate(data);
      } else {
          // Fallback if reservation failed?
          console.warn("No reservation found, attempting create...");
          // In a perfect world we would create here, but let's assume reservation works for now
          // or we can implement a fallback create.
          // For now, let's just error or try to create on fly (but we need sequence)
          toast({ title: "Erro", description: "Orçamento não iniciado corretamente.", variant: "destructive" });
      }
  }, [props.quotationToEdit, reservedQuote, updateQuoteMutation, toast]);

  return (
    <GenericSalesWizard
        open={props.open}
        onOpenChange={props.onOpenChange}
        config={config}
        onFinish={handleFinish}
        generatedBudgetNumber={reservedQuote?.document_number}
        onDataChange={(data) => {
            // Trigger Reservation on Customer Select
            if (data.customer?.id && !reservedQuote && !props.quotationToEdit) {
                const customerName = data.customer.name || data.customer.customer_name || 'Cliente';
                reserveQuote(data.customer.id, customerName);
            }
        }}
        initialData={props.quotationToEdit ? {
            customer: { ...props.quotationToEdit.clientes, id: props.quotationToEdit.customer_id }, 
            items: props.quotationToEdit.quote_items?.map((i: unknown) => ({...i, id: i.product_id, name: i.product_name, price: i.unit_price, total: i.total_price})) || [], 
            payment: {
                terms: props.quotationToEdit.payment_terms,
                method: props.quotationToEdit.payment_method_id,
                notes: props.quotationToEdit.notes,
                discount: props.quotationToEdit.discount_amount || 0
            },
            hub_company_id: props.userCompany,
            budget_number: props.quotationToEdit.quote_number || '---',
            valid_date: props.quotationToEdit.valid_until ? new Date(props.quotationToEdit.valid_until).toLocaleDateString('pt-BR') : '',
            delivery_date: props.quotationToEdit.delivery_forecast ? new Date(props.quotationToEdit.delivery_forecast).toLocaleDateString('pt-BR') : ''
        } : {
            hub_company_id: props.userCompany,
            items: [], 
            customer: null, 
            payment: null,
            budget_number: 'NOVO', 
            valid_date: new Date(Date.now() + 7 * 86400000).toLocaleDateString('pt-BR'),
            delivery_date: new Date(Date.now() + 15 * 86400000).toLocaleDateString('pt-BR')
        }}
    />
  );
}
