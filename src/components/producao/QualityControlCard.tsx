import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CheckCircle2, XCircle, AlertTriangle, Eye } from "lucide-react";

interface QualityControlCardProps {
  productionOrder: any;
  qualityCheck?: any;
  onApprove: (notes: string) => void;
  onReject: (notes: string, issues: string) => void;
  onRevision: (notes: string, issues: string) => void;
  isPending?: boolean;
}

export function QualityControlCard({ 
  productionOrder, 
  qualityCheck,
  onApprove, 
  onReject,
  onRevision,
  isPending 
}: QualityControlCardProps) {
  const [inspectionNotes, setInspectionNotes] = useState("");
  const [issuesFound, setIssuesFound] = useState("");
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showRevisionDialog, setShowRevisionDialog] = useState(false);
  const [viewDetails, setViewDetails] = useState(false);

  const handleApprove = () => {
    onApprove(inspectionNotes);
    setInspectionNotes("");
    setShowApproveDialog(false);
  };

  const handleReject = () => {
    onReject(inspectionNotes, issuesFound);
    setInspectionNotes("");
    setIssuesFound("");
    setShowRejectDialog(false);
  };

  const handleRevision = () => {
    onRevision(inspectionNotes, issuesFound);
    setInspectionNotes("");
    setIssuesFound("");
    setShowRevisionDialog(false);
  };

  const getStatusBadge = () => {
    if (!qualityCheck) return <Badge variant="secondary">Pendente</Badge>;
    
    switch (qualityCheck.status) {
      case 'approved':
        return <Badge variant="default" className="bg-green-600"><CheckCircle2 className="h-3 w-3 mr-1" />Aprovado</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Reprovado</Badge>;
      case 'revision':
        return <Badge variant="outline" className="border-orange-500 text-orange-600"><AlertTriangle className="h-3 w-3 mr-1" />Em Revisão</Badge>;
      default:
        return <Badge variant="secondary">Pendente</Badge>;
    }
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
                {getStatusBadge()}
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {productionOrder.quantity} unidades • Finalizado em:{" "}
                {new Date(productionOrder.updated_at).toLocaleDateString('pt-BR')}
              </p>
            </div>

            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setViewDetails(true)}>
                <Eye className="h-4 w-4" />
              </Button>
              
              {!qualityCheck || qualityCheck.status === 'pending' ? (
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="destructive"
                    onClick={() => setShowRejectDialog(true)}
                    disabled={isPending}
                  >
                    <XCircle className="h-4 w-4 mr-1" />
                    Reprovar
                  </Button>
                  <Button 
                    size="sm"
                    variant="outline"
                    onClick={() => setShowRevisionDialog(true)}
                    disabled={isPending}
                  >
                    <AlertTriangle className="h-4 w-4 mr-1" />
                    Revisar
                  </Button>
                  <Button 
                    size="sm"
                    onClick={() => setShowApproveDialog(true)}
                    disabled={isPending}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-1" />
                    Aprovar
                  </Button>
                </div>
              ) : null}
            </div>
          </div>
        </CardHeader>

        {qualityCheck && qualityCheck.inspection_notes && (
          <CardContent>
            <div className="p-3 bg-background rounded">
              <Label className="text-muted-foreground">Notas da Inspeção</Label>
              <p className="text-sm mt-1">{qualityCheck.inspection_notes}</p>
            </div>
          </CardContent>
        )}

        {qualityCheck && qualityCheck.issues_found && (
          <CardContent>
            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded">
              <Label className="text-destructive">Problemas Encontrados</Label>
              <p className="text-sm mt-1">{qualityCheck.issues_found}</p>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Dialog de Aprovação */}
      <Dialog open={showApproveDialog} onOpenChange={setShowApproveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-600">
              <CheckCircle2 className="h-5 w-5" />
              Aprovar Controle de Qualidade
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Notas da Inspeção (opcional)</Label>
              <Textarea
                value={inspectionNotes}
                onChange={(e) => setInspectionNotes(e.target.value)}
                placeholder="Produto conforme especificações..."
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowApproveDialog(false)}>
                Cancelar
              </Button>
              <Button onClick={handleApprove} disabled={isPending}>
                Confirmar Aprovação
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de Reprovação */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <XCircle className="h-5 w-5" />
              Reprovar Controle de Qualidade
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Problemas Encontrados *</Label>
              <Textarea
                value={issuesFound}
                onChange={(e) => setIssuesFound(e.target.value)}
                placeholder="Descreva os problemas de qualidade encontrados..."
                rows={3}
              />
            </div>
            <div>
              <Label>Notas Adicionais</Label>
              <Textarea
                value={inspectionNotes}
                onChange={(e) => setInspectionNotes(e.target.value)}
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
                disabled={!issuesFound.trim() || isPending}
              >
                Confirmar Reprovação
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de Revisão */}
      <Dialog open={showRevisionDialog} onOpenChange={setShowRevisionDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-orange-600">
              <AlertTriangle className="h-5 w-5" />
              Solicitar Revisão
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Pontos para Revisão *</Label>
              <Textarea
                value={issuesFound}
                onChange={(e) => setIssuesFound(e.target.value)}
                placeholder="Descreva os pontos que precisam ser revisados..."
                rows={3}
              />
            </div>
            <div>
              <Label>Notas Adicionais</Label>
              <Textarea
                value={inspectionNotes}
                onChange={(e) => setInspectionNotes(e.target.value)}
                placeholder="Orientações adicionais..."
                rows={2}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowRevisionDialog(false)}>
                Cancelar
              </Button>
              <Button 
                className="bg-orange-600 hover:bg-orange-700"
                onClick={handleRevision} 
                disabled={!issuesFound.trim() || isPending}
              >
                Enviar para Revisão
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de Detalhes */}
      <Dialog open={viewDetails} onOpenChange={setViewDetails}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Detalhes da Ordem</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-muted-foreground">Produto</Label>
                <p className="font-medium">{productionOrder.product_name}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Quantidade</Label>
                <p className="font-medium">{productionOrder.quantity} unidades</p>
              </div>
            </div>

            {productionOrder.execution_process && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded">
                <Label className="text-blue-800">Processo de Execução</Label>
                <p className="mt-1 text-sm whitespace-pre-wrap">{productionOrder.execution_process}</p>
              </div>
            )}

            {productionOrder.quality_notes && (
              <div className="p-3 bg-muted rounded">
                <Label className="text-muted-foreground">Requisitos de Qualidade</Label>
                <p className="mt-1 text-sm">{productionOrder.quality_notes}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
