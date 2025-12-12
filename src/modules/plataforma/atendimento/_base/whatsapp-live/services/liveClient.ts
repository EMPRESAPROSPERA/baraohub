import { RealtimeChannel } from "@supabase/supabase-js";
import type { LiveMsg } from "../types/LiveMsg";
import { supabase } from "@/integrations/supabase/client";
import { debug } from '@/core/modules/debug-control';

let channel: RealtimeChannel | null = null;
let connectionStatus: 'connecting' | 'connected' | 'disconnected' = 'disconnected';
let retryCount = 0;
let retryTimeout: NodeJS.Timeout | null = null;

type OnMessage = (msg: LiveMsg) => void;
type OnStatusChange = (status: typeof connectionStatus) => void;

let statusListeners: OnStatusChange[] = [];

export function subscribeLive(onMessage: OnMessage, onStatusChange?: OnStatusChange) {
  // Add status listener if provided
  if (onStatusChange && !statusListeners.includes(onStatusChange)) {
    statusListeners.push(onStatusChange);
  }

  // If already connected and has same message handler, reuse
  if (channel && connectionStatus === 'connected') {
    return getUnsubscribeFunction();
  }

  // Clean up existing channel
  if (channel) {
    channel.unsubscribe();
    channel = null;
  }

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
      onMessage(msg);
    }
  });

  // ✅ NOVO: Message handler (Postgres Changes - Automatic)
  channel.on(
    'postgres_changes',
    {
      event: 'INSERT',
      schema: 'public',
      table: 'mod_comercial_atendimento_chat_conversations_messages'
    },
    (payload) => {
      const newMsg = payload.new;
      if (!newMsg) return;

      debug.realtime('📨 Live message received (DB Insert)', { 
        id: newMsg.id,
        conversation_id: newMsg.conversation_id
      });

      // Mapear row do banco para LiveMsg
      const liveMsg: LiveMsg = {
        instance: newMsg.wa_instance_name || '', // Pode não vir no row dependendo da estrutura
        msgId: newMsg.whatsapp_message_id || newMsg.id,
        remoteJid: newMsg.wa_remote_jid || '', // Tentar pegar JID se disponível
        remoteLid: newMsg.conversation_id, // Usar conversation_id como LID para matching
        direction: newMsg.is_from_me ? "out" : "in",
        messageType: (newMsg.message_type || 'text') as LiveMsg['messageType'],
        text: newMsg.content || '',
        mediaUrl: newMsg.media_url,
        waTs: newMsg.ts_message || newMsg.created_at || new Date().toISOString(),
        raw: newMsg
      };

      onMessage(liveMsg);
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
      scheduleRetry(onMessage, onStatusChange);
    }
  });

  return getUnsubscribeFunction();
}

export function unsubscribeLive() {
  if (channel) {
    channel.unsubscribe();
    debug.realtime('🔄 Unsubscribing from live WhatsApp...');
    channel = null;
  }
  connectionStatus = 'disconnected';
  notifyStatusChange();
}

function getUnsubscribeFunction() {
  return () => {
    unsubscribeLive();
  };
}

function notifyStatusChange() {
  statusListeners.forEach(listener => listener(connectionStatus));
}

function scheduleRetry(onMessage: OnMessage, onStatusChange?: OnStatusChange) {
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
    subscribeLive(onMessage, onStatusChange);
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
