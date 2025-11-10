import React, { forwardRef, useMemo, useEffect, useRef, useCallback, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { LiveMsg } from "@/modules/comercial/atendimento/whatsapp-live/types/LiveMsg";
import { Badge } from "@/core/ui/library/badge";
import { MediaRenderer } from "../media";
import { 
  formatMessageTime, 
  isMediaMessage, 
  getMediaType,
  truncateText 
} from "../../utils";
import { calculateTotalMessageHeight, debugMediaAspectRatio } from "../../utils/mediaAspectRatio";
import { debug } from '@/core/modules/debug-control';
import { VIRTUALIZER_OVERSCAN, DAY_SEPARATOR_HEIGHT } from "../../constants/pagination";
import { getMessageTimestampMs, MessageTimestamp } from "../../types/message";
import './MessageList.css';

/**
 * Props do componente MessageList
 */
interface MessageListProps {
  /** Array de mensagens para exibir */
  messages: LiveMsg[];
  /** Se está carregando mensagens iniciais */
  loading?: boolean;
  /** Callback para visualizar mídia em modal */
  onViewMedia: (url: string, type: string, fileName?: string) => void;
  /** Classes CSS adicionais */
  className?: string;
  /** Callback para carregar mensagens antigas (scroll infinito) */
  onLoadOlder?: (beforeMs: number) => Promise<void> | void;
  /** Se está carregando mensagens antigas */
  loadingOlder?: boolean;
  /** Callback para carregar próxima página (botão) */
  onLoadMore?: () => Promise<void> | void;
  /** Se está carregando mais mensagens (botão) */
  loadingMore?: boolean;
  /** Se há mais mensagens disponíveis para carregar */
  hasMoreMessages?: boolean;
}

// Usando forwardRef para permitir ref no componente
export const MessageList = forwardRef<HTMLDivElement, MessageListProps>(
  ({ 
    messages, 
    loading = false, 
    onViewMedia, 
    className = "", 
    onLoadOlder, 
    loadingOlder = false,
    onLoadMore, // ?? NOVO
    loadingMore = false, // ?? NOVO
    hasMoreMessages = false // ?? NOVO
  }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const endRef = useRef<HTMLDivElement | null>(null);
    const topSentinelRef = useRef<HTMLDivElement | null>(null);
    
    // ?? Refs para preservar posição do scroll ao carregar mensagens antigas
    const previousScrollHeightRef = useRef<number>(0);
    const previousMessageCountRef = useRef<number>(0);
    const isLoadingOlderRef = useRef<boolean>(false);

    // Log de renderização (apenas em development)
    if (process.env.NODE_ENV === 'development') {
      debug.liveConversation('MessageList renderizado:', {
        messagesCount: messages?.length || 0,
        loading,
        hasMoreMessages,
        loadingMore,
        shouldShowButton: hasMoreMessages && !!onLoadMore
      });
    }

    // ?? Atualizar ref quando começar a carregar mensagens antigas
    useEffect(() => {
      isLoadingOlderRef.current = loadingOlder || loadingMore;
      
      if ((loadingOlder || loadingMore) && containerRef.current) {
        // Salvar altura do scroll antes de carregar
        previousScrollHeightRef.current = containerRef.current.scrollHeight;
        previousMessageCountRef.current = messages.length;
        
        if (process.env.NODE_ENV === 'development') {
          debug.liveConversation('?? Salvando posição do scroll:', {
            scrollHeight: previousScrollHeightRef.current,
            scrollTop: containerRef.current.scrollTop,
            messageCount: messages.length
          });
        }
      }
    }, [loadingOlder, loadingMore, messages.length]);

    // Auto-scroll para o final APENAS quando novas mensagens são adicionadas no FIM
    useEffect(() => {
      // Se está carregando mensagens antigas, não fazer auto-scroll
      if (isLoadingOlderRef.current) {
        return;
      }
      
      // Se a quantidade de mensagens aumentou mas não estamos carregando antigas,
      // significa que é uma mensagem nova no final
      const messageDiff = messages.length - previousMessageCountRef.current;
      
      if (messageDiff > 0 && !isLoadingOlderRef.current) {
        const raf = requestAnimationFrame(() => {
          // scroll via sentinela
          endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
          // fallback explícito no container
          if (containerRef.current) {
            containerRef.current.scrollTop = containerRef.current.scrollHeight;
          }
        });
        return () => cancelAnimationFrame(raf);
      }
      
      previousMessageCountRef.current = messages.length;
    }, [messages.length]);
    // Agrupar mensagens por dia para exibir separadores "Hoje", "Ontem", data
    const groups = useMemo(() => {
      const formatKey = (iso?: string) => {
        if (!iso) return "";
        const d = new Date(iso);
        return d.toDateString();
      };
      const map = new Map<string, LiveMsg[]>();
      for (const m of messages) {
        const k = formatKey(m.waTs);
        if (!map.has(k)) map.set(k, []);
        map.get(k)?.push(m);
      }
      return Array.from(map.entries()).map(([key, msgs]) => ({ key, msgs }));
    }, [messages]);

    // Virtualização: achatar groups em uma lista plana de itens (separadores + mensagens)
    type Item = { type: 'day'; key: string } | { type: 'msg'; key: string; message: LiveMsg; index: number };
    const flatItems: Item[] = useMemo(() => {
      const items: Item[] = [];
      let globalIndex = 0;
      for (const g of groups) {
        items.push({ type: 'day', key: `day:${g.key}` });
        for (const m of g.msgs) {
          const key = `${m.msgId || m.waTs || m.timestamp || globalIndex}`;
          items.push({ type: 'msg', key: `msg:${key}`, message: m, index: globalIndex });
          globalIndex += 1;
        }
      }
      return items;
    }, [groups]);

    const parentRef = containerRef;
    const rowVirtualizer = useVirtualizer({
      count: flatItems.length,
      getScrollElement: () => parentRef.current,
      estimateSize: (index) => {
        const it = flatItems[index];
        if (it.type === 'day') return DAY_SEPARATOR_HEIGHT;
        
        const message = it.type === 'msg' ? it.msg_content : ({} as LiveMsg);
        
        // ? NOVA LÓGICA: usar altura fixa baseada em aspect ratio
        const fixedHeight = calculateTotalMessageHeight(message);
        
        // Debug temporário para verificar as dimensões
        if (process.env.NODE_ENV === 'development') {
          debugMediaAspectRatio(message);
        }
        
        return fixedHeight;
      },
      overscan: VIRTUALIZER_OVERSCAN,
      // Melhorar performance com medição dinâmica
      measureElement: (element) => {
        if (!element) return undefined;
        const realHeight = element.getBoundingClientRect().height;
        
        // DEBUG TEMPORÁRIO: comparar altura real vs estimada (DESABILITADO)
        // const index = parseInt(element.getAttribute('data-index') || '0');
        // const it = flatItems[index];
        // if (it && it.type !== 'day') {
        //   const message = (it as any).msg_content;
        //   const hasMedia = isMediaMessage(message);
        //   console.log('?? Altura Debug:', {
        //     msgId: message.msgId?.slice(-6),
        //     hasMedia,
        //     realHeight: Math.round(realHeight),
        //     type: message.messageType
        //   });
        // }
        
        return realHeight;
      },
    });

    // ?? Preservar posição do scroll após carregar mensagens antigas
    useEffect(() => {
      if (!containerRef.current) return;
      
      // Se acabamos de carregar mensagens antigas (não está mais loading e tínhamos salvado a altura)
      if (!loadingOlder && !loadingMore && previousScrollHeightRef.current > 0) {
        const container = containerRef.current;
        const newScrollHeight = container.scrollHeight;
        const heightDifference = newScrollHeight - previousScrollHeightRef.current;
        
        if (heightDifference > 0) {
          // Ajustar scroll para compensar as novas mensagens no topo
          container.scrollTop = container.scrollTop + heightDifference;
          
          if (process.env.NODE_ENV === 'development') {
            debug.liveConversation('?? Restaurando posição do scroll:', {
              previousHeight: previousScrollHeightRef.current,
              newHeight: newScrollHeight,
              heightDiff: heightDifference,
              newScrollTop: container.scrollTop
            });
          }
        }
        
        // Resetar ref
        previousScrollHeightRef.current = 0;
      }
    }, [loadingOlder, loadingMore]);

    // ?? TRIGGER REMOVIDO - estava causando loop infinito
    // O IntersectionObserver abaixo já cuida do infinite scroll
    /*
    useEffect(() => {
      if (!onLoadOlder || loadingOlder) return;
      const vItems = rowVirtualizer.getVirtualItems();
      const first = vItems[0];
      if (!first) return;
      if (first.index <= 1) {
        const oldest = messages[0];
        const ts = (oldest as any)?.waTs || (oldest as any)?.timestamp || 0;
        const ms = typeof ts === 'number' ? ts : new Date(ts || 0).getTime();
        if (Number.isFinite(ms)) void onLoadOlder(ms);
      }
    }, [rowVirtualizer.getVirtualItems().length, loadingOlder]);
    */

    // Infinite scroll para carregar mais antigas ao chegar no topo
    useEffect(() => {
      if (!onLoadOlder) return;
      if (!topSentinelRef.current) return;
      if (messages.length === 0) return;

      const sentinel = topSentinelRef.current;
      const observer = new IntersectionObserver(async (entries) => {
        const first = entries[0];
        if (first.isIntersecting && messages.length > 0 && !loadingOlder) {
          const oldest = messages[0] as MessageTimestamp;
          const ms = getMessageTimestampMs(oldest);
          if (ms > 0) {
            await onLoadOlder(ms);
          }
        }
      }, { root: containerRef.current, threshold: 0 });

      observer.observe(sentinel);
      return () => {
        observer.disconnect();
      };
    }, [onLoadOlder, loadingOlder, messages, messages.length]);

    const formatDayLabel = (key: string) => {
      const d = new Date(key);
      const today = new Date();
      const yesterday = new Date();
      yesterday.setDate(today.getDate() - 1);
      const isSame = (a: Date, b: Date) => a.toDateString() === b.toDateString();
      if (isSame(d, today)) return "Hoje";
      if (isSame(d, yesterday)) return "Ontem";
      return d.toLocaleDateString();
    };

    const formatTime = (iso?: string) => {
      if (!iso) return "";
      const d = new Date(iso);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };
    
    if (loading && messages.length === 0) {
      return (
        <div className={`message-list ${className}`} ref={containerRef}>
          <div className="message-list__loading">
            <div className="message-list__loading-content">
              <div className="message-list__loading-spinner"></div>
              <p className="text-sm">Carregando mensagens...</p>
            </div>
          </div>
          <div className="space-y-4 p-4 message-list__loading-skeleton">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i}>
                <div className={`flex ${i % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
                  <div className="message-list__skeleton-message max-w-xs">
                    <div className="message-list__skeleton-line h-4 w-3/4 mb-2"></div>
                    <div className="message-list__skeleton-line h-3 w-1/2"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {/* sentinela de fim para auto-scroll */}
          <div ref={(el) => {
            endRef.current = el;
            if (typeof ref === 'function') {
              ref(el);
            } else if (ref && typeof ref === 'object' && 'current' in ref) {
              (ref as React.MutableRefObject<HTMLDivElement | null>).current = el;
            }
          }} />
        </div>
      );
    }

    if (messages.length === 0) {
      return (
        <div className={`message-list ${className}`} ref={containerRef}>
          <div className="message-list__empty">
            <div className="message-list__empty-content">
              <div className="message-list__empty-icon">??</div>
              <p className="message-list__empty-title">Bem-vindo ao WhatsApp Live</p>
              <p className="message-list__empty-description">
                Selecione uma conversa para começar a visualizar mensagens
              </p>
              {process.env.NODE_ENV === 'development' && (
                <div className="message-list__empty-debug">
                  <p className="font-mono text-muted-foreground dark:text-muted-foreground/80">Debug Info:</p>
                  <p>Loading: {loading ? 'Sim' : 'Não'}</p>
                  <p>Messages Count: {messages?.length || 0}</p>
                  <p>Messages Array: {Array.isArray(messages) ? 'Array válido' : 'Não é array'}</p>
                  <p>Messages Type: {typeof messages}</p>
                </div>
              )}
            </div>
          </div>
          {/* sentinela de fim para auto-scroll */}
          <div ref={(el) => {
            endRef.current = el;
            if (typeof ref === 'function') {
              ref(el);
            } else if (ref && typeof ref === 'object' && 'current' in ref) {
              (ref as React.MutableRefObject<HTMLDivElement | null>).current = el;
            }
          }} />
        </div>
      );
    }

    return (
      <div className={`message-list ${className}`} ref={containerRef}>
        {/* Botão "Carregar mais" no topo */}
        {hasMoreMessages && onLoadMore && (
          <div className="message-list__load-more-container">
            <button
              onClick={async () => {
                if (containerRef.current) {
                  // Salvar posição atual antes de carregar
                  const scrollTop = containerRef.current.scrollTop;
                  const scrollHeight = containerRef.current.scrollHeight;
                  
                  if (process.env.NODE_ENV === 'development') {
                    debug.liveConversation('?? Botão "Carregar mais" clicado:', {
                      scrollTop,
                      scrollHeight
                    });
                  }
                }
                
                await onLoadMore();
              }}
              disabled={loadingMore}
              className="message-list__load-more-button"
            >
              {loadingMore ? (
                <>
                  <div className="message-list__load-more-spinner"></div>
                  <span>Carregando...</span>
                </>
              ) : (
                <>
                  <svg className="message-list__load-more-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                  </svg>
                  <span>Carregar mensagens anteriores</span>
                </>
              )}
            </button>
          </div>
        )}
        
        {/* Espaçadores para virtualização */}
        <div style={{ height: rowVirtualizer.getTotalSize(), position: 'relative' }}>
          {rowVirtualizer.getVirtualItems().map(vi => {
            const it = flatItems[vi.index];
            const style = {
              position: 'absolute' as const,
              top: 0,
              left: 0,
              width: '100%',
              height: `${vi.size}px`,
              transform: `translateY(${vi.start}px)`
            };
            
            return (
              <div
                key={it.key}
                style={style}
                data-index={vi.index}
                ref={rowVirtualizer.measureElement}
              >
                {it.type === 'day' ? (
                  <div className="message-list__day-separator">
                    <span className="message-list__day-separator-label">
                      {formatDayLabel(it.key.replace('day:', ''))}
                    </span>
                  </div>
                ) : (
                  <MessageItem 
                    message={it.type === 'msg' ? it.msg_content : ({} as LiveMsg)}
                    onViewMedia={onViewMedia}
                  />
                )}
              </div>
            );
          })}
        </div>
        {/* sentinela de fim para auto-scroll */}
        <div ref={(el) => {
          endRef.current = el;
          if (typeof ref === 'function') {
            ref(el);
          } else if (ref && typeof ref === 'object' && 'current' in ref) {
            (ref as React.MutableRefObject<HTMLDivElement | null>).current = el;
          }
        }} />
      </div>
    );
  }
);

// Componente otimizado para renderização individual de mensagem
const MessageItem = React.memo<{
  message: LiveMsg;
  onViewMedia: (url: string, type: string, fileName?: string) => void;
}>(({ message, onViewMedia }) => {
  const isFromMe = message.direction === "out";
  const hasMedia = isMediaMessage(message);
  const mediaType = getMediaType(message);
  
  const formatTime = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  
  return (
    <div className={`message-item ${isFromMe ? 'message-item--from-me' : 'message-item--from-them'}`}>
      <div className="message-item__container">
        <div className="message-item__bubble">
          {hasMedia && (
            <div className="message-item__media">
              <MediaRenderer message={message} onViewMedia={onViewMedia} />
            </div>
          )}
          {message.text && (
            <div className="message-item__text">
              {message.text}
            </div>
          )}
          <div className="message-item__footer">
            <span className="message-item__time">{formatTime(message.waTs || undefined)}</span>
            {isFromMe && (<span className="message-item__status" title="Enviada">?</span>)}
          </div>
        </div>
        {process.env.NODE_ENV === 'development' && (
          <div className="message-item__debug">ID: {truncateText(message.msgId || 'N/A', 15)}</div>
        )}
      </div>
    </div>
  );
});

MessageItem.displayName = 'MessageItem';
