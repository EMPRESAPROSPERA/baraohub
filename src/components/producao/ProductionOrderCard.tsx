import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Eye, AlertTriangle, CheckCircle2, Clock, Package, Loader2, Trash2 } from "lucide-react";
import { WorkOrderDialog } from "./WorkOrderDialog";

interface ProductionOrderCardProps {
  order: any;
  onStatusUpdate: (orderId: string, status: string, notes?: string) => void;
  onQualityAction: (orderId: string, action: 'approve' | 'reject', notes: string) => void;
  onDelete: (orderId: string) => void;
  isPending?: boolean;
  isDeleting?: boolean;
}

export function ProductionOrderCard({ order, onStatusUpdate, onQualityAction, onDelete, isPending, isDeleting }: ProductionOrderCardProps) {
  const [viewDetails, setViewDetails] = useState(false);
  const [issueNotes, setIssueNotes] = useState("");
  const [showIssueDialog, setShowIssueDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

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
                  <Eye className="h-4 w-4 mr-2" />
                  Ver Ordem de Serviço
                </Button>
                <Button 
                  size="sm" 
                  variant="destructive" 
                  onClick={() => setShowDeleteDialog(true)}
                  disabled={isDeleting}
                >
                  <Trash2 className="h-4 w-4" />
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

      {/* Dialog de Ordem de Serviço Profissional */}
      <WorkOrderDialog 
        order={order}
        open={viewDetails}
        onOpenChange={setViewDetails}
      />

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

      {/* Dialog de Confirmação de Exclusão */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir a ordem de produção de <strong>{order.product_name}</strong>?
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onDelete(order.id);
                setShowDeleteDialog(false);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
