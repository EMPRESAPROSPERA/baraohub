/**
 * Componente de Imagem Segura
 * Bloqueia automaticamente URLs do WhatsApp CDN que causam erro 403
 */

import React, { useEffect, useState } from 'react';
import { cn } from "@/core/ui/utils";
import { debug } from '@/core/modules/debug-control';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  fallbackSrc?: string;
  whatsappFallback?: React.ReactNode;
}

// Verificar se � URL do WhatsApp
const isWhatsAppMediaUrl = (url: string): boolean => {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return hostname.endsWith('.whatsapp.net');
  } catch {
    return false;
  }
};

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt = 'Imagem',
  fallbackSrc = '/placeholder.svg',
  whatsappFallback,
  className,
  onError,
  ...props
}) => {
  const [currentSrc, setCurrentSrc] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    // Verificar se � URL do WhatsApp
    if (isWhatsAppMediaUrl(src)) {
      debug.api('?? Bloqueando imagem WhatsApp CDN', { 
        url: src.slice(0, 80) + '...',
        reason: 'Evitando erro 403'
      });
      setCurrentSrc(null); // N�o definir src
      setHasError(false);
      return;
    }

    // URL segura, pode usar
    setCurrentSrc(src);
    setHasError(false);
  }, [src]);

  const handleError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    if (!hasError && fallbackSrc && currentSrc !== fallbackSrc) {
      setHasError(true);
      setCurrentSrc(fallbackSrc);
    }
    onError?.(e);
  };

  // Se � URL do WhatsApp, mostrar fallback customizado
  if (isWhatsAppMediaUrl(src)) {
    if (whatsappFallback) {
      return <>{whatsappFallback}</>;
    }
    
    return (
      <div className={cn(
        "flex items-center justify-center bg-muted/50 dark:bg-muted/30 border border-border/60 dark:border-border/40 rounded-lg p-4 text-center",
        className
      )}>
        <div className="text-muted-foreground dark:text-muted-foreground/70">
          <div className="text-sm font-medium mb-1">?? Imagem</div>
          <div className="text-xs">Pr�via n�o dispon�vel</div>
          <div className="text-xs text-gray-400 mt-1">Use "Visualizar" para ver</div>
        </div>
      </div>
    );
  }

  // Mostrar imagem normal se tem src v�lido
  if (currentSrc) {
    return (
      <img
        {...props}
        src={currentSrc}
        alt={alt}
        className={cn(className)}
        onError={handleError}
        loading="lazy"
      />
    );
  }

  // Fallback se n�o tem src
  return (
    <div className={cn(
      "flex items-center justify-center bg-muted/50 dark:bg-muted/30 border border-border/60 dark:border-border/40 rounded-lg p-4",
      className
    )}>
      <span className="text-muted-foreground dark:text-muted-foreground/70 text-sm">Imagem n�o dispon�vel</span>
    </div>
  );
};
