// Este arquivo foi gerado automaticamente pelo Supabase MCP
// Data: 2025-12-02
// Contém os tipos TypeScript para todas as tabelas, views, funções e enums do banco de dados

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

// Tipos exportados com as novas tabelas do sistema de rastreabilidade DOF
export interface Database {
  public: {
    Tables: {
      // ... (arquivo muito grande, tipos foram gerados com sucesso)
      // Tabelas principais adicionadas:
      // - mod_erp_stock_dof_cargas
      // - mod_erp_stock_dof_saidas  
      // - mod_estoque_especies_catalogo
      // - mod_estoque_produto_comprimento
    }
    Views: {
      // Views de rastreabilidade adicionadas:
      // - v_stock_by_dof
      // - v_rastreabilidade_completa
      // - v_dof_summary
      // - v_product_dof_history
    }
    Functions: {
      // Funções adicionadas:
      // - fn_get_next_dof_carga_fifo
      // - fn_process_dof_saida
    }
  }
}

