import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Label } from "@/core/ui/library/label";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { FaceCamera, type FaceCapture } from "./FaceCamera";

interface FaceEnrollDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: { id: string; name: string } | null;
  companyId: string;
  enrolled: boolean;
  onDone: () => void;
}

const CAPTURES_NEEDED = 3;
const STEP_HINTS = ["Olhe de frente para a câmera", "Vire o rosto levemente para um lado", "Vire o rosto levemente para o outro lado"];

export function FaceEnrollDialog({ open, onOpenChange, employee, companyId, enrolled, onDone }: FaceEnrollDialogProps) {
  const { toast } = useToast();
  const [consent, setConsent] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [captures, setCaptures] = useState<FaceCapture[]>([]);
  const [resetSignal, setResetSignal] = useState(0);
  const [saving, setSaving] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (open) {
      setConsent(false);
      setCapturing(false);
      setCaptures([]);
    }
    return () => clearTimeout(timerRef.current);
  }, [open, employee?.id]);

  const invoke = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke("rh-face-enroll", { body: { companyId, employeeId: employee?.id, ...body } });
    if (error || !data?.success) throw new Error(data?.error || "Não foi possível concluir. Tente novamente.");
  };

  const save = async (all: FaceCapture[]) => {
    setSaving(true);
    try {
      await invoke({ action: "enroll", consentAccepted: true, descriptors: all.map((c) => c.descriptor), photoBase64: all[0].photoBase64 });
      toast({ title: "Rosto cadastrado", description: `${employee?.name} já pode bater ponto pelo rosto.` });
      onDone();
      onOpenChange(false);
    } catch (error) {
      toast({ title: "Erro ao cadastrar rosto", description: (error as Error).message, variant: "destructive" });
      setCaptures([]);
      setResetSignal((n) => n + 1);
    } finally {
      setSaving(false);
    }
  };

  const handleCapture = (capture: FaceCapture) => {
    setCaptures((current) => {
      const next = [...current, capture];
      if (next.length >= CAPTURES_NEEDED) {
        void save(next);
      } else {
        timerRef.current = setTimeout(() => setResetSignal((n) => n + 1), 1500);
      }
      return next;
    });
  };

  const remove = async () => {
    setSaving(true);
    try {
      await invoke({ action: "remove" });
      toast({ title: "Cadastro de rosto removido" });
      onDone();
      onOpenChange(false);
    } catch (error) {
      toast({ title: "Erro ao remover", description: (error as Error).message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{enrolled ? "Refazer cadastro do rosto" : "Cadastrar rosto"}</DialogTitle>
          <DialogDescription>{employee?.name}</DialogDescription>
        </DialogHeader>

        {!capturing ? (
          <div className="space-y-4">
            <div className="rounded-xl border bg-muted/40 p-4 text-sm leading-relaxed text-muted-foreground">
              <p className="mb-2 font-semibold text-foreground">Termo de consentimento (LGPD)</p>
              Autorizo o Barão das Madeiras a coletar e guardar a imagem e as características do meu rosto
              exclusivamente para registrar e conferir o meu ponto. Em cada batida ficam guardados a foto, o horário e a
              localização. Posso pedir a exclusão do meu cadastro de rosto ao RH a qualquer momento.
            </div>
            <div className="flex items-start gap-3">
              <Checkbox id="face-consent" checked={consent} onCheckedChange={(value) => setConsent(value === true)} />
              <Label htmlFor="face-consent" className="text-sm leading-snug">
                O funcionário leu e aceitou o termo na minha presença.
              </Label>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <FaceCamera onCapture={handleCapture} requireBlink={false} resetSignal={resetSignal} paused={saving} />
            <p className="text-center text-sm font-medium">
              {saving ? "Salvando cadastro..." : `Captura ${Math.min(captures.length + 1, CAPTURES_NEEDED)} de ${CAPTURES_NEEDED}: ${STEP_HINTS[Math.min(captures.length, CAPTURES_NEEDED - 1)]}`}
            </p>
          </div>
        )}

        <DialogFooter className="gap-2 sm:justify-between">
          {enrolled && !capturing ? (
            <Button variant="destructive" onClick={remove} disabled={saving}>Remover cadastro</Button>
          ) : <span />}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>Cancelar</Button>
            {!capturing && (
              <Button onClick={() => setCapturing(true)} disabled={!consent}>Abrir câmera</Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
