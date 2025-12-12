import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Download, RefreshCw, X } from "lucide-react";
import { MediaModalState } from "../../types";
import { useMediaDecryption } from "../../hooks";
import { fetchObjectUrl, revokeObjectUrl } from "../../utils/fetchObjectUrl";

interface MediaModalProps {
  modalState: MediaModalState;
  onClose: () => void;
  instance?: string;
}

export function MediaModal({ modalState, onClose, instance }: MediaModalProps) {
  const { isDecrypting, decryptedUrl, error } = useMediaDecryption(
    modalState.isOpen ? modalState.mediaUrl : undefined,
    instance
  );

  const finalUrl = decryptedUrl || modalState.mediaUrl;

  // Estado para gerenciar object URL
  const [objectState, setObjectState] = useState<{
    objectUrl: string | null;
    loading: boolean;
    error: string | null;
    mime: string | null;
  }>({
    objectUrl: null,
    loading: false,
    error: null,
    mime: null
  });

// Detectar tipo de mídia para fetchObjectUrl
  const getMediaKind = (): 'audio' | 'image' | 'video' => {
    switch (modalState.mediaType) {
      case 'audio': return 'audio';
      case 'video': return 'video';
      case 'image':
      default: return 'image';
    }
  };

  const isLocalUrl = (u?: string) => !!u && (u.startsWith('blob:') || u.startsWith('data:'));

// Fetch object URL quando finalUrl estiver disponível
  useEffect(() => {
    if (!modalState.isOpen || !finalUrl || modalState.mediaType === 'document') {
      setObjectState({ objectUrl: null, loading: false, error: null, mime: null });
      return;
    }

    let cancelled = false;
    let currentObjectUrl: string | null = null;

    const fetchMedia = async () => {
      setObjectState(prev => ({ ...prev, loading: true, error: null }));

      try {
        // Se já for blob:/data:, não refazer fetch
        if (isLocalUrl(finalUrl)) {
          if (!cancelled) {
            currentObjectUrl = finalUrl;
            setObjectState({ objectUrl: finalUrl, loading: false, error: null, mime: null });
          }
          return;
        }

        const result = await fetchObjectUrl(finalUrl, getMediaKind());
        
        if (!cancelled) {
          currentObjectUrl = result.objectUrl;
          setObjectState({
            objectUrl: result.objectUrl,
            loading: false,
            error: null,
            mime: result.mime
          });
        } else {
          // Se foi cancelado, revogar imediatamente
          revokeObjectUrl(result.objectUrl);
        }
      } catch (error) {
        if (!cancelled) {
          setObjectState({
            objectUrl: null,
            loading: false,
            error: error instanceof Error ? error.message : 'Erro desconhecido',
            mime: null
          });
        }
      }
    };

    fetchMedia();

    // Cleanup function
    return () => {
      cancelled = true;
      if (currentObjectUrl) {
        revokeObjectUrl(currentObjectUrl);
      }
    };
  }, [finalUrl, modalState.isOpen, modalState.mediaType]);

  // Cleanup ao fechar modal
  useEffect(() => {
    if (!modalState.isOpen && objectState.objectUrl) {
      revokeObjectUrl(objectState.objectUrl);
      setObjectState({ objectUrl: null, loading: false, error: null, mime: null });
    }
  }, [modalState.isOpen]);

  const handleDownload = () => {
    if (finalUrl) {
      const link = document.createElement('a');
      link.href = finalUrl;
      link.download = modalState.fileName || `media_${Date.now()}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleRetry = () => {
    if (finalUrl) {
      // Forçar novo fetch removendo o objectUrl atual
      if (objectState.objectUrl) {
        revokeObjectUrl(objectState.objectUrl);
      }
      setObjectState({ objectUrl: null, loading: false, error: null, mime: null });
      
      // O useEffect será chamado novamente devido à mudança no estado
      setTimeout(() => {
        setObjectState(prev => ({ ...prev, loading: true }));
      }, 100);
    }
  };

  const renderMediaContent = () => {
    if (isDecrypting) {
      return (
        <div className="flex flex-col items-center justify-center h-64 space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <p className="text-muted-foreground dark:text-muted-foreground/80">Descriptografando mídia...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center justify-center h-64 space-y-4">
          <div className="text-red-500 text-center">
            <p className="font-medium">Erro na descriptografia</p>
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/70 mt-1">{error}</p>
          </div>
          <Button onClick={onClose} variant="outline">
            Fechar
          </Button>
        </div>
      );
    }

    if (!finalUrl) {
      return (
        <div className="flex flex-col items-center justify-center h-64 space-y-4">
          <p className="text-muted-foreground dark:text-muted-foreground/80">Mídia não disponível</p>
          <Button onClick={onClose} variant="outline">
            Fechar
          </Button>
        </div>
      );
    }

    // Loading do object URL
    if (objectState.loading) {
      return (
        <div className="flex flex-col items-center justify-center h-64 space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500"></div>
          <p className="text-muted-foreground dark:text-muted-foreground/80">Carregando mídia...</p>
        </div>
      );
    }

    // Erro ao carregar object URL
    if (objectState.error) {
      return (
        <div className="flex flex-col items-center justify-center h-64 space-y-4">
          <div className="text-red-500 text-center">
            <p className="font-medium">Erro ao carregar mídia</p>
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/70 mt-1">{objectState.error}</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleRetry} variant="outline" className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Tentar Novamente
            </Button>
            <Button onClick={onClose} variant="outline">
              Fechar
            </Button>
          </div>
        </div>
      );
    }

    switch (modalState.mediaType) {
      case 'image':
        return (
          <div className="relative max-w-full max-h-[80vh] flex items-center justify-center">
            {objectState.objectUrl ? (
              <img
                src={objectState.objectUrl}
                alt="Imagem"
                className="max-w-full max-h-full object-contain rounded-lg"
                onError={() => console.error('Erro ao carregar imagem do object URL')}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-48 space-y-4">
                <div className="text-gray-400">🖼️</div>
                <p className="text-muted-foreground dark:text-muted-foreground/80">Preparando imagem...</p>
              </div>
            )}
          </div>
        );

      case 'video':
        return (
          <div className="relative max-w-full max-h-[80vh] flex items-center justify-center">
            {objectState.objectUrl ? (
              <video
                src={objectState.objectUrl}
                controls
                className="max-w-full max-h-full rounded-lg"
                onError={() => console.error('Erro ao carregar vídeo do object URL')}
              >
                Seu navegador não suporta vídeo HTML5.
              </video>
            ) : (
              <div className="flex flex-col items-center justify-center h-48 space-y-4">
                <div className="text-gray-400">🎥</div>
                <p className="text-muted-foreground dark:text-muted-foreground/80">Preparando vídeo...</p>
              </div>
            )}
          </div>
        );

      case 'audio':
        return (
          <div className="flex flex-col items-center justify-center space-y-4 p-8">
            <div className="text-6xl">🎵</div>
            {objectState.objectUrl ? (
              <audio
                src={objectState.objectUrl}
                controls
                className="w-full max-w-md"
                onError={() => console.error('Erro ao carregar áudio do object URL')}
              >
                Seu navegador não suporta áudio HTML5.
              </audio>
            ) : (
              <div className="flex flex-col items-center justify-center space-y-2">
                <p className="text-muted-foreground dark:text-muted-foreground/80">Preparando áudio...</p>
                <div className="w-64 h-2 bg-muted dark:bg-muted/50 rounded-full">
                  <div className="w-0 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                </div>
              </div>
            )}
            {modalState.fileName && (
              <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 text-center break-all">
                {modalState.fileName}
              </p>
            )}
          </div>
        );

      case 'document':
      default:
        return (
          <div className="flex flex-col items-center justify-center space-y-4 p-8">
            <div className="text-6xl">📄</div>
            <div className="text-center">
              <p className="font-medium">Documento</p>
              {modalState.fileName && (
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 break-all mt-1">
                  {modalState.fileName}
                </p>
              )}
              {modalState.fileSize && (
                <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 mt-1">
                  {Math.round(modalState.fileSize / 1024)} KB
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <Button onClick={handleDownload} className="flex items-center gap-2">
                <Download className="w-4 h-4" />
                Baixar
              </Button>
              <Button onClick={onClose} variant="outline">
                Fechar
              </Button>
            </div>
          </div>
        );
    }
  };

  return (
    <Dialog open={modalState.isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <DialogTitle className="flex items-center justify-between">
          <span>
            {modalState.mediaType === 'image' && '🖼️ Imagem'}
            {modalState.mediaType === 'video' && '🎥 Vídeo'}
            {modalState.mediaType === 'audio' && '🎵 Áudio'}
            {modalState.mediaType === 'document' && '📄 Documento'}
          </span>
          <div className="flex items-center gap-2">
            {finalUrl && modalState.mediaType !== 'document' && (
              <Button onClick={handleDownload} size="sm" variant="outline">
                <Download className="w-4 h-4" />
              </Button>
            )}
            <Button onClick={onClose} size="sm" variant="ghost">
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogTitle>
        
        <div className="overflow-auto max-h-[calc(90vh-120px)]">
          {renderMediaContent()}
        </div>
      </DialogContent>
    </Dialog>
  );
}
