import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as XLSX from "xlsx";
import { Camera, Clock, Download, Edit, MapPin, Plus, Settings2, Tablet, Trash2 } from "lucide-react";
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
import {
  brazilDateTime, computeDayHours, DEFAULT_DAILY_HOURS, DEFAULT_LATE_TOLERANCE_MIN, isLate, PUNCH_LABELS, todayInBrazil, type PunchType,
} from "../../utils/punchRules";

interface Employee { id: string; user_id?: string | null; name: string; is_archived?: boolean }
interface DayRow {
  id: string; employee_id: string | null; user_id: string | null; date: string;
  check_in_time: string | null; break_start_time: string | null; break_end_time: string | null; check_out_time: string | null;
  total_hours: number | null; overtime_hours: number | null; status: string; notes: string | null; source: string;
  edit_reason: string | null;
}
interface Punch {
  id: string; employee_id: string; punch_date: string; punch_type: PunchType; punched_at: string;
  photo_path: string | null; latitude: number | null; longitude: number | null; accuracy_m: number | null;
  device: string | null; match_distance: number | null; photoUrl?: string | null;
}
interface Schedule { employee_id: string; daily_hours: number; start_time: string | null; late_tolerance_min: number }

const STATUS_LABELS: Record<string, string> = { present: "Presente", absent: "Ausente", late: "Atrasado", vacation: "Férias", sick: "Atestado" };
const fmt = (time?: string | null) => (time ? String(time).slice(0, 5) : "-");
const fmtDate = (date: string) => date.split("-").reverse().join("/");
const emptyForm = { employee_id: "", date: "", check_in_time: "", break_start_time: "", break_end_time: "", check_out_time: "", status: "present", notes: "", reason: "" };

