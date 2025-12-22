import { useEffect, useRef } from 'react';
import { LiveConversationService } from '../services';
import { scheduleIdle } from '../utils/idle';
import type { ConversationListItem } from '../types/index';

interface UsePrefetchOptions {
  topN?: number;
  concurrency?: number;
  delayBetween?: number;
  includeUnreadFirst?: boolean;
}

export function usePrefetchLiveConversations(
  instance: string,
  chats: ConversationListItem[],
  options?: UsePrefetchOptions
) {
  const isRunningRef = useRef(false);

  useEffect(() => {
    if (!instance || chats.length === 0 || isRunningRef.current) return;
    isRunningRef.current = true;

    const topN = options?.topN ?? 8;
    const delayBetween = options?.delayBetween ?? 120;
    const concurrency = Math.max(1, Math.min(options?.concurrency ?? 1, 3));

    const sorted = [...chats].sort((a, b) => {
      const aT = a.lastMessageTime?.getTime?.() ?? 0;
      const bT = b.lastMessageTime?.getTime?.() ?? 0;
      return bT - aT;
    });

    const prioritized = options?.includeUnreadFirst
      ? [...sorted.filter(c => (c.unreadCount || 0) > 0), ...sorted.filter(c => (c.unreadCount || 0) === 0)]
      : sorted;

    const candidates = prioritized.slice(0, topN).filter(c => !!c.remoteJid);

    let index = 0;
    const runWorker = () => {
      if (index >= candidates.length) return;
      const item = candidates[index++];
      const jid = item.remoteJid!;
      scheduleIdle(async () => {
        try {
          await LiveConversationService.loadConversation(instance, jid, 50);
        } catch {}
        finally {
          // schedule next after a small delay
          scheduleIdle(runWorker, delayBetween);
        }
      }, 50);
    };

    // start limited concurrency workers
    for (let c = 0; c < concurrency; c++) runWorker();

    return () => {
      isRunningRef.current = false;
    };
  }, [instance, chats.length]);
}


