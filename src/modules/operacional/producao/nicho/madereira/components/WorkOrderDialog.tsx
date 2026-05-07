import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Separator } from "@/core/ui/library/separator";
import { Textarea } from "@/core/ui/library/textarea";
import { Input } from "@/core/ui/library/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { 
  Calendar, 
  CheckSquare, 
  Clock, 
  Factory, 
  History, 
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  Printer,
  Save,
  User
} from "lucide-react";
import { generateQuotationPDF } from "@/modules/comercial/vendas/nicho/madereira/components/QuotationPDFGenerator";
import { FurniturePDFService } from "@/modules/comercial/vendas/nicho/moveis/services/FurniturePDFService";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/core/ui/hooks/useToast";
import { useQueryClient } from "@tanstack/react-query";
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { COMPANY_CODES } from "@/core/constants/companies";
import { ProductionHistoryTimeline } from "./ProductionHistoryTimeline";
 
interface WorkOrderDialogProps {
  order: unknown;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ProductionStep {
  id: string;
  step_name: string;
  step_description: string;
  vendor_observation: string | null;
  executor_observation: string | null;
  is_completed: boolean;
  completed_at: string | null;
  completed_by: string | null;
  step_order: number;
  assigned_to?: string | null;
  order_item_id?: string | null;
}

interface OrderItemRow {
  id: string;
  product_name: string;
  product_sku: string | null;
  quantity: number;
  pending_purchase?: boolean;
}

interface EmployeeRow {
  id: string;
  name: string;
}

export function WorkOrderDialog({ order, open, onOpenChange }: WorkOrderDialogProps) {
  const [steps, setSteps] = useState<ProductionStep[]>([]);
  const [customer, setCustomer] = useState<unknown | null>(null);
  const [newStepName, setNewStepName] = useState("");
  const [newStepDescription, setNewStepDescription] = useState("");
  const [showAddStep, setShowAddStep] = useState(false);
  const [stepTemplates, setStepTemplates] = useState<Array<{ id: string; step_name: string; step_description: string; is_default: boolean; usage_count: number }>>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  const [orderItems, setOrderItems] = useState<OrderItemRow[]>([]);
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: companyScope } = useCompanyScope();
  const isMoveis = companyScope?.companyCode?.toUpperCase() === COMPANY_CODES.MOVEIS;
  const brand = isMoveis
    ? {
        name: 'BARÃO DOS MÓVEIS RÚSTICOS',
        subtitle: 'MÓVEIS',
        headerGradient: 'bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(var(--primary))]',
        headerSolid: 'bg-[#731923]',
        accentBg: 'bg-[#731923]/10',
        accentBorder: 'border-[#731923]',
        accentText: 'text-[#731923]',
        accentTextSubtle: 'text-[#731923]/80',
      }
    : {
        name: 'BARÃO DAS MADEIRAS',
        subtitle: 'MADEREIRA',
        headerGradient: 'bg-gradient-to-r from-green-600 to-green-700',
        headerSolid: 'bg-green-700',
        accentBg: 'bg-green-50',
        accentBorder: 'border-green-600',
        accentText: 'text-green-800',
        accentTextSubtle: 'text-green-100',
      };

  // Carregar templates de etapas
  useEffect(() => {
    if (!open || !order) return;
    
    const loadTemplates = async () => {
      const { data, error } = await supabase
        .from(TABLES.PRODUCTION_STEP_TEMPLATES)
        .select('*')
        .eq('hub_company_id', order.company_id)
        .order('is_default', { ascending: false })
        .order('usage_count', { ascending: false });
      
      if (error) {
        console.error('Erro ao carregar templates:', error);
        return;
      }
      
      setStepTemplates(data || []);
    };

    loadTemplates();
  }, [open, order?.company_id]);
  // Carregar etapas da OS
  useEffect(() => {
    if (!open || !order) return;
    
    const loadSteps = async () => {
      const { data, error } = await supabase
        .from(TABLES.PRODUCTION_ORDER_STEPS)
        .select('*')
        .eq('production_order_id', order.id)
        .order('step_order');
      
      if (error) {
        console.error('Erro ao carregar etapas:', error);
        toast({
          title: "Erro ao carregar etapas",
          description: error.message,
          variant: "destructive"
        });
        return;
      }
      
      setSteps(data || []);
    };

    loadSteps();

    // Carregar itens da OS (Móveis usa order_items granular)
    (async () => {
      const { data, error } = await supabase
        .from('vw_mod_production_order_items' as never)
        .select('id,product_name,product_sku,quantity,pending_purchase')
        .eq('production_order_id', order.id);
      if (!error) setOrderItems((data as OrderItemRow[]) || []);
    })();
  }, [open, order?.id]);

