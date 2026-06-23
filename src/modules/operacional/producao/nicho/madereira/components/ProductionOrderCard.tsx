import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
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
import { 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Eye, 
  History, 
  Loader2, 
  Package, 
  Pause, 
  Play, 
  StopCircle,
  Trash2
} from "lucide-react";
import { WorkOrderDialog } from "./WorkOrderDialog";
import { ProductionPauseDialog } from "./ProductionPauseDialog";
import { ProductionHistoryTimeline } from "./ProductionHistoryTimeline";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/core/ui/hooks/useToast";
import { TABLES } from "@/core/utils/supabase-tables";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/core/ui/library/collapsible";
import { DofIntegrationBadge } from "@/modules/operacional/estoque/nicho/madereira/components/dof/DofIntegrationBadge";

interface ProductionOrderCardProps {
  order: unknown;
  onStatusUpdate: (orderId: string, status: string, notes?: string) => void;
  onQualityAction: (orderId: string, action: 'approve' | 'reject', notes: string) => void;
  onDelete: (orderId: string) => void;
  onRefresh?: () => void;
  isPending?: boolean;
  isDeleting?: boolean;
}

function formatIssueNotes(rawNotes?: string | null): string[] {
  if (!rawNotes) return [];

  const raw = String(rawNotes).trim();
  const markerMatch = raw.match(/\[CRM_QUOTE:([^\]]+)\]\s*(.*)$/s);
  if (!markerMatch) return [raw];

  const [, quoteId, snapshotText] = markerMatch;
  const lines = [`Orçamento CRM vinculado: ${quoteId.slice(0, 8).toUpperCase()}`];

  try {
    const snapshot = JSON.parse(snapshotText);
    const productSku = snapshot.product_sku || snapshot.sku;
    const dofNumber = snapshot.dof_number;
    const dofColor = snapshot.dof_color_tag || snapshot.dof_color;
    const dofRequired = snapshot.dof_required;

    if (productSku) lines.push(`SKU: ${productSku}`);
    if (dofNumber) lines.push(`DOF: ${dofNumber}${dofColor ? ` (${dofColor})` : ''}`);
    if (typeof dofRequired === 'boolean') lines.push(dofRequired ? 'Controle DOF requerido' : 'Sem controle DOF');
    lines.push('Snapshot operacional preservado');
    return lines;
  } catch {
    lines.push('Snapshot operacional preservado');
    return lines;
  }
}

