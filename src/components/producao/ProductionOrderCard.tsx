import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Eye, Edit2, Printer, AlertTriangle, CheckCircle2, Clock, Package, Loader2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface ProductionOrderCardProps {
  order: any;
  onStatusUpdate: (orderId: string, status: string, notes?: string) => void;
  onQualityAction: (orderId: string, action: 'approve' | 'reject', notes: string) => void;
  isPending?: boolean;
}

export function ProductionOrderCard({ order, onStatusUpdate, onQualityAction, isPending }: ProductionOrderCardProps) {
  const [viewDetails, setViewDetails] = useState(false);
  const [issueNotes, setIssueNotes] = useState("");
  const [showIssueDialog, setShowIssueDialog] = useState(false);

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { label: string; variant: any; icon: any; color: string }> = {
      aguardando: { label: "Aguardando", variant: "secondary", icon: Clock, color: "text-muted-foreground" },
      pending: { label: "Aguardando", variant: "secondary", icon: Clock, color: "text-muted-foreground" },
      separacao: { label: "Separação", variant: "outline", icon: Package, color: "text-blue-600" },
      produzindo: { label: "Produzindo", variant: "default", icon: Loader2, color: "text-orange-600" },
      finalizado: { label: "Finalizado", variant: "default", icon: CheckCircle2, color: "text-green-600" },
      quality_check: { label: "Controle Qualidade", variant: "outline", icon: AlertTriangle, color: "text-amber-600" },
    };
    return configs[status] || configs.aguardando;
  };

  const statusConfig = getStatusConfig(order.status);
  const StatusIcon = statusConfig.icon;

  const handleStatusChange = (newStatus: string) => {
    if (newStatus === 'issue') {
      setShowIssueDialog(true);
    } else {
      onStatusUpdate(order.id, newStatus);
    }
  };

  const handleReportIssue = () => {
    if (issueNotes.trim()) {
      onStatusUpdate(order.id, order.status, issueNotes);
      setIssueNotes("");
      setShowIssueDialog(false);
    }
  };

  const generatePDF = () => {
    const doc = new jsPDF();
    
    // Determinar cores baseado na empresa
    const isBaraoDasMadeiras = order.company_id === 'ca5a72d0-55af-4367-bb99-255b2c43c580'; // ID do Barão das Madeiras
    const primaryColor: [number, number, number] = isBaraoDasMadeiras ? [34, 139, 34] : [41, 128, 185]; // Verde para madeiras, azul para móveis
    const secondaryColor: [number, number, number] = isBaraoDasMadeiras ? [46, 125, 50] : [52, 152, 219];
    
    // Cabeçalho colorido
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, 210, 30, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.text('ORDEM DE PRODUÇÃO', 105, 18, { align: 'center' });
    
    // Reset cor do texto
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.text(`OP Nº: ${order.id.slice(0, 8).toUpperCase()}`, 20, 40);
    doc.text(`Status: ${statusConfig.label}`, 20, 47);
    doc.text(`Data: ${new Date(order.created_at).toLocaleDateString('pt-BR')}`, 20, 54);

    // Produto
    doc.setFillColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.rect(15, 62, 180, 8, 'F');
    doc.text('PRODUTO', 20, 68);
    
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(11);
    doc.text(`Nome: ${order.product_name}`, 20, 78);
    doc.text(`Quantidade: ${order.quantity} unidades`, 20, 85);

    if (order.expected_finish_date) {
      doc.text(`Previsão de Término: ${new Date(order.expected_finish_date).toLocaleDateString('pt-BR')}`, 20, 92);
    }

    // Processo de Execução
    if (order.execution_process) {
      let yPos = 105;
      doc.setFillColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.rect(15, yPos, 180, 8, 'F');
      doc.text('PROCESSO DE EXECUÇÃO', 20, yPos + 6);
      
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(10);
      const splitProcess = doc.splitTextToSize(order.execution_process, 170);
      doc.text(splitProcess, 20, yPos + 15);
      yPos += 15 + (splitProcess.length * 5);
    }

    // Observações
    if (order.quality_notes) {
      let yPos = order.execution_process ? 160 : 105;
      doc.setFillColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.rect(15, yPos, 180, 8, 'F');
      doc.text('OBSERVAÇÕES', 20, yPos + 6);
      
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(10);
      const splitNotes = doc.splitTextToSize(order.quality_notes, 170);
      doc.text(splitNotes, 20, yPos + 15);
    }

    // Rodapé
    doc.setFontSize(8);
    doc.setTextColor(128, 128, 128);
    doc.text('Documento gerado automaticamente pelo sistema de gestão', 105, 285, { align: 'center' });

    doc.save(`ordem-producao-${order.id.slice(0, 8)}.pdf`);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <CardTitle className="flex items-center gap-2 mb-2">
                <StatusIcon className={`h-5 w-5 ${statusConfig.color} ${order.status === 'produzindo' ? 'animate-spin' : ''}`} />
                {order.product_name}
                <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>
              </CardTitle>
              <div className="text-sm text-muted-foreground space-y-1">
                <p>Quantidade: {order.quantity} unidades</p>
                {order.expected_finish_date && (
                  <p>Previsão: {new Date(order.expected_finish_date).toLocaleDateString('pt-BR')}</p>
                )}
                {order.issue_notes && (
                  <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <span className="text-amber-800 text-xs">{order.issue_notes}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setViewDetails(true)}>
                  <Eye className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="outline" onClick={generatePDF}>
                  <Printer className="h-4 w-4" />
                </Button>
              </div>

              {/* Controles de Status */}
              {(order.status === 'aguardando' || order.status === 'pending') && (
                <Button size="sm" onClick={() => handleStatusChange('separacao')} disabled={isPending}>
                  Iniciar Separação
                </Button>
              )}
              {order.status === 'separacao' && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleStatusChange('produzindo')} disabled={isPending}>
                    Produzir
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleStatusChange('issue')}>
                    <AlertTriangle className="h-4 w-4" />
                  </Button>
                </div>
              )}
              {order.status === 'produzindo' && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleStatusChange('finalizado')} disabled={isPending}>
                    Finalizar
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleStatusChange('issue')}>
                    <AlertTriangle className="h-4 w-4" />
                  </Button>
                </div>
              )}
              {order.status === 'finalizado' && (
                <Button size="sm" onClick={() => handleStatusChange('quality_check')} disabled={isPending}>
                  Enviar para Qualidade
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Dialog de Visualização */}
      <Dialog open={viewDetails} onOpenChange={setViewDetails}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Ordem de Produção</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-muted-foreground">Produto</Label>
                <p className="font-medium">{order.product_name}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Quantidade</Label>
                <p className="font-medium">{order.quantity} unidades</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Status</Label>
                <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>
              </div>
              <div>
                <Label className="text-muted-foreground">Criado em</Label>
                <p>{new Date(order.created_at).toLocaleDateString('pt-BR')}</p>
              </div>
              {order.expected_finish_date && (
                <div>
                  <Label className="text-muted-foreground">Previsão de Término</Label>
                  <p>{new Date(order.expected_finish_date).toLocaleDateString('pt-BR')}</p>
                </div>
              )}
              {order.assigned_operator && (
                <div>
                  <Label className="text-muted-foreground">Operador</Label>
                  <p>{order.assigned_operator}</p>
                </div>
              )}
            </div>

            {order.execution_process && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <Label className="text-blue-800 font-semibold">Processo de Execução</Label>
                <p className="mt-1 text-sm whitespace-pre-wrap">{order.execution_process}</p>
              </div>
            )}

            {order.quality_notes && (
              <div className="p-3 bg-muted rounded-lg">
                <Label className="text-muted-foreground">Observações de Qualidade</Label>
                <p className="mt-1">{order.quality_notes}</p>
              </div>
            )}

            {order.issue_notes && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <Label className="text-amber-800">Intercorrências Relatadas</Label>
                <p className="mt-1 text-amber-900">{order.issue_notes}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog para Relatar Intercorrência */}
      <Dialog open={showIssueDialog} onOpenChange={setShowIssueDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              Relatar Intercorrência
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Descreva o problema</Label>
              <Textarea
                value={issueNotes}
                onChange={(e) => setIssueNotes(e.target.value)}
                placeholder="Ex: Falta de matéria prima, problema com equipamento, etc."
                rows={4}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowIssueDialog(false)}>
                Cancelar
              </Button>
              <Button onClick={handleReportIssue} disabled={!issueNotes.trim()}>
                Relatar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
