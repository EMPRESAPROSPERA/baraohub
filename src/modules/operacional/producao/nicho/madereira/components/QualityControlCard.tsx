import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { AlertTriangle, CheckCircle, Eye, X } from "lucide-react";
import { WorkOrderDialog } from "./WorkOrderDialog";
import { DofIntegrationBadge } from "@/modules/operacional/estoque/nicho/madereira/components/dof/DofIntegrationBadge";

interface QualityControlCardProps {
  productionOrder: unknown;
  qualityCheck?: unknown;
  onApprove: (notes: string, prodOrder?: any) => void;
  onReject: (notes: string, issues: string) => void;
  onRevision: (notes: string, issues: string) => void;
  isPending?: boolean;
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
    const material = snapshot.material || snapshot.species;
    const bitola = snapshot.bitola || snapshot.medida || snapshot.caliber || snapshot.measurement;
    const comprimento = snapshot.comprimento || snapshot.length;
    const unit = snapshot.unit;
    const dofNumber = snapshot.dof_number;
    const dofColor = snapshot.dof_color_tag || snapshot.dof_color;
    const dofRequired = snapshot.dof_required;

    if (productSku) lines.push(`SKU: ${productSku}`);
    if (material) lines.push(`Material: ${material}`);
    if (bitola) lines.push(`Bitola: ${bitola}`);
    if (comprimento) lines.push(`Comprimento: ${comprimento}`);
    if (unit) lines.push(`Unidade: ${unit}`);
    if (dofNumber) lines.push(`DOF: ${dofNumber}${dofColor ? ` (${dofColor})` : ''}`);
    if (typeof dofRequired === 'boolean') lines.push(dofRequired ? 'Controle DOF requerido' : 'Sem controle DOF');
    lines.push('Snapshot operacional preservado');
    return lines;
  } catch {
    lines.push('Snapshot operacional preservado');
    return lines;
  }
}

export function QualityControlCard({ productionOrder, qualityCheck, onApprove, onReject, onRevision, isPending }: QualityControlCardProps) {
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showRevisionDialog, setShowRevisionDialog] = useState(false);
  const [showWorkOrder, setShowWorkOrder] = useState(false);
  const [notes, setNotes] = useState("");
  const [issues, setIssues] = useState("");
  const formattedIssueNotes = formatIssueNotes(productionOrder.issue_notes);

  const handleApprove = () => {
    onApprove(notes, productionOrder);
    setNotes("");
    setShowApproveDialog(false);
  };

  const handleReject = () => {
    onReject(notes, issues);
    setNotes("");
    setIssues("");
    setShowRejectDialog(false);
  };

  const handleRevision = () => {
    onRevision(notes, issues);
    setNotes("");
    setIssues("");
    setShowRevisionDialog(false);
  };

  return (
    <>
      <Card className="border-amber-200 bg-amber-50/50">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                {productionOrder.product_name}
                <Badge variant="outline" className="border-amber-600 text-amber-700">
                  Aguardando Controle
                </Badge>
                {(productionOrder.dof_lote_id || productionOrder.dof_number) && (
                  <DofIntegrationBadge 
                    lote={{ 
                      dof_number: productionOrder.dof_number, 
                      color_tag: productionOrder.dof_color_tag 
                    }} 
                  />
                )}
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Quantidade: {productionOrder.quantity} unidades
              </p>
              {formattedIssueNotes.length > 0 && (
                <div className="mt-2 text-xs text-amber-800 space-y-0.5">
                  {formattedIssueNotes.map((note) => (
                    <div key={note}>{note}</div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => setShowWorkOrder(true)}
              >
                <Eye className="h-4 w-4 mr-2" />
                Ver Ordem de Serviço
              </Button>
              <Button 
                size="sm" 
                variant="default"
                className="bg-green-600 hover:bg-green-700"
                onClick={() => setShowApproveDialog(true)}
                disabled={isPending}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Aprovar
              </Button>
              <Button 
                size="sm" 
                variant="outline"
                className="border-amber-600 text-amber-700 hover:bg-amber-50"
                onClick={() => setShowRevisionDialog(true)}
                disabled={isPending}
              >
                <AlertTriangle className="h-4 w-4 mr-2" />
                Revisão
              </Button>
              <Button 
                size="sm" 
                variant="destructive"
                onClick={() => setShowRejectDialog(true)}
                disabled={isPending}
              >
                <X className="h-4 w-4 mr-2" />
                Refugar
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Ordem de Serviço */}
      <WorkOrderDialog 
        order={productionOrder}
        open={showWorkOrder}
        onOpenChange={setShowWorkOrder}
      />

      {/* Dialog de Aprovação */}
      <Dialog open={showApproveDialog} onOpenChange={setShowApproveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-700">
              <CheckCircle className="h-5 w-5" />
              Aprovar Produto
            </DialogTitle>
            <DialogDescription>
              ✅ Ao aprovar, o produto será <strong>enviado automaticamente para a logística</strong> para agendamento de carregamento e entrega.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Notas da Inspeção (opcional)</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Produto conforme especificações, pronto para entrega..."
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowApproveDialog(false)}>
                Cancelar
              </Button>
              <Button 
                onClick={handleApprove} 
                disabled={isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                ✅ Aprovar e Enviar para Logística
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de Revisão */}
      <Dialog open={showRevisionDialog} onOpenChange={setShowRevisionDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
              Solicitar Revisão
            </DialogTitle>
            <DialogDescription>
              ⚠️ O produto retornará para a produção para ajustes.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Pontos para Revisão *</Label>
              <Textarea
                value={issues}
                onChange={(e) => setIssues(e.target.value)}
                placeholder="Descreva os pontos que precisam ser revisados..."
                rows={3}
              />
            </div>
            <div>
              <Label>Notas Adicionais</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Orientações para a equipe de produção..."
                rows={2}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowRevisionDialog(false)}>
                Cancelar
              </Button>
              <Button 
                className="bg-amber-600 hover:bg-amber-700"
                onClick={handleRevision} 
                disabled={!issues.trim() || isPending}
              >
                Enviar para Revisão
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de Reprovação/Refugar */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-700">
              <X className="h-5 w-5" />
              Refugar Produto
            </DialogTitle>
            <DialogDescription>
              ❌ O produto retornará para a produção com os problemas identificados.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Problemas Encontrados *</Label>
              <Textarea
                value={issues}
                onChange={(e) => setIssues(e.target.value)}
                placeholder="Descreva os problemas de qualidade encontrados..."
                rows={3}
              />
            </div>
            <div>
              <Label>Notas Adicionais</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Observações adicionais..."
                rows={2}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowRejectDialog(false)}>
                Cancelar
              </Button>
              <Button 
                variant="destructive" 
                onClick={handleReject} 
                disabled={!issues.trim() || isPending}
              >
                Confirmar Refugo
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
