// Edge Function: rh-face-punch
// Registra uma batida de ponto por reconhecimento facial (somente Madeiras).
// kiosk  = tablet fixo, aberto por um gestor; identifica entre todos os cadastrados.
// mobile = celular do funcionário; confere apenas com o cadastro dele.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, decodeJpeg, json, resolveRhContext } from "../_shared/rhFaceAuth.ts";
import {
  brazilDateTime, computeDayHours, findBestMatch, isAcceptedMatch, isLate, isTooSoon, isValidDescriptor,
  nextPunchType, PUNCH_LABELS, type FaceCandidate, type PunchType,
} from "../_shared/punchRules.ts";

const BUCKET = "hr-time-photos";
const TIME_COLUMN: Record<PunchType, string> = {
  in: "check_in_time", break_start: "break_start_time", break_end: "break_end_time", out: "check_out_time",
};

const num = (value: unknown): number | null => {
  const n = Number(value);
  return value != null && value !== "" && Number.isFinite(n) ? n : null;
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { success: false, error: "Método não permitido" });

  try {
    const body = await req.json().catch(() => ({}));
    const { mode, companyId, descriptor, photoBase64 } = body ?? {};
    const latitude = num(body?.latitude);
    const longitude = num(body?.longitude);
    const accuracy = num(body?.accuracy);

    if (mode !== "kiosk" && mode !== "mobile") return json(400, { success: false, error: "Modo inválido" });
    if (!isValidDescriptor(descriptor)) return json(400, { success: false, error: "Leitura do rosto inválida" });
    const photo = decodeJpeg(photoBase64);
    if (!photo) return json(400, { success: false, error: "Foto da batida inválida" });

    const ctx = await resolveRhContext(req, companyId);
    if (ctx instanceof Response) return ctx;

    if (mode === "kiosk" && !ctx.canManage) {
      return json(403, { success: false, error: "O tablet de ponto precisa ser aberto por um gestor" });
    }
    if (mode === "mobile") {
      if (!ctx.employeeId) {
        return json(200, { success: false, reason: "no_employee", error: "Seu usuário não está ligado a um cadastro de funcionário. Procure o RH." });
      }
      if (latitude == null || longitude == null) {
        return json(200, { success: false, reason: "no_location", error: "Ative a localização do celular para bater o ponto." });
      }
    }

    const { data: rows, error: listError } = await ctx.admin.rpc("rh_face_list", { _company: companyId });
    if (listError) throw listError;
    let candidates: FaceCandidate[] = ((rows ?? []) as { employee_id: string; descriptors: number[][] }[])
      .map((r) => ({ employeeId: r.employee_id, descriptors: Array.isArray(r.descriptors) ? r.descriptors : [] }));
    if (mode === "mobile") candidates = candidates.filter((c) => c.employeeId === ctx.employeeId);
    if (candidates.length === 0) {
      return json(200, { success: false, reason: "not_enrolled", error: mode === "mobile" ? "Seu rosto ainda não foi cadastrado. Procure o RH." : "Nenhum rosto cadastrado nesta empresa." });
    }

    const match = findBestMatch(descriptor, candidates);
    if (!isAcceptedMatch(match, mode === "kiosk")) {
      return json(200, { success: false, reason: "no_match", error: "Rosto não reconhecido. Tente novamente." });
    }
    const employeeId = match!.employeeId;

    const now = new Date();
    const { date, time } = brazilDateTime(now);

    const { data: dayData, error: dayError } = await ctx.admin.rpc("rh_punch_day", { _employee: employeeId, _date: date });
    if (dayError) throw dayError;
    const day = (dayData ?? {}) as {
      employee_name?: string; punches?: { type: PunchType; at: string }[];
      daily_hours?: number; start_time?: string | null; late_tolerance_min?: number;
    };
    const punches = day.punches ?? [];
    const employeeName = day.employee_name ?? "Funcionário";

    if (punches.length > 0 && isTooSoon(punches[punches.length - 1].at, now)) {
      return json(200, { success: false, reason: "too_soon", employeeName, error: "Batida já registrada há menos de 1 minuto." });
    }
    const type = nextPunchType(punches.map((p) => p.type));
    if (!type) {
      return json(200, { success: false, reason: "day_complete", employeeName, error: "As 4 batidas de hoje já foram registradas." });
    }

    const photoPath = `${companyId}/${employeeId}/${date}/${type}-${now.getTime()}.jpg`;
    const { error: upError } = await ctx.admin.storage.from(BUCKET).upload(photoPath, photo, { contentType: "image/jpeg" });
    if (upError) {
      console.error("[rh-face-punch] upload:", upError);
      return json(500, { success: false, error: "Não foi possível guardar a foto da batida" });
    }

    const times: Record<string, string | null> = { check_in_time: null, break_start_time: null, break_end_time: null, check_out_time: null };
    for (const p of punches) times[TIME_COLUMN[p.type]] = brazilDateTime(new Date(p.at)).time;
    times[TIME_COLUMN[type]] = time;
    const { total, overtime } = computeDayHours(times, Number(day.daily_hours ?? 8));
    const status = isLate(times.check_in_time, day.start_time, Number(day.late_tolerance_min ?? 10)) ? "late" : "present";

    const { error: regError } = await ctx.admin.rpc("rh_punch_register", {
      _employee: employeeId, _company: companyId, _date: date, _type: type, _at: now.toISOString(), _device: mode,
      _distance: Math.round(match!.distance * 10000) / 10000, _photo_path: photoPath,
      _lat: latitude, _lng: longitude, _acc: accuracy, _by: ctx.userId,
      _check_in: times.check_in_time, _break_start: times.break_start_time, _break_end: times.break_end_time,
      _check_out: times.check_out_time, _total: total, _overtime: overtime, _status: status,
    });
    if (regError) {
      await ctx.admin.storage.from(BUCKET).remove([photoPath]);
      if ((regError as { code?: string }).code === "23505") {
        return json(200, { success: false, reason: "duplicate", employeeName, error: "Esta batida já foi registrada." });
      }
      throw regError;
    }

    return json(200, { success: true, employeeName, punchType: type, punchLabel: PUNCH_LABELS[type], date, time });
  } catch (error) {
    console.error("[rh-face-punch] erro:", error);
    return json(500, { success: false, error: "Não foi possível registrar o ponto" });
  }
});
