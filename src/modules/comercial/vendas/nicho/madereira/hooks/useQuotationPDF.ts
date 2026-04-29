import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/core/ui/hooks/useToast";
import { QuoteForm, WoodItem } from "./useSalesQuotationForm";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { COMPANY_CODES } from "@/core/constants/companies";
import { normalizeFurnitureQuoteItem } from "../utils/quoteItemNormalizer";
import { calculateItemM3 } from "@/core/utils/wood-calculations";

interface UseQuotationPDFProps {
  userCompany: string;
  sellerName: string;
}

export function useQuotationPDF({ userCompany, sellerName }: UseQuotationPDFProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const { data: companyScopeData } = useCompanyScope();
  const isMoveis =
    companyScopeData?.companyCode?.toUpperCase() === COMPANY_CODES.MOVEIS;

  // Clean up preview URL on unmount
  useEffect(() => {
     return () => {
         if (previewUrl) window.URL.revokeObjectURL(previewUrl);
     }
  }, [previewUrl]);

  const generatePreview = async (
    quotationForm: QuoteForm, 
    items: WoodItem[], 
    customerData: unknown,
    reservedQuoteNum?: string
  ) => {
    setIsLoadingPreview(true);
    setPreviewUrl(null);

    try {
        const total = items.reduce((acc, item) => acc + item.total, 0);
        
        const fmtMoney = (val: number) => val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const fmtDate = (dateStr?: string) => {
            if (!dateStr) return "";
            return new Date(dateStr).toLocaleDateString('pt-BR');
        };

        const previewPayload = {
            quote_number: reservedQuoteNum || "RASCUNHO",
            created_at: new Date().toLocaleDateString('pt-BR'),
            valid_until: fmtDate(quotationForm.valid_until),
            delivery_forecast: fmtDate(quotationForm.delivery_forecast),
            notes: quotationForm.notes || "",
            total_amount: fmtMoney(total - (quotationForm.discount || 0)),
            seller_name: sellerName,
            customer: customerData,
            items: items.map((item, idx) => {
                if (isMoveis) {
                  const n = normalizeFurnitureQuoteItem({
                    ...item,
                    product_name: item.productName,
                    product_code: item.code,
                    unit_price: item.price,
                    total_price: item.total,
                    description: item.is_custom_manual
                      ? item.description_manual
                      : JSON.stringify({
                          essence: item.essence,
                          furniture_dimensions: item.furniture_dimensions,
                          furniture_finish: item.furniture_finish,
                          description_manual: item.description_manual,
                          is_custom_manual: item.is_custom_manual,
                          category: item.categoryName,
                        }),
                  });
                  return {
                    index: idx + 1,
                    code: n.product_code || '-',
                    name: n.product_name,
                    material: (n.furniture_specs.essence as string) || '',
                    quantity: n.quantity,
                    unit: n.unit || 'un',
                    price: fmtMoney(n.unit_price),
                    total: fmtMoney(n.total_price),
                    length: null,
                    width: null,
                    height: null,
                    volume_m3: null,
                    dof_number: null,
                    details: n.description || '',
                  };
                }
                return {
                  index: idx + 1,
                  code: item.code || "-",
                  name: item.productName,
                  material: item.essence || '',
                  quantity: item.quantity,
                  unit: item.unit,
                  price: fmtMoney(item.price),
                  total: fmtMoney(item.total),
                  length: item.length || item.selectedLength || null,
                  width: item.width || null,
                  height: item.height || null,
                  volume_m3: (item as unknown as { volume_m3?: number }).volume_m3
                    ?? calculateItemM3({
                      is_wood: (item as unknown as { is_wood?: boolean }).is_wood,
                      uom_code: item.unit,
                      length: item.length,
                      width: item.width,
                      thickness: (item as unknown as { thickness?: number }).thickness,
                      height: item.height,
                      quantity: item.quantity,
                      selectedLength: item.selectedLength,
                    }),
                  dof_number: item.dof_lote?.dof_number || null,
                  details: item.is_custom_manual ? item.description_manual : `${item.essence || ''} ${item.caliber || ''}`.trim(),
                };
            })
        };

        const { data, error } = await supabase.functions.invoke('generate-pdf-quotation', {
            body: { 
                payload: previewPayload,
                company_id: userCompany 
            }
        });

        if (error) throw error;

        // Convert base64 to Blob
        const byteCharacters = atob(data.pdf_base64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        
        setPreviewUrl(url);
    } catch (error: unknown) {
        console.error("Error generating PDF:", error);
        toast({ title: "Erro ao gerar PDF", description: error.message, variant: "destructive" });
    } finally {
        setIsLoadingPreview(false);
    }
  };

  return {
    previewUrl,
    isLoadingPreview,
    generatePreview
  };
}
