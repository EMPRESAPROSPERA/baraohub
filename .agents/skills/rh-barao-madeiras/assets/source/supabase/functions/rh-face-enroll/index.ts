// Edge Function: rh-face-enroll
// Cadastra ou remove o rosto de um funcionário (somente gestores, somente Madeiras).
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, decodeJpeg, json, resolveRhContext, UUID_RE } from "../_shared/rhFaceAuth.ts";
import { isValidDescriptor } from "../_shared/punchRules.ts";

const BUCKET = "hr-time-photos";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { success: false, error: "Método não permitido" });

  try {
    const body = await req.json().catch(() => ({}));
    const { action, companyId, employeeId, descriptors, photoBase64, consentAccepted } = body ?? {};

    const ctx = await resolveRhContext(req, companyId);
    if (ctx instanceof Response) return ctx;
    if (!ctx.canManage) return json(403, { success: false, error: "Apenas gestores podem cadastrar rostos" });
    if (typeof employeeId !== "string" || !UUID_RE.test(employeeId)) {
      return json(400, { success: false, error: "Funcionário inválido" });
    }

    if (action === "remove") {
      const { data: path, error } = await ctx.admin.rpc("rh_face_delete", { _employee: employeeId, _company: companyId });
      if (error) throw error;
      if (path) await ctx.admin.storage.from(BUCKET).remove([path as string]);
      return json(200, { success: true });
    }

    if (action !== "enroll") return json(400, { success: false, error: "Ação inválida" });
    if (consentAccepted !== true) {
      return json(400, { success: false, error: "O termo de consentimento precisa ser aceito pelo funcionário" });
    }
    if (!Array.isArray(descriptors) || descriptors.length < 3 || descriptors.length > 5 || !descriptors.every(isValidDescriptor)) {
      return json(400, { success: false, error: "São necessárias 3 capturas válidas do rosto" });
    }

    let photoPath: string | null = null;
    const photo = decodeJpeg(photoBase64);
    if (photo) {
      photoPath = `${companyId}/${employeeId}/cadastro/rosto-${Date.now()}.jpg`;
      const { error: upError } = await ctx.admin.storage.from(BUCKET).upload(photoPath, photo, { contentType: "image/jpeg", upsert: true });
      if (upError) {
        console.error("[rh-face-enroll] upload:", upError);
        photoPath = null;
      }
    }

    const { error } = await ctx.admin.rpc("rh_face_upsert", {
      _employee: employeeId, _company: companyId, _descriptors: descriptors, _photo_path: photoPath, _by: ctx.userId,
    });
    if (error) throw error;
    return json(200, { success: true });
  } catch (error) {
    console.error("[rh-face-enroll] erro:", error);
    return json(500, { success: false, error: "Não foi possível salvar o cadastro do rosto" });
  }
});
