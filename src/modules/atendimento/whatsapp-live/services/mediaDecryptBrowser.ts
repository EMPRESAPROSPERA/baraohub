// Browser-side WhatsApp media decryption (HKDF + AES-CBC + HMAC), with media-proxy fetch
// deno-lint-ignore-file no-explicit-any
import { SUPABASE_PUBLISHABLE_KEY } from "@/integrations/supabase/client";

export type MediaKind = "image" | "video" | "audio" | "document";

export interface DecryptInput {
  url?: string;
  directPath?: string;
  mediaKey: string; // base64
  mimetype?: string;
  fileSha256?: string | null; // base64
  fileEncSha256?: string | null; // base64
  kind: MediaKind;
}

export interface DecryptResult {
  blobUrl: string;
  bytes: Uint8Array;
  verified: {
    mac: boolean;
    fileSha256: boolean | null;
    fileEncSha256: boolean | null;
  };
}

function b64ToBytes(b64: string) {
  const bin = atob(b64.replace(/-/g, "+").replace(/_/g, "/"));
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return buf;
}

function bytesToB64(u8: Uint8Array) {
  let s = "";
  for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
  return btoa(s).replace(/[+]/g, "-").replace(/[/]/g, "_");
}

async function sha256(bytes: Uint8Array) {
  const d = await crypto.subtle.digest("SHA-256", bytes);
  return new Uint8Array(d);
}

async function hmacSha256(keyBytes: Uint8Array, data: Uint8Array) {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, data);
  return new Uint8Array(sig);
}

function hkdfInfo(kind: MediaKind) {
  const text =
    kind === "image" ? "WhatsApp Image Keys" :
    kind === "video" ? "WhatsApp Video Keys" :
    kind === "audio" ? "WhatsApp Audio Keys" :
    "WhatsApp Document Keys";
  return new TextEncoder().encode(text);
}

async function hkdf(mediaKey: Uint8Array, info: Uint8Array, length: number) {
  const salt = new Uint8Array(32);
  const prk = await hmacSha256(salt, mediaKey);
  const out = new Uint8Array(length);
  let prev = new Uint8Array(0);
  let pos = 0, ctr = 1;
  while (pos < length) {
    const input = new Uint8Array(prev.length + info.length + 1);
    input.set(prev, 0);
    input.set(info, prev.length);
    input[input.length - 1] = ctr++;
    prev = await hmacSha256(prk, input);
    const take = Math.min(prev.length, length - pos);
    out.set(prev.subarray(0, take), pos);
    pos += take;
  }
  return out;
}

async function deriveKeys(mediaKeyB64: string, kind: MediaKind) {
  const material = await hkdf(b64ToBytes(mediaKeyB64), hkdfInfo(kind), 112);
  return {
    iv: material.subarray(0, 16),
    cipher: material.subarray(16, 48),
    macKey: material.subarray(48, 80),
  };
}

function concat(a: Uint8Array, b: Uint8Array) {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0); out.set(b, a.length);
  return out;
}

async function aesCbcPkcs7Decrypt(keyBytes: Uint8Array, iv: Uint8Array, data: Uint8Array) {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "AES-CBC" }, false, ["decrypt"]);
  const out = await crypto.subtle.decrypt({ name: "AES-CBC", iv }, key, data);
  return new Uint8Array(out);
}

function normalizeB64(b64: string) {
  return b64.replace(/[+]/g, "-").replace(/[/]/g, "_");
}

async function fetchEncryptedBytes(input: DecryptInput, mediaProxyBase: string) {
  const rawUrl = input.url || (input.directPath ? `https://mmg.whatsapp.net${input.directPath}` : null);
  if (!rawUrl) throw new Error("Nenhuma URL ou directPath informado para mídia");
  
  const resp = await fetch(mediaProxyBase, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      apikey: SUPABASE_PUBLISHABLE_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ url: rawUrl })
  });
  if (!resp.ok) throw new Error(`Falha ao baixar mídia: ${resp.status} ${resp.statusText}`);
  const buf = new Uint8Array(await resp.arrayBuffer());
  return { encBytes: buf };
}

export async function decryptToBlobUrl(input: DecryptInput, mediaProxyBase: string): Promise<DecryptResult> {
  const { encBytes } = await fetchEncryptedBytes(input, mediaProxyBase);
  const { iv, cipher, macKey } = await deriveKeys(input.mediaKey, input.kind);
  if (encBytes.length <= 10) throw new Error("Arquivo cifrado muito curto");
  const macTag = encBytes.subarray(encBytes.length - 10);
  const cipherText = encBytes.subarray(0, encBytes.length - 10);

  const macFull = await hmacSha256(macKey, concat(iv, cipherText));
  const macOk = bytesEq(macTag, macFull.subarray(0, 10));

  let plain: Uint8Array;
  if (macOk) {
    plain = await aesCbcPkcs7Decrypt(cipher, iv, cipherText);
  } else {
    // rare fallback
    try {
      plain = await aesCbcPkcs7Decrypt(cipher, iv, encBytes);
    } catch {
      throw new Error("MAC inválido e fallback falhou – mídia corrompida");
    }
  }

  const plainShaB64 = bytesToB64(await sha256(plain));
  const encShaB64 = bytesToB64(await sha256(encBytes));
  const okPlain = input.fileSha256 ? (normalizeB64(input.fileSha256) === plainShaB64) : null;
  const okEnc = input.fileEncSha256 ? (normalizeB64(input.fileEncSha256) === encShaB64) : null;

  const blob = new Blob([plain], { type: input.mimetype || guessMime(input.kind) });
  const blobUrl = URL.createObjectURL(blob);
  return { blobUrl, bytes: plain, verified: { mac: macOk, fileSha256: okPlain, fileEncSha256: okEnc } };
}

function bytesEq(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function guessMime(kind: MediaKind) {
  switch (kind) {
    case "image": return "image/jpeg";
    case "video": return "video/mp4";
    case "audio": return "audio/ogg";
    case "document": return "application/octet-stream";
  }
}

// Helper para montar resultado com verificações já calculadas, caso precise em outros fluxos
function toResult(
  plain: Uint8Array,
  input: DecryptInput,
  macOk: boolean,
  plainShaB64?: string,
  encShaB64?: string
): DecryptResult {
  const blob = new Blob([plain], { type: input.mimetype || guessMime(input.kind) });
  const blobUrl = URL.createObjectURL(blob);
  const okPlain = input.fileSha256 && plainShaB64 ? (normalizeB64(input.fileSha256) === plainShaB64) : null;
  const okEnc = input.fileEncSha256 && encShaB64 ? (normalizeB64(input.fileEncSha256) === encShaB64) : null;
  return { blobUrl, bytes: plain, verified: { mac: macOk, fileSha256: okPlain, fileEncSha256: okEnc } };
}


