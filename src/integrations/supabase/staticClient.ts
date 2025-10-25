// Cliente Supabase com credenciais HARDCODED (fallback)
import { createClient } from '@supabase/supabase-js';
import type { DatabasePlus } from "@/integrations/supabase/database-plus";

// Credenciais hardcoded (fallback)
export const SUPABASE_URL = "https://soaajmlthzewgdqlcwuj.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNvYWFqbWx0aHpld2dkcWxjd3VqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcxNzEwNTUsImV4cCI6MjA3Mjc0NzA1NX0.QTTgyLaTAm-qm4wZerRSN9cKEhGRw9iasLQEd8uuQT8";

/**
 * Cliente Supabase Estático
 * Sempre usa credenciais hardcoded
 */
export const staticClient = createClient<DatabasePlus>(
  SUPABASE_URL, 
  SUPABASE_PUBLISHABLE_KEY, 
  {
    auth: {
      storage: localStorage,
      persistSession: true,
      autoRefreshToken: true,
    }
  }
);






















