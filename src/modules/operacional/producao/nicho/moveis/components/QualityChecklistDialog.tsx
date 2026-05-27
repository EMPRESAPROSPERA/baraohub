import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Checkbox } from "@/core/ui/library/checkbox";
import { ShieldCheck, AlertTriangle, XCircle, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { MoveisProductionOrder } from "../hooks/useMoveisProductionOrders";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  order: MoveisProductionOrder;
  onRefresh: () => void;
}

export function QualityChecklistDialog({ open, onOpenChange, order, onRefresh }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checklist, setChecklist] = useState({
    finish: false,
    measurements: false,
    noDamage: false,
    accessories: false,
  });
  const [notes, setNotes] = useState("");
  const [issues, setIssues] = useState("");

  const allChecked = Object.values(checklist).every(v => v);

  const handleAction = async (action: 'approve' | 'reject' | 'revision') => {
    setIsSubmitting(true);
    try {
      let result;
      
      if (action === 'approve') {
        result = await supabase.rpc("approve_moveis_quality", {
          p_order_id: order.id,
          p_responsible_name: "Operador", // Idealmente pegar nome do usuário logado
          p_checklist: checklist,
          p_note: notes
        });
      } else if (action === 'revision') {
        result = await supabase.rpc("reject_moveis_quality", {
          p_order_id: order.id,
          p_responsible_name: "Operador",
          p_reason: issues || notes
        });
      } else {
        // Para 'reject' (cancelamento total), chamamos a função de cancelamento da OS
        result = await supabase.rpc("cancel_moveis_production_order", {
          p_order_id: order.id,
          p_reason: issues || notes || "Reprovado na qualidade"
        });
      }

      if (result.error) throw result.error;

      const res = result.data as any;
      if (res?.success === false) {
        toast.error("Erro no processamento", {
          description: res.error ?? res.message ?? "Falha ao aprovar qualidade."
        });
        return;
      }

      toast.success(
        action === 'approve' 
          ? "Qualidade aprovada! OS liberada para logística." 
          : action === 'revision' 
          ? "Solicitada revisão. OS retornou para produção." 
          : "OS cancelada."
      );
      
      onRefresh();
      onOpenChange(false);
    } catch (error: any) {
      toast.error("Erro ao processar qualidade", { description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-600" />
            Checklist de Qualidade
          </DialogTitle>
          <DialogDescription>
            Realize a conferência técnica antes de liberar para entrega.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="finish" 
                checked={checklist.finish} 
                onCheckedChange={(checked) => setChecklist(p => ({ ...p, finish: !!checked }))}
              />
              <Label htmlFor="finish" className="text-sm font-medium leading-none cursor-pointer">
                Acabamento verificado (Pintura/Lixa/Verniz)
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="measurements" 
                checked={checklist.measurements} 
                onCheckedChange={(checked) => setChecklist(p => ({ ...p, measurements: !!checked }))}
              />
              <Label htmlFor="measurements" className="text-sm font-medium leading-none cursor-pointer">
                Medidas conferem com o projeto
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="noDamage" 
                checked={checklist.noDamage} 
                onCheckedChange={(checked) => setChecklist(p => ({ ...p, noDamage: !!checked }))}
              />
              <Label htmlFor="noDamage" className="text-sm font-medium leading-none cursor-pointer">
                Sem avarias ou riscos aparentes
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="accessories" 
                checked={checklist.accessories} 
                onCheckedChange={(checked) => setChecklist(p => ({ ...p, accessories: !!checked }))}
              />
              <Label htmlFor="accessories" className="text-sm font-medium leading-none cursor-pointer">
                Acessórios e ferragens completos
              </Label>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Observações Gerais</Label>
            <Textarea 
              id="notes" 
              placeholder="Notas da inspeção..." 
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[80px]"
            />
          </div>

          {!allChecked && (
            <div className="space-y-2">
              <Label htmlFor="issues" className="text-destructive font-semibold">Problemas Identificados *</Label>
              <Textarea 
                id="issues" 
                placeholder="Descreva o que não está conforme..." 
                value={issues}
                onChange={(e) => setIssues(e.target.value)}
                className="min-h-[80px] border-destructive"
              />
            </div>
          )}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <div className="flex gap-2 w-full">
            <Button 
              variant="outline" 
              className="flex-1 border-amber-600 text-amber-700 hover:bg-amber-50"
              onClick={() => handleAction('revision')}
              disabled={isSubmitting}
            >
              <AlertTriangle className="h-4 w-4 mr-2" />
              Revisão
            </Button>
            <Button 
              variant="destructive" 
              className="flex-1"
              onClick={() => handleAction('reject')}
              disabled={isSubmitting}
            >
              <XCircle className="h-4 w-4 mr-2" />
              Reprovar
            </Button>
          </div>
          <Button 
            className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white"
            onClick={() => handleAction('approve')}
            disabled={!allChecked || isSubmitting}
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ShieldCheck className="h-4 w-4 mr-2" />}
            Aprovar e Finalizar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
