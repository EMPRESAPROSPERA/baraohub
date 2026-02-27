import { RealtimeChannel } from "@supabase/supabase-js";
import type { LiveMsg } from "../types/LiveMsg";
import { supabase } from "@/integrations/supabase/client";
import { debug } from '@/core/modules/debug-control';
import { TABLES } from "@/core/utils/supabase-tables";

let channel: RealtimeChannel | null = null;
let connectionStatus: 'connecting' | 'connected' | 'disconnected' = 'disconnected';
let retryCount = 0;
let retryTimeout: NodeJS.Timeout | null = null;

type OnMessage = (msg: LiveMsg) => void;
type OnStatusChange = (status: typeof connectionStatus) => void;

let messageListeners: OnMessage[] = [];
let statusListeners: OnStatusChange[] = [];

export function subscribeLive(onMessage: OnMessage, onStatusChange?: OnStatusChange) {
  // Add message listener
  if (!messageListeners.includes(onMessage)) {
    messageListeners.push(onMessage);
  }

  // Add status listener if provided
  if (onStatusChange && !statusListeners.includes(onStatusChange)) {
    statusListeners.push(onStatusChange);
  }

  // If already connected, just return unsubscribe function
  if (channel && connectionStatus === 'connected') {
    debug.realtime('✅ Reusing existing live channel');
    return getUnsubscribeFunction(onMessage, onStatusChange);
  }

  // Clean up existing channel if it's disconnected or in error
  if (channel && connectionStatus === 'disconnected') {
    channel.unsubscribe();
    channel = null;
  }

  if (channel) return getUnsubscribeFunction(onMessage, onStatusChange);

  debug.realtime('🔄 Setting up live WhatsApp subscription...');
  connectionStatus = 'connecting';
  notifyStatusChange();

  channel = supabase.channel("live:whatsapp");

  // Status tracking
  channel.on('presence', { event: 'sync' }, () => {
    debug.realtime('✅ Live channel synced');
    connectionStatus = 'connected';
    retryCount = 0;
    notifyStatusChange();
  });

  // Message handler (Broadcast - Legacy/Manual)
  channel.on("broadcast", { event: "message" }, (payload) => {
    const msg = payload.payload as LiveMsg;
    // validações mínimas
    if (msg?.msgId && msg?.waTs) {
      debug.realtime('📨 Live message received (Broadcast)', { 
        msgId: msg.msgId?.slice(-6),
        timestamp: new Date().toISOString()
      });
      notifyMessageReceived(msg);
    }
  });

  // ✅ Postgres Changes - Automatic
  channel.on(
    'postgres_changes',
    {
      event: '*', // Ouvir INSERT e UPDATE
      schema: 'public',
      table: TABLES.CHAT_MESSAGES
    },
    (payload) => {
      const record = (payload.new || payload.old) as unknown;
      if (!record) return;

      debug.realtime(`📨 Live message received (DB ${payload.eventType})`, { 
        id: record.id,
        conversation_id: record.conversation_id,
        event: payload.eventType
      });

      // Mapear row do banco para LiveMsg
      const liveMsg: LiveMsg = {
        instance: record.wa_instance_name || '',
        msgId: record.whatsapp_message_id || record.id,
        remoteJid: record.wa_remote_jid || '',
        remoteLid: record.conversation_id, // Usar conversation_id como LID para matching
        conversationId: record.conversation_id, // ✅ ID da conversa para matching robusto
        direction: record.is_from_me ? "out" : "in",
        messageType: (record.message_type || 'text') as LiveMsg['messageType'],
        text: record.content || '',
        mediaUrl: record.media_url,
        waTs: record.ts_message || record.created_at || new Date().toISOString(),
        raw: record
      };

      notifyMessageReceived(liveMsg);
    }
  );

  // Subscribe with retry logic
  channel.subscribe((status) => {
    debug.realtime('📡 Live channel status:', status);
    
    if (status === 'SUBSCRIBED') {
      connectionStatus = 'connected';
      retryCount = 0;
      notifyStatusChange();
    } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
      connectionStatus = 'disconnected';
      notifyStatusChange();
      scheduleRetry();
    }
  });

  return getUnsubscribeFunction(onMessage, onStatusChange);
}

export function unsubscribeLive(onMessage?: OnMessage, onStatusChange?: OnStatusChange) {
  if (onMessage) {
    messageListeners = messageListeners.filter(l => l !== onMessage);
  }
  if (onStatusChange) {
    statusListeners = statusListeners.filter(l => l !== onStatusChange);
  }

  // Se não houver mais ouvintes, fechar o canal
  if (messageListeners.length === 0 && statusListeners.length === 0 && channel) {
    debug.realtime('🔄 No more listeners, unsubscribing from live WhatsApp...');
    channel.unsubscribe();
    channel = null;
    connectionStatus = 'disconnected';
    notifyStatusChange();
  }
}

function getUnsubscribeFunction(onMessage: OnMessage, onStatusChange?: OnStatusChange) {
  return () => {
    unsubscribeLive(onMessage, onStatusChange);
  };
}

function notifyMessageReceived(msg: LiveMsg) {
  messageListeners.forEach(listener => listener(msg));
}

function notifyStatusChange() {
  statusListeners.forEach(listener => listener(connectionStatus));
}

function scheduleRetry() {
  if (retryTimeout) {
    clearTimeout(retryTimeout);
  }

  retryCount++;
  const maxRetries = 3;
  
  if (retryCount > maxRetries) {
    debug.realtime('❌ Máximo de tentativas atingido');
    return;
  }

  const delay = Math.min(1000 * Math.pow(2, retryCount - 1), 10000);
  
  debug.realtime('🔄 Retrying live WhatsApp connection', { 
    delay, 
    attempt: retryCount,
    maxRetries 
  });

  retryTimeout = setTimeout(() => {
    debug.realtime('🔄 Retrying live WhatsApp subscription...');
    // Para o retry, não passamos listeners específicos pois eles já estão no array messageListeners
    // Precisamos apenas re-estabelecer o canal se messageListeners não estiver vazio
    if (messageListeners.length > 0) {
      subscribeLive(messageListeners[0]);
    }
  }, delay);
}

export function getConnectionStatus() {
  return connectionStatus;
}

export function addStatusListener(listener: OnStatusChange) {
  if (!statusListeners.includes(listener)) {
    statusListeners.push(listener);
  }
}

export function removeStatusListener(listener: OnStatusChange) {
  statusListeners = statusListeners.filter(l => l !== listener);
}
