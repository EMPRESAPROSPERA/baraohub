import React, { useEffect, useRef, useState } from "react";
import { FileDigit, FileText, Info, Loader2, Download, RefreshCw } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { generatePreviewQuotePDF, downloadBlob } from "@/modules/comercial/vendas/nicho/madereira/components/WoodQuotationN8NService";
import { generateQuotationPDF } from "@/modules/comercial/vendas/nicho/madereira/components/QuotationPDFGenerator";
import { prepareFurniturePDFPayload } from "@/modules/comercial/vendas/nicho/moveis/services/FurniturePDFService";
import { useToast } from "@/core/ui/hooks/useToast";

export interface ReviewStepProps {
  data: unknown;
  onUpdate: (data: unknown) => void;
  config?: unknown;
}

export function GenericReviewStep({ data, config }: ReviewStepProps) {
  const isMoveis = ((data as any)?.module_niche || (config as any)?.module_niche) === 'moveis';
  const [pdfDataUrl, setPdfDataUrl] = useState<string | null>(null);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const previousUrlRef = useRef<string | null>(null);

  // Revoga blob URL anterior sempre que uma nova for criada ou no unmount,
  // evitando que o preview persista ao reabrir o wizard "Novo Orçamento".
  const setPreviewUrl = (url: string | null) => {
    if (previousUrlRef.current && previousUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(previousUrlRef.current);
    }
    previousUrlRef.current = url;
    setPdfDataUrl(url);
  };

  useEffect(() => {
    return () => {
      if (previousUrlRef.current && previousUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(previousUrlRef.current);
        previousUrlRef.current = null;
      }
      setPdfDataUrl(null);
      setPdfBlob(null);
    };
  }, []);


  const handleGeneratePreview = async () => {
    if (!data.items?.length || !data.customer) {
        return; 
    }

    setIsLoading(true);
    setError(null);
    try {
        console.log("Generating Preview for raw data:", data);
        let blob: Blob | undefined;

        // Móveis utiliza FurniturePDFService + template oficial para gerar o preview
        if (isMoveis) {
            const items = (data as any).items || [];
            const subtotal = items.reduce((acc: number, it: any) => acc + (Number(it.total) || 0), 0);
            const discount = Number((data as any).payment?.discount || 0);

            const furniturePayload = prepareFurniturePDFPayload({
                ...(data as any),
                customer: (data as any).customer,
                quote_items: items,
                number: (data as any).budget_number || 'PREVIEW',
                quote_number: (data as any).budget_number || 'PREVIEW',
                total: subtotal - discount,
                subtotal,
                discount_amount: discount,
                payment_terms: (data as any).payment?.terms,
                payment_method: (data as any).payment?.method,
                valid_until: (data as any).valid_date,
                delivery_forecast: (data as any).delivery_date,
            });

            const result = await generateQuotationPDF(furniturePayload as any, 'silent', { documentLabel: 'ORÇAMENTO' });
            blob = result as Blob;
        } else {
            const fmtMoney = (val: number) => val ? val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "0,00";

            // Hidratação cirúrgica do cliente legada para Madeiras
            const c: any = (data as any).customer || {};
            const composedStreet =
                [c.street_type, c.street_name].filter(Boolean).join(' ').trim() +
                (c.number ? `, ${c.number}` : '') +
                (c.complement ? ` - ${c.complement}` : '');
            const composedAddress =
                c.full_address ||
                (composedStreet.trim() ? composedStreet.trim() : '') ||
                c.address ||
                c.endereco ||
                c.logradouro ||
                '';

            const hydratedCustomer = {
                ...c,
                name: c.name || c.nome || c.razao_social || '',
                phone: c.phone || c.telefone || c.celular || c.whatsapp || '',
                email: c.email || c.e_mail || '',
                document: c.document || c.cpf_cnpj || c.cnpj || c.cpf || '',
                address: composedAddress,
                zip_code: c.zip_code || c.cep || c.postal_code || '',
                neighborhood: c.neighborhood || c.bairro || '',
                city: c.city || c.cidade || c.municipio || '',
                state: c.state || c.uf || '',
                reference: c.reference || c.referencia || '',
            };

            const payload = {
                ...data,
                customer: hydratedCustomer,
                quote_number: data.budget_number || "PREVIEW",
                order_number: "PREVIEW",
                created_at: new Date().toLocaleDateString('pt-BR'),
                valid_until: data.valid_date || null,
                delivery_forecast: data.delivery_date || null,
                payment_conditions: data.payment?.terms,
                payment_terms: data.payment?.terms,
                payment_method: data.payment?.method,
                notes: data.payment?.notes || "",
                total_amount: fmtMoney((data.items || []).reduce((acc: number, item: unknown) => acc + (item.total || 0), 0)),
                discount_amount: fmtMoney(data.payment?.discount || 0), 
                total: fmtMoney(((data.items || []).reduce((acc: number, item: unknown) => acc + (item.total || 0), 0)) - (data.payment?.discount || 0)),
                seller_name: "Barão das Madeiras",
                items: (data.items || []).map((item: unknown, index: number) => ({
                    ...item,
                    index: index + 1,
                    unit_price: fmtMoney((item as any).price || 0),
                    total_price: fmtMoney((item as any).total || 0),
                    volume_m3: ((item as any).volume_m3 || 0).toFixed(3)
                }))
            };
            
            blob = await generatePreviewQuotePDF(payload, data.hub_company_id);
        }
        if (!blob) {
          throw new Error("Falha ao gerar PDF: blob vazio");
        }
        setPdfBlob(blob);

        // Usa blob URL (mais confiável que data URL em <object>/<iframe>).
        const blobUrl = URL.createObjectURL(blob);
        setPreviewUrl(blobUrl);

    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Erro desconhecido";
        console.error("Preview Generation Error:", err);
        setError(msg);
        toast({ 
            title: "Erro ao gerar visualização", 
            description: msg, 
            variant: "destructive" 
        });
    } finally {
        setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (pdfBlob) {
      downloadBlob(pdfBlob, `preview-${data.budget_number || 'orcamento'}.pdf`);
    }
  };

  // Initial Auto-Generate
  useEffect(() => {
    if (!pdfDataUrl && data.items?.length > 0) {
        handleGeneratePreview();
    }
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
                    <div className="flex gap-2">
                        {pdfBlob && (
                            <Button 
                                variant="outline" 
                                size="sm" 
                                className="h-8 text-xs gap-2"
                                onClick={handleDownload}
                            >
                                <Download className="h-3 w-3" />
                                Baixar PDF
                            </Button>
                        )}
                        <Button 
                            variant="outline" 
                            size="sm" 
                            className="h-8 text-xs gap-2 border-primary/20 hover:bg-primary/5"
                            onClick={handleGeneratePreview}
                            disabled={isLoading}
                        >
                            {isLoading ? <Loader2 className="h-3 w-3 animate-spin"/> : <RefreshCw className="h-3 w-3" />}
                            {isLoading ? "Gerando..." : "Atualizar Visualização"}
                        </Button>
                    </div>
                </div>

                {/* PDF Content */}
                <div className="flex-1 bg-slate-100 dark:bg-slate-900/50 p-6 overflow-y-auto flex justify-center custom-scrollbar relative">
                    {isLoading ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/50 backdrop-blur-sm z-10 transition-all">
                             <Loader2 className="h-10 w-10 text-primary animate-spin mb-4" />
                             <p className="text-sm font-medium text-muted-foreground animate-pulse">Gerando PDF...</p>
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center h-full text-destructive gap-3">
                            <FileText className="h-12 w-12 stroke-1" />
                            <p className="text-sm font-medium">Erro ao gerar preview</p>
                            <p className="text-xs text-muted-foreground max-w-sm text-center">{error}</p>
                            <Button variant="outline" size="sm" onClick={handleGeneratePreview} className="mt-2">
                                <RefreshCw className="h-3 w-3 mr-2" />
                                Tentar novamente
                            </Button>
                        </div>
                    ) : pdfDataUrl ? (
                         <object 
                            data={pdfDataUrl} 
                            type="application/pdf"
                            className="w-full max-w-[800px] h-full shadow-lg rounded-sm bg-white"
                        >
                            <div className="flex flex-col items-center justify-center h-full gap-3 p-8">
                                <FileText className="h-12 w-12 text-muted-foreground stroke-1" />
                                <p className="text-sm text-muted-foreground">Seu navegador não suporta visualização de PDF embutida.</p>
                                <Button variant="default" size="sm" onClick={handleDownload}>
                                    <Download className="h-4 w-4 mr-2" />
                                    Baixar PDF para visualizar
                                </Button>
                            </div>
                        </object>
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
                        <Info className="h-4 w-4 text-primary" />
                        <span>Verifique se todos os dados estão corretos antes de concluir. Este documento é uma simulação.</span>
                    </div>
                </div>

             </div>
        </div>
    </div>
  );
}
