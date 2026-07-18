import { describe, expect, it } from 'vitest';

import { supabase } from '@/core/lib/supabase';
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
});
