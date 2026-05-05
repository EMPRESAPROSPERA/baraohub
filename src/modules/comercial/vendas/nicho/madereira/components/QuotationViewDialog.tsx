import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Card, CardContent } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Separator } from "@/core/ui/library/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/core/ui/library/table";
import { 
  Box, Calendar, ChevronDown, ChevronRight, Download, Edit2, FileText, Hash, Info, Mail, MapPin, Package, Phone, Printer, Send, Trash2, User, Wallet, X, FileMinus
} from "lucide-react";
import { prepareFurniturePDFPayload } from "../../moveis/services/FurniturePDFService";
import { Button } from "@/core/ui/library/button";
import { Label } from "@/core/ui/library/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/core/ui/library/alert-dialog";
import { generateQuotationPDF } from "./QuotationPDFGenerator";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { cn } from "@/core/ui/utils";
import {
  parseDescriptionPayload,
  composeReadableDescription,
  composeMeasurement,
  normalizeFurnitureQuoteItem,
} from "../utils/quoteItemNormalizer";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { COMPANY_CODES } from "@/core/constants/companies";

interface QuoteItem {
  id?: string;
  product_name: string;
  description?: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  measurement?: string;
  unit?: string;
  image_url?: string;
  product_code?: string;
}

interface QuotationViewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  generatePDF?: (data: unknown, action: 'download' | 'print' | 'open') => Promise<Uint8Array | Blob | void>;
  quotation: {
    id: string;
    number: string;
    created_at: string;
    valid_until?: string;
    customer_name: string;
    customer_phone?: string;
    customer_email?: string;
    customer_address?: string;
    customer_document?: string;
    status: string;
    quote_items?: QuoteItem[];
    total: number;
    payment_terms?: string;
    notes?: string;
    company_cnpj?: string;
    pdf_url?: string;
  } | null;
  onEdit?: () => void;
  onDelete?: (id: string) => void;
  isDeleting?: boolean;
  isLoading?: boolean;
}

