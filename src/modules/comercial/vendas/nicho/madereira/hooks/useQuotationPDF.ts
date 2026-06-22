import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/core/ui/hooks/useToast";
import { QuoteForm, WoodItem } from "./useSalesQuotationForm";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { COMPANY_CODES } from "@/core/constants/companies";
import { normalizeFurnitureQuoteItem } from "../utils/quoteItemNormalizer";
import { calculateItemM3 } from "@/core/utils/wood-calculations";
import { generateWoodQuotationPDF, type WoodQuotationPDFData } from "../components/WoodQuotationPDFGenerator";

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
                const dofLote = item.dof_lote as { dof_number?: string | null; color_tag?: string | null } | undefined;
                const dofColorTag = (item as unknown as { dof_color_tag?: string | null }).dof_color_tag
                  || dofLote?.color_tag
                  || null;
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
                  dof_number: (item as unknown as { dof_number?: string | null }).dof_number
                    || dofLote?.dof_number
                    || null,
                  dof_color_tag: dofColorTag,
                  details: item.is_custom_manual ? item.description_manual : [
                    item.essence,
                    item.caliber,
                    dofColorTag
                      ? `Cor DOF: ${dofColorTag}`
                      : null,
                  ].filter(Boolean).join(' ').trim(),
                };
            })
        };

        if (!isMoveis) {
          const customer = (customerData || {}) as Record<string, unknown>;
          const text = (...keys: string[]) => {
            for (const key of keys) {
              const value = customer[key];
              if (value !== undefined && value !== null && String(value).trim()) {
                return String(value);
              }
            }
            return '';
          };
          const woodPdfData: WoodQuotationPDFData = {
            number: previewPayload.quote_number,
            created_at: new Date().toISOString(),
            valid_until: quotationForm.valid_until,
            delivery_forecast: quotationForm.delivery_forecast,
            seller_name: sellerName,
            customer_name: text('name', 'customer_name') || quotationForm.customer_name,
            customer_phone: text('phone', 'customer_phone') || quotationForm.customer_phone,
            customer_email: text('email'),
            customer_address: text('address', 'street', 'customer_address'),
            customer_bairro: text('neighborhood', 'bairro'),
            customer_cep: text('zip_code', 'cep', 'postal_code'),
            customer_cidade: text('city', 'cidade'),
            customer_document: text('document', 'cnpj', 'cpf'),
            customer_reference: text('reference', 'address_reference'),
            quote_items: items.map((item) => {
              const dofLote = item.dof_lote as { dof_number?: string | null; color_tag?: string | null } | undefined;
              const dofNumber = item.dof_number || dofLote?.dof_number || null;
              const dofColor = item.dof_color_tag || dofLote?.color_tag || null;
              const volumeM3 = item.volume_m3 ?? calculateItemM3({
                is_wood: item.is_wood,
                uom_code: item.unit,
                length: item.length,
                width: item.width,
                thickness: item.thickness,
                height: item.height,
                quantity: item.quantity,
                selectedLength: item.selectedLength,
              });
              return {
                product_name: item.productName,
                code: item.code,
                material: item.essence || item.categoryName || item.productName,
                length: item.length || item.selectedLength,
                width: item.width,
                height: item.height || item.thickness,
                volume_m3: volumeM3,
                dof_number: dofNumber,
                dof_color_tag: dofColor,
                quantity: item.quantity,
                unit_price: item.price,
                total_price: item.total,
                unit: item.unit,
                description: item.description_manual,
              };
            }),
            total: total - (quotationForm.discount || 0),
            discount: quotationForm.discount || 0,
            payment_terms: quotationForm.payment_terms,
            observations: quotationForm.notes,
          };

          const pdfResult = await generateWoodQuotationPDF(woodPdfData, 'download');
          const blob = pdfResult instanceof Blob
            ? pdfResult
            : new Blob([pdfResult], { type: 'application/pdf' });
          const url = window.URL.createObjectURL(blob);
          setPreviewUrl(url);
          return;
        }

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
