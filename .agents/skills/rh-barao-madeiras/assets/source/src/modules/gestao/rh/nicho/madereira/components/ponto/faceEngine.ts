// Motor de leitura de rosto (roda no navegador). A biblioteca e os modelos só
// são carregados quando uma tela de ponto abre a câmera.
const MODEL_URL = "/models/face";

type FaceApi = typeof import("@vladmandic/face-api");
let enginePromise: Promise<FaceApi> | null = null;

export function loadFaceEngine(): Promise<FaceApi> {
  if (!enginePromise) {
    enginePromise = (async () => {
      const faceapi = await import("@vladmandic/face-api");
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      ]);
      return faceapi;
    })().catch((error) => {
      enginePromise = null;
      throw error;
    });
  }
  return enginePromise;
}

export interface FaceReading {
  descriptor: number[];
  /** abertura média dos olhos (quanto menor, mais fechados) */
  eyeOpenness: number;
  /** largura do rosto em relação à largura do vídeo (0 a 1) */
  faceRatio: number;
}

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const eyeRatio = (eye: { x: number; y: number }[]) =>
  (dist(eye[1], eye[5]) + dist(eye[2], eye[4])) / (2 * dist(eye[0], eye[3]) || 1);

export async function readFace(faceapi: FaceApi, video: HTMLVideoElement): Promise<FaceReading | null> {
  const result = await faceapi
    .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 }))
    .withFaceLandmarks()
    .withFaceDescriptor();
  if (!result) return null;
  const left = result.landmarks.getLeftEye();
  const right = result.landmarks.getRightEye();
  return {
    descriptor: Array.from(result.descriptor),
    eyeOpenness: (eyeRatio(left) + eyeRatio(right)) / 2,
    faceRatio: result.detection.box.width / (video.videoWidth || 1),
  };
}

/** Foto JPEG (base64, sem prefixo) do quadro atual da câmera. */
export function snapshotJpeg(video: HTMLVideoElement, width = 480): string {
  const canvas = document.createElement("canvas");
  const ratio = (video.videoHeight || 3) / (video.videoWidth || 4);
  canvas.width = width;
  canvas.height = Math.round(width * ratio);
  canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.7).replace(/^data:image\/jpeg;base64,/, "");
}

export interface GeoPoint { latitude: number; longitude: number; accuracy: number }

export function getLocation(timeoutMs = 8000): Promise<GeoPoint | null> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60000 },
    );
  });
}
