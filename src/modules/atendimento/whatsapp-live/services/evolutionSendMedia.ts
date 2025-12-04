/**
 * Serviços para envio de mídia via Evolution API
 * Suporta conversão WEBM→OGG e envio multipart
 */

interface SendMediaParams {
  apiBase: string;
  instance: string;
  token: string;
  to: string;
  file: File;
  caption?: string;
}

/**
 * Envia áudio via multipart com conversão WEBM→OGG automática
 */
export async function sendAudioMultipart({ apiBase, instance, token, to, file, caption }: SendMediaParams) {
  let audio = file;
  
  // Converter WEBM para OGG se necessário
  if (/audio\/webm/.test(file.type)) {
    const { webmToOgg } = await import('@/utils/audio/webmToOgg');
    audio = await webmToOgg(file);
  }
  
  const form = new FormData();
  form.append('to', to);
  form.append('mediatype', 'audio');      // manter conforme sua API
  form.append('file', audio, audio.name); // File correto
  form.append('mime', 'audio/ogg');       // garantir OGG
  if (caption) form.append('caption', caption);

  const res = await fetch(`${apiBase}/message/sendMedia/${instance}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  
  if (!res.ok) throw new Error(`sendAudio ${res.status}`);
  return res.json();
}

/**
 * Envia imagem via multipart
 */
export async function sendImageMultipart({ apiBase, instance, token, to, file, caption }: SendMediaParams) {
  const form = new FormData();
  form.append('to', to);
  form.append('mediatype', 'image');
  form.append('file', file, file.name);
  form.append('mime', file.type || 'image/jpeg');
  if (caption) form.append('caption', caption);
  
  const res = await fetch(`${apiBase}/message/sendMedia/${instance}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  
  if (!res.ok) throw new Error(`sendImage ${res.status}`);
  return res.json();
}

/**
 * Serviço genérico de envio de mídia
 * Determina automaticamente se é áudio ou imagem
 */
export async function sendMedia(params: SendMediaParams) {
  const { file } = params;
  
  if (file.type.startsWith('audio/')) {
    return sendAudioMultipart(params);
  } else if (file.type.startsWith('image/')) {
    return sendImageMultipart(params);
  } else {
    throw new Error(`Tipo de arquivo não suportado: ${file.type}`);
  }
}