export const QuotationViewDialog: React.FC<QuotationViewDialogProps> = ({
  open,
  onOpenChange,
  generatePDF,
  quotation,
  onEdit,
  onDelete,
  isDeleting = false,
  isLoading = false,
}) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("geral");
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  // P0 G3 — gate MOVEIS para usar normalizador canônico em render e PDF.
  const { data: companyScopeData } = useCompanyScope();
  const isMoveis =
    companyScopeData?.companyCode?.toUpperCase() === COMPANY_CODES.MOVEIS;

  const toggleRow = (idx: number) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(idx)) {
      newExpanded.delete(idx);
    } else {
      newExpanded.add(idx);
    }
    setExpandedRows(newExpanded);
  };

  useEffect(() => {
    if (!open) {
      setPdfUrl(null);
      setActiveTab('geral');
      setExpandedRows(new Set());
      return;
    }

    // Ignore legacy pdf_url for Móveis flow — always regenerate via the
    // official template so the MEDIDA column is present.
    if (activeTab !== 'pdf') {
      setPdfUrl(null);
    }

    if (activeTab === 'pdf' && quotation) {
      handleGeneratePreview();
    }
  }, [open, quotation, activeTab]);

  if (!quotation) {
    if (!isLoading) return null;
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Carregando orçamento...</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center py-16 gap-4">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
            <p className="text-sm text-muted-foreground">Carregando itens do orçamento...</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // P0 fix: normalize items reading from all possible sources (view, base table,
  // legacy keys) and map column aliases (product_code/product_sku/code,
  // unit_price/price, unit/uom, total_price/total) — same shape as buildPDFPayload.
  const rawItemsSource =
    (quotation as any).quote_items
    || (quotation as any).mod_crm_quote_items
    || (quotation as any).mod_comercial_orcamentos_itens
    || (quotation as any).items
    || [];

  const quoteItems: QuoteItem[] = (Array.isArray(rawItemsSource) ? rawItemsSource : []).map((it: any) => {
    if (isMoveis) {
      const n = normalizeFurnitureQuoteItem(it);
      return {
        id: n.id,
        product_code: n.product_code || '',
        product_name: n.product_name,
        description: n.description || '',
        measurement: n.measurement || '',
        unit: n.unit || 'un',
        quantity: n.quantity,
        unit_price: n.unit_price,
        total_price: n.total_price,
        image_url: n.image_url,
      };
    }
    const raw = it as Record<string, unknown>;
    const parsed = parseDescriptionPayload(raw.description);
    const readableDesc = composeReadableDescription(raw, parsed);
    const measure = composeMeasurement(raw, parsed);
    const quantity = Number(it.quantity) || 0;
    const unit_price = Number(it.unit_price ?? it.price) || 0;
    const total_price = Number(it.total_price ?? it.total) || quantity * unit_price;
    return {
      id: it.id,
      product_code: it.product_code || it.code || it.product_sku || '',
      product_name: it.product_name || it.name || 'Item',
      description: readableDesc || '',
      measurement: measure || '',
      unit: it.unit || it.uom || 'un',
      quantity,
      unit_price,
      total_price,
      image_url: it.image_url,
    };
  });

  // Normaliza payload para o gerador de PDF — alinha campos vindos da view do banco
  // (product_code, product_name) com o que o template espera (code, description, measurement, unit).
  // Aplica o mesmo parse de description JSON do QuotationModule para que o PDF
  // não receba JSON cru e a coluna MEDIDA fique preenchida.
  const buildPDFPayload = (q: typeof quotation, hidePrices = false) => {
    if (isMoveis) {
      return {
        ...prepareFurniturePDFPayload(q),
        hidePrices
      };
    }

    const rawItems = (q as any).quote_items
      || (q as any).mod_crm_quote_items
      || [];
    return {
      ...q,
      hidePrices,
      quote_items: (Array.isArray(rawItems) ? rawItems : []).map((it: any) => {
        const raw = it as Record<string, unknown>;
        const parsed = parseDescriptionPayload(raw.description);
        const readableDesc = composeReadableDescription(raw, parsed);
        const measure = composeMeasurement(raw, parsed);
        const quantity = Number(it.quantity) || 0;
        const unit_price = Number(it.unit_price ?? it.price) || 0;
        const total_price = Number(it.total_price ?? it.total) || quantity * unit_price;
        const productName = it.product_name || it.name || '';
        return {
          ...it,
          code: it.product_code || it.code || it.product_sku || '',
          description: readableDesc || productName || '',
          measurement: measure || '',
          unit: it.unit || 'un',
          quantity,
          unit_price,
          total_price,
          product_code: it.product_code || it.code || it.product_sku || '',
          product_name: productName,
        };
      }),
    };
  };

  const handleGeneratePreview = async () => {
    try {
      const generator = generatePDF || generateQuotationPDF;
      const pdfBlob = await generator(buildPDFPayload(quotation) as unknown, 'open') as Blob;
      if (pdfBlob) {
        const url = URL.createObjectURL(pdfBlob);
        setPdfUrl(url);
      }
    } catch (error) {
      console.error("Erro ao gerar preview de PDF:", error);
    }
  };

  const handleDownload = async () => {
    const generator = generatePDF || generateQuotationPDF;
    await generator(buildPDFPayload(quotation) as unknown, 'download');
  };

  const handlePrint = async () => {
    const generator = generatePDF || generateQuotationPDF;
    await generator(buildPDFPayload(quotation) as unknown, 'print');
  };

  const handleWhatsApp = () => {
    if (!quotation.customer_phone) return;
    const phone = quotation.customer_phone.replace(/\D/g, '');
    const text = encodeURIComponent(`Olá ${quotation.customer_name}, segue o orçamento Nº ${quotation.number} conforme solicitado.`);
    window.open(`https://wa.me/55${phone}?text=${text}`, '_blank');
  };

  const getStatusConfig = (status: string) => {
    const statusMap: Record<string, { label: string; color: string; bg: string }> = {
      draft: { label: 'Rascunho', color: 'text-slate-600', bg: 'bg-slate-100' },
      sent: { label: 'Enviado', color: 'text-primary', bg: 'bg-primary/5' },
      approved: { label: 'Aprovado', color: 'text-emerald-600', bg: 'bg-emerald-50' },
      won: { label: 'Ganho', color: 'text-green-600', bg: 'bg-green-50' },
      lost: { label: 'Perdido', color: 'text-red-600', bg: 'bg-red-50' }
    };
    return statusMap[status] || statusMap.draft;
  };

  const status = getStatusConfig(quotation.status);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl h-[90vh] flex flex-col p-0 overflow-hidden border-none shadow-2xl">
        {/* Header - Premium Minimalist 2-Row Design */}
        <div className="flex flex-col border-b z-20 w-full p-0">
            
            {/* ROW 1: Window Bar */}
            <div className="px-5 py-2.5 bg-background flex items-center justify-between border-b border-border/40">
                <div className="flex items-center gap-3">
                     <div className="h-7 w-7 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20">
                        <FileText className="h-4 w-4 text-primary" />
                     </div>
                     <div className="flex items-center gap-3">
                        <div className="flex items-baseline gap-2">
                            <DialogTitle className="text-base font-black tracking-tight text-foreground">
                                Orçamento
                            </DialogTitle>
                            <span className="font-mono font-bold text-sm text-muted-foreground select-none">#{quotation.number}</span>
                        </div>

                        <Badge variant="outline" className={cn("text-[9px] h-4 px-1.5 font-bold uppercase tracking-wider border-none shadow-none ml-1", status.bg, status.color)}>
                            {status.label}
                        </Badge>
                     </div>
                </div>

                <div className="flex items-center gap-1">
                    {onEdit && (
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={onEdit}
                            className="h-8 w-8 text-primary hover:text-primary hover:bg-primary/5 rounded-md transition-colors"
                            title="Editar Orçamento"
                        >
                            <Edit2 className="h-4 w-4" />
                        </Button>
                    )}

                    {onDelete && (
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => setShowDeleteConfirm(true)}
                            disabled={isDeleting || quotation.status === 'approved' || quotation.status === 'won' || quotation.status === 'ACCEPTED' || quotation.status === 'IN_PAYMENT'}
                            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                            title="Excluir Orçamento"
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    )}
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => onOpenChange(false)}
                        className="h-8 w-8 p-0 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all"
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {/* ROW 2: Context & Action Toolbar */}
            <div className="px-5 py-2.5 bg-muted/20 flex items-center justify-between gap-4">
                <div className="flex items-center gap-6 flex-1 min-w-0">
                    <div className="flex flex-col">
                        <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1 opacity-70">Cliente</span>
                        <div className="flex items-center gap-2 text-[11px] font-bold text-foreground">
                            <User className="h-3 w-3 text-primary" />
                            <span className="truncate max-w-[200px]">{quotation.customer_name}</span>
                        </div>
                    </div>
                    {quotation.customer_phone && (
                        <div className="hidden sm:flex flex-col border-l border-muted-foreground/10 pl-5">
                            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1 opacity-70">Contato</span>
                            <div className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
                                <Phone className="h-3 w-3 opacity-60" />
                                <span>{quotation.customer_phone}</span>
                            </div>
                        </div>
                    )}
                    <div className="hidden lg:flex flex-col border-l border-muted-foreground/10 pl-5">
                        <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1 opacity-70">Validade</span>
                        <div className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
                            <Calendar className="h-3 w-3 opacity-60" />
                            <span>{quotation.valid_until ? new Date(quotation.valid_until).toLocaleDateString('pt-BR') : 'Sem data'}</span>
                        </div>
                    </div>
                    <div className="flex flex-col border-l border-muted-foreground/10 pl-5">
                        <span className="text-[10px] font-black text-primary/60 uppercase tracking-widest leading-none mb-1">Valor Final</span>
                        <div className="flex items-center gap-2 text-[13px] font-black text-primary">
                            <Wallet className="h-3.5 w-3.5 opacity-80" />
                            <span className="tracking-tighter">R$ {quotation.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2 self-end">
                    {isMoveis && (
                        <Button variant="outline" size="sm" className="h-8 px-3 gap-1.5 font-bold text-[10px] uppercase tracking-wider bg-background border-muted/50 hover:border-primary/40 shadow-sm" 
                            onClick={async () => {
                                const generator = generatePDF || generateQuotationPDF;
                                await generator(buildPDFPayload(quotation, true) as unknown, 'download');
                            }}>
                            <FileMinus className="h-3 w-3" />
                            PDF p/ Produção
                        </Button>
                    )}
                    <Button variant="outline" size="sm" className="h-8 px-3 gap-1.5 font-bold text-[10px] uppercase tracking-wider bg-background border-muted/50 hover:border-primary/40 shadow-sm" onClick={handlePrint}>
                        <Printer className="h-3 w-3" />
                        Imprimir
                    </Button>
                    <Button variant="outline" size="sm" className="h-8 px-3 gap-1.5 font-bold text-[10px] uppercase tracking-wider text-green-600 hover:text-green-700 bg-green-50 border-green-200/50" onClick={handleWhatsApp}>
                        <Send className="h-3 w-3" />
                        WhatsApp
                    </Button>
                    <Button variant="default" size="sm" className="h-8 px-5 gap-1.5 font-bold text-[10px] uppercase tracking-wider shadow-md" onClick={handleDownload}>
                        <Download className="h-3 w-3" />
                        Gerar PDF
                    </Button>
                </div>
            </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0 bg-background overflow-hidden relative">
          <div className="px-5 border-b bg-muted/10 h-10 flex items-center shrink-0">
            <TabsList className="bg-transparent h-full p-0 gap-6">
              <TabsTrigger value="geral" className="h-full rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-1 text-[10px] font-black uppercase tracking-widest transition-all">
                Visão Geral
              </TabsTrigger>
              <TabsTrigger value="pdf" className="h-full rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-1 text-[10px] font-black uppercase tracking-widest transition-all gap-2">
                Visualização PDF
                <Badge variant="secondary" className="px-1 py-0 h-3.5 text-[8px] font-black tracking-widest bg-emerald-50 text-emerald-600 border border-emerald-200/50 uppercase">Preview</Badge>
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="flex-1 flex flex-col overflow-hidden relative">
            <TabsContent value="geral" className="m-0 focus-visible:ring-0 data-[state=active]:flex-1 data-[state=active]:flex data-[state=active]:flex-col data-[state=active]:overflow-hidden">
               <ScrollArea className="h-full w-full">
                  <div className="p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Card do Cliente */}
                        <Card className="col-span-2 shadow-sm border-muted/50 overflow-hidden">
                        <div className="px-5 py-3 border-b bg-muted/20 flex items-center gap-2">
                            <User className="h-4 w-4 text-primary" />
                            <h3 className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground">Dados do Cliente</h3>
                        </div>
                        <CardContent className="p-6">
                            <div className="grid md:grid-cols-2 gap-6">
                            <div className="space-y-4">
                                <div>
                                <Label className="text-[10px] text-muted-foreground uppercase">Nome Completo</Label>
                                <p className="text-base font-semibold text-foreground">{quotation.customer_name}</p>
                                </div>
                                <div className="flex gap-8">
                                <div>
                                    <Label className="text-[10px] text-muted-foreground uppercase">Documento</Label>
                                    <p className="text-sm font-medium">{quotation.customer_document || '—'}</p>
                                </div>
                                <div>
                                    <Label className="text-[10px] text-muted-foreground uppercase">Telefone</Label>
                                    <p className="text-sm font-medium flex items-center gap-1.5">
                                    <Phone className="h-3 w-3 text-primary" />
                                    {quotation.customer_phone || '—'}
                                    </p>
                                </div>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <div>
                                <Label className="text-[10px] text-muted-foreground uppercase">E-mail</Label>
                                <p className="text-sm font-medium flex items-center gap-1.5">
                                    <Mail className="h-3 w-3 text-primary" />
                                    {quotation.customer_email || '—'}
                                </p>
                                </div>
                                <div>
                                <Label className="text-[10px] text-muted-foreground uppercase">Endereço</Label>
                                <p className="text-xs text-muted-foreground leading-relaxed flex items-start gap-1.5 mt-1">
                                    <MapPin className="h-3 w-3 text-primary shrink-0 mt-0.5" />
                                    {quotation.customer_address || 'Endereço não informado'}
                                </p>
                                </div>
                            </div>
                            </div>
                        </CardContent>
                        </Card>

                        {/* Card de Datas/Resumo */}
                        <Card className="shadow-md border-primary/20 bg-primary/[0.03] overflow-hidden flex flex-col">
                        <div className="px-5 py-3 border-b bg-primary/5 flex items-center gap-2">
                            <Info className="h-4 w-4 text-primary" />
                            <h3 className="text-[11px] font-black uppercase tracking-[0.15em] text-primary">Resumo Executivo</h3>
                        </div>
                        <CardContent className="p-6 flex-1 flex flex-col justify-between">
                            <div className="space-y-4">
                            <div className="grid grid-cols-1 gap-3">
                                <div className="flex justify-between items-center bg-background/50 p-2 rounded border border-dashed border-primary/10">
                                    <span className="text-[10px] font-bold text-muted-foreground uppercase">ID do Orçamento</span>
                                    <span className="font-mono text-xs font-bold">{quotation.id.substring(0,8)}</span>
                                </div>
                                <div className="flex justify-between items-center bg-background/50 p-2 rounded border border-dashed border-primary/10">
                                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Data Emissão</span>
                                    <span className="text-sm font-bold">{new Date(quotation.created_at).toLocaleDateString('pt-BR')}</span>
                                </div>
                                <div className="flex justify-between items-center bg-background/50 p-2 rounded border border-dashed border-primary/10">
                                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Status Comercial</span>
                                    <Badge variant="outline" className={cn("text-[10px] h-5", status.bg, status.color, "border-none shadow-none font-bold")}>
                                    {status.label}
                                    </Badge>
                                </div>
                            </div>
                            </div>

                            <div className="mt-8 pt-4 border-t border-dashed border-primary/20">
                                <p className="text-[9px] font-black text-primary/60 tracking-widest uppercase mb-1">Valor Total Liquido</p>
                                <p className="text-3xl font-black text-primary tracking-tighter">
                                R$ {quotation.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </p>
                            </div>
                        </CardContent>
                        </Card>
                    </div>

                    {/* Tabela de Itens */}
                    <Card className="shadow-sm border-muted/50 overflow-hidden">
                        <div className="px-5 py-3 border-b bg-muted/20 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Package className="h-4 w-4 text-primary" />
                            <h3 className="text-[11px] font-black uppercase tracking-[0.15em] text-muted-foreground">Lista de Produtos / Serragem</h3>
                        </div>
                        <Badge variant="outline" className="font-mono text-[10px] border-primary/20 bg-primary/5 text-primary">
                            {quoteItems.length} ITENS CADASTRADOS
                        </Badge>
                        </div>
                        <Table>
                        <TableHeader className="bg-muted/30">
                            <TableRow className="hover:bg-transparent border-b-2">
                            <TableHead className="w-[40px] px-0 h-10"></TableHead>
                            <TableHead className="text-[10px] font-black py-4 uppercase tracking-wider">Descrição do Produto</TableHead>
                            <TableHead className="text-center text-[10px] font-black py-4 uppercase tracking-wider">Qtd</TableHead>
                            <TableHead className="text-right text-[10px] font-black py-4 uppercase tracking-wider">Preço Unit.</TableHead>
                            <TableHead className="text-right text-[10px] font-black py-4 uppercase tracking-wider pr-6">Valor Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {quoteItems.map((item, idx) => {
                                const isExpanded = expandedRows.has(idx);
                                return (
                                <React.Fragment key={idx}>
                                    <TableRow className={cn(
                                        "group transition-colors border-muted/30 cursor-pointer",
                                        isExpanded ? "bg-primary/[0.04]" : "hover:bg-primary/[0.02]"
                                    )} onClick={() => toggleRow(idx)}>
                                        <TableCell className="text-center px-0">
                                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 hover:bg-transparent">
                                                {isExpanded ? 
                                                    <ChevronDown className="h-4 w-4 text-primary animate-in fade-in" /> : 
                                                    <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                                                }
                                            </Button>
                                        </TableCell>
                                        <TableCell className="py-4">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="font-bold text-sm group-hover:text-primary transition-colors tracking-tight">{item.product_name}</span>
                                                {!isExpanded && item.description && (
                                                    <span className="text-[10px] text-muted-foreground/80 truncate max-w-[300px]">
                                                        {item.description}
                                                    </span>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-center font-bold text-sm tracking-tighter py-4">{item.quantity}</TableCell>
                                        <TableCell className="text-right font-mono text-xs text-muted-foreground py-4">R$ {item.unit_price.toFixed(2)}</TableCell>
                                        <TableCell className="text-right py-4 pr-6">
                                            <span className="font-black text-sm tracking-tight">R$ {item.total_price.toFixed(2)}</span>
                                        </TableCell>
                                    </TableRow>
                                    
                                    {isExpanded && (
                                        <TableRow className="bg-primary/[0.03] border-none hover:bg-primary/[0.03]">
                                            <TableCell colSpan={5} className="p-0 border-none">
                                                <div className="px-12 py-5 animate-in slide-in-from-top-2 duration-300">
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                        {/* Descrição Detalhada */}
                                                        <div className="space-y-3">
                                                            <div className="flex items-center gap-2">
                                                                <div className="h-1 w-4 bg-primary/40 rounded-full" />
                                                                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-primary/70">Especificações Técnicas</span>
                                                            </div>
                                                            <div className="bg-background/60 p-4 rounded-xl border border-primary/5 shadow-sm relative group/info overflow-hidden">
                                                                <Box className="absolute -right-2 -bottom-2 h-12 w-12 text-primary/5 -rotate-12 transition-transform group-hover/info:rotate-0 group-hover/info:scale-110" />
                                                                <div className="relative z-10">
                                                                    {item.id && (
                                                                        <div className="flex items-center gap-1.5 mb-2">
                                                                            <Hash className="h-3 w-3 text-muted-foreground/50" />
                                                                            <span className="text-[10px] font-mono text-muted-foreground/60 select-all">{item.id}</span>
                                                                        </div>
                                                                    )}
                                                                    <p className="text-[13px] leading-relaxed text-foreground font-medium whitespace-pre-wrap">
                                                                        {item.description || 'Nenhuma descrição técnica informada para este item.'}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Resumo de Custos do Item */}
                                                        <div className="space-y-3">
                                                            <div className="flex items-center gap-2">
                                                                <div className="h-1 w-4 bg-primary/40 rounded-full" />
                                                                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-primary/70">Composição de Preço</span>
                                                            </div>
                                                            <div className="grid grid-cols-2 gap-3">
                                                                <div className="bg-background/40 p-3 rounded-lg border border-dashed border-primary/10">
                                                                    <p className="text-[8px] font-bold text-muted-foreground uppercase mb-1">Qtd</p>
                                                                    <p className="text-xs font-black">{item.quantity} un</p>
                                                                </div>
                                                                <div className="bg-background/40 p-3 rounded-lg border border-dashed border-primary/10">
                                                                    <p className="text-[8px] font-bold text-muted-foreground uppercase mb-1">Unitário</p>
                                                                    <p className="text-xs font-black text-primary">R$ {item.unit_price.toFixed(2)}</p>
                                                                </div>
                                                                <div className="bg-background/40 p-3 rounded-lg border border-dashed border-primary/10 col-span-2 flex justify-between items-center">
                                                                    <p className="text-[8px] font-black text-muted-foreground uppercase pr-2">Total do Item</p>
                                                                    <p className="text-sm font-black text-primary underline decoration-primary/20 underline-offset-4 decoration-2">
                                                                        R$ {item.total_price.toFixed(2)}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </React.Fragment>
                                );
                            })}
                        </TableBody>
                        </Table>
                    </Card>

                    {/* Notas e Pagamento */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-12">
                        <Card className="shadow-sm border-muted/50 overflow-hidden">
                        <div className="px-5 py-2.5 border-b bg-muted/10 flex items-center gap-2">
                            <Wallet className="h-3.5 w-3.5 text-primary" />
                            <h3 className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Condição de Faturamento</h3>
                        </div>
                        <CardContent className="p-5">
                            <div className="p-4 bg-primary/[0.02] rounded-lg text-sm font-medium text-foreground min-h-[60px] border border-dashed border-primary/10">
                            {quotation.payment_terms || 'Consulte condições com o vendedor'}
                            </div>
                        </CardContent>
                        </Card>
                        <Card className="shadow-sm border-muted/50 overflow-hidden">
                        <div className="px-5 py-2.5 border-b bg-muted/10 flex items-center gap-2">
                            <Info className="h-3.5 w-3.5 text-primary" />
                            <h3 className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Anotações do Orçamento</h3>
                        </div>
                        <CardContent className="p-5">
                            <div className="p-4 bg-muted/20 rounded-lg text-xs leading-relaxed text-muted-foreground min-h-[60px]">
                            {quotation.notes || 'Sem observações adicionais registradas.'}
                            </div>
                        </CardContent>
                        </Card>
                    </div>
                  </div>
               </ScrollArea>
            </TabsContent>

            <TabsContent value="pdf" className="m-0 focus-visible:ring-0 data-[state=active]:flex-1 data-[state=active]:flex data-[state=active]:flex-col data-[state=active]:overflow-hidden">
              <div className="flex-1 p-0 flex flex-col">
                <div className="flex-1 bg-white flex flex-col overflow-hidden relative shadow-inner">
                  {(quotation?.pdf_url || pdfUrl) ? (
                    <iframe 
                      src={quotation?.pdf_url || pdfUrl || ''} 
                      className="w-full h-full border-none"
                      title="PDF Oficial"
                    />
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-6">
                      <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center animate-pulse">
                        <FileText className="h-8 w-8 text-primary" />
                      </div>
                      
                      <div className="text-center space-y-2 max-w-sm">
                        <h3 className="text-lg font-bold text-foreground">Proposta Oficial (PDF)</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          A proposta oficial ainda não foi gerada ou vinculada a este orçamento. 
                          Clique no botão abaixo para processar o documento via n8n.
                        </p>
                      </div>

                      <Button 
                        className="gap-2 h-10 px-8 shadow-md" 
                        onClick={handleGeneratePreview}
                      >
                        <Send className="h-4 w-4" />
                        Gerar Proposta Oficial
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>
          </div>

          <div className="shrink-0 h-1 bg-gradient-to-t from-background/40 to-transparent pointer-events-none" />
        </Tabs>
      </DialogContent>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. Isso excluirá permanentemente o orçamento
              "{quotation.number}" e removerá todos os itens e registros vinculados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => {
                onDelete?.(quotation.id);
                setShowDeleteConfirm(false);
                onOpenChange(false);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-all shadow-md hover:shadow-destructive/20"
            >
              Confirmar Exclusão
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
};

