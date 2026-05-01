import React, { useEffect, useState } from "react";
import { FileDigit, FileText, Info, Loader2, Download, RefreshCw } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { generatePreviewQuotePDF, downloadBlob } from "@/modules/comercial/vendas/nicho/madereira/components/WoodQuotationN8NService";
import { generateQuotationPDF } from "@/modules/comercial/vendas/nicho/madereira/components/QuotationPDFGenerator";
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

  const handleGeneratePreview = async () => {
    if (!data.items?.length || !data.customer) {
        return; 
    }

    setIsLoading(true);
    setError(null);
    try {
        console.log("Generating Preview for raw data:", data);
        
        const fmtMoney = (val: number) => val ? val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "0,00";

        // Hidratação cirúrgica do cliente: garante que endereço/CEP/bairro/cidade
        // cheguem ao gerador de PDF, mesmo quando o cadastro usa campos compostos
        // (street_type/street_name/number/complement) ou aliases pt-BR.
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
            seller_name: isMoveis ? "Barão dos Móveis Rústicos" : "Barão das Madeiras",
            items: (data.items || []).map((item: unknown, index: number) => ({
                ...item,
                index: index + 1,
                unit_price: fmtMoney(item.price || 0),
                total_price: fmtMoney(item.total || 0),
                volume_m3: (item.volume_m3 || 0).toFixed(3)
            }))
        };

        let blob: Blob;
        if (isMoveis) {
            // Branding Móveis Rústicos: bordô, logo Móveis, sem fallback Madeiras
            const totalNum = (data.items || []).reduce(
              (acc: number, item: unknown) => acc + ((item as any).total || 0), 0
            ) - (data.payment?.discount || 0);
            const moveisPayload: any = {
              number: data.budget_number || "PREVIEW",
              created_at: new Date().toISOString(),
              valid_until: data.valid_date || undefined,
              delivery_forecast: data.delivery_date || undefined,
              seller_name: "Barão dos Móveis Rústicos",
              customer_name: hydratedCustomer.name || '',
              customer_phone: hydratedCustomer.phone,
              customer_email: hydratedCustomer.email,
              customer_address: hydratedCustomer.address,
              customer_bairro: hydratedCustomer.neighborhood,
              customer_cep: hydratedCustomer.zip_code,
              customer_cidade: hydratedCustomer.city,
              customer_document: hydratedCustomer.document,
              customer_reference: hydratedCustomer.reference,
              quote_items: (data.items || []).map((item: any) => ({
                product_name: item.product_name || item.name || item.productName || 'Item',
                description: item.description || item.description_manual,
                measurement: item.measurement || item.dimensions,
                quantity: Number(item.quantity || 0),
                unit_price: Number(item.price || item.unit_price || 0),
                total_price: Number(item.total || item.total_price || 0),
                unit: item.unit || 'UN',
                code: item.code || item.product_code || item.sku,
              })),
              total: totalNum,
              payment_terms: data.payment?.terms,
              observations: data.payment?.notes,
            };
            const result = await generateQuotationPDF(moveisPayload, 'silent' as any);
            const bytes = result instanceof Blob ? await result.arrayBuffer() : (result as Uint8Array);
            blob = new Blob([bytes!], { type: 'application/pdf' });
        } else {
            blob = await generatePreviewQuotePDF(payload, data.hub_company_id);
        }
        setPdfBlob(blob);

        // Convert blob to data URL for better iframe compatibility
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = reader.result as string;
          setPdfDataUrl(dataUrl);
        };
        reader.readAsDataURL(blob);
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
