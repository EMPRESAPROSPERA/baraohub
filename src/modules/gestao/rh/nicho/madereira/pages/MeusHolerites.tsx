import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ExternalLink, FileSignature, FileText, MessageSquareWarning } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Card, CardContent } from "@/core/ui/library/card";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { isMoveisCompany } from "../utils/punchRules";
import {
  canContest, canSign, formatReferenceMonth, MIN_MESSAGE_LENGTH, PAYSLIP_KIND_LABELS, PAYSLIP_STATUS_LABELS,
} from "../utils/payslipRules";
import { callPayslip, formatDateTime, STATUS_VARIANT, type Payslip } from "../components/holerite/payslipApi";
import { PayslipDetails } from "../components/holerite/PayslipDetails";

type Mode = "view" | "sign" | "contest";

/** Tela do funcionário: receber, conferir, contestar ou assinar os próprios holerites. */
export default function MeusHolerites() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const companyScope = useCompanyScope();
  const companyId = companyScope.data.companyId;
  const blocked = isMoveisCompany(companyScope.data.companyCode);

  const [openId, setOpenId] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("view");
  const [password, setPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const { data: me, isLoading: loadingMe } = useQuery({
    queryKey: ["meus-holerites-funcionario", companyId],
    enabled: !!companyId && !blocked,
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return null;
      const { data } = await supabase.from(TABLES.RH_EMPLOYEES).select("id, name")
        .eq("user_id", auth.user.id).eq("hub_company_id", companyId).limit(1).maybeSingle();
      return data;
    },
  });

  const { data: payslips = [], isLoading } = useQuery({
    queryKey: ["meus-holerites", me?.id],
    enabled: !!me?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLES.RH_PAYSLIPS).select("*")
        .eq("employee_id", me!.id).neq("status", "replaced").order("reference_month", { ascending: false }).order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Payslip[];
    },
  });

  const current = payslips.find((p) => p.id === openId) ?? null;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["meus-holerites"] });
  const pending = payslips.filter((p) => p.status === "pending" || p.status === "viewed").length;

  const open = async (payslip: Payslip) => {
    if (!companyId) return;
    setOpenId(payslip.id);
    setUrl(null);
    setMode("view");
    setPassword("");
    setAccepted(false);
    setMessage("");
    const result = await callPayslip("open", companyId, { payslipId: payslip.id });
    if (!result.success || !result.url) {
      setOpenId(null);
      toast({ title: "Não foi possível abrir", description: result.error, variant: "destructive" });
      return;
    }
    setUrl(result.url);
    refresh();
  };

  const sign = async () => {
    if (!current || !companyId) return;
    setBusy(true);
    const result = await callPayslip("sign", companyId, { payslipId: current.id, password, accepted });
    setBusy(false);
    if (!result.success) {
      toast({ title: result.reason === "wrong_password" ? "Senha incorreta" : "Holerite não assinado", description: result.error, variant: "destructive" });
      return;
    }
    toast({ title: "Holerite assinado", description: `Código de conferência: ${result.code}` });
    setMode("view");
    setPassword("");
    refresh();
  };

  const contest = async () => {
    if (!current || !companyId) return;
    setBusy(true);
    const result = await callPayslip("contest", companyId, { payslipId: current.id, message });
    setBusy(false);
    if (!result.success) {
      toast({ title: "Contestação não enviada", description: result.error, variant: "destructive" });
      return;
    }
    toast({ title: "Contestação enviada", description: "O gestor vai analisar e responder por aqui." });
    setMode("view");
    setMessage("");
    refresh();
  };

  if (blocked) {
    return (
      <div className="container mx-auto max-w-2xl p-6">
        <Card><CardContent className="py-10 text-center text-muted-foreground">Os holerites estão disponíveis apenas para o Barão das Madeiras.</CardContent></Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-3xl space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold">Meus Holerites</h1>
        <p className="text-muted-foreground">
          {me?.name ?? "Confira e assine os seus holerites"}{me ? ` • ${pending === 0 ? "nenhum holerite aguardando assinatura" : `${pending} aguardando assinatura`}` : ""}
        </p>
      </div>

      {!loadingMe && !me && (
        <Card><CardContent className="flex items-center gap-3 py-6 text-sm">
          <AlertCircle className="h-5 w-5 shrink-0 text-destructive" />
          Seu usuário ainda não está ligado a um cadastro de funcionário. Procure o RH.
        </CardContent></Card>
      )}

      {me && !isLoading && payslips.length === 0 && (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">
          <FileText className="mx-auto mb-2 h-8 w-8" />
          Nenhum holerite recebido ainda. Quando o RH enviar, ele aparece aqui.
        </CardContent></Card>
      )}

      <div className="space-y-3">
        {payslips.map((payslip) => (
          <Card key={payslip.id}>
            <CardContent className="flex flex-wrap items-center gap-3 py-4">
              <FileText className="h-8 w-8 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{formatReferenceMonth(payslip.reference_month)} • {PAYSLIP_KIND_LABELS[payslip.kind] ?? payslip.kind}</p>
                <p className="text-xs text-muted-foreground">
                  Recebido em {formatDateTime(payslip.created_at)}{payslip.signed_at ? ` • assinado em ${formatDateTime(payslip.signed_at)}` : ""}
                </p>
              </div>
              <Badge variant={STATUS_VARIANT[payslip.status]}>{payslip.status === "pending" ? "Novo" : PAYSLIP_STATUS_LABELS[payslip.status]}</Badge>
              <Button size="sm" variant={payslip.status === "signed" ? "outline" : "default"} onClick={() => open(payslip)}>
                {payslip.status === "signed" ? "Ver" : "Abrir e conferir"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!openId} onOpenChange={(value) => { if (!value && !busy) setOpenId(null); }}>
        <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
          {current && (
            <>
              <DialogHeader>
                <DialogTitle>Holerite {formatReferenceMonth(current.reference_month)} • {PAYSLIP_KIND_LABELS[current.kind]}</DialogTitle>
                <DialogDescription>{PAYSLIP_STATUS_LABELS[current.status]}{current.notes ? ` • ${current.notes}` : ""}</DialogDescription>
              </DialogHeader>

              {url ? (
                <div className="space-y-2">
                  <iframe src={url} title="Holerite" className="h-[50vh] w-full rounded-lg border bg-muted" />
                  <Button asChild variant="outline" size="sm" className="w-full sm:w-auto">
                    <a href={url} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" /> Abrir o PDF em tela cheia</a>
                  </Button>
                </div>
              ) : <p className="py-10 text-center text-sm text-muted-foreground">Abrindo o holerite...</p>}

              {mode === "view" && url && (canSign(current.status) || canContest(current.status)) && (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button className="h-12 flex-1" onClick={() => setMode("sign")}><FileSignature className="mr-2 h-5 w-5" /> Assinar</Button>
                  <Button variant="outline" className="h-12 flex-1" onClick={() => setMode("contest")}><MessageSquareWarning className="mr-2 h-5 w-5" /> Contestar</Button>
                </div>
              )}

              {current.status === "contested" && (
                <p className="rounded-md bg-muted px-3 py-2 text-sm">Sua contestação foi enviada. Aguarde a resposta do gestor para assinar.</p>
              )}

              {mode === "sign" && (
                <div className="space-y-3 rounded-xl border p-4">
                  <p className="font-semibold">Assinar holerite</p>
                  <div className="flex items-start gap-2">
                    <Checkbox id="hol-accept" checked={accepted} onCheckedChange={(value) => setAccepted(value === true)} className="mt-1" />
                    <Label htmlFor="hol-accept" className="text-sm font-normal leading-snug">
                      Declaro que li e conferi este holerite e concordo com os valores apresentados.
                    </Label>
                  </div>
                  <div>
                    <Label htmlFor="hol-password">Digite a sua senha de acesso para assinar</Label>
                    <Input id="hol-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                  </div>
                  <p className="text-xs text-muted-foreground">A assinatura grava o seu nome, a data e a hora, o aparelho e o endereço de internet, junto com a identificação deste arquivo.</p>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setMode("view")} disabled={busy}>Voltar</Button>
                    <Button className="flex-1" onClick={sign} disabled={busy || !accepted || !password}>{busy ? "Assinando..." : "Confirmar assinatura"}</Button>
                  </div>
                </div>
              )}

              {mode === "contest" && (
                <div className="space-y-3 rounded-xl border p-4">
                  <p className="font-semibold">Contestar holerite</p>
                  <div>
                    <Label htmlFor="hol-contest">O que está errado?</Label>
                    <Textarea id="hol-contest" rows={3} maxLength={2000} placeholder="Ex.: faltou a hora extra do dia 12." value={message} onChange={(e) => setMessage(e.target.value)} />
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setMode("view")} disabled={busy}>Voltar</Button>
                    <Button className="flex-1" onClick={contest} disabled={busy || message.trim().length < MIN_MESSAGE_LENGTH}>{busy ? "Enviando..." : "Enviar contestação"}</Button>
                  </div>
                </div>
              )}

              <PayslipDetails payslip={current} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
