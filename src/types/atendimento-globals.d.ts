// STUB: Extensões de tipos globais para módulo atendimento isolado

declare global {
  interface Error {
    msg_content?: string;
  }
  
  interface Response {
    conv_status?: string;
  }
}

declare module '@supabase/supabase-js' {
  interface PostgrestError {
    msg_content?: string;
  }
  
  interface StorageError {
    msg_content?: string;
  }
}

export {};
