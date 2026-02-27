import { evo } from "./base";
import { SendMessagePayload, SendMessageResponse } from "./types";

export async function sendText(payload: SendMessagePayload): Promise<SendMessageResponse> {
  const { data } = await evo.post(`/message/sendText/${payload.instance}`, {
    number: payload.to,
    text: payload.message,
  });
  return data;
}

export async function sendMedia(payload: {
  instance: string;
  to: string;
  media: {
    url: string;
    type: 'image' | 'video' | 'audio' | 'document';
    caption?: string;
  };
}): Promise<SendMessageResponse> {
  const { data } = await evo.post(`/message/sendMedia/${payload.instance}`, {
    number: payload.to,
    media: payload.media
  });
  return data;
}

export async function fetchMessages(instance: string, params: {
  where: {
    key: {
      remoteJid: string;
    };
  };
  limit?: number;
}) {
  const { data } = await evo.post(`/chat/fetchMessages/${instance}`, params);
  return data as { messages: unknown[]; page: number; total: number };
}
