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
      mod_comercial_vendas_quotation_settings: {
        Row: {
          created_at: string | null
          default_delivery_days: number | null
          default_validity_days: number | null
          enable_custom_items: boolean | null
          hub_company_id: string
          id: string
          n8n_gen_draft_preview: boolean | null
          n8n_gen_final_quote: boolean | null
          n8n_gen_list_actions: boolean | null
          n8n_webhook_url: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          default_delivery_days?: number | null
          default_validity_days?: number | null
          enable_custom_items?: boolean | null
          hub_company_id: string
          id?: string
          n8n_gen_draft_preview?: boolean | null
          n8n_gen_final_quote?: boolean | null
          n8n_gen_list_actions?: boolean | null
          n8n_webhook_url?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          default_delivery_days?: number | null
          default_validity_days?: number | null
          enable_custom_items?: boolean | null
          hub_company_id?: string
          id?: string
          n8n_gen_draft_preview?: boolean | null
          n8n_gen_final_quote?: boolean | null
          n8n_gen_list_actions?: boolean | null
          n8n_webhook_url?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_crm_price_list_items: {
        Row: {
          calc_snapshot: Json | null
          created_at: string | null
          id: string
          price_list_id: string | null
          product_id: string | null
          sell_unit: string | null
          suggested_price: number | null
          updated_at: string | null
        }
        Insert: {
          calc_snapshot?: Json | null
          created_at?: string | null
          id?: string
          price_list_id?: string | null
          product_id?: string | null
          sell_unit?: string | null
          suggested_price?: number | null
          updated_at?: string | null
        }
        Update: {
          calc_snapshot?: Json | null
          created_at?: string | null
          id?: string
          price_list_id?: string | null
          product_id?: string | null
          sell_unit?: string | null
          suggested_price?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_crm_price_list_items_price_list_id_fkey"
            columns: ["price_list_id"]
            isOneToOne: false
            referencedRelation: "mod_crm_price_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_crm_price_lists: {
        Row: {
          channel: string
          company_id: string | null
          created_at: string | null
          hub_company_id: string | null
          id: string
          name: string
          rounding_rule: string | null
          updated_at: string | null
        }
        Insert: {
          channel: string
          company_id?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string
          name: string
          rounding_rule?: string | null
          updated_at?: string | null
        }
        Update: {
          channel?: string
          company_id?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string
          name?: string
          rounding_rule?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_erp_stock_dof_cargas: {
        Row: {
          created_at: string | null
          created_by: string | null
          dof_lote_id: string | null
          entry_date: string | null
          hub_company_id: string
          id: string
          product_id: string | null
          quantity: number | null
          remaining_quantity: number | null
          total_price: number | null
          unit_price: number | null
          updated_at: string | null
          volume_m3: number | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          dof_lote_id?: string | null
          entry_date?: string | null
          hub_company_id: string
          id?: string
          product_id?: string | null
          quantity?: number | null
          remaining_quantity?: number | null
          total_price?: number | null
          unit_price?: number | null
          updated_at?: string | null
          volume_m3?: number | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          dof_lote_id?: string | null
          entry_date?: string | null
          hub_company_id?: string
          id?: string
          product_id?: string | null
          quantity?: number | null
          remaining_quantity?: number | null
          total_price?: number | null
          unit_price?: number | null
          updated_at?: string | null
          volume_m3?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_erp_stock_dof_cargas_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "mod_erp_stock_dof_lotes"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_erp_stock_dof_files: {
        Row: {
          dof_lote_id: string | null
          file_name: string | null
          file_type: string | null
          file_url: string | null
          id: string
          uploaded_at: string | null
          uploaded_by: string | null
        }
        Insert: {
          dof_lote_id?: string | null
          file_name?: string | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          uploaded_at?: string | null
          uploaded_by?: string | null
        }
        Update: {
          dof_lote_id?: string | null
          file_name?: string | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          uploaded_at?: string | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_erp_stock_dof_files_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "mod_erp_stock_dof_lotes"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_erp_stock_dof_lotes: {
        Row: {
          associated_product_type: string | null
          color_tag: string | null
          created_at: string | null
          created_by: string | null
          current_quantity: number | null
          dof_file_url: string | null
          dof_number: string | null
          entry_date: string | null
          hub_company_id: string
          id: string
          initial_quantity: number | null
          notes: string | null
          scientific_name: string | null
          species_id: string | null
          status: string | null
          supplier_id: string | null
          total_price: number | null
          unit: string | null
          unit_price: number | null
          updated_at: string | null
          wood_species: string | null
        }
        Insert: {
          associated_product_type?: string | null
          color_tag?: string | null
          created_at?: string | null
          created_by?: string | null
          current_quantity?: number | null
          dof_file_url?: string | null
          dof_number?: string | null
          entry_date?: string | null
          hub_company_id: string
          id?: string
          initial_quantity?: number | null
          notes?: string | null
          scientific_name?: string | null
          species_id?: string | null
          status?: string | null
          supplier_id?: string | null
          total_price?: number | null
          unit?: string | null
          unit_price?: number | null
          updated_at?: string | null
          wood_species?: string | null
        }
        Update: {
          associated_product_type?: string | null
          color_tag?: string | null
          created_at?: string | null
          created_by?: string | null
          current_quantity?: number | null
          dof_file_url?: string | null
          dof_number?: string | null
          entry_date?: string | null
          hub_company_id?: string
          id?: string
          initial_quantity?: number | null
          notes?: string | null
          scientific_name?: string | null
          species_id?: string | null
          status?: string | null
          supplier_id?: string | null
          total_price?: number | null
          unit?: string | null
          unit_price?: number | null
          updated_at?: string | null
          wood_species?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_dof_lotes_species"
            columns: ["species_id"]
            isOneToOne: false
            referencedRelation: "mod_estoque_especies_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_dof_lotes_supplier"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "mod_supply_fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_erp_stock_dof_saidas: {
        Row: {
          created_at: string | null
          created_by: string | null
          dof_carga_id: string | null
          exit_date: string | null
          exit_type: string | null
          hub_company_id: string
          id: string
          is_manual_allocation: boolean | null
          movement_id: string | null
          notes: string | null
          product_id: string | null
          quantity: number | null
          volume_m3: number | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          dof_carga_id?: string | null
          exit_date?: string | null
          exit_type?: string | null
          hub_company_id: string
          id?: string
          is_manual_allocation?: boolean | null
          movement_id?: string | null
          notes?: string | null
          product_id?: string | null
          quantity?: number | null
          volume_m3?: number | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          dof_carga_id?: string | null
          exit_date?: string | null
          exit_type?: string | null
          hub_company_id?: string
          id?: string
          is_manual_allocation?: boolean | null
          movement_id?: string | null
          notes?: string | null
          product_id?: string | null
          quantity?: number | null
          volume_m3?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_erp_stock_dof_saidas_dof_carga_id_fkey"
            columns: ["dof_carga_id"]
            isOneToOne: false
            referencedRelation: "mod_erp_stock_dof_cargas"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_estoque_especies_catalogo: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string
          is_global: boolean | null
          popular_name: string | null
          scientific_name: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string
          is_global?: boolean | null
          popular_name?: string | null
          scientific_name?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string
          is_global?: boolean | null
          popular_name?: string | null
          scientific_name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_estoque_produto_madeira: {
        Row: {
          created_at: string | null
          hub_company_id: string
          id: string
          mostrar_no_dof: boolean | null
          nome_cientifico: string | null
          nome_popular: string
          tipo_origem: string | null
          trabalhamos_com: boolean | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          hub_company_id: string
          id?: string
          mostrar_no_dof?: boolean | null
          nome_cientifico?: string | null
          nome_popular: string
          tipo_origem?: string | null
          trabalhamos_com?: boolean | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string
          id?: string
          mostrar_no_dof?: boolean | null
          nome_cientifico?: string | null
          nome_popular?: string
          tipo_origem?: string | null
          trabalhamos_com?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_finance_cost_profiles: {
        Row: {
          card_fee_percent: number | null
          channel: string
          commission_percent: number | null
          company_id: string | null
          created_at: string | null
          freight_cost: number | null
          hub_company_id: string | null
          id: string
          logistics_out_cost: number | null
          loss_percent: number | null
          marketplace_fee_percent: number | null
          product_id: string | null
          purchase_cost: number | null
          purchase_unit: string | null
          tax_out_percent: number | null
          updated_at: string | null
        }
        Insert: {
          card_fee_percent?: number | null
          channel: string
          commission_percent?: number | null
          company_id?: string | null
          created_at?: string | null
          freight_cost?: number | null
          hub_company_id?: string | null
          id?: string
          logistics_out_cost?: number | null
          loss_percent?: number | null
          marketplace_fee_percent?: number | null
          product_id?: string | null
          purchase_cost?: number | null
          purchase_unit?: string | null
          tax_out_percent?: number | null
          updated_at?: string | null
        }
        Update: {
          card_fee_percent?: number | null
          channel?: string
          commission_percent?: number | null
          company_id?: string | null
          created_at?: string | null
          freight_cost?: number | null
          hub_company_id?: string | null
          id?: string
          logistics_out_cost?: number | null
          loss_percent?: number | null
          marketplace_fee_percent?: number | null
          product_id?: string | null
          purchase_cost?: number | null
          purchase_unit?: string | null
          tax_out_percent?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_gestao_atas_reuniao: {
        Row: {
          company_id: string | null
          conteudo: string | null
          created_at: string | null
          created_by: string | null
          decisoes: string[] | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          proximos_passos: string[] | null
          reuniao_id: string | null
          updated_at: string | null
        }
        Insert: {
          company_id?: string | null
          conteudo?: string | null
          created_at?: string | null
          created_by?: string | null
          decisoes?: string[] | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          proximos_passos?: string[] | null
          reuniao_id?: string | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string | null
          conteudo?: string | null
          created_at?: string | null
          created_by?: string | null
          decisoes?: string[] | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          proximos_passos?: string[] | null
          reuniao_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_gestao_atas_reuniao_reuniao_id_fkey"
            columns: ["reuniao_id"]
            isOneToOne: false
            referencedRelation: "mod_gestao_reunioes"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_gestao_planos_acao: {
        Row: {
          company_id: string | null
          created_at: string | null
          created_by: string | null
          how_como: string | null
          how_much_quanto: number | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          responsavel_id: string | null
          reuniao_id: string | null
          setor: string | null
          status: string | null
          titulo: string | null
          updated_at: string | null
          what_o_que: string | null
          when_quando: string | null
          where_onde: string | null
          who_quem: string | null
          why_por_que: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          how_como?: string | null
          how_much_quanto?: number | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          responsavel_id?: string | null
          reuniao_id?: string | null
          setor?: string | null
          status?: string | null
          titulo?: string | null
          updated_at?: string | null
          what_o_que?: string | null
          when_quando?: string | null
          where_onde?: string | null
          who_quem?: string | null
          why_por_que?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          how_como?: string | null
          how_much_quanto?: number | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          responsavel_id?: string | null
          reuniao_id?: string | null
          setor?: string | null
          status?: string | null
          titulo?: string | null
          updated_at?: string | null
          what_o_que?: string | null
          when_quando?: string | null
          where_onde?: string | null
          who_quem?: string | null
          why_por_que?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_gestao_planos_acao_reuniao_id_fkey"
            columns: ["reuniao_id"]
            isOneToOne: false
            referencedRelation: "mod_gestao_reunioes"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_gestao_reunioes: {
        Row: {
          company_id: string | null
          created_at: string | null
          data_hora: string | null
          duracao_minutos: number | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          local: string | null
          participantes: string[] | null
          pauta: string | null
          setor: string | null
          status: string | null
          tipo: string | null
          titulo: string | null
          updated_at: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          data_hora?: string | null
          duracao_minutos?: number | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          local?: string | null
          participantes?: string[] | null
          pauta?: string | null
          setor?: string | null
          status?: string | null
          tipo?: string | null
          titulo?: string | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          data_hora?: string | null
          duracao_minutos?: number | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          local?: string | null
          participantes?: string[] | null
          pauta?: string | null
          setor?: string | null
          status?: string | null
          tipo?: string | null
          titulo?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_logistics_deliveries: {
        Row: {
          company_id: string | null
          created_at: string | null
          customer_id: string | null
          customer_phone: string | null
          delivery_address: string | null
          delivery_date: string | null
          delivery_photos: Json | null
          distance_km: number | null
          dof_color_tag: string | null
          dof_lote_id: string | null
          dof_number: string | null
          driver_name: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          mod_customer_id: string | null
          notes: string | null
          order_id: string | null
          payment_terms: string | null
          scheduled_date: string | null
          signature_data: string | null
          signed_at: string | null
          signed_by_name: string | null
          status: string | null
          tracking_code: string | null
          tracking_sent_at: string | null
          updated_at: string | null
          vehicle_info: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          customer_phone?: string | null
          delivery_address?: string | null
          delivery_date?: string | null
          delivery_photos?: Json | null
          distance_km?: number | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          driver_name?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          mod_customer_id?: string | null
          notes?: string | null
          order_id?: string | null
          payment_terms?: string | null
          scheduled_date?: string | null
          signature_data?: string | null
          signed_at?: string | null
          signed_by_name?: string | null
          status?: string | null
          tracking_code?: string | null
          tracking_sent_at?: string | null
          updated_at?: string | null
          vehicle_info?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          customer_phone?: string | null
          delivery_address?: string | null
          delivery_date?: string | null
          delivery_photos?: Json | null
          distance_km?: number | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          driver_name?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          mod_customer_id?: string | null
          notes?: string | null
          order_id?: string | null
          payment_terms?: string | null
          scheduled_date?: string | null
          signature_data?: string | null
          signed_at?: string | null
          signed_by_name?: string | null
          status?: string | null
          tracking_code?: string | null
          tracking_sent_at?: string | null
          updated_at?: string | null
          vehicle_info?: string | null
        }
        Relationships: []
      }
      mod_logistics_vehicles: {
        Row: {
          company_id: string | null
          created_at: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          km: number | null
          plate: string | null
          status: string | null
          type: string | null
          updated_at: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          km?: number | null
          plate?: string | null
          status?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          km?: number | null
          plate?: string | null
          status?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_marketing_ads_integrations: {
        Row: {
          access_token: string | null
          account_id: string | null
          client_id: string | null
          client_secret: string | null
          company_id: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          last_sync_at: string | null
          platform: string | null
          sync_error: string | null
          sync_status: string | null
          updated_at: string | null
        }
        Insert: {
          access_token?: string | null
          account_id?: string | null
          client_id?: string | null
          client_secret?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          last_sync_at?: string | null
          platform?: string | null
          sync_error?: string | null
          sync_status?: string | null
          updated_at?: string | null
        }
        Update: {
          access_token?: string | null
          account_id?: string | null
          client_id?: string | null
          client_secret?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          last_sync_at?: string | null
          platform?: string | null
          sync_error?: string | null
          sync_status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_marketing_campaigns: {
        Row: {
          actual_cost: number | null
          actual_leads: number | null
          budget: number | null
          channel: string | null
          clicks: number | null
          company_id: string | null
          conversion_rate: number | null
          conversions: number | null
          cost_center_id: string | null
          created_at: string | null
          end_date: string | null
          external_campaign_id: string | null
          google_customer_id: string | null
          hub_company_id: string | null
          id: string
          impressions: number | null
          investment: number | null
          last_sync_at: string | null
          lead_goal: number | null
          meta_account_id: string | null
          name: string | null
          platform: string | null
          spent: number | null
          start_date: string | null
          status: string | null
          sync_status: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          actual_cost?: number | null
          actual_leads?: number | null
          budget?: number | null
          channel?: string | null
          clicks?: number | null
          company_id?: string | null
          conversion_rate?: number | null
          conversions?: number | null
          cost_center_id?: string | null
          created_at?: string | null
          end_date?: string | null
          external_campaign_id?: string | null
          google_customer_id?: string | null
          hub_company_id?: string | null
          id?: string
          impressions?: number | null
          investment?: number | null
          last_sync_at?: string | null
          lead_goal?: number | null
          meta_account_id?: string | null
          name?: string | null
          platform?: string | null
          spent?: number | null
          start_date?: string | null
          status?: string | null
          sync_status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          actual_cost?: number | null
          actual_leads?: number | null
          budget?: number | null
          channel?: string | null
          clicks?: number | null
          company_id?: string | null
          conversion_rate?: number | null
          conversions?: number | null
          cost_center_id?: string | null
          created_at?: string | null
          end_date?: string | null
          external_campaign_id?: string | null
          google_customer_id?: string | null
          hub_company_id?: string | null
          id?: string
          impressions?: number | null
          investment?: number | null
          last_sync_at?: string | null
          lead_goal?: number | null
          meta_account_id?: string | null
          name?: string | null
          platform?: string | null
          spent?: number | null
          start_date?: string | null
          status?: string | null
          sync_status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_production_order_history: {
        Row: {
          action_description: string | null
          action_details: Json | null
          action_type: string | null
          company_id: string | null
          created_at: string | null
          id: string
          performed_by: string | null
          performed_by_name: string | null
          production_order_id: string | null
        }
        Insert: {
          action_description?: string | null
          action_details?: Json | null
          action_type?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string
          performed_by?: string | null
          performed_by_name?: string | null
          production_order_id?: string | null
        }
        Update: {
          action_description?: string | null
          action_details?: Json | null
          action_type?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string
          performed_by?: string | null
          performed_by_name?: string | null
          production_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_production_order_history_production_order_id_fkey"
            columns: ["production_order_id"]
            isOneToOne: false
            referencedRelation: "mod_production_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_production_order_steps: {
        Row: {
          assigned_to: string | null
          company_id: string | null
          completed_at: string | null
          created_at: string | null
          executor_observation: string | null
          id: string
          is_completed: boolean | null
          notes: string | null
          production_order_id: string | null
          started_at: string | null
          status: string | null
          step_name: string
          step_order: number | null
          updated_at: string | null
          vendor_observation: string | null
        }
        Insert: {
          assigned_to?: string | null
          company_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          executor_observation?: string | null
          id?: string
          is_completed?: boolean | null
          notes?: string | null
          production_order_id?: string | null
          started_at?: string | null
          status?: string | null
          step_name: string
          step_order?: number | null
          updated_at?: string | null
          vendor_observation?: string | null
        }
        Update: {
          assigned_to?: string | null
          company_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          executor_observation?: string | null
          id?: string
          is_completed?: boolean | null
          notes?: string | null
          production_order_id?: string | null
          started_at?: string | null
          status?: string | null
          step_name?: string
          step_order?: number | null
          updated_at?: string | null
          vendor_observation?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_production_order_steps_production_order_id_fkey"
            columns: ["production_order_id"]
            isOneToOne: false
            referencedRelation: "mod_production_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_production_orders: {
        Row: {
          assigned_operator: string | null
          company_id: string
          created_at: string | null
          customer_id: string | null
          dof_color_tag: string | null
          dof_lote_id: string | null
          dof_number: string | null
          execution_process: string | null
          expected_finish_date: string | null
          finish_date: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          issue_notes: string | null
          mod_customer_id: string | null
          mod_quote_id: string | null
          order_id: string | null
          payment_terms: string | null
          product_name: string
          production_finished_at: string | null
          production_paused_at: string | null
          production_started_at: string | null
          quality_notes: string | null
          quantity: number
          quote_id: string | null
          start_date: string | null
          status: string | null
          total_pause_time_minutes: number | null
          updated_at: string | null
        }
        Insert: {
          assigned_operator?: string | null
          company_id: string
          created_at?: string | null
          customer_id?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          execution_process?: string | null
          expected_finish_date?: string | null
          finish_date?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          issue_notes?: string | null
          mod_customer_id?: string | null
          mod_quote_id?: string | null
          order_id?: string | null
          payment_terms?: string | null
          product_name: string
          production_finished_at?: string | null
          production_paused_at?: string | null
          production_started_at?: string | null
          quality_notes?: string | null
          quantity: number
          quote_id?: string | null
          start_date?: string | null
          status?: string | null
          total_pause_time_minutes?: number | null
          updated_at?: string | null
        }
        Update: {
          assigned_operator?: string | null
          company_id?: string
          created_at?: string | null
          customer_id?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          execution_process?: string | null
          expected_finish_date?: string | null
          finish_date?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          issue_notes?: string | null
          mod_customer_id?: string | null
          mod_quote_id?: string | null
          order_id?: string | null
          payment_terms?: string | null
          product_name?: string
          production_finished_at?: string | null
          production_paused_at?: string | null
          production_started_at?: string | null
          quality_notes?: string | null
          quantity?: number
          quote_id?: string | null
          start_date?: string | null
          status?: string | null
          total_pause_time_minutes?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_production_pause_reasons: {
        Row: {
          company_id: string
          created_at: string | null
          description: string | null
          hub_company_id: string | null
          id: string
          is_active: boolean | null
          is_default: boolean | null
          reason_text: string
          usage_count: number | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          reason_text: string
          usage_count?: number | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          reason_text?: string
          usage_count?: number | null
        }
        Relationships: []
      }
      mod_production_pauses: {
        Row: {
          company_id: string | null
          duration_minutes: number | null
          id: string
          notes: string | null
          pause_reason_id: string | null
          paused_at: string | null
          paused_by: string | null
          production_order_id: string | null
          resumed_at: string | null
          resumed_by: string | null
          step_id: string | null
        }
        Insert: {
          company_id?: string | null
          duration_minutes?: number | null
          id?: string
          notes?: string | null
          pause_reason_id?: string | null
          paused_at?: string | null
          paused_by?: string | null
          production_order_id?: string | null
          resumed_at?: string | null
          resumed_by?: string | null
          step_id?: string | null
        }
        Update: {
          company_id?: string | null
          duration_minutes?: number | null
          id?: string
          notes?: string | null
          pause_reason_id?: string | null
          paused_at?: string | null
          paused_by?: string | null
          production_order_id?: string | null
          resumed_at?: string | null
          resumed_by?: string | null
          step_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_production_pauses_pause_reason_id_fkey"
            columns: ["pause_reason_id"]
            isOneToOne: false
            referencedRelation: "mod_production_pause_reasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_production_pauses_production_order_id_fkey"
            columns: ["production_order_id"]
            isOneToOne: false
            referencedRelation: "mod_production_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_production_pauses_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "mod_production_order_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_production_quality_control: {
        Row: {
          company_id: string
          created_at: string | null
          customer_id: string | null
          hub_company_id: string | null
          id: string
          inspected_at: string | null
          inspection_notes: string | null
          inspector_id: string | null
          issues_found: string | null
          production_order_id: string | null
          resolution_notes: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          customer_id?: string | null
          hub_company_id?: string | null
          id?: string
          inspected_at?: string | null
          inspection_notes?: string | null
          inspector_id?: string | null
          issues_found?: string | null
          production_order_id?: string | null
          resolution_notes?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          customer_id?: string | null
          hub_company_id?: string | null
          id?: string
          inspected_at?: string | null
          inspection_notes?: string | null
          inspector_id?: string | null
          issues_found?: string | null
          production_order_id?: string | null
          resolution_notes?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_production_quality_control_production_order_id_fkey"
            columns: ["production_order_id"]
            isOneToOne: false
            referencedRelation: "mod_production_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_production_step_templates: {
        Row: {
          company_id: string
          created_at: string | null
          hub_company_id: string | null
          id: string
          is_default: boolean | null
          step_description: string | null
          step_name: string
          updated_at: string | null
          usage_count: number | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          hub_company_id?: string | null
          id?: string
          is_default?: boolean | null
          step_description?: string | null
          step_name: string
          updated_at?: string | null
          usage_count?: number | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          hub_company_id?: string | null
          id?: string
          is_default?: boolean | null
          step_description?: string | null
          step_name?: string
          updated_at?: string | null
          usage_count?: number | null
        }
        Relationships: []
      }
      mod_rh_candidatos: {
        Row: {
          classification: string | null
          classification_score: number | null
          company_id: string | null
          created_at: string | null
          created_by: string | null
          education_level: string | null
          email: string | null
          experience_years: number | null
          id: string
          linkedin_profile: string | null
          name: string | null
          phone: string | null
          position_applied: string | null
          resume_file_url: string | null
          resume_url: string | null
          skills: Json | null
          source: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          classification?: string | null
          classification_score?: number | null
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          education_level?: string | null
          email?: string | null
          experience_years?: number | null
          id?: string
          linkedin_profile?: string | null
          name?: string | null
          phone?: string | null
          position_applied?: string | null
          resume_file_url?: string | null
          resume_url?: string | null
          skills?: Json | null
          source?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          classification?: string | null
          classification_score?: number | null
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          education_level?: string | null
          email?: string | null
          experience_years?: number | null
          id?: string
          linkedin_profile?: string | null
          name?: string | null
          phone?: string | null
          position_applied?: string | null
          resume_file_url?: string | null
          resume_url?: string | null
          skills?: Json | null
          source?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_rh_controle_ponto: {
        Row: {
          break_end_time: string | null
          break_start_time: string | null
          check_in_time: string | null
          check_out_time: string | null
          company_id: string | null
          created_at: string | null
          date: string | null
          id: string
          notes: string | null
          overtime_hours: number | null
          status: string | null
          total_hours: number | null
          user_id: string | null
        }
        Insert: {
          break_end_time?: string | null
          break_start_time?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          company_id?: string | null
          created_at?: string | null
          date?: string | null
          id?: string
          notes?: string | null
          overtime_hours?: number | null
          status?: string | null
          total_hours?: number | null
          user_id?: string | null
        }
        Update: {
          break_end_time?: string | null
          break_start_time?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          company_id?: string | null
          created_at?: string | null
          date?: string | null
          id?: string
          notes?: string | null
          overtime_hours?: number | null
          status?: string | null
          total_hours?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_rh_entrevistas: {
        Row: {
          approved: boolean | null
          candidate_id: string | null
          company_id: string | null
          created_at: string | null
          duration_minutes: number | null
          id: string
          interview_type: string | null
          interviewer_id: string | null
          location: string | null
          meeting_link: string | null
          notes: string | null
          scheduled_date: string | null
          score: number | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          approved?: boolean | null
          candidate_id?: string | null
          company_id?: string | null
          created_at?: string | null
          duration_minutes?: number | null
          id?: string
          interview_type?: string | null
          interviewer_id?: string | null
          location?: string | null
          meeting_link?: string | null
          notes?: string | null
          scheduled_date?: string | null
          score?: number | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          approved?: boolean | null
          candidate_id?: string | null
          company_id?: string | null
          created_at?: string | null
          duration_minutes?: number | null
          id?: string
          interview_type?: string | null
          interviewer_id?: string | null
          location?: string | null
          meeting_link?: string | null
          notes?: string | null
          scheduled_date?: string | null
          score?: number | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_interviews_candidate"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "mod_rh_candidatos"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_rh_funcionarios: {
        Row: {
          address: string | null
          birth_date: string | null
          company_id: string | null
          cpf: string | null
          created_at: string | null
          department: string | null
          email: string | null
          hire_date: string | null
          hub_company_id: string | null
          id: string
          is_archived: boolean | null
          name: string | null
          phone: string | null
          position: string | null
          role: string | null
          salary: number | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          address?: string | null
          birth_date?: string | null
          company_id?: string | null
          cpf?: string | null
          created_at?: string | null
          department?: string | null
          email?: string | null
          hire_date?: string | null
          hub_company_id?: string | null
          id?: string
          is_archived?: boolean | null
          name?: string | null
          phone?: string | null
          position?: string | null
          role?: string | null
          salary?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          address?: string | null
          birth_date?: string | null
          company_id?: string | null
          cpf?: string | null
          created_at?: string | null
          department?: string | null
          email?: string | null
          hire_date?: string | null
          hub_company_id?: string | null
          id?: string
          is_archived?: boolean | null
          name?: string | null
          phone?: string | null
          position?: string | null
          role?: string | null
          salary?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_rh_historico_funcionario: {
        Row: {
          attachments: Json | null
          company_id: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          employee_id: string | null
          entry_type: string | null
          event_date: string | null
          id: string
          metadata: Json | null
          severity: string | null
          title: string | null
          updated_at: string | null
        }
        Insert: {
          attachments?: Json | null
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          employee_id?: string | null
          entry_type?: string | null
          event_date?: string | null
          id?: string
          metadata?: Json | null
          severity?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          attachments?: Json | null
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          employee_id?: string | null
          entry_type?: string | null
          event_date?: string | null
          id?: string
          metadata?: Json | null
          severity?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_history_employee"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "mod_rh_funcionarios"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_supply_fornecedores: {
        Row: {
          address: string | null
          cnpj: string | null
          company_id: string | null
          contact_person: string | null
          created_at: string | null
          email: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          name: string | null
          notes: string | null
          phone: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          cnpj?: string | null
          company_id?: string | null
          contact_person?: string | null
          created_at?: string | null
          email?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          name?: string | null
          notes?: string | null
          phone?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          cnpj?: string | null
          company_id?: string | null
          contact_person?: string | null
          created_at?: string | null
          email?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          name?: string | null
          notes?: string | null
          phone?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_supply_pedidos_compra: {
        Row: {
          company_id: string | null
          created_at: string | null
          delivery_date: string | null
          expected_delivery_date: string | null
          financial_entry_id: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          notes: string | null
          order_number: string | null
          status: string | null
          supplier_id: string | null
          total_amount: number | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          delivery_date?: string | null
          expected_delivery_date?: string | null
          financial_entry_id?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          notes?: string | null
          order_number?: string | null
          status?: string | null
          supplier_id?: string | null
          total_amount?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          delivery_date?: string | null
          expected_delivery_date?: string | null
          financial_entry_id?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          notes?: string | null
          order_number?: string | null
          status?: string | null
          supplier_id?: string | null
          total_amount?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_supply_pedidos_compra_itens: {
        Row: {
          created_at: string | null
          id: string
          product_description: string | null
          product_name: string | null
          purchase_order_id: string | null
          quantity: number | null
          total_price: number | null
          unit_price: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          product_description?: string | null
          product_name?: string | null
          purchase_order_id?: string | null
          quantity?: number | null
          total_price?: number | null
          unit_price?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          product_description?: string | null
          product_name?: string | null
          purchase_order_id?: string | null
          quantity?: number | null
          total_price?: number | null
          unit_price?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_supply_pedidos_compra_itens_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "mod_supply_pedidos_compra"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      bank_accounts: {
        Row: {
          account_number: string | null
          account_type: string | null
          agency: string | null
          bank_code: string | null
          bank_name: string | null
          company_id: string | null
          created_at: string | null
          current_balance: number | null
          hub_company_id: string | null
          id: string | null
          initial_balance: number | null
          is_active: boolean | null
          updated_at: string | null
        }
        Insert: {
          account_number?: string | null
          account_type?: string | null
          agency?: string | null
          bank_code?: string | null
          bank_name?: string | null
          company_id?: string | null
          created_at?: string | null
          current_balance?: number | null
          hub_company_id?: string | null
          id?: string | null
          initial_balance?: number | null
          is_active?: boolean | null
          updated_at?: string | null
        }
        Update: {
          account_number?: string | null
          account_type?: string | null
          agency?: string | null
          bank_code?: string | null
          bank_name?: string | null
          company_id?: string | null
          created_at?: string | null
          current_balance?: number | null
          hub_company_id?: string | null
          id?: string | null
          initial_balance?: number | null
          is_active?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      catalog_fiscal_data: {
        Row: {
          dof_required: boolean | null
          dof_type: string | null
          ibama_code: string | null
          id: string | null
          ncm: string | null
          origin_code: number | null
        }
        Insert: {
          dof_required?: boolean | null
          dof_type?: string | null
          ibama_code?: string | null
          id?: string | null
          ncm?: string | null
          origin_code?: number | null
        }
        Update: {
          dof_required?: boolean | null
          dof_type?: string | null
          ibama_code?: string | null
          id?: string | null
          ncm?: string | null
          origin_code?: number | null
        }
        Relationships: []
      }
      catalog_items: {
        Row: {
          category_id: string | null
          commercial_unit: string | null
          conversion_factor: number | null
          cost_price: number | null
          created_at: string | null
          description: string | null
          finish: string | null
          gross_weight: number | null
          height: number | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          legacy_dims: string | null
          legacy_specs: string | null
          length: number | null
          material: string | null
          name: string | null
          net_weight: number | null
          planing_surcharge_percent: number | null
          processing_type: string | null
          purchase_unit: string | null
          sale_price: number | null
          sku: string | null
          supplier_code: string | null
          tags: string[] | null
          unit_of_measure: string | null
          updated_at: string | null
          width: number | null
        }
        Insert: {
          category_id?: string | null
          commercial_unit?: string | null
          conversion_factor?: number | null
          cost_price?: number | null
          created_at?: string | null
          description?: string | null
          finish?: string | null
          gross_weight?: number | null
          height?: number | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          legacy_dims?: string | null
          legacy_specs?: string | null
          length?: number | null
          material?: string | null
          name?: string | null
          net_weight?: number | null
          planing_surcharge_percent?: number | null
          processing_type?: string | null
          purchase_unit?: string | null
          sale_price?: number | null
          sku?: string | null
          supplier_code?: string | null
          tags?: string[] | null
          unit_of_measure?: string | null
          updated_at?: string | null
          width?: number | null
        }
        Update: {
          category_id?: string | null
          commercial_unit?: string | null
          conversion_factor?: number | null
          cost_price?: number | null
          created_at?: string | null
          description?: string | null
          finish?: string | null
          gross_weight?: number | null
          height?: number | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          legacy_dims?: string | null
          legacy_specs?: string | null
          length?: number | null
          material?: string | null
          name?: string | null
          net_weight?: number | null
          planing_surcharge_percent?: number | null
          processing_type?: string | null
          purchase_unit?: string | null
          sale_price?: number | null
          sku?: string | null
          supplier_code?: string | null
          tags?: string[] | null
          unit_of_measure?: string | null
          updated_at?: string | null
          width?: number | null
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string | null
          description: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          name: string | null
          parent_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          parent_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          parent_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      chart_of_accounts: {
        Row: {
          code: string | null
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          name: string | null
          parent_id: string | null
          type: string | null
          updated_at: string | null
        }
        Insert: {
          code?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
          parent_id?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
          parent_id?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      clientes: {
        Row: {
          address: string | null
          block: string | null
          budget_range: string | null
          city: string | null
          company_id: string | null
          complement: string | null
          condominium: string | null
          created_at: string | null
          customer_type: string | null
          document: string | null
          email: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          interest: string | null
          is_active: boolean | null
          km: string | null
          lot: string | null
          name: string | null
          neighborhood: string | null
          number: string | null
          phone: string | null
          phone_secondary: string | null
          phone_secondary_type: string | null
          phone_secondary_whatsapp: boolean | null
          phone_type: string | null
          phone_whatsapp: boolean | null
          reference: string | null
          source: string | null
          stage: string | null
          state: string | null
          street_name: string | null
          street_type: string | null
          updated_at: string | null
          value: number | null
          zip_code: string | null
        }
        Insert: {
          address?: string | null
          block?: string | null
          budget_range?: never
          city?: string | null
          company_id?: string | null
          complement?: string | null
          condominium?: string | null
          created_at?: string | null
          customer_type?: string | null
          document?: string | null
          email?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          interest?: never
          is_active?: boolean | null
          km?: string | null
          lot?: string | null
          name?: string | null
          neighborhood?: string | null
          number?: string | null
          phone?: string | null
          phone_secondary?: string | null
          phone_secondary_type?: string | null
          phone_secondary_whatsapp?: boolean | null
          phone_type?: string | null
          phone_whatsapp?: boolean | null
          reference?: string | null
          source?: never
          stage?: never
          state?: string | null
          street_name?: string | null
          street_type?: string | null
          updated_at?: string | null
          value?: never
          zip_code?: string | null
        }
        Update: {
          address?: string | null
          block?: string | null
          budget_range?: never
          city?: string | null
          company_id?: string | null
          complement?: string | null
          condominium?: string | null
          created_at?: string | null
          customer_type?: string | null
          document?: string | null
          email?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          interest?: never
          is_active?: boolean | null
          km?: string | null
          lot?: string | null
          name?: string | null
          neighborhood?: string | null
          number?: string | null
          phone?: string | null
          phone_secondary?: string | null
          phone_secondary_type?: string | null
          phone_secondary_whatsapp?: boolean | null
          phone_type?: string | null
          phone_whatsapp?: boolean | null
          reference?: string | null
          source?: never
          stage?: never
          state?: string | null
          street_name?: string | null
          street_type?: string | null
          updated_at?: string | null
          value?: never
          zip_code?: string | null
        }
        Relationships: []
      }
      company_n8n_integrations: {
        Row: {
          created_at: string | null
          id: string | null
          is_active: boolean | null
          n8n_api_key: string | null
          n8n_url: string | null
          updated_at: string | null
          webhook_url: string | null
          workflow_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          n8n_api_key?: string | null
          n8n_url?: string | null
          updated_at?: string | null
          webhook_url?: string | null
          workflow_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          n8n_api_key?: string | null
          n8n_url?: string | null
          updated_at?: string | null
          webhook_url?: string | null
          workflow_id?: string | null
        }
        Relationships: []
      }
      core_access_levels: {
        Row: {
          created_at: string | null
          description: string | null
          id: string | null
          name: string | null
          permissions: Json | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string | null
          name?: string | null
          permissions?: Json | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string | null
          name?: string | null
          permissions?: Json | null
        }
        Relationships: []
      }
      core_audit_logs: {
        Row: {
          action: string | null
          created_at: string | null
          details: Json | null
          id: string | null
          ip_address: unknown
          resource_id: string | null
          resource_type: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action?: string | null
          created_at?: string | null
          details?: Json | null
          id?: string | null
          ip_address?: unknown
          resource_id?: string | null
          resource_type?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string | null
          created_at?: string | null
          details?: Json | null
          id?: string | null
          ip_address?: unknown
          resource_id?: string | null
          resource_type?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      core_business_units: {
        Row: {
          cnpj: string | null
          code: string | null
          company_id: string | null
          created_at: string | null
          id: string | null
          metadata: Json | null
          name: string | null
          status: Database["public"]["Enums"]["core_hub_status"] | null
          timezone: string | null
          unit_type: string | null
          updated_at: string | null
        }
        Insert: {
          cnpj?: string | null
          code?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string | null
          metadata?: Json | null
          name?: string | null
          status?: Database["public"]["Enums"]["core_hub_status"] | null
          timezone?: string | null
          unit_type?: string | null
          updated_at?: string | null
        }
        Update: {
          cnpj?: string | null
          code?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string | null
          metadata?: Json | null
          name?: string | null
          status?: Database["public"]["Enums"]["core_hub_status"] | null
          timezone?: string | null
          unit_type?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      core_cms_pages: {
        Row: {
          content: Json | null
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          slug: string | null
          title: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          content?: Json | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          slug?: string | null
          title?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          content?: Json | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          slug?: string | null
          title?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      core_companies: {
        Row: {
          cnpj: string | null
          code: string | null
          company_type:
            | Database["public"]["Enums"]["core_hub_company_type"]
            | null
          created_at: string | null
          id: string | null
          legal_name: string | null
          metadata: Json | null
          org_group_id: string | null
          status: Database["public"]["Enums"]["core_hub_status"] | null
          tax_regime: string | null
          timezone: string | null
          trade_name: string | null
          updated_at: string | null
        }
        Insert: {
          cnpj?: string | null
          code?: string | null
          company_type?:
            | Database["public"]["Enums"]["core_hub_company_type"]
            | null
          created_at?: string | null
          id?: string | null
          legal_name?: string | null
          metadata?: Json | null
          org_group_id?: string | null
          status?: Database["public"]["Enums"]["core_hub_status"] | null
          tax_regime?: string | null
          timezone?: string | null
          trade_name?: string | null
          updated_at?: string | null
        }
        Update: {
          cnpj?: string | null
          code?: string | null
          company_type?:
            | Database["public"]["Enums"]["core_hub_company_type"]
            | null
          created_at?: string | null
          id?: string | null
          legal_name?: string | null
          metadata?: Json | null
          org_group_id?: string | null
          status?: Database["public"]["Enums"]["core_hub_status"] | null
          tax_regime?: string | null
          timezone?: string | null
          trade_name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      core_company_types: {
        Row: {
          code: string | null
          color: string | null
          created_at: string | null
          description: string | null
          icon: string | null
          id: string | null
          is_active: boolean | null
          is_system: boolean | null
          metadata: Json | null
          name: string | null
          updated_at: string | null
        }
        Insert: {
          code?: string | null
          color?: string | null
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string | null
          is_active?: boolean | null
          is_system?: boolean | null
          metadata?: Json | null
          name?: string | null
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          color?: string | null
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string | null
          is_active?: boolean | null
          is_system?: boolean | null
          metadata?: Json | null
          name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      core_hub_business_units: {
        Row: {
          cnpj: string | null
          code: string | null
          company_id: string | null
          created_at: string | null
          id: string | null
          metadata: Json | null
          name: string | null
          status: Database["public"]["Enums"]["core_hub_status"] | null
          timezone: string | null
          unit_type: string | null
          updated_at: string | null
        }
        Insert: {
          cnpj?: string | null
          code?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string | null
          metadata?: Json | null
          name?: string | null
          status?: Database["public"]["Enums"]["core_hub_status"] | null
          timezone?: string | null
          unit_type?: string | null
          updated_at?: string | null
        }
        Update: {
          cnpj?: string | null
          code?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string | null
          metadata?: Json | null
          name?: string | null
          status?: Database["public"]["Enums"]["core_hub_status"] | null
          timezone?: string | null
          unit_type?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      core_hub_companies: {
        Row: {
          cnpj: string | null
          code: string | null
          company_type:
            | Database["public"]["Enums"]["core_hub_company_type"]
            | null
          created_at: string | null
          id: string | null
          legal_name: string | null
          metadata: Json | null
          org_group_id: string | null
          status: Database["public"]["Enums"]["core_hub_status"] | null
          tax_regime: string | null
          timezone: string | null
          trade_name: string | null
          updated_at: string | null
        }
        Insert: {
          cnpj?: string | null
          code?: string | null
          company_type?:
            | Database["public"]["Enums"]["core_hub_company_type"]
            | null
          created_at?: string | null
          id?: string | null
          legal_name?: string | null
          metadata?: Json | null
          org_group_id?: string | null
          status?: Database["public"]["Enums"]["core_hub_status"] | null
          tax_regime?: string | null
          timezone?: string | null
          trade_name?: string | null
          updated_at?: string | null
        }
        Update: {
          cnpj?: string | null
          code?: string | null
          company_type?:
            | Database["public"]["Enums"]["core_hub_company_type"]
            | null
          created_at?: string | null
          id?: string | null
          legal_name?: string | null
          metadata?: Json | null
          org_group_id?: string | null
          status?: Database["public"]["Enums"]["core_hub_status"] | null
          tax_regime?: string | null
          timezone?: string | null
          trade_name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      core_hub_company_types: {
        Row: {
          code: string | null
          color: string | null
          created_at: string | null
          description: string | null
          icon: string | null
          id: string | null
          is_active: boolean | null
          is_system: boolean | null
          metadata: Json | null
          name: string | null
          updated_at: string | null
        }
        Insert: {
          code?: string | null
          color?: string | null
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string | null
          is_active?: boolean | null
          is_system?: boolean | null
          metadata?: Json | null
          name?: string | null
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          color?: string | null
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string | null
          is_active?: boolean | null
          is_system?: boolean | null
          metadata?: Json | null
          name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      core_hub_design_components: {
        Row: {
          active_classes: string | null
          base_classes: string | null
          component_type: string | null
          created_at: string | null
          custom_css: string | null
          description: string | null
          disabled_classes: string | null
          hover_classes: string | null
          id: string | null
          preview_url: string | null
          theme_id: string | null
          updated_at: string | null
          variant: string | null
        }
        Insert: {
          active_classes?: string | null
          base_classes?: string | null
          component_type?: string | null
          created_at?: string | null
          custom_css?: string | null
          description?: string | null
          disabled_classes?: string | null
          hover_classes?: string | null
          id?: string | null
          preview_url?: string | null
          theme_id?: string | null
          updated_at?: string | null
          variant?: string | null
        }
        Update: {
          active_classes?: string | null
          base_classes?: string | null
          component_type?: string | null
          created_at?: string | null
          custom_css?: string | null
          description?: string | null
          disabled_classes?: string | null
          hover_classes?: string | null
          id?: string | null
          preview_url?: string | null
          theme_id?: string | null
          updated_at?: string | null
          variant?: string | null
        }
        Relationships: []
      }
      core_hub_design_presets: {
        Row: {
          config: Json | null
          created_at: string | null
          description: string | null
          id: string | null
          is_active: boolean | null
          is_system: boolean | null
          name: string | null
          preset_type: string | null
          slug: string | null
          thumbnail_url: string | null
          updated_at: string | null
        }
        Insert: {
          config?: Json | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_active?: boolean | null
          is_system?: boolean | null
          name?: string | null
          preset_type?: string | null
          slug?: string | null
          thumbnail_url?: string | null
          updated_at?: string | null
        }
        Update: {
          config?: Json | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_active?: boolean | null
          is_system?: boolean | null
          name?: string | null
          preset_type?: string | null
          slug?: string | null
          thumbnail_url?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      core_hub_design_system_settings: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          id: string | null
          setting_key: string | null
          setting_value: Json | null
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          setting_key?: string | null
          setting_value?: Json | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          setting_key?: string | null
          setting_value?: Json | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      core_hub_design_themes: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          effective_scope: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          is_default: boolean | null
          is_global: boolean | null
          module_id: string | null
          name: string | null
          parent_theme_id: string | null
          priority: number | null
          scope_set_id: string | null
          slug: string | null
          type: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          effective_scope?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_default?: boolean | null
          is_global?: boolean | null
          module_id?: string | null
          name?: string | null
          parent_theme_id?: string | null
          priority?: number | null
          scope_set_id?: string | null
          slug?: string | null
          type?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          effective_scope?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_default?: boolean | null
          is_global?: boolean | null
          module_id?: string | null
          name?: string | null
          parent_theme_id?: string | null
          priority?: number | null
          scope_set_id?: string | null
          slug?: string | null
          type?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      core_hub_design_tokens: {
        Row: {
          category: string | null
          created_at: string | null
          css_variable: string | null
          description: string | null
          id: string | null
          subcategory: string | null
          theme_id: string | null
          token_name: string | null
          token_value: string | null
          updated_at: string | null
          usage_context: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          css_variable?: string | null
          description?: string | null
          id?: string | null
          subcategory?: string | null
          theme_id?: string | null
          token_name?: string | null
          token_value?: string | null
          updated_at?: string | null
          usage_context?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          css_variable?: string | null
          description?: string | null
          id?: string | null
          subcategory?: string | null
          theme_id?: string | null
          token_name?: string | null
          token_value?: string | null
          updated_at?: string | null
          usage_context?: string | null
        }
        Relationships: []
      }
      core_hub_module_resource_scopes: {
        Row: {
          created_at: string | null
          domains_config: Json | null
          effective_scope:
            | Database["public"]["Enums"]["core_hub_tenant_scope"]
            | null
          id: string | null
          inherit_mode:
            | Database["public"]["Enums"]["core_hub_inherit_mode"]
            | null
          module_id: string | null
          notes: string | null
          org_group_id: string | null
          resource_id: string | null
          resource_type: string | null
          scope_set_id: string | null
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          created_at?: string | null
          domains_config?: Json | null
          effective_scope?:
            | Database["public"]["Enums"]["core_hub_tenant_scope"]
            | null
          id?: string | null
          inherit_mode?:
            | Database["public"]["Enums"]["core_hub_inherit_mode"]
            | null
          module_id?: string | null
          notes?: string | null
          org_group_id?: string | null
          resource_id?: string | null
          resource_type?: string | null
          scope_set_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          created_at?: string | null
          domains_config?: Json | null
          effective_scope?:
            | Database["public"]["Enums"]["core_hub_tenant_scope"]
            | null
          id?: string | null
          inherit_mode?:
            | Database["public"]["Enums"]["core_hub_inherit_mode"]
            | null
          module_id?: string | null
          notes?: string | null
          org_group_id?: string | null
          resource_id?: string | null
          resource_type?: string | null
          scope_set_id?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      core_hub_module_tenant_configs: {
        Row: {
          business_unit_id: string | null
          company_id: string | null
          config: Json | null
          created_at: string | null
          enabled: boolean | null
          id: string | null
          inherit_mode:
            | Database["public"]["Enums"]["core_hub_inherit_mode"]
            | null
          module_id: string | null
          org_group_id: string | null
          scope_set_id: string | null
          tenant_scope:
            | Database["public"]["Enums"]["core_hub_tenant_scope"]
            | null
          updated_at: string | null
        }
        Insert: {
          business_unit_id?: string | null
          company_id?: string | null
          config?: Json | null
          created_at?: string | null
          enabled?: boolean | null
          id?: string | null
          inherit_mode?:
            | Database["public"]["Enums"]["core_hub_inherit_mode"]
            | null
          module_id?: string | null
          org_group_id?: string | null
          scope_set_id?: string | null
          tenant_scope?:
            | Database["public"]["Enums"]["core_hub_tenant_scope"]
            | null
          updated_at?: string | null
        }
        Update: {
          business_unit_id?: string | null
          company_id?: string | null
          config?: Json | null
          created_at?: string | null
          enabled?: boolean | null
          id?: string | null
          inherit_mode?:
            | Database["public"]["Enums"]["core_hub_inherit_mode"]
            | null
          module_id?: string | null
          org_group_id?: string | null
          scope_set_id?: string | null
          tenant_scope?:
            | Database["public"]["Enums"]["core_hub_tenant_scope"]
            | null
          updated_at?: string | null
        }
        Relationships: []
      }
      core_hub_org_groups: {
        Row: {
          code: string | null
          created_at: string | null
          id: string | null
          legal_name: string | null
          metadata: Json | null
          name: string | null
          status: Database["public"]["Enums"]["core_hub_status"] | null
          tax_id: string | null
          timezone: string | null
          updated_at: string | null
        }
        Insert: {
          code?: string | null
          created_at?: string | null
          id?: string | null
          legal_name?: string | null
          metadata?: Json | null
          name?: string | null
          status?: Database["public"]["Enums"]["core_hub_status"] | null
          tax_id?: string | null
          timezone?: string | null
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string | null
          id?: string | null
          legal_name?: string | null
          metadata?: Json | null
          name?: string | null
          status?: Database["public"]["Enums"]["core_hub_status"] | null
          tax_id?: string | null
          timezone?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      core_hub_scope_set_members: {
        Row: {
          business_unit_id: string | null
          company_id: string | null
          created_at: string | null
          id: string | null
          org_group_id: string | null
          scope_set_id: string | null
        }
        Insert: {
          business_unit_id?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string | null
          org_group_id?: string | null
          scope_set_id?: string | null
        }
        Update: {
          business_unit_id?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string | null
          org_group_id?: string | null
          scope_set_id?: string | null
        }
        Relationships: []
      }
      core_hub_scope_sets: {
        Row: {
          code: string | null
          created_at: string | null
          description: string | null
          id: string | null
          is_active: boolean | null
          kind: Database["public"]["Enums"]["core_hub_scope_kind"] | null
          metadata: Json | null
          name: string | null
          org_group_id: string | null
          updated_at: string | null
        }
        Insert: {
          code?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_active?: boolean | null
          kind?: Database["public"]["Enums"]["core_hub_scope_kind"] | null
          metadata?: Json | null
          name?: string | null
          org_group_id?: string | null
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_active?: boolean | null
          kind?: Database["public"]["Enums"]["core_hub_scope_kind"] | null
          metadata?: Json | null
          name?: string | null
          org_group_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      core_hub_user_theme_preferences: {
        Row: {
          company_theme_id: string | null
          created_at: string | null
          custom_overrides: Json | null
          global_theme_id: string | null
          id: string | null
          preset_density: string | null
          preset_mode: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          company_theme_id?: string | null
          created_at?: string | null
          custom_overrides?: Json | null
          global_theme_id?: string | null
          id?: string | null
          preset_density?: string | null
          preset_mode?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          company_theme_id?: string | null
          created_at?: string | null
          custom_overrides?: Json | null
          global_theme_id?: string | null
          id?: string | null
          preset_density?: string | null
          preset_mode?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      core_module_access_rules: {
        Row: {
          access_level: string | null
          created_at: string | null
          id: string | null
          module_id: string | null
          permissions: Json | null
          updated_at: string | null
        }
        Insert: {
          access_level?: string | null
          created_at?: string | null
          id?: string | null
          module_id?: string | null
          permissions?: Json | null
          updated_at?: string | null
        }
        Update: {
          access_level?: string | null
          created_at?: string | null
          id?: string | null
          module_id?: string | null
          permissions?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      core_module_permissions: {
        Row: {
          can_create: boolean | null
          can_delete: boolean | null
          can_update: boolean | null
          can_view: boolean | null
          created_at: string | null
          id: string | null
          module_id: string | null
          user_role: Database["public"]["Enums"]["user_role"] | null
        }
        Insert: {
          can_create?: boolean | null
          can_delete?: boolean | null
          can_update?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          id?: string | null
          module_id?: string | null
          user_role?: Database["public"]["Enums"]["user_role"] | null
        }
        Update: {
          can_create?: boolean | null
          can_delete?: boolean | null
          can_update?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          id?: string | null
          module_id?: string | null
          user_role?: Database["public"]["Enums"]["user_role"] | null
        }
        Relationships: []
      }
      core_modules: {
        Row: {
          code: string | null
          created_at: string | null
          description: string | null
          id: string | null
          is_active: boolean | null
          name: string | null
        }
        Insert: {
          code?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
        }
        Relationships: []
      }
      core_n8n_webhook_payload_configs: {
        Row: {
          action_type: string | null
          created_at: string | null
          description: string | null
          id: string | null
          is_active: boolean | null
          payload_template: Json | null
          updated_at: string | null
        }
        Insert: {
          action_type?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_active?: boolean | null
          payload_template?: Json | null
          updated_at?: string | null
        }
        Update: {
          action_type?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_active?: boolean | null
          payload_template?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      core_profiles: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          avatar_url: string | null
          can_access_crm: boolean | null
          can_access_proposals: boolean | null
          can_create_campaigns: boolean | null
          can_create_copy: boolean | null
          can_design_creatives: boolean | null
          can_import_leads: boolean | null
          can_manage_traffic: boolean | null
          can_mass_email: boolean | null
          can_mass_whatsapp: boolean | null
          can_see_all_deals: boolean | null
          can_see_financial: boolean | null
          can_see_reports: boolean | null
          created_at: string | null
          email: string | null
          first_name: string | null
          is_active: boolean | null
          last_name: string | null
          rejection_reason: string | null
          role: Database["public"]["Enums"]["core_user_role"] | null
          role_id: string | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          avatar_url?: string | null
          can_access_crm?: boolean | null
          can_access_proposals?: boolean | null
          can_create_campaigns?: boolean | null
          can_create_copy?: boolean | null
          can_design_creatives?: boolean | null
          can_import_leads?: boolean | null
          can_manage_traffic?: boolean | null
          can_mass_email?: boolean | null
          can_mass_whatsapp?: boolean | null
          can_see_all_deals?: boolean | null
          can_see_financial?: boolean | null
          can_see_reports?: boolean | null
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          is_active?: boolean | null
          last_name?: string | null
          rejection_reason?: string | null
          role?: Database["public"]["Enums"]["core_user_role"] | null
          role_id?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          avatar_url?: string | null
          can_access_crm?: boolean | null
          can_access_proposals?: boolean | null
          can_create_campaigns?: boolean | null
          can_create_copy?: boolean | null
          can_design_creatives?: boolean | null
          can_import_leads?: boolean | null
          can_manage_traffic?: boolean | null
          can_mass_email?: boolean | null
          can_mass_whatsapp?: boolean | null
          can_see_all_deals?: boolean | null
          can_see_financial?: boolean | null
          can_see_reports?: boolean | null
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          is_active?: boolean | null
          last_name?: string | null
          rejection_reason?: string | null
          role?: Database["public"]["Enums"]["core_user_role"] | null
          role_id?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      core_settings: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          id: string | null
          is_public: boolean | null
          key: string | null
          updated_at: string | null
          value: Json | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_public?: boolean | null
          key?: string | null
          updated_at?: string | null
          value?: Json | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_public?: boolean | null
          key?: string | null
          updated_at?: string | null
          value?: Json | null
        }
        Relationships: []
      }
      core_supabase_credentials: {
        Row: {
          access_token: string | null
          anon_key: string | null
          api_url: string | null
          auth_url: string | null
          connection_string: string | null
          created_at: string | null
          created_by: string | null
          database_password: string | null
          enabled: boolean | null
          encryption_key_id: string | null
          environment: string | null
          functions_url: string | null
          id: string | null
          is_encrypted: boolean | null
          jwt_secret: string | null
          login: string | null
          meta_url: string | null
          password: string | null
          personal_access_token: string | null
          project_id: string | null
          project_name: string | null
          project_ref: string | null
          publishable_key: string | null
          realtime_url: string | null
          region: string | null
          rest_url: string | null
          secret_key: string | null
          service_role_key: string | null
          storage_url: string | null
          updated_at: string | null
          updated_by: string | null
          url: string | null
        }
        Insert: {
          access_token?: string | null
          anon_key?: string | null
          api_url?: string | null
          auth_url?: string | null
          connection_string?: string | null
          created_at?: string | null
          created_by?: string | null
          database_password?: string | null
          enabled?: boolean | null
          encryption_key_id?: string | null
          environment?: string | null
          functions_url?: string | null
          id?: string | null
          is_encrypted?: boolean | null
          jwt_secret?: string | null
          login?: string | null
          meta_url?: string | null
          password?: string | null
          personal_access_token?: string | null
          project_id?: string | null
          project_name?: string | null
          project_ref?: string | null
          publishable_key?: string | null
          realtime_url?: string | null
          region?: string | null
          rest_url?: string | null
          secret_key?: string | null
          service_role_key?: string | null
          storage_url?: string | null
          updated_at?: string | null
          updated_by?: string | null
          url?: string | null
        }
        Update: {
          access_token?: string | null
          anon_key?: string | null
          api_url?: string | null
          auth_url?: string | null
          connection_string?: string | null
          created_at?: string | null
          created_by?: string | null
          database_password?: string | null
          enabled?: boolean | null
          encryption_key_id?: string | null
          environment?: string | null
          functions_url?: string | null
          id?: string | null
          is_encrypted?: boolean | null
          jwt_secret?: string | null
          login?: string | null
          meta_url?: string | null
          password?: string | null
          personal_access_token?: string | null
          project_id?: string | null
          project_name?: string | null
          project_ref?: string | null
          publishable_key?: string | null
          realtime_url?: string | null
          region?: string | null
          rest_url?: string | null
          secret_key?: string | null
          service_role_key?: string | null
          storage_url?: string | null
          updated_at?: string | null
          updated_by?: string | null
          url?: string | null
        }
        Relationships: []
      }
      core_supabase_credentials_audit: {
        Row: {
          action: string | null
          created_at: string | null
          credential_id: string | null
          details: Json | null
          field_name: string | null
          id: string | null
          ip_address: string | null
          new_value: string | null
          old_value: string | null
          user_agent: string | null
          user_email: string | null
          user_id: string | null
        }
        Insert: {
          action?: string | null
          created_at?: string | null
          credential_id?: string | null
          details?: Json | null
          field_name?: string | null
          id?: string | null
          ip_address?: string | null
          new_value?: string | null
          old_value?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string | null
          created_at?: string | null
          credential_id?: string | null
          details?: Json | null
          field_name?: string | null
          id?: string | null
          ip_address?: string | null
          new_value?: string | null
          old_value?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      core_units: {
        Row: {
          code: string | null
          created_at: string | null
          label: string | null
          updated_at: string | null
        }
        Insert: {
          code?: string | null
          created_at?: string | null
          label?: string | null
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string | null
          label?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      core_user_companies: {
        Row: {
          company_id: string | null
          created_at: string | null
          id: string | null
          is_default: boolean | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          id?: string | null
          is_default?: boolean | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          id?: string | null
          is_default?: boolean | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      core_user_roles: {
        Row: {
          access_level: number | null
          created_at: string | null
          description: string | null
          id: string | null
          is_custom: boolean | null
          is_system: boolean | null
          name: string | null
          permissions: Json | null
          updated_at: string | null
        }
        Insert: {
          access_level?: number | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_custom?: boolean | null
          is_system?: boolean | null
          name?: string | null
          permissions?: Json | null
          updated_at?: string | null
        }
        Update: {
          access_level?: number | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_custom?: boolean | null
          is_system?: boolean | null
          name?: string | null
          permissions?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      core_visual_builder_presets: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          is_global: boolean | null
          module_type: string | null
          name: string | null
          settings: Json | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          module_type?: string | null
          name?: string | null
          settings?: Json | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          module_type?: string | null
          name?: string | null
          settings?: Json | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      cost_centers: {
        Row: {
          code: string | null
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          name: string | null
          parent_id: string | null
          updated_at: string | null
        }
        Insert: {
          code?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
          parent_id?: string | null
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
          parent_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      deals: {
        Row: {
          actual_close_date: string | null
          assigned_to: string | null
          client_data: Json | null
          company_id: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estimated_close_date: string | null
          funnel_id: string | null
          hub_company_id: string | null
          id: string | null
          is_global: boolean | null
          legacy_id: string | null
          legacy_source: string | null
          origin_deal_id: string | null
          priority: string | null
          proposal_data: Json | null
          scope_set_id: string | null
          stage: string | null
          tags: string[] | null
          title: string | null
          type: string | null
          updated_at: string | null
          value: number | null
        }
        Insert: {
          actual_close_date?: string | null
          assigned_to?: string | null
          client_data?: Json | null
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estimated_close_date?: string | null
          funnel_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          legacy_id?: string | null
          legacy_source?: string | null
          origin_deal_id?: string | null
          priority?: string | null
          proposal_data?: Json | null
          scope_set_id?: string | null
          stage?: string | null
          tags?: string[] | null
          title?: string | null
          type?: string | null
          updated_at?: string | null
          value?: number | null
        }
        Update: {
          actual_close_date?: string | null
          assigned_to?: string | null
          client_data?: Json | null
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estimated_close_date?: string | null
          funnel_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          legacy_id?: string | null
          legacy_source?: string | null
          origin_deal_id?: string | null
          priority?: string | null
          proposal_data?: Json | null
          scope_set_id?: string | null
          stage?: string | null
          tags?: string[] | null
          title?: string | null
          type?: string | null
          updated_at?: string | null
          value?: number | null
        }
        Relationships: []
      }
      dof_cargas: {
        Row: {
          created_at: string | null
          created_by: string | null
          dof_lote_id: string | null
          entry_date: string | null
          hub_company_id: string | null
          id: string | null
          product_id: string | null
          quantity: number | null
          remaining_quantity: number | null
          total_price: number | null
          unit_price: number | null
          updated_at: string | null
          volume_m3: number | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          dof_lote_id?: string | null
          entry_date?: string | null
          hub_company_id?: string | null
          id?: string | null
          product_id?: string | null
          quantity?: number | null
          remaining_quantity?: number | null
          total_price?: number | null
          unit_price?: number | null
          updated_at?: string | null
          volume_m3?: number | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          dof_lote_id?: string | null
          entry_date?: string | null
          hub_company_id?: string | null
          id?: string | null
          product_id?: string | null
          quantity?: number | null
          remaining_quantity?: number | null
          total_price?: number | null
          unit_price?: number | null
          updated_at?: string | null
          volume_m3?: number | null
        }
        Relationships: []
      }
      dof_files: {
        Row: {
          dof_lote_id: string | null
          file_name: string | null
          file_type: string | null
          file_url: string | null
          id: string | null
          uploaded_at: string | null
          uploaded_by: string | null
        }
        Insert: {
          dof_lote_id?: string | null
          file_name?: string | null
          file_type?: string | null
          file_url?: string | null
          id?: string | null
          uploaded_at?: string | null
          uploaded_by?: string | null
        }
        Update: {
          dof_lote_id?: string | null
          file_name?: string | null
          file_type?: string | null
          file_url?: string | null
          id?: string | null
          uploaded_at?: string | null
          uploaded_by?: string | null
        }
        Relationships: []
      }
      dof_lotes: {
        Row: {
          associated_product_type: string | null
          color_tag: string | null
          created_at: string | null
          created_by: string | null
          current_quantity: number | null
          dof_file_url: string | null
          dof_number: string | null
          entry_date: string | null
          hub_company_id: string | null
          id: string | null
          initial_quantity: number | null
          notes: string | null
          scientific_name: string | null
          species_id: string | null
          status: string | null
          supplier_id: string | null
          total_price: number | null
          unit: string | null
          unit_price: number | null
          updated_at: string | null
          wood_species: string | null
        }
        Insert: {
          associated_product_type?: string | null
          color_tag?: string | null
          created_at?: string | null
          created_by?: string | null
          current_quantity?: number | null
          dof_file_url?: string | null
          dof_number?: string | null
          entry_date?: string | null
          hub_company_id?: string | null
          id?: string | null
          initial_quantity?: number | null
          notes?: string | null
          scientific_name?: string | null
          species_id?: string | null
          status?: string | null
          supplier_id?: string | null
          total_price?: number | null
          unit?: string | null
          unit_price?: number | null
          updated_at?: string | null
          wood_species?: string | null
        }
        Update: {
          associated_product_type?: string | null
          color_tag?: string | null
          created_at?: string | null
          created_by?: string | null
          current_quantity?: number | null
          dof_file_url?: string | null
          dof_number?: string | null
          entry_date?: string | null
          hub_company_id?: string | null
          id?: string | null
          initial_quantity?: number | null
          notes?: string | null
          scientific_name?: string | null
          species_id?: string | null
          status?: string | null
          supplier_id?: string | null
          total_price?: number | null
          unit?: string | null
          unit_price?: number | null
          updated_at?: string | null
          wood_species?: string | null
        }
        Relationships: []
      }
      dof_saidas: {
        Row: {
          created_at: string | null
          created_by: string | null
          dof_carga_id: string | null
          exit_date: string | null
          exit_type: string | null
          hub_company_id: string | null
          id: string | null
          is_manual_allocation: boolean | null
          movement_id: string | null
          notes: string | null
          product_id: string | null
          quantity: number | null
          volume_m3: number | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          dof_carga_id?: string | null
          exit_date?: string | null
          exit_type?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_manual_allocation?: boolean | null
          movement_id?: string | null
          notes?: string | null
          product_id?: string | null
          quantity?: number | null
          volume_m3?: number | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          dof_carga_id?: string | null
          exit_date?: string | null
          exit_type?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_manual_allocation?: boolean | null
          movement_id?: string | null
          notes?: string | null
          product_id?: string | null
          quantity?: number | null
          volume_m3?: number | null
        }
        Relationships: []
      }
      funnel_stages: {
        Row: {
          color: string | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          funnel_id: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          is_global: boolean | null
          name: string | null
          position: number | null
          scope_set_id: string | null
          updated_at: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          funnel_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          name?: string | null
          position?: number | null
          scope_set_id?: string | null
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          funnel_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          name?: string | null
          position?: number | null
          scope_set_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      funnels: {
        Row: {
          color: string | null
          created_at: string | null
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          is_global: boolean | null
          name: string | null
          scope_set_id: string | null
          type: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          name?: string | null
          scope_set_id?: string | null
          type?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          name?: string | null
          scope_set_id?: string | null
          type?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      installments: {
        Row: {
          amount: number | null
          bank_account: string | null
          company_id: string | null
          created_at: string | null
          due_date: string | null
          fee_amount: number | null
          id: string | null
          installment_number: number | null
          mod_quote_id: string | null
          net_received_amount: number | null
          notes: string | null
          payment_method: string | null
          payment_method_id: string | null
          quote_id: string | null
          received_amount: number | null
          received_date: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          amount?: number | null
          bank_account?: string | null
          company_id?: string | null
          created_at?: string | null
          due_date?: string | null
          fee_amount?: number | null
          id?: string | null
          installment_number?: number | null
          mod_quote_id?: string | null
          net_received_amount?: number | null
          notes?: string | null
          payment_method?: string | null
          payment_method_id?: string | null
          quote_id?: string | null
          received_amount?: number | null
          received_date?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          amount?: number | null
          bank_account?: string | null
          company_id?: string | null
          created_at?: string | null
          due_date?: string | null
          fee_amount?: number | null
          id?: string | null
          installment_number?: number | null
          mod_quote_id?: string | null
          net_received_amount?: number | null
          notes?: string | null
          payment_method?: string | null
          payment_method_id?: string | null
          quote_id?: string | null
          received_amount?: number | null
          received_date?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_chat_conversations: {
        Row: {
          assigned_to: string | null
          client_id: string | null
          company_id: string | null
          contact_avatar_url: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string | null
          deal_id: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          instance_id: string | null
          is_global: boolean | null
          last_message: string | null
          last_message_at: string | null
          lead_id: string | null
          metadata: Json | null
          negocio_id: string | null
          scope_set_id: string | null
          status: string | null
          tags: string[] | null
          unread_count: number | null
          updated_at: string | null
          whatsapp_id: string | null
        }
        Insert: {
          assigned_to?: string | null
          client_id?: string | null
          company_id?: string | null
          contact_avatar_url?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string | null
          deal_id?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          instance_id?: string | null
          is_global?: boolean | null
          last_message?: string | null
          last_message_at?: string | null
          lead_id?: string | null
          metadata?: Json | null
          negocio_id?: string | null
          scope_set_id?: string | null
          status?: string | null
          tags?: string[] | null
          unread_count?: number | null
          updated_at?: string | null
          whatsapp_id?: string | null
        }
        Update: {
          assigned_to?: string | null
          client_id?: string | null
          company_id?: string | null
          contact_avatar_url?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string | null
          deal_id?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          instance_id?: string | null
          is_global?: boolean | null
          last_message?: string | null
          last_message_at?: string | null
          lead_id?: string | null
          metadata?: Json | null
          negocio_id?: string | null
          scope_set_id?: string | null
          status?: string | null
          tags?: string[] | null
          unread_count?: number | null
          updated_at?: string | null
          whatsapp_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_chat_conversations_messages: {
        Row: {
          content: string | null
          conversation_id: string | null
          created_at: string | null
          crypto_metadata: Json | null
          delivery_channel: string | null
          delivery_is_delivered: boolean | null
          delivery_is_read: boolean | null
          delivery_status: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          import_batch_id: string | null
          import_page_number: number | null
          import_page_total: number | null
          import_source: string | null
          instance_id: string | null
          interaction_contact_info: Json | null
          interaction_forward_count: number | null
          interaction_is_forwarded: boolean | null
          interaction_location: Json | null
          interaction_mentions: Json | null
          interaction_reactions: Json | null
          interaction_reply_context: Json | null
          interaction_reply_to: string | null
          is_from_me: boolean | null
          is_global: boolean | null
          media_decrypted_url: string | null
          media_duration: number | null
          media_filename: string | null
          media_has: boolean | null
          media_height: number | null
          media_is_decrypted: boolean | null
          media_key: string | null
          media_mimetype: string | null
          media_size: number | null
          media_thumbnail: string | null
          media_type: string | null
          media_url: string | null
          media_width: number | null
          message_type: string | null
          metadata: Json | null
          msg_attachments: Json | null
          scope_set_id: string | null
          sender_is_agent: boolean | null
          sender_name: string | null
          sender_type: string | null
          status: string | null
          ts_message: string | null
          ts_read: string | null
          wa_timestamp: number | null
          whatsapp_message_id: string | null
        }
        Insert: {
          content?: string | null
          conversation_id?: string | null
          created_at?: string | null
          crypto_metadata?: Json | null
          delivery_channel?: string | null
          delivery_is_delivered?: boolean | null
          delivery_is_read?: boolean | null
          delivery_status?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          import_batch_id?: string | null
          import_page_number?: number | null
          import_page_total?: number | null
          import_source?: string | null
          instance_id?: string | null
          interaction_contact_info?: Json | null
          interaction_forward_count?: number | null
          interaction_is_forwarded?: boolean | null
          interaction_location?: Json | null
          interaction_mentions?: Json | null
          interaction_reactions?: Json | null
          interaction_reply_context?: Json | null
          interaction_reply_to?: string | null
          is_from_me?: boolean | null
          is_global?: boolean | null
          media_decrypted_url?: string | null
          media_duration?: number | null
          media_filename?: string | null
          media_has?: boolean | null
          media_height?: number | null
          media_is_decrypted?: boolean | null
          media_key?: string | null
          media_mimetype?: string | null
          media_size?: number | null
          media_thumbnail?: string | null
          media_type?: string | null
          media_url?: string | null
          media_width?: number | null
          message_type?: string | null
          metadata?: Json | null
          msg_attachments?: Json | null
          scope_set_id?: string | null
          sender_is_agent?: boolean | null
          sender_name?: string | null
          sender_type?: string | null
          status?: string | null
          ts_message?: string | null
          ts_read?: string | null
          wa_timestamp?: number | null
          whatsapp_message_id?: string | null
        }
        Update: {
          content?: string | null
          conversation_id?: string | null
          created_at?: string | null
          crypto_metadata?: Json | null
          delivery_channel?: string | null
          delivery_is_delivered?: boolean | null
          delivery_is_read?: boolean | null
          delivery_status?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          import_batch_id?: string | null
          import_page_number?: number | null
          import_page_total?: number | null
          import_source?: string | null
          instance_id?: string | null
          interaction_contact_info?: Json | null
          interaction_forward_count?: number | null
          interaction_is_forwarded?: boolean | null
          interaction_location?: Json | null
          interaction_mentions?: Json | null
          interaction_reactions?: Json | null
          interaction_reply_context?: Json | null
          interaction_reply_to?: string | null
          is_from_me?: boolean | null
          is_global?: boolean | null
          media_decrypted_url?: string | null
          media_duration?: number | null
          media_filename?: string | null
          media_has?: boolean | null
          media_height?: number | null
          media_is_decrypted?: boolean | null
          media_key?: string | null
          media_mimetype?: string | null
          media_size?: number | null
          media_thumbnail?: string | null
          media_type?: string | null
          media_url?: string | null
          media_width?: number | null
          message_type?: string | null
          metadata?: Json | null
          msg_attachments?: Json | null
          scope_set_id?: string | null
          sender_is_agent?: boolean | null
          sender_name?: string | null
          sender_type?: string | null
          status?: string | null
          ts_message?: string | null
          ts_read?: string | null
          wa_timestamp?: number | null
          whatsapp_message_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_client_profiles: {
        Row: {
          client_id: string | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          is_global: boolean | null
          profile_data: Json | null
          scope_set_id: string | null
          updated_at: string | null
        }
        Insert: {
          client_id?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          profile_data?: Json | null
          scope_set_id?: string | null
          updated_at?: string | null
        }
        Update: {
          client_id?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          profile_data?: Json | null
          scope_set_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_clients: {
        Row: {
          address: string | null
          created_at: string | null
          document: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          email: string | null
          hub_company_id: string | null
          id: string | null
          import_source: string | null
          is_global: boolean | null
          metadata: Json | null
          name: string | null
          phone: string | null
          scope_set_id: string | null
          updated_at: string | null
          user_id: string | null
          whatsapp_contact_id: string | null
        }
        Insert: {
          address?: string | null
          created_at?: string | null
          document?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          email?: string | null
          hub_company_id?: string | null
          id?: string | null
          import_source?: string | null
          is_global?: boolean | null
          metadata?: Json | null
          name?: string | null
          phone?: string | null
          scope_set_id?: string | null
          updated_at?: string | null
          user_id?: string | null
          whatsapp_contact_id?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string | null
          document?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          email?: string | null
          hub_company_id?: string | null
          id?: string | null
          import_source?: string | null
          is_global?: boolean | null
          metadata?: Json | null
          name?: string | null
          phone?: string | null
          scope_set_id?: string | null
          updated_at?: string | null
          user_id?: string | null
          whatsapp_contact_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_conversation_channels: {
        Row: {
          channel_data: Json | null
          channel_type: string | null
          conversation_id: string | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          is_global: boolean | null
          scope_set_id: string | null
        }
        Insert: {
          channel_data?: Json | null
          channel_type?: string | null
          conversation_id?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          scope_set_id?: string | null
        }
        Update: {
          channel_data?: Json | null
          channel_type?: string | null
          conversation_id?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          scope_set_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_conversation_logs: {
        Row: {
          action_type: string | null
          conversation_id: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          is_global: boolean | null
          metadata: Json | null
          scope_set_id: string | null
        }
        Insert: {
          action_type?: string | null
          conversation_id?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          metadata?: Json | null
          scope_set_id?: string | null
        }
        Update: {
          action_type?: string | null
          conversation_id?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          metadata?: Json | null
          scope_set_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_conversation_participants: {
        Row: {
          conversation_id: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          is_global: boolean | null
          joined_at: string | null
          left_at: string | null
          scope_set_id: string | null
          user_id: string | null
        }
        Insert: {
          conversation_id?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          joined_at?: string | null
          left_at?: string | null
          scope_set_id?: string | null
          user_id?: string | null
        }
        Update: {
          conversation_id?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          joined_at?: string | null
          left_at?: string | null
          scope_set_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_integracao_configs: {
        Row: {
          company_id: string | null
          config_data: Json | null
          created_at: string | null
          id: string | null
          integration_type: string | null
          is_active: boolean | null
          updated_at: string | null
        }
        Insert: {
          company_id?: string | null
          config_data?: Json | null
          created_at?: string | null
          id?: string | null
          integration_type?: string | null
          is_active?: boolean | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string | null
          config_data?: Json | null
          created_at?: string | null
          id?: string | null
          integration_type?: string | null
          is_active?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_whatsapp_contacts: {
        Row: {
          client_id: string | null
          conversation_id: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          ev_created_at: string | null
          ev_id: string | null
          ev_instance_id: string | null
          ev_is_group: boolean | null
          ev_is_saved: boolean | null
          ev_profile_pic_url: string | null
          ev_push_name: string | null
          ev_remote_jid: string | null
          ev_type: string | null
          ev_updated_at: string | null
          hub_company_id: string | null
          id: string | null
          import_source: string | null
          instance_id: string | null
          is_active: boolean | null
          last_seen_at: string | null
          metadata: Json | null
          notes: string | null
          tags: string[] | null
          updated_at: string | null
        }
        Insert: {
          client_id?: string | null
          conversation_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          ev_created_at?: string | null
          ev_id?: string | null
          ev_instance_id?: string | null
          ev_is_group?: boolean | null
          ev_is_saved?: boolean | null
          ev_profile_pic_url?: string | null
          ev_push_name?: string | null
          ev_remote_jid?: string | null
          ev_type?: string | null
          ev_updated_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          import_source?: string | null
          instance_id?: string | null
          is_active?: boolean | null
          last_seen_at?: string | null
          metadata?: Json | null
          notes?: string | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Update: {
          client_id?: string | null
          conversation_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          ev_created_at?: string | null
          ev_id?: string | null
          ev_instance_id?: string | null
          ev_is_group?: boolean | null
          ev_is_saved?: boolean | null
          ev_profile_pic_url?: string | null
          ev_push_name?: string | null
          ev_remote_jid?: string | null
          ev_type?: string | null
          ev_updated_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          import_source?: string | null
          instance_id?: string | null
          is_active?: boolean | null
          last_seen_at?: string | null
          metadata?: Json | null
          notes?: string | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_whatsapp_contacts_history: {
        Row: {
          change_type: string | null
          changed_at: string | null
          changed_by: string | null
          changed_fields: string[] | null
          contact_id: string | null
          id: string | null
          new_data: Json | null
          old_data: Json | null
        }
        Insert: {
          change_type?: string | null
          changed_at?: string | null
          changed_by?: string | null
          changed_fields?: string[] | null
          contact_id?: string | null
          id?: string | null
          new_data?: Json | null
          old_data?: Json | null
        }
        Update: {
          change_type?: string | null
          changed_at?: string | null
          changed_by?: string | null
          changed_fields?: string[] | null
          contact_id?: string | null
          id?: string | null
          new_data?: Json | null
          old_data?: Json | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_whatsapp_import_logs: {
        Row: {
          completed_at: string | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          import_type: string | null
          instance_id: string | null
          is_global: boolean | null
          metadata: Json | null
          scope_set_id: string | null
          status: string | null
          total_imported: number | null
          user_id: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          import_type?: string | null
          instance_id?: string | null
          is_global?: boolean | null
          metadata?: Json | null
          scope_set_id?: string | null
          status?: string | null
          total_imported?: number | null
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          import_type?: string | null
          instance_id?: string | null
          is_global?: boolean | null
          metadata?: Json | null
          scope_set_id?: string | null
          status?: string | null
          total_imported?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_whatsapp_import_settings: {
        Row: {
          auto_import: boolean | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          filters: Json | null
          hub_company_id: string | null
          id: string | null
          import_interval: number | null
          instance_id: string | null
          is_global: boolean | null
          scope_set_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          auto_import?: boolean | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          filters?: Json | null
          hub_company_id?: string | null
          id?: string | null
          import_interval?: number | null
          instance_id?: string | null
          is_global?: boolean | null
          scope_set_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          auto_import?: boolean | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          filters?: Json | null
          hub_company_id?: string | null
          id?: string | null
          import_interval?: number | null
          instance_id?: string | null
          is_global?: boolean | null
          scope_set_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_whatsapp_instances: {
        Row: {
          created_at: string | null
          created_by: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          import_source: string | null
          instance_id: string | null
          instance_key: string | null
          instance_name: string | null
          is_active: boolean | null
          is_global: boolean | null
          phone_number: string | null
          qr_code: string | null
          scope_set_id: string | null
          setup_completed: boolean | null
          status: string | null
          updated_at: string | null
          webhook_url: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          import_source?: string | null
          instance_id?: string | null
          instance_key?: string | null
          instance_name?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          phone_number?: string | null
          qr_code?: string | null
          scope_set_id?: string | null
          setup_completed?: boolean | null
          status?: string | null
          updated_at?: string | null
          webhook_url?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          import_source?: string | null
          instance_id?: string | null
          instance_key?: string | null
          instance_name?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          phone_number?: string | null
          qr_code?: string | null
          scope_set_id?: string | null
          setup_completed?: boolean | null
          status?: string | null
          updated_at?: string | null
          webhook_url?: string | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_whatsapp_integrations: {
        Row: {
          api_url: string | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          instance_key: string | null
          integration_name: string | null
          is_active: boolean | null
          is_global: boolean | null
          scope_set_id: string | null
          updated_at: string | null
          user_id: string | null
          webhook_url: string | null
        }
        Insert: {
          api_url?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          instance_key?: string | null
          integration_name?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          scope_set_id?: string | null
          updated_at?: string | null
          user_id?: string | null
          webhook_url?: string | null
        }
        Update: {
          api_url?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          instance_key?: string | null
          integration_name?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          scope_set_id?: string | null
          updated_at?: string | null
          user_id?: string | null
          webhook_url?: string | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_whatsapp_metrics: {
        Row: {
          avg_response_time_seconds: number | null
          conversations_closed: number | null
          conversations_opened: number | null
          created_at: string | null
          date: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          instance_id: string | null
          is_global: boolean | null
          messages_received: number | null
          messages_sent: number | null
          scope_set_id: string | null
        }
        Insert: {
          avg_response_time_seconds?: number | null
          conversations_closed?: number | null
          conversations_opened?: number | null
          created_at?: string | null
          date?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          instance_id?: string | null
          is_global?: boolean | null
          messages_received?: number | null
          messages_sent?: number | null
          scope_set_id?: string | null
        }
        Update: {
          avg_response_time_seconds?: number | null
          conversations_closed?: number | null
          conversations_opened?: number | null
          created_at?: string | null
          date?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          instance_id?: string | null
          is_global?: boolean | null
          messages_received?: number | null
          messages_sent?: number | null
          scope_set_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_whatsapp_n8n_logs: {
        Row: {
          action_type: string | null
          created_at: string | null
          duration_ms: number | null
          error_message: string | null
          hub_company_id: string | null
          id: string | null
          instance_id: string | null
          request_payload: Json | null
          response_payload: Json | null
          setup_id: string | null
          status_code: number | null
          success: boolean | null
        }
        Insert: {
          action_type?: string | null
          created_at?: string | null
          duration_ms?: number | null
          error_message?: string | null
          hub_company_id?: string | null
          id?: string | null
          instance_id?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          setup_id?: string | null
          status_code?: number | null
          success?: boolean | null
        }
        Update: {
          action_type?: string | null
          created_at?: string | null
          duration_ms?: number | null
          error_message?: string | null
          hub_company_id?: string | null
          id?: string | null
          instance_id?: string | null
          request_payload?: Json | null
          response_payload?: Json | null
          setup_id?: string | null
          status_code?: number | null
          success?: boolean | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_whatsapp_n8n_setup: {
        Row: {
          company_id: string | null
          completed_at: string | null
          created_at: string | null
          created_by: string | null
          hub_company_id: string | null
          id: string | null
          import_progress: number | null
          import_progress_current: number | null
          import_progress_total: number | null
          instance_id: string | null
          n8n_webhook_url: string | null
          overall_status: string | null
          step_connect_completed_at: string | null
          step_connect_data: Json | null
          step_connect_error: string | null
          step_connect_qr_code: string | null
          step_connect_status: string | null
          step_contacts_completed_at: string | null
          step_contacts_data: Json | null
          step_contacts_error: string | null
          step_contacts_imported: number | null
          step_contacts_status: string | null
          step_contacts_total: number | null
          step_create_completed_at: string | null
          step_create_data: Json | null
          step_create_error: string | null
          step_create_status: string | null
          step_messages_completed_at: string | null
          step_messages_data: Json | null
          step_messages_error: string | null
          step_messages_imported: number | null
          step_messages_status: string | null
          step_messages_total: number | null
          step_settings_completed_at: string | null
          step_settings_data: Json | null
          step_settings_error: string | null
          step_settings_status: string | null
          step_webhooks_completed_at: string | null
          step_webhooks_data: Json | null
          step_webhooks_error: string | null
          step_webhooks_status: string | null
          updated_at: string | null
        }
        Insert: {
          company_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          hub_company_id?: string | null
          id?: string | null
          import_progress?: number | null
          import_progress_current?: number | null
          import_progress_total?: number | null
          instance_id?: string | null
          n8n_webhook_url?: string | null
          overall_status?: string | null
          step_connect_completed_at?: string | null
          step_connect_data?: Json | null
          step_connect_error?: string | null
          step_connect_qr_code?: string | null
          step_connect_status?: string | null
          step_contacts_completed_at?: string | null
          step_contacts_data?: Json | null
          step_contacts_error?: string | null
          step_contacts_imported?: number | null
          step_contacts_status?: string | null
          step_contacts_total?: number | null
          step_create_completed_at?: string | null
          step_create_data?: Json | null
          step_create_error?: string | null
          step_create_status?: string | null
          step_messages_completed_at?: string | null
          step_messages_data?: Json | null
          step_messages_error?: string | null
          step_messages_imported?: number | null
          step_messages_status?: string | null
          step_messages_total?: number | null
          step_settings_completed_at?: string | null
          step_settings_data?: Json | null
          step_settings_error?: string | null
          step_settings_status?: string | null
          step_webhooks_completed_at?: string | null
          step_webhooks_data?: Json | null
          step_webhooks_error?: string | null
          step_webhooks_status?: string | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          hub_company_id?: string | null
          id?: string | null
          import_progress?: number | null
          import_progress_current?: number | null
          import_progress_total?: number | null
          instance_id?: string | null
          n8n_webhook_url?: string | null
          overall_status?: string | null
          step_connect_completed_at?: string | null
          step_connect_data?: Json | null
          step_connect_error?: string | null
          step_connect_qr_code?: string | null
          step_connect_status?: string | null
          step_contacts_completed_at?: string | null
          step_contacts_data?: Json | null
          step_contacts_error?: string | null
          step_contacts_imported?: number | null
          step_contacts_status?: string | null
          step_contacts_total?: number | null
          step_create_completed_at?: string | null
          step_create_data?: Json | null
          step_create_error?: string | null
          step_create_status?: string | null
          step_messages_completed_at?: string | null
          step_messages_data?: Json | null
          step_messages_error?: string | null
          step_messages_imported?: number | null
          step_messages_status?: string | null
          step_messages_total?: number | null
          step_settings_completed_at?: string | null
          step_settings_data?: Json | null
          step_settings_error?: string | null
          step_settings_status?: string | null
          step_webhooks_completed_at?: string | null
          step_webhooks_data?: Json | null
          step_webhooks_error?: string | null
          step_webhooks_status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_comercial_atendimento_whatsapp_seller_assignments: {
        Row: {
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          instance_id: string | null
          is_active: boolean | null
          is_global: boolean | null
          scope_set_id: string | null
          seller_id: string | null
        }
        Insert: {
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          instance_id?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          scope_set_id?: string | null
          seller_id?: string | null
        }
        Update: {
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          instance_id?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          scope_set_id?: string | null
          seller_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_contacts: {
        Row: {
          address: string | null
          assigned_to: string | null
          block: string | null
          budget_range: string | null
          campaign_id: string | null
          city: string | null
          company_id: string | null
          condominium: string | null
          converted_at: string | null
          created_at: string | null
          document: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          email: string | null
          entity_type: string | null
          estimated_value: number | null
          ev_id: string | null
          ev_instance_id: string | null
          ev_is_group: boolean | null
          ev_is_saved: boolean | null
          ev_remote_jid: string | null
          ev_type: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          interest: string | null
          is_active: boolean | null
          is_global: boolean | null
          km: string | null
          landing_page_id: string | null
          last_contact_at: string | null
          lot: string | null
          metadata: Json | null
          name: string | null
          neighborhood: string | null
          notes: string | null
          number: string | null
          owner_id: string | null
          phone: string | null
          priority: string | null
          scope_set_id: string | null
          source: string | null
          state: string | null
          status: string | null
          street_name: string | null
          street_type: string | null
          tags: string[] | null
          updated_at: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          whatsapp_contact_id: string | null
          zip_code: string | null
        }
        Insert: {
          address?: string | null
          assigned_to?: string | null
          block?: string | null
          budget_range?: string | null
          campaign_id?: string | null
          city?: string | null
          company_id?: string | null
          condominium?: string | null
          converted_at?: string | null
          created_at?: string | null
          document?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          email?: string | null
          entity_type?: string | null
          estimated_value?: number | null
          ev_id?: string | null
          ev_instance_id?: string | null
          ev_is_group?: boolean | null
          ev_is_saved?: boolean | null
          ev_remote_jid?: string | null
          ev_type?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          interest?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          km?: string | null
          landing_page_id?: string | null
          last_contact_at?: string | null
          lot?: string | null
          metadata?: Json | null
          name?: string | null
          neighborhood?: string | null
          notes?: string | null
          number?: string | null
          owner_id?: string | null
          phone?: string | null
          priority?: string | null
          scope_set_id?: string | null
          source?: string | null
          state?: string | null
          status?: string | null
          street_name?: string | null
          street_type?: string | null
          tags?: string[] | null
          updated_at?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          whatsapp_contact_id?: string | null
          zip_code?: string | null
        }
        Update: {
          address?: string | null
          assigned_to?: string | null
          block?: string | null
          budget_range?: string | null
          campaign_id?: string | null
          city?: string | null
          company_id?: string | null
          condominium?: string | null
          converted_at?: string | null
          created_at?: string | null
          document?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          email?: string | null
          entity_type?: string | null
          estimated_value?: number | null
          ev_id?: string | null
          ev_instance_id?: string | null
          ev_is_group?: boolean | null
          ev_is_saved?: boolean | null
          ev_remote_jid?: string | null
          ev_type?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          interest?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          km?: string | null
          landing_page_id?: string | null
          last_contact_at?: string | null
          lot?: string | null
          metadata?: Json | null
          name?: string | null
          neighborhood?: string | null
          notes?: string | null
          number?: string | null
          owner_id?: string | null
          phone?: string | null
          priority?: string | null
          scope_set_id?: string | null
          source?: string | null
          state?: string | null
          status?: string | null
          street_name?: string | null
          street_type?: string | null
          tags?: string[] | null
          updated_at?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          whatsapp_contact_id?: string | null
          zip_code?: string | null
        }
        Relationships: []
      }
      mod_comercial_crm_activity_log: {
        Row: {
          activity_type: string | null
          created_at: string | null
          created_by: string | null
          deal_id: string | null
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          is_global: boolean | null
          metadata: Json | null
          scope_set_id: string | null
          title: string | null
        }
        Insert: {
          activity_type?: string | null
          created_at?: string | null
          created_by?: string | null
          deal_id?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          metadata?: Json | null
          scope_set_id?: string | null
          title?: string | null
        }
        Update: {
          activity_type?: string | null
          created_at?: string | null
          created_by?: string | null
          deal_id?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          metadata?: Json | null
          scope_set_id?: string | null
          title?: string | null
        }
        Relationships: []
      }
      mod_comercial_crm_activity_sequences: {
        Row: {
          created_at: string | null
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          is_global: boolean | null
          name: string | null
          scope_set_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          name?: string | null
          scope_set_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          name?: string | null
          scope_set_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_crm_companies: {
        Row: {
          created_at: string | null
          document: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          email: string | null
          hub_company_id: string | null
          id: string | null
          is_global: boolean | null
          name: string | null
          phone: string | null
          scope_set_id: string | null
          status: string | null
          tags: string[] | null
          type: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          document?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          email?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          name?: string | null
          phone?: string | null
          scope_set_id?: string | null
          status?: string | null
          tags?: string[] | null
          type?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          document?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          email?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          name?: string | null
          phone?: string | null
          scope_set_id?: string | null
          status?: string | null
          tags?: string[] | null
          type?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_crm_dados_proposta_cliente: {
        Row: {
          agencia: string | null
          agencia_empresa: string | null
          api_key_used: string | null
          bairro: string | null
          bairro_empresa: string | null
          banco: string | null
          banco_empresa: string | null
          cel: string | null
          cep: string | null
          cep_empresa: string | null
          cidade: string | null
          cidade_empresa: string | null
          cnpj: string | null
          complemento_empresa: string | null
          conta: string | null
          conta_empresa: string | null
          cpf: string | null
          cpf_conjuge: string | null
          created_at: string | null
          data_constituicao: string | null
          data_emissao_rg: string | null
          data_nascimento: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          email: string | null
          email_empresa: string | null
          endereco: string | null
          endereco_empresa: string | null
          estado_civil: string | null
          funnel_id: string | null
          hub_company_id: string | null
          id: string | null
          inscricao_estadual: string | null
          is_global: boolean | null
          local_nascimento: string | null
          nacionalidade: string | null
          nome: string | null
          nome_conjuge: string | null
          nome_mae: string | null
          numero_empresa: string | null
          profissao: string | null
          ramo_atividade: string | null
          razao_social: string | null
          receita_mensal: number | null
          renda_mensal: number | null
          rg: string | null
          scope_set_id: string | null
          socios: Json | null
          stage: string | null
          tel_fixo: string | null
          telefone_celular: string | null
          telefone_comercial: string | null
          tipo_pessoa: string | null
          ultima_saida_consultor: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          agencia?: string | null
          agencia_empresa?: string | null
          api_key_used?: string | null
          bairro?: string | null
          bairro_empresa?: string | null
          banco?: string | null
          banco_empresa?: string | null
          cel?: string | null
          cep?: string | null
          cep_empresa?: string | null
          cidade?: string | null
          cidade_empresa?: string | null
          cnpj?: string | null
          complemento_empresa?: string | null
          conta?: string | null
          conta_empresa?: string | null
          cpf?: string | null
          cpf_conjuge?: string | null
          created_at?: string | null
          data_constituicao?: string | null
          data_emissao_rg?: string | null
          data_nascimento?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          email?: string | null
          email_empresa?: string | null
          endereco?: string | null
          endereco_empresa?: string | null
          estado_civil?: string | null
          funnel_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          inscricao_estadual?: string | null
          is_global?: boolean | null
          local_nascimento?: string | null
          nacionalidade?: string | null
          nome?: string | null
          nome_conjuge?: string | null
          nome_mae?: string | null
          numero_empresa?: string | null
          profissao?: string | null
          ramo_atividade?: string | null
          razao_social?: string | null
          receita_mensal?: number | null
          renda_mensal?: number | null
          rg?: string | null
          scope_set_id?: string | null
          socios?: Json | null
          stage?: string | null
          tel_fixo?: string | null
          telefone_celular?: string | null
          telefone_comercial?: string | null
          tipo_pessoa?: string | null
          ultima_saida_consultor?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          agencia?: string | null
          agencia_empresa?: string | null
          api_key_used?: string | null
          bairro?: string | null
          bairro_empresa?: string | null
          banco?: string | null
          banco_empresa?: string | null
          cel?: string | null
          cep?: string | null
          cep_empresa?: string | null
          cidade?: string | null
          cidade_empresa?: string | null
          cnpj?: string | null
          complemento_empresa?: string | null
          conta?: string | null
          conta_empresa?: string | null
          cpf?: string | null
          cpf_conjuge?: string | null
          created_at?: string | null
          data_constituicao?: string | null
          data_emissao_rg?: string | null
          data_nascimento?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          email?: string | null
          email_empresa?: string | null
          endereco?: string | null
          endereco_empresa?: string | null
          estado_civil?: string | null
          funnel_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          inscricao_estadual?: string | null
          is_global?: boolean | null
          local_nascimento?: string | null
          nacionalidade?: string | null
          nome?: string | null
          nome_conjuge?: string | null
          nome_mae?: string | null
          numero_empresa?: string | null
          profissao?: string | null
          ramo_atividade?: string | null
          razao_social?: string | null
          receita_mensal?: number | null
          renda_mensal?: number | null
          rg?: string | null
          scope_set_id?: string | null
          socios?: Json | null
          stage?: string | null
          tel_fixo?: string | null
          telefone_celular?: string | null
          telefone_comercial?: string | null
          tipo_pessoa?: string | null
          ultima_saida_consultor?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_crm_deals: {
        Row: {
          actual_close_date: string | null
          assigned_to: string | null
          client_data: Json | null
          company_id: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estimated_close_date: string | null
          funnel_id: string | null
          hub_company_id: string | null
          id: string | null
          is_global: boolean | null
          legacy_id: string | null
          legacy_source: string | null
          origin_deal_id: string | null
          priority: string | null
          proposal_data: Json | null
          scope_set_id: string | null
          stage: string | null
          tags: string[] | null
          title: string | null
          type: string | null
          updated_at: string | null
          value: number | null
        }
        Insert: {
          actual_close_date?: string | null
          assigned_to?: string | null
          client_data?: Json | null
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estimated_close_date?: string | null
          funnel_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          legacy_id?: string | null
          legacy_source?: string | null
          origin_deal_id?: string | null
          priority?: string | null
          proposal_data?: Json | null
          scope_set_id?: string | null
          stage?: string | null
          tags?: string[] | null
          title?: string | null
          type?: string | null
          updated_at?: string | null
          value?: number | null
        }
        Update: {
          actual_close_date?: string | null
          assigned_to?: string | null
          client_data?: Json | null
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estimated_close_date?: string | null
          funnel_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          legacy_id?: string | null
          legacy_source?: string | null
          origin_deal_id?: string | null
          priority?: string | null
          proposal_data?: Json | null
          scope_set_id?: string | null
          stage?: string | null
          tags?: string[] | null
          title?: string | null
          type?: string | null
          updated_at?: string | null
          value?: number | null
        }
        Relationships: []
      }
      mod_comercial_crm_funnel_stages: {
        Row: {
          color: string | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          funnel_id: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          is_global: boolean | null
          name: string | null
          position: number | null
          scope_set_id: string | null
          updated_at: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          funnel_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          name?: string | null
          position?: number | null
          scope_set_id?: string | null
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          funnel_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          name?: string | null
          position?: number | null
          scope_set_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_comercial_crm_funnels: {
        Row: {
          color: string | null
          created_at: string | null
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          is_global: boolean | null
          name: string | null
          scope_set_id: string | null
          type: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          name?: string | null
          scope_set_id?: string | null
          type?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          name?: string | null
          scope_set_id?: string | null
          type?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_crm_import_stage_mapping: {
        Row: {
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          excel_stage_name: string | null
          funnel_id: string | null
          hub_company_id: string | null
          id: string | null
          is_global: boolean | null
          mapped_stage_name: string | null
          scope_set_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          excel_stage_name?: string | null
          funnel_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          mapped_stage_name?: string | null
          scope_set_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          excel_stage_name?: string | null
          funnel_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          mapped_stage_name?: string | null
          scope_set_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_crm_scheduled_contacts: {
        Row: {
          assigned_to: string | null
          contact_type: string | null
          created_at: string | null
          created_by: string | null
          deal_id: string | null
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id: string | null
          is_global: boolean | null
          scheduled_date: string | null
          scope_set_id: string | null
          status: string | null
          title: string | null
          updated_at: string | null
        }
        Insert: {
          assigned_to?: string | null
          contact_type?: string | null
          created_at?: string | null
          created_by?: string | null
          deal_id?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string | null
          is_global?: boolean | null
          scheduled_date?: string | null
          scope_set_id?: string | null
          status?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          contact_type?: string | null
          created_at?: string | null
          created_by?: string | null
          deal_id?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string | null
          is_global?: boolean | null
          scheduled_date?: string | null
          scope_set_id?: string | null
          status?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_comercial_crm_sequence_steps: {
        Row: {
          activity_type: string | null
          created_at: string | null
          days_after_start: number | null
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id: string | null
          is_active: boolean | null
          is_global: boolean | null
          scope_set_id: string | null
          sequence_id: string | null
          step_order: number | null
          title: string | null
          updated_at: string | null
        }
        Insert: {
          activity_type?: string | null
          created_at?: string | null
          days_after_start?: number | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          scope_set_id?: string | null
          sequence_id?: string | null
          step_order?: number | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          activity_type?: string | null
          created_at?: string | null
          days_after_start?: number | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          scope_set_id?: string | null
          sequence_id?: string | null
          step_order?: number | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_comercial_crm_tasks: {
        Row: {
          assigned_to: string | null
          created_at: string | null
          created_by: string | null
          deal_id: string | null
          description: string | null
          due_date: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id: string | null
          is_global: boolean | null
          priority: string | null
          scope_set_id: string | null
          status: string | null
          title: string | null
          updated_at: string | null
        }
        Insert: {
          assigned_to?: string | null
          created_at?: string | null
          created_by?: string | null
          deal_id?: string | null
          description?: string | null
          due_date?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string | null
          is_global?: boolean | null
          priority?: string | null
          scope_set_id?: string | null
          status?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          created_at?: string | null
          created_by?: string | null
          deal_id?: string | null
          description?: string | null
          due_date?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string | null
          is_global?: boolean | null
          priority?: string | null
          scope_set_id?: string | null
          status?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_comercial_disparo_campaign_dispatches_history: {
        Row: {
          campaign_id: string | null
          created_at: string | null
          dispatched_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          error_message: string | null
          id: string | null
          is_global: boolean | null
          leads_count: number | null
          payload: Json | null
          scope_set_id: string | null
          status: string | null
          user_id: string | null
          webhook_url: string | null
        }
        Insert: {
          campaign_id?: string | null
          created_at?: string | null
          dispatched_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          error_message?: string | null
          id?: string | null
          is_global?: boolean | null
          leads_count?: number | null
          payload?: Json | null
          scope_set_id?: string | null
          status?: string | null
          user_id?: string | null
          webhook_url?: string | null
        }
        Update: {
          campaign_id?: string | null
          created_at?: string | null
          dispatched_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          error_message?: string | null
          id?: string | null
          is_global?: boolean | null
          leads_count?: number | null
          payload?: Json | null
          scope_set_id?: string | null
          status?: string | null
          user_id?: string | null
          webhook_url?: string | null
        }
        Relationships: []
      }
      mod_comercial_disparo_mass_campaigns: {
        Row: {
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          failed_count: number | null
          id: string | null
          is_global: boolean | null
          leads_count: number | null
          message_template: string | null
          name: string | null
          scheduled_for: string | null
          scope_set_id: string | null
          sent_count: number | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          failed_count?: number | null
          id?: string | null
          is_global?: boolean | null
          leads_count?: number | null
          message_template?: string | null
          name?: string | null
          scheduled_for?: string | null
          scope_set_id?: string | null
          sent_count?: number | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          failed_count?: number | null
          id?: string | null
          is_global?: boolean | null
          leads_count?: number | null
          message_template?: string | null
          name?: string | null
          scheduled_for?: string | null
          scope_set_id?: string | null
          sent_count?: number | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_orcamentos_itens: {
        Row: {
          calc_snapshot: Json | null
          created_at: string | null
          description: string | null
          dof_color_tag: string | null
          dof_lote_id: string | null
          dof_number: string | null
          id: string | null
          observations: string | null
          product_code: string | null
          product_name: string | null
          quantity: number | null
          quote_id: string | null
          total_price: number | null
          unit: string | null
          unit_price: number | null
          updated_at: string | null
        }
        Insert: {
          calc_snapshot?: Json | null
          created_at?: string | null
          description?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          id?: string | null
          observations?: string | null
          product_code?: string | null
          product_name?: string | null
          quantity?: number | null
          quote_id?: string | null
          total_price?: number | null
          unit?: string | null
          unit_price?: number | null
          updated_at?: string | null
        }
        Update: {
          calc_snapshot?: Json | null
          created_at?: string | null
          description?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          id?: string | null
          observations?: string | null
          product_code?: string | null
          product_name?: string | null
          quantity?: number | null
          quote_id?: string | null
          total_price?: number | null
          unit?: string | null
          unit_price?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_comercial_pdf_templates: {
        Row: {
          content: Json | null
          created_at: string | null
          description: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          name: string | null
          updated_at: string | null
        }
        Insert: {
          content?: Json | null
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          updated_at?: string | null
        }
        Update: {
          content?: Json | null
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_comercial_proposal_items: {
        Row: {
          calc_snapshot: Json | null
          created_at: string | null
          description: string | null
          id: string | null
          product_id: string | null
          product_name: string | null
          product_sku: string | null
          quantity: number | null
          quote_id: string | null
          total_price: number | null
          unit_price: number | null
        }
        Insert: {
          calc_snapshot?: Json | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          product_id?: string | null
          product_name?: string | null
          product_sku?: string | null
          quantity?: number | null
          quote_id?: string | null
          total_price?: number | null
          unit_price?: number | null
        }
        Update: {
          calc_snapshot?: Json | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          product_id?: string | null
          product_name?: string | null
          product_sku?: string | null
          quantity?: number | null
          quote_id?: string | null
          total_price?: number | null
          unit_price?: number | null
        }
        Relationships: []
      }
      mod_comercial_proposals: {
        Row: {
          amount_discount: number | null
          amount_net: number | null
          amount_total: number | null
          created_at: string | null
          customer_id: string | null
          deal_id: string | null
          hub_company_id: string | null
          id: string | null
          lead_id: string | null
          notes: string | null
          payment_terms: string | null
          quote_number: string | null
          salesperson_end_user_id: string | null
          status: string | null
          updated_at: string | null
          valid_until: string | null
        }
        Insert: {
          amount_discount?: number | null
          amount_net?: number | null
          amount_total?: number | null
          created_at?: string | null
          customer_id?: string | null
          deal_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          lead_id?: string | null
          notes?: string | null
          payment_terms?: string | null
          quote_number?: string | null
          salesperson_end_user_id?: string | null
          status?: string | null
          updated_at?: string | null
          valid_until?: string | null
        }
        Update: {
          amount_discount?: number | null
          amount_net?: number | null
          amount_total?: number | null
          created_at?: string | null
          customer_id?: string | null
          deal_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          lead_id?: string | null
          notes?: string | null
          payment_terms?: string | null
          quote_number?: string | null
          salesperson_end_user_id?: string | null
          status?: string | null
          updated_at?: string | null
          valid_until?: string | null
        }
        Relationships: []
      }
      mod_comercial_vendas_imported_leads: {
        Row: {
          assigned_at: string | null
          assigned_to: string | null
          campaign_id: string | null
          cidade: string | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estado: string | null
          id: string | null
          is_global: boolean | null
          motivo: string | null
          nome: string | null
          obs: string | null
          produto: string | null
          responsavel: string | null
          scope_set_id: string | null
          status: string | null
          telefone: string | null
          user_id: string | null
        }
        Insert: {
          assigned_at?: string | null
          assigned_to?: string | null
          campaign_id?: string | null
          cidade?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estado?: string | null
          id?: string | null
          is_global?: boolean | null
          motivo?: string | null
          nome?: string | null
          obs?: string | null
          produto?: string | null
          responsavel?: string | null
          scope_set_id?: string | null
          status?: string | null
          telefone?: string | null
          user_id?: string | null
        }
        Update: {
          assigned_at?: string | null
          assigned_to?: string | null
          campaign_id?: string | null
          cidade?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estado?: string | null
          id?: string | null
          is_global?: boolean | null
          motivo?: string | null
          nome?: string | null
          obs?: string | null
          produto?: string | null
          responsavel?: string | null
          scope_set_id?: string | null
          status?: string | null
          telefone?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_vendas_sales_goals: {
        Row: {
          created_at: string | null
          current_value: number | null
          deadline: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          goal_type: string | null
          id: string | null
          is_global: boolean | null
          scope_set_id: string | null
          status: string | null
          target_month: number | null
          target_value: number | null
          target_year: number | null
          title: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          current_value?: number | null
          deadline?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          goal_type?: string | null
          id?: string | null
          is_global?: boolean | null
          scope_set_id?: string | null
          status?: string | null
          target_month?: number | null
          target_value?: number | null
          target_year?: number | null
          title?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          current_value?: number | null
          deadline?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          goal_type?: string | null
          id?: string | null
          is_global?: boolean | null
          scope_set_id?: string | null
          status?: string | null
          target_month?: number | null
          target_value?: number | null
          target_year?: number | null
          title?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_comercial_vendas_tags: {
        Row: {
          category: string | null
          color: string | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id: string | null
          is_global: boolean | null
          name: string | null
          scope_set_id: string | null
          user_id: string | null
        }
        Insert: {
          category?: string | null
          color?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string | null
          is_global?: boolean | null
          name?: string | null
          scope_set_id?: string | null
          user_id?: string | null
        }
        Update: {
          category?: string | null
          color?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string | null
          is_global?: boolean | null
          name?: string | null
          scope_set_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_crm_customers: {
        Row: {
          address: string | null
          block: string | null
          city: string | null
          company_id: string | null
          complement: string | null
          condominium: string | null
          created_at: string | null
          customer_type: string | null
          document: string | null
          email: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          is_active: boolean | null
          km: string | null
          lot: string | null
          name: string | null
          neighborhood: string | null
          number: string | null
          phone: string | null
          phone_secondary: string | null
          phone_secondary_type: string | null
          phone_secondary_whatsapp: boolean | null
          phone_type: string | null
          phone_whatsapp: boolean | null
          reference: string | null
          state: string | null
          street_name: string | null
          street_type: string | null
          updated_at: string | null
          zip_code: string | null
        }
        Insert: {
          address?: string | null
          block?: string | null
          city?: string | null
          company_id?: string | null
          complement?: string | null
          condominium?: string | null
          created_at?: string | null
          customer_type?: string | null
          document?: string | null
          email?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          is_active?: boolean | null
          km?: string | null
          lot?: string | null
          name?: string | null
          neighborhood?: string | null
          number?: string | null
          phone?: string | null
          phone_secondary?: string | null
          phone_secondary_type?: string | null
          phone_secondary_whatsapp?: boolean | null
          phone_type?: string | null
          phone_whatsapp?: boolean | null
          reference?: string | null
          state?: string | null
          street_name?: string | null
          street_type?: string | null
          updated_at?: string | null
          zip_code?: string | null
        }
        Update: {
          address?: string | null
          block?: string | null
          city?: string | null
          company_id?: string | null
          complement?: string | null
          condominium?: string | null
          created_at?: string | null
          customer_type?: string | null
          document?: string | null
          email?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          is_active?: boolean | null
          km?: string | null
          lot?: string | null
          name?: string | null
          neighborhood?: string | null
          number?: string | null
          phone?: string | null
          phone_secondary?: string | null
          phone_secondary_type?: string | null
          phone_secondary_whatsapp?: boolean | null
          phone_type?: string | null
          phone_whatsapp?: boolean | null
          reference?: string | null
          state?: string | null
          street_name?: string | null
          street_type?: string | null
          updated_at?: string | null
          zip_code?: string | null
        }
        Relationships: []
      }
      mod_crm_leads: {
        Row: {
          company_name: string | null
          created_at: string | null
          email: string | null
          hub_company_id: string | null
          id: string | null
          name: string | null
          phone: string | null
          source: string | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          company_name?: string | null
          created_at?: string | null
          email?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
          phone?: string | null
          source?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          company_name?: string | null
          created_at?: string | null
          email?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
          phone?: string | null
          source?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_crm_order_items: {
        Row: {
          created_at: string | null
          id: string | null
          order_id: string | null
          product_description: string | null
          product_name: string | null
          quantity: number | null
          total_price: number | null
          unit_price: number | null
        }
        Insert: {
          created_at?: string | null
          id?: string | null
          order_id?: string | null
          product_description?: string | null
          product_name?: string | null
          quantity?: number | null
          total_price?: number | null
          unit_price?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          order_id?: string | null
          product_description?: string | null
          product_name?: string | null
          quantity?: number | null
          total_price?: number | null
          unit_price?: number | null
        }
        Relationships: []
      }
      mod_crm_orders: {
        Row: {
          company_id: string | null
          created_at: string | null
          customer_address: string | null
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          delivery_date: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          notes: string | null
          status: string | null
          total_amount: number | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          customer_address?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivery_date?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          notes?: string | null
          status?: string | null
          total_amount?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          customer_address?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivery_date?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          notes?: string | null
          status?: string | null
          total_amount?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_crm_proposals: {
        Row: {
          amount_to_receive: number | null
          card_fee_amount: number | null
          company_id: string | null
          created_at: string | null
          customer_email: string | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          delivery_forecast: string | null
          discount_amount: number | null
          document_number: string | null
          due_date: string | null
          financial_entry_id: string | null
          gross_amount: number | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          net_amount: number | null
          notes: string | null
          payment_method_id: string | null
          payment_terms: string | null
          pdf_url: string | null
          quote_type: string | null
          received_amount: number | null
          sale_date: string | null
          sale_type: string | null
          salesperson_id: string | null
          salesperson_name: string | null
          status: string | null
          total: number | null
          updated_at: string | null
          valid_until: string | null
        }
        Insert: {
          amount_to_receive?: number | null
          card_fee_amount?: number | null
          company_id?: string | null
          created_at?: string | null
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivery_forecast?: string | null
          discount_amount?: number | null
          document_number?: string | null
          due_date?: string | null
          financial_entry_id?: string | null
          gross_amount?: number | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          net_amount?: number | null
          notes?: string | null
          payment_method_id?: string | null
          payment_terms?: string | null
          pdf_url?: string | null
          quote_type?: string | null
          received_amount?: number | null
          sale_date?: string | null
          sale_type?: string | null
          salesperson_id?: string | null
          salesperson_name?: string | null
          status?: string | null
          total?: number | null
          updated_at?: string | null
          valid_until?: string | null
        }
        Update: {
          amount_to_receive?: number | null
          card_fee_amount?: number | null
          company_id?: string | null
          created_at?: string | null
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivery_forecast?: string | null
          discount_amount?: number | null
          document_number?: string | null
          due_date?: string | null
          financial_entry_id?: string | null
          gross_amount?: number | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          net_amount?: number | null
          notes?: string | null
          payment_method_id?: string | null
          payment_terms?: string | null
          pdf_url?: string | null
          quote_type?: string | null
          received_amount?: number | null
          sale_date?: string | null
          sale_type?: string | null
          salesperson_id?: string | null
          salesperson_name?: string | null
          status?: string | null
          total?: number | null
          updated_at?: string | null
          valid_until?: string | null
        }
        Relationships: []
      }
      mod_crm_quote_items: {
        Row: {
          calc_snapshot: Json | null
          created_at: string | null
          description: string | null
          dof_color_tag: string | null
          dof_lote_id: string | null
          dof_number: string | null
          id: string | null
          observations: string | null
          product_code: string | null
          product_name: string | null
          quantity: number | null
          quote_id: string | null
          total_price: number | null
          unit: string | null
          unit_price: number | null
          updated_at: string | null
        }
        Insert: {
          calc_snapshot?: Json | null
          created_at?: string | null
          description?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          id?: string | null
          observations?: string | null
          product_code?: string | null
          product_name?: string | null
          quantity?: number | null
          quote_id?: string | null
          total_price?: number | null
          unit?: string | null
          unit_price?: number | null
          updated_at?: string | null
        }
        Update: {
          calc_snapshot?: Json | null
          created_at?: string | null
          description?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          id?: string | null
          observations?: string | null
          product_code?: string | null
          product_name?: string | null
          quantity?: number | null
          quote_id?: string | null
          total_price?: number | null
          unit?: string | null
          unit_price?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_estoque_produto_comprimento: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          length: number | null
          product_id: string | null
          quantity: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          length?: number | null
          product_id?: string | null
          quantity?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          length?: number | null
          product_id?: string | null
          quantity?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_finance_sales: {
        Row: {
          amount: number | null
          company_id: string | null
          created_at: string | null
          customer_name: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          product_description: string | null
          sale_date: string | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          amount?: number | null
          company_id?: string | null
          created_at?: string | null
          customer_name?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          product_description?: string | null
          sale_date?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          amount?: number | null
          company_id?: string | null
          created_at?: string | null
          customer_name?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          product_description?: string | null
          sale_date?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      mod_production_models: {
        Row: {
          active: boolean | null
          base_unit: string | null
          code: string | null
          company_id: string | null
          created_at: string | null
          id: string | null
          name: string | null
          notes: string | null
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          base_unit?: string | null
          code?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string | null
          name?: string | null
          notes?: string | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          base_unit?: string | null
          code?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string | null
          name?: string | null
          notes?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_production_work_centers: {
        Row: {
          active: boolean | null
          company_id: string | null
          cost_center: string | null
          created_at: string | null
          hourly_rate: number | null
          id: string | null
          name: string | null
          oee_efficiency: number | null
          type: string | null
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          company_id?: string | null
          cost_center?: string | null
          created_at?: string | null
          hourly_rate?: number | null
          id?: string | null
          name?: string | null
          oee_efficiency?: number | null
          type?: string | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          company_id?: string | null
          cost_center?: string | null
          created_at?: string | null
          hourly_rate?: number | null
          id?: string | null
          name?: string | null
          oee_efficiency?: number | null
          type?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      mod_stock_movements: {
        Row: {
          cost_center: string | null
          created_at: string | null
          dof_carga_id: string | null
          hub_company_id: string | null
          id: string | null
          location: string | null
          movement_type: string | null
          order_reference: string | null
          predicted_quantity: number | null
          product_id: string | null
          quantity: number | null
          realized_quantity: number | null
          reason: string | null
          reference_id: string | null
          scanned_at: string | null
          total_amount: number | null
          unit_price: number | null
          user_id: string | null
          variance: number | null
        }
        Insert: {
          cost_center?: string | null
          created_at?: string | null
          dof_carga_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          location?: string | null
          movement_type?: string | null
          order_reference?: string | null
          predicted_quantity?: number | null
          product_id?: string | null
          quantity?: number | null
          realized_quantity?: number | null
          reason?: string | null
          reference_id?: string | null
          scanned_at?: string | null
          total_amount?: number | null
          unit_price?: number | null
          user_id?: string | null
          variance?: number | null
        }
        Update: {
          cost_center?: string | null
          created_at?: string | null
          dof_carga_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          location?: string | null
          movement_type?: string | null
          order_reference?: string | null
          predicted_quantity?: number | null
          product_id?: string | null
          quantity?: number | null
          realized_quantity?: number | null
          reason?: string | null
          reference_id?: string | null
          scanned_at?: string | null
          total_amount?: number | null
          unit_price?: number | null
          user_id?: string | null
          variance?: number | null
        }
        Relationships: []
      }
      mod_stock_products: {
        Row: {
          accessories: string | null
          category: string | null
          category_id: string | null
          company_id: string | null
          contribution_margin: number | null
          cost: number | null
          created_at: string | null
          description: string | null
          dimensions: string | null
          dof_color_tag: string | null
          dof_lote_id: string | null
          dof_number: string | null
          doors: number | null
          finish: string | null
          furniture_type: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          image_url: string | null
          is_active: boolean | null
          madeira_id: string | null
          min_stock_quantity: number | null
          name: string | null
          price: number | null
          processing_type:
            | Database["public"]["Enums"]["product_processing_type"]
            | null
          profit_margin: number | null
          qr_code: string | null
          qr_code_generated_at: string | null
          sku: string | null
          stock_quantity: number | null
          unit_of_measure: string | null
          updated_at: string | null
          wood_caliber: string | null
          wood_essence: string | null
          wood_length: number | null
          wood_type: string | null
        }
        Insert: {
          accessories?: string | null
          category?: string | null
          category_id?: string | null
          company_id?: string | null
          contribution_margin?: number | null
          cost?: number | null
          created_at?: string | null
          description?: string | null
          dimensions?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          doors?: number | null
          finish?: string | null
          furniture_type?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          image_url?: string | null
          is_active?: boolean | null
          madeira_id?: string | null
          min_stock_quantity?: number | null
          name?: string | null
          price?: number | null
          processing_type?:
            | Database["public"]["Enums"]["product_processing_type"]
            | null
          profit_margin?: number | null
          qr_code?: string | null
          qr_code_generated_at?: string | null
          sku?: string | null
          stock_quantity?: number | null
          unit_of_measure?: string | null
          updated_at?: string | null
          wood_caliber?: string | null
          wood_essence?: string | null
          wood_length?: number | null
          wood_type?: string | null
        }
        Update: {
          accessories?: string | null
          category?: string | null
          category_id?: string | null
          company_id?: string | null
          contribution_margin?: number | null
          cost?: number | null
          created_at?: string | null
          description?: string | null
          dimensions?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          doors?: number | null
          finish?: string | null
          furniture_type?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          image_url?: string | null
          is_active?: boolean | null
          madeira_id?: string | null
          min_stock_quantity?: number | null
          name?: string | null
          price?: number | null
          processing_type?:
            | Database["public"]["Enums"]["product_processing_type"]
            | null
          profit_margin?: number | null
          qr_code?: string | null
          qr_code_generated_at?: string | null
          sku?: string | null
          stock_quantity?: number | null
          unit_of_measure?: string | null
          updated_at?: string | null
          wood_caliber?: string | null
          wood_essence?: string | null
          wood_length?: number | null
          wood_type?: string | null
        }
        Relationships: []
      }
      monthly_targets: {
        Row: {
          company_id: string | null
          created_at: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          leads_target: number | null
          month: number | null
          revenue_target: number | null
          sales_target: number | null
          updated_at: string | null
          year: number | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          leads_target?: number | null
          month?: number | null
          revenue_target?: number | null
          sales_target?: number | null
          updated_at?: string | null
          year?: number | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          leads_target?: number | null
          month?: number | null
          revenue_target?: number | null
          sales_target?: number | null
          updated_at?: string | null
          year?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          avatar_url: string | null
          can_access_crm: boolean | null
          can_access_proposals: boolean | null
          can_create_campaigns: boolean | null
          can_create_copy: boolean | null
          can_design_creatives: boolean | null
          can_import_leads: boolean | null
          can_manage_traffic: boolean | null
          can_mass_email: boolean | null
          can_mass_whatsapp: boolean | null
          can_see_all_deals: boolean | null
          can_see_financial: boolean | null
          can_see_reports: boolean | null
          company_id: string | null
          created_at: string | null
          email: string | null
          first_name: string | null
          is_active: boolean | null
          last_name: string | null
          rejection_reason: string | null
          role: Database["public"]["Enums"]["core_user_role"] | null
          role_id: string | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          avatar_url?: string | null
          can_access_crm?: boolean | null
          can_access_proposals?: boolean | null
          can_create_campaigns?: boolean | null
          can_create_copy?: boolean | null
          can_design_creatives?: boolean | null
          can_import_leads?: boolean | null
          can_manage_traffic?: boolean | null
          can_mass_email?: boolean | null
          can_mass_whatsapp?: boolean | null
          can_see_all_deals?: boolean | null
          can_see_financial?: boolean | null
          can_see_reports?: boolean | null
          company_id?: never
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          is_active?: boolean | null
          last_name?: string | null
          rejection_reason?: string | null
          role?: Database["public"]["Enums"]["core_user_role"] | null
          role_id?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          avatar_url?: string | null
          can_access_crm?: boolean | null
          can_access_proposals?: boolean | null
          can_create_campaigns?: boolean | null
          can_create_copy?: boolean | null
          can_design_creatives?: boolean | null
          can_import_leads?: boolean | null
          can_manage_traffic?: boolean | null
          can_mass_email?: boolean | null
          can_mass_whatsapp?: boolean | null
          can_see_all_deals?: boolean | null
          can_see_financial?: boolean | null
          can_see_reports?: boolean | null
          company_id?: never
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          is_active?: boolean | null
          last_name?: string | null
          rejection_reason?: string | null
          role?: Database["public"]["Enums"]["core_user_role"] | null
          role_id?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      quote_items: {
        Row: {
          calc_snapshot: Json | null
          created_at: string | null
          description: string | null
          id: string | null
          product_id: string | null
          product_name: string | null
          product_sku: string | null
          quantity: number | null
          quote_id: string | null
          total_price: number | null
          unit_price: number | null
        }
        Insert: {
          calc_snapshot?: Json | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          product_id?: string | null
          product_name?: string | null
          product_sku?: string | null
          quantity?: number | null
          quote_id?: string | null
          total_price?: number | null
          unit_price?: number | null
        }
        Update: {
          calc_snapshot?: Json | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          product_id?: string | null
          product_name?: string | null
          product_sku?: string | null
          quantity?: number | null
          quote_id?: string | null
          total_price?: number | null
          unit_price?: number | null
        }
        Relationships: []
      }
      quotes: {
        Row: {
          amount_discount: number | null
          amount_net: number | null
          amount_total: number | null
          created_at: string | null
          customer_id: string | null
          deal_id: string | null
          delivery_forecast: string | null
          hub_company_id: string | null
          id: string | null
          lead_id: string | null
          notes: string | null
          payment_terms: string | null
          quote_number: string | null
          salesperson_end_user_id: string | null
          status: string | null
          updated_at: string | null
          valid_until: string | null
        }
        Insert: {
          amount_discount?: number | null
          amount_net?: number | null
          amount_total?: number | null
          created_at?: string | null
          customer_id?: string | null
          deal_id?: string | null
          delivery_forecast?: string | null
          hub_company_id?: string | null
          id?: string | null
          lead_id?: string | null
          notes?: string | null
          payment_terms?: string | null
          quote_number?: string | null
          salesperson_end_user_id?: string | null
          status?: string | null
          updated_at?: string | null
          valid_until?: string | null
        }
        Update: {
          amount_discount?: number | null
          amount_net?: number | null
          amount_total?: number | null
          created_at?: string | null
          customer_id?: string | null
          deal_id?: string | null
          delivery_forecast?: string | null
          hub_company_id?: string | null
          id?: string | null
          lead_id?: string | null
          notes?: string | null
          payment_terms?: string | null
          quote_number?: string | null
          salesperson_end_user_id?: string | null
          status?: string | null
          updated_at?: string | null
          valid_until?: string | null
        }
        Relationships: []
      }
      species: {
        Row: {
          active: boolean | null
          company_id: string | null
          created_at: string | null
          id: string | null
          name: string | null
          notes: string | null
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          company_id?: string | null
          created_at?: string | null
          id?: string | null
          name?: string | null
          notes?: string | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          company_id?: string | null
          created_at?: string | null
          id?: string | null
          name?: string | null
          notes?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      species_catalog: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          is_global: boolean | null
          popular_name: string | null
          scientific_name: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          popular_name?: string | null
          scientific_name?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          popular_name?: string | null
          scientific_name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      standard_lengths: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          length: number | null
          product_id: string | null
          quantity: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          length?: number | null
          product_id?: string | null
          quantity?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          length?: number | null
          product_id?: string | null
          quantity?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      stock_balances: {
        Row: {
          hub_company_id: string | null
          id: string | null
          location_id: string | null
          product_id: string | null
          quantity: number | null
          updated_at: string | null
        }
        Insert: {
          hub_company_id?: string | null
          id?: string | null
          location_id?: string | null
          product_id?: string | null
          quantity?: number | null
          updated_at?: string | null
        }
        Update: {
          hub_company_id?: string | null
          id?: string | null
          location_id?: string | null
          product_id?: string | null
          quantity?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          cost_center: string | null
          created_at: string | null
          dof_carga_id: string | null
          hub_company_id: string | null
          id: string | null
          location: string | null
          movement_type: string | null
          order_reference: string | null
          predicted_quantity: number | null
          product_id: string | null
          quantity: number | null
          realized_quantity: number | null
          reason: string | null
          scanned_at: string | null
          total_amount: number | null
          unit_price: number | null
          user_id: string | null
          variance: number | null
        }
        Insert: {
          cost_center?: string | null
          created_at?: string | null
          dof_carga_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          location?: string | null
          movement_type?: string | null
          order_reference?: string | null
          predicted_quantity?: number | null
          product_id?: string | null
          quantity?: number | null
          realized_quantity?: number | null
          reason?: string | null
          scanned_at?: string | null
          total_amount?: number | null
          unit_price?: number | null
          user_id?: string | null
          variance?: number | null
        }
        Update: {
          cost_center?: string | null
          created_at?: string | null
          dof_carga_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          location?: string | null
          movement_type?: string | null
          order_reference?: string | null
          predicted_quantity?: number | null
          product_id?: string | null
          quantity?: number | null
          realized_quantity?: number | null
          reason?: string | null
          scanned_at?: string | null
          total_amount?: number | null
          unit_price?: number | null
          user_id?: string | null
          variance?: number | null
        }
        Relationships: []
      }
      tags: {
        Row: {
          category: string | null
          color: string | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id: string | null
          is_global: boolean | null
          name: string | null
          scope_set_id: string | null
          user_id: string | null
        }
        Insert: {
          category?: string | null
          color?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string | null
          is_global?: boolean | null
          name?: string | null
          scope_set_id?: string | null
          user_id?: string | null
        }
        Update: {
          category?: string | null
          color?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string | null
          is_global?: boolean | null
          name?: string | null
          scope_set_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          role: string | null
          user_id: string | null
        }
        Insert: {
          role?: never
          user_id?: string | null
        }
        Update: {
          role?: never
          user_id?: string | null
        }
        Relationships: []
      }
      vw_core_company_n8n_integrations: {
        Row: {
          created_at: string | null
          id: string | null
          is_active: boolean | null
          n8n_api_key: string | null
          n8n_url: string | null
          updated_at: string | null
          webhook_url: string | null
          workflow_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          n8n_api_key?: string | null
          n8n_url?: string | null
          updated_at?: string | null
          webhook_url?: string | null
          workflow_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          n8n_api_key?: string | null
          n8n_url?: string | null
          updated_at?: string | null
          webhook_url?: string | null
          workflow_id?: string | null
        }
        Relationships: []
      }
      vw_core_profiles: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          avatar_url: string | null
          can_access_crm: boolean | null
          can_access_proposals: boolean | null
          can_create_campaigns: boolean | null
          can_create_copy: boolean | null
          can_design_creatives: boolean | null
          can_import_leads: boolean | null
          can_manage_traffic: boolean | null
          can_mass_email: boolean | null
          can_mass_whatsapp: boolean | null
          can_see_all_deals: boolean | null
          can_see_financial: boolean | null
          can_see_reports: boolean | null
          created_at: string | null
          email: string | null
          first_name: string | null
          is_active: boolean | null
          last_name: string | null
          rejection_reason: string | null
          role: Database["public"]["Enums"]["core_user_role"] | null
          role_id: string | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          avatar_url?: string | null
          can_access_crm?: boolean | null
          can_access_proposals?: boolean | null
          can_create_campaigns?: boolean | null
          can_create_copy?: boolean | null
          can_design_creatives?: boolean | null
          can_import_leads?: boolean | null
          can_manage_traffic?: boolean | null
          can_mass_email?: boolean | null
          can_mass_whatsapp?: boolean | null
          can_see_all_deals?: boolean | null
          can_see_financial?: boolean | null
          can_see_reports?: boolean | null
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          is_active?: boolean | null
          last_name?: string | null
          rejection_reason?: string | null
          role?: Database["public"]["Enums"]["core_user_role"] | null
          role_id?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          avatar_url?: string | null
          can_access_crm?: boolean | null
          can_access_proposals?: boolean | null
          can_create_campaigns?: boolean | null
          can_create_copy?: boolean | null
          can_design_creatives?: boolean | null
          can_import_leads?: boolean | null
          can_manage_traffic?: boolean | null
          can_mass_email?: boolean | null
          can_mass_whatsapp?: boolean | null
          can_see_all_deals?: boolean | null
          can_see_financial?: boolean | null
          can_see_reports?: boolean | null
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          is_active?: boolean | null
          last_name?: string | null
          rejection_reason?: string | null
          role?: Database["public"]["Enums"]["core_user_role"] | null
          role_id?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      vw_core_settings: {
        Row: {
          category: string | null
          company_id: string | null
          created_at: string | null
          description: string | null
          id: string | null
          is_public: boolean | null
          key: string | null
          updated_at: string | null
          value: Json | null
        }
        Insert: {
          category?: string | null
          company_id?: never
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_public?: boolean | null
          key?: string | null
          updated_at?: string | null
          value?: Json | null
        }
        Update: {
          category?: string | null
          company_id?: never
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_public?: boolean | null
          key?: string | null
          updated_at?: string | null
          value?: Json | null
        }
        Relationships: []
      }
      vw_core_units: {
        Row: {
          code: string | null
          created_at: string | null
          label: string | null
          updated_at: string | null
        }
        Insert: {
          code?: string | null
          created_at?: string | null
          label?: string | null
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string | null
          label?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_core_user_roles: {
        Row: {
          access_level: number | null
          created_at: string | null
          description: string | null
          id: string | null
          is_custom: boolean | null
          is_system: boolean | null
          name: string | null
          permissions: Json | null
          updated_at: string | null
        }
        Insert: {
          access_level?: number | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_custom?: boolean | null
          is_system?: boolean | null
          name?: string | null
          permissions?: Json | null
          updated_at?: string | null
        }
        Update: {
          access_level?: number | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_custom?: boolean | null
          is_system?: boolean | null
          name?: string | null
          permissions?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_attendance_conversations: {
        Row: {
          assigned_to: string | null
          client_id: string | null
          company_id: string | null
          contact_avatar_url: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string | null
          deal_id: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          instance_id: string | null
          is_global: boolean | null
          last_message: string | null
          last_message_at: string | null
          lead_id: string | null
          metadata: Json | null
          negocio_id: string | null
          scope_set_id: string | null
          status: string | null
          tags: string[] | null
          unread_count: number | null
          updated_at: string | null
          whatsapp_id: string | null
        }
        Insert: {
          assigned_to?: string | null
          client_id?: string | null
          company_id?: string | null
          contact_avatar_url?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string | null
          deal_id?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          instance_id?: string | null
          is_global?: boolean | null
          last_message?: string | null
          last_message_at?: string | null
          lead_id?: string | null
          metadata?: Json | null
          negocio_id?: string | null
          scope_set_id?: string | null
          status?: string | null
          tags?: string[] | null
          unread_count?: number | null
          updated_at?: string | null
          whatsapp_id?: string | null
        }
        Update: {
          assigned_to?: string | null
          client_id?: string | null
          company_id?: string | null
          contact_avatar_url?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string | null
          deal_id?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          instance_id?: string | null
          is_global?: boolean | null
          last_message?: string | null
          last_message_at?: string | null
          lead_id?: string | null
          metadata?: Json | null
          negocio_id?: string | null
          scope_set_id?: string | null
          status?: string | null
          tags?: string[] | null
          unread_count?: number | null
          updated_at?: string | null
          whatsapp_id?: string | null
        }
        Relationships: []
      }
      vw_mod_attendance_messages: {
        Row: {
          content: string | null
          conversation_id: string | null
          created_at: string | null
          crypto_metadata: Json | null
          delivery_channel: string | null
          delivery_is_delivered: boolean | null
          delivery_is_read: boolean | null
          delivery_status: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          import_batch_id: string | null
          import_page_number: number | null
          import_page_total: number | null
          import_source: string | null
          instance_id: string | null
          interaction_contact_info: Json | null
          interaction_forward_count: number | null
          interaction_is_forwarded: boolean | null
          interaction_location: Json | null
          interaction_mentions: Json | null
          interaction_reactions: Json | null
          interaction_reply_context: Json | null
          interaction_reply_to: string | null
          is_from_me: boolean | null
          is_global: boolean | null
          media_decrypted_url: string | null
          media_duration: number | null
          media_filename: string | null
          media_has: boolean | null
          media_height: number | null
          media_is_decrypted: boolean | null
          media_key: string | null
          media_mimetype: string | null
          media_size: number | null
          media_thumbnail: string | null
          media_type: string | null
          media_url: string | null
          media_width: number | null
          message_type: string | null
          metadata: Json | null
          msg_attachments: Json | null
          scope_set_id: string | null
          sender_is_agent: boolean | null
          sender_name: string | null
          sender_type: string | null
          status: string | null
          ts_message: string | null
          ts_read: string | null
          wa_timestamp: number | null
          whatsapp_message_id: string | null
        }
        Insert: {
          content?: string | null
          conversation_id?: string | null
          created_at?: string | null
          crypto_metadata?: Json | null
          delivery_channel?: string | null
          delivery_is_delivered?: boolean | null
          delivery_is_read?: boolean | null
          delivery_status?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          import_batch_id?: string | null
          import_page_number?: number | null
          import_page_total?: number | null
          import_source?: string | null
          instance_id?: string | null
          interaction_contact_info?: Json | null
          interaction_forward_count?: number | null
          interaction_is_forwarded?: boolean | null
          interaction_location?: Json | null
          interaction_mentions?: Json | null
          interaction_reactions?: Json | null
          interaction_reply_context?: Json | null
          interaction_reply_to?: string | null
          is_from_me?: boolean | null
          is_global?: boolean | null
          media_decrypted_url?: string | null
          media_duration?: number | null
          media_filename?: string | null
          media_has?: boolean | null
          media_height?: number | null
          media_is_decrypted?: boolean | null
          media_key?: string | null
          media_mimetype?: string | null
          media_size?: number | null
          media_thumbnail?: string | null
          media_type?: string | null
          media_url?: string | null
          media_width?: number | null
          message_type?: string | null
          metadata?: Json | null
          msg_attachments?: Json | null
          scope_set_id?: string | null
          sender_is_agent?: boolean | null
          sender_name?: string | null
          sender_type?: string | null
          status?: string | null
          ts_message?: string | null
          ts_read?: string | null
          wa_timestamp?: number | null
          whatsapp_message_id?: string | null
        }
        Update: {
          content?: string | null
          conversation_id?: string | null
          created_at?: string | null
          crypto_metadata?: Json | null
          delivery_channel?: string | null
          delivery_is_delivered?: boolean | null
          delivery_is_read?: boolean | null
          delivery_status?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          import_batch_id?: string | null
          import_page_number?: number | null
          import_page_total?: number | null
          import_source?: string | null
          instance_id?: string | null
          interaction_contact_info?: Json | null
          interaction_forward_count?: number | null
          interaction_is_forwarded?: boolean | null
          interaction_location?: Json | null
          interaction_mentions?: Json | null
          interaction_reactions?: Json | null
          interaction_reply_context?: Json | null
          interaction_reply_to?: string | null
          is_from_me?: boolean | null
          is_global?: boolean | null
          media_decrypted_url?: string | null
          media_duration?: number | null
          media_filename?: string | null
          media_has?: boolean | null
          media_height?: number | null
          media_is_decrypted?: boolean | null
          media_key?: string | null
          media_mimetype?: string | null
          media_size?: number | null
          media_thumbnail?: string | null
          media_type?: string | null
          media_url?: string | null
          media_width?: number | null
          message_type?: string | null
          metadata?: Json | null
          msg_attachments?: Json | null
          scope_set_id?: string | null
          sender_is_agent?: boolean | null
          sender_name?: string | null
          sender_type?: string | null
          status?: string | null
          ts_message?: string | null
          ts_read?: string | null
          wa_timestamp?: number | null
          whatsapp_message_id?: string | null
        }
        Relationships: []
      }
      vw_mod_attendance_whatsapp_contacts: {
        Row: {
          assigned_to: string | null
          budget_range: string | null
          client_id: string | null
          company_id: string | null
          conversation_id: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          document: string | null
          email: string | null
          entity_type: string | null
          estimated_value: number | null
          ev_created_at: string | null
          ev_id: string | null
          ev_instance_id: string | null
          ev_is_group: boolean | null
          ev_is_saved: boolean | null
          ev_profile_pic_url: string | null
          ev_push_name: string | null
          ev_remote_jid: string | null
          ev_type: string | null
          ev_updated_at: string | null
          hub_company_id: string | null
          id: string | null
          import_source: string | null
          instance_id: string | null
          interest: string | null
          is_active: boolean | null
          last_seen_at: string | null
          metadata: Json | null
          name: string | null
          notes: string | null
          phone: string | null
          priority: string | null
          source: string | null
          status: string | null
          tags: string[] | null
          updated_at: string | null
        }
        Insert: {
          assigned_to?: string | null
          budget_range?: string | null
          client_id?: string | null
          company_id?: string | null
          conversation_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          document?: never
          email?: string | null
          entity_type?: never
          estimated_value?: number | null
          ev_created_at?: string | null
          ev_id?: string | null
          ev_instance_id?: string | null
          ev_is_group?: boolean | null
          ev_is_saved?: boolean | null
          ev_profile_pic_url?: string | null
          ev_push_name?: string | null
          ev_remote_jid?: string | null
          ev_type?: string | null
          ev_updated_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          import_source?: string | null
          instance_id?: string | null
          interest?: string | null
          is_active?: boolean | null
          last_seen_at?: string | null
          metadata?: Json | null
          name?: never
          notes?: string | null
          phone?: never
          priority?: string | null
          source?: string | null
          status?: string | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          budget_range?: string | null
          client_id?: string | null
          company_id?: string | null
          conversation_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          document?: never
          email?: string | null
          entity_type?: never
          estimated_value?: number | null
          ev_created_at?: string | null
          ev_id?: string | null
          ev_instance_id?: string | null
          ev_is_group?: boolean | null
          ev_is_saved?: boolean | null
          ev_profile_pic_url?: string | null
          ev_push_name?: string | null
          ev_remote_jid?: string | null
          ev_type?: string | null
          ev_updated_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          import_source?: string | null
          instance_id?: string | null
          interest?: string | null
          is_active?: boolean | null
          last_seen_at?: string | null
          metadata?: Json | null
          name?: never
          notes?: string | null
          phone?: never
          priority?: string | null
          source?: string | null
          status?: string | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_attendance_whatsapp_instances: {
        Row: {
          created_at: string | null
          created_by: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string | null
          id: string | null
          import_source: string | null
          instance_id: string | null
          instance_key: string | null
          instance_name: string | null
          is_active: boolean | null
          is_global: boolean | null
          phone_number: string | null
          qr_code: string | null
          scope_set_id: string | null
          setup_completed: boolean | null
          status: string | null
          updated_at: string | null
          webhook_url: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          import_source?: string | null
          instance_id?: string | null
          instance_key?: string | null
          instance_name?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          phone_number?: string | null
          qr_code?: string | null
          scope_set_id?: string | null
          setup_completed?: boolean | null
          status?: string | null
          updated_at?: string | null
          webhook_url?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string | null
          id?: string | null
          import_source?: string | null
          instance_id?: string | null
          instance_key?: string | null
          instance_name?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          phone_number?: string | null
          qr_code?: string | null
          scope_set_id?: string | null
          setup_completed?: boolean | null
          status?: string | null
          updated_at?: string | null
          webhook_url?: string | null
        }
        Relationships: []
      }
      vw_mod_crm_customers: {
        Row: {
          address: string | null
          block: string | null
          city: string | null
          company_id: string | null
          complement: string | null
          condominium: string | null
          created_at: string | null
          customer_type: string | null
          document: string | null
          email: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          is_active: boolean | null
          km: string | null
          lot: string | null
          name: string | null
          neighborhood: string | null
          number: string | null
          phone: string | null
          phone_secondary: string | null
          phone_secondary_type: string | null
          phone_secondary_whatsapp: boolean | null
          phone_type: string | null
          phone_whatsapp: boolean | null
          reference: string | null
          state: string | null
          street_name: string | null
          street_type: string | null
          updated_at: string | null
          zip_code: string | null
        }
        Insert: {
          address?: string | null
          block?: string | null
          city?: string | null
          company_id?: string | null
          complement?: string | null
          condominium?: string | null
          created_at?: string | null
          customer_type?: string | null
          document?: string | null
          email?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          is_active?: boolean | null
          km?: string | null
          lot?: string | null
          name?: string | null
          neighborhood?: string | null
          number?: string | null
          phone?: string | null
          phone_secondary?: string | null
          phone_secondary_type?: string | null
          phone_secondary_whatsapp?: boolean | null
          phone_type?: string | null
          phone_whatsapp?: boolean | null
          reference?: string | null
          state?: string | null
          street_name?: string | null
          street_type?: string | null
          updated_at?: string | null
          zip_code?: string | null
        }
        Update: {
          address?: string | null
          block?: string | null
          city?: string | null
          company_id?: string | null
          complement?: string | null
          condominium?: string | null
          created_at?: string | null
          customer_type?: string | null
          document?: string | null
          email?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          is_active?: boolean | null
          km?: string | null
          lot?: string | null
          name?: string | null
          neighborhood?: string | null
          number?: string | null
          phone?: string | null
          phone_secondary?: string | null
          phone_secondary_type?: string | null
          phone_secondary_whatsapp?: boolean | null
          phone_type?: string | null
          phone_whatsapp?: boolean | null
          reference?: string | null
          state?: string | null
          street_name?: string | null
          street_type?: string | null
          updated_at?: string | null
          zip_code?: string | null
        }
        Relationships: []
      }
      vw_mod_crm_funnel_stages: {
        Row: {
          color: string | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          funnel_id: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          is_global: boolean | null
          name: string | null
          position: number | null
          scope_set_id: string | null
          updated_at: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          funnel_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          name?: string | null
          position?: number | null
          scope_set_id?: string | null
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          funnel_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          name?: string | null
          position?: number | null
          scope_set_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_crm_imported_leads: {
        Row: {
          assigned_at: string | null
          assigned_to: string | null
          campaign_id: string | null
          cidade: string | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estado: string | null
          hub_company_id: string | null
          id: string | null
          is_global: boolean | null
          motivo: string | null
          nome: string | null
          obs: string | null
          produto: string | null
          responsavel: string | null
          scope_set_id: string | null
          status: string | null
          telefone: string | null
          user_id: string | null
        }
        Insert: {
          assigned_at?: string | null
          assigned_to?: string | null
          campaign_id?: string | null
          cidade?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estado?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          motivo?: string | null
          nome?: string | null
          obs?: string | null
          produto?: string | null
          responsavel?: string | null
          scope_set_id?: string | null
          status?: string | null
          telefone?: string | null
          user_id?: string | null
        }
        Update: {
          assigned_at?: string | null
          assigned_to?: string | null
          campaign_id?: string | null
          cidade?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estado?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_global?: boolean | null
          motivo?: string | null
          nome?: string | null
          obs?: string | null
          produto?: string | null
          responsavel?: string | null
          scope_set_id?: string | null
          status?: string | null
          telefone?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      vw_mod_crm_leads: {
        Row: {
          company_name: string | null
          created_at: string | null
          email: string | null
          hub_company_id: string | null
          id: string | null
          name: string | null
          phone: string | null
          source: string | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          company_name?: string | null
          created_at?: string | null
          email?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
          phone?: string | null
          source?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          company_name?: string | null
          created_at?: string | null
          email?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
          phone?: string | null
          source?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      vw_mod_crm_proposals: {
        Row: {
          amount_to_receive: number | null
          card_fee_amount: number | null
          company_id: string | null
          created_at: string | null
          customer_email: string | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          delivery_forecast: string | null
          discount_amount: number | null
          document_number: string | null
          due_date: string | null
          financial_entry_id: string | null
          gross_amount: number | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          net_amount: number | null
          notes: string | null
          payment_method_id: string | null
          payment_terms: string | null
          pdf_url: string | null
          quote_type: string | null
          received_amount: number | null
          sale_date: string | null
          sale_type: string | null
          salesperson_id: string | null
          salesperson_name: string | null
          status: string | null
          total: number | null
          updated_at: string | null
          valid_until: string | null
        }
        Insert: {
          amount_to_receive?: number | null
          card_fee_amount?: number | null
          company_id?: string | null
          created_at?: string | null
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivery_forecast?: string | null
          discount_amount?: number | null
          document_number?: string | null
          due_date?: string | null
          financial_entry_id?: string | null
          gross_amount?: number | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          net_amount?: number | null
          notes?: string | null
          payment_method_id?: string | null
          payment_terms?: string | null
          pdf_url?: string | null
          quote_type?: string | null
          received_amount?: number | null
          sale_date?: string | null
          sale_type?: string | null
          salesperson_id?: string | null
          salesperson_name?: string | null
          status?: string | null
          total?: number | null
          updated_at?: string | null
          valid_until?: string | null
        }
        Update: {
          amount_to_receive?: number | null
          card_fee_amount?: number | null
          company_id?: string | null
          created_at?: string | null
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivery_forecast?: string | null
          discount_amount?: number | null
          document_number?: string | null
          due_date?: string | null
          financial_entry_id?: string | null
          gross_amount?: number | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          net_amount?: number | null
          notes?: string | null
          payment_method_id?: string | null
          payment_terms?: string | null
          pdf_url?: string | null
          quote_type?: string | null
          received_amount?: number | null
          sale_date?: string | null
          sale_type?: string | null
          salesperson_id?: string | null
          salesperson_name?: string | null
          status?: string | null
          total?: number | null
          updated_at?: string | null
          valid_until?: string | null
        }
        Relationships: []
      }
      vw_mod_crm_quote_items: {
        Row: {
          calc_snapshot: Json | null
          created_at: string | null
          description: string | null
          id: string | null
          product_id: string | null
          product_name: string | null
          product_sku: string | null
          quantity: number | null
          quote_id: string | null
          total_price: number | null
          unit_price: number | null
        }
        Insert: {
          calc_snapshot?: Json | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          product_id?: string | null
          product_name?: string | null
          product_sku?: string | null
          quantity?: number | null
          quote_id?: string | null
          total_price?: number | null
          unit_price?: number | null
        }
        Update: {
          calc_snapshot?: Json | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          product_id?: string | null
          product_name?: string | null
          product_sku?: string | null
          quantity?: number | null
          quote_id?: string | null
          total_price?: number | null
          unit_price?: number | null
        }
        Relationships: []
      }
      vw_mod_crm_tags: {
        Row: {
          category: string | null
          color: string | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id: string | null
          is_global: boolean | null
          name: string | null
          scope_set_id: string | null
          user_id: string | null
        }
        Insert: {
          category?: string | null
          color?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string | null
          is_global?: boolean | null
          name?: string | null
          scope_set_id?: string | null
          user_id?: string | null
        }
        Update: {
          category?: string | null
          color?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string | null
          is_global?: boolean | null
          name?: string | null
          scope_set_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      vw_mod_production_order_history: {
        Row: {
          action_description: string | null
          action_details: Json | null
          action_type: string | null
          company_id: string | null
          created_at: string | null
          id: string | null
          performed_by: string | null
          performed_by_name: string | null
          production_order_id: string | null
        }
        Insert: {
          action_description?: string | null
          action_details?: Json | null
          action_type?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string | null
          performed_by?: string | null
          performed_by_name?: string | null
          production_order_id?: string | null
        }
        Update: {
          action_description?: string | null
          action_details?: Json | null
          action_type?: string | null
          company_id?: string | null
          created_at?: string | null
          id?: string | null
          performed_by?: string | null
          performed_by_name?: string | null
          production_order_id?: string | null
        }
        Relationships: []
      }
      vw_mod_production_orders: {
        Row: {
          assigned_operator: string | null
          company_id: string | null
          created_at: string | null
          customer_id: string | null
          dof_color_tag: string | null
          dof_lote_id: string | null
          dof_number: string | null
          execution_process: string | null
          expected_finish_date: string | null
          finish_date: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          issue_notes: string | null
          mod_customer_id: string | null
          mod_quote_id: string | null
          order_id: string | null
          payment_terms: string | null
          product_name: string | null
          production_finished_at: string | null
          production_paused_at: string | null
          production_started_at: string | null
          quality_notes: string | null
          quantity: number | null
          quote_id: string | null
          start_date: string | null
          status: string | null
          total_pause_time_minutes: number | null
          updated_at: string | null
        }
        Insert: {
          assigned_operator?: string | null
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          execution_process?: string | null
          expected_finish_date?: string | null
          finish_date?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          issue_notes?: string | null
          mod_customer_id?: string | null
          mod_quote_id?: string | null
          order_id?: string | null
          payment_terms?: string | null
          product_name?: string | null
          production_finished_at?: string | null
          production_paused_at?: string | null
          production_started_at?: string | null
          quality_notes?: string | null
          quantity?: number | null
          quote_id?: string | null
          start_date?: string | null
          status?: string | null
          total_pause_time_minutes?: number | null
          updated_at?: string | null
        }
        Update: {
          assigned_operator?: string | null
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          execution_process?: string | null
          expected_finish_date?: string | null
          finish_date?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          issue_notes?: string | null
          mod_customer_id?: string | null
          mod_quote_id?: string | null
          order_id?: string | null
          payment_terms?: string | null
          product_name?: string | null
          production_finished_at?: string | null
          production_paused_at?: string | null
          production_started_at?: string | null
          quality_notes?: string | null
          quantity?: number | null
          quote_id?: string | null
          start_date?: string | null
          status?: string | null
          total_pause_time_minutes?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_production_pause_reasons: {
        Row: {
          company_id: string | null
          created_at: string | null
          id: string | null
          is_default: boolean | null
          reason_text: string | null
          usage_count: number | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          id?: string | null
          is_default?: boolean | null
          reason_text?: string | null
          usage_count?: number | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          id?: string | null
          is_default?: boolean | null
          reason_text?: string | null
          usage_count?: number | null
        }
        Relationships: []
      }
      vw_mod_production_quality_control: {
        Row: {
          company_id: string | null
          created_at: string | null
          customer_id: string | null
          id: string | null
          inspected_at: string | null
          inspection_notes: string | null
          inspector_id: string | null
          issues_found: string | null
          production_order_id: string | null
          resolution_notes: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          id?: string | null
          inspected_at?: string | null
          inspection_notes?: string | null
          inspector_id?: string | null
          issues_found?: string | null
          production_order_id?: string | null
          resolution_notes?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          id?: string | null
          inspected_at?: string | null
          inspection_notes?: string | null
          inspector_id?: string | null
          issues_found?: string | null
          production_order_id?: string | null
          resolution_notes?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      wood_types: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          is_nacional: boolean | null
          mostrar_no_dof: boolean | null
          nome_cientifico: string | null
          nome_popular: string | null
          tipo_origem: string | null
          trabalhamos_com: boolean | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_nacional?: boolean | null
          mostrar_no_dof?: boolean | null
          nome_cientifico?: string | null
          nome_popular?: string | null
          tipo_origem?: string | null
          trabalhamos_com?: boolean | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_nacional?: boolean | null
          mostrar_no_dof?: boolean | null
          nome_cientifico?: string | null
          nome_popular?: string | null
          tipo_origem?: string | null
          trabalhamos_com?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_get_user_accessible_companies: {
        Args: { target_user_id: string }
        Returns: {
          code: string
          id: string
          is_default: boolean
          trade_name: string
        }[]
      }
      can_manage_categories: { Args: never; Returns: boolean }
      can_manage_user_roles: { Args: never; Returns: boolean }
      can_view_profile: {
        Args: { _profile_company_id: string; _profile_user_id: string }
        Returns: boolean
      }
      check_duplicate_atendimento_client: {
        Args: {
          p_document?: string
          p_exclude_id?: string
          p_name?: string
          p_phone?: string
        }
        Returns: {
          duplicate_document: string
          duplicate_id: string
          duplicate_name: string
          duplicate_phone: string
        }[]
      }
      check_user_has_scope_access: {
        Args: { p_is_global: boolean; p_scope_set_id: string }
        Returns: boolean
      }
      convert_atendimento_client_to_registered: {
        Args: {
          p_atendimento_client_id: string
          p_hub_company_id?: string
          p_hub_unit_id?: string
        }
        Returns: string
      }
      core_check_permission: {
        Args: {
          permission_key: string
          required_level?: number
          user_uuid: string
        }
        Returns: boolean
      }
      core_decrypt_supabase_value: {
        Args: { encrypted_value: string }
        Returns: string
      }
      core_encrypt_supabase_value: { Args: { value: string }; Returns: string }
      core_get_supabase_credentials: {
        Args: never
        Returns: {
          access_token: string
          anon_key: string
          auth_url: string
          connection_string: string
          created_at: string
          database_password: string
          enabled: boolean
          environment: string
          functions_url: string
          id: string
          is_encrypted: boolean
          jwt_secret: string
          login: string
          meta_url: string
          password: string
          personal_access_token: string
          project_id: string
          project_name: string
          project_ref: string
          publishable_key: string
          realtime_url: string
          region: string
          rest_url: string
          secret_key: string
          service_role_key: string
          storage_url: string
          updated_at: string
          url: string
        }[]
      }
      core_get_user_role: { Args: never; Returns: string }
      core_has_permission: {
        Args: { permission_name: string }
        Returns: boolean
      }
      core_hub_is_admin: { Args: never; Returns: boolean }
      core_is_admin: { Args: never; Returns: boolean }
      core_is_admin_or_superadmin: { Args: never; Returns: boolean }
      core_is_superadmin: { Args: never; Returns: boolean }
      core_secure_approve_user: {
        Args: { user_uuid: string }
        Returns: undefined
      }
      core_secure_reject_user: {
        Args: { user_uuid: string }
        Returns: undefined
      }
      core_secure_update_user_role: {
        Args: { new_role: string; user_uuid: string }
        Returns: undefined
      }
      core_secure_update_user_status: {
        Args: { is_active: boolean; user_uuid: string }
        Returns: undefined
      }
      core_update_supabase_credential_field: {
        Args: {
          p_credential_id: string
          p_field_name: string
          p_is_encrypted?: boolean
          p_new_value: string
        }
        Returns: string
      }
      create_quote_with_items: {
        Args: {
          p_company_id: string
          p_customer_id: string
          p_items: Json
          p_notes: string
          p_quote_type: string
          p_status: string
          p_total: number
        }
        Returns: string
      }
      exec_sql: { Args: { sql: string }; Returns: Json }
      extract_phone_from_jid: { Args: { jid: string }; Returns: string }
      find_registered_client_by_atendimento: {
        Args: { p_document?: string; p_name?: string; p_phone?: string }
        Returns: string
      }
      fix_historical_quotes_financial_and_dof: {
        Args: never
        Returns: {
          action: string
          quote_id: string
          result: string
        }[]
      }
      fn_attach_snapshot_to_quote_item: {
        Args: { p_quote_item: string; p_snapshot: Json }
        Returns: undefined
      }
      fn_calculate_dof_allocation_fifo: {
        Args: {
          p_hub_company_id: string
          p_product_id: string
          p_quantity_needed: number
        }
        Returns: {
          allocated_quantity: number
          available_quantity: number
          carga_id: string
          color_tag: string
          dof_lote_id: string
          dof_number: string
          entry_date: string
        }[]
      }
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
      fn_save_price_snapshot: {
        Args: {
          p_price_list: string
          p_product: string
          p_sell_unit: string
          p_snapshot: Json
        }
        Returns: string
      }
      get_access_violations: {
        Args: { days_back?: number }
        Returns: {
          attempt_count: number
          table_accessed: string
          target_company: string
          user_company: string
          user_email: string
          user_name: string
          violation_date: string
        }[]
      }
      get_company_users: {
        Args: { p_company_id: string }
        Returns: {
          email: string
          first_name: string
          last_name: string
          role: string
          status: string
          user_id: string
        }[]
      }
      get_current_user_company_code: { Args: never; Returns: string }
      get_current_user_company_id: { Args: never; Returns: string }
      get_current_user_id: { Args: never; Returns: string }
      get_current_user_role: {
        Args: never
        Returns: Database["public"]["Enums"]["user_role"]
      }
      get_dashboard_metrics: {
        Args: { p_company_id: string; p_user_role?: string }
        Returns: {
          daily_revenue: number
          daily_revenue_change: number
          interactions: number
          interactions_change: number
          monthly_target_progress: number
          orders: number
          orders_change: number
        }[]
      }
      get_hydrated_catalog_items: {
        Args: {
          p_company_id: string
          p_limit?: number
          p_name?: string
          p_offset?: number
          p_sku?: string
        }
        Returns: {
          category_name: string
          description: string
          essence_name: string
          has_stock: boolean
          height: number
          id: string
          length: number
          name: string
          planing_surcharge_percent: number
          sale_price: number
          sku: string
          stock_quantity: number
          total_count: number
          unit: string
          width: number
        }[]
      }
      get_next_sequence_value: {
        Args: { p_company_id: string; p_entity_type: string }
        Returns: string
      }
      get_resource_scope_info: {
        Args: {
          p_effective_scope: Database["public"]["Enums"]["hub_tenant_scope"]
          p_is_global: boolean
          p_scope_set_id: string
        }
        Returns: Json
      }
      get_sequence_settings: {
        Args: { p_company_id: string; p_entity_type: string }
        Returns: {
          current_value: number
          padding: number
          prefix: string
        }[]
      }
      get_user_accessible_companies: {
        Args: never
        Returns: {
          code: string
          id: string
          is_default: boolean
          trade_name: string
        }[]
      }
      get_user_company_info: {
        Args: never
        Returns: {
          company_id: string
          role: Database["public"]["Enums"]["user_role"]
        }[]
      }
      get_user_id_for_client_creation:
        | {
            Args: {
              p_assigned_to?: string
              p_conversation_metadata?: Json
              p_hub_company_id?: string
            }
            Returns: string
          }
        | {
            Args: {
              p_conversation_record: Record<string, unknown>
              p_hub_company_id?: string
            }
            Returns: string
          }
      get_user_role_safe: {
        Args: never
        Returns: Database["public"]["Enums"]["core_user_role"]
      }
      get_user_roles: {
        Args: never
        Returns: {
          role_label: string
          role_value: Database["public"]["Enums"]["user_role"]
        }[]
      }
      has_permission: { Args: { permission_name: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["user_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
      is_admin_user: { Args: never; Returns: boolean }
      is_admin_user_v2: { Args: never; Returns: boolean }
      is_fake_customer_name: {
        Args: { customer_name: string }
        Returns: boolean
      }
      is_financial_manager: { Args: never; Returns: boolean }
      is_manager_user: { Args: never; Returns: boolean }
      log_production_order_action: {
        Args: {
          p_action_description: string
          p_action_details?: Json
          p_action_type: string
          p_production_order_id: string
        }
        Returns: string
      }
      log_supabase_credentials_audit: {
        Args: { p_action: string; p_credential_id: string; p_details?: Json }
        Returns: string
      }
      migrate_company_to_hub: {
        Args: {
          p_hub_unit_id?: string
          p_new_hub_company_id: string
          p_old_company_id: string
        }
        Returns: {
          error_message: string
          rows_updated: number
          success: boolean
          table_name: string
        }[]
      }
      migrate_existing_whatsapp_contacts: {
        Args: { p_batch_size?: number; p_user_id?: string }
        Returns: {
          created_clients: number
          errors_count: number
          linked_conversations: number
          processed_count: number
        }[]
      }
      sync_whatsapp_contact_to_client:
        | {
            Args: { p_contact_id: string; p_user_id?: string }
            Returns: string
          }
        | {
            Args: {
              p_contact_id: string
              p_hub_company_id?: string
              p_user_id?: string
            }
            Returns: string
          }
      update_sequence_settings: {
        Args: {
          p_company_id: string
          p_current_value: number
          p_entity_type: string
          p_padding: number
          p_prefix: string
        }
        Returns: undefined
      }
      user_has_access_to_company: {
        Args: { p_company_id: string }
        Returns: boolean
      }
      user_has_company_access: {
        Args: { p_company_id: string }
        Returns: boolean
      }
      user_has_role: { Args: { required_roles: string[] }; Returns: boolean }
      user_is_admin_or_manager: { Args: never; Returns: boolean }
      validate_company_access: {
        Args: {
          target_company_id: string
          user_company_id: string
          user_role: Database["public"]["Enums"]["user_role"]
        }
        Returns: boolean
      }
      validate_scope_creation: {
        Args: { p_is_global: boolean; p_scope_set_id: string }
        Returns: boolean
      }
      validate_whatsapp_phone: {
        Args: { phone_text: string }
        Returns: boolean
      }
    }
    Enums: {
      contact_status:
        | "prospect"
        | "lead"
        | "qualified"
        | "opportunity"
        | "proposal"
        | "negotiation"
        | "customer"
        | "lost"
        | "inactive"
      core_hub_company_type:
        | "holding"
        | "sister"
        | "subsidiary"
        | "branch"
        | "unit"
        | "other"
      core_hub_inherit_mode: "default" | "inherit" | "override" | "custom"
      core_hub_scope_kind: "group" | "company" | "unit" | "mixed"
      core_hub_status: "active" | "inactive" | "archived"
      core_hub_tenant_scope: "global" | "per_company" | "per_unit" | "hybrid"
      core_user_role: "superadmin" | "admin" | "manager" | "user"
      hub_tenant_scope: "global" | "per_company" | "per_unit" | "hybrid"
      product_processing_type:
        | "madeira_beneficiada"
        | "madeira_serrada"
        | "produto_acabado"
      user_role:
        | "admin_grupo"
        | "diretoria_loja"
        | "diretoria_madereira"
        | "gerente_comercial"
        | "gerente_financeiro"
        | "gerente_rh"
        | "gerente_operacoes"
        | "comercial"
        | "marketing"
        | "estoque"
        | "producao"
        | "logistica"
        | "colaborador"
        | "superadmin"
        | "gerente_geral"
      user_status: "pending" | "approved" | "rejected" | "inactive"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      contact_status: [
        "prospect",
        "lead",
        "qualified",
        "opportunity",
        "proposal",
        "negotiation",
        "customer",
        "lost",
        "inactive",
      ],
      core_hub_company_type: [
        "holding",
        "sister",
        "subsidiary",
        "branch",
        "unit",
        "other",
      ],
      core_hub_inherit_mode: ["default", "inherit", "override", "custom"],
      core_hub_scope_kind: ["group", "company", "unit", "mixed"],
      core_hub_status: ["active", "inactive", "archived"],
      core_hub_tenant_scope: ["global", "per_company", "per_unit", "hybrid"],
      core_user_role: ["superadmin", "admin", "manager", "user"],
      hub_tenant_scope: ["global", "per_company", "per_unit", "hybrid"],
      product_processing_type: [
        "madeira_beneficiada",
        "madeira_serrada",
        "produto_acabado",
      ],
      user_role: [
        "admin_grupo",
        "diretoria_loja",
        "diretoria_madereira",
        "gerente_comercial",
        "gerente_financeiro",
        "gerente_rh",
        "gerente_operacoes",
        "comercial",
        "marketing",
        "estoque",
        "producao",
        "logistica",
        "colaborador",
        "superadmin",
        "gerente_geral",
      ],
      user_status: ["pending", "approved", "rejected", "inactive"],
    },
  },
} as const
