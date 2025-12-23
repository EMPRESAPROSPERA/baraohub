export type LiveMsg = {
  instance: string;
  msgId: string;
  remoteJid: string | null;
  remoteLid?: string | null; // ✅ NOVO: identificador LID principal
  conversationId?: string; // ✅ UUID interno da conversa no banco
  direction: "in" | "out";
  messageType: "text" | "image" | "audio" | "video" | "document" | "unknown";
  text: string | null;
  mediaUrl: string | null;
  waTs: string; // ISO
  raw?: unknown; // dados brutos da Evolution API para debug
  timestamp?: number; // timestamp alternativo para compatibilidade
  fileName?: string; // nome do arquivo para mídia
  fileSize?: number; // tamanho do arquivo para mídia
  caption?: string; // legenda para mídia
  // dimensões para mídia (imagem/vídeo)
  width?: number;
  height?: number;
  duration?: number; // duração para vídeo/áudio
  // campos auxiliares de descriptografia no client
  decryptionSuccess?: boolean;
  decryptionError?: string;
};

