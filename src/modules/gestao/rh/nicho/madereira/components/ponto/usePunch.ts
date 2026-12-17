import { supabase } from "@/integrations/supabase/client";
import type { FaceCapture } from "./FaceCamera";
import type { GeoPoint } from "./faceEngine";

export interface PunchResult {
  success: boolean;
  reason?: string;
  error?: string;
  employeeName?: string;
  punchLabel?: string;
  time?: string;
}

export async function sendPunch(mode: "kiosk" | "mobile", companyId: string, capture: FaceCapture, location: GeoPoint | null): Promise<PunchResult> {
  const { data, error } = await supabase.functions.invoke("rh-face-punch", {
    body: {
      mode, companyId, descriptor: capture.descriptor, photoBase64: capture.photoBase64,
      latitude: location?.latitude ?? null, longitude: location?.longitude ?? null, accuracy: location?.accuracy ?? null,
    },
  });
  if (error) {
    let message = "Não foi possível registrar o ponto. Verifique a internet e tente de novo.";
    try {
      const body = await (error as { context?: Response }).context?.json();
      if (body?.error) message = body.error;
    } catch { /* mantém mensagem padrão */ }
    return { success: false, reason: "error", error: message };
  }
  return data as PunchResult;
}
