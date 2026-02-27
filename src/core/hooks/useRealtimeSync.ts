import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { RealtimePostgresChangesPayload } from '@supabase/supabase-js';

interface RealtimeSyncOptions {
  table: string;
  queryKey: unknown[];
  filter?: string;
  schema?: string;
  enabled?: boolean;
}

/**
 * Standardized hook to synchronize a database table with a React Query cache in real-time.
 * 
 * @param options Configuration for the synchronization
 */
export function useRealtimeSync({
  table,
  queryKey,
  filter,
  schema = 'public',
  enabled = true
}: RealtimeSyncOptions) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled) return;

    console.log(`📡 [RealtimeSync] Starting subscription for table: ${table}`, { queryKey, filter });

    const channel = supabase
      .channel(`sync-${table}-${JSON.stringify(queryKey)}`)
      .on(
        'postgres_changes',
        {
          event: '*', // All events: INSERT, UPDATE, DELETE
          schema,
          table,
          filter
        },
        (payload: RealtimePostgresChangesPayload<unknown>) => {
          console.log(`🔄 [RealtimeSync] Change detected in ${table}:`, payload.eventType);
          
          // Invalidate the query to trigger a refetch
          queryClient.invalidateQueries({ queryKey });
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log(`✅ [RealtimeSync] Subscribed to ${table}`);
        } else if (status === 'CHANNEL_ERROR') {
          console.error(`❌ [RealtimeSync] Error subscribing to ${table}`);
        }
      });

    return () => {
      console.log(`🔌 [RealtimeSync] Unsubscribing from ${table}`);
      supabase.removeChannel(channel);
    };
  }, [table, JSON.stringify(queryKey), filter, schema, enabled, queryClient]);
}
