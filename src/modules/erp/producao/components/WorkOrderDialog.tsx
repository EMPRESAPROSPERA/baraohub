import { useState, useEffect } from "react";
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
  Factory, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar,
  Printer,
  CheckSquare,
  Package,
  Plus,
  Save,
  Clock,
  History
} from "lucide-react";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/core/ui/hooks/useToast";
import { useQueryClient } from "@tanstack/react-query";
import { TABLES } from "@/core/utils/supabase-tables";
import { ProductionHistoryTimeline } from "./ProductionHistoryTimeline";
 
interface WorkOrderDialogProps {
  order: any;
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
}

export function WorkOrderDialog({ order, open, onOpenChange }: WorkOrderDialogProps) {
  const [steps, setSteps] = useState<ProductionStep[]>([]);
  const [customer, setCustomer] = useState<any | null>(null);
  const [newStepName, setNewStepName] = useState("");
  const [newStepDescription, setNewStepDescription] = useState("");
  const [showAddStep, setShowAddStep] = useState(false);
  const [stepTemplates, setStepTemplates] = useState<Array<{ id: string; step_name: string; step_description: string; is_default: boolean; usage_count: number }>>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Carregar templates de etapas
  useEffect(() => {
    if (!open || !order) return;
    
    const loadTemplates = async () => {
      const { data, error } = await supabase
        .from('production_step_templates')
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
        .from('production_order_steps')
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
  }, [open, order?.id]);

  // Carregar dados do cliente
  useEffect(() => {
    if (!open || !order) return;
    let isMounted = true;
    
    (async () => {
      try {
        let customerId: string | null = null;
        if (order.quote_id) {
          const { data: quote } = await supabase
            .from(TABLES.ORCAMENTOS_PROPOSTAS)
            .select('customer_id')
            .eq('id', order.quote_id)
            .maybeSingle();
          customerId = quote?.customer_id ?? null;
        }
        if (customerId) {
          const { data: cust } = await supabase
            .from(TABLES.CLIENTES)
            .select('*')
            .eq('id', customerId)
            .maybeSingle();
          if (isMounted) setCustomer(cust ?? null);
        } else if (isMounted) {
          setCustomer(null);
        }
      } catch (e) {
        console.error('Erro ao carregar cliente da OS', e);
        if (isMounted) setCustomer(null);
      }
    })();
    
    return () => { isMounted = false; };
  }, [open, order?.quote_id]);

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { label: string; color: string; bgColor: string }> = {
      aguardando: { label: "AGUARDANDO", color: "text-foreground dark:text-foreground", bgColor: "bg-muted/50 dark:bg-muted/30" },
      pending: { label: "AGUARDANDO", color: "text-foreground dark:text-foreground", bgColor: "bg-muted/50 dark:bg-muted/30" },
      separacao: { label: "EM SEPARA��O", color: "text-blue-700", bgColor: "bg-blue-100" },
      produzindo: { label: "EM PRODU��O", color: "text-orange-700", bgColor: "bg-orange-100" },
      finalizado: { label: "FINALIZADO", color: "text-green-700", bgColor: "bg-green-100" },
      quality_check: { label: "CONTROLE DE QUALIDADE", color: "text-amber-700", bgColor: "bg-amber-100" },
    };
    return configs[status] || configs.aguardando;
  };

  const statusConfig = getStatusConfig(order?.status);

  const handleStepComplete = async (stepId: string, currentCompleted: boolean) => {
    const { data: { user } } = await supabase.auth.getUser();
    
    const { error } = await supabase
      .from('production_order_steps')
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
      title: !currentCompleted ? "Etapa conclu�da" : "Etapa reaberta",
      description: !currentCompleted ? "A etapa foi marcada como conclu�da" : "A etapa foi reaberta"
    });
  };

  const handleUpdateObservation = async (stepId: string, field: 'vendor_observation' | 'executor_observation', value: string) => {
    const { error } = await supabase
      .from('production_order_steps')
      .update({ [field]: value })
      .eq('id', stepId);

    if (error) {
      toast({
        title: "Erro ao salvar observa��o",
        description: error.message,
        variant: "destructive"
      });
      return;
    }

    setSteps(prev => prev.map(s => 
      s.id === stepId ? { ...s, [field]: value } : s
    ));

    toast({
      title: "Observa��o salva",
      description: "A observa��o foi atualizada com sucesso"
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
          .from('production_step_templates')
          .update({ usage_count: (template.usage_count || 0) + 1 })
          .eq('id', template.id);
      }
    }

    if (!stepName) {
      toast({
        title: "Nome obrigat�rio",
        description: "Digite um nome para a etapa ou selecione um template",
        variant: "destructive"
      });
      return;
    }

    const maxOrder = Math.max(...steps.map(s => s.step_order), 0);

    const { data, error } = await supabase
      .from('production_order_steps')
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

    // Se foi criada uma etapa nova (n�o template), salvar como template
    if (!selectedTemplate && stepName) {
      await supabase
        .from('production_step_templates')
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

  const generateProfessionalPDF = () => {
    const doc = new jsPDF();
    let yPos = 20;

    // CABE�ALHO
    doc.setFillColor(34, 139, 34);
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(28);
    doc.setFont('helvetica', 'bold');
    doc.text('ORDEM DE SERVI�O', 105, 20, { align: 'center' });
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('MADEREIRA', 105, 30, { align: 'center' });

    // Box com n�mero da OS
    doc.setFillColor(255, 255, 255);
    doc.rect(15, 45, 180, 12, 'F');
    doc.setTextColor(34, 139, 34);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(`OS N�: ${order.id.slice(0, 8).toUpperCase()}`, 105, 53, { align: 'center' });

    yPos = 65;

    // DADOS DO CLIENTE
    doc.setFillColor(46, 125, 50);
    doc.rect(15, yPos, 180, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('DADOS DO CLIENTE', 20, yPos + 5.5);

    yPos += 12;
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');

    if (customer) {
      doc.text(`Cliente: ${customer.name || 'N�o informado'}`, 20, yPos);
      yPos += 5;
      if (customer.document) {
        doc.text(`CPF/CNPJ: ${customer.document}`, 20, yPos);
        yPos += 5;
      }
      if (customer.phone) {
        doc.text(`Telefone: ${customer.phone}`, 20, yPos);
        yPos += 5;
      }
      if (customer.email) {
        doc.text(`E-mail: ${customer.email}`, 20, yPos);
        yPos += 5;
      }
      if (customer.address) {
        const addressLines = doc.splitTextToSize(`Endere�o: ${customer.address}`, 170);
        doc.text(addressLines, 20, yPos);
        yPos += addressLines.length * 5;
      }
    } else {
      doc.text('Cliente: N�o informado', 20, yPos);
      yPos += 5;
    }

    yPos += 5;

    // DADOS DO PRODUTO
    doc.setFillColor(46, 125, 50);
    doc.rect(15, yPos, 180, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.text('ESPECIFICA��ES DO PRODUTO', 20, yPos + 5.5);

    yPos += 12;
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');
    doc.text(`Produto: ${order.product_name}`, 20, yPos);
    yPos += 6;
    doc.text(`Quantidade: ${order.quantity} unidade(s)`, 20, yPos);
    yPos += 6;
    doc.text(`Data de Cria��o: ${new Date(order.created_at).toLocaleDateString('pt-BR')}`, 20, yPos);
    yPos += 6;
    if (order.expected_finish_date) {
      doc.text(`Prazo de Entrega: ${new Date(order.expected_finish_date).toLocaleDateString('pt-BR')}`, 20, yPos);
      yPos += 6;
    }
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(34, 139, 34);
    doc.text(`Status: ${statusConfig.label}`, 20, yPos);
    yPos += 8;

    // PROCESSO DE EXECU��O COM ETAPAS DO BD
    doc.setFillColor(46, 125, 50);
    doc.rect(15, yPos, 180, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.text('PROCESSO DE EXECU��O', 20, yPos + 5.5);

    yPos += 12;
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');

    // Etapas do banco
    steps.forEach(step => {
      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }

      // Checkbox
      if (step.is_completed) {
        doc.setFillColor(34, 139, 34);
        doc.rect(20, yPos - 3, 4, 4, 'F');
      } else {
        doc.rect(20, yPos - 3, 4, 4);
      }
      
      doc.setFont('helvetica', 'bold');
      doc.text(`${step.step_name}`, 27, yPos);
      yPos += 5;
      
      if (step.step_description) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        const descLines = doc.splitTextToSize(step.step_description, 165);
        doc.text(descLines, 27, yPos);
        yPos += descLines.length * 4;
      }

      if (step.is_completed && step.completed_at) {
        doc.setFontSize(8);
        doc.setTextColor(34, 139, 34);
        doc.text(`? Conclu�da em ${new Date(step.completed_at).toLocaleString('pt-BR')}`, 27, yPos);
        yPos += 4;
        doc.setTextColor(0, 0, 0);
      }

      if (step.vendor_observation) {
        doc.setFontSize(8);
        doc.setTextColor(0, 0, 200);
        doc.text(`Obs. Vendedor: ${step.vendor_observation}`, 27, yPos);
        yPos += 4;
        doc.setTextColor(0, 0, 0);
      }

      if (step.executor_observation) {
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.text(`Obs. Executor: ${step.executor_observation}`, 27, yPos);
        yPos += 4;
        doc.setTextColor(0, 0, 0);
      }

      doc.setFontSize(10);
      yPos += 3;
    });

    yPos += 5;

    // OBSERVA��ES ESPECIAIS
    if (order.execution_process || order.quality_notes) {
      if (yPos > 240) {
        doc.addPage();
        yPos = 20;
      }

      doc.setFillColor(46, 125, 50);
      doc.rect(15, yPos, 180, 8, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.text('OBSERVA��ES ESPECIAIS', 20, yPos + 5.5);

      yPos += 12;
      doc.setTextColor(0, 0, 0);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      
      const notes = [order.execution_process, order.quality_notes].filter(Boolean).join('\n\n');
      const splitNotes = doc.splitTextToSize(notes, 170);
      doc.text(splitNotes, 20, yPos);
      yPos += splitNotes.length * 4;
    }

    // ASSINATURAS
    if (yPos > 240) {
      doc.addPage();
      yPos = 20;
    } else {
      yPos = 250;
    }

    doc.setDrawColor(0, 0, 0);
    doc.line(20, yPos, 90, yPos);
    doc.line(120, yPos, 190, yPos);
    
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('Respons�vel pela Produ��o', 55, yPos + 5, { align: 'center' });
    doc.text('Cliente / Recebedor', 155, yPos + 5, { align: 'center' });

    // RODAP�
    doc.setFontSize(8);
    doc.setTextColor(128, 128, 128);
    doc.text(`Emitido em: ${new Date().toLocaleString('pt-BR')}`, 105, 285, { align: 'center' });
    doc.text('Documento gerado automaticamente pelo Sistema de Gest�o', 105, 290, { align: 'center' });

    doc.save(`ordem-servico-${order.id.slice(0, 8)}.pdf`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* CABE�ALHO */}
        <DialogHeader className="bg-gradient-to-r from-green-600 to-green-700 -mx-6 -mt-6 px-6 py-6 rounded-t-lg">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-2xl font-bold text-white flex items-center gap-3">
                <Factory className="w-8 h-8" />
                ORDEM DE SERVI�O
              </DialogTitle>
              <p className="text-green-100 mt-1">OS N� {order?.id?.slice(0, 8).toUpperCase()}</p>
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
                Hist�rico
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
                  <Label className="text-xs text-muted-foreground">Nome/Raz�o Social</Label>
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
                      <MapPin className="w-3 h-3" /> Endere�o
                    </Label>
                    <p className="font-medium">{customer.address}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-center">
                <p className="text-amber-800">?? Dados do cliente n�o dispon�veis</p>
              </div>
            )}
          </div>

          <Separator />

          {/* ESPECIFICA��ES DO PRODUTO */}
          <div>
            <div className="bg-green-50 border-l-4 border-green-600 px-4 py-2 mb-3">
              <h3 className="font-bold text-green-800 flex items-center gap-2">
                <Package className="w-5 h-5" />
                ESPECIFICA��ES DO PRODUTO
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
                  <Calendar className="w-3 h-3" /> Data Cria��o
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
          </div>

          <Separator />

          {/* PROCESSO DE EXECU��O - ETAPAS DIN�MICAS */}
          <div>
            <div className="bg-green-50 border-l-4 border-green-600 px-4 py-2 mb-3 flex items-center justify-between">
              <h3 className="font-bold text-green-800 flex items-center gap-2">
                <CheckSquare className="w-5 h-5" />
                PROCESSO DE EXECU��O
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
            
            {/* Formul�rio para adicionar nova etapa */}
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
                        {template.is_default && ' (Padr�o)'}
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
                  <Label>Descri��o (opcional)</Label>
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
                            Conclu�da em {new Date(step.completed_at).toLocaleString('pt-BR')}
                          </div>
                        )}
                      </div>

                      {/* Observa��o do Vendedor */}
                      <div>
                        <Label className="text-xs text-blue-700">Observa��o do Vendedor</Label>
                        <Textarea
                          value={step.vendor_observation || ''}
                          onChange={(e) => {
                            setSteps(prev => prev.map(s => 
                              s.id === step.id ? { ...s, vendor_observation: e.target.value } : s
                            ));
                          }}
                          onBlur={(e) => handleUpdateObservation(step.id, 'vendor_observation', e.target.value)}
                          placeholder="Informa��es importantes sobre acabamentos, cores, detalhes..."
                          rows={2}
                          className="text-sm bg-blue-50 border-blue-200"
                        />
                      </div>

                      {/* Observa��o do Executor */}
                      <div>
                        <Label className="text-xs text-purple-700">Observa��o do Executor</Label>
                        <Textarea
                          value={step.executor_observation || ''}
                          onChange={(e) => {
                            setSteps(prev => prev.map(s => 
                              s.id === step.id ? { ...s, executor_observation: e.target.value } : s
                            ));
                          }}
                          onBlur={(e) => handleUpdateObservation(step.id, 'executor_observation', e.target.value)}
                          placeholder="Anota��es sobre a execu��o, dificuldades encontradas..."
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

          {/* OBSERVA��ES ESPECIAIS */}
          {(order?.execution_process || order?.quality_notes) && (
            <>
              <Separator />
              <div>
                <div className="bg-blue-50 border-l-4 border-blue-600 px-4 py-2 mb-3">
                  <h3 className="font-bold text-blue-800">OBSERVA��ES ESPECIAIS</h3>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-2">
                  {order.execution_process && (
                    <div>
                      <Label className="text-xs text-blue-700">Processo de Execu��o</Label>
                      <p className="whitespace-pre-wrap text-sm">{order.execution_process}</p>
                    </div>
                  )}
                  {order.quality_notes && (
                    <div>
                      <Label className="text-xs text-blue-700">Notas de Qualidade</Label>
                      <p className="whitespace-pre-wrap text-sm">{order.quality_notes}</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* BOT�ES */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Fechar
            </Button>
            <Button
              onClick={generateProfessionalPDF}
              className="bg-green-600 hover:bg-green-700"
            >
              <Printer className="w-4 h-4 mr-2" />
              Imprimir Ordem de Servi�o
            </Button>
          </div>
        </TabsContent>

        {/* ABA DE HIST�RICO */}
        <TabsContent value="history" className="mt-4">
          <div className="bg-muted/30 rounded-lg p-4">
            <ProductionHistoryTimeline productionOrderId={order.id} />
          </div>
        </TabsContent>
      </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}