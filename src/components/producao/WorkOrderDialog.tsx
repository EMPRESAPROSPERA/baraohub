import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { 
  Factory, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar,
  Printer,
  CheckSquare,
  Package
} from "lucide-react";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { supabase } from "@/integrations/supabase/client";
 
interface WorkOrderDialogProps {
  order: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Processos padrão da madereira
const WOOD_PROCESSES = [
  { id: 'aparelhar', label: 'Aparelhar', description: 'Aplainar e esquadrejar a madeira' },
  { id: 'bitolar', label: 'Bitolar', description: 'Cortar nas medidas especificadas' },
  { id: 'lixar', label: 'Lixar', description: 'Lixamento fino e acabamento' },
  { id: 'bolear', label: 'Bolear', description: 'Arredondar bordas e cantos' },
  { id: 'furar', label: 'Furar', description: 'Fazer furos conforme projeto' },
  { id: 'entalhar', label: 'Entalhar', description: 'Criar entalhes e encaixes' },
  { id: 'vernizar', label: 'Vernizar/Pintar', description: 'Acabamento final' },
  { id: 'montar', label: 'Montar', description: 'Montagem final do produto' },
];

export function WorkOrderDialog({ order, open, onOpenChange }: WorkOrderDialogProps) {
  const [checkedProcesses, setCheckedProcesses] = useState<Record<string, boolean>>({});

  // Carregar dados do cliente sob demanda para evitar erros de relacionamento
  const [customer, setCustomer] = useState<any | null>(null);

  useEffect(() => {
    if (!open || !order) return;
    let isMounted = true;
    (async () => {
      try {
        let customerId: string | null = null;
        if (order.quote_id) {
          const { data: quote } = await supabase
            .from('quotes')
            .select('customer_id')
            .eq('id', order.quote_id)
            .maybeSingle();
          customerId = quote?.customer_id ?? null;
        }
        if (customerId) {
          const { data: cust } = await supabase
            .from('customers')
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
      aguardando: { label: "AGUARDANDO", color: "text-slate-700", bgColor: "bg-slate-100" },
      pending: { label: "AGUARDANDO", color: "text-slate-700", bgColor: "bg-slate-100" },
      separacao: { label: "EM SEPARAÇÃO", color: "text-blue-700", bgColor: "bg-blue-100" },
      produzindo: { label: "EM PRODUÇÃO", color: "text-orange-700", bgColor: "bg-orange-100" },
      finalizado: { label: "FINALIZADO", color: "text-green-700", bgColor: "bg-green-100" },
      quality_check: { label: "CONTROLE DE QUALIDADE", color: "text-amber-700", bgColor: "bg-amber-100" },
    };
    return configs[status] || configs.aguardando;
  };

  const statusConfig = getStatusConfig(order?.status);

  const generateProfessionalPDF = () => {
    const doc = new jsPDF();
    let yPos = 20;

    // CABEÇALHO PROFISSIONAL
    doc.setFillColor(34, 139, 34); // Verde madeireiro
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(28);
    doc.setFont('helvetica', 'bold');
    doc.text('ORDEM DE SERVIÇO', 105, 20, { align: 'center' });
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('MADEREIRA', 105, 30, { align: 'center' });

    // Box com número da OS
    doc.setFillColor(255, 255, 255);
    doc.rect(15, 45, 180, 12, 'F');
    doc.setTextColor(34, 139, 34);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(`OS Nº: ${order.id.slice(0, 8).toUpperCase()}`, 105, 53, { align: 'center' });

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
      doc.text(`Cliente: ${customer.name || 'Não informado'}`, 20, yPos);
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
        const addressLines = doc.splitTextToSize(`Endereço: ${customer.address}`, 170);
        doc.text(addressLines, 20, yPos);
        yPos += addressLines.length * 5;
      }
    } else {
      doc.text('Cliente: Não informado', 20, yPos);
      yPos += 5;
    }

    yPos += 5;

    // DADOS DO PRODUTO
    doc.setFillColor(46, 125, 50);
    doc.rect(15, yPos, 180, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.text('ESPECIFICAÇÕES DO PRODUTO', 20, yPos + 5.5);

    yPos += 12;
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');
    doc.text(`Produto: ${order.product_name}`, 20, yPos);
    yPos += 6;
    doc.text(`Quantidade: ${order.quantity} unidade(s)`, 20, yPos);
    yPos += 6;
    doc.text(`Data de Criação: ${new Date(order.created_at).toLocaleDateString('pt-BR')}`, 20, yPos);
    yPos += 6;
    if (order.expected_finish_date) {
      doc.text(`Prazo de Entrega: ${new Date(order.expected_finish_date).toLocaleDateString('pt-BR')}`, 20, yPos);
      yPos += 6;
    }
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(34, 139, 34);
    doc.text(`Status: ${statusConfig.label}`, 20, yPos);
    yPos += 8;

    // PROCESSO DE EXECUÇÃO
    doc.setFillColor(46, 125, 50);
    doc.rect(15, yPos, 180, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.text('PROCESSO DE EXECUÇÃO', 20, yPos + 5.5);

    yPos += 12;
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');

    // Checklist de processos
    WOOD_PROCESSES.forEach(process => {
      // Checkbox
      doc.rect(20, yPos - 3, 4, 4);
      doc.text(`${process.label} - ${process.description}`, 27, yPos);
      yPos += 6;
      
      if (yPos > 270) { // Nova página se necessário
        doc.addPage();
        yPos = 20;
      }
    });

    yPos += 5;

    // OBSERVAÇÕES ESPECIAIS
    if (order.execution_process || order.quality_notes) {
      doc.setFillColor(46, 125, 50);
      doc.rect(15, yPos, 180, 8, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.text('OBSERVAÇÕES ESPECIAIS', 20, yPos + 5.5);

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
    doc.text('Responsável pela Produção', 55, yPos + 5, { align: 'center' });
    doc.text('Cliente / Recebedor', 155, yPos + 5, { align: 'center' });

    // RODAPÉ
    doc.setFontSize(8);
    doc.setTextColor(128, 128, 128);
    doc.text(`Emitido em: ${new Date().toLocaleString('pt-BR')}`, 105, 285, { align: 'center' });
    doc.text('Documento gerado automaticamente pelo Sistema de Gestão', 105, 290, { align: 'center' });

    doc.save(`ordem-servico-${order.id.slice(0, 8)}.pdf`);
  };

  const handleProcessToggle = (processId: string) => {
    setCheckedProcesses(prev => ({
      ...prev,
      [processId]: !prev[processId]
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* CABEÇALHO */}
        <DialogHeader className="bg-gradient-to-r from-green-600 to-green-700 -mx-6 -mt-6 px-6 py-6 rounded-t-lg">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-2xl font-bold text-white flex items-center gap-3">
                <Factory className="w-8 h-8" />
                ORDEM DE SERVIÇO
              </DialogTitle>
              <p className="text-green-100 mt-1">OS Nº {order?.id?.slice(0, 8).toUpperCase()}</p>
            </div>
            <Badge className={`${statusConfig.bgColor} ${statusConfig.color} text-sm px-4 py-2`}>
              {statusConfig.label}
            </Badge>
          </div>
        </DialogHeader>

        <div className="space-y-6 pt-4">
          {/* DADOS DO CLIENTE */}
          <div>
            <div className="bg-green-50 border-l-4 border-green-600 px-4 py-2 mb-3">
              <h3 className="font-bold text-green-800 flex items-center gap-2">
                <User className="w-5 h-5" />
                DADOS DO CLIENTE
              </h3>
            </div>
            
            {customer ? (
              <div className="grid grid-cols-2 gap-4 bg-white p-4 rounded-lg border">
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
                <p className="text-amber-800">⚠️ Dados do cliente não disponíveis</p>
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
            
            <div className="grid grid-cols-3 gap-4 bg-white p-4 rounded-lg border">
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
          </div>

          <Separator />

          {/* PROCESSO DE EXECUÇÃO - CHECKLIST */}
          <div>
            <div className="bg-green-50 border-l-4 border-green-600 px-4 py-2 mb-3">
              <h3 className="font-bold text-green-800 flex items-center gap-2">
                <CheckSquare className="w-5 h-5" />
                PROCESSO DE EXECUÇÃO
              </h3>
            </div>
            
            <div className="bg-white border rounded-lg p-4 space-y-3">
              {WOOD_PROCESSES.map((process) => (
                <div 
                  key={process.id}
                  className="flex items-start gap-3 p-3 hover:bg-green-50 rounded-lg transition-colors"
                >
                  <Checkbox
                    id={process.id}
                    checked={checkedProcesses[process.id] || false}
                    onCheckedChange={() => handleProcessToggle(process.id)}
                    className="mt-1"
                  />
                  <label
                    htmlFor={process.id}
                    className="flex-1 cursor-pointer"
                  >
                    <p className="font-semibold text-green-800">{process.label}</p>
                    <p className="text-sm text-muted-foreground">{process.description}</p>
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* OBSERVAÇÕES ESPECIAIS */}
          {(order?.execution_process || order?.quality_notes) && (
            <>
              <Separator />
              <div>
                <div className="bg-blue-50 border-l-4 border-blue-600 px-4 py-2 mb-3">
                  <h3 className="font-bold text-blue-800">OBSERVAÇÕES ESPECIAIS</h3>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-2">
                  {order.execution_process && (
                    <div>
                      <Label className="text-xs text-blue-700">Processo de Execução</Label>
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

          {/* BOTÃO IMPRIMIR */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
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
        </div>
      </DialogContent>
    </Dialog>
  );
}
