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
      ai_features: {
        Row: {
          created_at: string
          description: string | null
          feature_code: string
          is_active: boolean | null
          module_name: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          feature_code: string
          is_active?: boolean | null
          module_name: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          feature_code?: string
          is_active?: boolean | null
          module_name?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_prompts: {
        Row: {
          created_at: string | null
          feature_code: string
          id: string
          is_active: boolean | null
          model_name: string
          provider_id: string | null
          system_prompt: string
          temperature: number | null
          updated_at: string | null
          user_prompt_template: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          feature_code: string
          id?: string
          is_active?: boolean | null
          model_name: string
          provider_id?: string | null
          system_prompt: string
          temperature?: number | null
          updated_at?: string | null
          user_prompt_template: string
        }
        Update: {
          created_at?: string | null
          feature_code?: string
          id?: string
          is_active?: boolean | null
          model_name?: string
          provider_id?: string | null
          system_prompt?: string
          temperature?: number | null
          updated_at?: string | null
          user_prompt_template?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_prompts_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "ai_providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_ai_prompts_feature_code"
            columns: ["feature_code"]
            isOneToOne: true
            referencedRelation: "ai_features"
            referencedColumns: ["feature_code"]
          },
          {
            foreignKeyName: "fk_ai_prompts_feature_code"
            columns: ["feature_code"]
            isOneToOne: true
            referencedRelation: "vw_ai_features"
            referencedColumns: ["feature_code"]
          },
        ]
      }
      ai_providers: {
        Row: {
          api_key: string | null
          auth_header_format: string
          base_url: string
          code: string
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          api_key?: string | null
          auth_header_format?: string
          base_url: string
          code: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          api_key?: string | null
          auth_header_format?: string
          base_url?: string
          code?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string | null
          created_at: string | null
          hub_company_id: string | null
          id: number
          module: string | null
          new_values: Json | null
          old_values: Json | null
          record_id: string | null
          table_name: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: never
          module?: string | null
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string | null
          table_name?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: never
          module?: string | null
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string | null
          table_name?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_audit_logs_hub_company"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "vw_core_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_audit_logs_hub_company"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "vw_core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      dim_candidatos: {
        Row: {
          ano_eleicao: number | null
          cd_cargo: number | null
          cd_cor_raca: number | null
          cd_det_sit_cand: number | null
          cd_eleicao: number | null
          cd_est_civil: number | null
          cd_genero: number | null
          cd_grau_inst: number | null
          cd_mun_nasc: number | null
          cd_nacionalidade: number | null
          cd_ocupacao: number | null
          cd_sit_cand: number | null
          cd_sit_tot_turno: number | null
          cd_tipo_eleicao: number | null
          ds_cargo: string | null
          ds_comp_coligacao: string | null
          ds_cor_raca: string | null
          ds_det_sit_cand: string | null
          ds_eleicao: string | null
          ds_email: string | null
          ds_est_civil: string | null
          ds_genero: string | null
          ds_grau_inst: string | null
          ds_nacionalidade: string | null
          ds_ocupacao: string | null
          ds_sit_cand: string | null
          ds_sit_tot_turno: string | null
          dt_eleicao: string | null
          dt_geracao: string | null
          dt_nascimento: string | null
          hh_geracao: string | null
          nm_candidato: string | null
          nm_coligacao: string | null
          nm_mun_nasc: string | null
          nm_partido: string | null
          nm_social_cand: string | null
          nm_tipo_eleicao: string | null
          nm_ue: string | null
          nm_urna_candidato: string | null
          nr_candidato: number | null
          nr_cpf_candidato: string | null
          nr_idade_posse: number | null
          nr_partido: number | null
          nr_titulo_cand: string | null
          nr_turno: number | null
          sg_partido: string | null
          sg_ue: string | null
          sg_uf: string | null
          sg_uf_nasc: string | null
          sq_cand_id: number
          sq_candidato: number | null
          sq_coligacao: number | null
          tp_abrangencia: string | null
          tp_agremiacao: string | null
          vr_despesa_max: number | null
        }
        ComputedFields: never
        Insert: {
          ano_eleicao?: number | null
          cd_cargo?: number | null
          cd_cor_raca?: number | null
          cd_det_sit_cand?: number | null
          cd_eleicao?: number | null
          cd_est_civil?: number | null
          cd_genero?: number | null
          cd_grau_inst?: number | null
          cd_mun_nasc?: number | null
          cd_nacionalidade?: number | null
          cd_ocupacao?: number | null
          cd_sit_cand?: number | null
          cd_sit_tot_turno?: number | null
          cd_tipo_eleicao?: number | null
          ds_cargo?: string | null
          ds_comp_coligacao?: string | null
          ds_cor_raca?: string | null
          ds_det_sit_cand?: string | null
          ds_eleicao?: string | null
          ds_email?: string | null
          ds_est_civil?: string | null
          ds_genero?: string | null
          ds_grau_inst?: string | null
          ds_nacionalidade?: string | null
          ds_ocupacao?: string | null
          ds_sit_cand?: string | null
          ds_sit_tot_turno?: string | null
          dt_eleicao?: string | null
          dt_geracao?: string | null
          dt_nascimento?: string | null
          hh_geracao?: string | null
          nm_candidato?: string | null
          nm_coligacao?: string | null
          nm_mun_nasc?: string | null
          nm_partido?: string | null
          nm_social_cand?: string | null
          nm_tipo_eleicao?: string | null
          nm_ue?: string | null
          nm_urna_candidato?: string | null
          nr_candidato?: number | null
          nr_cpf_candidato?: string | null
          nr_idade_posse?: number | null
          nr_partido?: number | null
          nr_titulo_cand?: string | null
          nr_turno?: number | null
          sg_partido?: string | null
          sg_ue?: string | null
          sg_uf?: string | null
          sg_uf_nasc?: string | null
          sq_cand_id?: number
          sq_candidato?: number | null
          sq_coligacao?: number | null
          tp_abrangencia?: string | null
          tp_agremiacao?: string | null
          vr_despesa_max?: number | null
        }
        Update: {
          ano_eleicao?: number | null
          cd_cargo?: number | null
          cd_cor_raca?: number | null
          cd_det_sit_cand?: number | null
          cd_eleicao?: number | null
          cd_est_civil?: number | null
          cd_genero?: number | null
          cd_grau_inst?: number | null
          cd_mun_nasc?: number | null
          cd_nacionalidade?: number | null
          cd_ocupacao?: number | null
          cd_sit_cand?: number | null
          cd_sit_tot_turno?: number | null
          cd_tipo_eleicao?: number | null
          ds_cargo?: string | null
          ds_comp_coligacao?: string | null
          ds_cor_raca?: string | null
          ds_det_sit_cand?: string | null
          ds_eleicao?: string | null
          ds_email?: string | null
          ds_est_civil?: string | null
          ds_genero?: string | null
          ds_grau_inst?: string | null
          ds_nacionalidade?: string | null
          ds_ocupacao?: string | null
          ds_sit_cand?: string | null
          ds_sit_tot_turno?: string | null
          dt_eleicao?: string | null
          dt_geracao?: string | null
          dt_nascimento?: string | null
          hh_geracao?: string | null
          nm_candidato?: string | null
          nm_coligacao?: string | null
          nm_mun_nasc?: string | null
          nm_partido?: string | null
          nm_social_cand?: string | null
          nm_tipo_eleicao?: string | null
          nm_ue?: string | null
          nm_urna_candidato?: string | null
          nr_candidato?: number | null
          nr_cpf_candidato?: string | null
          nr_idade_posse?: number | null
          nr_partido?: number | null
          nr_titulo_cand?: string | null
          nr_turno?: number | null
          sg_partido?: string | null
          sg_ue?: string | null
          sg_uf?: string | null
          sg_uf_nasc?: string | null
          sq_cand_id?: number
          sq_candidato?: number | null
          sq_coligacao?: number | null
          tp_abrangencia?: string | null
          tp_agremiacao?: string | null
          vr_despesa_max?: number | null
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          metadata: NonNullable<Json>
          provider: string
          provider_message_id: string | null
          recipient_email: string
          status: string
          subject: string | null
          template_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          metadata?: NonNullable<Json>
          provider?: string
          provider_message_id?: string | null
          recipient_email: string
          status?: string
          subject?: string | null
          template_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          metadata?: NonNullable<Json>
          provider?: string
          provider_message_id?: string | null
          recipient_email?: string
          status?: string
          subject?: string | null
          template_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      inventory_count_items: {
        Row: {
          counted_quantity: number | null
          cycle_id: string
          expected_quantity: number
          hub_company_id: string
          id: string
          product_id: string
          updated_at: string | null
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          counted_quantity?: number | null
          cycle_id: string
          expected_quantity?: number
          hub_company_id: string
          id?: string
          product_id: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          counted_quantity?: number | null
          cycle_id?: string
          expected_quantity?: number
          hub_company_id?: string
          id?: string
          product_id?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_count_items_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "inventory_cycles"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_cycles: {
        Row: {
          closed_at: string | null
          created_at: string | null
          hub_company_id: string
          id: string
          notes: string | null
          opened_at: string
          opened_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string | null
          hub_company_id: string
          id?: string
          notes?: string | null
          opened_at?: string
          opened_by?: string | null
          status?: string
        }
        Update: {
          closed_at?: string | null
          created_at?: string | null
          hub_company_id?: string
          id?: string
          notes?: string | null
          opened_at?: string
          opened_by?: string | null
          status?: string
        }
        Relationships: []
      }
      legacy_mod_erp_stock_dof_cargas: {
        Row: {
          created_at: string | null
          created_by: string | null
          dof_lote_id: string | null
          entry_date: string | null
          hub_company_id: string
          id: string
          processing_type: string | null
          product_id: string | null
          quantity: number | null
          remaining_quantity: number | null
          total_price: number | null
          unit_price: number | null
          updated_at: string | null
          volume_m3: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          dof_lote_id?: string | null
          entry_date?: string | null
          hub_company_id: string
          id?: string
          processing_type?: string | null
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
          processing_type?: string | null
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
      madeiras_ai_conversations: {
        Row: {
          created_at: string
          hub_company_id: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hub_company_id: string
          id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          hub_company_id?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      madeiras_ai_feedback: {
        Row: {
          created_at: string
          entry_id: string | null
          hub_company_id: string
          id: string
          message_id: string
          question: string
          rating: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entry_id?: string | null
          hub_company_id: string
          id?: string
          message_id: string
          question: string
          rating: string
          user_id: string
        }
        Update: {
          created_at?: string
          entry_id?: string | null
          hub_company_id?: string
          id?: string
          message_id?: string
          question?: string
          rating?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "madeiras_ai_feedback_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "madeiras_ai_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      madeiras_ai_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          entry_id: string | null
          id: string
          role: string
          title: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          entry_id?: string | null
          id?: string
          role: string
          title?: string | null
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          entry_id?: string | null
          id?: string
          role?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "madeiras_ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "madeiras_ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_pdf_templates: {
        Row: {
          category: string | null
          content: NonNullable<Json>
          created_at: string
          created_by: string | null
          description: string | null
          hub_company_id: string
          id: string
          is_active: boolean
          is_default: boolean
          name: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          content?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          description?: string | null
          hub_company_id: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          name: string
          type?: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          content?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          description?: string | null
          hub_company_id?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          name?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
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
        ComputedFields: never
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
        ComputedFields: never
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
        Relationships: []
      }
      mod_erp_stock_dof_pieces: {
        Row: {
          created_at: string
          created_by: string | null
          dof_lote_id: string
          hub_company_id: string
          id: string
          length: number
          notes: string | null
          product_id: string | null
          quantity: number
          thickness_cm: number | null
          updated_at: string
          volume_m3: number
          width_cm: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          dof_lote_id: string
          hub_company_id: string
          id?: string
          length: number
          notes?: string | null
          product_id?: string | null
          quantity: number
          thickness_cm?: number | null
          updated_at?: string
          volume_m3: number
          width_cm?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dof_lote_id?: string
          hub_company_id?: string
          id?: string
          length?: number
          notes?: string | null
          product_id?: string | null
          quantity?: number
          thickness_cm?: number | null
          updated_at?: string
          volume_m3?: number
          width_cm?: number | null
        }
        Relationships: []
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
        ComputedFields: never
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
            referencedRelation: "legacy_mod_erp_stock_dof_cargas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_saidas_dof_carga_id_fkey"
            columns: ["dof_carga_id"]
            isOneToOne: false
            referencedRelation: "mod_erp_stock_dof_cargas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_saidas_dof_carga_id_fkey"
            columns: ["dof_carga_id"]
            isOneToOne: false
            referencedRelation: "vw_mod_stock_dof_cargas"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_gestao_atas_reuniao: {
        Row: {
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
        ComputedFields: never
        Insert: {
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
        ComputedFields: never
        Insert: {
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
        ComputedFields: never
        Insert: {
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
      mod_stock_field_settings: {
        Row: {
          created_at: string | null
          hub_company_id: string
          id: string
          settings: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hub_company_id: string
          id?: string
          settings?: Json | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string
          id?: string
          settings?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_stock_field_settings_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: true
            referencedRelation: "vw_core_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_stock_field_settings_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: true
            referencedRelation: "vw_core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_posts: {
        Row: {
          campaign_id: string | null
          content: string
          created_at: string
          hub_company_id: string
          id: string
          media_urls: Json | null
          platform: string
          post_type: string
          published_at: string | null
          scheduled_date: string
          scheduled_time: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id?: string | null
          content: string
          created_at?: string
          hub_company_id: string
          id?: string
          media_urls?: Json | null
          platform: string
          post_type: string
          published_at?: string | null
          scheduled_date: string
          scheduled_time: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          campaign_id?: string | null
          content?: string
          created_at?: string
          hub_company_id?: string
          id?: string
          media_urls?: Json | null
          platform?: string
          post_type?: string
          published_at?: string | null
          scheduled_date?: string
          scheduled_time?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      company_settings: {
        Row: {
          category: string | null
          company_id: string | null
          created_at: string | null
          description: string | null
          hub_company_id: string | null
          id: string | null
          is_public: boolean | null
          key: string | null
          updated_at: string | null
          value: Json | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          company_id?: string | null
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_public?: boolean | null
          key?: string | null
          updated_at?: string | null
          value?: Json | null
        }
        Update: {
          category?: string | null
          company_id?: string | null
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_public?: boolean | null
          key?: string | null
          updated_at?: string | null
          value?: Json | null
        }
        Relationships: []
      }
      mod_comercial_vendas_quotation_settings: {
        Row: {
          created_at: string | null
          default_delivery_days: number | null
          default_validity_days: number | null
          enable_custom_items: boolean | null
          hub_company_id: string | null
          id: string | null
          include_customer_in_payload: boolean | null
          include_items_in_payload: boolean | null
          include_quote_details_in_payload: boolean | null
          n8n_gen_draft_preview: boolean | null
          n8n_gen_final_quote: boolean | null
          n8n_gen_list_actions: boolean | null
          n8n_webhook_url: string | null
          payload_fields_config: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          default_delivery_days?: number | null
          default_validity_days?: number | null
          enable_custom_items?: boolean | null
          hub_company_id?: string | null
          id?: string | null
          include_customer_in_payload?: boolean | null
          include_items_in_payload?: boolean | null
          include_quote_details_in_payload?: boolean | null
          n8n_gen_draft_preview?: boolean | null
          n8n_gen_final_quote?: boolean | null
          n8n_gen_list_actions?: boolean | null
          n8n_webhook_url?: string | null
          payload_fields_config?: Json | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          default_delivery_days?: number | null
          default_validity_days?: number | null
          enable_custom_items?: boolean | null
          hub_company_id?: string | null
          id?: string | null
          include_customer_in_payload?: boolean | null
          include_items_in_payload?: boolean | null
          include_quote_details_in_payload?: boolean | null
          n8n_gen_draft_preview?: boolean | null
          n8n_gen_final_quote?: boolean | null
          n8n_gen_list_actions?: boolean | null
          n8n_webhook_url?: string | null
          payload_fields_config?: Json | null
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
          hub_company_id: string | null
          id: string | null
          processing_type: string | null
          product_id: string | null
          quantity: number | null
          remaining_quantity: number | null
          total_price: number | null
          unit_price: number | null
          updated_at: string | null
          volume_m3: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          dof_lote_id?: string | null
          entry_date?: string | null
          hub_company_id?: string | null
          id?: string | null
          processing_type?: string | null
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
          processing_type?: string | null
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
      user_roles: {
        Row: {
          created_at: string | null
          id: string | null
          role: Database["public"]["Enums"]["user_role"] | null
          role_name: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          role?: Database["public"]["Enums"]["user_role"] | null
          role_name?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          role?: Database["public"]["Enums"]["user_role"] | null
          role_name?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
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
        ComputedFields: never
        Relationships: []
      }
      vw_ai_features: {
        Row: {
          created_at: string | null
          description: string | null
          feature_code: string | null
          is_active: boolean | null
          module_name: string | null
          name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          feature_code?: string | null
          is_active?: boolean | null
          module_name?: string | null
          name?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          feature_code?: string | null
          is_active?: boolean | null
          module_name?: string | null
          name?: string | null
        }
        Relationships: []
      }
      vw_ai_prompts: {
        Row: {
          api_key: string | null
          auth_header_format: string | null
          base_url: string | null
          feature_code: string | null
          model_name: string | null
          prompt_id: string | null
          prompt_is_active: boolean | null
          provider_code: string | null
          provider_is_active: boolean | null
          provider_name: string | null
          system_prompt: string | null
          temperature: number | null
          user_prompt_template: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "fk_ai_prompts_feature_code"
            columns: ["feature_code"]
            isOneToOne: true
            referencedRelation: "ai_features"
            referencedColumns: ["feature_code"]
          },
          {
            foreignKeyName: "fk_ai_prompts_feature_code"
            columns: ["feature_code"]
            isOneToOne: true
            referencedRelation: "vw_ai_features"
            referencedColumns: ["feature_code"]
          },
        ]
      }
      vw_core_access_levels: {
        Row: {
          created_at: string | null
          description: string | null
          id: string | null
          name: string | null
          permissions: Json | null
        }
        ComputedFields: never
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
      vw_core_audit_logs: {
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
        ComputedFields: never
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
      vw_core_cms_pages: {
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
        ComputedFields: never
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
      vw_core_companies: {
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
        ComputedFields: never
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
        ComputedFields: never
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
      vw_core_company_types: {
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
        ComputedFields: never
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
      vw_core_hub_companies: {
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
        ComputedFields: never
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
      vw_core_hub_company_types: {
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
        ComputedFields: never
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
      vw_core_hub_design_components: {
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
        ComputedFields: never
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
      vw_core_hub_design_presets: {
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
        ComputedFields: never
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
      vw_core_hub_design_system_settings: {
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
        ComputedFields: never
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
      vw_core_hub_design_themes: {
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
        ComputedFields: never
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
      vw_core_hub_design_tokens: {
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
        ComputedFields: never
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
      vw_core_hub_module_resource_scopes: {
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
        ComputedFields: never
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
      vw_core_hub_org_groups: {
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
        ComputedFields: never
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
      vw_core_hub_scope_sets: {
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
        ComputedFields: never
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
      vw_core_hub_user_theme_preferences: {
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
        ComputedFields: never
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
      vw_core_module_access_rules: {
        Row: {
          access_level: string | null
          created_at: string | null
          id: string | null
          module_id: string | null
          permissions: Json | null
          updated_at: string | null
        }
        ComputedFields: never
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
      vw_core_module_permissions: {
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
        ComputedFields: never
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
      vw_core_module_tenant_configs: {
        Row: {
          config: Json | null
          hub_company_id: string | null
          id: string | null
          module_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          config?: Json | null
          hub_company_id?: string | null
          id?: string | null
          module_id?: string | null
          updated_at?: string | null
        }
        Update: {
          config?: Json | null
          hub_company_id?: string | null
          id?: string | null
          module_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_core_modules: {
        Row: {
          code: string | null
          created_at: string | null
          description: string | null
          id: string | null
          is_active: boolean | null
          name: string | null
        }
        ComputedFields: never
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
      vw_core_n8n_webhook_payload_configs: {
        Row: {
          action_type: string | null
          created_at: string | null
          description: string | null
          id: string | null
          is_active: boolean | null
          payload_template: Json | null
          updated_at: string | null
        }
        ComputedFields: never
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
      vw_core_notifications: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          is_read: boolean | null
          message: string | null
          related_id: string | null
          related_table: string | null
          title: string | null
          type: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_read?: boolean | null
          message?: string | null
          related_id?: string | null
          related_table?: string | null
          title?: string | null
          type?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_read?: boolean | null
          message?: string | null
          related_id?: string | null
          related_table?: string | null
          title?: string | null
          type?: string | null
          user_id?: string | null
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
          hub_company_id: string | null
          is_active: boolean | null
          last_name: string | null
          must_change_password: boolean | null
          profile_type: string | null
          rejection_reason: string | null
          role: Database["public"]["Enums"]["core_user_role"] | null
          role_id: string | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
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
          hub_company_id?: string | null
          is_active?: boolean | null
          last_name?: string | null
          must_change_password?: boolean | null
          profile_type?: string | null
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
          hub_company_id?: string | null
          is_active?: boolean | null
          last_name?: string | null
          must_change_password?: boolean | null
          profile_type?: string | null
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
          created_at: string | null
          description: string | null
          hub_company_id: string | null
          id: string | null
          is_public: boolean | null
          key: string | null
          updated_at: string | null
          value: Json | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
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
          hub_company_id?: string | null
          id?: string | null
          is_public?: boolean | null
          key?: string | null
          updated_at?: string | null
          value?: Json | null
        }
        Relationships: []
      }
      vw_core_supabase_credentials: {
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
        ComputedFields: never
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
      vw_core_supabase_credentials_audit: {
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
        ComputedFields: never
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
      vw_core_units: {
        Row: {
          code: string | null
          comments: string | null
          created_at: string | null
          dimension_schema_id: string | null
          id: string | null
          label: string | null
          name: string | null
          sort_order: number | null
          type: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          comments?: string | null
          created_at?: string | null
          dimension_schema_id?: string | null
          id?: string | null
          label?: string | null
          name?: string | null
          sort_order?: number | null
          type?: never
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          comments?: string | null
          created_at?: string | null
          dimension_schema_id?: string | null
          id?: string | null
          label?: string | null
          name?: string | null
          sort_order?: number | null
          type?: never
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_core_user_companies: {
        Row: {
          company_id: string | null
          created_at: string | null
          id: string | null
          is_default: boolean | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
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
        ComputedFields: never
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
      vw_core_visual_builder_presets: {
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
        ComputedFields: never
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
      vw_group_entries: {
        Row: {
          amount: number | null
          created_at: string | null
          created_by: string | null
          description: string | null
          entry_date: string | null
          hub_company_id: string | null
          id: string | null
          source: string | null
          source_ref: string | null
          updated_at: string | null
          year_month: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          entry_date?: string | null
          hub_company_id?: string | null
          id?: string | null
          source?: never
          source_ref?: string | null
          updated_at?: string | null
          year_month?: string | null
        }
        Update: {
          amount?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          entry_date?: string | null
          hub_company_id?: string | null
          id?: string | null
          source?: never
          source_ref?: string | null
          updated_at?: string | null
          year_month?: string | null
        }
        Relationships: []
      }
      vw_group_missions: {
        Row: {
          created_at: string | null
          id: string | null
          target_madeiras: number | null
          target_moveis: number | null
          target_total: number | null
          updated_at: string | null
          year_month: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          target_madeiras?: number | null
          target_moveis?: number | null
          target_total?: number | null
          updated_at?: string | null
          year_month?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          target_madeiras?: number | null
          target_moveis?: number | null
          target_total?: number | null
          updated_at?: string | null
          year_month?: string | null
        }
        Relationships: []
      }
      vw_mod_attendance_conversation_logs: {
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
        ComputedFields: never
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
        ComputedFields: never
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
          conversation_id: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          email: string | null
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
          notes: string | null
          priority: string | null
          source: string | null
          status: string | null
          tags: string[] | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          budget_range?: string | null
          client_id?: string | null
          conversation_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          email?: string | null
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
          notes?: string | null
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
          conversation_id?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          email?: string | null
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
          notes?: string | null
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
        ComputedFields: never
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
      vw_mod_comercial_atendimento_chat_conversations_messages: {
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
        ComputedFields: never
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
      vw_mod_comercial_atendimento_client_profiles: {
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
        ComputedFields: never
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
      vw_mod_comercial_atendimento_clients: {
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
        ComputedFields: never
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
      vw_mod_comercial_atendimento_conversation_channels: {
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
        ComputedFields: never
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
      vw_mod_comercial_atendimento_conversation_logs: {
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
        ComputedFields: never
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
      vw_mod_comercial_atendimento_conversation_participants: {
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
        ComputedFields: never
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
      vw_mod_comercial_atendimento_whatsapp_contacts: {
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
        ComputedFields: never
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
      vw_mod_comercial_atendimento_whatsapp_contacts_history: {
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
        ComputedFields: never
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
      vw_mod_comercial_atendimento_whatsapp_import_logs: {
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
        ComputedFields: never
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
      vw_mod_comercial_atendimento_whatsapp_import_settings: {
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
        ComputedFields: never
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
      vw_mod_comercial_atendimento_whatsapp_instances: {
        Row: {
          created_at: string | null
          created_by: string | null
          effective_scope: string | null
          hub_company_id: string | null
          id: string | null
          import_source: string | null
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
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          effective_scope?: string | null
          hub_company_id?: string | null
          id?: string | null
          import_source?: string | null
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
          effective_scope?: string | null
          hub_company_id?: string | null
          id?: string | null
          import_source?: string | null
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
      vw_mod_comercial_atendimento_whatsapp_integrations: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_comercial_atendimento_whatsapp_metrics: {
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
        ComputedFields: never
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
      vw_mod_comercial_atendimento_whatsapp_n8n_logs: {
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
        ComputedFields: never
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
      vw_mod_comercial_atendimento_whatsapp_seller_assignments: {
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
        ComputedFields: never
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
      vw_mod_comercial_crm_activity_log: {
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
        ComputedFields: never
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
      vw_mod_comercial_crm_activity_sequences: {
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
        ComputedFields: never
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
      vw_mod_comercial_crm_companies: {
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
        ComputedFields: never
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
      vw_mod_comercial_crm_dados_proposta_cliente: {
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
        ComputedFields: never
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
      vw_mod_comercial_crm_funnel_stages: {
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
        ComputedFields: never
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
      vw_mod_comercial_crm_funnels: {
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
        ComputedFields: never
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
      vw_mod_comercial_crm_import_stage_mapping: {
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
        ComputedFields: never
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
      vw_mod_comercial_crm_scheduled_contacts: {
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
        ComputedFields: never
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
      vw_mod_comercial_crm_sequence_steps: {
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
        ComputedFields: never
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
      vw_mod_comercial_crm_tasks: {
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
        ComputedFields: never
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
      vw_mod_comercial_disparo_campaign_dispatches_history: {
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
        ComputedFields: never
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
      vw_mod_comercial_disparo_mass_campaigns: {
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
        ComputedFields: never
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
      vw_mod_comercial_orcamentos_itens: {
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
        ComputedFields: never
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
      vw_mod_comercial_pdf_templates: {
        Row: {
          category: string | null
          content: Json | null
          created_at: string | null
          created_by: string | null
          description: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          is_default: boolean | null
          name: string | null
          type: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          content?: Json | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_default?: boolean | null
          name?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          content?: Json | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_default?: boolean | null
          name?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_comercial_proposal_items: {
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
        ComputedFields: never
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
      vw_mod_comercial_proposals: {
        Row: {
          amount_discount: number | null
          amount_net: number | null
          amount_total: number | null
          converted_at: string | null
          created_at: string | null
          customer_id: string | null
          deal_id: string | null
          delivery_forecast: string | null
          hub_company_id: string | null
          id: string | null
          lead_id: string | null
          notes: string | null
          order_number: string | null
          payment_method_id: string | null
          payment_terms: string | null
          quote_number: string | null
          quote_type: string | null
          sale_date: string | null
          salesperson_end_user_id: string | null
          status: string | null
          updated_at: string | null
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          amount_discount?: number | null
          amount_net?: number | null
          amount_total?: number | null
          converted_at?: string | null
          created_at?: string | null
          customer_id?: string | null
          deal_id?: string | null
          delivery_forecast?: string | null
          hub_company_id?: string | null
          id?: string | null
          lead_id?: string | null
          notes?: string | null
          order_number?: string | null
          payment_method_id?: string | null
          payment_terms?: string | null
          quote_number?: string | null
          quote_type?: string | null
          sale_date?: string | null
          salesperson_end_user_id?: string | null
          status?: string | null
          updated_at?: string | null
          valid_until?: string | null
        }
        Update: {
          amount_discount?: number | null
          amount_net?: number | null
          amount_total?: number | null
          converted_at?: string | null
          created_at?: string | null
          customer_id?: string | null
          deal_id?: string | null
          delivery_forecast?: string | null
          hub_company_id?: string | null
          id?: string | null
          lead_id?: string | null
          notes?: string | null
          order_number?: string | null
          payment_method_id?: string | null
          payment_terms?: string | null
          quote_number?: string | null
          quote_type?: string | null
          sale_date?: string | null
          salesperson_end_user_id?: string | null
          status?: string | null
          updated_at?: string | null
          valid_until?: string | null
        }
        Relationships: []
      }
      vw_mod_comercial_vendas_imported_leads: {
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
        ComputedFields: never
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
      vw_mod_comercial_vendas_sales_goals: {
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
        ComputedFields: never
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
      vw_mod_comercial_vendas_tags: {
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
        ComputedFields: never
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
          full_address: string | null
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
        ComputedFields: never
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
          full_address?: string | null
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
          full_address?: string | null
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
        ComputedFields: never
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
      vw_mod_crm_funnels: {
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
        ComputedFields: never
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
        ComputedFields: never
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
      vw_mod_crm_lead_sources: {
        Row: {
          code: string | null
          created_at: string | null
          id: string | null
          is_active: boolean | null
          name: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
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
          related_pj_id: string | null
          source: string | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          company_name?: string | null
          created_at?: string | null
          email?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
          phone?: string | null
          related_pj_id?: string | null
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
          related_pj_id?: string | null
          source?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      vw_mod_crm_orcamentos_itens: {
        Row: {
          calc_snapshot: Json | null
          created_at: string | null
          description: string | null
          dof_lote_id: string | null
          id: string | null
          product_id: string | null
          product_name: string | null
          product_sku: string | null
          quantity: number | null
          quote_id: string | null
          total_price: number | null
          unit: string | null
          unit_price: number | null
        }
        ComputedFields: never
        Insert: {
          calc_snapshot?: Json | null
          created_at?: string | null
          description?: string | null
          dof_lote_id?: string | null
          id?: string | null
          product_id?: string | null
          product_name?: string | null
          product_sku?: string | null
          quantity?: number | null
          quote_id?: string | null
          total_price?: number | null
          unit?: string | null
          unit_price?: number | null
        }
        Update: {
          calc_snapshot?: Json | null
          created_at?: string | null
          description?: string | null
          dof_lote_id?: string | null
          id?: string | null
          product_id?: string | null
          product_name?: string | null
          product_sku?: string | null
          quantity?: number | null
          quote_id?: string | null
          total_price?: number | null
          unit?: string | null
          unit_price?: number | null
        }
        Relationships: []
      }
      vw_mod_crm_order_items: {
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
        ComputedFields: never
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
      vw_mod_crm_price_list_items: {
        Row: {
          calc_snapshot: Json | null
          created_at: string | null
          id: string | null
          price_list_id: string | null
          product_id: string | null
          sell_unit: string | null
          suggested_price: number | null
          target_margin_percent: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          calc_snapshot?: Json | null
          created_at?: string | null
          id?: string | null
          price_list_id?: string | null
          product_id?: string | null
          sell_unit?: string | null
          suggested_price?: number | null
          target_margin_percent?: number | null
          updated_at?: string | null
        }
        Update: {
          calc_snapshot?: Json | null
          created_at?: string | null
          id?: string | null
          price_list_id?: string | null
          product_id?: string | null
          sell_unit?: string | null
          suggested_price?: number | null
          target_margin_percent?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_crm_priorities: {
        Row: {
          code: string | null
          color: string | null
          created_at: string | null
          id: string | null
          is_active: boolean | null
          label: string | null
          sla_hours: number | null
          sort_order: number | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          color?: string | null
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          label?: string | null
          sla_hours?: number | null
          sort_order?: number | null
        }
        Update: {
          code?: string | null
          color?: string | null
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          label?: string | null
          sla_hours?: number | null
          sort_order?: number | null
        }
        Relationships: []
      }
      vw_mod_crm_proposals: {
        Row: {
          amount_discount: number | null
          amount_net: number | null
          amount_total: number | null
          converted_at: string | null
          created_at: string | null
          customer_id: string | null
          deal_id: string | null
          delivery_forecast: string | null
          hub_company_id: string | null
          id: string | null
          lead_id: string | null
          notes: string | null
          order_number: string | null
          payment_method_id: string | null
          payment_terms: string | null
          quote_number: string | null
          quote_type: string | null
          sale_date: string | null
          salesperson_end_user_id: string | null
          status: string | null
          total: number | null
          updated_at: string | null
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          amount_discount?: number | null
          amount_net?: number | null
          amount_total?: number | null
          converted_at?: string | null
          created_at?: string | null
          customer_id?: string | null
          deal_id?: string | null
          delivery_forecast?: string | null
          hub_company_id?: string | null
          id?: string | null
          lead_id?: string | null
          notes?: string | null
          order_number?: string | null
          payment_method_id?: string | null
          payment_terms?: string | null
          quote_number?: string | null
          quote_type?: string | null
          sale_date?: string | null
          salesperson_end_user_id?: string | null
          status?: string | null
          total?: number | null
          updated_at?: string | null
          valid_until?: string | null
        }
        Update: {
          amount_discount?: number | null
          amount_net?: number | null
          amount_total?: number | null
          converted_at?: string | null
          created_at?: string | null
          customer_id?: string | null
          deal_id?: string | null
          delivery_forecast?: string | null
          hub_company_id?: string | null
          id?: string | null
          lead_id?: string | null
          notes?: string | null
          order_number?: string | null
          payment_method_id?: string | null
          payment_terms?: string | null
          quote_number?: string | null
          quote_type?: string | null
          sale_date?: string | null
          salesperson_end_user_id?: string | null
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
          dof_lote_id: string | null
          id: string | null
          product_code: string | null
          product_id: string | null
          product_name: string | null
          quantity: number | null
          quote_id: string | null
          total_price: number | null
          unit: string | null
          unit_price: number | null
        }
        ComputedFields: never
        Insert: {
          calc_snapshot?: Json | null
          created_at?: string | null
          description?: string | null
          dof_lote_id?: string | null
          id?: string | null
          product_code?: string | null
          product_id?: string | null
          product_name?: string | null
          quantity?: number | null
          quote_id?: string | null
          total_price?: number | null
          unit?: string | null
          unit_price?: number | null
        }
        Update: {
          calc_snapshot?: Json | null
          created_at?: string | null
          description?: string | null
          dof_lote_id?: string | null
          id?: string | null
          product_code?: string | null
          product_id?: string | null
          product_name?: string | null
          quantity?: number | null
          quote_id?: string | null
          total_price?: number | null
          unit?: string | null
          unit_price?: number | null
        }
        Relationships: []
      }
      vw_mod_crm_quotes: {
        Row: {
          amount_discount: number | null
          amount_net: number | null
          amount_total: number | null
          converted_at: string | null
          created_at: string | null
          customer_id: string | null
          deal_id: string | null
          delivery_forecast: string | null
          hub_company_id: string | null
          id: string | null
          lead_id: string | null
          notes: string | null
          order_number: string | null
          payment_method_id: string | null
          payment_terms: string | null
          quote_number: string | null
          quote_type: string | null
          sale_date: string | null
          salesperson_end_user_id: string | null
          status: string | null
          total: number | null
          updated_at: string | null
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          amount_discount?: number | null
          amount_net?: number | null
          amount_total?: number | null
          converted_at?: string | null
          created_at?: string | null
          customer_id?: string | null
          deal_id?: string | null
          delivery_forecast?: string | null
          hub_company_id?: string | null
          id?: string | null
          lead_id?: string | null
          notes?: string | null
          order_number?: string | null
          payment_method_id?: string | null
          payment_terms?: string | null
          quote_number?: string | null
          quote_type?: string | null
          sale_date?: string | null
          salesperson_end_user_id?: string | null
          status?: string | null
          total?: number | null
          updated_at?: string | null
          valid_until?: string | null
        }
        Update: {
          amount_discount?: number | null
          amount_net?: number | null
          amount_total?: number | null
          converted_at?: string | null
          created_at?: string | null
          customer_id?: string | null
          deal_id?: string | null
          delivery_forecast?: string | null
          hub_company_id?: string | null
          id?: string | null
          lead_id?: string | null
          notes?: string | null
          order_number?: string | null
          payment_method_id?: string | null
          payment_terms?: string | null
          quote_number?: string | null
          quote_type?: string | null
          sale_date?: string | null
          salesperson_end_user_id?: string | null
          status?: string | null
          total?: number | null
          updated_at?: string | null
          valid_until?: string | null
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
        ComputedFields: never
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
      vw_mod_estoque_produto_comprimento: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          length: number | null
          product_id: string | null
          quantity: number | null
          updated_at: string | null
        }
        ComputedFields: never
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
      vw_mod_finance_account_types: {
        Row: {
          code: string | null
          created_at: string | null
          id: string | null
          is_active: boolean | null
          label: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          label?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          label?: string | null
        }
        Relationships: []
      }
      vw_mod_finance_bank_accounts: {
        Row: {
          account_number: string | null
          account_type: string | null
          agency: string | null
          bank_code: string | null
          bank_name: string | null
          created_at: string | null
          current_balance: number | null
          hub_company_id: string | null
          id: string | null
          initial_balance: number | null
          is_active: boolean | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_number?: string | null
          account_type?: string | null
          agency?: string | null
          bank_code?: string | null
          bank_name?: string | null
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
      vw_mod_finance_card_brands: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          name: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_finance_chart_categories: {
        Row: {
          account_type: string | null
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          name: string | null
        }
        ComputedFields: never
        Insert: {
          account_type?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
        }
        Update: {
          account_type?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
        }
        Relationships: []
      }
      vw_mod_finance_chart_of_accounts: {
        Row: {
          cashflow_group: string | null
          category_id: string | null
          code: string | null
          created_at: string | null
          description: string | null
          dre_group: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          is_shared: boolean | null
          name: string | null
          parent_id: string | null
          subcategory_id: string | null
          type: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          cashflow_group?: string | null
          category_id?: string | null
          code?: string | null
          created_at?: string | null
          description?: string | null
          dre_group?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_shared?: boolean | null
          name?: string | null
          parent_id?: string | null
          subcategory_id?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Update: {
          cashflow_group?: string | null
          category_id?: string | null
          code?: string | null
          created_at?: string | null
          description?: string | null
          dre_group?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_shared?: boolean | null
          name?: string | null
          parent_id?: string | null
          subcategory_id?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_finance_chart_subcategories: {
        Row: {
          category_id: string | null
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          name: string | null
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
        }
        Update: {
          category_id?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
        }
        Relationships: []
      }
      vw_mod_finance_cost_centers: {
        Row: {
          code: string | null
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          name: string | null
          parent_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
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
      vw_mod_finance_cost_profiles: {
        Row: {
          card_fee_percent: number | null
          channel: string | null
          commission_percent: number | null
          created_at: string | null
          freight_cost: number | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          logistics_out_cost: number | null
          loss_percent: number | null
          marketplace_fee_percent: number | null
          product_id: string | null
          purchase_cost: number | null
          purchase_unit: string | null
          tax_out_percent: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          card_fee_percent?: number | null
          channel?: string | null
          commission_percent?: number | null
          created_at?: string | null
          freight_cost?: number | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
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
          channel?: string | null
          commission_percent?: number | null
          created_at?: string | null
          freight_cost?: number | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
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
      vw_mod_finance_installment_payments: {
        Row: {
          account_number: string | null
          amount: number | null
          bank_account_id: string | null
          bank_name: string | null
          cash_entry_id: string | null
          created_at: string | null
          created_by: string | null
          crm_quote_id: string | null
          customer_name: string | null
          hub_company_id: string | null
          id: string | null
          installment_amount: number | null
          installment_id: string | null
          installment_number: number | null
          notes: string | null
          paid_at: string | null
          payment_method_id: string | null
          payment_method_name: string | null
          quote_number: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_mod_finance_installments: {
        Row: {
          amount: number | null
          balance_amount: number | null
          bank_account: string | null
          created_at: string | null
          crm_quote_id: string | null
          customer_id: string | null
          customer_name: string | null
          due_date: string | null
          fee_amount: number | null
          hub_company_id: string | null
          id: string | null
          installment_number: number | null
          mod_quote_id: string | null
          net_received_amount: number | null
          notes: string | null
          payment_method: string | null
          payment_method_id: string | null
          production_order_id: string | null
          quote_id: string | null
          quote_number: string | null
          received_amount: number | null
          received_date: string | null
          source_ref: string | null
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_mod_finance_monthly_targets: {
        Row: {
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
        ComputedFields: never
        Insert: {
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
      vw_mod_finance_moveis_reconciliation: {
        Row: {
          cash_entry_id: string | null
          duplicated_amount: number | null
          duplicated_entries: number | null
          entry_amount: number | null
          entry_date: string | null
          entry_status: string | null
          hub_company_id: string | null
          installments_count: number | null
          installments_total: number | null
          quote_amount: number | null
          quote_id: string | null
          quote_number: string | null
          quote_status: string | null
          received_total: number | null
          reconciliation_status: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_mod_finance_payment_configurations: {
        Row: {
          anticipation_rate: number | null
          card_brand_id: string | null
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          interest_allocation: string | null
          interest_rate: number | null
          is_active: boolean | null
          payment_method_id: string | null
          payment_rule_id: string | null
        }
        ComputedFields: never
        Insert: {
          anticipation_rate?: number | null
          card_brand_id?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          interest_allocation?: string | null
          interest_rate?: number | null
          is_active?: boolean | null
          payment_method_id?: string | null
          payment_rule_id?: string | null
        }
        Update: {
          anticipation_rate?: number | null
          card_brand_id?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          interest_allocation?: string | null
          interest_rate?: number | null
          is_active?: boolean | null
          payment_method_id?: string | null
          payment_rule_id?: string | null
        }
        Relationships: []
      }
      vw_mod_finance_payment_methods: {
        Row: {
          code: string | null
          created_at: string | null
          description: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          name: string | null
          requires_bank_account: boolean | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          requires_bank_account?: boolean | null
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          requires_bank_account?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_finance_payment_rules: {
        Row: {
          code: string | null
          created_at: string | null
          days_interval: number | null
          description: string | null
          display_name: string | null
          hub_company_id: string | null
          id: string | null
          installments: number | null
          interest_rate: number | null
          is_active: boolean | null
          name: string | null
          observation: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string | null
          days_interval?: number | null
          description?: string | null
          display_name?: string | null
          hub_company_id?: string | null
          id?: string | null
          installments?: number | null
          interest_rate?: number | null
          is_active?: boolean | null
          name?: string | null
          observation?: string | null
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string | null
          days_interval?: number | null
          description?: string | null
          display_name?: string | null
          hub_company_id?: string | null
          id?: string | null
          installments?: number | null
          interest_rate?: number | null
          is_active?: boolean | null
          name?: string | null
          observation?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_finance_payment_terms: {
        Row: {
          created_at: string | null
          description: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          name: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          updated_at?: string | null
        }
        Update: {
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
      vw_mod_finance_price_list_items: {
        Row: {
          calc_snapshot: Json | null
          created_at: string | null
          id: string | null
          price_list_id: string | null
          product_id: string | null
          sell_unit: string | null
          suggested_price: number | null
          target_margin_percent: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          calc_snapshot?: Json | null
          created_at?: string | null
          id?: string | null
          price_list_id?: string | null
          product_id?: string | null
          sell_unit?: string | null
          suggested_price?: number | null
          target_margin_percent?: number | null
          updated_at?: string | null
        }
        Update: {
          calc_snapshot?: Json | null
          created_at?: string | null
          id?: string | null
          price_list_id?: string | null
          product_id?: string | null
          sell_unit?: string | null
          suggested_price?: number | null
          target_margin_percent?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_finance_price_lists: {
        Row: {
          channel: string | null
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          min_mc_percent: number | null
          name: string | null
          rounding_rule: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          channel?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          min_mc_percent?: number | null
          name?: string | null
          rounding_rule?: string | null
          updated_at?: string | null
        }
        Update: {
          channel?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          min_mc_percent?: number | null
          name?: string | null
          rounding_rule?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_finance_sales: {
        Row: {
          amount: number | null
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
        ComputedFields: never
        Insert: {
          amount?: number | null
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
      vw_mod_finance_transaction_statuses: {
        Row: {
          code: string | null
          color: string | null
          created_at: string | null
          id: string | null
          is_active: boolean | null
          is_final: boolean | null
          label: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          color?: string | null
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          is_final?: boolean | null
          label?: string | null
        }
        Update: {
          code?: string | null
          color?: string | null
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          is_final?: boolean | null
          label?: string | null
        }
        Relationships: []
      }
      vw_mod_finance_transactions: {
        Row: {
          account: string | null
          amount: number | null
          bank_account_id: string | null
          bank_account_name: string | null
          cashflow_group: string | null
          category_hub_company_id: string | null
          chart_account_code: string | null
          chart_account_id: string | null
          chart_account_name: string | null
          chart_account_type: string | null
          cost_center_id: string | null
          cost_center_name: string | null
          created_at: string | null
          customer_supplier_id: string | null
          date: string | null
          description: string | null
          document_number: string | null
          dre_group: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          is_shared: boolean | null
          payment_date: string | null
          payment_method_id: string | null
          payment_method_name: string | null
          recurrence_end_date: string | null
          recurrence_type: string | null
          source_ref: string | null
          status: string | null
          type: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          account?: string | null
          amount?: number | null
          bank_account_id?: string | null
          bank_account_name?: string | null
          cashflow_group?: string | null
          category_hub_company_id?: string | null
          chart_account_code?: string | null
          chart_account_id?: string | null
          chart_account_name?: string | null
          chart_account_type?: string | null
          cost_center_id?: string | null
          cost_center_name?: string | null
          created_at?: string | null
          customer_supplier_id?: string | null
          date?: string | null
          description?: string | null
          document_number?: string | null
          dre_group?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          is_shared?: boolean | null
          payment_date?: string | null
          payment_method_id?: string | null
          payment_method_name?: string | null
          recurrence_end_date?: string | null
          recurrence_type?: string | null
          source_ref?: string | null
          status?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Update: {
          account?: string | null
          amount?: number | null
          bank_account_id?: string | null
          bank_account_name?: string | null
          cashflow_group?: string | null
          category_hub_company_id?: string | null
          chart_account_code?: string | null
          chart_account_id?: string | null
          chart_account_name?: string | null
          chart_account_type?: string | null
          cost_center_id?: string | null
          cost_center_name?: string | null
          created_at?: string | null
          customer_supplier_id?: string | null
          date?: string | null
          description?: string | null
          document_number?: string | null
          dre_group?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          is_shared?: boolean | null
          payment_date?: string | null
          payment_method_id?: string | null
          payment_method_name?: string | null
          recurrence_end_date?: string | null
          recurrence_type?: string | null
          source_ref?: string | null
          status?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_logistics_deliveries: {
        Row: {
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
          id: string | null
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
        ComputedFields: never
        Insert: {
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
          id?: string | null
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
          id?: string | null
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
      vw_mod_logistics_vehicles: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          km: number | null
          plate: string | null
          status: string | null
          type: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          km?: number | null
          plate?: string | null
          status?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          km?: number | null
          plate?: string | null
          status?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_marketing_ad_metrics: {
        Row: {
          campaign_id: string | null
          clicks: number | null
          conversions: number | null
          created_at: string | null
          date: string | null
          id: string | null
          impressions: number | null
          revenue: number | null
          spend: number | null
        }
        ComputedFields: never
        Insert: {
          campaign_id?: string | null
          clicks?: number | null
          conversions?: number | null
          created_at?: string | null
          date?: string | null
          id?: string | null
          impressions?: number | null
          revenue?: number | null
          spend?: number | null
        }
        Update: {
          campaign_id?: string | null
          clicks?: number | null
          conversions?: number | null
          created_at?: string | null
          date?: string | null
          id?: string | null
          impressions?: number | null
          revenue?: number | null
          spend?: number | null
        }
        Relationships: []
      }
      vw_mod_marketing_campaigns: {
        Row: {
          budget: number | null
          clicks: number | null
          conversions: number | null
          created_at: string | null
          end_date: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          impressions: number | null
          name: string | null
          platform: string | null
          spent: number | null
          start_date: string | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          budget?: number | null
          clicks?: number | null
          conversions?: number | null
          created_at?: string | null
          end_date?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          impressions?: number | null
          name?: string | null
          platform?: string | null
          spent?: number | null
          start_date?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          budget?: number | null
          clicks?: number | null
          conversions?: number | null
          created_at?: string | null
          end_date?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          impressions?: number | null
          name?: string | null
          platform?: string | null
          spent?: number | null
          start_date?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      vw_mod_marketing_channels: {
        Row: {
          code: string | null
          created_at: string | null
          id: string | null
          is_active: boolean | null
          is_digital: boolean | null
          name: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          is_digital?: boolean | null
          name?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          is_digital?: boolean | null
          name?: string | null
        }
        Relationships: []
      }
      vw_mod_production_order_history: {
        Row: {
          action_description: string | null
          action_details: Json | null
          action_type: string | null
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          performed_by: string | null
          performed_by_name: string | null
          production_order_id: string | null
        }
        ComputedFields: never
        Insert: {
          action_description?: string | null
          action_details?: Json | null
          action_type?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          performed_by?: string | null
          performed_by_name?: string | null
          production_order_id?: string | null
        }
        Update: {
          action_description?: string | null
          action_details?: Json | null
          action_type?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          performed_by?: string | null
          performed_by_name?: string | null
          production_order_id?: string | null
        }
        Relationships: []
      }
      vw_mod_production_order_items: {
        Row: {
          assigned_to: string | null
          assigned_to_name: string | null
          created_at: string | null
          description: string | null
          finished_at: string | null
          hub_company_id: string | null
          id: string | null
          notes: string | null
          pending_purchase: boolean | null
          product_name: string | null
          product_sku: string | null
          production_order_id: string | null
          quantity: number | null
          started_at: string | null
          status: string | null
          unit_price: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          assigned_to_name?: string | null
          created_at?: string | null
          description?: string | null
          finished_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          notes?: string | null
          pending_purchase?: boolean | null
          product_name?: string | null
          product_sku?: string | null
          production_order_id?: string | null
          quantity?: number | null
          started_at?: string | null
          status?: string | null
          unit_price?: number | null
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          assigned_to_name?: string | null
          created_at?: string | null
          description?: string | null
          finished_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          notes?: string | null
          pending_purchase?: boolean | null
          product_name?: string | null
          product_sku?: string | null
          production_order_id?: string | null
          quantity?: number | null
          started_at?: string | null
          status?: string | null
          unit_price?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_production_order_items_moveis: {
        Row: {
          assigned_to: string | null
          assigned_to_name: string | null
          completed_productive_steps: number | null
          completed_steps: number | null
          created_at: string | null
          description: string | null
          finished_at: string | null
          hub_company_id: string | null
          id: string | null
          next_step_name: string | null
          next_step_order: number | null
          notes: string | null
          pending_purchase: boolean | null
          product_name: string | null
          product_sku: string | null
          production_order_id: string | null
          quantity: number | null
          started_at: string | null
          status: string | null
          total_steps: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_mod_production_order_steps: {
        Row: {
          assigned_to: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string | null
          executor_observation: string | null
          hub_company_id: string | null
          id: string | null
          is_completed: boolean | null
          order_item_id: string | null
          production_order_id: string | null
          step_description: string | null
          step_name: string | null
          step_order: number | null
          updated_at: string | null
          vendor_observation: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string | null
          executor_observation?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_completed?: boolean | null
          order_item_id?: string | null
          production_order_id?: string | null
          step_description?: string | null
          step_name?: string | null
          step_order?: number | null
          updated_at?: string | null
          vendor_observation?: string | null
        }
        Update: {
          assigned_to?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string | null
          executor_observation?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_completed?: boolean | null
          order_item_id?: string | null
          production_order_id?: string | null
          step_description?: string | null
          step_name?: string | null
          step_order?: number | null
          updated_at?: string | null
          vendor_observation?: string | null
        }
        Relationships: []
      }
      vw_mod_production_orders: {
        Row: {
          assigned_operator: string | null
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
        ComputedFields: never
        Insert: {
          assigned_operator?: string | null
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
      vw_mod_production_orders_moveis: {
        Row: {
          created_at: string | null
          crm_quote_id: string | null
          current_step_name: string | null
          current_step_order: number | null
          customer_full_address: string | null
          customer_name: string | null
          customer_phone: string | null
          expected_finish_date: string | null
          hub_company_id: string | null
          id: string | null
          item_count: number | null
          item_principal: string | null
          payment_terms: string | null
          quantidade_total: number | null
          quote_number: string | null
          salesperson_name: string | null
          status: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_mod_production_pause_reasons: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          is_default: boolean | null
          reason_text: string | null
          usage_count: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_default?: boolean | null
          reason_text?: string | null
          usage_count?: number | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_default?: boolean | null
          reason_text?: string | null
          usage_count?: number | null
        }
        Relationships: []
      }
      vw_mod_production_pauses: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          pause_duration_minutes: number | null
          pause_reason: string | null
          paused_at: string | null
          paused_by: string | null
          production_order_id: string | null
          resumed_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          pause_duration_minutes?: number | null
          pause_reason?: string | null
          paused_at?: string | null
          paused_by?: string | null
          production_order_id?: string | null
          resumed_at?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          pause_duration_minutes?: number | null
          pause_reason?: string | null
          paused_at?: string | null
          paused_by?: string | null
          production_order_id?: string | null
          resumed_at?: string | null
        }
        Relationships: []
      }
      vw_mod_production_quality_control: {
        Row: {
          created_at: string | null
          customer_id: string | null
          hub_company_id: string | null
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
        ComputedFields: never
        Insert: {
          created_at?: string | null
          customer_id?: string | null
          hub_company_id?: string | null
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
          created_at?: string | null
          customer_id?: string | null
          hub_company_id?: string | null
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
      vw_mod_production_step_templates: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          is_default: boolean | null
          step_description: string | null
          step_name: string | null
          updated_at: string | null
          usage_count: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_default?: boolean | null
          step_description?: string | null
          step_name?: string | null
          updated_at?: string | null
          usage_count?: number | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_default?: boolean | null
          step_description?: string | null
          step_name?: string | null
          updated_at?: string | null
          usage_count?: number | null
        }
        Relationships: []
      }
      vw_mod_rh_batidas_ponto: {
        Row: {
          accuracy_m: number | null
          created_at: string | null
          created_by: string | null
          device: string | null
          employee_id: string | null
          hub_company_id: string | null
          id: string | null
          latitude: number | null
          longitude: number | null
          match_distance: number | null
          photo_path: string | null
          punch_date: string | null
          punch_type: string | null
          punched_at: string | null
          source: string | null
        }
        ComputedFields: never
        Insert: {
          accuracy_m?: number | null
          created_at?: string | null
          created_by?: string | null
          device?: string | null
          employee_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          latitude?: number | null
          longitude?: number | null
          match_distance?: number | null
          photo_path?: string | null
          punch_date?: string | null
          punch_type?: string | null
          punched_at?: string | null
          source?: string | null
        }
        Update: {
          accuracy_m?: number | null
          created_at?: string | null
          created_by?: string | null
          device?: string | null
          employee_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          latitude?: number | null
          longitude?: number | null
          match_distance?: number | null
          photo_path?: string | null
          punch_date?: string | null
          punch_type?: string | null
          punched_at?: string | null
          source?: string | null
        }
        Relationships: []
      }
      vw_mod_rh_candidatos: {
        Row: {
          classification: string | null
          classification_score: number | null
          created_at: string | null
          created_by: string | null
          education_level: string | null
          email: string | null
          experience_years: number | null
          hub_company_id: string | null
          id: string | null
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
        ComputedFields: never
        Insert: {
          classification?: string | null
          classification_score?: number | null
          created_at?: string | null
          created_by?: string | null
          education_level?: string | null
          email?: string | null
          experience_years?: number | null
          hub_company_id?: string | null
          id?: string | null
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
          created_at?: string | null
          created_by?: string | null
          education_level?: string | null
          email?: string | null
          experience_years?: number | null
          hub_company_id?: string | null
          id?: string | null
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
      vw_mod_rh_controle_ponto: {
        Row: {
          break_end_time: string | null
          break_start_time: string | null
          check_in_time: string | null
          check_out_time: string | null
          created_at: string | null
          date: string | null
          hub_company_id: string | null
          id: string | null
          notes: string | null
          overtime_hours: number | null
          status: string | null
          total_hours: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          break_end_time?: string | null
          break_start_time?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          created_at?: string | null
          date?: string | null
          hub_company_id?: string | null
          id?: string | null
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
          created_at?: string | null
          date?: string | null
          hub_company_id?: string | null
          id?: string | null
          notes?: string | null
          overtime_hours?: number | null
          status?: string | null
          total_hours?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      vw_mod_rh_entrevistas: {
        Row: {
          approved: boolean | null
          candidate_id: string | null
          created_at: string | null
          duration_minutes: number | null
          hub_company_id: string | null
          id: string | null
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
        ComputedFields: never
        Insert: {
          approved?: boolean | null
          candidate_id?: string | null
          created_at?: string | null
          duration_minutes?: number | null
          hub_company_id?: string | null
          id?: string | null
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
          created_at?: string | null
          duration_minutes?: number | null
          hub_company_id?: string | null
          id?: string | null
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
        Relationships: []
      }
      vw_mod_rh_funcionarios: {
        Row: {
          address: string | null
          birth_date: string | null
          cpf: string | null
          created_at: string | null
          department: string | null
          email: string | null
          hire_date: string | null
          hub_company_id: string | null
          id: string | null
          is_archived: boolean | null
          name: string | null
          phone: string | null
          position: string | null
          role: string | null
          salary: number | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          birth_date?: string | null
          cpf?: string | null
          created_at?: string | null
          department?: string | null
          email?: string | null
          hire_date?: string | null
          hub_company_id?: string | null
          id?: string | null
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
          cpf?: string | null
          created_at?: string | null
          department?: string | null
          email?: string | null
          hire_date?: string | null
          hub_company_id?: string | null
          id?: string | null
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
      vw_mod_rh_historico_funcionario: {
        Row: {
          attachments: Json | null
          created_at: string | null
          created_by: string | null
          description: string | null
          employee_id: string | null
          entry_type: string | null
          event_date: string | null
          hub_company_id: string | null
          id: string | null
          metadata: Json | null
          severity: string | null
          title: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          attachments?: Json | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          employee_id?: string | null
          entry_type?: string | null
          event_date?: string | null
          hub_company_id?: string | null
          id?: string | null
          metadata?: Json | null
          severity?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          attachments?: Json | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          employee_id?: string | null
          entry_type?: string | null
          event_date?: string | null
          hub_company_id?: string | null
          id?: string | null
          metadata?: Json | null
          severity?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_rh_holerite_eventos: {
        Row: {
          actor_name: string | null
          actor_role: string | null
          actor_user_id: string | null
          created_at: string | null
          employee_id: string | null
          event_type: string | null
          hub_company_id: string | null
          id: string | null
          ip: string | null
          message: string | null
          payslip_id: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          actor_name?: string | null
          actor_role?: string | null
          actor_user_id?: string | null
          created_at?: string | null
          employee_id?: string | null
          event_type?: string | null
          hub_company_id?: string | null
          id?: string | null
          ip?: string | null
          message?: string | null
          payslip_id?: string | null
          user_agent?: string | null
        }
        Update: {
          actor_name?: string | null
          actor_role?: string | null
          actor_user_id?: string | null
          created_at?: string | null
          employee_id?: string | null
          event_type?: string | null
          hub_company_id?: string | null
          id?: string | null
          ip?: string | null
          message?: string | null
          payslip_id?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      vw_mod_rh_holerites: {
        Row: {
          cancel_reason: string | null
          contested_at: string | null
          created_at: string | null
          employee_id: string | null
          employee_name: string | null
          file_name: string | null
          file_path: string | null
          file_sha256: string | null
          file_size: number | null
          hub_company_id: string | null
          id: string | null
          kind: string | null
          notes: string | null
          reference_month: string | null
          replaces_id: string | null
          signature: Json | null
          signed_at: string | null
          status: string | null
          updated_at: string | null
          uploaded_by: string | null
          uploaded_by_name: string | null
          viewed_at: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_mod_rh_jornadas: {
        Row: {
          created_at: string | null
          daily_hours: number | null
          employee_id: string | null
          hub_company_id: string | null
          late_tolerance_min: number | null
          start_time: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          daily_hours?: number | null
          employee_id?: string | null
          hub_company_id?: string | null
          late_tolerance_min?: number | null
          start_time?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          daily_hours?: number | null
          employee_id?: string | null
          hub_company_id?: string | null
          late_tolerance_min?: number | null
          start_time?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_rh_ponto_diario: {
        Row: {
          break_end_time: string | null
          break_start_time: string | null
          check_in_time: string | null
          check_out_time: string | null
          created_at: string | null
          date: string | null
          edit_reason: string | null
          edited_at: string | null
          edited_by: string | null
          employee_id: string | null
          hub_company_id: string | null
          id: string | null
          notes: string | null
          overtime_hours: number | null
          source: string | null
          status: string | null
          total_hours: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          break_end_time?: string | null
          break_start_time?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          created_at?: string | null
          date?: string | null
          edit_reason?: string | null
          edited_at?: string | null
          edited_by?: string | null
          employee_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          notes?: string | null
          overtime_hours?: number | null
          source?: string | null
          status?: string | null
          total_hours?: number | null
          user_id?: string | null
        }
        Update: {
          break_end_time?: string | null
          break_start_time?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          created_at?: string | null
          date?: string | null
          edit_reason?: string | null
          edited_at?: string | null
          edited_by?: string | null
          employee_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          notes?: string | null
          overtime_hours?: number | null
          source?: string | null
          status?: string | null
          total_hours?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      vw_mod_rh_rostos: {
        Row: {
          consent_accepted_at: string | null
          employee_id: string | null
          hub_company_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          consent_accepted_at?: string | null
          employee_id?: string | null
          hub_company_id?: string | null
          updated_at?: string | null
        }
        Update: {
          consent_accepted_at?: string | null
          employee_id?: string | null
          hub_company_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_stock_balances: {
        Row: {
          hub_company_id: string | null
          id: string | null
          location_id: string | null
          product_id: string | null
          quantity: number | null
          updated_at: string | null
        }
        ComputedFields: never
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
      vw_mod_stock_catalog_dimension_schema_allowed_units: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          is_active: boolean | null
          schema_id: string | null
          uom_code: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          is_active?: boolean | null
          schema_id?: string | null
          uom_code?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          is_active?: boolean | null
          schema_id?: string | null
          uom_code?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_stock_catalog_dimension_schemas: {
        Row: {
          created_at: string | null
          default_logistics_profile: Json | null
          default_stock_schema_id: string | null
          default_stock_strategy: string | null
          default_stock_uom_code: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          label_height: string | null
          label_length: string | null
          label_width: string | null
          name: string | null
          order_sequence: string[] | null
          shape_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          default_logistics_profile?: Json | null
          default_stock_schema_id?: string | null
          default_stock_strategy?: string | null
          default_stock_uom_code?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          label_height?: string | null
          label_length?: string | null
          label_width?: string | null
          name?: string | null
          order_sequence?: string[] | null
          shape_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          default_logistics_profile?: Json | null
          default_stock_schema_id?: string | null
          default_stock_strategy?: string | null
          default_stock_uom_code?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          label_height?: string | null
          label_length?: string | null
          label_width?: string | null
          name?: string | null
          order_sequence?: string[] | null
          shape_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_stock_catalog_dimension_shapes: {
        Row: {
          code: string | null
          comments: string | null
          created_at: string | null
          description: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          is_standard: boolean | null
          label_height: string | null
          label_length: string | null
          label_width: string | null
          name: string | null
          order_sequence: string[] | null
          sort_order: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          comments?: string | null
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_standard?: boolean | null
          label_height?: string | null
          label_length?: string | null
          label_width?: string | null
          name?: string | null
          order_sequence?: string[] | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          comments?: string | null
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          is_standard?: boolean | null
          label_height?: string | null
          label_length?: string | null
          label_width?: string | null
          name?: string | null
          order_sequence?: string[] | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_stock_catalog_dimension_standards: {
        Row: {
          created_at: string | null
          dimensions: Json | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          label: string | null
          schema_type: string | null
          updated_at: string | null
          value_main: number | null
          value_secondary: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          dimensions?: Json | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          label?: string | null
          schema_type?: string | null
          updated_at?: string | null
          value_main?: number | null
          value_secondary?: number | null
        }
        Update: {
          created_at?: string | null
          dimensions?: Json | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          label?: string | null
          schema_type?: string | null
          updated_at?: string | null
          value_main?: number | null
          value_secondary?: number | null
        }
        Relationships: []
      }
      vw_mod_stock_catalog_fiscal_data: {
        Row: {
          dof_required: boolean | null
          dof_type: string | null
          ibama_code: string | null
          ncm: string | null
          origin_code: number | null
          product_id: string | null
        }
        ComputedFields: never
        Insert: {
          dof_required?: boolean | null
          dof_type?: string | null
          ibama_code?: string | null
          ncm?: string | null
          origin_code?: number | null
          product_id?: string | null
        }
        Update: {
          dof_required?: boolean | null
          dof_type?: string | null
          ibama_code?: string | null
          ncm?: string | null
          origin_code?: number | null
          product_id?: string | null
        }
        Relationships: []
      }
      vw_mod_stock_catalog_item_tags: {
        Row: {
          catalog_item_id: string | null
          tag_id: string | null
        }
        ComputedFields: never
        Insert: {
          catalog_item_id?: string | null
          tag_id?: string | null
        }
        Update: {
          catalog_item_id?: string | null
          tag_id?: string | null
        }
        Relationships: []
      }
      vw_mod_stock_catalog_items: {
        Row: {
          base_material_id: string | null
          category_id: string | null
          commercial_unit: string | null
          cost_price: number | null
          created_at: string | null
          description: string | null
          dimension_stock_sum: number | null
          dof_required: boolean | null
          effective_stock_quantity: number | null
          has_stock_ordering: number | null
          height: number | null
          hub_company_id: string | null
          id: string | null
          inventory_type: string | null
          is_active: boolean | null
          is_finished_product: boolean | null
          is_wood: boolean | null
          length: number | null
          min_stock: number | null
          name: string | null
          ncm: string | null
          planing_surcharge_percent: number | null
          sale_price: number | null
          sku: string | null
          species_id: string | null
          stock_quantity: number | null
          supplier_code: string | null
          thickness: number | null
          uom: string | null
          uom_code: string | null
          updated_at: string | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          base_material_id?: string | null
          category_id?: string | null
          commercial_unit?: string | null
          cost_price?: number | null
          created_at?: string | null
          description?: string | null
          dimension_stock_sum?: number | null
          dof_required?: boolean | null
          effective_stock_quantity?: number | null
          has_stock_ordering?: number | null
          height?: number | null
          hub_company_id?: string | null
          id?: string | null
          inventory_type?: string | null
          is_active?: boolean | null
          is_finished_product?: boolean | null
          is_wood?: boolean | null
          length?: number | null
          min_stock?: number | null
          name?: string | null
          ncm?: string | null
          planing_surcharge_percent?: number | null
          sale_price?: number | null
          sku?: string | null
          species_id?: string | null
          stock_quantity?: number | null
          supplier_code?: string | null
          thickness?: number | null
          uom?: string | null
          uom_code?: string | null
          updated_at?: string | null
          width?: number | null
        }
        Update: {
          base_material_id?: string | null
          category_id?: string | null
          commercial_unit?: string | null
          cost_price?: number | null
          created_at?: string | null
          description?: string | null
          dimension_stock_sum?: number | null
          dof_required?: boolean | null
          effective_stock_quantity?: number | null
          has_stock_ordering?: number | null
          height?: number | null
          hub_company_id?: string | null
          id?: string | null
          inventory_type?: string | null
          is_active?: boolean | null
          is_finished_product?: boolean | null
          is_wood?: boolean | null
          length?: number | null
          min_stock?: number | null
          name?: string | null
          ncm?: string | null
          planing_surcharge_percent?: number | null
          sale_price?: number | null
          sku?: string | null
          species_id?: string | null
          stock_quantity?: number | null
          supplier_code?: string | null
          thickness?: number | null
          uom?: string | null
          uom_code?: string | null
          updated_at?: string | null
          width?: number | null
        }
        Relationships: []
      }
      vw_mod_stock_categories: {
        Row: {
          created_at: string | null
          default_unit: string | null
          default_uom_code: string | null
          description: string | null
          dimension_schema: string | null
          dimension_schema_id: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          name: string | null
          parent_id: string | null
          slug: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          default_unit?: string | null
          default_uom_code?: string | null
          description?: string | null
          dimension_schema?: string | null
          dimension_schema_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          parent_id?: string | null
          slug?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          default_unit?: string | null
          default_uom_code?: string | null
          description?: string | null
          dimension_schema?: string | null
          dimension_schema_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          parent_id?: string | null
          slug?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_stock_category_allowed_materials: {
        Row: {
          category_id: string | null
          hub_company_id: string | null
          material_id: string | null
          material_name: string | null
          material_type: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_mod_stock_category_allowed_units: {
        Row: {
          category_id: string | null
          created_at: string | null
          hub_company_id: string | null
          uom_code: string | null
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          uom_code?: string | null
        }
        Update: {
          category_id?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          uom_code?: string | null
        }
        Relationships: []
      }
      vw_mod_stock_dimension_balances: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          length: number | null
          product_id: string | null
          quantity: number | null
          thickness: number | null
          updated_at: string | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          length?: number | null
          product_id?: string | null
          quantity?: number | null
          thickness?: number | null
          updated_at?: string | null
          width?: number | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          length?: number | null
          product_id?: string | null
          quantity?: number | null
          thickness?: number | null
          updated_at?: string | null
          width?: number | null
        }
        Relationships: []
      }
      vw_mod_stock_dof_cargas: {
        Row: {
          created_at: string | null
          created_by: string | null
          dof_lote_id: string | null
          entry_date: string | null
          hub_company_id: string | null
          id: string | null
          length: number | null
          product_id: string | null
          quantity: number | null
          remaining_quantity: number | null
          thickness: number | null
          total_price: number | null
          unit_price: number | null
          updated_at: string | null
          volume_m3: number | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          dof_lote_id?: string | null
          entry_date?: string | null
          hub_company_id?: string | null
          id?: string | null
          length?: never
          product_id?: string | null
          quantity?: number | null
          remaining_quantity?: number | null
          thickness?: never
          total_price?: number | null
          unit_price?: number | null
          updated_at?: string | null
          volume_m3?: number | null
          width?: never
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          dof_lote_id?: string | null
          entry_date?: string | null
          hub_company_id?: string | null
          id?: string | null
          length?: never
          product_id?: string | null
          quantity?: number | null
          remaining_quantity?: number | null
          thickness?: never
          total_price?: number | null
          unit_price?: number | null
          updated_at?: string | null
          volume_m3?: number | null
          width?: never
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
      vw_mod_stock_dof_files: {
        Row: {
          dof_lote_id: string | null
          file_name: string | null
          file_type: string | null
          file_url: string | null
          id: string | null
          uploaded_at: string | null
          uploaded_by: string | null
        }
        ComputedFields: never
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
      vw_mod_stock_dof_items: {
        Row: {
          created_at: string | null
          created_by: string | null
          dof_lote_id: string | null
          entry_date: string | null
          hub_company_id: string | null
          id: string | null
          length: number | null
          product_id: string | null
          quantity: number | null
          remaining_quantity: number | null
          thickness: number | null
          total_price: number | null
          unit_price: number | null
          updated_at: string | null
          volume_m3: number | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          dof_lote_id?: string | null
          entry_date?: string | null
          hub_company_id?: string | null
          id?: string | null
          length?: number | null
          product_id?: string | null
          quantity?: number | null
          remaining_quantity?: number | null
          thickness?: number | null
          total_price?: number | null
          unit_price?: number | null
          updated_at?: string | null
          volume_m3?: number | null
          width?: number | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          dof_lote_id?: string | null
          entry_date?: string | null
          hub_company_id?: string | null
          id?: string | null
          length?: number | null
          product_id?: string | null
          quantity?: number | null
          remaining_quantity?: number | null
          thickness?: number | null
          total_price?: number | null
          unit_price?: number | null
          updated_at?: string | null
          volume_m3?: number | null
          width?: number | null
        }
        Relationships: []
      }
      vw_mod_stock_dof_lotes: {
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
        ComputedFields: never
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
          total_price?: never
          unit?: string | null
          unit_price?: never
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
          total_price?: never
          unit?: string | null
          unit_price?: never
          updated_at?: string | null
          wood_species?: string | null
        }
        Relationships: []
      }
      vw_mod_stock_grades: {
        Row: {
          active: boolean | null
          created_at: string | null
          description: string | null
          hub_company_id: string | null
          id: string | null
          name: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_stock_item_categories: {
        Row: {
          catalog_item_id: string | null
          category_id: string | null
        }
        ComputedFields: never
        Insert: {
          catalog_item_id?: string | null
          category_id?: string | null
        }
        Update: {
          catalog_item_id?: string | null
          category_id?: string | null
        }
        Relationships: []
      }
      vw_mod_stock_item_units: {
        Row: {
          catalog_item_id: string | null
          uom_code: string | null
        }
        ComputedFields: never
        Insert: {
          catalog_item_id?: string | null
          uom_code?: string | null
        }
        Update: {
          catalog_item_id?: string | null
          uom_code?: string | null
        }
        Relationships: []
      }
      vw_mod_stock_length_distribution: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          length: number | null
          product_id: string | null
          quantity: number | null
          thickness: number | null
          updated_at: string | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          length?: number | null
          product_id?: string | null
          quantity?: number | null
          thickness?: number | null
          updated_at?: string | null
          width?: number | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          length?: number | null
          product_id?: string | null
          quantity?: number | null
          thickness?: number | null
          updated_at?: string | null
          width?: number | null
        }
        Relationships: []
      }
      vw_mod_stock_materials: {
        Row: {
          created_at: string | null
          default_unit: string | null
          description: string | null
          hub_company_id: string | null
          icon: string | null
          id: string | null
          is_base_material: boolean | null
          material_type: string | null
          name: string | null
          requires_dof: boolean | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          default_unit?: string | null
          description?: string | null
          hub_company_id?: string | null
          icon?: string | null
          id?: string | null
          is_base_material?: boolean | null
          material_type?: string | null
          name?: string | null
          requires_dof?: boolean | null
        }
        Update: {
          created_at?: string | null
          default_unit?: string | null
          description?: string | null
          hub_company_id?: string | null
          icon?: string | null
          id?: string | null
          is_base_material?: boolean | null
          material_type?: string | null
          name?: string | null
          requires_dof?: boolean | null
        }
        Relationships: []
      }
      vw_mod_stock_movements: {
        Row: {
          cost_center: string | null
          created_at: string | null
          dof_carga_id: string | null
          dof_color_tag: string | null
          dof_lote_id: string | null
          dof_number: string | null
          dof_volume: number | null
          hub_company_id: string | null
          id: string | null
          length: number | null
          location: string | null
          movement_type: string | null
          order_reference: string | null
          predicted_quantity: number | null
          product_id: string | null
          product_name: string | null
          product_sku: string | null
          product_uom: string | null
          quantity: number | null
          realized_quantity: number | null
          reason: string | null
          scanned_at: string | null
          thickness: number | null
          total_amount: number | null
          unit_price: number | null
          user_email: string | null
          user_id: string | null
          variance: number | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          cost_center?: string | null
          created_at?: string | null
          dof_carga_id?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          dof_volume?: number | null
          hub_company_id?: string | null
          id?: string | null
          length?: number | null
          location?: string | null
          movement_type?: string | null
          order_reference?: string | null
          predicted_quantity?: number | null
          product_id?: string | null
          product_name?: string | null
          product_sku?: string | null
          product_uom?: string | null
          quantity?: number | null
          realized_quantity?: number | null
          reason?: string | null
          scanned_at?: string | null
          thickness?: number | null
          total_amount?: number | null
          unit_price?: number | null
          user_email?: string | null
          user_id?: string | null
          variance?: number | null
          width?: number | null
        }
        Relationships: []
      }
      vw_mod_stock_movements_raw: {
        Row: {
          cost_center: string | null
          created_at: string | null
          dof_carga_id: string | null
          hub_company_id: string | null
          id: string | null
          length: number | null
          location: string | null
          movement_type: string | null
          order_reference: string | null
          predicted_quantity: number | null
          product_id: string | null
          quantity: number | null
          realized_quantity: number | null
          reason: string | null
          scanned_at: string | null
          thickness: number | null
          total_amount: number | null
          unit_price: number | null
          user_id: string | null
          variance: number | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          cost_center?: string | null
          created_at?: string | null
          dof_carga_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          length?: number | null
          location?: string | null
          movement_type?: string | null
          order_reference?: string | null
          predicted_quantity?: number | null
          product_id?: string | null
          quantity?: number | null
          realized_quantity?: number | null
          reason?: string | null
          scanned_at?: string | null
          thickness?: number | null
          total_amount?: number | null
          unit_price?: number | null
          user_id?: string | null
          variance?: number | null
          width?: number | null
        }
        Update: {
          cost_center?: string | null
          created_at?: string | null
          dof_carga_id?: string | null
          hub_company_id?: string | null
          id?: string | null
          length?: number | null
          location?: string | null
          movement_type?: string | null
          order_reference?: string | null
          predicted_quantity?: number | null
          product_id?: string | null
          quantity?: number | null
          realized_quantity?: number | null
          reason?: string | null
          scanned_at?: string | null
          thickness?: number | null
          total_amount?: number | null
          unit_price?: number | null
          user_id?: string | null
          variance?: number | null
          width?: number | null
        }
        Relationships: []
      }
      vw_mod_stock_species_catalog: {
        Row: {
          base_material_id: string | null
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          informacoes: string | null
          is_global: boolean | null
          mostrar_no_dof: boolean | null
          observacoes: string | null
          popular_name: string | null
          scientific_name: string | null
          tipo_origem: string | null
          trabalhamos_com: boolean | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          base_material_id?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          informacoes?: string | null
          is_global?: boolean | null
          mostrar_no_dof?: boolean | null
          observacoes?: string | null
          popular_name?: string | null
          scientific_name?: string | null
          tipo_origem?: string | null
          trabalhamos_com?: boolean | null
          updated_at?: string | null
        }
        Update: {
          base_material_id?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          informacoes?: string | null
          is_global?: boolean | null
          mostrar_no_dof?: boolean | null
          observacoes?: string | null
          popular_name?: string | null
          scientific_name?: string | null
          tipo_origem?: string | null
          trabalhamos_com?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_stock_standard_dimensions: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          label: string | null
          thickness: number | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          label?: string | null
          thickness?: number | null
          width?: number | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          label?: string | null
          thickness?: number | null
          width?: number | null
        }
        Relationships: []
      }
      vw_mod_stock_standard_lengths: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          label: string | null
          length: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          label?: string | null
          length?: number | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          label?: string | null
          length?: number | null
        }
        Relationships: []
      }
      vw_mod_stock_tags: {
        Row: {
          color: string | null
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          name: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          name?: string | null
        }
        Relationships: []
      }
      vw_mod_stock_wood_types: {
        Row: {
          created_at: string | null
          hub_company_id: string | null
          id: string | null
          informacoes: string | null
          is_nacional: boolean | null
          mostrar_no_dof: boolean | null
          nome_cientifico: string | null
          nome_popular: string | null
          observacoes: string | null
          tipo_origem: string | null
          trabalhamos_com: boolean | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          informacoes?: string | null
          is_nacional?: never
          mostrar_no_dof?: boolean | null
          nome_cientifico?: string | null
          nome_popular?: string | null
          observacoes?: string | null
          tipo_origem?: string | null
          trabalhamos_com?: boolean | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string | null
          id?: string | null
          informacoes?: string | null
          is_nacional?: never
          mostrar_no_dof?: boolean | null
          nome_cientifico?: string | null
          nome_popular?: string | null
          observacoes?: string | null
          tipo_origem?: string | null
          trabalhamos_com?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_supply_fornecedores: {
        Row: {
          address: string | null
          cnpj: string | null
          contact_person: string | null
          created_at: string | null
          email: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          name: string | null
          notes: string | null
          phone: string | null
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          cnpj?: string | null
          contact_person?: string | null
          created_at?: string | null
          email?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          name?: string | null
          notes?: string | null
          phone?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          cnpj?: string | null
          contact_person?: string | null
          created_at?: string | null
          email?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          name?: string | null
          notes?: string | null
          phone?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_supply_order_fulfillment: {
        Row: {
          allocation_count: number | null
          attachments: Json | null
          blocked_reason: string | null
          catalog_available_quantity: number | null
          created_at: string | null
          customer_name: string | null
          customer_promised_date: string | null
          description: string | null
          earliest_expected_date: string | null
          hub_company_id: string | null
          id: string | null
          inspected_at: string | null
          inspection_required: boolean | null
          inspection_status: string | null
          is_overdue: boolean | null
          is_ready: boolean | null
          is_without_daily_follow_up: boolean | null
          is_without_eta: boolean | null
          is_without_supplier: boolean | null
          item_description: string | null
          item_quantity: number | null
          last_follow_up_at: string | null
          latest_expected_date: string | null
          next_follow_up_at: string | null
          notes: string | null
          order_id: string | null
          order_is_ready: boolean | null
          order_item_id: string | null
          order_number: string | null
          order_progress_percent: number | null
          order_ready_count: number | null
          order_requirement_count: number | null
          partial_delivery_authorized_at: string | null
          partial_delivery_authorized_by: string | null
          partial_delivery_reason: string | null
          plan_id: string | null
          plan_status: string | null
          product_sku: string | null
          promised_date: string | null
          quantity_allocated: number | null
          quantity_ready: number | null
          quantity_received: number | null
          quantity_required: number | null
          required_date: string | null
          requirement_id: string | null
          requirement_type: string | null
          reservation_status: string | null
          reserved_quantity: number | null
          responsible_user_id: string | null
          status: string | null
          supplier_names: string[] | null
          unit: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_mod_supply_order_fulfillment_allocations: {
        Row: {
          ap_status: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          expected_date: string | null
          financial_document: Json | null
          financial_effective_at: string | null
          financial_entry_id: string | null
          hub_company_id: string | null
          id: string | null
          notes: string | null
          plan_id: string | null
          production_order_id: string | null
          purchase_order_id: string | null
          purchase_order_item_id: string | null
          purchase_order_number: string | null
          quantity_allocated: number | null
          quantity_received: number | null
          requirement_id: string | null
          status: string | null
          supplier_id: string | null
          supplier_name: string | null
          unit_cost: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_mod_supply_order_fulfillment_events: {
        Row: {
          allocation_id: string | null
          created_at: string | null
          created_by: string | null
          event_type: string | null
          hub_company_id: string | null
          id: string | null
          metadata: Json | null
          new_status: string | null
          notes: string | null
          plan_id: string | null
          previous_status: string | null
          production_order_id: string | null
          requirement_description: string | null
          requirement_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_mod_supply_pedidos_compra: {
        Row: {
          created_at: string | null
          delivery_date: string | null
          expected_delivery_date: string | null
          financial_entry_id: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          notes: string | null
          order_number: string | null
          status: string | null
          supplier_id: string | null
          total_amount: number | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          delivery_date?: string | null
          expected_delivery_date?: string | null
          financial_entry_id?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          notes?: string | null
          order_number?: string | null
          status?: string | null
          supplier_id?: string | null
          total_amount?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          delivery_date?: string | null
          expected_delivery_date?: string | null
          financial_entry_id?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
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
      vw_mod_supply_pedidos_compra_itens: {
        Row: {
          created_at: string | null
          id: string | null
          product_description: string | null
          product_name: string | null
          purchase_order_id: string | null
          quantity: number | null
          total_price: number | null
          unit_price: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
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
          id?: string | null
          product_description?: string | null
          product_name?: string | null
          purchase_order_id?: string | null
          quantity?: number | null
          total_price?: number | null
          unit_price?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      vw_mod_supply_supplier_products: {
        Row: {
          created_at: string | null
          description: string | null
          id: string | null
          image_url: string | null
          is_active: boolean | null
          lead_time_days: number | null
          minimum_order_quantity: number | null
          name: string | null
          sku: string | null
          specifications: Json | null
          supplier_id: string | null
          unit_of_measure: string | null
          unit_price: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string | null
          image_url?: string | null
          is_active?: boolean | null
          lead_time_days?: number | null
          minimum_order_quantity?: number | null
          name?: string | null
          sku?: string | null
          specifications?: Json | null
          supplier_id?: string | null
          unit_of_measure?: string | null
          unit_price?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string | null
          image_url?: string | null
          is_active?: boolean | null
          lead_time_days?: number | null
          minimum_order_quantity?: number | null
          name?: string | null
          sku?: string | null
          specifications?: Json | null
          supplier_id?: string | null
          unit_of_measure?: string | null
          unit_price?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      activate_moveis_order_fulfillment: {
        Args: { p_order_id: string; p_payment_id?: string }
        Returns: Json
      }
      add_moveis_order_step: {
        Args: { p_item_id: string; p_step_name: string }
        Returns: Json
      }
      admin_get_user_accessible_companies: {
        Args: { target_user_id: string }
        Returns: {
          code: string
          id: string
          is_default: boolean
          trade_name: string
        }[]
      }
      apply_moveis_batch_reclassification: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      approve_moveis_quality: {
        Args: {
          p_checklist: Json
          p_note: string
          p_order_id: string
          p_responsible_name: string
        }
        Returns: Json
      }
      archive_moveis_production_order: {
        Args: { p_order_id: string }
        Returns: Json
      }
      authorize_moveis_partial_delivery: {
        Args: { p_order_id: string; p_reason: string }
        Returns: Json
      }
      backfill_moveis_fulfillment_from_payments: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      can_manage_categories: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      can_manage_user_roles: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      can_view_profile: {
        Args: { _profile_company_id: string; _profile_user_id: string }
        Returns: boolean
      }
      cancel_moveis_order_item: { Args: { p_item_id: string }; Returns: Json }
      cancel_moveis_production_order: {
        Args: { p_order_id: string; p_reason: string }
        Returns: Json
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
      check_user_has_scope_access:
        | {
            Args: {
              p_hub_company_id?: string
              p_is_global?: boolean
              p_scope_set_id?: string
            }
            Returns: boolean
          }
        | {
            Args: { p_is_global: boolean; p_scope_set_id: string }
            Returns: boolean
          }
      clear_my_must_change_password: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      complete_moveis_internal_requirement: {
        Args: { p_requirement_id: string }
        Returns: Json
      }
      complete_moveis_order_step: {
        Args: {
          p_note?: string
          p_responsible_name?: string
          p_step_id: string
        }
        Returns: Json
      }
      complete_my_password_change: {
        Args: Record<PropertyKey, never>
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
        Args: Record<PropertyKey, never>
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
      core_get_user_role: { Args: Record<PropertyKey, never>; Returns: string }
      core_has_permission: {
        Args: { permission_name: string }
        Returns: boolean
      }
      core_hub_is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      core_is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      core_is_admin_or_superadmin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      core_is_superadmin: { Args: Record<PropertyKey, never>; Returns: boolean }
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
      create_moveis_finance_from_quote: {
        Args: { p_quote_id: string }
        Returns: Json
      }
      create_moveis_installments_from_quote: {
        Args: { p_quote_id: string }
        Returns: Json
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
      delete_catalog_item: { Args: { p_id: string }; Returns: boolean }
      delete_user_full: { Args: { p_user_id: string }; Returns: Json }
      extract_phone_from_jid: { Args: { jid: string }; Returns: string }
      finalize_moveis_quote: {
        Args: { p_order_number?: string; p_quote_id: string }
        Returns: Json
      }
      find_registered_client_by_atendimento: {
        Args: { p_document?: string; p_name?: string; p_phone?: string }
        Returns: string
      }
      fix_historical_quotes_financial_and_dof: {
        Args: Record<PropertyKey, never>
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
      fn_generate_next_quotation_number:
        | { Args: { p_hub_company_id: string }; Returns: string }
        | {
            Args: { p_hub_company_id: string; p_year?: number }
            Returns: string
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
      fn_perform_inventory_adjustment: {
        Args: {
          p_dimensions?: Json
          p_dof_carga_id?: string
          p_hub_company_id?: string
          p_new_quantity: number
          p_product_id: string
          p_reason?: string
          p_user_id?: string
        }
        Returns: Json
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
      fn_recalculate_dof_lote_current_quantity: {
        Args: { p_dof_lote_id: string }
        Returns: number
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
      generate_production_order_v2_from_quote: {
        Args: { p_quote_id: string }
        Returns: string
      }
      generate_production_orders_from_quote: {
        Args: { p_quote_id: string }
        Returns: number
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
      get_company_dof_breakdown: {
        Args: { p_company_id: string }
        Returns: {
          dof_id: string
          dof_number: string
          length: number
          product_id: string
          quantity: number
          thickness: number
          width: number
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
      get_current_user_company_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_current_user_company_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_current_user_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["user_role"]
      }
      get_dashboard_metrics: {
        Args: { p_company_id: string; p_user_role: string }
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
      get_dimensional_balance: {
        Args: {
          p_length: number
          p_product_id: string
          p_thickness: number
          p_width: number
        }
        Returns: number
      }
      get_dof_breakdown: {
        Args: { p_product_id: string }
        Returns: {
          dof_id: string
          dof_number: string
          length: number
          quantity: number
          thickness: number
          width: number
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
      get_my_must_change_password: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      get_my_profile_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          must_change_password: boolean
          role: string
          status: string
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
        Args: Record<PropertyKey, never>
        Returns: {
          code: string
          id: string
          is_default: boolean
          trade_name: string
        }[]
      }
      get_user_company_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_user_company_info: {
        Args: Record<PropertyKey, never>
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
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["core_user_role"]
      }
      get_user_roles: {
        Args: Record<PropertyKey, never>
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
      import_moveis_open_orders: { Args: { p_rows: Json }; Returns: Json }
      inspect_moveis_fulfillment_requirement: {
        Args: {
          p_approved: boolean
          p_attachments?: Json
          p_notes?: string
          p_requirement_id: string
        }
        Returns: Json
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_admin_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_admin_user_v2: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_fake_customer_name: {
        Args: { customer_name: string }
        Returns: boolean
      }
      is_financial_manager: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_manager_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_superadmin_user_v2: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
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
      open_inventory_cycle: {
        Args: { p_company_id: string; p_opened_by?: string }
        Returns: string
      }
      record_moveis_fulfillment_event: {
        Args: {
          p_event_type: string
          p_metadata?: Json
          p_notes?: string
          p_requirement_id: string
        }
        Returns: Json
      }
      record_moveis_fulfillment_receipt: {
        Args: { p_allocation_id: string; p_document?: Json; p_quantity: number }
        Returns: Json
      }
      register_moveis_installment_payment: {
        Args: {
          p_amount: number
          p_bank_account_id?: string
          p_installment_id: string
          p_notes?: string
          p_paid_at?: string
          p_payment_method_id?: string
        }
        Returns: Json
      }
      reject_moveis_quality: {
        Args: {
          p_order_id: string
          p_reason: string
          p_responsible_name: string
        }
        Returns: Json
      }
      request_moveis_delivery_release: {
        Args: { p_mode: string; p_note?: string; p_order_id: string }
        Returns: Json
      }
      rh_face_context: {
        Args: { _company: string; _user: string }
        Returns: Json
      }
      rh_face_delete: {
        Args: { _company: string; _employee: string }
        Returns: string
      }
      rh_face_list: {
        Args: { _company: string }
        Returns: {
          descriptors: Json
          employee_id: string
          employee_name: string
        }[]
      }
      rh_face_upsert: {
        Args: {
          _by: string
          _company: string
          _descriptors: Json
          _employee: string
          _photo_path: string
        }
        Returns: string
      }
      rh_payslip_apply: {
        Args: { _event: Json; _id: string; _patch: Json }
        Returns: Json
      }
      rh_payslip_get: { Args: { _id: string }; Returns: Json }
      rh_payslip_publish: { Args: { _p: Json }; Returns: string }
      rh_punch_day: {
        Args: { _date: string; _employee: string }
        Returns: Json
      }
      rh_punch_register: {
        Args: {
          _acc: number
          _at: string
          _break_end: string
          _break_start: string
          _by: string
          _check_in: string
          _check_out: string
          _company: string
          _date: string
          _device: string
          _distance: number
          _employee: string
          _lat: number
          _lng: number
          _overtime: number
          _photo_path: string
          _status: string
          _total: number
          _type: string
        }
        Returns: string
      }
      rpc_clear_catalog: { Args: { p_company_id: string }; Returns: undefined }
      rpc_clear_stock_history: {
        Args: { p_company_id: string }
        Returns: undefined
      }
      send_moveis_order_to_quality: {
        Args: { p_order_id: string }
        Returns: Json
      }
      simulate_moveis_batch_reclassification: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      start_moveis_production_order: {
        Args: { p_order_id: string; p_responsible_name?: string }
        Returns: Json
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
      unaccent: { Args: { "": string }; Returns: string }
      update_moveis_fulfillment_plan_promised_date: {
        Args: { p_plan_id: string; p_promised_date: string }
        Returns: Json
      }
      update_moveis_order_step_note: {
        Args: { p_note: string; p_step_id: string }
        Returns: Json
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
      update_user_access_atomic: {
        Args: {
          p_company_ids: string[]
          p_profile_type: string
          p_role: Database["public"]["Enums"]["core_user_role"]
          p_user_id: string
        }
        Returns: undefined
      }
      upsert_moveis_fulfillment_allocation: {
        Args: { p_payload: Json }
        Returns: Json
      }
      upsert_moveis_fulfillment_requirement: {
        Args: { p_payload: Json }
        Returns: Json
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
      user_is_admin_or_manager: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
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
        | "vendedor"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
        "vendedor",
      ],
      user_status: ["pending", "approved", "rejected", "inactive"],
    },
  },
} as const
