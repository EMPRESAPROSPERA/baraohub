// STUB: Módulo atendimento isolado
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { debug } from '@/core/modules/debug-control';

export function subscribeLive(...args: any[]) {
  return { unsubscribe: () => {} };
}

interface LiveClientState {
  isConnected: boolean;
  channel: any;
}

export const useLiveClient = (): LiveClientState => {
  const [isConnected, setIsConnected] = useState(false);
  const [channel, setChannel] = useState<any>(null);

  return { isConnected, channel };
};

