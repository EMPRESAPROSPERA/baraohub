import React, { useEffect, useState } from "react";
import { FileDigit, FileText, Info, Loader2 } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { generatePreviewQuotePDF } from "@/modules/comercial/vendas/nicho/madereira/components/WoodQuotationN8NService";
import { useToast } from "@/core/ui/hooks/useToast";

export interface ReviewStepProps {
  data: unknown;
  onUpdate: (data: unknown) => void;
  config?: unknown;
}

export function GenericReviewStep({ data }: ReviewStepProps) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleGeneratePreview = async () => {
    // Avoid generating if no items/customer (optional validation)
    if (!data.items?.length || !data.customer) {
        return; 
    }

    setIsLoading(true);
    try {
        console.log("Generating Preview for raw data:", data);
        
        // Helper to format money as "0,00" string
        const fmtMoney = (val: number) => val ? val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "0,00";

        // Normalize Data for N8N (Flattening & Formatting to match Legacy structure)
        const payload = {
            ...data,
            quote_number: data.budget_number || "PREVIEW",
            order_number: "PREVIEW",
            // Dates as dd/mm/yyyy
            created_at: new Date().toLocaleDateString('pt-BR'),
            valid_until: data.valid_date || null, // Already dd/mm/yyyy from inputs
            delivery_forecast: data.delivery_date || null, // Already dd/mm/yyyy from inputs
            
            // Payment info
            payment_conditions: data.payment?.terms,
            payment_terms: data.payment?.terms, // Send both to be safe
            payment_method: data.payment?.method,
            notes: data.payment?.notes || "",
            
            // Monetary values as Strings "150,00"
            total_amount: fmtMoney((data.items || []).reduce((acc: number, item: unknown) => acc + (item.total || 0), 0)),
            discount_amount: fmtMoney(data.payment?.discount || 0), 
            total: fmtMoney(((data.items || []).reduce((acc: number, item: unknown) => acc + (item.total || 0), 0)) - (data.payment?.discount || 0)),
            
            seller_name: "Barão das Madeiras", // Default or from user context if available

            // Map and Format Items
            items: (data.items || []).map((item: unknown, index: number) => ({
                ...item,
                index: index + 1,
                unit_price: fmtMoney(item.price || 0),
                total_price: fmtMoney(item.total || 0),
                volume_m3: (item.volume_m3 || 0).toFixed(3)
            }))
        };

        const blob = await generatePreviewQuotePDF(payload, data.hub_company_id);
        const url = URL.createObjectURL(blob);
        setPdfUrl(url);
    } catch (error) {
        console.error("Preview Generation Error:", error);
        toast({ 
            title: "Erro ao gerar visualização", 
            description: "Não foi possível gerar o PDF de pré-visualização. Verifique os serviços.", 
            variant: "destructive" 
        });
    } finally {
        setIsLoading(false);
    }
  };

  // Initial Auto-Generate
  useEffect(() => {
    if (!pdfUrl && data.items?.length > 0) {
        handleGeneratePreview();
    }
    return () => {
        if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, []);

  return (
    <div className="flex flex-col h-full overflow-hidden">
        <div className="flex-1 p-4 overflow-hidden relative">
             <div className="flex flex-col h-full bg-muted/10 rounded-lg overflow-hidden border custom-scrollbar shadow-sm">
                
                {/* Preview Header */}
                <div className="flex justify-between items-center p-3 border-b bg-background">
                    <div className="flex items-center gap-2 text-primary">
                        <FileDigit className="h-4 w-4" />
                        <span className="font-bold text-sm">Pré-visualização do PDF</span>
                    </div>
                    <Button 
                        variant="outline" 
                        size="sm" 
                        className="h-8 text-xs gap-2 border-primary/20 hover:bg-primary/5"
                        onClick={handleGeneratePreview}
                        disabled={isLoading}
                    >
                        {isLoading ? <Loader2 className="h-3 w-3 animate-spin"/> : <FileText className="h-3 w-3" />}
                        {isLoading ? "Gerando..." : "Atualizar Visualização"}
                    </Button>
                </div>

                {/* PDF Content */}
                <div className="flex-1 bg-slate-100 dark:bg-slate-900/50 p-6 overflow-y-auto flex justify-center custom-scrollbar relative">
                    {isLoading ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/50 backdrop-blur-sm z-10 transition-all">
                             <Loader2 className="h-10 w-10 text-primary animate-spin mb-4" />
                             <p className="text-sm font-medium text-muted-foreground animate-pulse">Gerando PDF...</p>
                        </div>
                    ) : pdfUrl ? (
                         <iframe 
                            src={pdfUrl} 
                            className="w-full max-w-[800px] h-full shadow-lg rounded-sm bg-white"
                            title="PDF Preview"
                        />
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3 opacity-60">
                            <FileText className="h-12 w-12 stroke-1" />
                            <p>O pré-visualização aparecerá aqui.</p>
                            {!data.items?.length && <p className="text-xs text-red-400">Adicione itens para visualizar.</p>}
                        </div>
                    )}
                </div>

                {/* Disclaimer Footer */}
                <div className="p-3 border-t bg-background">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Info className="h-4 w-4 text-blue-500" />
                        <span>Verifique se todos os dados estão corretos antes de concluir. Este documento é uma simulação.</span>
                    </div>
                </div>

             </div>
        </div>
    </div>
  );
}
