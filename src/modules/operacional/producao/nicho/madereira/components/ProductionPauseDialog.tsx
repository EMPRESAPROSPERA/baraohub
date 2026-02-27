import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Label } from "@/core/ui/library/label";
import { Input } from "@/core/ui/library/input";
import { RadioGroup, RadioGroupItem } from "@/core/ui/library/radio-group";
import { Plus, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/core/ui/hooks/useToast";
import { TABLES } from "@/core/utils/supabase-tables";

interface ProductionPauseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason: string) => void;
  companyId: string;
}

export function ProductionPauseDialog({ 
  open, 
  onOpenChange, 
  onConfirm, 
  companyId 
}: ProductionPauseDialogProps) {
  const [pauseReasons, setPauseReasons] = useState<Array<{ id: string; reason_text: string; is_default: boolean; usage_count: number }>>([]);
  const [selectedReason, setSelectedReason] = useState<string>("");
  const [newReason, setNewReason] = useState<string>("");
  const [showNewReasonInput, setShowNewReasonInput] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open && companyId) {
      loadPauseReasons();
    }
  }, [open, companyId]);

  const loadPauseReasons = async () => {
    const { data, error } = await supabase
      .from(TABLES.PRODUCTION_PAUSE_REASONS)
      .select('*')
      .eq('hub_company_id', companyId)
      .order('is_default', { ascending: false })
      .order('usage_count', { ascending: false });

    if (error) {
      console.error('Erro ao carregar motivos de pausa:', error);
      return;
    }

    setPauseReasons(data || []);
  };

  const handleAddNewReason = async () => {
    if (!newReason.trim()) {
      toast({
        title: "Motivo obrigatório",
        description: "Digite um motivo para a pausa",
        variant: "destructive"
      });
      return;
    }

    const { data, error } = await supabase
      .from(TABLES.PRODUCTION_PAUSE_REASONS)
      .insert({
        company_id: companyId,
        reason_text: newReason.trim(),
        is_default: false
      })
      .select()
      .single();

    if (error) {
      toast({
        title: "Erro ao adicionar motivo",
        description: error.message,
        variant: "destructive"
      });
      return;
    }

    setPauseReasons(prev => [...prev, data]);
    setSelectedReason(data.reason_text);
    setNewReason("");
    setShowNewReasonInput(false);

    toast({
      title: "Motivo adicionado",
      description: "O novo motivo foi salvo para uso futuro"
    });
  };

  const handleConfirm = async () => {
    if (!selectedReason) {
      toast({
        title: "Selecione um motivo",
        description: "É necessário selecionar o motivo da pausa",
        variant: "destructive"
      });
      return;
    }

    // Incrementar contador de uso
    const reason = pauseReasons.find(r => r.reason_text === selectedReason);
    if (reason) {
      await supabase
        .from(TABLES.PRODUCTION_PAUSE_REASONS)
        .update({ usage_count: (reason.usage_count || 0) + 1 })
        .eq('id', reason.id);
    }

    onConfirm(selectedReason);
    setSelectedReason("");
    setShowNewReasonInput(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            ⏸️ Motivo da Pausa
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Selecione o motivo da pausa:</Label>
            <RadioGroup value={selectedReason} onValueChange={setSelectedReason} className="mt-3 space-y-2">
              {pauseReasons.map((reason) => (
                <div key={reason.id} className="flex items-center space-x-2 p-2 rounded hover:bg-accent">
                  <RadioGroupItem value={reason.reason_text} id={reason.id} />
                  <Label htmlFor={reason.id} className="cursor-pointer flex-1">
                    {reason.reason_text}
                    {reason.is_default && (
                      <span className="ml-2 text-xs text-muted-foreground">(Padrão)</span>
                    )}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Adicionar novo motivo */}
          {showNewReasonInput ? (
            <div className="space-y-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <Label>Novo motivo:</Label>
              <Input
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
                placeholder="Digite o motivo da pausa"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleAddNewReason();
                  }
                }}
              />
              <div className="flex gap-2 justify-end">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => {
                    setShowNewReasonInput(false);
                    setNewReason("");
                  }}
                >
                  Cancelar
                </Button>
                <Button 
                  size="sm" 
                  onClick={handleAddNewReason}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Save className="w-3 h-3 mr-1" />
                  Salvar Motivo
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowNewReasonInput(true)}
              className="w-full border-dashed border-blue-300 text-blue-700 hover:bg-blue-50"
            >
              <Plus className="w-4 h-4 mr-2" />
              Adicionar novo motivo
            </Button>
          )}

          {/* Botões de ação */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button onClick={handleConfirm} disabled={!selectedReason}>
              Confirmar Pausa
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}