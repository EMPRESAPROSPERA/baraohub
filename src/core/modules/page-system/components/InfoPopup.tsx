import React, { useCallback, useRef, useState } from 'react';
import { Info, X } from 'lucide-react';
import { cn } from "@/core/ui/utils";

export interface InfoPopupProps {
  /** Título que aparece no popup */
  title: string;
  /** Descrição/conteúdo do popup */
  description: string;
  /** Classe CSS para o ícone */
  iconClassName?: string;
  /** Classe CSS para o popup */
  popupClassName?: string;
  /** Tamanho do ícone */
  iconSize?: 'sm' | 'md' | 'lg';
  /** Posição do popup relativa ao ícone */
  position?: 'bottom' | 'top' | 'left' | 'right';
  /** Se deve usar posicionamento fixo (para evitar clipping) */
  useFixedPosition?: boolean;
  /** Delay para fechar o popup quando o mouse sai (ms) */
  closeDelay?: number;
  /** Callback quando o popup abre */
  onOpen?: () => void;
  /** Callback quando o popup fecha */
  onClose?: () => void;
  /** Se está desabilitado */
  disabled?: boolean;
}

const iconSizes = {
  sm: 'h-3 w-3',
  md: 'h-4 w-4', 
  lg: 'h-5 w-5'
};

/**
 * Componente InfoPopup reutilizável
 * 
 * Fornece um ícone de informação que, quando clicado, exibe um popup
 * com título e descrição. O popup fecha automaticamente quando o mouse
 * sai da área ou quando clicado o botão de fechar.
 * 
 * @example
 * ```tsx
 * <InfoPopup
 *   title="API Calls"
 *   description="Monitora todas as requisições HTTP enviadas para a Evolution API"
 *   iconSize="sm"
 *   position="bottom"
 * />
 * ```
 */
export const InfoPopup: React.FC<InfoPopupProps> = ({
  title,
  description,
  iconClassName = '',
  popupClassName = '',
  iconSize = 'md',
  position = 'bottom',
  useFixedPosition = false,
  closeDelay = 300,
  onOpen,
  onClose,
  disabled = false
}) => {
  const [showPopup, setShowPopup] = useState(false);
  const [popupPosition, setPopupPosition] = useState({ top: 0, left: 0 });
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const iconRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  const clearCloseTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    clearCloseTimeout();
    timeoutRef.current = setTimeout(() => {
      setShowPopup(false);
      onClose?.();
    }, closeDelay);
  }, [clearCloseTimeout, closeDelay, onClose]);

  const handleIconClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (disabled) return;

    const newShowState = !showPopup;
    setShowPopup(newShowState);

    if (newShowState) {
      onOpen?.();
      
      // Calcular posição se usar fixed position
      if (useFixedPosition && iconRef.current) {
        const iconRect = iconRef.current.getBoundingClientRect();
        const popupWidth = 320; // w-80 = 320px

        // Primeiro posiciona abaixo com 5px de margem
        let left = iconRect.left;
        if (left + popupWidth > window.innerWidth) {
          left = window.innerWidth - popupWidth - 32; // padding da borda direita
        }
        const top = iconRect.bottom + 5; // tentativa inicial: abaixo
        setPopupPosition({ top, left });

        // Após renderizar, medir altura real do popup e ajustar se necessário
        // para garantir distância exata de 5px acima quando não houver espaço abaixo
        requestAnimationFrame(() => {
          const popupEl = popupRef.current;
          if (!popupEl) return;
          const measuredHeight = popupEl.getBoundingClientRect().height;
          const needsAbove = iconRect.bottom + 5 + measuredHeight > window.innerHeight;
          if (needsAbove) {
            const adjustedTop = iconRect.top - measuredHeight - 5; // parte de baixo do card 5px acima do TOPO do ícone
            setPopupPosition({ top: adjustedTop, left });
          }
        });
      }
    } else {
      onClose?.();
    }
  }, [showPopup, disabled, onOpen, onClose, useFixedPosition]);

  const handleIconMouseLeave = useCallback(() => {
    if (showPopup) {
      scheduleClose();
    }
  }, [showPopup, scheduleClose]);

  const handlePopupMouseEnter = useCallback(() => {
    clearCloseTimeout();
  }, [clearCloseTimeout]);

  const handlePopupMouseLeave = useCallback(() => {
    scheduleClose();
  }, [scheduleClose]);

  const handleCloseClick = useCallback(() => {
    setShowPopup(false);
    onClose?.();
  }, [onClose]);

  // Renderizar popup fixo ou relativo
  const renderPopup = () => {
    if (!showPopup) return null;

    const popupClasses = cn(
      'bg-background dark:bg-background border border-border/60 dark:border-border/40 rounded-lg shadow-xl p-3 w-80',
      useFixedPosition ? 'fixed z-[9999]' : 'absolute z-50 top-full left-0 mt-1',
      popupClassName
    );

    const popupStyle = useFixedPosition ? {
      top: `${popupPosition.top}px`,
      left: `${popupPosition.left}px`
    } : undefined;

    return (
      <div
        ref={popupRef}
        className={popupClasses}
        style={popupStyle}
        onMouseEnter={handlePopupMouseEnter}
        onMouseLeave={handlePopupMouseLeave}
      >
        <div className="flex items-start gap-2">
          <Info className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h4 className="font-medium text-foreground dark:text-foreground text-sm mb-1">{title}</h4>
            <p className="text-muted-foreground dark:text-muted-foreground/80 text-xs leading-relaxed">{description}</p>
          </div>
          <button
            onClick={handleCloseClick}
            className="text-gray-400 hover:text-muted-foreground dark:text-muted-foreground/80 transition-colors ml-2"
            title="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

  if (disabled) {
    return null;
  }

  return (
    <div className={useFixedPosition ? '' : 'relative'}>
      <button
        ref={iconRef}
        onClick={handleIconClick}
        onMouseLeave={handleIconMouseLeave}
        className={cn(
          'p-1 rounded-full hover:bg-white/20 transition-colors',
          iconClassName
        )}
        title="Informações"
        disabled={disabled}
      >
        <Info className={cn(iconSizes[iconSize], iconClassName)} />
      </button>
      
      {renderPopup()}
    </div>
  );
};

export default InfoPopup;
