
import React, { useEffect, useMemo, useState } from 'react';
import { pdf } from '@react-pdf/renderer';
import { Document } from '@react-pdf/renderer';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Badge } from "@/core/ui/library/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { 
  AlertTriangle, 
  BarChart3, 
  Box, 
  Calendar,
  Check,
  ChevronRight, 
  CircleDollarSign,
  Edit2,
  Eye,
  FileDown,
  Layers,
  Package,
  Phone,
  Plus,
  ReceiptText,
  Send,
  ShieldAlert,
  Target,
  ThumbsDown,
  ThumbsUp,
  Trash,
  Trash2,
  User,
  Wrench
} from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { COMPANY_CODES } from '@/core/constants/companies';
import { cn } from "@/core/ui/utils";
import { TABLES } from "@/core/utils/supabase-tables";
import { useFinancialIntegration } from "@/modules/financeiro/contas/hooks/useFinancialIntegration";
import { usePricingCalculation } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-madeiras/hooks/usePricingCalculation";
import { getColorValue } from "@/modules/comercial/crm/utils/colorMappings";
import { generateQuotationPDF } from './QuotationPDFGenerator';
import { generatePDFFromTemplate, type PDFTemplate } from '@/core/modules/pdf-designer/utils/PDFRendererEngine';
import { useDefaultTemplates } from '../hooks/useDefaultTemplates';
import { usePDFTemplates } from '../hooks/usePDFTemplates';
import { SalesQuotationDialog } from './SalesQuotationDialog';
import { ConvertToOrderDialog } from '@/modules/operacional/producao/nicho/madereira/components/ConvertToOrderDialog';
import { useSales } from '../hooks/useSales';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Separator } from "@/core/ui/library/separator";
import { ModuleListEmptyState } from "@/core/ui/Layout/ModuleListEmptyState";
import { ModuleListContent } from "@/core/ui/Layout/ModuleListContent";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ModuleDataTable, ModuleTableColumn } from "@/core/ui/Layout/module-ui/ModuleDataTable";
import { ModuleTableProvider } from "@/core/ui/Layout/module-ui/ModuleTableContext";
import { ModuleRowActions } from "@/core/ui/Layout/module-ui/ModuleRowActions";
import { SalesRepository } from '../../../shared/repositories/SalesRepository';
import { QuotationViewDialog } from './QuotationViewDialog';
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
import { Checkbox } from "@/core/ui/library/checkbox";
import { StockCheckResult, useApproveAndDeductStock } from '../hooks/useApproveAndDeductStock';
import { RejectionData, RejectionReasonDialog } from './RejectionReasonDialog';
import { useRejectQuotation } from '../hooks/useRejectQuotation';
import { useGenerateQuotationPDF } from '../hooks/useGenerateQuotationPDF';
import { ApprovedQuotationPDF } from './ApprovedQuotationPDF';
import { FurniturePDFService } from '../../moveis/services/FurniturePDFService';
import { MoveisReceivablesPanel } from '@/modules/financeiro/contas/components/MoveisReceivablesPanel';

interface FurnitureItem {
  id: string;
  furniture_type: string;
  dimensions: string;
  essence: string;
  height?: string;
  width?: string;
  length?: string;
  gauge?: string;
  size?: string;
  finish: string;
  doors: number;
  accessories: string;
  unit_price: number;
  quantity: number;
  total: number;
  unit: string;
  product_id?: string;
  is_custom?: boolean;
}

interface QuoteItem {
  id?: string;
  quote_id: string;
  product_code?: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  description?: string;
  measurement?: string;
  unit?: string;
  image_url?: string;
}

interface Quotation {
  id: string;
  number: string;
  customer_id?: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  customer_address?: string;
  customer_document?: string;
  status: 'draft' | 'sent' | 'approved' | 'rejected' | 'won' | 'lost';
  items: FurnitureItem[];
  quote_items?: QuoteItem[];
  subtotal: number;
  discount: number;
  total: number;
  observations: string;
  notes?: string;
  payment_terms: string;
  valid_until: string;
  created_at: string;
  pdf_url?: string;
  created_by: string;
  has_production_order?: boolean;
  has_stock_movement?: boolean;
  sent_at?: string;
  approved_at?: string;
}

interface QuotationModuleProps {
  quotes?: unknown[];
  searchTerm?: string;
  statusFilter?: string;
  onAdd?: () => void;
  onEdit?: (quotation: unknown) => void;
  isLoading?: boolean;
  viewMode?: 'list' | 'grid';
}

const toSafeNumber = (value: unknown): number => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const normalized = Number(value.replace(/\./g, '').replace(',', '.'));
    if (Number.isFinite(normalized)) return normalized;
  }
  const fallback = Number(value);
  return Number.isFinite(fallback) ? fallback : 0;
};

const parseDescriptionPayload = (raw: unknown): Record<string, unknown> | null => {
  if (!raw) return null;
  if (typeof raw === 'object') return raw as Record<string, unknown>;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{')) return null;
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    return null;
  }
};

const composeMeasurement = (raw: Record<string, unknown>, parsed: Record<string, unknown> | null): string | undefined => {
  const direct =
    (raw.measurement as string | undefined) ||
    (raw.medida as string | undefined) ||
    (raw.dimensions as string | undefined);
  if (direct) return String(direct);

  // Direct measurement key inside persisted JSON description.
  const parsedMeasurement =
    (parsed?.measurement as string | undefined) ||
    (parsed?.medida as string | undefined);
  if (parsedMeasurement) return String(parsedMeasurement);

  const dim = parsed?.furniture_dimensions as Record<string, unknown> | string | undefined;
  if (typeof dim === 'string' && dim.trim()) return dim;
  if (dim && typeof dim === 'object') {
    const w = (dim as Record<string, unknown>).width ?? (dim as Record<string, unknown>).largura;
    const h = (dim as Record<string, unknown>).height ?? (dim as Record<string, unknown>).altura;
    const d = (dim as Record<string, unknown>).depth ?? (dim as Record<string, unknown>).length ?? (dim as Record<string, unknown>).profundidade ?? (dim as Record<string, unknown>).comprimento;
    const parts = [w, h, d].filter((p) => p !== undefined && p !== null && String(p).trim() !== '');
    if (parts.length) return parts.join(' x ');
  }

  const w = (raw.width as string | number | undefined) ?? (parsed?.width as string | number | undefined);
  const h = (raw.height as string | number | undefined) ?? (parsed?.height as string | number | undefined);
  const l = (raw.length as string | number | undefined) ?? (parsed?.length as string | number | undefined);
  const parts = [w, h, l].filter((p) => p !== undefined && p !== null && String(p).trim() !== '');
  if (parts.length) return parts.join(' x ');
  return undefined;
};

