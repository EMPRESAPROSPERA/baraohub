import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Download, Eye, FileText, Image, Loader2, Music, Play, Video } from "lucide-react";
import { LiveMsg } from "@/modules/plataforma/atendimento/_base/whatsapp-live/types/LiveMsg";
import { getMediaType } from "../../utils";
import { MediaDecryptionService } from "../../services/mediaDecryptionService";
import { fetchObjectUrl, revokeObjectUrl } from "../../utils/fetchObjectUrl";
import { mediaCache } from "../../utils/mediaCache";
import { debug } from '@/core/modules/debug-control';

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

  // Estado para gerenciar object URL de preview
  const [previewState, setPreviewState] = useState<{
    objectUrl: string | null;
    loading: boolean;
    error: string | null;
  }>({
    objectUrl: null,
    loading: false,
    error: null
  });

  // Cache global gerenciado em mediaCache.ts

  // Detectar se URL precisa de descriptografia
  const needsDecryption = (url: string): boolean => {
    if (!url) return false;
    try {
      const u = new URL(url);
      const host = u.host.toLowerCase();
      const path = u.pathname;
      
      // mmg.whatsapp.net e caminhos t62 são cifrados
      if (/(^|\.)mmg\.whatsapp\.net$/i.test(host)) return true;
      if (/\/v\/t62\./.test(path) || /\.enc($|[?#])/i.test(path)) return true;
      
      return false;
    } catch {
      return false;
    }
  };

// Detectar tipo de mídia para fetchObjectUrl
  const getMediaKind = (): 'audio' | 'image' | 'video' => {
    switch (mediaType) {
      case 'audio': return 'audio';
      case 'video': return 'video';
      case 'image':
      default: return 'image';
    }
  };

  // Helper para URLs locais (não refazer fetch)
  const isLocalUrl = (u?: string) => !!u && (u.startsWith('blob:') || u.startsWith('data:'));

  // IntersectionObserver para lazy loading
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        setInView(e.isIntersecting);
      }
    }, { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Carregar preview quando inView e houver mediaUrl
  useEffect(() => {
    if (!inView || !message.mediaUrl) {
      setPreviewState({ objectUrl: null, loading: false, error: null });
      return;
    }

    const mediaUrl = message.mediaUrl;

    // ? PRIMEIRO: verificar se já está no cache global
    if (mediaCache.has(mediaUrl)) {
      const cached = mediaCache.get(mediaUrl);
      if (cached && cached.objectUrl) {
        debug.media('?? Média carregada do cache:', mediaUrl.substring(0, 50) + '...');
        setPreviewState({
          objectUrl: cached.objectUrl,
          loading: false,
          error: null
        });
        return;
      }
    }

    // Verificar máximo de tentativas via cache global
    const currentAttempts = mediaCache.getRetryCount(mediaUrl);
    if (currentAttempts >= 3) {
      debug.media('?? Máximo de tentativas atingido para:', mediaUrl.substring(0, 50));
      setPreviewState({ 
        objectUrl: null,
        loading: false,
        error: 'Falha após múltiplas tentativas'
      });
      return;
    }

    let cancelled = false;
    let currentObjectUrl: string | null = null;

    const loadPreview = async () => {
      // Incrementar contador de tentativas no cache global
      mediaCache.incrementRetry(mediaUrl);
      
      setPreviewState(prev => ({ 
        ...prev, 
        loading: true, 
        error: null
      }));

      try {
        let finalUrl = message.mediaUrl!;

        // Se precisa descriptografar, usar MediaDecryptionService
        if (needsDecryption(finalUrl)) {
          debug.media('?? URL cifrada detectada, descriptografando:', finalUrl.substring(0, 50) + '...');
          
          const decryptResult = await MediaDecryptionService.decryptMediaUrl(
            finalUrl,
            message.instance,
            message.raw
          );

          if (decryptResult.success && decryptResult.decryptedUrl) {
            finalUrl = decryptResult.decryptedUrl;
            debug.media('? Descriptografia bem-sucedida');
          } else {
            throw new Error(decryptResult.error || 'Falha na descriptografia');
          }
        }

        // Usar diretamente se já for blob:/data:
        if (isLocalUrl(finalUrl)) {
          if (!cancelled) {
            currentObjectUrl = finalUrl;
            // ? Adicionar ao cache global
            mediaCache.set(mediaUrl, finalUrl);
            setPreviewState({ 
              objectUrl: finalUrl, 
              loading: false, 
              error: null
            });
          }
        } else {
          // ? CORREÇÃO: Verificar se URL do WhatsApp antes de tentar carregar
          if (needsDecryption(finalUrl)) {
            // URL do WhatsApp - não tentar carregar diretamente
            debug.media('?? URL do WhatsApp detectada, não carregando diretamente:', finalUrl.substring(0, 50) + '...');
            if (!cancelled) {
              setPreviewState({ 
                objectUrl: null, 
                loading: false, 
                error: 'URL do WhatsApp - use botão Visualizar'
              });
            }
            return;
          }

          // Fazer fetch da URL como blob
          const result = await fetchObjectUrl(finalUrl, getMediaKind());
          
          if (!cancelled) {
            currentObjectUrl = result.objectUrl;
            // ? Adicionar ao cache global
            mediaCache.set(mediaUrl, result.objectUrl);
            setPreviewState({
              objectUrl: result.objectUrl,
              loading: false,
              error: null
            });
          } else {
            // Se foi cancelado, revogar imediatamente
            revokeObjectUrl(result.objectUrl);
          }
        }
      } catch (error) {
        if (!cancelled) {
          debug.media('? Erro ao carregar preview:', error);
          setPreviewState({
            objectUrl: null,
            loading: false,
            error: error instanceof Error ? error.message : 'Erro desconhecido'
          });
        }
      }
    };

    loadPreview();

    // Função de limpeza
    return () => {
      cancelled = true;
      // ? Não revogar URL se estiver no cache global
      if (currentObjectUrl && !mediaCache.has(mediaUrl)) {
        revokeObjectUrl(currentObjectUrl);
      }
    };
  }, [inView, message.mediaUrl, message.raw]);

  if (!message.mediaUrl || !mediaType) {
    return null;
  }

  // Função para download/descriptografia sob demanda
  const handleDownload = async () => {
    if (isDownloading) return;
    
    setIsDownloading(true);
    setDownloadError(null);
    
    try {
      // Descriptografar e baixar
      const result = await MediaDecryptionService.decryptMediaUrl(
        message.mediaUrl!,
        message.instance,
        message.raw
      );
      
      if (result.success && result.decryptedUrl) {
        downloadFile(result.decryptedUrl, message.fileName || `media_${Date.now()}`);
      } else {
        throw new Error(result.error || 'Falha na descriptografia');
      }
    } catch (error: unknown) {
      setDownloadError(error.message || 'Erro no download');
    } finally {
      setIsDownloading(false);
    }
  };

  // Função para preview de imagem 
  const handleImagePreview = () => {
    const urlToUse = previewState.objectUrl || message.mediaUrl!;
    onViewMedia(
      urlToUse,
      mediaType,
      message.fileName || message.caption || undefined
    );
  };

  // Utilitário para baixar arquivo
  const downloadFile = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getMediaIcon = () => {
    switch (mediaType) {
      case 'image':
        return <Image className="w-4 h-4" />;
      case 'video':
        return <Video className="w-4 h-4" />;
      case 'audio':
        return <Music className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const getMediaLabel = () => {
    switch (mediaType) {
      case 'image':
        return 'Imagem';
      case 'video':
        return 'Vídeo';
      case 'audio':
        return 'Áudio';
      default:
        return 'Documento';
    }
  };

  const renderPreview = () => {
    // IMAGENS: Preview com object URL
    if (mediaType === 'image') {
      // Skeleton de carregamento
      if (previewState.loading) {
        return (
          <div className="max-w-[260px] h-32 bg-muted rounded-lg flex items-center justify-center">
            <div className="flex flex-col items-center space-y-2">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Carregando...</span>
            </div>
          </div>
        );
      }

      // Erro ao carregar
      if (previewState.error) {
        return (
          <div className="max-w-[260px] h-32 bg-destructive/10 border border-destructive/20 rounded-lg flex items-center justify-center">
            <div className="text-center p-2">
              <div className="text-destructive text-2xl mb-1">??</div>
              <span className="text-xs text-destructive">Erro ao carregar</span>
            </div>
          </div>
        );
      }

      // Preview da imagem
      if (previewState.objectUrl) {
        return (
          <div className="relative group">
            <img
              src={previewState.objectUrl}
              alt={message.fileName || 'Imagem'}
              className="max-w-[260px] h-auto max-h-64 object-contain rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
              loading="lazy"
              decoding="async"
              onClick={handleImagePreview}
              onError={(e) => {
                debug.media('Erro ao carregar imagem do object URL:', message.mediaUrl?.substring(0, 50));
                // Não incluir este erro no contador de tentativas - é um erro de renderização
                setPreviewState(prev => ({ 
                  ...prev, 
                  error: 'Erro ao renderizar imagem',
                  loading: false 
                }));
              }}
            />
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
              <Button size="icon" variant="secondary" className="h-7 w-7 rounded-full" onClick={handleImagePreview}>
                <Eye className="w-4 h-4" />
              </Button>
              <Button 
                size="icon" 
                variant="secondary" 
                className="h-7 w-7 rounded-full" 
                onClick={handleDownload}
                disabled={isDownloading}
              >
                {isDownloading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
              </Button>
            </div>
            {downloadError && (
              <div className="absolute bottom-2 left-2 right-2 bg-destructive text-destructive-foreground text-xs p-1 rounded">
                {downloadError}
              </div>
            )}
          </div>
        );
      }

      // Placeholder se não houver objectUrl ainda
      return (
        <div className="max-w-[260px] h-32 bg-muted border border-border rounded-lg flex items-center justify-center">
          <div className="text-center p-2">
            <div className="text-muted-foreground text-2xl mb-1">???</div>
            <span className="text-xs text-muted-foreground">Preparando...</span>
          </div>
        </div>
      );
    }

    // VÍDEOS: Player com object URL
    if (mediaType === 'video') {
      // Skeleton de carregamento
      if (previewState.loading) {
        return (
          <div className="max-w-[320px] h-48 bg-muted/50 dark:bg-muted/30 rounded-lg flex items-center justify-center">
            <div className="flex flex-col items-center space-y-2">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              <span className="text-xs text-muted-foreground dark:text-muted-foreground/70">Carregando vídeo...</span>
            </div>
          </div>
        );
      }

      // Erro ao carregar
      if (previewState.error) {
        return (
          <div className="max-w-[320px] h-48 bg-red-50 border border-red-200 rounded-lg flex items-center justify-center">
            <div className="text-center p-2">
              <div className="text-red-400 text-3xl mb-1">??</div>
              <span className="text-xs text-red-600">Erro ao carregar vídeo</span>
              <Button 
                size="sm" 
                variant="outline"
                className="mt-2"
                onClick={handleDownload}
                disabled={isDownloading}
              >
                {isDownloading ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                ) : (
                  <Download className="w-4 h-4 mr-1" />
                )}
                Baixar
              </Button>
            </div>
          </div>
        );
      }

      // Player de vídeo
      if (previewState.objectUrl) {
        return (
          <div className="relative group max-w-[320px]">
            <video
              src={previewState.objectUrl}
              className="w-full max-h-72 object-cover rounded-lg"
              controls
              preload="metadata"
              onError={() => debug.media('Erro ao carregar vídeo do object URL')}
            >
              Seu navegador não suporta vídeo HTML5.
            </video>
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button 
                size="icon" 
                variant="secondary" 
                className="h-7 w-7 rounded-full" 
                onClick={handleDownload}
                disabled={isDownloading}
              >
                {isDownloading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
              </Button>
            </div>
            {downloadError && (
              <div className="absolute bottom-2 left-2 right-2 bg-destructive text-destructive-foreground text-xs p-1 rounded">
                {downloadError}
              </div>
            )}
          </div>
        );
      }

      // Placeholder se não houver objectUrl ainda
      return (
        <div className="max-w-[320px] h-48 bg-muted/30 dark:bg-muted/20 border border-border/60 dark:border-border/40 rounded-lg flex items-center justify-center">
          <div className="text-center p-2">
            <div className="text-gray-400 text-3xl mb-1">??</div>
            <span className="text-xs text-muted-foreground dark:text-muted-foreground/70">Preparando vídeo...</span>
          </div>
        </div>
      );
    }

    // ÁUDIOS: Player com object URL
    if (mediaType === 'audio') {
      // Skeleton de carregamento
      if (previewState.loading) {
        return (
          <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-mp-lavender/5 to-mp-pastel-blue/5 rounded-lg border border-border max-w-[280px]">
            <div className="flex-shrink-0 w-10 h-10 bg-mp-lavender/10 rounded-full flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-mp-lavender" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm text-foreground">Carregando Áudio...</p>
              <div className="w-16 h-1 bg-muted rounded-full mt-1">
                <div className="w-8 h-1 bg-mp-lavender rounded-full animate-pulse"></div>
              </div>
            </div>
          </div>
        );
      }

      // Erro ao carregar
      if (previewState.error) {
        return (
          <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-destructive/5 to-destructive/10 rounded-lg border border-destructive/20 max-w-[280px]">
            <div className="flex-shrink-0 w-10 h-10 bg-destructive/10 rounded-full flex items-center justify-center">
              <Music className="w-5 h-5 text-destructive" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm text-destructive">Erro ao carregar</p>
              <p className="text-xs text-destructive truncate">{previewState.error}</p>
            </div>
            <Button 
              onClick={handleDownload} 
              size="sm" 
              variant="outline"
              disabled={isDownloading}
              className="flex-shrink-0"
            >
              {isDownloading ? (
                <Loader2 className="w-4 h-4 animate-spin mr-1" />
              ) : (
                <Download className="w-4 h-4 mr-1" />
              )}
              Baixar
            </Button>
          </div>
        );
      }

      // Player de Áudio
      if (previewState.objectUrl) {
        return (
          <div className="relative flex flex-col gap-2 p-3 bg-gradient-to-r from-mp-lavender/5 to-mp-pastel-blue/5 rounded-lg border border-border max-w-[280px]">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 w-10 h-10 bg-mp-lavender/10 rounded-full flex items-center justify-center">
                <Music className="w-5 h-5 text-mp-lavender" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-foreground">Áudio</p>
                {message.fileName && (
                  <p className="text-xs text-muted-foreground truncate">{message.fileName}</p>
                )}
              </div>
              <Button 
                onClick={handleDownload} 
                size="sm" 
                variant="outline"
                disabled={isDownloading}
                className="flex-shrink-0"
              >
                {isDownloading ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                ) : (
                  <Download className="w-4 h-4 mr-1" />
                )}
                Baixar
              </Button>
            </div>
            <audio
              src={previewState.objectUrl}
              controls
              className="w-full"
              preload="metadata"
              onError={() => debug.media('Erro ao carregar Áudio do object URL')}
            >
              Seu navegador não suporta Áudio HTML5.
            </audio>
            {downloadError && (
              <div className="absolute top-full left-0 right-0 bg-red-500 text-white text-xs p-1 rounded mt-1">
                {downloadError}
              </div>
            )}
          </div>
        );
      }

      // Placeholder se não houver objectUrl ainda
      return (
        <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg border max-w-[280px]">
          <div className="flex-shrink-0 w-10 h-10 bg-muted/50 dark:bg-muted/30 rounded-full flex items-center justify-center">
            <Music className="w-5 h-5 text-gray-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm text-muted-foreground dark:text-muted-foreground/80">Preparando Áudio...</p>
            <div className="w-16 h-1 bg-muted dark:bg-muted/50 rounded-full mt-1">
              <div className="w-0 h-1 bg-gray-400 rounded-full"></div>
            </div>
          </div>
        </div>
      );
    }

    // DOCUMENTOS: Card informativo + botão de download
    return (
      <div className="relative flex items-center gap-3 p-3 bg-muted/30 dark:bg-muted/20 rounded-lg border max-w-[320px]">
        <div className="flex-shrink-0 w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
          {getMediaIcon()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm">{getMediaLabel()}</p>
          {message.fileName && (
            <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 truncate">{message.fileName}</p>
          )}
          {message.fileSize && (
            <p className="text-xs text-gray-400">{Math.round(message.fileSize / 1024)} KB</p>
          )}
        </div>
        <Button 
          onClick={handleDownload} 
          size="sm" 
          variant="outline"
          disabled={isDownloading}
        >
          {isDownloading ? (
            <Loader2 className="w-4 h-4 animate-spin mr-1" />
          ) : (
            <Download className="w-4 h-4 mr-1" />
          )}
          {isDownloading ? 'Baixando...' : 'Baixar'}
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
