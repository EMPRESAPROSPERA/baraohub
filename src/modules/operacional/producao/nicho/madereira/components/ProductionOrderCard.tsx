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
  Eye, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Package, 
  Loader2, 
  Trash2, 
  Play, 
  Pause, 
  StopCircle,
  History
} from "lucide-react";
import { WorkOrderDialog } from "./WorkOrderDialog";
import { ProductionPauseDialog } from "./ProductionPauseDialog";
import { ProductionHistoryTimeline } from "./ProductionHistoryTimeline";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/core/ui/hooks/useToast";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/core/ui/library/collapsible";
import { DofIntegrationBadge } from "@/modules/operacional/estoque/nicho/madereira/components/dof/DofIntegrationBadge";

interface ProductionOrderCardProps {
  order: any;
  onStatusUpdate: (orderId: string, status: string, notes?: string) => void;
  onQualityAction: (orderId: string, action: 'approve' | 'reject', notes: string) => void;
  onDelete: (orderId: string) => void;
  onRefresh?: () => void;
  isPending?: boolean;
  isDeleting?: boolean;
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

  // Controle de produção com timestamps
  const handleStartProduction = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    const { error } = await supabase
      .from('mod_producao_ordens')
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
      .from('production_pauses')
      .insert({
        production_order_id: order.id,
        company_id: order.company_id,
        pause_reason: reason,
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
      .from('mod_producao_ordens')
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
      .from('production_pauses')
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
        .from('production_pauses')
        .update({
          resumed_at: resumedAt.toISOString(),
          pause_duration_minutes: durationMinutes
        })
        .eq('id', lastPause.id);

      // Atualizar tempo total de pausa na ordem
      const { error } = await supabase
        .from('mod_producao_ordens')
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
      .from('mod_producao_ordens')
      .update({
        status: 'finalizado',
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
      description: "A ordem de produção foi concluída"
    });

    onRefresh?.();
  };

  // Determinar estado da produção
  const isProductionNotStarted = !order.production_started_at;
  const isProductionPaused = order.production_paused_at && !order.production_finished_at;
  const isProductionActive = order.production_started_at && !order.production_paused_at && !order.production_finished_at;
  const isProductionFinished = order.production_finished_at;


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
                {order.dof_lote_id && (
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
                <div className="flex flex-col gap-2">
                  {isProductionNotStarted && (
                    <Button 
                      size="sm" 
                      onClick={handleStartProduction} 
                      disabled={isPending}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Play className="h-4 w-4 mr-2" />
                      Iniciar Preparação
                    </Button>
                  )}
                  
                  {isProductionActive && (
                    <Button 
                      size="sm" 
                      onClick={() => setShowPauseDialog(true)}
                      disabled={isPending}
                      variant="outline"
                      className="border-orange-500 text-orange-700 hover:bg-orange-50"
                    >
                      <Pause className="h-4 w-4 mr-2" />
                      Pausar
                    </Button>
                  )}

                  {isProductionPaused && (
                    <Button 
                      size="sm" 
                      onClick={handleResumeProduction}
                      disabled={isPending}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <Play className="h-4 w-4 mr-2" />
                      Retomar
                    </Button>
                  )}

                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      onClick={() => handleStatusChange('produzindo')} 
                      disabled={isPending || !isProductionNotStarted}
                    >
                      Produzir
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleStatusChange('issue')}>
                      <AlertTriangle className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
              
              {order.status === 'produzindo' && (
                <div className="flex flex-col gap-2">
                  {isProductionActive && (
                    <Button 
                      size="sm" 
                      onClick={() => setShowPauseDialog(true)}
                      disabled={isPending}
                      variant="outline"
                      className="border-orange-500 text-orange-700 hover:bg-orange-50"
                    >
                      <Pause className="h-4 w-4 mr-2" />
                      Pausar
                    </Button>
                  )}

                  {isProductionPaused && (
                    <Button 
                      size="sm" 
                      onClick={handleResumeProduction}
                      disabled={isPending}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <Play className="h-4 w-4 mr-2" />
                      Retomar
                    </Button>
                  )}

                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      onClick={handleFinishProduction} 
                      disabled={isPending || isProductionPaused}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <StopCircle className="h-4 w-4 mr-2" />
                      Finalizar
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleStatusChange('issue')}>
                      <AlertTriangle className="h-4 w-4" />
                    </Button>
                  </div>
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

        {/* Histórico Compacto - Expansível */}
        <Collapsible open={showHistory} onOpenChange={setShowHistory}>
          <CardContent className="pt-0">
            <CollapsibleTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                className="w-full flex items-center justify-between text-muted-foreground hover:text-foreground"
              >
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4" />
                  <span className="text-xs">Histórico de Ações</span>
                </div>
                <span className="text-xs">
                  {showHistory ? '▼' : '▶'}
                </span>
              </Button>
            </CollapsibleTrigger>
            
            <CollapsibleContent className="mt-2">
              <div className="bg-muted/30 rounded-lg p-3">
                <ProductionHistoryTimeline 
                  productionOrderId={order.id} 
                  compact={true}
                />
              </div>
            </CollapsibleContent>
          </CardContent>
        </Collapsible>
      </Card>

      {/* Dialog de Ordem de Serviço Profissional */}
      <WorkOrderDialog 
        order={order}
        open={viewDetails}
        onOpenChange={setViewDetails}
      />

      {/* Dialog de Pausa de Produção */}
      <ProductionPauseDialog
        open={showPauseDialog}
        onOpenChange={setShowPauseDialog}
        onConfirm={handlePauseProduction}
        companyId={order.company_id}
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