const composeReadableDescription = (raw: Record<string, unknown>, parsed: Record<string, unknown> | null): string | undefined => {
  if (!parsed) return (raw.description as string | undefined) || undefined;
  const segments: string[] = [];
  const manual = (parsed.description_manual as string | undefined) || (parsed.descricao as string | undefined);
  if (manual) segments.push(manual);
  const essence = parsed.essence as string | undefined;
  if (essence) segments.push(`Essência: ${essence}`);
  const finish = parsed.furniture_finish as string | undefined;
  if (finish) segments.push(`Acabamento: ${finish}`);
  const category = (parsed.category as string | undefined) || (parsed.categoryName as string | undefined);
  if (category) segments.push(category);
  if (!segments.length) return (raw.description as string | undefined) || undefined;
  return segments.join(' • ');
};

import { normalizeFurnitureQuoteItem } from '../utils/quoteItemNormalizer';

const normalizeQuoteItem = (item: unknown, isMoveis = false): QuoteItem => {
  // P0 G3 — MOVEIS: rota única pelo normalizador compartilhado.
  if (isMoveis) {
    const n = normalizeFurnitureQuoteItem(item);
    return {
      id: n.id,
      quote_id: ((item || {}) as Record<string, unknown>).quote_id as string || '',
      product_code: n.product_code,
      product_name: n.product_name,
      quantity: n.quantity,
      unit_price: n.unit_price,
      total_price: n.total_price,
      description: n.description,
      measurement: n.measurement,
      unit: n.unit || undefined,
      image_url: n.image_url,
    };
  }

  // MADEIRAS — caminho original preservado.
  const raw = (item || {}) as Record<string, unknown>;
  const parsed = parseDescriptionPayload(raw.description);

  return {
    id: (raw.id as string | undefined) || undefined,
    quote_id: (raw.quote_id as string | undefined) || '',
    product_code: (raw.product_code as string | undefined) || (raw.product_sku as string | undefined) || undefined,
    product_name:
      (raw.product_name as string | undefined) ||
      (raw.name as string | undefined) ||
      (raw.furniture_type as string | undefined) ||
      'Item sem descrição',
    quantity: toSafeNumber(raw.quantity),
    unit_price: toSafeNumber(raw.unit_price ?? raw.price),
    total_price: toSafeNumber(raw.total_price ?? raw.total),
    description: composeReadableDescription(raw, parsed),
    measurement: composeMeasurement(raw, parsed),
    unit: (raw.unit as string | undefined) || undefined,
    image_url:
      (raw.image_url as string | undefined) ||
      (raw.product_image as string | undefined) ||
      (parsed?.image_url as string | undefined) ||
      undefined,
  };
};

const normalizeQuotation = (quotation: unknown): Quotation => {
  const raw = (quotation || {}) as Record<string, unknown>;
  const rawItems = Array.isArray(raw.quote_items)
    ? raw.quote_items
    : Array.isArray((raw as any).mod_crm_quote_items)
      ? (raw as any).mod_crm_quote_items
      : Array.isArray(raw.mod_comercial_orcamentos_itens)
        ? raw.mod_comercial_orcamentos_itens
        : Array.isArray((raw as any).items)
          ? (raw as any).items
          : [];

  return {
    ...(raw as unknown as Quotation),
    id: (raw.id as string | undefined) || '',
    number:
      (raw.number as string | undefined) ||
      (raw.document_number as string | undefined) ||
      (raw.quote_number as string | undefined) ||
      '',
    customer_name:
      (raw.customer_name as string | undefined) ||
      ((raw.customer as Record<string, unknown> | undefined)?.name as string | undefined) ||
      'Cliente',
    customer_phone:
      (raw.customer_phone as string | undefined) ||
      ((raw.customer as Record<string, unknown> | undefined)?.phone as string | undefined) ||
      '',
    customer_email:
      (raw.customer_email as string | undefined) ||
      ((raw.customer as Record<string, unknown> | undefined)?.email as string | undefined) ||
      undefined,
    customer_address:
      (raw.customer_address as string | undefined) ||
      ((raw.customer as Record<string, unknown> | undefined)?.address as string | undefined) ||
      undefined,
    customer_document:
      (raw.customer_document as string | undefined) ||
      ((raw.customer as Record<string, unknown> | undefined)?.document as string | undefined) ||
      undefined,
    status: ((raw.status as Quotation['status'] | undefined) || 'draft'),
    items: Array.isArray(raw.items) ? (raw.items as FurnitureItem[]) : [],
    // P0 G3 — Este componente é exclusivo do nicho MOVEIS (furniture).
    // Roteia toda normalização pelo normalizador canônico compartilhado.
    quote_items: rawItems.map((it) => normalizeQuoteItem(it, true)),
    subtotal: toSafeNumber(raw.subtotal ?? raw.amount_total ?? raw.total),
    discount: toSafeNumber(raw.discount ?? raw.discount_amount ?? raw.amount_discount),
    total: toSafeNumber(raw.amount_total ?? raw.total ?? raw.amount_net ?? raw.total_amount),
    observations: (raw.observations as string | undefined) || (raw.notes as string | undefined) || '',
    notes: (raw.notes as string | undefined) || undefined,
    payment_terms: (raw.payment_terms as string | undefined) || '',
    valid_until: (raw.valid_until as string | undefined) || '',
    created_at: (raw.created_at as string | undefined) || new Date().toISOString(),
    pdf_url: (raw.pdf_url as string | undefined) || undefined,
    created_by: (raw.created_by as string | undefined) || '',
    has_production_order: Boolean(raw.has_production_order),
    has_stock_movement: Boolean(raw.has_stock_movement),
    sent_at: (raw.sent_at as string | undefined) || undefined,
    approved_at: (raw.approved_at as string | undefined) || undefined,
  };
};

const shouldHydrateQuotation = (quotation: Quotation) => {
  return !quotation.quote_items?.length || !quotation.customer_email || !quotation.customer_address || !quotation.customer_document;
};

