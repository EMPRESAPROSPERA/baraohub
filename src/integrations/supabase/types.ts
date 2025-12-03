export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      // ... (all tables from generated types - file is too large to show fully)
      mod_erp_stock_dof_cargas: {
        Row: {
          created_at: string
          created_by: string | null
          dof_lote_id: string
          entry_date: string
          hub_company_id: string
          id: string
          product_id: string
          quantity: number
          remaining_quantity: number
          total_price: number | null
          unit_price: number | null
          updated_at: string
          volume_m3: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          dof_lote_id: string
          entry_date: string
          hub_company_id: string
          id?: string
          product_id: string
          quantity: number
          remaining_quantity: number
          total_price?: number | null
          unit_price?: number | null
          updated_at?: string
          volume_m3: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dof_lote_id?: string
          entry_date?: string
          hub_company_id?: string
          id?: string
          product_id?: string
          quantity?: number
          remaining_quantity?: number
          total_price?: number | null
          unit_price?: number | null
          updated_at?: string
          volume_m3?: number
        }
        Relationships: [
          {
            foreignKeyName: "mod_erp_stock_dof_cargas_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "mod_erp_stock_dof_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_cargas_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_cargas_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "mod_estoque_produto"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_erp_stock_dof_saidas: {
        Row: {
          created_at: string
          created_by: string | null
          dof_carga_id: string
          exit_date: string
          exit_type: string
          hub_company_id: string
          id: string
          is_manual_allocation: boolean
          movement_id: string | null
          notes: string | null
          product_id: string
          quantity: number
          volume_m3: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          dof_carga_id: string
          exit_date: string
          exit_type: string
          hub_company_id: string
          id?: string
          is_manual_allocation?: boolean
          movement_id?: string | null
          notes?: string | null
          product_id: string
          quantity: number
          volume_m3: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dof_carga_id?: string
          exit_date?: string
          exit_type?: string
          hub_company_id?: string
          id?: string
          is_manual_allocation?: boolean
          movement_id?: string | null
          notes?: string | null
          product_id?: string
          quantity?: number
          volume_m3?: number
        }
        Relationships: [
          {
            foreignKeyName: "mod_erp_stock_dof_saidas_dof_carga_id_fkey"
            columns: ["dof_carga_id"]
            isOneToOne: false
            referencedRelation: "mod_erp_stock_dof_cargas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_saidas_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_saidas_movement_id_fkey"
            columns: ["movement_id"]
            isOneToOne: false
            referencedRelation: "mod_estoque_produto_movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_saidas_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "mod_estoque_produto"
            referencedColumns: ["id"]
          },
        ]
      }
      // ... (rest of tables)
    }
    Views: {
      v_stock_by_dof: {
        Row: {
          color_tag: string | null
          dof_entry_date: string | null
          dof_lote_id: string | null
          dof_number: string | null
          first_entry_date: string | null
          hub_company_id: string | null
          last_entry_date: string | null
          product_id: string | null
          product_name: string | null
          remaining_quantity: number | null
          sku: string | null
          total_quantity: number | null
          total_volume_m3: number | null
        }
      }
      v_rastreabilidade_completa: {
        Row: {
          carga_entry_date: string | null
          carga_id: string | null
          carga_quantity: number | null
          carga_remaining: number | null
          carga_volume_m3: number | null
          color_tag: string | null
          dof_entry_date: string | null
          dof_lote_id: string | null
          dof_number: string | null
          dof_status: string | null
          exit_date: string | null
          exit_type: string | null
          hub_company_id: string | null
          is_manual_allocation: boolean | null
          movement_id: string | null
          product_id: string | null
          product_name: string | null
          saida_created_at: string | null
          saida_created_by: string | null
          saida_id: string | null
          saida_quantity: number | null
          saida_volume_m3: number | null
          sku: string | null
          total_price: number | null
          unit_price: number | null
        }
      }
      v_dof_summary: {
        Row: {
          color_tag: string | null
          dof_current_quantity: number | null
          dof_initial_quantity: number | null
          dof_lote_id: string | null
          dof_number: string | null
          entry_date: string | null
          hub_company_id: string | null
          status: string | null
          total_carga_quantity: number | null
          total_products: number | null
          total_remaining_quantity: number | null
          total_saida_quantity: number | null
          total_saidas: number | null
          total_volume_m3: number | null
          unit: string | null
        }
      }
      v_product_dof_history: {
        Row: {
          carga_quantity: number | null
          color_tag: string | null
          dof_lote_id: string | null
          dof_number: string | null
          entry_date: string | null
          hub_company_id: string | null
          product_id: string | null
          product_name: string | null
          remaining_quantity: number | null
          sku: string | null
          status_carga: string | null
          total_price: number | null
          unit_price: number | null
          volume_m3: number | null
        }
      }
      // ... (rest of views)
    }
    Functions: {
      fn_get_next_dof_carga_fifo: {
        Args: {
          p_hub_company_id: string
          p_product_id: string
          p_quantity_needed: number
        }
        Returns: {
          carga_id: string
          color_tag: string
          dof_lote_id: string
          dof_number: string
          entry_date: string
          remaining_qty: number
        }[]
      }
      fn_process_dof_saida: {
        Args: {
          p_created_by: string
          p_exit_date: string
          p_exit_type: string
          p_hub_company_id: string
          p_manual_carga_ids?: string[]
          p_movement_id?: string
          p_notes?: string
          p_product_id: string
          p_quantity: number
        }
        Returns: {
          carga_id: string
          quantity_allocated: number
          saida_id: string
        }[]
      }
      // ... (rest of functions)
    }
    Enums: {
      product_processing_type:
        | "madeira_beneficiada"
        | "madeira_serrada"
        | "produto_acabado"
      // ... (rest of enums)
    }
  }
}

// Type helper exports
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"]
export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T]