/** Controle de Ponto do gestor (somente Barão das Madeiras). */
export function TimeTrackingManager({ companyId, employees }: { companyId: string; employees: Employee[] }) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const today = todayInBrazil();

  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [employeeFilter, setEmployeeFilter] = useState("all");
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<DayRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<DayRow | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [photosOf, setPhotosOf] = useState<DayRow | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({ employee_id: "", daily_hours: "8", start_time: "", late_tolerance_min: "10" });

  const employeeById = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const employeeByUser = useMemo(() => new Map(employees.filter((e) => e.user_id).map((e) => [e.user_id as string, e])), [employees]);
  const activeEmployees = useMemo(() => employees.filter((e) => !e.is_archived), [employees]);
  const employeeOf = (row: DayRow) => (row.employee_id ? employeeById.get(row.employee_id) : row.user_id ? employeeByUser.get(row.user_id) : undefined);
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["rh-ponto-diario"] });

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["rh-ponto-diario", companyId, from, to],
    enabled: !!companyId && !!from && !!to,
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLES.RH_DAILY_TIME).select("*")
        .eq("hub_company_id", companyId).gte("date", from).lte("date", to)
        .order("date", { ascending: false }).order("check_in_time");
      if (error) throw error;
      return (data ?? []) as DayRow[];
    },
  });

  const { data: schedules = [] } = useQuery({
    queryKey: ["rh-jornadas", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLES.RH_WORK_SCHEDULES).select("*").eq("hub_company_id", companyId);
      if (error) throw error;
      return (data ?? []) as Schedule[];
    },
  });
  const scheduleOf = (employeeId?: string | null) => schedules.find((s) => s.employee_id === employeeId);

  const { data: punches = [] } = useQuery({
    queryKey: ["rh-ponto-fotos", photosOf?.employee_id, photosOf?.date],
    enabled: !!photosOf?.employee_id,
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLES.RH_PUNCHES).select("*")
        .eq("employee_id", photosOf!.employee_id).eq("punch_date", photosOf!.date).order("punched_at");
      if (error) throw error;
      const list = (data ?? []) as Punch[];
      const paths = list.map((p) => p.photo_path).filter(Boolean) as string[];
      if (paths.length > 0) {
        const { data: signed } = await supabase.storage.from("hr-time-photos").createSignedUrls(paths, 600);
        list.forEach((p) => { p.photoUrl = signed?.find((s) => s.path === p.photo_path)?.signedUrl ?? null; });
      }
      return list;
    },
  });

  const visibleRows = rows.filter((row) => employeeFilter === "all" || employeeOf(row)?.id === employeeFilter);
  const totalHours = visibleRows.reduce((sum, row) => sum + Number(row.total_hours || 0), 0);
  const totalOvertime = visibleRows.reduce((sum, row) => sum + Number(row.overtime_hours || 0), 0);

  const openNew = () => { setForm({ ...emptyForm, date: today }); setEditing("new"); };
  const openEdit = (row: DayRow) => {
    setForm({
      employee_id: employeeOf(row)?.id ?? "", date: row.date,
      check_in_time: fmt(row.check_in_time).replace("-", ""), break_start_time: fmt(row.break_start_time).replace("-", ""),
      break_end_time: fmt(row.break_end_time).replace("-", ""), check_out_time: fmt(row.check_out_time).replace("-", ""),
      status: row.status || "present", notes: row.notes ?? "", reason: "",
    });
    setEditing(row);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      const employee = employeeById.get(form.employee_id);
      if (!employee) throw new Error("Selecione o funcionário.");
      if (!form.date) throw new Error("Informe a data.");
      const schedule = scheduleOf(employee.id);
      const times = {
        check_in_time: form.check_in_time || null, break_start_time: form.break_start_time || null,
        break_end_time: form.break_end_time || null, check_out_time: form.check_out_time || null,
      };
      const { total, overtime } = computeDayHours(times, Number(schedule?.daily_hours ?? DEFAULT_DAILY_HOURS));
      let status = form.status;
      if (status === "present" && isLate(times.check_in_time, schedule?.start_time, Number(schedule?.late_tolerance_min ?? DEFAULT_LATE_TOLERANCE_MIN))) status = "late";
      const payload = { ...times, status, notes: form.notes || null, total_hours: total, overtime_hours: overtime };

      if (editing === "new") {
        const { error } = await supabase.from(TABLES.RH_DAILY_TIME).insert([{
          ...payload, employee_id: employee.id, user_id: employee.user_id ?? null, date: form.date, source: "manual", hub_company_id: companyId,
        }]);
        if (error) {
          if (error.code === "23505") throw new Error("Este funcionário já tem registro neste dia. Edite o registro existente.");
          throw error;
        }
        return;
      }
      if (!form.reason.trim()) throw new Error("Informe o motivo da correção.");
      const { error } = await supabase.from(TABLES.RH_DAILY_TIME).update({
        ...payload, employee_id: employee.id, edited_by: auth.user?.id ?? null, edited_at: new Date().toISOString(), edit_reason: form.reason.trim(),
      }).eq("id", (editing as DayRow).id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: editing === "new" ? "Registro criado" : "Registro corrigido" });
      setEditing(null);
      invalidate();
    },
    onError: (error: Error) => toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!deleting) return;
      if (!deleteReason.trim()) throw new Error("Informe o motivo da exclusão.");
      const { data: auth } = await supabase.auth.getUser();
      const employee = employeeOf(deleting);
      const { error } = await supabase.from(TABLES.RH_DAILY_TIME).delete().eq("id", deleting.id);
      if (error) throw error;
      if (employee) {
        const { error: logError } = await supabase.from(TABLES.RH_EMPLOYEE_HISTORY).insert([{
          employee_id: employee.id, entry_type: "observacao", title: "Registro de ponto excluído",
          description: `Ponto de ${fmtDate(deleting.date)} excluído. Motivo: ${deleteReason.trim()}`,
          event_date: today, created_by: auth.user?.id ?? null, hub_company_id: companyId,
        }]);
        if (logError) console.error("[Ponto] histórico da exclusão:", logError);
      }
    },
    onSuccess: () => { toast({ title: "Registro excluído" }); setDeleting(null); invalidate(); },
    onError: (error: Error) => toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" }),
  });

  const scheduleMutation = useMutation({
    mutationFn: async () => {
      if (!scheduleForm.employee_id) throw new Error("Selecione o funcionário.");
      const hours = Number(scheduleForm.daily_hours);
      const tolerance = Number(scheduleForm.late_tolerance_min);
      if (!(hours > 0 && hours <= 24)) throw new Error("Informe as horas por dia.");
      const values = { daily_hours: hours, start_time: scheduleForm.start_time || null, late_tolerance_min: Number.isFinite(tolerance) ? tolerance : DEFAULT_LATE_TOLERANCE_MIN, updated_at: new Date().toISOString() };
      const existing = scheduleOf(scheduleForm.employee_id);
      const { error } = existing
        ? await supabase.from(TABLES.RH_WORK_SCHEDULES).update(values).eq("employee_id", scheduleForm.employee_id)
        : await supabase.from(TABLES.RH_WORK_SCHEDULES).insert([{ ...values, employee_id: scheduleForm.employee_id, hub_company_id: companyId }]);
      if (error) throw error;
    },
    onSuccess: () => { toast({ title: "Jornada salva" }); setScheduleOpen(false); queryClient.invalidateQueries({ queryKey: ["rh-jornadas", companyId] }); },
    onError: (error: Error) => toast({ title: "Erro ao salvar jornada", description: error.message, variant: "destructive" }),
  });

  const pickScheduleEmployee = (employeeId: string) => {
    const s = scheduleOf(employeeId);
    setScheduleForm({
      employee_id: employeeId, daily_hours: String(s?.daily_hours ?? DEFAULT_DAILY_HOURS),
      start_time: s?.start_time ? fmt(s.start_time) : "", late_tolerance_min: String(s?.late_tolerance_min ?? DEFAULT_LATE_TOLERANCE_MIN),
    });
  };

  const exportSheet = () => {
    const data = visibleRows.map((row) => ({
      Funcionário: employeeOf(row)?.name ?? "-", Data: fmtDate(row.date), Entrada: fmt(row.check_in_time),
      "Início intervalo": fmt(row.break_start_time), "Fim intervalo": fmt(row.break_end_time), Saída: fmt(row.check_out_time),
      Horas: Number(row.total_hours || 0), "Hora extra": Number(row.overtime_hours || 0),
      Status: STATUS_LABELS[row.status] ?? row.status, Origem: row.source === "face" ? "Facial" : "Manual",
      Observações: row.notes ?? "", "Motivo da correção": row.edit_reason ?? "",
    }));
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(data), "Ponto");
    XLSX.writeFile(book, `ponto-${from}-a-${to}.xlsx`);
  };

  const timeField = (key: "check_in_time" | "break_start_time" | "break_end_time" | "check_out_time", label: string) => (
    <div className="space-y-1">
      <Label>{label}</Label>
      <Input type="time" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1"><Label>De</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" /></div>
        <div className="space-y-1"><Label>Até</Label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" /></div>
        <div className="space-y-1">
          <Label>Funcionário</Label>
          <Select value={employeeFilter} onValueChange={setEmployeeFilter}>
            <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {employees.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => { pickScheduleEmployee(""); setScheduleOpen(true); }}><Settings2 className="mr-2 h-4 w-4" />Jornada</Button>
          <Button variant="outline" size="sm" onClick={exportSheet} disabled={visibleRows.length === 0}><Download className="mr-2 h-4 w-4" />Exportar</Button>
          <Button variant="outline" size="sm" onClick={openNew}><Plus className="mr-2 h-4 w-4" />Lançamento manual</Button>
          <Button size="sm" onClick={() => navigate("/rh/ponto-quiosque")}><Tablet className="mr-2 h-4 w-4" />Abrir ponto no tablet</Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="py-8 text-center text-muted-foreground">Carregando registros...</p>
          ) : visibleRows.length === 0 ? (
            <div className="py-10 text-center">
              <Clock className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
              <p className="text-muted-foreground">Nenhum registro de ponto neste período</p>
            </div>
          ) : (
            <Table>
              <TableHeader><TableRow>
                <TableHead>Funcionário</TableHead><TableHead>Data</TableHead><TableHead>Entrada</TableHead><TableHead>Intervalo</TableHead>
                <TableHead>Saída</TableHead><TableHead className="text-right">Horas</TableHead><TableHead>Situação</TableHead><TableHead className="text-right">Ações</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {visibleRows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">{employeeOf(row)?.name ?? "Funcionário removido"}</TableCell>
                    <TableCell>{fmtDate(row.date)}</TableCell>
                    <TableCell>{fmt(row.check_in_time)}</TableCell>
                    <TableCell>{fmt(row.break_start_time)} - {fmt(row.break_end_time)}</TableCell>
                    <TableCell>{fmt(row.check_out_time)}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(row.total_hours || 0).toFixed(1)}h
                      {Number(row.overtime_hours || 0) > 0 && <span className="ml-1 text-xs text-muted-foreground">(+{Number(row.overtime_hours).toFixed(1)}h extra)</span>}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        <Badge variant={row.status === "late" || row.status === "absent" ? "destructive" : "outline"}>{STATUS_LABELS[row.status] ?? row.status}</Badge>
                        <Badge variant={row.source === "face" ? "default" : "secondary"}>{row.source === "face" ? "Facial" : "Manual"}</Badge>
                        {row.edit_reason && <Badge variant="secondary" title={row.edit_reason}>Corrigido</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {row.employee_id && row.source === "face" && (
                          <Button variant="ghost" size="icon" title="Fotos e local" onClick={() => setPhotosOf(row)}><Camera className="h-4 w-4" /></Button>
                        )}
                        <Button variant="ghost" size="icon" title="Corrigir" onClick={() => openEdit(row)}><Edit className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" title="Excluir" onClick={() => { setDeleteReason(""); setDeleting(row); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {visibleRows.length > 0 && (
        <p className="text-right text-sm text-muted-foreground">
          {visibleRows.length} registro(s) • Total {totalHours.toFixed(1)}h • Extra {totalOvertime.toFixed(1)}h
        </p>
      )}

      {/* Novo / corrigir */}
      <Dialog open={!!editing} onOpenChange={(open) => { if (!open) setEditing(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Lançamento manual de ponto" : "Corrigir registro de ponto"}</DialogTitle>
            <DialogDescription>{editing === "new" ? "Fica marcado como Manual." : "A correção fica registrada com o seu nome e o motivo."}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1">
              <Label>Funcionário</Label>
              <Select value={form.employee_id} onValueChange={(value) => setForm({ ...form, employee_id: value })} disabled={editing !== "new" && !!form.employee_id}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{(editing === "new" ? activeEmployees : employees).map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label>Data</Label><Input type="date" value={form.date} disabled={editing !== "new"} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
            <div className="space-y-1">
              <Label>Situação</Label>
              <Select value={form.status} onValueChange={(value) => setForm({ ...form, status: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(STATUS_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {timeField("check_in_time", "Entrada")}
            {timeField("check_out_time", "Saída")}
            {timeField("break_start_time", "Início do intervalo")}
            {timeField("break_end_time", "Fim do intervalo")}
            <div className="col-span-2 space-y-1"><Label>Observações</Label><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            {editing !== "new" && (
              <div className="col-span-2 space-y-1"><Label>Motivo da correção *</Label><Textarea rows={2} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditing(null)}>Cancelar</Button>
            <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>{saveMutation.isPending ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Excluir */}
      <Dialog open={!!deleting} onOpenChange={(open) => { if (!open) setDeleting(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Excluir registro de ponto</DialogTitle>
            <DialogDescription>
              {deleting ? `${employeeOf(deleting)?.name ?? "Funcionário"} • ${fmtDate(deleting.date)}. A exclusão fica anotada no histórico do funcionário.` : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1"><Label>Motivo da exclusão *</Label><Textarea rows={2} value={deleteReason} onChange={(e) => setDeleteReason(e.target.value)} /></div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleting(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={() => deleteMutation.mutate()} disabled={deleteMutation.isPending}>Excluir</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Fotos e local */}
      <Dialog open={!!photosOf} onOpenChange={(open) => { if (!open) setPhotosOf(null); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Batidas do dia</DialogTitle>
            <DialogDescription>{photosOf ? `${employeeOf(photosOf)?.name ?? ""} • ${fmtDate(photosOf.date)}` : ""}</DialogDescription>
          </DialogHeader>
          {punches.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma batida facial neste dia.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {punches.map((punch) => (
                <div key={punch.id} className="space-y-1 rounded-xl border p-2 text-xs">
                  {punch.photoUrl
                    ? <img src={punch.photoUrl} alt={`Foto da batida: ${PUNCH_LABELS[punch.punch_type]}`} className="aspect-[4/3] w-full rounded-lg object-cover" />
                    : <div className="flex aspect-[4/3] w-full items-center justify-center rounded-lg bg-muted text-muted-foreground">Sem foto</div>}
                  <p className="font-semibold">{PUNCH_LABELS[punch.punch_type]} • {brazilDateTime(new Date(punch.punched_at)).time.slice(0, 5)}</p>
                  <p className="text-muted-foreground">{punch.device === "kiosk" ? "Tablet" : "Celular"}{punch.match_distance != null ? ` • semelhança ${Math.max(0, Math.round((1 - Number(punch.match_distance)) * 100))}%` : ""}</p>
                  {punch.latitude != null && punch.longitude != null ? (
                    <a className="flex items-center gap-1 text-primary underline" target="_blank" rel="noreferrer"
                      href={`https://www.google.com/maps?q=${punch.latitude},${punch.longitude}`}>
                      <MapPin className="h-3 w-3" /> Ver no mapa
                    </a>
                  ) : <p className="text-muted-foreground">Sem localização</p>}
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Jornada */}
      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Jornada do funcionário</DialogTitle>
            <DialogDescription>Usada para calcular hora extra e atraso. Sem cadastro, vale 8 horas por dia e 10 minutos de tolerância.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1">
              <Label>Funcionário</Label>
              <Select value={scheduleForm.employee_id} onValueChange={pickScheduleEmployee}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{activeEmployees.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label>Horas por dia</Label><Input type="number" step="0.5" min="1" max="24" value={scheduleForm.daily_hours} onChange={(e) => setScheduleForm({ ...scheduleForm, daily_hours: e.target.value })} /></div>
            <div className="space-y-1"><Label>Tolerância de atraso (min)</Label><Input type="number" min="0" value={scheduleForm.late_tolerance_min} onChange={(e) => setScheduleForm({ ...scheduleForm, late_tolerance_min: e.target.value })} /></div>
            <div className="col-span-2 space-y-1"><Label>Horário de entrada (opcional)</Label><Input type="time" value={scheduleForm.start_time} onChange={(e) => setScheduleForm({ ...scheduleForm, start_time: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setScheduleOpen(false)}>Cancelar</Button>
            <Button onClick={() => scheduleMutation.mutate()} disabled={scheduleMutation.isPending}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