const QuotationModule = ({ quotes: externalQuotes = [], searchTerm = "", statusFilter = 'all', onAdd, onEdit, isLoading = false, viewMode = 'list' }: QuotationModuleProps) => {
  console.log('[QuotationModule] 📋 Renderizando com orçamentos:', { 
    count: externalQuotes?.length, 
    isLoading 
  });
  const [selectedQuotation, setSelectedQuotation] = useState<Quotation | null>(null);
  const [isOpeningQuotation, setIsOpeningQuotation] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [quotationToEdit, setQuotationToEdit] = useState<unknown>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkActionLoading, setIsBulkActionLoading] = useState(false);
  const [showHardDeleteConfirm, setShowHardDeleteConfirm] = useState(false);
  const [quoteToHardDelete, setQuoteToHardDelete] = useState<unknown>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [stockCheckResult, setStockCheckResult] = useState<StockCheckResult | null>(null);
  const [showInsufficientStockDialog, setShowInsufficientStockDialog] = useState(false);
  const [pendingApprovalQuoteId, setPendingApprovalQuoteId] = useState<string | null>(null);
  const [showRejectionDialog, setShowRejectionDialog] = useState(false);
  const [pendingRejectionQuoteId, setPendingRejectionQuoteId] = useState<string | null>(null);
  const [productionOrderToConfigure, setProductionOrderToConfigure] = useState<string | null>(null);
  const [receivablesQuote, setReceivablesQuote] = useState<Quotation | null>(null);
  const [quotationPendingConversion, setQuotationPendingConversion] = useState<Quotation | null>(null);

  const { data: companyData, isAdmin } = useCompanyScope();
  const userCompany = companyData?.companyId;
  const userRole = companyData?.role;
  const isMoveis = companyData?.companyCode?.toUpperCase() === COMPANY_CODES.MOVEIS;
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { checkStock, executeDeduction, isChecking, isDeducting } = useApproveAndDeductStock(userCompany);
  const rejectQuotationMutation = useRejectQuotation(userCompany);
  const generatePDFMutation = useGenerateQuotationPDF(userCompany);
  const { defaultTemplates } = useDefaultTemplates();
  const { templates: dbTemplates } = usePDFTemplates();

  // Columns for ModuleDataTable
  const columns: ModuleTableColumn[] = useMemo(() => [
    { id: 'number', label: 'Número', width: '140px', minWidth: '120px' },
    { id: 'customer_name', label: 'Cliente', width: '250px', minWidth: '200px' },
    { id: 'customer_phone', label: 'Telefone', width: '150px' },
    { id: 'created_at', label: 'Data', width: '120px' },
    { id: 'items_count', label: 'Itens', width: '80px', align: 'center' },
    { id: 'total', label: 'Total', width: '150px', align: 'right' },
    { id: 'status', label: 'Status', width: '130px', align: 'center' },
    { id: 'actions', label: 'Ações', width: '80px', align: 'center' }
  ], []);

  // Realtime subscription
  useEffect(() => {
    if (!userCompany) return;

    const channel = supabase
      .channel('quotations-furniture-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orcamentos', // Standard physical table for quotations
          filter: userCompany ? `hub_company_id=eq.${userCompany}` : undefined
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['sales'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userCompany, userRole, queryClient]);

  const { data: salesData, isLoading: isLoadingSales } = useSales(userCompany, {
    search: searchTerm,
    pageSize: 50,
    type: 'furniture'
  }, { enabled: !externalQuotes?.length }); // Only fetch if no external quotes

  const { data: moveisPaymentMethods = [] } = useQuery({
    queryKey: ['moveis-payment-methods', userCompany],
    enabled: !!userCompany && isMoveis,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_mod_finance_payment_methods')
        .select('*')
        .eq('hub_company_id', userCompany)
        .order('name');
      if (error) throw error;
      return data || [];
    },
  });

  const { data: moveisBankAccounts = [] } = useQuery({
    queryKey: ['moveis-bank-accounts', userCompany],
    enabled: !!userCompany && isMoveis,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_mod_finance_bank_accounts')
        .select('*')
        .eq('hub_company_id', userCompany)
        .order('bank_name');
      if (error) throw error;
      return data || [];
    },
  });

  const mappedSales = useMemo(() => {
     if (externalQuotes && externalQuotes.length > 0) {
       return externalQuotes.map(normalizeQuotation);
     }

     return (salesData?.items || []).map((q: unknown) => normalizeQuotation({
        ...q,
        has_production_order: (q as Record<string, unknown>).has_production_order || false,
        has_stock_movement: (q as Record<string, unknown>).has_stock_movement || false,
        customer_name: (q as Record<string, unknown>).customer_name || 'Cliente (Recuperado)',
      }));
  }, [salesData, externalQuotes]);

  const quotations = useMemo(() => {
    let filtered = mappedSales;
    if (statusFilter !== 'all') {
      filtered = filtered.filter(q => q.status === statusFilter);
    }
    const term = searchTerm.trim().toLowerCase();
    if (term) {
      filtered = filtered.filter(q => [
        q.customer_name,
        q.customer_phone,
        q.customer_email,
        q.customer_document,
        q.number,
        q.id,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)));
    }
    return filtered;
  }, [mappedSales, searchTerm, statusFilter]);

  // Source of truth for "Converter em Pedido" visibility on `won` quotes:
  // existence of a real linked production order (OS), not order_number.
  const wonQuoteIds = useMemo(
    () => quotations.filter(q => q.status === 'won').map(q => q.id),
    [quotations]
  );

  const { data: quoteIdsWithOS } = useQuery({
    queryKey: ['quotes-with-production-orders', wonQuoteIds],
    enabled: wonQuoteIds.length > 0,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_mod_production_orders')
        .select('quote_id')
        .in('quote_id', wonQuoteIds);
      if (error) {
        console.warn('[QuotationModule] could not check production orders:', error);
        return new Set<string>();
      }
      return new Set(
        (data || [])
          .map((r: { quote_id: string | null }) => r.quote_id)
          .filter((id): id is string => !!id)
      );
    },
  });

  const hasLinkedProductionOrder = (quoteId: string) =>
    !!quoteIdsWithOS && quoteIdsWithOS.has(quoteId);

  const openQuotationDetails = async (quotation: Quotation) => {
    const normalizedQuotation = normalizeQuotation(quotation);

    // P0 fix: don't show stale/empty state. If hydration is needed, open dialog
    // in loading state and only set selectedQuotation after getById resolves.
    setViewDialogOpen(true);
    setIsOpeningQuotation(true);

    if (!shouldHydrateQuotation(normalizedQuotation)) {
      setSelectedQuotation(normalizedQuotation);
      setIsOpeningQuotation(false);
      return;
    }

    // Clear previous selection to avoid flashing items from another quote
    setSelectedQuotation(null);

    try {
      const fullQuotation = await SalesRepository.getById(quotation.id, userCompany || undefined);
      const hydrated = normalizeQuotation(fullQuotation);
      // Merge: preserve original items if hydration returned empty list
      if ((!hydrated.quote_items || hydrated.quote_items.length === 0) && normalizedQuotation.quote_items?.length) {
        hydrated.quote_items = normalizedQuotation.quote_items;
      }
      setSelectedQuotation(hydrated);
    } catch (error: unknown) {
      console.error('[QuotationModule] Erro ao carregar detalhes do orçamento:', error);
      setSelectedQuotation(normalizedQuotation); // fallback so dialog isn't empty
      toast({
        title: 'Aviso ao abrir orçamento',
        description: 'Alguns detalhes não puderam ser carregados imediatamente.',
        variant: 'destructive'
      });
    } finally {
      setIsOpeningQuotation(false);
    }
  };

  // MOVEIS guard: bloquear aprovação/conversão em pedido para orçamentos sem itens.
  // A RPC generate_production_order_v2_from_quote também valida no banco; aqui evitamos
  // que a chamada chegue lá — UX melhor e sem toast de erro genérico.
  const quoteHasItems = (q: { quote_items?: unknown[]; total?: number } | null | undefined): boolean => {
    if (!q) return false;
    if (Array.isArray(q.quote_items) && q.quote_items.length > 0) return true;
    return Number(q.total ?? 0) > 0;
  };
  const warnNoItems = () => toast({
    title: "Orçamento sem itens",
    description: "Adicione ao menos um item ao orçamento antes de aprovar ou converter em pedido.",
  });

  const { approveQuoteWithFinancialIntegration } = useFinancialIntegration();

  const assertMoveisRpcSuccess = (
    data: unknown,
    error: unknown,
    fallbackMessage: string,
  ) => {
    if (error) throw error;
    const result = data as { success?: boolean; error?: string } | null;
    if (!result || result.success !== true) {
      throw new Error(result?.error || fallbackMessage);
    }
  };

  const updateQuotationStatusMutation = useMutation({
    mutationFn: async ({ quoteId, status }: { quoteId: string; status: string }) => {
      if (status === 'won' && userCompany) {
        // Móveis tem RPC própria e idempotente para financeiro.
        // Evita criar lançamento genérico paralelo com outro source_ref.
        if (isMoveis) {
          const finalizeResponse = await supabase.rpc('finalize_moveis_quote', {
            p_quote_id: quoteId,
          });
          assertMoveisRpcSuccess(
            finalizeResponse.data,
            finalizeResponse.error,
            'Falha ao finalizar pedido de Móveis',
          );
          return quoteId;
        } else {
          const quote = mappedSales.find(q => q.id === quoteId);
          if (quote) {
            const amount =
              Number((quote as unknown as Record<string, unknown>).amount_net) ||
              Number(quote.total) ||
              0;

            await approveQuoteWithFinancialIntegration.mutateAsync({
              quoteId,
              amount,
              customerName: quote.customer_name || 'Cliente não identificado',
              companyId: userCompany,
              customerId: quote.customer_id,
              quoteItems: quote.quote_items
            });
          }
        }
      }

      await SalesRepository.update(quoteId, { status }, userCompany || undefined);
      return quoteId;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      if (variables.status === 'won') {
        if (!isMoveis) {
          createProductionOrderMutation.mutate(variables.quoteId);
        }
        toast({
          title: "✅ Orçamento marcado como GANHO!",
          description: isMoveis
            ? "Financeiro, parcelas e Ordem de Serviço sincronizados."
            : "Gerando Ordem de Serviço automaticamente...",
          duration: 6000,
        });
      } else {
        toast({ title: "Status atualizado", description: "O status do orçamento foi atualizado com sucesso" });
      }
    },
    onError: (error: unknown) => {
      toast({ title: "Erro ao atualizar status", description: (error as Error).message || "Erro desconhecido", variant: "destructive" });
    },
  });

  // Geração de OS de produção via RPC `generate_production_orders_from_quote`.
  // O schema mod_production NÃO é exposto via PostgREST — sempre usar a RPC.
  const createProductionOrderMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      if (!userCompany) throw new Error('Empresa não identificada');
      const { data: count, error } = await supabase.rpc(
        'generate_production_orders_from_quote',
        { p_quote_id: quoteId }
      );
      if (error) throw error;
      return (count as number) || 0;
    },
    onSuccess: (itemCount) => {
      queryClient.invalidateQueries({ queryKey: ['production-orders', userCompany] });
      toast({ title: "Ordem de Serviço Criada!", description: itemCount === 0 ? 'A Ordem de Serviço já existia.' : `${itemCount} ordens de serviço foram criadas.` });
    }
  });

  // Convert approved quotation to order (Pedido) and generate production orders
  const convertToOrderMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      if (!userCompany) throw new Error('Empresa não identificada');

      if (isMoveis) {
        // Guard defensivo: bloqueia RPC de OS quando o orçamento não tem itens.
        const quote = mappedSales.find(q => q.id === quoteId);
        if (!quoteHasItems(quote)) {
          const err = new Error('Orçamento sem itens. Adicione ao menos um item antes de converter em pedido.');
          (err as Error & { __noItems?: boolean }).__noItems = true;
          throw err;
        }
      }


      // Generate order number: PED-YYYY-XXXX
      const year = new Date().getFullYear();
      const seq = quoteId.slice(0, 4).toUpperCase();
      const orderNumber = `PED-${year}-${seq}`;

      if (isMoveis) {
        const finalizeResponse = await supabase.rpc('finalize_moveis_quote', {
          p_quote_id: quoteId,
          p_order_number: orderNumber,
        });
        assertMoveisRpcSuccess(
          finalizeResponse.data,
          finalizeResponse.error,
          'Falha ao finalizar pedido de Móveis',
        );

        const finalizeResult = finalizeResponse.data as { order_id?: string };
        return {
          orderNumber,
          orderId: finalizeResult.order_id || null,
          osCount: 1,
        };
      }

      // Update quote: status → won, set order_number and converted_at
      await SalesRepository.update(quoteId, {
        status: 'won',
        order_number: orderNumber,
        converted_at: new Date().toISOString()
      }, userCompany);

      // Madeiras mantém a RPC original (1 OS por item).
      const { data: rpcResult, error: rpcError } = await supabase.rpc(
        'generate_production_orders_from_quote',
        { p_quote_id: quoteId }
      );

      if (rpcError) throw rpcError;

      return {
        orderNumber,
        orderId: null,
        osCount: (rpcResult as number) || 0,
      };
    },
    onSuccess: ({ orderNumber, orderId, osCount }) => {
      setQuotationPendingConversion(null);
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['production-orders', userCompany] });
      toast({
        title: `Pedido ${orderNumber} Criado!`,
        description: isMoveis
          ? 'OS criada. Configure as etapas e responsáveis.'
          : `${osCount} ordem(ns) de serviço gerada(s) automaticamente para produção.`,
        duration: 8000
      });
      if (isMoveis && orderId) {
        setProductionOrderToConfigure(orderId);
      }
    },
    onError: (error: unknown) => {
      toast({
        title: 'Erro ao converter em pedido',
        description: (error as Error).message,
        variant: 'destructive'
      });
    }
  });

  const deleteQuoteWithDependencies = async (quoteId: string) => {
    // mod_production schema não é exposto via PostgREST. A limpeza de OS vinculadas
    // deve ser feita via cascade no banco (FK quote_id) ou por uma RPC futura.
    // Aqui apenas removemos o orçamento — OS órfãs (se houver) ficam para limpeza server-side.
    await SalesRepository.delete(quoteId, userCompany || undefined);
  };

  const deleteQuotationMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      await deleteQuoteWithDependencies(quoteId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast({ title: "Orçamento excluído", description: "O orçamento foi excluído com sucesso" });
    },
    onError: (error: unknown) => {
      if (error?.response?.status === 404) {
        // If it was already deleted, still invalidate to clear it from UI
        queryClient.invalidateQueries({ queryKey: ['quotations'] });
        queryClient.invalidateQueries({ queryKey: ['quotes'] });
        queryClient.invalidateQueries({ queryKey: ['sales'] });
        toast({ title: "Aviso", description: "O orçamento já havia sido excluído." });
      } else {
        toast({ title: "Erro na exclusão", description: "Não foi possível excluir o orçamento.", variant: "destructive" });
      }
    }
  });

  const hardDeleteQuoteMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      const { data: quoteData } = await supabase.from(TABLES.PROPOSALS_TABLE).select('pdf_url').eq('id', quoteId).maybeSingle();
      if (quoteData?.pdf_url) {
          const url = quoteData.pdf_url;
          const bucketName = 'quotations';
          const pathParts = url.split(`/${bucketName}/`);
          if (pathParts.length > 1) {
             const filePath = decodeURIComponent(pathParts[1]);
             await supabase.storage.from(bucketName).remove([filePath]);
          }
      }
      await deleteQuoteWithDependencies(quoteId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      setShowHardDeleteConfirm(false);
      setQuoteToHardDelete(null);
      toast({ title: "HARD DELETE REALIZADO", variant: "destructive" });
    },
    onError: (error: unknown) => {
      if (error?.response?.status === 404) {
        queryClient.invalidateQueries({ queryKey: ['quotations'] });
        queryClient.invalidateQueries({ queryKey: ['quotes'] });
        queryClient.invalidateQueries({ queryKey: ['sales'] });
        setShowHardDeleteConfirm(false);
        setQuoteToHardDelete(null);
        toast({ title: "Aviso", description: "O orçamento já havia sido excluído." });
      } else {
        toast({ title: "Erro no Hard Delete", description: "Ocorreu um erro ao excluir permanentemente.", variant: "destructive" });
      }
    }
  });

  const handleBulkStatusUpdate = async (status: string) => {
    setIsBulkActionLoading(true);
    try {
      for (const id of selectedIds) {
        await updateQuotationStatusMutation.mutateAsync({ quoteId: id, status });
      }
      setSelectedIds([]);
    } finally {
      setIsBulkActionLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Deseja excluir ${selectedIds.length} orçamentos?`)) return;
    setIsBulkActionLoading(true);
    try {
      for (const id of selectedIds) {
        await deleteQuotationMutation.mutateAsync(id);
      }
      setSelectedIds([]);
    } finally {
      setIsBulkActionLoading(false);
    }
  };

  const handleApproveWithStockDeduction = async (quoteId: string) => {
    if (isMoveis) {
      const quote = mappedSales.find(q => q.id === quoteId);
      if (!quoteHasItems(quote)) {
        warnNoItems();
        return;
      }
    }
    try {
      const result = await checkStock(quoteId);

      if (result.alreadyProcessed) {
        // Already processed — just update status (idempotent)
        updateQuotationStatusMutation.mutate({ quoteId, status: 'approved' });
        return;
      }

      if (result.insufficientItems.length > 0) {
        setStockCheckResult(result);
        setPendingApprovalQuoteId(quoteId);
        setShowInsufficientStockDialog(true);
        return;
      }

      // Sufficient stock — approve + deduct
      await proceedWithApproval(quoteId, false);
    } catch (error: unknown) {
      toast({ title: "Erro na verificação de estoque", description: error.message, variant: "destructive" });
    }
  };

  const proceedWithApproval = async (quoteId: string, forceDeduct: boolean) => {
    try {
      const deduction = await executeDeduction(quoteId, forceDeduct);

      if (deduction.errors.length > 0 && !forceDeduct) {
        toast({
          title: "Erros na dedução de estoque",
          description: deduction.errors.join('; '),
          variant: "destructive",
        });
        return;
      }

      updateQuotationStatusMutation.mutate({ quoteId, status: 'approved' });

      if (deduction.movementsCreated > 0) {
        toast({
          title: "Estoque deduzido",
          description: `${deduction.movementsCreated} saída(s) de estoque criada(s) automaticamente.`,
        });
      }

      if (deduction.errors.length > 0) {
        toast({
          title: "Aprovado com observações",
          description: deduction.errors.join('; '),
          variant: "destructive",
          duration: 8000,
        });
      }
    } catch (error: unknown) {
      toast({ title: "Erro ao deduzir estoque", description: error.message, variant: "destructive" });
    } finally {
      setShowInsufficientStockDialog(false);
      setPendingApprovalQuoteId(null);
      setStockCheckResult(null);
    }
  };

  const handleRejectQuotation = (quoteId: string) => {
    setPendingRejectionQuoteId(quoteId);
    setShowRejectionDialog(true);
  };

  const handleRejectionConfirm = async (rejectionData: RejectionData) => {
    if (!pendingRejectionQuoteId) return;

    try {
      await rejectQuotationMutation.mutateAsync({
        quoteId: pendingRejectionQuoteId,
        reason: rejectionData.reason,
        notes: rejectionData.notes,
      });

      toast({
        title: "Orçamento rejeitado",
        description: `Motivo registrado: ${rejectionData.reason}`,
      });

      setShowRejectionDialog(false);
      setPendingRejectionQuoteId(null);
    } catch (error: unknown) {
      toast({
        title: "Erro ao rejeitar orçamento",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleGenerateApprovedPDF = async (quotation: Quotation) => {
    // Reusa exatamente o mesmo template oficial bordô do orçamento, trocando
    // somente o rótulo "ORÇAMENTO" por "PEDIDO" e o nome do arquivo baixado.
    await handleGeneratePDF(quotation, 'download', { documentLabel: 'PEDIDO' });
  };

  const handleGeneratePDF = async (
    quotation: Quotation,
    action: 'download' | 'print' | 'open' = 'download',
    options: { documentLabel?: 'ORÇAMENTO' | 'PEDIDO' } = {}
  ) => {
    const documentLabel = options.documentLabel ?? 'ORÇAMENTO';
    const filePrefix = documentLabel === 'PEDIDO' ? 'pedido' : 'orcamento';
    try {
        // Hidrata os dados completos (itens, endereço do cliente, totais) via o
        // mesmo caminho usado dentro do orçamento. Isso evita gerar PDF com
        // payload incompleto vindo da listagem.
        let fullQuotation: Quotation = quotation;
        try {
          if (shouldHydrateQuotation(quotation)) {
            const fetched = await SalesRepository.getById(quotation.id, userCompany || undefined);
            fullQuotation = normalizeQuotation(fetched) as unknown as Quotation;
            // Preserva itens originais se a hidratação retornar lista vazia
            if ((!fullQuotation.quote_items || fullQuotation.quote_items.length === 0) && quotation.quote_items?.length) {
              fullQuotation.quote_items = quotation.quote_items;
            }
          }
        } catch (hydrationError) {
          console.warn('[QuotationModule] Falha ao hidratar orçamento para PDF, usando dados da lista.', hydrationError);
        }

        if (!fullQuotation.quote_items || fullQuotation.quote_items.length === 0) {
            toast({ title: "Não é possível gerar PDF", description: "Este orçamento não possui itens.", variant: "destructive" });
            return;
        }

        toast({ title: "Gerando PDF...", description: "Aguarde um momento." });

        const { data: dbCompany } = await supabase
          .from('vw_core_hub_companies')
          .select('cnpj, trade_name, legal_name, metadata')
          .eq('id', userCompany)
          .single();
        if (!dbCompany) throw new Error("Não foi possível carregar as informações da empresa.");

        const currentCompanyName = dbCompany.trade_name || dbCompany.legal_name || (isMoveis ? "Barão dos Móveis" : "Barão das Madeiras");

        const payload = isMoveis 
          ? { ...(await FurniturePDFService.prepareFurniturePayloadForCurrentUser(fullQuotation)), documentLabel }
          : {
              number: fullQuotation.number,
              created_at: fullQuotation.created_at,
              valid_until: fullQuotation.valid_until,
              delivery_forecast: (fullQuotation as Quotation & { delivery_forecast?: string }).delivery_forecast,
              seller_name: (fullQuotation as Quotation & { seller_name?: string }).seller_name,
              customer_name: fullQuotation.customer_name,
              customer_phone: fullQuotation.customer_phone,
              customer_email: fullQuotation.customer_email,
              customer_address: fullQuotation.customer_address,
              customer_bairro: (fullQuotation as Quotation & { customer_bairro?: string }).customer_bairro,
              customer_cep: (fullQuotation as Quotation & { customer_cep?: string }).customer_cep,
              customer_cidade: (fullQuotation as Quotation & { customer_cidade?: string }).customer_cidade,
              customer_document: fullQuotation.customer_document,
              customer_reference: (fullQuotation as Quotation & { customer_reference?: string }).customer_reference,
              company_name: currentCompanyName,
              company_cnpj: dbCompany.cnpj || undefined,
              quote_items: (fullQuotation.quote_items || []).map((item) => {
                const it = item as QuoteItem & { product_code?: string; code?: string };
                return {
                  id: it.id,
                  product_name: it.product_name,
                  description: it.description,
                  measurement: it.measurement,
                  quantity: it.quantity,
                  unit_price: it.unit_price,
                  total_price: it.total_price,
                  unit: it.unit,
                  code: it.product_code || it.code,
                  image_url: it.image_url,
                };
              }),
              total: fullQuotation.total || 0,
              payment_terms: fullQuotation.payment_terms,
              observations: fullQuotation.observations || fullQuotation.notes,
            };

        // MOVEIS: pula o template customizado (canvas) — ele foi pensado para
        // Madeiras e produz PDF errado para Móveis. Vai direto pro template
        // oficial, mesmo caminho usado pelo botão "Gerar PDF" dentro do orçamento.
        const defaultQuoteTemplateId = !isMoveis ? defaultTemplates?.quote : undefined;
        const customTemplate = defaultQuoteTemplateId
          ? dbTemplates.find(t => t.id === defaultQuoteTemplateId && (t.type ?? 'canvas') === 'canvas')
          : null;

        if (customTemplate) {
          try {
            const pdfBytes = await generatePDFFromTemplate(customTemplate.content as PDFTemplate, payload as unknown as Record<string, unknown>);
            const blob = new Blob([pdfBytes], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            if (action === 'download') {
              const a = document.createElement('a');
              a.href = url;
              a.download = `${filePrefix}-${fullQuotation.number || fullQuotation.id}.pdf`;
              a.click();
            } else {
              window.open(url, '_blank');
            }
            return;
          } catch (e) {
            console.warn('[QuotationModule] Falha no template customizado, usando oficial.', e);
          }
        }

        // Fallback: template oficial hard-coded (bordô).
        await generateQuotationPDF(payload as any, action, { documentLabel });
    } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : 'Erro desconhecido';
        toast({ title: "Erro na geração do PDF", description: msg, variant: "destructive" });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft': return <Badge variant="secondary" className="bg-stone-100 text-stone-600 border-stone-200">Rascunho</Badge>;
      case 'sent': return <Badge className="bg-primary/50 text-white hover:bg-primary">Solicitação</Badge>;
      case 'approved': return <Badge className="bg-emerald-500 text-white hover:bg-emerald-600">Aprovado</Badge>;
      case 'won': return <Badge className="bg-blue-600 text-white hover:bg-blue-700">Pedido</Badge>;
      case 'lost': return <Badge variant="destructive">Perdido</Badge>;
      case 'rejected': return <Badge variant="destructive">Rejeitado</Badge>;
      case 'cancelled': return <Badge variant="secondary">Cancelado</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  const toggleSelectId = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(itemId => itemId !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const renderCell = (quotation: Quotation, columnId: string) => {
    switch (columnId) {
      case 'number':
        return (
          <div className="flex flex-col">
            <span className="font-bold text-foreground tracking-tight">{quotation.number || '---'}</span>
            <span className="text-[10px] text-muted-foreground font-mono">{quotation.id?.slice(0, 8) || 'ID'}</span>
          </div>
        );
      case 'customer_name':
        return (
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs border border-primary/20">
              {quotation.customer_name?.charAt(0).toUpperCase()}
            </div>
            <span className="font-medium text-foreground line-clamp-1">{quotation.customer_name}</span>
          </div>
        );
      case 'customer_phone':
        return (
          <div className="flex items-center gap-2 text-muted-foreground group">
            <Phone className="h-3 w-3 group-hover:text-primary transition-colors" />
            <span className="text-sm font-medium">{quotation.customer_phone || '-'}</span>
          </div>
        );
      case 'created_at':
        return (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="h-3 w-3" />
            <span className="text-sm font-medium">{format(new Date(quotation.created_at), 'dd/MM/yyyy')}</span>
          </div>
        );
      case 'items_count':
        return (
          <div className="flex items-center justify-center">
            <Badge variant="outline" className="font-mono text-[10px] bg-muted/50 border-border/50">
              {(quotation.quote_items?.length || 0)}
            </Badge>
          </div>
        );
      case 'total':
        return (
          <div className="flex flex-col items-end">
            <span className="font-black text-foreground">
              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(quotation.total || 0)}
            </span>
          </div>
        );
      case 'status':
        return getStatusBadge(quotation.status);
      case 'actions':
        return (
          <ModuleRowActions
            actions={[
              { id: 'view', onClick: () => void openQuotationDetails(quotation) },
              { id: 'edit', onClick: () => { setQuotationToEdit(quotation); setFormDialogOpen(true); }, showInBar: ['draft', 'sent'].includes(quotation.status) },
              {
                id: 'pdf-approved',
                label: 'PDF Aprovado',
                icon: FileDown,
                onClick: () => handleGenerateApprovedPDF(quotation),
                showInBar: quotation.status === 'approved' || quotation.status === 'won'
              },
              { id: 'pdf', label: 'PDF', icon: FileDown, onClick: () => handleGeneratePDF(quotation, 'download'), showInBar: quotation.status !== 'approved' && quotation.status !== 'won' },
              {
                id: 'send',
                label: 'Enviar',
                icon: Send,
                onClick: () => updateQuotationStatusMutation.mutate({ quoteId: quotation.id, status: 'sent' }),
                showInBar: quotation.status === 'draft'
              },
              (() => {
                const blockedNoItems = isMoveis && !quoteHasItems(quotation);
                return {
                  id: 'approve',
                  label: blockedNoItems
                    ? 'Adicione itens antes de aprovar'
                    : (isChecking || isDeducting ? 'Processando...' : 'Aprovar'),
                  icon: ThumbsUp,
                  disabled: blockedNoItems,
                  onClick: () => {
                    if (blockedNoItems) { warnNoItems(); return; }
                    handleApproveWithStockDeduction(quotation.id);
                  },
                  showInBar: quotation.status === 'sent'
                };
              })(),
              {
                id: 'reject',
                label: 'Rejeitar',
                icon: ThumbsDown,
                variant: 'destructive' as const,
                onClick: () => handleRejectQuotation(quotation.id),
                showInBar: quotation.status === 'sent'
              },
              {
                id: 'receivables',
                label: 'Receber',
                icon: ReceiptText,
                onClick: () => setReceivablesQuote(quotation),
                showInBar: isMoveis && quotation.status === 'won'
              },
              (() => {
                const blockedNoItems = isMoveis && !quoteHasItems(quotation);
                return {
                  id: 'convert-order',
                  label: blockedNoItems
                    ? 'Adicione itens antes de converter em pedido'
                    : (convertToOrderMutation.isPending ? 'Convertendo...' : 'Converter em Pedido'),
                  icon: Target,
                  disabled: blockedNoItems || convertToOrderMutation.isPending,
                  onClick: () => {
                    if (blockedNoItems) { warnNoItems(); return; }
                    setQuotationPendingConversion(quotation);
                  },
                  showInBar:
                    quotation.status === 'approved'
                    || (quotation.status === 'won' && !hasLinkedProductionOrder(quotation.id))
                };
              })(),
              { id: 'delete', onClick: () => deleteQuotationMutation.mutate(quotation.id) },
              {
                id: 'harddelete',
                label: 'Exclusão Total',
                icon: ShieldAlert,
                variant: 'destructive' as const,
                onClick: () => { setQuoteToHardDelete(quotation); setShowHardDeleteConfirm(true); }
              }
            ].filter((a: unknown) => a.showInBar !== false)}
          />
        );
      default:
        return (quotation as unknown)[columnId];
    }
  };

  return (
    <div className="flex flex-col h-full bg-background/50">
      <ModuleListContent>
        {isLoading || isLoadingSales ? (
          <div className="flex flex-col items-center justify-center h-[400px] gap-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            <p className="text-muted-foreground animate-pulse font-medium">Carregando orçamentos...</p>
          </div>
        ) : (
          <>
            {quotations.length === 0 ? (
              <ModuleListEmptyState 
                title="Nenhum orçamento encontrado" 
                description="Comece criando um novo orçamento para seus clientes." 
                actionLabel="Novo Orçamento" 
                onAction={onAdd} 
              />
            ) : viewMode === 'list' ? (
              <ModuleTableProvider storageKey="furniture_quotations">
                <ModuleDataTable
                  columns={columns}
                  data={quotations}
                  renderCell={(colId, item) => renderCell(item as Quotation, colId)}
                  selection={{
                    selectedIds,
                    onSelectionChange: (ids) => setSelectedIds(ids as string[])
                  }}
                  onRowClick={(item) => {
                    void openQuotationDetails(item as Quotation);
                  }}
                />
              </ModuleTableProvider>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-in fade-in duration-500 p-6">
                {quotations.map((quotation: unknown) => (
                  <Card key={quotation.id} className={cn("group hover:shadow-lg transition-all border-l-4 rounded-lg overflow-hidden", selectedIds.includes(quotation.id) && "ring-2 ring-primary")} style={{ borderLeftColor: quotation.status === 'won' ? getColorValue('--color-success') : quotation.status === 'lost' ? getColorValue('--color-destructive') : getColorValue('--color-primary') }}>
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-2">
                          <Checkbox checked={selectedIds.includes(quotation.id)} onCheckedChange={() => toggleSelectId(quotation.id)} />
                          <CardTitle className="text-lg font-bold">{quotation.number}</CardTitle>
                        </div>
                        {getStatusBadge(quotation.status)}
                      </div>
                      <CardDescription className="font-medium text-foreground/80">{quotation.customer_name}</CardDescription>
                    </CardHeader>
                    <CardContent className="py-4">
                      <div className="grid gap-2 text-sm">
                        <div className="flex justify-between text-muted-foreground"><span>Data:</span><span className="font-medium text-foreground">{format(new Date(quotation.created_at), "dd/MM/yyyy")}</span></div>
                        <div className="flex justify-between text-muted-foreground"><span>Total:</span><span className="font-bold text-primary">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(quotation.total || 0)}</span></div>
                      </div>
                    </CardContent>
                    <CardFooter className="bg-muted/10 flex justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => void openQuotationDetails(quotation)}><Eye className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => handleGeneratePDF(quotation)}><FileDown className="h-4 w-4" /></Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}

            {/* Bulk Actions */}
            {selectedIds.length > 0 && (
              <div className="fixed bottom-16 left-1/2 -translate-x-1/2 bg-background/95 backdrop-blur-md border border-primary/20 shadow-2xl rounded-xl px-6 py-4 flex items-center gap-8 z-50 animate-in slide-in-from-bottom-10">
                <div className="flex flex-col border-r pr-8">
                  <span className="text-sm font-black text-foreground">{selectedIds.length} selecionados</span>
                  <button onClick={() => setSelectedIds([])} className="text-[10px] text-primary font-bold uppercase tracking-widest mt-1">Desmarcar todos</button>
                </div>
                <div className="flex items-center gap-4">
                  <Select onValueChange={handleBulkStatusUpdate} disabled={isBulkActionLoading}>
                    <SelectTrigger className="w-[160px] h-10"><SelectValue placeholder="Status" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Rascunho</SelectItem>
                      <SelectItem value="sent">Enviado</SelectItem>
                      <SelectItem value="approved">Aprovado</SelectItem>
                      <SelectItem value="rejected">Rejeitado</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="destructive" className="h-10 gap-2" onClick={handleBulkDelete} disabled={isBulkActionLoading}>
                    {isBulkActionLoading ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /> : <Trash className="h-4 w-4" />}
                    Excluir
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </ModuleListContent>

      <QuotationViewDialog open={viewDialogOpen} onOpenChange={setViewDialogOpen} quotation={selectedQuotation} isLoading={isOpeningQuotation} />
      <SalesQuotationDialog open={formDialogOpen} onOpenChange={setFormDialogOpen} userCompany={userCompany || ''} quotationToEdit={quotationToEdit} onSuccess={() => queryClient.invalidateQueries({ queryKey: ['quotations'] })} />
      {isMoveis && userCompany && (
        <ConvertToOrderDialog
          productionOrderId={productionOrderToConfigure}
          hubCompanyId={userCompany}
          onOpenChange={(o) => { if (!o) setProductionOrderToConfigure(null); }}
        />
      )}
      <Dialog open={!!receivablesQuote} onOpenChange={(open) => !open && setReceivablesQuote(null)}>
        <DialogContent className="max-w-5xl">
          <DialogHeader>
            <DialogTitle>Recebimentos do pedido</DialogTitle>
            <DialogDescription>
              {receivablesQuote?.number} - {receivablesQuote?.customer_name}
            </DialogDescription>
          </DialogHeader>
          <MoveisReceivablesPanel
            companyId={userCompany || null}
            quoteId={receivablesQuote?.id || null}
            paymentMethods={moveisPaymentMethods}
            bankAccounts={moveisBankAccounts}
            compact
          />
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={!!quotationPendingConversion}
        onOpenChange={(open) => {
          if (!open && !convertToOrderMutation.isPending) {
            setQuotationPendingConversion(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Converter orçamento em pedido?</AlertDialogTitle>
            <AlertDialogDescription>
              O orçamento {quotationPendingConversion?.number || ''} de{' '}
              {quotationPendingConversion?.customer_name || 'cliente não identificado'} será convertido em pedido
              e as ordens de serviço serão geradas automaticamente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={convertToOrderMutation.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={convertToOrderMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (!quotationPendingConversion || convertToOrderMutation.isPending) return;
                convertToOrderMutation.mutate(quotationPendingConversion.id);
              }}
            >
              {convertToOrderMutation.isPending ? 'Convertendo...' : 'Converter em Pedido'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={showHardDeleteConfirm} onOpenChange={setShowHardDeleteConfirm}>
        <AlertDialogContent className="border-red-600 border-2">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-red-600 flex items-center gap-2"><ShieldAlert className="h-6 w-6" />CONFIRMAR HARD DELETE?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação apagará permanentemente o orçamento e todas as suas dependências.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => quoteToHardDelete && hardDeleteQuoteMutation.mutate(quoteToHardDelete.id)} className="bg-red-700 hover:bg-red-800">SIM, DELETAR</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Rejection Reason Dialog */}
      <RejectionReasonDialog
        open={showRejectionDialog}
        onOpenChange={setShowRejectionDialog}
        onConfirm={handleRejectionConfirm}
        isLoading={rejectQuotationMutation.isPending}
      />

      {/* Insufficient Stock Warning Dialog */}
      <AlertDialog open={showInsufficientStockDialog} onOpenChange={(open) => {
        if (!open) {
          setShowInsufficientStockDialog(false);
          setPendingApprovalQuoteId(null);
          setStockCheckResult(null);
        }
      }}>
        <AlertDialogContent className="border-amber-500 border-2 max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-amber-600 flex items-center gap-2">
              <AlertTriangle className="h-6 w-6" />
              Estoque Insuficiente
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>Os seguintes itens possuem estoque DOF insuficiente para a quantidade solicitada:</p>
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 space-y-2">
                  {stockCheckResult?.insufficientItems.map((item) => (
                    <div key={item.quoteItemId} className="flex items-center gap-2 text-sm">
                      <Package className="h-4 w-4 text-amber-600 shrink-0" />
                      <div className="flex-1">
                        <span className="font-medium text-foreground">{item.productName}</span>
                        <span className="text-muted-foreground ml-2">
                          Solicitado: <strong>{item.requestedQuantity}</strong> | Disponível: <strong>{item.availableQuantity.toFixed(2)}</strong>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Ao aprovar mesmo assim, o estoque ficará negativo (venda a descoberto). A saída será registrada sem alocação DOF FIFO completa.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeducting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => pendingApprovalQuoteId && proceedWithApproval(pendingApprovalQuoteId, true)}
              className="bg-amber-600 hover:bg-amber-700"
              disabled={isDeducting}
            >
              {isDeducting ? (
                <span className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                  Processando...
                </span>
              ) : (
                'Aprovar Mesmo Assim'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default QuotationModule;
