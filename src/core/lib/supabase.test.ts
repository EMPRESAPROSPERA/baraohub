import { describe, expect, it } from 'vitest';

import { processLock } from '@supabase/auth-js';

import {
  SUPABASE_AUTH_LOCK_TIMEOUT_MS,
  supabase,
} from '@/core/lib/supabase';
import {
  getStaticClient,
  staticClient,
} from '@/integrations/supabase/staticClient';

describe('Supabase client singleton', () => {
  it('shares one auth client across core and legacy import paths', () => {
    expect(staticClient).toBe(supabase);
    expect(getStaticClient()).toBe(supabase);
    expect(staticClient.auth).toBe(supabase.auth);
  });

  it('uses a bounded process lock instead of an unbounded browser Web Lock', () => {
    const authClient = supabase.auth as unknown as {
      lock: typeof processLock;
      lockAcquireTimeout: number;
    };

    expect(authClient.lock).toBe(processLock);
    expect(authClient.lockAcquireTimeout).toBe(SUPABASE_AUTH_LOCK_TIMEOUT_MS);
    expect(SUPABASE_AUTH_LOCK_TIMEOUT_MS).toBe(5_000);
  });
});
