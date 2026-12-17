import { useEffect, useRef, useState } from "react";
import { Loader2, ScanFace, VideoOff } from "lucide-react";
import { loadFaceEngine, readFace, snapshotJpeg } from "./faceEngine";

export interface FaceCapture {
  descriptor: number[];
  photoBase64: string;
}

interface FaceCameraProps {
  /** Chamado uma vez por captura. Para capturar de novo, mude `resetSignal`. */
  onCapture: (capture: FaceCapture) => void;
  /** Exige uma piscada antes de capturar (prova de presença). */
  requireBlink?: boolean;
  /** Mudar este número rearma a câmera para uma nova captura. */
  resetSignal?: number;
  paused?: boolean;
  className?: string;
}

type Phase = "loading" | "no_face" | "closer" | "blink" | "captured" | "error";

const MESSAGES: Record<Phase, string> = {
  loading: "Preparando a câmera...",
  no_face: "Posicione o rosto dentro da moldura",
  closer: "Aproxime um pouco o rosto",
  blink: "Agora pisque os olhos",
  captured: "Rosto capturado",
  error: "Não foi possível abrir a câmera. Libere a permissão da câmera no navegador.",
};

export function FaceCamera({ onCapture, requireBlink = true, resetSignal = 0, paused = false, className = "" }: FaceCameraProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const onCaptureRef = useRef(onCapture);
  onCaptureRef.current = onCapture;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const armedRef = useRef(true);
  const blinkRef = useRef({ maxOpen: 0, closed: false, blinked: false });

  useEffect(() => {
    armedRef.current = true;
    blinkRef.current = { maxOpen: 0, closed: false, blinked: false };
    setPhase((current) => (current === "captured" ? "no_face" : current));
  }, [resetSignal]);

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;

    (async () => {
      try {
        const [faceapi, media] = await Promise.all([
          loadFaceEngine(),
          navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false }),
        ]);
        stream = media;
        if (cancelled) return;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = media;
        await video.play();
        setPhase("no_face");

        const tick = async () => {
          if (cancelled) return;
          try {
            if (armedRef.current && !pausedRef.current && video.readyState >= 2) {
              const reading = await readFace(faceapi, video);
              if (cancelled) return;
              if (!reading) {
                blinkRef.current = { maxOpen: 0, closed: false, blinked: false };
                setPhase("no_face");
              } else if (reading.faceRatio < 0.18) {
                setPhase("closer");
              } else {
                const blink = blinkRef.current;
                blink.maxOpen = Math.max(blink.maxOpen, reading.eyeOpenness);
                if (requireBlink && !blink.blinked) {
                  if (!blink.closed && reading.eyeOpenness < blink.maxOpen * 0.72) blink.closed = true;
                  else if (blink.closed && reading.eyeOpenness > blink.maxOpen * 0.88) blink.blinked = true;
                  setPhase("blink");
                }
                if (!requireBlink || blink.blinked) {
                  armedRef.current = false;
                  setPhase("captured");
                  onCaptureRef.current({ descriptor: reading.descriptor, photoBase64: snapshotJpeg(video) });
                }
              }
            }
          } catch (error) {
            console.error("[FaceCamera] leitura:", error);
          }
          timer = setTimeout(tick, 120);
        };
        tick();
      } catch (error) {
        console.error("[FaceCamera] câmera:", error);
        if (!cancelled) setPhase("error");
      }
    })();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [requireBlink]);

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-muted aspect-[4/3] ${className}`}>
      <video ref={videoRef} playsInline muted className="h-full w-full object-cover [transform:scaleX(-1)]" />
      {phase !== "error" && phase !== "loading" && (
        <div className={`pointer-events-none absolute inset-[12%] rounded-[45%] border-4 ${phase === "captured" ? "border-primary" : "border-background/80"}`} />
      )}
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-background/85 px-4 py-3 text-center text-sm font-medium text-foreground">
        {phase === "loading" && <Loader2 className="h-4 w-4 animate-spin" />}
        {phase === "error" && <VideoOff className="h-4 w-4 text-destructive" />}
        {phase !== "loading" && phase !== "error" && <ScanFace className="h-4 w-4 text-primary" />}
        <span>{MESSAGES[phase]}</span>
      </div>
    </div>
  );
}
