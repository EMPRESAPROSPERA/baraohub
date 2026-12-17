import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, LogOut, XCircle } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { FaceCamera, type FaceCapture } from "../components/ponto/FaceCamera";
import { getLocation, type GeoPoint } from "../components/ponto/faceEngine";
import { sendPunch, type PunchResult } from "../components/ponto/usePunch";
import { brazilDateTime, isMoveisCompany } from "../utils/punchRules";

const MAX_ATTEMPTS = 3;

/** Tela cheia do tablet fixo: o funcionário olha para a câmera e o ponto é registrado. */
export default function PontoQuiosque() {
  const navigate = useNavigate();
  const companyScope = useCompanyScope();
  const companyId = companyScope.data.companyId;
  const blocked = isMoveisCompany(companyScope.data.companyCode);

  const [clock, setClock] = useState(() => brazilDateTime(new Date()).time);
  const [resetSignal, setResetSignal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PunchResult | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [exitOpen, setExitOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [exitError, setExitError] = useState("");
  const locationRef = useRef<GeoPoint | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const interval = setInterval(() => setClock(brazilDateTime(new Date()).time), 1000);
    void getLocation().then((point) => { locationRef.current = point; });
    return () => { clearInterval(interval); clearTimeout(timerRef.current); };
  }, []);

  const rearm = useCallback((delay: number, clearAttempts: boolean) => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setResult(null);
      if (clearAttempts) setAttempts(0);
      setResetSignal((n) => n + 1);
    }, delay);
  }, []);

  const handleCapture = async (capture: FaceCapture) => {
    if (!companyId) return;
    setBusy(true);
    const response = await sendPunch("kiosk", companyId, capture, locationRef.current);
    setBusy(false);
    if (response.success) {
      setResult(response);
      rearm(4000, true);
      return;
    }
    if (response.reason === "no_match") {
      const next = attempts + 1;
      setAttempts(next);
      if (next >= MAX_ATTEMPTS) {
        setResult({ success: false, error: "Rosto não reconhecido após 3 tentativas. Procure o gestor." });
        rearm(6000, true);
      } else {
        setResult({ success: false, error: `Rosto não reconhecido. Tentativa ${next} de ${MAX_ATTEMPTS}.` });
        rearm(2500, false);
      }
      return;
    }
    setResult(response);
    rearm(4500, true);
  };

  const confirmExit = async () => {
    setExitError("");
    const { data } = await supabase.auth.getUser();
    const email = data.user?.email;
    if (!email) return setExitError("Sessão expirada. Entre novamente.");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return setExitError("Senha incorreta.");
    navigate("/rh");
  };

  if (blocked) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center">
        <p className="text-lg font-semibold">Ponto facial disponível apenas para o Barão das Madeiras.</p>
        <Button onClick={() => navigate("/rh")}>Voltar</Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex items-center justify-between bg-primary px-6 py-4 text-primary-foreground">
        <div>
          <p className="text-sm opacity-80">Barão das Madeiras</p>
          <h1 className="text-2xl font-bold">Ponto</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-3xl font-bold tabular-nums">{clock}</span>
          <Button variant="secondary" size="sm" onClick={() => { setPassword(""); setExitError(""); setExitOpen(true); }}>
            <LogOut className="mr-2 h-4 w-4" /> Sair
          </Button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-6 p-6">
        <FaceCamera onCapture={handleCapture} requireBlink resetSignal={resetSignal} paused={busy || exitOpen} className="w-full" />

        <div className="min-h-[7rem] w-full">
          {busy && <p className="text-center text-lg font-medium text-muted-foreground">Identificando...</p>}
          {!busy && result?.success && (
            <div className="flex items-center gap-4 rounded-2xl border-2 border-primary bg-primary/10 p-5">
              <CheckCircle2 className="h-12 w-12 shrink-0 text-primary" />
              <div>
                <p className="text-2xl font-bold">{result.employeeName}</p>
                <p className="text-lg">{result.punchLabel} registrada às {result.time?.slice(0, 5)}</p>
              </div>
            </div>
          )}
          {!busy && result && !result.success && (
            <div className="flex items-center gap-4 rounded-2xl border-2 border-destructive bg-destructive/10 p-5">
              <XCircle className="h-12 w-12 shrink-0 text-destructive" />
              <div>
                {result.employeeName && <p className="text-xl font-bold">{result.employeeName}</p>}
                <p className="text-lg">{result.error}</p>
              </div>
            </div>
          )}
          {!busy && !result && (
            <p className="text-center text-lg text-muted-foreground">Olhe para a câmera e pisque para registrar o ponto.</p>
          )}
        </div>
      </main>

      <Dialog open={exitOpen} onOpenChange={setExitOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Sair da tela de ponto</DialogTitle>
            <DialogDescription>Digite a senha do gestor que abriu esta tela.</DialogDescription>
          </DialogHeader>
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Senha" autoFocus
            onKeyDown={(e) => { if (e.key === "Enter") void confirmExit(); }} />
          {exitError && <p className="text-sm text-destructive">{exitError}</p>}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setExitOpen(false)}>Cancelar</Button>
            <Button onClick={confirmExit} disabled={!password}>Sair</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
