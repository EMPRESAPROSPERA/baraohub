import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Clock, MapPin, ScanFace } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { FaceCamera, type FaceCapture } from "../components/ponto/FaceCamera";
import { getLocation, type GeoPoint } from "../components/ponto/faceEngine";
import { sendPunch } from "../components/ponto/usePunch";
import { brazilDateTime, isMoveisCompany, nextPunchType, PUNCH_LABELS, PUNCH_SEQUENCE, todayInBrazil, type PunchType } from "../utils/punchRules";

const MAX_ATTEMPTS = 3;
const fmt = (time?: string | null) => (time ? String(time).slice(0, 5) : "-");
const fmtDate = (date: string) => date.split("-").reverse().join("/");

/** Tela do funcionário: bater o ponto pelo celular e consultar as próprias batidas. */
export default function MeuPonto() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const companyScope = useCompanyScope();
  const companyId = companyScope.data.companyId;
  const blocked = isMoveisCompany(companyScope.data.companyCode);
  const today = todayInBrazil();
  const monthStart = `${today.slice(0, 7)}-01`;

  const [open, setOpen] = useState(false);
  const [location, setLocation] = useState<GeoPoint | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [message, setMessage] = useState("");

  const { data: me, isLoading } = useQuery({
    queryKey: ["meu-ponto-funcionario", companyId],
    enabled: !!companyId && !blocked,
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return null;
      const { data: employee } = await supabase.from(TABLES.RH_EMPLOYEES).select("id, name")
        .eq("user_id", auth.user.id).eq("hub_company_id", companyId).limit(1).maybeSingle();
      if (!employee) return null;
      const { data: face } = await supabase.from(TABLES.RH_FACES).select("employee_id").eq("employee_id", employee.id).maybeSingle();
      return { ...employee, enrolled: !!face };
    },
  });

  const { data: punches = [] } = useQuery({
    queryKey: ["meu-ponto-batidas", me?.id, today],
    enabled: !!me?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLES.RH_PUNCHES).select("punch_type, punched_at")
        .eq("employee_id", me!.id).eq("punch_date", today).order("punched_at");
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: month = [] } = useQuery({
    queryKey: ["meu-ponto-mes", me?.id, monthStart],
    enabled: !!me?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLES.RH_DAILY_TIME).select("*")
        .eq("employee_id", me!.id).gte("date", monthStart).order("date", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const next = nextPunchType(punches.map((p: { punch_type: string }) => p.punch_type));
  const timeOf = (type: PunchType) => {
    const punch = punches.find((p: { punch_type: string }) => p.punch_type === type);
    return punch ? brazilDateTime(new Date(punch.punched_at)).time.slice(0, 5) : "-";
  };

  const start = async () => {
    const point = await getLocation();
    if (!point) {
      toast({ title: "Localização necessária", description: "Ative a localização do celular e permita o acesso para bater o ponto.", variant: "destructive" });
      return;
    }
    setLocation(point);
    setAttempts(0);
    setMessage("");
    setResetSignal((n) => n + 1);
    setOpen(true);
  };

  const handleCapture = async (capture: FaceCapture) => {
    if (!companyId) return;
    setBusy(true);
    const result = await sendPunch("mobile", companyId, capture, location);
    setBusy(false);
    if (result.success) {
      setOpen(false);
      toast({ title: `${result.punchLabel} registrada`, description: `Ponto batido às ${result.time?.slice(0, 5)}.` });
      queryClient.invalidateQueries({ queryKey: ["meu-ponto-batidas"] });
      queryClient.invalidateQueries({ queryKey: ["meu-ponto-mes"] });
      return;
    }
    if (result.reason === "no_match") {
      const count = attempts + 1;
      setAttempts(count);
      if (count >= MAX_ATTEMPTS) {
        setOpen(false);
        toast({ title: "Rosto não reconhecido", description: "Foram 3 tentativas. Procure o seu gestor.", variant: "destructive" });
      } else {
        setMessage(`Rosto não reconhecido. Tentativa ${count} de ${MAX_ATTEMPTS}.`);
        setTimeout(() => setResetSignal((n) => n + 1), 1500);
      }
      return;
    }
    setOpen(false);
    toast({ title: "Ponto não registrado", description: result.error, variant: "destructive" });
  };

  if (blocked) {
    return (
      <div className="container mx-auto max-w-2xl p-6">
        <Card><CardContent className="py-10 text-center text-muted-foreground">O ponto facial está disponível apenas para o Barão das Madeiras.</CardContent></Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-2xl space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold">Meu Ponto</h1>
        <p className="text-muted-foreground">{me?.name ?? "Registro de ponto pelo rosto"} • {fmtDate(today)}</p>
      </div>

      {!isLoading && !me && (
        <Card><CardContent className="flex items-center gap-3 py-6 text-sm">
          <AlertCircle className="h-5 w-5 shrink-0 text-destructive" />
          Seu usuário ainda não está ligado a um cadastro de funcionário. Procure o RH.
        </CardContent></Card>
      )}

      {me && !me.enrolled && (
        <Card><CardContent className="flex items-center gap-3 py-6 text-sm">
          <AlertCircle className="h-5 w-5 shrink-0 text-destructive" />
          Seu rosto ainda não foi cadastrado. Procure o RH para fazer o cadastro e liberar o ponto.
        </CardContent></Card>
      )}

      {me?.enrolled && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Clock className="h-5 w-5 text-primary" /> Hoje</CardTitle>
            <CardDescription>{next ? `Próxima batida: ${PUNCH_LABELS[next]}` : "As 4 batidas de hoje já foram registradas."}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {PUNCH_SEQUENCE.map((type) => (
                <div key={type} className="rounded-xl border p-3 text-center">
                  <p className="text-xs text-muted-foreground">{PUNCH_LABELS[type]}</p>
                  <p className="text-xl font-bold tabular-nums">{timeOf(type)}</p>
                </div>
              ))}
            </div>
            <Button size="lg" className="h-14 w-full text-lg" onClick={start} disabled={!next}>
              {next ? <><ScanFace className="mr-2 h-6 w-6" /> Bater ponto</> : <><CheckCircle2 className="mr-2 h-6 w-6" /> Dia completo</>}
            </Button>
            <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" /> A foto e a localização ficam guardadas em cada batida.
            </p>
          </CardContent>
        </Card>
      )}

      {me && (
        <Card>
          <CardHeader><CardTitle>Este mês</CardTitle></CardHeader>
          <CardContent>
            {month.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">Nenhum registro neste mês.</p>
            ) : (
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Data</TableHead><TableHead>Entrada</TableHead><TableHead>Intervalo</TableHead><TableHead>Saída</TableHead><TableHead className="text-right">Horas</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {month.map((row: Record<string, string | number | null>) => (
                    <TableRow key={String(row.id)}>
                      <TableCell>{fmtDate(String(row.date))}</TableCell>
                      <TableCell>{fmt(row.check_in_time as string)}</TableCell>
                      <TableCell>{fmt(row.break_start_time as string)} - {fmt(row.break_end_time as string)}</TableCell>
                      <TableCell>{fmt(row.check_out_time as string)}</TableCell>
                      <TableCell className="text-right tabular-nums">{Number(row.total_hours || 0).toFixed(1)}h</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={(value) => { if (!busy) setOpen(value); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{next ? PUNCH_LABELS[next] : "Bater ponto"}</DialogTitle>
            <DialogDescription>Olhe para a câmera e pisque para confirmar.</DialogDescription>
          </DialogHeader>
          {open && <FaceCamera onCapture={handleCapture} requireBlink resetSignal={resetSignal} paused={busy} />}
          <p className="min-h-[1.25rem] text-center text-sm font-medium text-destructive">{busy ? "" : message}</p>
          {busy && <p className="text-center text-sm text-muted-foreground">Conferindo o rosto...</p>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