export function ProductionOrderCard({ order, onStatusUpdate, onQualityAction, onDelete, onRefresh, isPending, isDeleting }: ProductionOrderCardProps) {
  const [viewDetails, setViewDetails] = useState(false);
  const [issueNotes, setIssueNotes] = useState("");
  const [showIssueDialog, setShowIssueDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showPauseDialog, setShowPauseDialog] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const { toast } = useToast();

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { label: string; variant: unknown; icon: unknown; color: string }> = {
      aguardando: { label: "Aguardando", variant: "secondary", icon: Clock, color: "text-muted-foreground" },
      pending: { label: "Aguardando", variant: "secondary", icon: Clock, color: "text-muted-foreground" },
      separacao: { label: "Separação", variant: "outline", icon: Package, color: "text-primary" },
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

  // Controle de produção com timestamps
  const handleStartProduction = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    const { error } = await supabase
      .from(TABLES.PRODUCTION_ORDERS)
      .update({
        status: 'produzindo',
        production_started_at: new Date().toISOString()
      })
      .eq('id', order.id);

    if (error) {
      toast({
        title: "Erro ao iniciar produção",
        description: error.message,
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Produção iniciada",
      description: "O cronômetro de produção foi iniciado"
    });
    
    onRefresh?.();
  };

  const handlePauseProduction = async (reason: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    
    // Registrar pausa
    const { error: pauseError } = await supabase
      .from(TABLES.PRODUCTION_PAUSES)
      .insert({
        production_order_id: order.id,
        company_id: order.company_id,
        notes: reason, // Map reason to notes as per new schema
        paused_by: user?.id,
        paused_at: new Date().toISOString()
      });

    if (pauseError) {
      toast({
        title: "Erro ao pausar produção",
        description: pauseError.message,
        variant: "destructive"
      });
      return;
    }

    // Atualizar ordem de produção
    const { error } = await supabase
      .from(TABLES.PRODUCTION_ORDERS)
      .update({
        production_paused_at: new Date().toISOString()
      })
      .eq('id', order.id);

    if (error) {
      toast({
        title: "Erro ao pausar produção",
        description: error.message,
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Produção pausada",
      description: `Motivo: ${reason}`
    });

    setShowPauseDialog(false);
    onRefresh?.();
  };

  const handleResumeProduction = async () => {
    // Buscar última pausa não finalizada
    const { data: lastPause } = await supabase
      .from(TABLES.PRODUCTION_PAUSES)
      .select('*')
      .eq('production_order_id', order.id)
      .is('resumed_at', null)
      .order('paused_at', { ascending: false })
      .limit(1)
      .single();

    if (lastPause) {
      // Calcular duração da pausa
      const pausedAt = new Date(lastPause.paused_at);
      const resumedAt = new Date();
      const durationMinutes = Math.round((resumedAt.getTime() - pausedAt.getTime()) / 60000);

      // Atualizar registro de pausa
      await supabase
        .from(TABLES.PRODUCTION_PAUSES)
        .update({
          resumed_at: resumedAt.toISOString(),
          duration_minutes: durationMinutes
        })
        .eq('id', lastPause.id);

      // Atualizar tempo total de pausa na ordem
      const { error } = await supabase
        .from(TABLES.PRODUCTION_ORDERS)
        .update({
          production_paused_at: null,
          total_pause_time_minutes: (order.total_pause_time_minutes || 0) + durationMinutes
        })
        .eq('id', order.id);

      if (error) {
        toast({
          title: "Erro ao retomar produção",
          description: error.message,
          variant: "destructive"
        });
        return;
      }
    }

    toast({
      title: "Produção retomada",
      description: "O cronômetro de produção foi retomado"
    });

    onRefresh?.();
  };

  const handleFinishProduction = async () => {
    const { error } = await supabase
      .from(TABLES.PRODUCTION_ORDERS)
      .update({
        status: 'quality_check',
        production_finished_at: new Date().toISOString()
      })
      .eq('id', order.id);

    if (error) {
      toast({
        title: "Erro ao finalizar produção",
        description: error.message,
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Produção finalizada",
      description: "A ordem foi enviada para controle de qualidade"
    });

    onRefresh?.();
  };

  // Determinar estado da produção
  const isProductionNotStarted = !order.production_started_at;
  const isProductionPaused = order.production_paused_at && !order.production_finished_at;
  const isProductionActive = order.production_started_at && !order.production_paused_at && !order.production_finished_at;
  const isProductionFinished = order.production_finished_at;
  const formattedIssueNotes = formatIssueNotes(order.issue_notes);


  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <CardTitle className="flex items-center gap-2 mb-2">
                <StatusIcon className={`h-5 w-5 ${statusConfig.color} ${order.status === 'produzindo' ? 'animate-spin' : ''}`} />
                <div className="flex flex-col">
                  <span className="text-xs font-normal text-muted-foreground">
                    Pedido: {order.order_number || order.quote_number || 'S/N'}
                  </span>
                  <span className="text-base">
                    {order.customer_name || 'Cliente'} - {order.customer_id?.length === 36 ? 'OS - ' + order.product_name : (order.customer_name || 'Cliente') + ' - ' + order.product_name}
                  </span>
                </div>
                <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>
                {(order.dof_lote_id || order.dof_number) && (
                  <DofIntegrationBadge 
                    lote={{ 
                      dof_number: order.dof_number, 
                      color_tag: order.dof_color_tag 
                    }} 
                  />
                )}
              </CardTitle>
              <div className="text-sm text-muted-foreground space-y-1">
                <p>Quantidade: {order.quantity} unidades</p>
                {order.expected_finish_date && (
                  <p>Previsão: {new Date(order.expected_finish_date).toLocaleDateString('pt-BR')}</p>
                )}
                {formattedIssueNotes.length > 0 && (
                  <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div className="text-amber-800 text-xs space-y-0.5">
                      {formattedIssueNotes.map((note) => (
                        <div key={note}>{note}</div>
                      ))}
                    </div>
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
                  <Trash2 className="h-4 w-4 mr-2" />
                  Excluir
                </Button>
              </div>

              {/* Controles de Produção */}
              {!isProductionFinished && (
                <div className="flex gap-2 mt-2">
                  {isProductionNotStarted && (
                    <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={handleStartProduction}>
                      <Play className="h-4 w-4 mr-2" />
                      Iniciar Produção
                    </Button>
                  )}
                  
                  {isProductionActive && (
                    <>
                      <Button size="sm" variant="outline" className="border-orange-500 text-orange-500 hover:bg-orange-50" onClick={() => setShowPauseDialog(true)}>
                        <Pause className="h-4 w-4 mr-2" />
                        Pausar
                      </Button>
                      <Button size="sm" className="bg-primary hover:bg-primary/90" onClick={handleFinishProduction}>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Finalizar
                      </Button>
                    </>
                  )}

                  {isProductionPaused && (
                    <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={handleResumeProduction}>
                      <Play className="h-4 w-4 mr-2" />
                      Retomar
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </CardHeader>

        <Collapsible open={showHistory} onOpenChange={setShowHistory}>
          <div className="px-6 pb-2">
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="w-full flex items-center justify-center text-muted-foreground">
                <History className="h-4 w-4 mr-2" />
                {showHistory ? "Ocultar Histórico" : "Ver Histórico"}
              </Button>
            </CollapsibleTrigger>
          </div>
          <CollapsibleContent>
             <CardContent>
               <ProductionHistoryTimeline orderId={order.id} />
             </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>

      <WorkOrderDialog 
        open={viewDetails} 
        onOpenChange={setViewDetails}
        order={order}
      />

      <ProductionPauseDialog
        open={showPauseDialog}
        onOpenChange={setShowPauseDialog}
        onConfirm={handlePauseProduction}
        companyId={order.company_id}
      />

      <Dialog open={showIssueDialog} onOpenChange={setShowIssueDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reportar Problema</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Descrição do Problema</Label>
              <Textarea 
                value={issueNotes} 
                onChange={(e) => setIssueNotes(e.target.value)}
                placeholder="Descreva o motivo da parada ou problema..."
              />
            </div>
            <Button onClick={handleReportIssue}>Salvar</Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir ordem de produção?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. Isso excluirá permanentemente a ordem
              de produção e todos os registros associados.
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
