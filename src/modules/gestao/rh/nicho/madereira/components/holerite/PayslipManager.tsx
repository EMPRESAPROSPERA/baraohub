import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, Eye, FileText, MessageSquareReply, RefreshCw, Upload } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Card, CardContent } from "@/core/ui/library/card";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { todayInBrazil } from "../../utils/punchRules";
import {
  canAnswer, canReplaceOrCancel, formatReferenceMonth, MAX_PAYSLIP_BYTES, MIN_MESSAGE_LENGTH, PAYSLIP_KIND_LABELS, PAYSLIP_STATUS_LABELS,
  type PayslipKind,
} from "../../utils/payslipRules";
import { callPayslip, formatDateTime, STATUS_VARIANT, type Payslip } from "./payslipApi";
import { PayslipDetails } from "./PayslipDetails";

interface Employee { id: string; user_id?: string | null; name: string; is_archived?: boolean }
type TextAction = { kind: "answer" | "cancel"; payslip: Payslip };

/** Aba Holerites do gestor (somente Barão das Madeiras). */
export function PayslipManager({ companyId, employees }: { companyId: string; employees: Employee[] }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const thisMonth = todayInBrazil().slice(0, 7);

  const [month, setMonth] = useState(thisMonth);
  const [employeeFilter, setEmployeeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("active");
  const [upload, setUpload] = useState<{ replaces: Payslip | null } | null>(null);
  const [form, setForm] = useState({ employee_id: "", month: thisMonth, kind: "mensal" as PayslipKind, notes: "" });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [details, setDetails] = useState<Payslip | null>(null);
  const [textAction, setTextAction] = useState<TextAction | null>(null);
  const [text, setText] = useState("");

  const activeEmployees = useMemo(() => employees.filter((e) => !e.is_archived), [employees]);
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["rh-holerites"] });

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["rh-holerites", companyId, month],
    enabled: !!companyId && !!month,
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLES.RH_PAYSLIPS).select("*")
        .eq("hub_company_id", companyId).eq("reference_month", `${month}-01`).order("employee_name").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Payslip[];
    },
  });

  const visible = rows.filter((row) =>
    (employeeFilter === "all" || row.employee_id === employeeFilter) &&
    (statusFilter === "all" || (statusFilter === "active" ? !["replaced", "cancelled"].includes(row.status) : row.status === statusFilter)));
  const count = (status: string) => rows.filter((r) => r.status === status).length;
  const withoutPayslip = activeEmployees.filter((e) => !rows.some((r) => r.employee_id === e.id && !["replaced", "cancelled"].includes(r.status)));

  const openUpload = (replaces: Payslip | null) => {
    setForm(replaces
      ? { employee_id: replaces.employee_id, month: replaces.reference_month.slice(0, 7), kind: replaces.kind, notes: "" }
      : { employee_id: "", month, kind: "mensal", notes: "" });
    setFile(null);
    setUpload({ replaces });
  };

  const submitUpload = async () => {
    if (!form.employee_id || !form.month || !file) {
      toast({ title: "Preencha os dados", description: "Escolha o funcionário, o mês e o PDF do holerite.", variant: "destructive" });
      return;
    }
    if (file.type !== "application/pdf" || file.size > MAX_PAYSLIP_BYTES) {
      toast({ title: "Arquivo inválido", description: "Envie um PDF de até 5 MB.", variant: "destructive" });
      return;
    }
    setBusy(true);
    const filePath = `${companyId}/${form.employee_id}/${crypto.randomUUID()}.pdf`;
    const { error: upError } = await supabase.storage.from("hr-payslips").upload(filePath, file, { contentType: "application/pdf" });
    if (upError) {
      setBusy(false);
      toast({ title: "Falha ao enviar o arquivo", description: "Não foi possível enviar o PDF. Tente novamente.", variant: "destructive" });
      return;
    }
    const result = await callPayslip("publish", companyId, {
      employeeId: form.employee_id, referenceMonth: form.month, kind: form.kind, filePath, fileName: file.name,
      notes: form.notes.trim() || null, replacesId: upload?.replaces?.id ?? null,
    });
    setBusy(false);
    if (!result.success) {
      toast({ title: "Holerite não enviado", description: result.error, variant: "destructive" });
      return;
    }
    toast({ title: upload?.replaces ? "Nova versão enviada" : "Holerite enviado", description: "O funcionário já pode abrir, conferir e assinar." });
    setUpload(null);
    setDetails(null);
    setMonth(form.month);
    invalidate();
  };

  const openFile = async (payslip: Payslip) => {
    const tab = window.open("", "_blank");
    const result = await callPayslip("open", companyId, { payslipId: payslip.id });
    if (!result.success || !result.url) {
      tab?.close();
      toast({ title: "Não foi possível abrir", description: result.error, variant: "destructive" });
      return;
    }
    if (tab) tab.location.href = result.url; else window.location.href = result.url;
  };

  const submitText = async () => {
    if (!textAction) return;
    setBusy(true);
    const result = await callPayslip(textAction.kind, companyId, { payslipId: textAction.payslip.id, message: text });
    setBusy(false);
    if (!result.success) {
      toast({ title: "Não foi possível concluir", description: result.error, variant: "destructive" });
      return;
    }
    toast({ title: textAction.kind === "answer" ? "Resposta enviada" : "Holerite cancelado" });
    setTextAction(null);
    setDetails(null);
    setText("");
    invalidate();
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 pt-6">
          <div><Label htmlFor="hol-month">Mês</Label><Input id="hol-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-44" /></div>
          <div>
            <Label>Funcionário</Label>
            <Select value={employeeFilter} onValueChange={setEmployeeFilter}>
              <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {employees.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Situação</Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Em andamento e assinados</SelectItem>
                <SelectItem value="all">Todas</SelectItem>
                {Object.entries(PAYSLIP_STATUS_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button className="ml-auto" onClick={() => openUpload(null)}><Upload className="mr-2 h-4 w-4" /> Enviar holerite</Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Assinados", value: count("signed") },
          { label: "Aguardando assinatura", value: count("pending") + count("viewed") },
          { label: "Contestados", value: count("contested") },
          { label: "Funcionários sem holerite", value: withoutPayslip.length },
        ].map((item) => (
          <Card key={item.label}><CardContent className="py-4"><p className="text-xs text-muted-foreground">{item.label}</p><p className="text-2xl font-bold tabular-nums">{item.value}</p></CardContent></Card>
        ))}
      </div>

      <Card>
        <CardContent className="pt-6">
          {isLoading ? <p className="py-8 text-center text-sm text-muted-foreground">Carregando...</p> : visible.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              <FileText className="mx-auto mb-2 h-8 w-8" />
              Nenhum holerite em {formatReferenceMonth(`${month}-01`)}. Use "Enviar holerite" para começar.
            </div>
          ) : (
            <Table>
              <TableHeader><TableRow>
                <TableHead>Funcionário</TableHead><TableHead>Tipo</TableHead><TableHead>Situação</TableHead>
                <TableHead>Enviado em</TableHead><TableHead>Assinado em</TableHead><TableHead className="text-right">Ações</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {visible.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">{row.employee_name}</TableCell>
                    <TableCell>{PAYSLIP_KIND_LABELS[row.kind] ?? row.kind}</TableCell>
                    <TableCell><Badge variant={STATUS_VARIANT[row.status]}>{PAYSLIP_STATUS_LABELS[row.status]}</Badge></TableCell>
                    <TableCell>{formatDateTime(row.created_at)}</TableCell>
                    <TableCell>{formatDateTime(row.signed_at)}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        {canAnswer(row.status) && (
                          <Button size="sm" onClick={() => { setText(""); setTextAction({ kind: "answer", payslip: row }); }}>
                            <MessageSquareReply className="mr-2 h-4 w-4" /> Responder
                          </Button>
                        )}
                        <Button variant="outline" size="sm" onClick={() => setDetails(row)}><Eye className="mr-2 h-4 w-4" /> Detalhes</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Enviar holerite / nova versão */}
      <Dialog open={!!upload} onOpenChange={(open) => { if (!open && !busy) setUpload(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{upload?.replaces ? "Enviar nova versão" : "Enviar holerite"}</DialogTitle>
            <DialogDescription>
              {upload?.replaces
                ? `Substitui o holerite de ${upload.replaces.employee_name}. A versão anterior fica guardada no histórico.`
                : "O funcionário recebe o holerite em \"Meus Holerites\" para conferir e assinar."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Funcionário</Label>
              <Select value={form.employee_id} onValueChange={(value) => setForm({ ...form, employee_id: value })} disabled={!!upload?.replaces}>
                <SelectTrigger><SelectValue placeholder="Escolha o funcionário" /></SelectTrigger>
                <SelectContent>
                  {activeEmployees.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}{e.user_id ? "" : " (sem acesso ao sistema)"}</SelectItem>)}
                </SelectContent>
              </Select>
              {form.employee_id && !activeEmployees.find((e) => e.id === form.employee_id)?.user_id && (
                <p className="mt-1 text-xs text-destructive">Este funcionário ainda não tem acesso ao sistema e não conseguirá abrir nem assinar.</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label htmlFor="hol-ref">Mês de referência</Label><Input id="hol-ref" type="month" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} disabled={!!upload?.replaces} /></div>
              <div>
                <Label>Tipo</Label>
                <Select value={form.kind} onValueChange={(value) => setForm({ ...form, kind: value as PayslipKind })} disabled={!!upload?.replaces}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(PAYSLIP_KIND_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div><Label htmlFor="hol-file">Arquivo do holerite (PDF, até 5 MB)</Label><Input id="hol-file" type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></div>
            <div><Label htmlFor="hol-notes">Observação para o funcionário (opcional)</Label><Textarea id="hol-notes" rows={2} maxLength={2000} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUpload(null)} disabled={busy}>Cancelar</Button>
            <Button onClick={submitUpload} disabled={busy}>{busy ? "Enviando..." : "Enviar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detalhes */}
      <Dialog open={!!details} onOpenChange={(open) => { if (!open) setDetails(null); }}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          {details && (
            <>
              <DialogHeader>
                <DialogTitle>{details.employee_name} • {formatReferenceMonth(details.reference_month)}</DialogTitle>
                <DialogDescription>
                  {PAYSLIP_KIND_LABELS[details.kind]} • {PAYSLIP_STATUS_LABELS[details.status]} • arquivo {details.file_name}
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => openFile(details)}><FileText className="mr-2 h-4 w-4" /> Abrir PDF</Button>
                {canReplaceOrCancel(details.status) && (
                  <>
                    <Button variant="outline" size="sm" onClick={() => openUpload(details)}><RefreshCw className="mr-2 h-4 w-4" /> Enviar nova versão</Button>
                    <Button variant="outline" size="sm" onClick={() => { setText(""); setTextAction({ kind: "cancel", payslip: details }); }}><Ban className="mr-2 h-4 w-4" /> Cancelar holerite</Button>
                  </>
                )}
              </div>
              {details.cancel_reason && <p className="rounded-md bg-muted px-3 py-2 text-sm">Motivo do cancelamento: {details.cancel_reason}</p>}
              <PayslipDetails payslip={details} showTrace />
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Responder contestação / cancelar */}
      <Dialog open={!!textAction} onOpenChange={(open) => { if (!open && !busy) setTextAction(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{textAction?.kind === "answer" ? "Responder contestação" : "Cancelar holerite"}</DialogTitle>
            <DialogDescription>
              {textAction?.kind === "answer"
                ? "A resposta fica no histórico e o holerite volta para o funcionário assinar ou contestar de novo. Se o valor estiver errado, use \"Enviar nova versão\" nos detalhes."
                : "O holerite some para o funcionário e o motivo fica guardado no histórico."}
            </DialogDescription>
          </DialogHeader>
          {textAction?.kind === "answer" && <PayslipDetails payslip={textAction.payslip} />}
          <div>
            <Label htmlFor="hol-text">{textAction?.kind === "answer" ? "Resposta" : "Motivo"}</Label>
            <Textarea id="hol-text" rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTextAction(null)} disabled={busy}>Voltar</Button>
            <Button onClick={submitText} disabled={busy || text.trim().length < MIN_MESSAGE_LENGTH}>{busy ? "Salvando..." : "Confirmar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