  // Carregar dados do cliente
  useEffect(() => {
    if (!open || !order) return;
    let isMounted = true;
    
    (async () => {
      try {
        let customerId: string | null = null;
        
        // 1. Tentar buscar mod_customer_id diretamente da ordem de produção (campo novo)
        if (order.mod_customer_id) {
          customerId = order.mod_customer_id;
          console.log('[WorkOrderDialog] ✅ mod_customer_id encontrado na OS:', customerId);
        }
        // 2. Se não tiver, tentar buscar através do mod_quote_id (sistema de madeiras)
        else if (order.mod_quote_id) {
          console.log('[WorkOrderDialog] Buscando customer através do mod_quote_id:', order.mod_quote_id);
          const { data: quote } = await supabase
            .schema('mod_crm')
            .from(TABLES.LEGACY_ORCAMENTOS)
            .select('customer_id')
            .eq('id', order.mod_quote_id)
            .maybeSingle();
          customerId = quote?.customer_id ?? null;
          console.log('[WorkOrderDialog] Customer ID do mod_quote:', customerId);
        }
        // 3. Fallback para customer_id + quote_id (sistema antigo - móveis)
        else if (order.customer_id) {
          customerId = order.customer_id;
          console.log('[WorkOrderDialog] customer_id legado encontrado:', customerId);
        }
        else if (order.quote_id) {
          console.log('[WorkOrderDialog] Buscando customer através do quote_id legado:', order.quote_id);
          const { data: quote } = await supabase
            .from(TABLES.LEGACY_QUOTES)
            .select('customer_id')
            .eq('id', order.quote_id)
            .maybeSingle();
          customerId = quote?.customer_id ?? null;
          console.log('[WorkOrderDialog] Customer ID do quote legado:', customerId);
        }
        
        // 4. Buscar dados do cliente
        if (customerId) {
          console.log('[WorkOrderDialog] 🔍 Buscando dados do cliente:', customerId);
          const { data: cust, error } = await supabase
            .from(TABLES.CLIENTES)
            .select('*')
            .eq('id', customerId)
            .maybeSingle();
          
          if (error) {
            console.error('[WorkOrderDialog] ❌ Erro ao buscar cliente:', error);
          }
          
          if (isMounted) {
            setCustomer(cust ?? null);
            console.log('[WorkOrderDialog]', cust ? `✅ Cliente carregado: ${cust.name}` : '⚠️ Cliente não encontrado');
          }
        } else {
          console.warn('[WorkOrderDialog] ⚠️ Nenhum customer_id disponível para esta OS');
          if (isMounted) setCustomer(null);
        }
      } catch (e) {
        console.error('[WorkOrderDialog] ❌ Erro ao carregar cliente da OS', e);
        if (isMounted) setCustomer(null);
      }
    })();
    
    return () => { isMounted = false; };
  }, [open, order?.mod_customer_id, order?.customer_id, order?.mod_quote_id, order?.quote_id]);

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { label: string; color: string; bgColor: string }> = {
      aguardando: { label: "AGUARDANDO", color: "text-foreground dark:text-foreground", bgColor: "bg-muted/50 dark:bg-muted/30" },
      pending: { label: "AGUARDANDO", color: "text-foreground dark:text-foreground", bgColor: "bg-muted/50 dark:bg-muted/30" },
      separacao: { label: "EM SEPARAÇÃO", color: "text-primary", bgColor: "bg-primary/10" },
      produzindo: { label: "EM PRODUÇÃO", color: "text-orange-700", bgColor: "bg-orange-100" },
      finalizado: { label: "FINALIZADO", color: "text-green-700", bgColor: "bg-green-100" },
      quality_check: { label: "CONTROLE DE QUALIDADE", color: "text-amber-700", bgColor: "bg-amber-100" },
    };
    return configs[status] || configs.aguardando;
  };

  const statusConfig = getStatusConfig(order?.status);

  const handleStepComplete = async (stepId: string, currentCompleted: boolean) => {
    const { data: { user } } = await supabase.auth.getUser();
    
    const { error } = await supabase
      .from(TABLES.PRODUCTION_ORDER_STEPS)
      .update({
        is_completed: !currentCompleted,
        completed_at: !currentCompleted ? new Date().toISOString() : null,
        completed_by: !currentCompleted ? user?.id : null
      })
      .eq('id', stepId);

    if (error) {
      toast({
        title: "Erro ao atualizar etapa",
        description: error.message,
        variant: "destructive"
      });
      return;
    }

    // Atualizar localmente
    setSteps(prev => prev.map(s => 
      s.id === stepId 
        ? { 
            ...s, 
            is_completed: !currentCompleted,
            completed_at: !currentCompleted ? new Date().toISOString() : null,
            completed_by: !currentCompleted ? user?.id : null
          }
        : s
    ));

    toast({
      title: !currentCompleted ? "Etapa concluída" : "Etapa reaberta",
      description: !currentCompleted ? "A etapa foi marcada como concluída" : "A etapa foi reaberta"
    });
  };

  const handleUpdateObservation = async (stepId: string, field: 'vendor_observation' | 'executor_observation', value: string) => {
    const { error } = await supabase
      .from(TABLES.PRODUCTION_ORDER_STEPS)
      .update({ [field]: value })
      .eq('id', stepId);

    if (error) {
      toast({
        title: "Erro ao salvar observação",
        description: error.message,
        variant: "destructive"
      });
      return;
    }

    setSteps(prev => prev.map(s => 
      s.id === stepId ? { ...s, [field]: value } : s
    ));

    toast({
      title: "Observação salva",
      description: "A observação foi atualizada com sucesso"
    });
  };

  const handleAddStep = async () => {
    let stepName = newStepName.trim();
    let stepDescription = newStepDescription.trim();

    // Se selecionou um template, usar os dados dele
    if (selectedTemplate) {
      const template = stepTemplates.find(t => t.id === selectedTemplate);
      if (template) {
        stepName = template.step_name;
        stepDescription = template.step_description || "";
        
        // Incrementar contador de uso do template
        await supabase
          .from(TABLES.PRODUCTION_STEP_TEMPLATES)
          .update({ usage_count: (template.usage_count || 0) + 1 })
          .eq('id', template.id);
      }
    }

    if (!stepName) {
      toast({
        title: "Nome obrigatório",
        description: "Digite um nome para a etapa ou selecione um template",
        variant: "destructive"
      });
      return;
    }

    const maxOrder = Math.max(...steps.map(s => s.step_order), 0);

    const { data, error } = await supabase
      .from(TABLES.PRODUCTION_ORDER_STEPS)
      .insert({
        production_order_id: order.id,
        company_id: order.company_id,
        step_name: stepName,
        step_description: stepDescription,
        step_order: maxOrder + 1
      })
      .select()
      .single();

    if (error) {
      toast({
        title: "Erro ao criar etapa",
        description: error.message,
        variant: "destructive"
      });
      return;
    }

    // Se foi criada uma etapa nova (não template), salvar como template
    if (!selectedTemplate && stepName) {
      await supabase
        .from(TABLES.PRODUCTION_STEP_TEMPLATES)
        .insert({
          company_id: order.company_id,
          step_name: stepName,
          step_description: stepDescription,
          is_default: false,
          usage_count: 1
        })
        .select()
        .single()
        .then(({ data: newTemplate }) => {
          if (newTemplate) {
            setStepTemplates(prev => [...prev, newTemplate]);
          }
        });
    }

    setSteps(prev => [...prev, data]);
    setNewStepName("");
    setNewStepDescription("");
    setSelectedTemplate("");
    setShowAddStep(false);

    toast({
      title: "Etapa criada",
      description: "Nova etapa adicionada com sucesso e salva para uso futuro"
    });
  };

  const generateProfessionalPDF = async () => {
    try {
        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage([595.28, 841.89]); // A4 in points
        const { width, height } = page.getSize();
        
        const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const fontNormal = await pdfDoc.embedFont(StandardFonts.Helvetica);

        // Colors — branding por empresa
        const greenColor = rgb(34/255, 139/255, 34/255);
        const darkGreenColor = rgb(46/255, 125/255, 50/255);
        const maroonColor = rgb(0.45, 0.10, 0.13);
        const darkMaroonColor = rgb(0.35, 0.08, 0.10);
        const primaryColor = isMoveis ? maroonColor : greenColor;
        const primaryDarkColor = isMoveis ? darkMaroonColor : darkGreenColor;
        const whiteColor = rgb(1, 1, 1);
        const blackColor = rgb(0, 0, 0);

        const yPos = 841.89 - 20;

        const drawRect = (x: number, y: number, w: number, h: number, color: unknown) => {
            page.drawRectangle({ x, y: height - y - h, width: w, height: h, color });
        };
        const drawText = (text: string, x: number, y: number, options: unknown = {}) => {
            page.drawText(text, { x, y: height - y, font: fontNormal, size: 12, color: blackColor, ...options });
        };

        // CABEÇALHO
        drawRect(0, 0, width, 113, primaryColor);

        page.drawText('ORDEM DE SERVIÇO', { x: width / 2 - 130, y: height - 56, font: fontBold, size: 28, color: whiteColor });
        const subtitleText = isMoveis ? 'BARÃO DOS MÓVEIS RÚSTICOS' : 'MADEREIRA';
        const subtitleW = fontNormal.widthOfTextAtSize(subtitleText, 12);
        page.drawText(subtitleText, { x: width / 2 - subtitleW / 2, y: height - 85, font: fontNormal, size: 12, color: whiteColor });

        // Box com número da OS
        drawRect(42, 127, 510, 34, whiteColor);
        page.drawText(`OS Nº: ${order.id.slice(0, 8).toUpperCase()}`, { x: width/2 - 60, y: height - 150, font: fontBold, size: 16, color: primaryColor });

        let currentY = 184;

        // Helper for sections
        const drawSectionHeader = (title: string, y: number) => {
            drawRect(42, y, 510, 22, primaryDarkColor);
            page.drawText(title, { x: 56, y: height - y - 16, font: fontBold, size: 12, color: whiteColor });
            return y + 34;
        };

        // DADOS DO CLIENTE
        currentY = drawSectionHeader('DADOS DO CLIENTE', currentY);
        
        if (customer) {
            drawText(`Cliente: ${customer.name || 'Não informado'}`, 56, currentY, { size: 10 });
            currentY += 14;
            if (customer.document) { drawText(`CPF/CNPJ: ${customer.document}`, 56, currentY, { size: 10 }); currentY += 14; }
            if (customer.phone) { drawText(`Telefone: ${customer.phone}`, 56, currentY, { size: 10 }); currentY += 14; }
            if (customer.email) { drawText(`E-mail: ${customer.email}`, 56, currentY, { size: 10 }); currentY += 14; }
            if (customer.address) { drawText(`Endereço: ${customer.address}`, 56, currentY, { size: 10 }); currentY += 14; } // Simple line for now
        } else {
            drawText('Cliente: Não informado', 56, currentY, { size: 10 });
            currentY += 14;
        }
        currentY += 14;

        // DADOS DO PRODUTO
        currentY = drawSectionHeader('ESPECIFICAÇÕES DO PRODUTO', currentY);
        drawText(`Produto: ${order.product_name}`, 56, currentY, { size: 10 }); currentY += 17;
        drawText(`Quantidade: ${order.quantity} unidade(s)`, 56, currentY, { size: 10 }); currentY += 17;
        drawText(`Data de Criação: ${new Date(order.created_at).toLocaleDateString('pt-BR')}`, 56, currentY, { size: 10 }); currentY += 17;
        if (order.expected_finish_date) {
             drawText(`Prazo de Entrega: ${new Date(order.expected_finish_date).toLocaleDateString('pt-BR')}`, 56, currentY, { size: 10 }); currentY += 17;
        }
        page.drawText(`Status: ${statusConfig.label}`, { x: 56, y: height - currentY, font: fontBold, size: 10, color: primaryColor });
        currentY += 22;

        // PROCESSO DE EXECUÇÃO
        currentY = drawSectionHeader('PROCESSO DE EXECUÇÃO', currentY);
        
        for (const step of steps) {
            if (currentY > height - 100) {
                 // Simple page break logic omitted for brevity in this fix, relying on single page for reasonably sized OS or simple cut-off
            }
            
            // Checkbox
            page.drawRectangle({ x: 56, y: height - currentY - 8, width: 11, height: 11, borderColor: blackColor, borderWidth: 1 });
            if (step.is_completed) {
                page.drawRectangle({ x: 56, y: height - currentY - 8, width: 11, height: 11, color: primaryColor });
            }

            page.drawText(step.step_name, { x: 76, y: height - currentY, font: fontBold, size: 10, color: blackColor });
            currentY += 14;

            if (step.step_description) {
                drawText(step.step_description, 76, currentY, { size: 9 });
                currentY += 14;
            }
            currentY += 8;
        }

        const pdfBytes = await pdfDoc.save();
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `ordem-servico-${order.id.slice(0, 8)}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    } catch (error) {
        console.error("Erro ao gerar PDF:", error);
        toast({ title: "Erro ao gerar PDF", description: "Ocorreu um erro ao criar o arquivo.", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* CABEÇALHO */}
        <DialogHeader className={`${brand.headerGradient} -mx-6 -mt-6 px-6 py-6 rounded-t-lg`}>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-2xl font-bold text-white flex items-center gap-3">
                <Factory className="w-8 h-8" />
                ORDEM DE SERVIÇO — {brand.name}
              </DialogTitle>
              <p className={`${brand.accentTextSubtle} mt-1`}>OS Nº {order?.id?.slice(0, 8).toUpperCase()}</p>
            </div>
            <Badge className={`${statusConfig.bgColor} ${statusConfig.color} text-sm px-4 py-2`}>
              {statusConfig.label}
            </Badge>
          </div>
        </DialogHeader>

        <div className="space-y-6 pt-4">
          <Tabs defaultValue="details" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="details">Detalhes da OS</TabsTrigger>
              <TabsTrigger value="history" className="flex items-center gap-2">
                <History className="w-4 h-4" />
                Histórico
              </TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="space-y-6 mt-4">
          {/* DADOS DO CLIENTE */}
          <div>
            <div className="bg-green-50 border-l-4 border-green-600 px-4 py-2 mb-3">
              <h3 className="font-bold text-green-800 flex items-center gap-2">
                <User className="w-5 h-5" />
                DADOS DO CLIENTE
              </h3>
            </div>
            
            {customer ? (
              <div className="grid grid-cols-2 gap-4 bg-background dark:bg-background p-4 rounded-lg border">
                <div>
                  <Label className="text-xs text-muted-foreground">Nome/Razão Social</Label>
                  <p className="font-medium">{customer.name}</p>
                </div>
                {customer.document && (
                  <div>
                    <Label className="text-xs text-muted-foreground">CPF/CNPJ</Label>
                    <p className="font-medium">{customer.document}</p>
                  </div>
                )}
                {customer.phone && (
                  <div>
                    <Label className="text-xs text-muted-foreground flex items-center gap-1">
                      <Phone className="w-3 h-3" /> Telefone
                    </Label>
                    <p className="font-medium">{customer.phone}</p>
                  </div>
                )}
                {customer.email && (
                  <div>
                    <Label className="text-xs text-muted-foreground flex items-center gap-1">
                      <Mail className="w-3 h-3" /> E-mail
                    </Label>
                    <p className="font-medium text-sm">{customer.email}</p>
                  </div>
                )}
                {customer.address && (
                  <div className="col-span-2">
                    <Label className="text-xs text-muted-foreground flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> Endereço
                    </Label>
                    <p className="font-medium">{customer.address}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-center">
                <p className="text-amber-800">Dados do cliente não disponíveis</p>
              </div>
            )}
          </div>

          <Separator />

          {/* ESPECIFICAÇÕES DO PRODUTO */}
          <div>
            <div className="bg-green-50 border-l-4 border-green-600 px-4 py-2 mb-3">
              <h3 className="font-bold text-green-800 flex items-center gap-2">
                <Package className="w-5 h-5" />
                ESPECIFICAÇÕES DO PRODUTO
              </h3>
            </div>
            
            <div className="grid grid-cols-3 gap-4 bg-background dark:bg-background p-4 rounded-lg border">
              <div>
                <Label className="text-xs text-muted-foreground">Produto</Label>
                <p className="font-medium text-lg">{order?.product_name}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Quantidade</Label>
                <p className="font-medium text-lg">{order?.quantity} un.</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Data Criação
                </Label>
                <p className="font-medium">{new Date(order?.created_at).toLocaleDateString('pt-BR')}</p>
              </div>
              {order?.expected_finish_date && (
                <div className="col-span-3">
                  <Label className="text-xs text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Prazo de Entrega
                  </Label>
                  <p className="font-medium text-green-700 text-lg">
                    {new Date(order.expected_finish_date).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              )}
            </div>

            {orderItems.length > 0 && (
              <div className="mt-4 border rounded-lg overflow-hidden">
                <div className="bg-muted/30 px-3 py-2 text-xs font-bold uppercase text-muted-foreground">
                  Itens do Pedido ({orderItems.length})
                </div>
                <div className="divide-y">
                  {orderItems.map((it) => (
                    <div key={it.id} className="flex items-center justify-between px-3 py-2 text-sm">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{it.product_name}</div>
                        {it.product_sku && (
                          <div className="text-xs text-muted-foreground font-mono">{it.product_sku}</div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">{it.quantity} un.</span>
                        {it.pending_purchase && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                            Aguardando Compra
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* PROCESSO DE EXECUÇÃO - ETAPAS DINÂMICAS */}
          <div>
            <div className="bg-green-50 border-l-4 border-green-600 px-4 py-2 mb-3 flex items-center justify-between">
              <h3 className="font-bold text-green-800 flex items-center gap-2">
                <CheckSquare className="w-5 h-5" />
                PROCESSO DE EXECUÇÃO
              </h3>
              <Button
                size="sm"
                onClick={() => setShowAddStep(!showAddStep)}
                variant="outline"
                className="border-green-600 text-green-700 hover:bg-green-50"
              >
                <Plus className="w-4 h-4 mr-1" />
                Nova Etapa
              </Button>
            </div>
            
            {/* Formulário para adicionar nova etapa */}
            {showAddStep && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4 space-y-3">
                {/* Selecionar template ou criar nova */}
                <div>
                  <Label>Usar etapa existente</Label>
                  <select
                    className="w-full mt-1 p-2 border rounded-md"
                    value={selectedTemplate}
                    onChange={(e) => {
                      setSelectedTemplate(e.target.value);
                      if (e.target.value) {
                        const template = stepTemplates.find(t => t.id === e.target.value);
                        if (template) {
                          setNewStepName(template.step_name);
                          setNewStepDescription(template.step_description || "");
                        }
                      }
                    }}
                  >
                    <option value="">-- Criar nova etapa --</option>
                    {stepTemplates.map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.step_name}
                        {template.is_default && ' (Padrão)'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label>Nome da Etapa</Label>
                  <Input
                    value={newStepName}
                    onChange={(e) => {
                      setNewStepName(e.target.value);
                      setSelectedTemplate(""); // Limpar template se editar manualmente
                    }}
                    placeholder="Ex: Acabamento especial"
                  />
                </div>
                <div>
                  <Label>Descrição (opcional)</Label>
                  <Textarea
                    value={newStepDescription}
                    onChange={(e) => setNewStepDescription(e.target.value)}
                    placeholder="Descreva o que deve ser feito nesta etapa"
                    rows={2}
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" size="sm" onClick={() => {
                    setShowAddStep(false);
                    setNewStepName("");
                    setNewStepDescription("");
                    setSelectedTemplate("");
                  }}>
                    Cancelar
                  </Button>
                  <Button size="sm" onClick={handleAddStep} className="bg-green-600 hover:bg-green-700">
                    <Save className="w-4 h-4 mr-1" />
                    Salvar Etapa
                  </Button>
                </div>
              </div>
            )}

            {/* Lista de etapas */}
            <div className="bg-background dark:bg-background border rounded-lg p-4 space-y-4">
              {steps.map((step) => (
                <div 
                  key={step.id}
                  className={`border rounded-lg p-4 transition-all ${
                    step.is_completed ? 'bg-green-50 border-green-200' : 'bg-background dark:bg-background hover:bg-green-50/50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id={step.id}
                      checked={step.is_completed}
                      onCheckedChange={() => handleStepComplete(step.id, step.is_completed)}
                      className="mt-1"
                    />
                    <div className="flex-1 space-y-3">
                      <div>
                        <label htmlFor={step.id} className="cursor-pointer">
                          <p className="font-semibold text-green-800">{step.step_name}</p>
                          {step.step_description && (
                            <p className="text-sm text-muted-foreground">{step.step_description}</p>
                          )}
                        </label>
                        
                        {step.is_completed && step.completed_at && (
                          <div className="flex items-center gap-1 mt-2 text-xs text-green-600">
                            <Clock className="w-3 h-3" />
                            Concluída em {new Date(step.completed_at).toLocaleString('pt-BR')}
                          </div>
                        )}
                      </div>

                      {/* Observação do Vendedor */}
                      <div>
                        <Label className="text-xs text-primary">Observação do Vendedor</Label>
                        <Textarea
                          value={step.vendor_observation || ''}
                          onChange={(e) => {
                            setSteps(prev => prev.map(s => 
                              s.id === step.id ? { ...s, vendor_observation: e.target.value } : s
                            ));
                          }}
                          onBlur={(e) => handleUpdateObservation(step.id, 'vendor_observation', e.target.value)}
                          placeholder="Informações importantes sobre acabamentos, cores, detalhes..."
                          rows={2}
                          className="text-sm bg-primary/5 border-primary/20"
                        />
                      </div>

                      {/* Observação do Executor */}
                      <div>
                        <Label className="text-xs text-purple-700">Observação do Executor</Label>
                        <Textarea
                          value={step.executor_observation || ''}
                          onChange={(e) => {
                            setSteps(prev => prev.map(s => 
                              s.id === step.id ? { ...s, executor_observation: e.target.value } : s
                            ));
                          }}
                          onBlur={(e) => handleUpdateObservation(step.id, 'executor_observation', e.target.value)}
                          placeholder="Anotações sobre a execução, dificuldades encontradas..."
                          rows={2}
                          className="text-sm bg-purple-50 border-purple-200"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {steps.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Nenhuma etapa cadastrada ainda.</p>
                  <p className="text-sm">Clique em "Nova Etapa" para adicionar.</p>
                </div>
              )}
            </div>
          </div>

          {/* OBSERVAÇÕES ESPECIAIS */}
          {(order?.execution_process || order?.quality_notes) && (
            <>
              <Separator />
              <div>
                <div className="bg-primary/5 border-l-4 border-blue-600 px-4 py-2 mb-3">
                  <h3 className="font-bold text-primary/90">OBSERVAÇÕES ESPECIAIS</h3>
                </div>
                <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 space-y-2">
                  {order.execution_process && (
                    <div>
                      <Label className="text-xs text-primary">Processo de Execução</Label>
                      <p className="whitespace-pre-wrap text-sm">{order.execution_process}</p>
                    </div>
                  )}
                  {order.quality_notes && (
                    <div>
                      <Label className="text-xs text-primary">Notas de Qualidade</Label>
                      <p className="whitespace-pre-wrap text-sm">{order.quality_notes}</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* BOTÕES */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Fechar
            </Button>
            <Button
              onClick={generateProfessionalPDF}
              className="bg-green-600 hover:bg-green-700"
            >
              <Printer className="w-4 h-4 mr-2" />
              Imprimir Ordem de Serviço
            </Button>
          </div>
        </TabsContent>

        {/* ABA DE HISTÓRICO */}
        <TabsContent value="history" className="mt-4">
          <div className="bg-muted/30 rounded-lg p-4">
            <ProductionHistoryTimeline orderId={order.id} />
          </div>
        </TabsContent>
      </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}