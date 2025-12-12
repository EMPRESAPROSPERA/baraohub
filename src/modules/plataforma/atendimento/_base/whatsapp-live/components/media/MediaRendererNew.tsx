import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Download, Eye, FileText, Image, Loader2, Music, Video } from "lucide-react";
import { LiveMsg } from "@/modules/plataforma/atendimento/_base/whatsapp-live/types/LiveMsg";
import { getMediaType } from "../../utils";
import { MediaDecryptionService } from "../../services/mediaDecryptionService";
import { useActiveInstance } from "@/integrations/evolution";
import { isWhatsAppCdnHost, safePreviewSrc } from "../../utils/safePreview";
import { debug } from '@/core/modules/debug-control';
import { SafeImage } from "@/core/ui/library/SafeImage";

interface MediaRendererProps {
  message: LiveMsg;
  onViewMedia: (url: string, type: string, fileName?: string) => void;
  className?: string;
}

export function MediaRenderer({ message, onViewMedia, className = "" }: MediaRendererProps) {
  const mediaType = getMediaType(message);
  const [inView, setInView] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const { activeInstance } = useActiveInstance();
  const resolvedInstance = activeInstance?.instance_name || message.instance || "";

  const messageId =
    (message as unknown)?.id ||
    (message as unknown)?.key?.id ||
    `${(message as unknown)?.timestamp || Date.now()}`;

  const previewUrl = message.mediaUrl;

  // ---- DETEC��O DE WHATSAPP CDN (pps.whatsapp.net / mmg.whatsapp.net etc.)
  const isWhatsAppCdn = (() => {
    if (!previewUrl) return false;
    try {
      const host = new URL(previewUrl).hostname.toLowerCase();
      const isWhatsApp = host.endsWith(".whatsapp.net");
      if (isWhatsApp) {
        debug.api('WhatsApp CDN detectado', { 
          host, 
          fullUrl: previewUrl.slice(0, 80) + '...',
          mediaType 
        });
      }
      return isWhatsApp;
    } catch {
      return false;
    }
  })();

  // IntersectionObserver para lazy loading
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => setInView(e.isIntersecting)),
      { threshold: 0.1 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (!message.mediaUrl || !mediaType) return null;

  // -------- a��es
  const decryptAndGetUrl = async (): Promise<string> => {
    setIsDownloading(true);
    setDownloadError(null);
    try {
      debug.api('Iniciando descriptografia de m�dia', {
        mediaUrl: message.mediaUrl?.slice(0, 80) + '...',
        instance: resolvedInstance,
        mediaType
      });
      
      const res = await MediaDecryptionService.decryptMediaUrl(
        message.mediaUrl!,
        resolvedInstance,
        message.raw
      );
      
      if (!res.success || !res.decryptedUrl) {
        debug.error('Falha na descriptografia', res.error);
        throw new Error(res.error || "Falha na descriptografia");
      }
      
      debug.api('Descriptografia conclu�da', {
        success: true,
        decryptedUrl: res.decryptedUrl.slice(0, 80) + '...'
      });
      
      return res.decryptedUrl;
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownload = async () => {
    if (isDownloading) return;
    try {
      const url = await decryptAndGetUrl();
      downloadFile(url, message.fileName || `media_${Date.now()}`);
    } catch (e: unknown) {
      setDownloadError(e?.message || "Erro no download");
    }
  };

  const handleViewDecrypted = async () => {
    if (isDownloading) return;
    try {
      const url = await decryptAndGetUrl();
      onViewMedia(url, mediaType, message.fileName || message.caption || undefined);
    } catch (e: unknown) {
      setDownloadError(e?.message || "Erro ao abrir m�dia");
    }
  };

  const handleImagePreviewRaw = () => {
    onViewMedia(previewUrl!, mediaType, message.fileName || message.caption || undefined);
  };

  const downloadFile = (url: string, filename: string) => {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getMediaIcon = () => {
    switch (mediaType) {
      case "image":
        return <Image className="w-4 h-4" />;
      case "video":
        return <Video className="w-4 h-4" />;
      case "audio":
        return <Music className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const getMediaLabel = () => {
    switch (mediaType) {
      case "image":
        return "Imagem";
      case "video":
        return "V�deo";
      case "audio":
        return "�udio";
      default:
        return "Documento";
    }
  };

  // Usar SafePreview para controlar requisi��es
  const previewSrc = safePreviewSrc(previewUrl, inView);

  const renderPreview = () => {
    // ===== IMAGEM =====
    if (mediaType === "image") {
      // Se preview bloqueado pelo SafePreview (WhatsApp CDN)
      if (!previewSrc && previewUrl && isWhatsAppCdnHost(previewUrl)) {
        debug.api('Preview bloqueado para WhatsApp CDN', {
          url: previewUrl.slice(0, 80) + '...',
          reason: 'Evitando erro 403'
        });
        return (
          <div className="relative flex items-center gap-2 p-2 bg-muted/30 dark:bg-muted/20 rounded-lg border max-w-[320px]">
            <div className="flex-shrink-0 w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <Image className="w-5 h-5 text-blue-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm">Imagem</p>
              {!!message.fileName && (
                <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 truncate">{message.fileName}</p>
              )}
              <p className="text-[11px] text-gray-400">Pr�via bloqueada pelo CDN</p>
            </div>
            <div className="flex gap-1">
              <Button
                size="sm"
                variant="secondary"
                onClick={handleViewDecrypted}
                disabled={isDownloading}
              >
                {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />}
              </Button>
              <Button size="sm" variant="outline" onClick={handleDownload} disabled={isDownloading}>
                {isDownloading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
              </Button>
            </div>
            {downloadError && (
              <div className="absolute top-full left-0 right-0 bg-red-500 text-white text-xs p-1 rounded mt-1">
                {downloadError}
              </div>
            )}
          </div>
        );
      }

      // caso comum (n�o-whatsapp.net): mostrar preview direto
      return (
        <div className="relative group">
          <SafeImage
            src={previewSrc}
            alt={message.fileName || "Imagem"}
            className="max-w-[260px] h-auto max-h-64 object-contain rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            onClick={handleImagePreviewRaw}
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.style.display = "none";
              if (target.parentElement) {
                target.parentElement.innerHTML =
                  '<div class="flex items-center justify-center bg-muted/50 dark:bg-muted/30 text-muted-foreground dark:text-muted-foreground/70 min-h-[120px] rounded-lg text-xs">Preview indispon�vel</div>';
              }
            }}
            whatsappFallback={
              <div className="flex items-center justify-center bg-muted/50 dark:bg-muted/30 text-muted-foreground dark:text-muted-foreground/70 min-h-[120px] rounded-lg text-xs max-w-[260px]">
                <div className="text-center">
                  <div className="text-lg mb-1">??</div>
                  <div>Preview bloqueado</div>
                  <div className="text-xs mt-1">WhatsApp CDN</div>
                </div>
              </div>
            }
          />
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
            <Button size="icon" variant="secondary" className="h-7 w-7 rounded-full" onClick={handleImagePreviewRaw}>
              <Eye className="w-4 h-4" />
            </Button>
            <Button
              size="icon"
              variant="secondary"
              className="h-7 w-7 rounded-full"
              onClick={handleDownload}
              disabled={isDownloading}
            >
              {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            </Button>
          </div>
          {downloadError && (
            <div className="absolute bottom-2 left-2 right-2 bg-red-500 text-white text-xs p-1 rounded">
              {downloadError}
            </div>
          )}
        </div>
      );
    }

    // ===== V�DEO ===== (sem auto-preview para whatsapp.net; usa descriptografia sob demanda)
    if (mediaType === "video") {
      return (
        <div className="relative group max-w-[320px]">
          {/* se previewSrc existir (n�o whatsapp.net), tentamos thumb simples */}
          {previewSrc ? (
            <SafeImage
              src={previewSrc}
              alt={message.fileName || "V�deo"}
              className="max-w-[320px] max-h-72 object-cover rounded-lg"
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = "none";
                if (target.parentElement) {
                  target.parentElement.innerHTML =
                    '<div class="flex items-center justify-center bg-gray-900 text-white min-h-[120px] rounded-lg"><div class="text-center"><div class="w-8 h-8 mx-auto mb-2">??</div><div class="text-xs">V�deo</div></div></div>';
                }
              }}
              whatsappFallback={
                <div className="flex items-center justify-center bg-gray-900 text-white min-h-[120px] rounded-lg max-w-[320px]">
                  <div className="text-center">
                    <div className="w-8 h-8 mx-auto mb-2">??</div>
                    <div className="text-xs">V�deo (preview bloqueado)</div>
                  </div>
                </div>
              }
            />
          ) : (
            <div className="flex items-center justify-center bg-gray-900 text-white min-h-[120px] rounded-lg">
              <div className="text-center">
                <div className="w-8 h-8 mx-auto mb-2">??</div>
                <div className="text-xs">V�deo</div>
              </div>
            </div>
          )}

          <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-lg gap-2">
            <Button
              size="icon"
              className="w-12 h-12 rounded-full bg-white/20 hover:bg-white/30"
              onClick={handleViewDecrypted}
              disabled={isDownloading}
              title="Visualizar"
            >
              {isDownloading ? <Loader2 className="w-6 h-6 animate-spin text-white" /> : <Eye className="w-6 h-6 text-white" />}
            </Button>
            <Button
              size="icon"
              className="w-12 h-12 rounded-full bg-white/20 hover:bg-white/30"
              onClick={handleDownload}
              disabled={isDownloading}
              title="Baixar"
            >
              {isDownloading ? <Loader2 className="w-6 h-6 animate-spin text-white" /> : <Download className="w-6 h-6 text-white" />}
            </Button>
          </div>
          {downloadError && (
            <div className="absolute bottom-2 left-2 right-2 bg-red-500 text-white text-xs p-1 rounded">
              {downloadError}
            </div>
          )}
        </div>
      );
    }

    // ===== �UDIO ===== (sem auto-preview; s� a��es)
    if (mediaType === "audio") {
      return (
        <div className="relative flex items-center gap-3 p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border max-w-[280px]">
          <div className="flex-shrink-0 w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
            <Music className="w-5 h-5 text-blue-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm text-foreground dark:text-foreground">�udio</p>
            {!!message.fileName && <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 truncate">{message.fileName}</p>}
          </div>
          <div className="flex gap-1">
            <Button onClick={handleViewDecrypted} size="sm" variant="secondary" disabled={isDownloading}>
              {isDownloading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Eye className="w-4 h-4 mr-1" />}
              Ouvir
            </Button>
            <Button onClick={handleDownload} size="sm" variant="outline" disabled={isDownloading}>
              {isDownloading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Download className="w-4 h-4 mr-1" />}
              Baixar
            </Button>
          </div>
          {downloadError && (
            <div className="absolute top-full left-0 right-0 bg-red-500 text-white text-xs p-1 rounded mt-1">
              {downloadError}
            </div>
          )}
        </div>
      );
    }

    // ===== DOCUMENTOS =====
    return (
      <div className="relative flex items-center gap-3 p-3 bg-muted/30 dark:bg-muted/20 rounded-lg border max-w-[320px]">
        <div className="flex-shrink-0 w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
          {getMediaIcon()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm">{getMediaLabel()}</p>
          {!!message.fileName && <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 truncate">{message.fileName}</p>}
          {!!message.fileSize && <p className="text-xs text-gray-400">{Math.round(message.fileSize / 1024)} KB</p>}
        </div>
        <Button onClick={handleDownload} size="sm" variant="outline" disabled={isDownloading}>
          {isDownloading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Download className="w-4 h-4 mr-1" />}
          {isDownloading ? "Baixando..." : "Baixar"}
        </Button>
        {downloadError && (
          <div className="absolute top-full left-0 right-0 bg-red-500 text-white text-xs p-1 rounded mt-1">
            {downloadError}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`media-renderer ${className}`} ref={rootRef}>
      {renderPreview()}
    </div>
  );
}

