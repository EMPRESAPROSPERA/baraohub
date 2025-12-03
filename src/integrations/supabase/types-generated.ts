/**
 * Tipos gerados do Supabase
 * Este arquivo é mantido vazio propositalmente
 * Os tipos reais estão em src/integrations/supabase/types.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {}
    Views: {}
    Functions: {}
  }
}

