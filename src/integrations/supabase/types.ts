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
      accounts_receivable: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          customer_id: string | null
          description: string | null
          due_date: string
          id: string
          invoice_number: string | null
          issue_date: string
          mod_customer_id: string | null
          paid_amount: number
          status: string
          updated_at: string
        }
        Insert: {
          amount: number
          company_id: string
          created_at?: string
          customer_id?: string | null
          description?: string | null
          due_date: string
          id?: string
          invoice_number?: string | null
          issue_date: string
          mod_customer_id?: string | null
          paid_amount?: number
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          customer_id?: string | null
          description?: string | null
          due_date?: string
          id?: string
          invoice_number?: string | null
          issue_date?: string
          mod_customer_id?: string | null
          paid_amount?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_receivable_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers_deprecated"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_receivable_mod_customer_id_fkey"
            columns: ["mod_customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_receivable_mod_customer_id_fkey"
            columns: ["mod_customer_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_metrics: {
        Row: {
          campaign_id: string
          clicks: number | null
          conversions: number | null
          created_at: string
          date: string
          id: string
          impressions: number | null
          revenue: number | null
          spend: number | null
        }
        Insert: {
          campaign_id: string
          clicks?: number | null
          conversions?: number | null
          created_at?: string
          date?: string
          id?: string
          impressions?: number | null
          revenue?: number | null
          spend?: number | null
        }
        Update: {
          campaign_id?: string
          clicks?: number | null
          conversions?: number | null
          created_at?: string
          date?: string
          id?: string
          impressions?: number | null
          revenue?: number | null
          spend?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ad_metrics_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      ap_bills: {
        Row: {
          amount: number
          chart_account_id: string | null
          cost_center_id: string | null
          created_at: string
          description: string | null
          due_date: string
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          invoice_number: string | null
          paid_amount: number
          status: string
          supplier_id: string
          supplier_name: string | null
          updated_at: string
        }
        Insert: {
          amount: number
          chart_account_id?: string | null
          cost_center_id?: string | null
          created_at?: string
          description?: string | null
          due_date: string
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          invoice_number?: string | null
          paid_amount?: number
          status?: string
          supplier_id: string
          supplier_name?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          chart_account_id?: string | null
          cost_center_id?: string | null
          created_at?: string
          description?: string | null
          due_date?: string
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          invoice_number?: string | null
          paid_amount?: number
          status?: string
          supplier_id?: string
          supplier_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ap_bills_chart_account_id_fkey"
            columns: ["chart_account_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ap_bills_cost_center_id_fkey"
            columns: ["cost_center_id"]
            isOneToOne: false
            referencedRelation: "cost_centers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ap_bills_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ap_bills_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ap_bills_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "mod_supply_fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      ar_invoices: {
        Row: {
          amount: number
          created_at: string
          due_date: string
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          order_id: string
          status: string
          updated_at: string
        }
        Insert: {
          amount: number
          created_at?: string
          due_date: string
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          order_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          due_date?: string
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          order_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ar_invoices_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ar_invoices_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ar_invoices_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          access_denied: boolean | null
          action: string
          company_id: string | null
          created_at: string
          denial_reason: string | null
          id: string
          ip_address: unknown
          module: string | null
          new_values: Json | null
          old_values: Json | null
          record_id: string | null
          session_data: Json | null
          table_name: string | null
          target_company_id: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          access_denied?: boolean | null
          action: string
          company_id?: string | null
          created_at?: string
          denial_reason?: string | null
          id?: string
          ip_address?: unknown
          module?: string | null
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string | null
          session_data?: Json | null
          table_name?: string | null
          target_company_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          access_denied?: boolean | null
          action?: string
          company_id?: string | null
          created_at?: string
          denial_reason?: string | null
          id?: string
          ip_address?: unknown
          module?: string | null
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string | null
          session_data?: Json | null
          table_name?: string | null
          target_company_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      bank_accounts: {
        Row: {
          account_number: string
          account_type: string
          agency: string | null
          bank_code: string | null
          bank_name: string
          company_id: string
          created_at: string
          current_balance: number
          id: string
          initial_balance: number
          is_active: boolean
          updated_at: string
        }
        Insert: {
          account_number: string
          account_type: string
          agency?: string | null
          bank_code?: string | null
          bank_name: string
          company_id: string
          created_at?: string
          current_balance?: number
          id?: string
          initial_balance?: number
          is_active?: boolean
          updated_at?: string
        }
        Update: {
          account_number?: string
          account_type?: string
          agency?: string | null
          bank_code?: string | null
          bank_name?: string
          company_id?: string
          created_at?: string
          current_balance?: number
          id?: string
          initial_balance?: number
          is_active?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      bank_transfers: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          description: string | null
          from_bank_account_id: string
          id: string
          status: string
          to_bank_account_id: string
          transfer_date: string
          updated_at: string
        }
        Insert: {
          amount: number
          company_id: string
          created_at?: string
          description?: string | null
          from_bank_account_id: string
          id?: string
          status?: string
          to_bank_account_id: string
          transfer_date: string
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          description?: string | null
          from_bank_account_id?: string
          id?: string
          status?: string
          to_bank_account_id?: string
          transfer_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_transfers_from_bank_account_id_fkey"
            columns: ["from_bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_transfers_to_bank_account_id_fkey"
            columns: ["to_bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          budget: number | null
          channel: string
          company_id: string
          created_at: string
          id: string
          name: string
          status: string
          updated_at: string
        }
        Insert: {
          budget?: number | null
          channel: string
          company_id: string
          created_at?: string
          id?: string
          name: string
          status?: string
          updated_at?: string
        }
        Update: {
          budget?: number | null
          channel?: string
          company_id?: string
          created_at?: string
          id?: string
          name?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaigns_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      candidates: {
        Row: {
          classification: string | null
          classification_score: number | null
          company_id: string
          created_at: string
          created_by: string
          education_level: string | null
          email: string
          experience_years: number | null
          id: string
          linkedin_profile: string | null
          name: string
          phone: string | null
          position_applied: string
          resume_file_url: string | null
          resume_url: string | null
          skills: Json | null
          source: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          classification?: string | null
          classification_score?: number | null
          company_id: string
          created_at?: string
          created_by: string
          education_level?: string | null
          email: string
          experience_years?: number | null
          id?: string
          linkedin_profile?: string | null
          name: string
          phone?: string | null
          position_applied: string
          resume_file_url?: string | null
          resume_url?: string | null
          skills?: Json | null
          source?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          classification?: string | null
          classification_score?: number | null
          company_id?: string
          created_at?: string
          created_by?: string
          education_level?: string | null
          email?: string
          experience_years?: number | null
          id?: string
          linkedin_profile?: string | null
          name?: string
          phone?: string | null
          position_applied?: string
          resume_file_url?: string | null
          resume_url?: string | null
          skills?: Json | null
          source?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_candidates_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_candidates_created_by"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_entries_deprecated: {
        Row: {
          account: string
          amount: number
          bank_account_id: string | null
          chart_account_id: string | null
          company_id: string
          cost_center_id: string | null
          created_at: string
          customer_supplier_id: string | null
          date: string
          description: string | null
          document_number: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          payment_date: string | null
          payment_method_id: string | null
          recurrence_end_date: string | null
          recurrence_type: string | null
          source_ref: string | null
          status: string
          type: string
          updated_at: string
        }
        Insert: {
          account: string
          amount: number
          bank_account_id?: string | null
          chart_account_id?: string | null
          company_id: string
          cost_center_id?: string | null
          created_at?: string
          customer_supplier_id?: string | null
          date?: string
          description?: string | null
          document_number?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          payment_date?: string | null
          payment_method_id?: string | null
          recurrence_end_date?: string | null
          recurrence_type?: string | null
          source_ref?: string | null
          status?: string
          type: string
          updated_at?: string
        }
        Update: {
          account?: string
          amount?: number
          bank_account_id?: string | null
          chart_account_id?: string | null
          company_id?: string
          cost_center_id?: string | null
          created_at?: string
          customer_supplier_id?: string | null
          date?: string
          description?: string | null
          document_number?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          payment_date?: string | null
          payment_method_id?: string | null
          recurrence_end_date?: string | null
          recurrence_type?: string | null
          source_ref?: string | null
          status?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cash_entries_bank_account_id_fkey"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_entries_chart_account_id_fkey"
            columns: ["chart_account_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_entries_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_entries_cost_center_id_fkey"
            columns: ["cost_center_id"]
            isOneToOne: false
            referencedRelation: "cost_centers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_entries_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_entries_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_entries_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      chart_of_accounts: {
        Row: {
          account_type: string
          category: string
          code: string
          company_id: string
          created_at: string
          description: string | null
          dre_classification: string | null
          dre_order: number | null
          id: string
          is_active: boolean
          name: string
          parent_id: string | null
          subcategory: string | null
          updated_at: string
        }
        Insert: {
          account_type: string
          category: string
          code: string
          company_id: string
          created_at?: string
          description?: string | null
          dre_classification?: string | null
          dre_order?: number | null
          id?: string
          is_active?: boolean
          name: string
          parent_id?: string | null
          subcategory?: string | null
          updated_at?: string
        }
        Update: {
          account_type?: string
          category?: string
          code?: string
          company_id?: string
          created_at?: string
          description?: string | null
          dre_classification?: string | null
          dre_order?: number | null
          id?: string
          is_active?: boolean
          name?: string
          parent_id?: string | null
          subcategory?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chart_of_accounts_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_rules: {
        Row: {
          base_commission_percent: number
          bonus_amount: number
          company_id: string
          created_at: string
          effective_commission_percent: number
          id: string
          is_active: boolean
          max_sales_amount: number | null
          min_sales_amount: number
          updated_at: string
        }
        Insert: {
          base_commission_percent?: number
          bonus_amount?: number
          company_id: string
          created_at?: string
          effective_commission_percent: number
          id?: string
          is_active?: boolean
          max_sales_amount?: number | null
          min_sales_amount: number
          updated_at?: string
        }
        Update: {
          base_commission_percent?: number
          bonus_amount?: number
          company_id?: string
          created_at?: string
          effective_commission_percent?: number
          id?: string
          is_active?: boolean
          max_sales_amount?: number | null
          min_sales_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commission_rules_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      commissions: {
        Row: {
          amount: number
          created_at: string
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          order_id: string
          rule: Json | null
          seller_user_id: string
          status: string
          updated_at: string
        }
        Insert: {
          amount?: number
          created_at?: string
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          order_id: string
          rule?: Json | null
          seller_user_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          order_id?: string
          rule?: Json | null
          seller_user_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commissions_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          code: string
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      content_mining_results: {
        Row: {
          company_id: string
          created_at: string
          id: string
          reference_links: string[] | null
          results: Json
          search_term: string
          tools: string[] | null
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          reference_links?: string[] | null
          results?: Json
          search_term: string
          tools?: string[] | null
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          reference_links?: string[] | null
          results?: Json
          search_term?: string
          tools?: string[] | null
          user_id?: string
        }
        Relationships: []
      }
      core_access_levels: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          name: string
          permissions: Json | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          permissions?: Json | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          permissions?: Json | null
        }
        Relationships: []
      }
      core_audit_logs: {
        Row: {
          action: string
          created_at: string | null
          details: Json | null
          id: string
          ip_address: unknown
          resource_id: string | null
          resource_type: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          details?: Json | null
          id?: string
          ip_address?: unknown
          resource_id?: string | null
          resource_type?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          details?: Json | null
          id?: string
          ip_address?: unknown
          resource_id?: string | null
          resource_type?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      core_hub_business_units: {
        Row: {
          cnpj: string | null
          code: string
          company_id: string
          created_at: string
          id: string
          metadata: Json
          name: string
          status: Database["public"]["Enums"]["core_hub_status"]
          timezone: string
          unit_type: string | null
          updated_at: string
        }
        Insert: {
          cnpj?: string | null
          code: string
          company_id: string
          created_at?: string
          id?: string
          metadata?: Json
          name: string
          status?: Database["public"]["Enums"]["core_hub_status"]
          timezone?: string
          unit_type?: string | null
          updated_at?: string
        }
        Update: {
          cnpj?: string | null
          code?: string
          company_id?: string
          created_at?: string
          id?: string
          metadata?: Json
          name?: string
          status?: Database["public"]["Enums"]["core_hub_status"]
          timezone?: string
          unit_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "core_hub_business_units_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      core_hub_companies: {
        Row: {
          cnpj: string | null
          code: string
          company_type: Database["public"]["Enums"]["core_hub_company_type"]
          created_at: string
          id: string
          legal_name: string
          metadata: Json
          org_group_id: string
          status: Database["public"]["Enums"]["core_hub_status"]
          tax_regime: string | null
          timezone: string
          trade_name: string | null
          updated_at: string
        }
        Insert: {
          cnpj?: string | null
          code: string
          company_type?: Database["public"]["Enums"]["core_hub_company_type"]
          created_at?: string
          id?: string
          legal_name: string
          metadata?: Json
          org_group_id: string
          status?: Database["public"]["Enums"]["core_hub_status"]
          tax_regime?: string | null
          timezone?: string
          trade_name?: string | null
          updated_at?: string
        }
        Update: {
          cnpj?: string | null
          code?: string
          company_type?: Database["public"]["Enums"]["core_hub_company_type"]
          created_at?: string
          id?: string
          legal_name?: string
          metadata?: Json
          org_group_id?: string
          status?: Database["public"]["Enums"]["core_hub_status"]
          tax_regime?: string | null
          timezone?: string
          trade_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "core_hub_companies_org_group_id_fkey"
            columns: ["org_group_id"]
            isOneToOne: false
            referencedRelation: "core_hub_org_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      core_hub_company_types: {
        Row: {
          code: string
          color: string | null
          created_at: string | null
          description: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          is_system: boolean | null
          metadata: Json | null
          name: string
          updated_at: string | null
        }
        Insert: {
          code: string
          color?: string | null
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          is_system?: boolean | null
          metadata?: Json | null
          name: string
          updated_at?: string | null
        }
        Update: {
          code?: string
          color?: string | null
          created_at?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          is_system?: boolean | null
          metadata?: Json | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      core_hub_design_components: {
        Row: {
          active_classes: string | null
          base_classes: string | null
          component_type: string
          created_at: string | null
          custom_css: string | null
          description: string | null
          disabled_classes: string | null
          hover_classes: string | null
          id: string
          preview_url: string | null
          theme_id: string
          updated_at: string | null
          variant: string | null
        }
        Insert: {
          active_classes?: string | null
          base_classes?: string | null
          component_type: string
          created_at?: string | null
          custom_css?: string | null
          description?: string | null
          disabled_classes?: string | null
          hover_classes?: string | null
          id?: string
          preview_url?: string | null
          theme_id: string
          updated_at?: string | null
          variant?: string | null
        }
        Update: {
          active_classes?: string | null
          base_classes?: string | null
          component_type?: string
          created_at?: string | null
          custom_css?: string | null
          description?: string | null
          disabled_classes?: string | null
          hover_classes?: string | null
          id?: string
          preview_url?: string | null
          theme_id?: string
          updated_at?: string | null
          variant?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "core_hub_design_components_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "core_hub_design_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      core_hub_design_presets: {
        Row: {
          config: Json
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          is_system: boolean | null
          name: string
          preset_type: string
          slug: string
          thumbnail_url: string | null
          updated_at: string | null
        }
        Insert: {
          config?: Json
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_system?: boolean | null
          name: string
          preset_type: string
          slug: string
          thumbnail_url?: string | null
          updated_at?: string | null
        }
        Update: {
          config?: Json
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_system?: boolean | null
          name?: string
          preset_type?: string
          slug?: string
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
          id: string
          setting_key: string
          setting_value: Json
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          setting_key: string
          setting_value?: Json
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          setting_key?: string
          setting_value?: Json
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
          id: string
          is_active: boolean | null
          is_default: boolean | null
          is_global: boolean | null
          module_id: string | null
          name: string
          parent_theme_id: string | null
          priority: number | null
          scope_set_id: string | null
          slug: string
          type: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          effective_scope?: string | null
          hub_company_id?: string | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          is_global?: boolean | null
          module_id?: string | null
          name: string
          parent_theme_id?: string | null
          priority?: number | null
          scope_set_id?: string | null
          slug: string
          type?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          effective_scope?: string | null
          hub_company_id?: string | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          is_global?: boolean | null
          module_id?: string | null
          name?: string
          parent_theme_id?: string | null
          priority?: number | null
          scope_set_id?: string | null
          slug?: string
          type?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "core_hub_design_themes_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "core_hub_design_themes_parent_theme_id_fkey"
            columns: ["parent_theme_id"]
            isOneToOne: false
            referencedRelation: "core_hub_design_themes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "core_hub_design_themes_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      core_hub_design_tokens: {
        Row: {
          category: string
          created_at: string | null
          css_variable: string | null
          description: string | null
          id: string
          subcategory: string | null
          theme_id: string
          token_name: string
          token_value: string
          updated_at: string | null
          usage_context: string | null
        }
        Insert: {
          category: string
          created_at?: string | null
          css_variable?: string | null
          description?: string | null
          id?: string
          subcategory?: string | null
          theme_id: string
          token_name: string
          token_value: string
          updated_at?: string | null
          usage_context?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          css_variable?: string | null
          description?: string | null
          id?: string
          subcategory?: string | null
          theme_id?: string
          token_name?: string
          token_value?: string
          updated_at?: string | null
          usage_context?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "core_hub_design_tokens_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "core_hub_design_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      core_hub_module_resource_scopes: {
        Row: {
          created_at: string
          domains_config: Json
          effective_scope: Database["public"]["Enums"]["core_hub_tenant_scope"]
          id: string
          inherit_mode: Database["public"]["Enums"]["core_hub_inherit_mode"]
          module_id: string
          notes: string | null
          org_group_id: string
          resource_id: string
          resource_type: string
          scope_set_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          domains_config?: Json
          effective_scope: Database["public"]["Enums"]["core_hub_tenant_scope"]
          id?: string
          inherit_mode?: Database["public"]["Enums"]["core_hub_inherit_mode"]
          module_id: string
          notes?: string | null
          org_group_id: string
          resource_id: string
          resource_type: string
          scope_set_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          domains_config?: Json
          effective_scope?: Database["public"]["Enums"]["core_hub_tenant_scope"]
          id?: string
          inherit_mode?: Database["public"]["Enums"]["core_hub_inherit_mode"]
          module_id?: string
          notes?: string | null
          org_group_id?: string
          resource_id?: string
          resource_type?: string
          scope_set_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "core_hub_module_resource_scopes_org_group_id_fkey"
            columns: ["org_group_id"]
            isOneToOne: false
            referencedRelation: "core_hub_org_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "core_hub_module_resource_scopes_scope_fk"
            columns: ["scope_set_id", "org_group_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id", "org_group_id"]
          },
        ]
      }
      core_hub_module_tenant_configs: {
        Row: {
          business_unit_id: string | null
          company_id: string | null
          config: Json
          created_at: string
          enabled: boolean
          id: string
          inherit_mode: Database["public"]["Enums"]["core_hub_inherit_mode"]
          module_id: string
          org_group_id: string | null
          scope_set_id: string | null
          tenant_scope: Database["public"]["Enums"]["core_hub_tenant_scope"]
          updated_at: string
        }
        Insert: {
          business_unit_id?: string | null
          company_id?: string | null
          config?: Json
          created_at?: string
          enabled?: boolean
          id?: string
          inherit_mode?: Database["public"]["Enums"]["core_hub_inherit_mode"]
          module_id: string
          org_group_id?: string | null
          scope_set_id?: string | null
          tenant_scope?: Database["public"]["Enums"]["core_hub_tenant_scope"]
          updated_at?: string
        }
        Update: {
          business_unit_id?: string | null
          company_id?: string | null
          config?: Json
          created_at?: string
          enabled?: boolean
          id?: string
          inherit_mode?: Database["public"]["Enums"]["core_hub_inherit_mode"]
          module_id?: string
          org_group_id?: string | null
          scope_set_id?: string | null
          tenant_scope?: Database["public"]["Enums"]["core_hub_tenant_scope"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "core_hub_module_tenant_configs_business_unit_id_fkey"
            columns: ["business_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "core_hub_module_tenant_configs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "core_hub_module_tenant_configs_org_group_id_fkey"
            columns: ["org_group_id"]
            isOneToOne: false
            referencedRelation: "core_hub_org_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "core_hub_module_tenant_configs_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      core_hub_org_groups: {
        Row: {
          code: string
          created_at: string
          id: string
          legal_name: string | null
          metadata: Json
          name: string
          status: Database["public"]["Enums"]["core_hub_status"]
          tax_id: string | null
          timezone: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          legal_name?: string | null
          metadata?: Json
          name: string
          status?: Database["public"]["Enums"]["core_hub_status"]
          tax_id?: string | null
          timezone?: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          legal_name?: string | null
          metadata?: Json
          name?: string
          status?: Database["public"]["Enums"]["core_hub_status"]
          tax_id?: string | null
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      core_hub_scope_set_members: {
        Row: {
          business_unit_id: string | null
          company_id: string | null
          created_at: string
          id: string
          org_group_id: string | null
          scope_set_id: string
        }
        Insert: {
          business_unit_id?: string | null
          company_id?: string | null
          created_at?: string
          id?: string
          org_group_id?: string | null
          scope_set_id: string
        }
        Update: {
          business_unit_id?: string | null
          company_id?: string | null
          created_at?: string
          id?: string
          org_group_id?: string | null
          scope_set_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "core_hub_scope_set_members_business_unit_id_fkey"
            columns: ["business_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "core_hub_scope_set_members_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "core_hub_scope_set_members_org_group_id_fkey"
            columns: ["org_group_id"]
            isOneToOne: false
            referencedRelation: "core_hub_org_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "core_hub_scope_set_members_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      core_hub_scope_sets: {
        Row: {
          code: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          kind: Database["public"]["Enums"]["core_hub_scope_kind"]
          metadata: Json
          name: string
          org_group_id: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          kind?: Database["public"]["Enums"]["core_hub_scope_kind"]
          metadata?: Json
          name: string
          org_group_id: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          kind?: Database["public"]["Enums"]["core_hub_scope_kind"]
          metadata?: Json
          name?: string
          org_group_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "core_hub_scope_sets_org_group_id_fkey"
            columns: ["org_group_id"]
            isOneToOne: false
            referencedRelation: "core_hub_org_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      core_hub_user_companies: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          is_default: boolean | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "core_hub_user_companies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      core_hub_user_theme_preferences: {
        Row: {
          company_theme_id: string | null
          created_at: string | null
          custom_overrides: Json | null
          global_theme_id: string | null
          id: string
          preset_density: string | null
          preset_mode: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          company_theme_id?: string | null
          created_at?: string | null
          custom_overrides?: Json | null
          global_theme_id?: string | null
          id?: string
          preset_density?: string | null
          preset_mode?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          company_theme_id?: string | null
          created_at?: string | null
          custom_overrides?: Json | null
          global_theme_id?: string | null
          id?: string
          preset_density?: string | null
          preset_mode?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "core_hub_user_theme_preferences_company_theme_id_fkey"
            columns: ["company_theme_id"]
            isOneToOne: false
            referencedRelation: "core_hub_design_themes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "core_hub_user_theme_preferences_global_theme_id_fkey"
            columns: ["global_theme_id"]
            isOneToOne: false
            referencedRelation: "core_hub_design_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      core_module_access_rules: {
        Row: {
          access_level: string
          created_at: string | null
          id: string
          module_id: string
          permissions: Json | null
          updated_at: string | null
        }
        Insert: {
          access_level: string
          created_at?: string | null
          id?: string
          module_id: string
          permissions?: Json | null
          updated_at?: string | null
        }
        Update: {
          access_level?: string
          created_at?: string | null
          id?: string
          module_id?: string
          permissions?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      core_n8n_webhook_payload_configs: {
        Row: {
          action_type: string
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          payload_template: Json
          updated_at: string | null
        }
        Insert: {
          action_type: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          payload_template?: Json
          updated_at?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          payload_template?: Json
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
          email: string
          first_name: string | null
          is_active: boolean | null
          last_name: string | null
          rejection_reason: string | null
          role: Database["public"]["Enums"]["core_user_role"] | null
          role_id: string | null
          status: string | null
          updated_at: string | null
          user_id: string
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
          email: string
          first_name?: string | null
          is_active?: boolean | null
          last_name?: string | null
          rejection_reason?: string | null
          role?: Database["public"]["Enums"]["core_user_role"] | null
          role_id?: string | null
          status?: string | null
          updated_at?: string | null
          user_id: string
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
          email?: string
          first_name?: string | null
          is_active?: boolean | null
          last_name?: string | null
          rejection_reason?: string | null
          role?: Database["public"]["Enums"]["core_user_role"] | null
          role_id?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "core_profiles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "core_user_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      core_settings: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          id: string
          is_public: boolean | null
          key: string
          updated_at: string | null
          value: Json | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_public?: boolean | null
          key: string
          updated_at?: string | null
          value?: Json | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_public?: boolean | null
          key?: string
          updated_at?: string | null
          value?: Json | null
        }
        Relationships: []
      }
      core_supabase_credentials: {
        Row: {
          access_token: string | null
          anon_key: string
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
          id: string
          is_encrypted: boolean | null
          jwt_secret: string | null
          login: string | null
          meta_url: string | null
          password: string | null
          personal_access_token: string | null
          project_id: string | null
          project_name: string | null
          project_ref: string
          publishable_key: string | null
          realtime_url: string | null
          region: string | null
          rest_url: string | null
          secret_key: string | null
          service_role_key: string | null
          storage_url: string | null
          updated_at: string | null
          updated_by: string | null
          url: string
        }
        Insert: {
          access_token?: string | null
          anon_key: string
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
          id?: string
          is_encrypted?: boolean | null
          jwt_secret?: string | null
          login?: string | null
          meta_url?: string | null
          password?: string | null
          personal_access_token?: string | null
          project_id?: string | null
          project_name?: string | null
          project_ref: string
          publishable_key?: string | null
          realtime_url?: string | null
          region?: string | null
          rest_url?: string | null
          secret_key?: string | null
          service_role_key?: string | null
          storage_url?: string | null
          updated_at?: string | null
          updated_by?: string | null
          url: string
        }
        Update: {
          access_token?: string | null
          anon_key?: string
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
          id?: string
          is_encrypted?: boolean | null
          jwt_secret?: string | null
          login?: string | null
          meta_url?: string | null
          password?: string | null
          personal_access_token?: string | null
          project_id?: string | null
          project_name?: string | null
          project_ref?: string
          publishable_key?: string | null
          realtime_url?: string | null
          region?: string | null
          rest_url?: string | null
          secret_key?: string | null
          service_role_key?: string | null
          storage_url?: string | null
          updated_at?: string | null
          updated_by?: string | null
          url?: string
        }
        Relationships: []
      }
      core_supabase_credentials_audit: {
        Row: {
          action: string
          created_at: string | null
          credential_id: string | null
          details: Json | null
          field_name: string | null
          id: string
          ip_address: string | null
          new_value: string | null
          old_value: string | null
          user_agent: string | null
          user_email: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          credential_id?: string | null
          details?: Json | null
          field_name?: string | null
          id?: string
          ip_address?: string | null
          new_value?: string | null
          old_value?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          credential_id?: string | null
          details?: Json | null
          field_name?: string | null
          id?: string
          ip_address?: string | null
          new_value?: string | null
          old_value?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "core_supabase_credentials_audit_credential_id_fkey"
            columns: ["credential_id"]
            isOneToOne: false
            referencedRelation: "core_supabase_credentials"
            referencedColumns: ["id"]
          },
        ]
      }
      core_user_companies: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          is_default: boolean | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "core_user_companies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      core_user_roles: {
        Row: {
          access_level: number
          created_at: string | null
          description: string | null
          id: string
          is_custom: boolean
          is_system: boolean
          name: string
          permissions: Json | null
          updated_at: string | null
        }
        Insert: {
          access_level?: number
          created_at?: string | null
          description?: string | null
          id?: string
          is_custom?: boolean
          is_system?: boolean
          name: string
          permissions?: Json | null
          updated_at?: string | null
        }
        Update: {
          access_level?: number
          created_at?: string | null
          description?: string | null
          id?: string
          is_custom?: boolean
          is_system?: boolean
          name?: string
          permissions?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      cost_centers: {
        Row: {
          code: string
          company_id: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          parent_id: string | null
          updated_at: string
        }
        Insert: {
          code: string
          company_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          parent_id?: string | null
          updated_at?: string
        }
        Update: {
          code?: string
          company_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          parent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cost_centers_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "cost_centers"
            referencedColumns: ["id"]
          },
        ]
      }
      cost_profiles: {
        Row: {
          card_fee_percent: number | null
          channel: string | null
          commission_percent: number | null
          company_id: string
          created_at: string | null
          freight_cost: number | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          logistics_out_cost: number | null
          loss_percent: number | null
          marketplace_fee_percent: number | null
          product_id: string | null
          purchase_cost: number
          purchase_unit: string
          tax_out_percent: number | null
          updated_at: string | null
        }
        Insert: {
          card_fee_percent?: number | null
          channel?: string | null
          commission_percent?: number | null
          company_id: string
          created_at?: string | null
          freight_cost?: number | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          logistics_out_cost?: number | null
          loss_percent?: number | null
          marketplace_fee_percent?: number | null
          product_id?: string | null
          purchase_cost: number
          purchase_unit: string
          tax_out_percent?: number | null
          updated_at?: string | null
        }
        Update: {
          card_fee_percent?: number | null
          channel?: string | null
          commission_percent?: number | null
          company_id?: string
          created_at?: string | null
          freight_cost?: number | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          logistics_out_cost?: number | null
          loss_percent?: number | null
          marketplace_fee_percent?: number | null
          product_id?: string | null
          purchase_cost?: number
          purchase_unit?: string
          tax_out_percent?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cost_profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cost_profiles_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cost_profiles_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cost_profiles_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "pricing_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cost_profiles_purchase_unit_fkey"
            columns: ["purchase_unit"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["code"]
          },
        ]
      }
      customer_interactions: {
        Row: {
          company_id: string
          created_at: string
          customer_email: string | null
          customer_name: string
          customer_phone: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          interaction_type: string
          notes: string | null
          priority: string
          status: string
          subject: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          customer_email?: string | null
          customer_name: string
          customer_phone?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          interaction_type: string
          notes?: string | null
          priority?: string
          status?: string
          subject?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          interaction_type?: string
          notes?: string | null
          priority?: string
          status?: string
          subject?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_interactions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_interactions_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_interactions_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
      }
      customers_deprecated: {
        Row: {
          address: string | null
          block: string | null
          city: string | null
          company_id: string
          condominium: string | null
          created_at: string
          customer_type: string
          document: string | null
          email: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          km: string | null
          lot: string | null
          name: string
          neighborhood: string | null
          number: string | null
          phone: string | null
          street_name: string | null
          street_type: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          block?: string | null
          city?: string | null
          company_id: string
          condominium?: string | null
          created_at?: string
          customer_type?: string
          document?: string | null
          email?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          km?: string | null
          lot?: string | null
          name: string
          neighborhood?: string | null
          number?: string | null
          phone?: string | null
          street_name?: string | null
          street_type?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          block?: string | null
          city?: string | null
          company_id?: string
          condominium?: string | null
          created_at?: string
          customer_type?: string
          document?: string | null
          email?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          km?: string | null
          lot?: string | null
          name?: string
          neighborhood?: string | null
          number?: string | null
          phone?: string | null
          street_name?: string | null
          street_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
      }
      dashboard_metrics: {
        Row: {
          company_id: string
          created_at: string
          daily_revenue: number | null
          daily_revenue_change: number | null
          id: string
          interactions: number | null
          interactions_change: number | null
          metric_date: string
          monthly_target_progress: number | null
          orders: number | null
          orders_change: number | null
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          daily_revenue?: number | null
          daily_revenue_change?: number | null
          id?: string
          interactions?: number | null
          interactions_change?: number | null
          metric_date: string
          monthly_target_progress?: number | null
          orders?: number | null
          orders_change?: number | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          daily_revenue?: number | null
          daily_revenue_change?: number | null
          id?: string
          interactions?: number | null
          interactions_change?: number | null
          metric_date?: string
          monthly_target_progress?: number | null
          orders?: number | null
          orders_change?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dashboard_metrics_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_time_tracking: {
        Row: {
          break_end_time: string | null
          break_start_time: string | null
          check_in_time: string | null
          check_out_time: string | null
          company_id: string
          created_at: string
          date: string
          id: string
          notes: string | null
          overtime_hours: number
          status: string
          total_hours: number | null
          user_id: string
        }
        Insert: {
          break_end_time?: string | null
          break_start_time?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          company_id: string
          created_at?: string
          date: string
          id?: string
          notes?: string | null
          overtime_hours?: number
          status?: string
          total_hours?: number | null
          user_id: string
        }
        Update: {
          break_end_time?: string | null
          break_start_time?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          company_id?: string
          created_at?: string
          date?: string
          id?: string
          notes?: string | null
          overtime_hours?: number
          status?: string
          total_hours?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_time_tracking_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      fixed_expenses: {
        Row: {
          category: string
          company_id: string
          created_at: string | null
          description: string
          id: string
          is_active: boolean | null
          monthly_amount: number
          updated_at: string | null
        }
        Insert: {
          category: string
          company_id: string
          created_at?: string | null
          description: string
          id?: string
          is_active?: boolean | null
          monthly_amount?: number
          updated_at?: string | null
        }
        Update: {
          category?: string
          company_id?: string
          created_at?: string | null
          description?: string
          id?: string
          is_active?: boolean | null
          monthly_amount?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fixed_expenses_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      furniture_bom_items: {
        Row: {
          company_id: string
          created_at: string | null
          formula: string | null
          id: string
          material_id: string | null
          model_id: string | null
          notes: string | null
          qty: number
          unit: string
          updated_at: string | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          formula?: string | null
          id?: string
          material_id?: string | null
          model_id?: string | null
          notes?: string | null
          qty: number
          unit: string
          updated_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          formula?: string | null
          id?: string
          material_id?: string | null
          model_id?: string | null
          notes?: string | null
          qty?: number
          unit?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "furniture_bom_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "furniture_bom_items_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "furniture_materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "furniture_bom_items_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "furniture_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "furniture_bom_items_unit_fkey"
            columns: ["unit"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["code"]
          },
        ]
      }
      furniture_materials: {
        Row: {
          active: boolean | null
          category: string | null
          code: string | null
          company_id: string
          created_at: string | null
          id: string
          name: string
          unit: string
          unit_cost: number
          updated_at: string | null
          wastage_percent: number | null
        }
        Insert: {
          active?: boolean | null
          category?: string | null
          code?: string | null
          company_id: string
          created_at?: string | null
          id?: string
          name: string
          unit: string
          unit_cost: number
          updated_at?: string | null
          wastage_percent?: number | null
        }
        Update: {
          active?: boolean | null
          category?: string | null
          code?: string | null
          company_id?: string
          created_at?: string | null
          id?: string
          name?: string
          unit?: string
          unit_cost?: number
          updated_at?: string | null
          wastage_percent?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "furniture_materials_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "furniture_materials_unit_fkey"
            columns: ["unit"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["code"]
          },
        ]
      }
      furniture_models: {
        Row: {
          active: boolean | null
          base_unit: string | null
          code: string | null
          company_id: string
          created_at: string | null
          id: string
          name: string
          notes: string | null
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          base_unit?: string | null
          code?: string | null
          company_id: string
          created_at?: string | null
          id?: string
          name: string
          notes?: string | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          base_unit?: string | null
          code?: string | null
          company_id?: string
          created_at?: string | null
          id?: string
          name?: string
          notes?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "furniture_models_base_unit_fkey"
            columns: ["base_unit"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "furniture_models_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      furniture_operations: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          name: string
          notes: string | null
          setup_min: number | null
          std_time_min: number
          updated_at: string | null
          work_center_id: string | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          name: string
          notes?: string | null
          setup_min?: number | null
          std_time_min: number
          updated_at?: string | null
          work_center_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          name?: string
          notes?: string | null
          setup_min?: number | null
          std_time_min?: number
          updated_at?: string | null
          work_center_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "furniture_operations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "furniture_operations_work_center_id_fkey"
            columns: ["work_center_id"]
            isOneToOne: false
            referencedRelation: "furniture_work_centers"
            referencedColumns: ["id"]
          },
        ]
      }
      furniture_price_list_items: {
        Row: {
          calc_snapshot: Json | null
          created_at: string | null
          id: string
          model_id: string | null
          price_list_id: string | null
          sell_unit: string | null
          suggested_price: number | null
          updated_at: string | null
        }
        Insert: {
          calc_snapshot?: Json | null
          created_at?: string | null
          id?: string
          model_id?: string | null
          price_list_id?: string | null
          sell_unit?: string | null
          suggested_price?: number | null
          updated_at?: string | null
        }
        Update: {
          calc_snapshot?: Json | null
          created_at?: string | null
          id?: string
          model_id?: string | null
          price_list_id?: string | null
          sell_unit?: string | null
          suggested_price?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "furniture_price_list_items_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "furniture_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "furniture_price_list_items_price_list_id_fkey"
            columns: ["price_list_id"]
            isOneToOne: false
            referencedRelation: "furniture_price_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "furniture_price_list_items_sell_unit_fkey"
            columns: ["sell_unit"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["code"]
          },
        ]
      }
      furniture_price_lists: {
        Row: {
          channel: string | null
          company_id: string
          created_at: string | null
          id: string
          name: string
          updated_at: string | null
        }
        Insert: {
          channel?: string | null
          company_id: string
          created_at?: string | null
          id?: string
          name: string
          updated_at?: string | null
        }
        Update: {
          channel?: string | null
          company_id?: string
          created_at?: string | null
          id?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "furniture_price_lists_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      furniture_pricing_policies: {
        Row: {
          card_fee_percent: number | null
          channel: string | null
          commission_percent: number | null
          company_id: string
          created_at: string | null
          id: string
          logistics_out_cost: number | null
          marketplace_fee_percent: number | null
          min_mc_percent: number | null
          model_id: string | null
          rounding_rule: string | null
          target_margin_percent: number | null
          tax_out_percent: number | null
          updated_at: string | null
        }
        Insert: {
          card_fee_percent?: number | null
          channel?: string | null
          commission_percent?: number | null
          company_id: string
          created_at?: string | null
          id?: string
          logistics_out_cost?: number | null
          marketplace_fee_percent?: number | null
          min_mc_percent?: number | null
          model_id?: string | null
          rounding_rule?: string | null
          target_margin_percent?: number | null
          tax_out_percent?: number | null
          updated_at?: string | null
        }
        Update: {
          card_fee_percent?: number | null
          channel?: string | null
          commission_percent?: number | null
          company_id?: string
          created_at?: string | null
          id?: string
          logistics_out_cost?: number | null
          marketplace_fee_percent?: number | null
          min_mc_percent?: number | null
          model_id?: string | null
          rounding_rule?: string | null
          target_margin_percent?: number | null
          tax_out_percent?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "furniture_pricing_policies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "furniture_pricing_policies_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "furniture_models"
            referencedColumns: ["id"]
          },
        ]
      }
      furniture_routings: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          model_id: string | null
          notes: string | null
          operation_id: string | null
          sequence: number
          setup_min_override: number | null
          std_time_min_override: number | null
          updated_at: string | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          model_id?: string | null
          notes?: string | null
          operation_id?: string | null
          sequence: number
          setup_min_override?: number | null
          std_time_min_override?: number | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          model_id?: string | null
          notes?: string | null
          operation_id?: string | null
          sequence?: number
          setup_min_override?: number | null
          std_time_min_override?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "furniture_routings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "furniture_routings_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "furniture_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "furniture_routings_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: false
            referencedRelation: "furniture_operations"
            referencedColumns: ["id"]
          },
        ]
      }
      furniture_service_catalog: {
        Row: {
          active: boolean | null
          base_unit: string | null
          code: string | null
          company_id: string
          created_at: string | null
          id: string
          material_package_id: string | null
          material_package_qty: number | null
          name: string
          notes: string | null
          std_time_min: number
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          base_unit?: string | null
          code?: string | null
          company_id: string
          created_at?: string | null
          id?: string
          material_package_id?: string | null
          material_package_qty?: number | null
          name: string
          notes?: string | null
          std_time_min: number
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          base_unit?: string | null
          code?: string | null
          company_id?: string
          created_at?: string | null
          id?: string
          material_package_id?: string | null
          material_package_qty?: number | null
          name?: string
          notes?: string | null
          std_time_min?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "furniture_service_catalog_base_unit_fkey"
            columns: ["base_unit"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "furniture_service_catalog_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "furniture_service_catalog_material_package_id_fkey"
            columns: ["material_package_id"]
            isOneToOne: false
            referencedRelation: "furniture_materials"
            referencedColumns: ["id"]
          },
        ]
      }
      furniture_work_centers: {
        Row: {
          active: boolean | null
          company_id: string
          cost_center: string | null
          created_at: string | null
          hourly_rate_labor: number
          hourly_rate_machine: number | null
          id: string
          name: string
          oee_efficiency: number | null
          overhead_mode: string | null
          overhead_value: number | null
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          company_id: string
          cost_center?: string | null
          created_at?: string | null
          hourly_rate_labor: number
          hourly_rate_machine?: number | null
          id?: string
          name: string
          oee_efficiency?: number | null
          overhead_mode?: string | null
          overhead_value?: number | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          company_id?: string
          cost_center?: string | null
          created_at?: string | null
          hourly_rate_labor?: number
          hourly_rate_machine?: number | null
          id?: string
          name?: string
          oee_efficiency?: number | null
          overhead_mode?: string | null
          overhead_value?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "furniture_work_centers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      generated_copies: {
        Row: {
          company_id: string
          copy_type: string
          created_at: string
          explanation: string | null
          generated_text: string
          id: string
          objective: string
          product_info: string | null
          tags: Json | null
          user_id: string
        }
        Insert: {
          company_id: string
          copy_type: string
          created_at?: string
          explanation?: string | null
          generated_text: string
          id?: string
          objective: string
          product_info?: string | null
          tags?: Json | null
          user_id: string
        }
        Update: {
          company_id?: string
          copy_type?: string
          created_at?: string
          explanation?: string | null
          generated_text?: string
          id?: string
          objective?: string
          product_info?: string | null
          tags?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "generated_copies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      generated_creatives: {
        Row: {
          carousel_images: string[] | null
          company_id: string
          created_at: string
          creative_type: string
          description: string
          format: string
          headline: string | null
          id: string
          image_url: string | null
          modification_request: string | null
          style: string | null
          user_id: string
          video_url: string | null
        }
        Insert: {
          carousel_images?: string[] | null
          company_id: string
          created_at?: string
          creative_type: string
          description: string
          format: string
          headline?: string | null
          id?: string
          image_url?: string | null
          modification_request?: string | null
          style?: string | null
          user_id: string
          video_url?: string | null
        }
        Update: {
          carousel_images?: string[] | null
          company_id?: string
          created_at?: string
          creative_type?: string
          description?: string
          format?: string
          headline?: string | null
          id?: string
          image_url?: string | null
          modification_request?: string | null
          style?: string | null
          user_id?: string
          video_url?: string | null
        }
        Relationships: []
      }
      grades: {
        Row: {
          active: boolean | null
          company_id: string
          created_at: string | null
          description: string | null
          id: string
          name: string
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          company_id: string
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          company_id?: string
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "grades_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_employee_history: {
        Row: {
          attachments: Json | null
          company_id: string
          created_at: string | null
          created_by: string | null
          description: string | null
          employee_id: string
          entry_type: string
          event_date: string
          id: string
          metadata: Json | null
          severity: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          attachments?: Json | null
          company_id: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          employee_id: string
          entry_type: string
          event_date?: string
          id?: string
          metadata?: Json | null
          severity?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          attachments?: Json | null
          company_id?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          employee_id?: string
          entry_type?: string
          event_date?: string
          id?: string
          metadata?: Json | null
          severity?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hr_employee_history_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hr_employee_history_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "mod_rh_funcionarios"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_atendimento_integracao_configs: {
        Row: {
          company_id: string
          config_data: Json
          created_at: string
          id: string
          integration_type: string
          is_active: boolean
          updated_at: string
        }
        Insert: {
          company_id: string
          config_data?: Json
          created_at?: string
          id?: string
          integration_type: string
          is_active?: boolean
          updated_at?: string
        }
        Update: {
          company_id?: string
          config_data?: Json
          created_at?: string
          id?: string
          integration_type?: string
          is_active?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      interview_answers: {
        Row: {
          answer: string | null
          created_at: string
          id: string
          interview_id: string
          interviewer_notes: string | null
          question_id: string
          score: number | null
        }
        Insert: {
          answer?: string | null
          created_at?: string
          id?: string
          interview_id: string
          interviewer_notes?: string | null
          question_id: string
          score?: number | null
        }
        Update: {
          answer?: string | null
          created_at?: string
          id?: string
          interview_id?: string
          interviewer_notes?: string | null
          question_id?: string
          score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_answers_interview"
            columns: ["interview_id"]
            isOneToOne: false
            referencedRelation: "interviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_answers_question"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "interview_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_questions: {
        Row: {
          category: string
          created_at: string
          id: string
          interview_type: string
          is_active: boolean | null
          question: string
          weight: number | null
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          interview_type: string
          is_active?: boolean | null
          question: string
          weight?: number | null
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          interview_type?: string
          is_active?: boolean | null
          question?: string
          weight?: number | null
        }
        Relationships: []
      }
      interviews: {
        Row: {
          approved: boolean | null
          candidate_id: string
          company_id: string
          created_at: string
          duration_minutes: number | null
          id: string
          interview_type: string
          interviewer_id: string
          location: string | null
          meeting_link: string | null
          notes: string | null
          scheduled_date: string
          score: number | null
          status: string | null
          updated_at: string
        }
        Insert: {
          approved?: boolean | null
          candidate_id: string
          company_id: string
          created_at?: string
          duration_minutes?: number | null
          id?: string
          interview_type: string
          interviewer_id: string
          location?: string | null
          meeting_link?: string | null
          notes?: string | null
          scheduled_date: string
          score?: number | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          approved?: boolean | null
          candidate_id?: string
          company_id?: string
          created_at?: string
          duration_minutes?: number | null
          id?: string
          interview_type?: string
          interviewer_id?: string
          location?: string | null
          meeting_link?: string | null
          notes?: string | null
          scheduled_date?: string
          score?: number | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_interviews_candidate"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_interviews_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_interviews_interviewer"
            columns: ["interviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      marketing_ads_integrations: {
        Row: {
          access_token: string | null
          account_id: string | null
          client_id: string | null
          client_secret: string | null
          company_id: string
          created_at: string
          id: string
          is_active: boolean | null
          last_sync_at: string | null
          platform: string
          sync_error: string | null
          sync_status: string | null
          updated_at: string
        }
        Insert: {
          access_token?: string | null
          account_id?: string | null
          client_id?: string | null
          client_secret?: string | null
          company_id: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          last_sync_at?: string | null
          platform: string
          sync_error?: string | null
          sync_status?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          account_id?: string | null
          client_id?: string | null
          client_secret?: string | null
          company_id?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          last_sync_at?: string | null
          platform?: string
          sync_error?: string | null
          sync_status?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      marketing_strategies: {
        Row: {
          budget: number | null
          company_id: string
          created_at: string
          duration: string | null
          id: string
          objective: string
          product_info: string | null
          strategy_content: Json
          target_audience: string | null
          user_id: string
        }
        Insert: {
          budget?: number | null
          company_id: string
          created_at?: string
          duration?: string | null
          id?: string
          objective: string
          product_info?: string | null
          strategy_content: Json
          target_audience?: string | null
          user_id: string
        }
        Update: {
          budget?: number | null
          company_id?: string
          created_at?: string
          duration?: string | null
          id?: string
          objective?: string
          product_info?: string | null
          strategy_content?: Json
          target_audience?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_strategies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_tracking_events: {
        Row: {
          campaign_id: string | null
          company_id: string
          conversion_value: number | null
          created_at: string
          event_type: string
          id: string
          ip_address: unknown
          lead_id: string | null
          metadata: Json | null
          page_url: string | null
          referrer: string | null
          session_id: string | null
          source: string
          user_agent: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        Insert: {
          campaign_id?: string | null
          company_id: string
          conversion_value?: number | null
          created_at?: string
          event_type: string
          id?: string
          ip_address?: unknown
          lead_id?: string | null
          metadata?: Json | null
          page_url?: string | null
          referrer?: string | null
          session_id?: string | null
          source: string
          user_agent?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          campaign_id?: string | null
          company_id?: string
          conversion_value?: number | null
          created_at?: string
          event_type?: string
          id?: string
          ip_address?: unknown
          lead_id?: string | null
          metadata?: Json | null
          page_url?: string | null
          referrer?: string | null
          session_id?: string | null
          source?: string
          user_agent?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketing_tracking_events_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "mod_marketing_campanhas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_tracking_events_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "mod_marketing_leads_deprecated"
            referencedColumns: ["id"]
          },
        ]
      }
      mass_campaigns: {
        Row: {
          created_at: string | null
          failed_count: number | null
          hub_company_id: string
          id: string
          leads_count: number | null
          message_template: string
          name: string
          scheduled_for: string | null
          sent_count: number | null
          status: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          failed_count?: number | null
          hub_company_id: string
          id?: string
          leads_count?: number | null
          message_template: string
          name: string
          scheduled_for?: string | null
          sent_count?: number | null
          status?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          failed_count?: number | null
          hub_company_id?: string
          id?: string
          leads_count?: number | null
          message_template?: string
          name?: string
          scheduled_for?: string | null
          sent_count?: number | null
          status?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mass_campaigns_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      milestones: {
        Row: {
          completion_percentage: number | null
          created_at: string | null
          description: string | null
          goal_id: string
          hub_company_id: string
          id: string
          status: string
          target_date: string
          title: string
          updated_at: string | null
        }
        Insert: {
          completion_percentage?: number | null
          created_at?: string | null
          description?: string | null
          goal_id: string
          hub_company_id: string
          id?: string
          status?: string
          target_date: string
          title: string
          updated_at?: string | null
        }
        Update: {
          completion_percentage?: number | null
          created_at?: string | null
          description?: string | null
          goal_id?: string
          hub_company_id?: string
          id?: string
          status?: string
          target_date?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "milestones_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "strategic_goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "milestones_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_atendimento_chat_conversations: {
        Row: {
          assigned_to: string | null
          company_id: string | null
          contact_avatar_url: string | null
          contact_name: string | null
          contact_phone: string
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id: string
          instance_id: string | null
          is_global: boolean | null
          last_message: string | null
          last_message_at: string | null
          metadata: Json | null
          negocio_id: string | null
          scope_set_id: string | null
          status: string | null
          tags: string[] | null
          unread_count: number | null
          updated_at: string | null
          whatsapp_id: string
        }
        Insert: {
          assigned_to?: string | null
          company_id?: string | null
          contact_avatar_url?: string | null
          contact_name?: string | null
          contact_phone: string
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id?: string
          instance_id?: string | null
          is_global?: boolean | null
          last_message?: string | null
          last_message_at?: string | null
          metadata?: Json | null
          negocio_id?: string | null
          scope_set_id?: string | null
          status?: string | null
          tags?: string[] | null
          unread_count?: number | null
          updated_at?: string | null
          whatsapp_id: string
        }
        Update: {
          assigned_to?: string | null
          company_id?: string | null
          contact_avatar_url?: string | null
          contact_name?: string | null
          contact_phone?: string
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string
          id?: string
          instance_id?: string | null
          is_global?: boolean | null
          last_message?: string | null
          last_message_at?: string | null
          metadata?: Json | null
          negocio_id?: string | null
          scope_set_id?: string | null
          status?: string | null
          tags?: string[] | null
          unread_count?: number | null
          updated_at?: string | null
          whatsapp_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_chat_conversation_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_chat_conversations_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "core_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_chat_conversations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_crm_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_chat_conversations_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_chat_conversations_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "vw_whatsapp_incomplete_setups"
            referencedColumns: ["instance_id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_chat_conversations_negocio_id_fkey"
            columns: ["negocio_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_crm_negocios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_chat_conversations_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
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
          hub_company_id: string
          id: string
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
          whatsapp_message_id: string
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
          hub_company_id: string
          id?: string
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
          whatsapp_message_id: string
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
          hub_company_id?: string
          id?: string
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
          whatsapp_message_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_chat_conversatio_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_chat_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_chat_conversations__scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_chat_conversations_m_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_chat_conversations_m_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "vw_whatsapp_incomplete_setups"
            referencedColumns: ["instance_id"]
          },
        ]
      }
      mod_comercial_atendimento_client_profiles: {
        Row: {
          client_id: string
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id: string
          is_global: boolean | null
          profile_data: Json | null
          scope_set_id: string | null
          updated_at: string | null
        }
        Insert: {
          client_id: string
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id?: string
          is_global?: boolean | null
          profile_data?: Json | null
          scope_set_id?: string | null
          updated_at?: string | null
        }
        Update: {
          client_id?: string
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string
          id?: string
          is_global?: boolean | null
          profile_data?: Json | null
          scope_set_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_client_profiles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_client_profiles_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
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
          hub_company_id: string
          id: string
          import_source: string | null
          is_global: boolean | null
          metadata: Json | null
          name: string
          phone: string
          scope_set_id: string | null
          updated_at: string | null
          user_id: string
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
          hub_company_id: string
          id?: string
          import_source?: string | null
          is_global?: boolean | null
          metadata?: Json | null
          name: string
          phone: string
          scope_set_id?: string | null
          updated_at?: string | null
          user_id: string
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
          hub_company_id?: string
          id?: string
          import_source?: string | null
          is_global?: boolean | null
          metadata?: Json | null
          name?: string
          phone?: string
          scope_set_id?: string | null
          updated_at?: string | null
          user_id?: string
          whatsapp_contact_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_clients_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_clients_whatsapp_contact_id_fkey"
            columns: ["whatsapp_contact_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_whatsapp_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_clients_whatsapp_contact_id_fkey"
            columns: ["whatsapp_contact_id"]
            isOneToOne: false
            referencedRelation: "vw_whatsapp_contacts_with_scope"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_atendimento_conversation_channels: {
        Row: {
          channel_data: Json | null
          channel_type: string
          conversation_id: string
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id: string
          is_global: boolean | null
          scope_set_id: string | null
        }
        Insert: {
          channel_data?: Json | null
          channel_type: string
          conversation_id: string
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id?: string
          is_global?: boolean | null
          scope_set_id?: string | null
        }
        Update: {
          channel_data?: Json | null
          channel_type?: string
          conversation_id?: string
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string
          id?: string
          is_global?: boolean | null
          scope_set_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_conversation_cha_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_chat_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_conversation_channe_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_atendimento_conversation_logs: {
        Row: {
          action_type: string
          conversation_id: string
          created_at: string | null
          created_by: string
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id: string
          is_global: boolean | null
          metadata: Json | null
          scope_set_id: string | null
        }
        Insert: {
          action_type: string
          conversation_id: string
          created_at?: string | null
          created_by: string
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id?: string
          is_global?: boolean | null
          metadata?: Json | null
          scope_set_id?: string | null
        }
        Update: {
          action_type?: string
          conversation_id?: string
          created_at?: string | null
          created_by?: string
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string
          id?: string
          is_global?: boolean | null
          metadata?: Json | null
          scope_set_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_conversation_log_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_chat_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_conversation_logs_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_atendimento_conversation_participants: {
        Row: {
          conversation_id: string
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id: string
          is_global: boolean | null
          joined_at: string | null
          left_at: string | null
          scope_set_id: string | null
          user_id: string
        }
        Insert: {
          conversation_id: string
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id?: string
          is_global?: boolean | null
          joined_at?: string | null
          left_at?: string | null
          scope_set_id?: string | null
          user_id: string
        }
        Update: {
          conversation_id?: string
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string
          id?: string
          is_global?: boolean | null
          joined_at?: string | null
          left_at?: string | null
          scope_set_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_conversation_par_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_chat_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_conversation_partic_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_atendimento_whatsapp_contacts: {
        Row: {
          client_id: string | null
          conversation_id: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          ev_created_at: string | null
          ev_id: string
          ev_instance_id: string | null
          ev_is_group: boolean | null
          ev_is_saved: boolean | null
          ev_profile_pic_url: string | null
          ev_push_name: string | null
          ev_remote_jid: string
          ev_type: string | null
          ev_updated_at: string | null
          hub_company_id: string
          id: string
          import_source: string | null
          instance_id: string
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
          ev_id: string
          ev_instance_id?: string | null
          ev_is_group?: boolean | null
          ev_is_saved?: boolean | null
          ev_profile_pic_url?: string | null
          ev_push_name?: string | null
          ev_remote_jid: string
          ev_type?: string | null
          ev_updated_at?: string | null
          hub_company_id: string
          id?: string
          import_source?: string | null
          instance_id: string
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
          ev_id?: string
          ev_instance_id?: string | null
          ev_is_group?: boolean | null
          ev_is_saved?: boolean | null
          ev_profile_pic_url?: string | null
          ev_push_name?: string | null
          ev_remote_jid?: string
          ev_type?: string | null
          ev_updated_at?: string | null
          hub_company_id?: string
          id?: string
          import_source?: string | null
          instance_id?: string
          is_active?: boolean | null
          last_seen_at?: string | null
          metadata?: Json | null
          notes?: string | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_contact_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_chat_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_contacts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_contacts_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_contacts_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_contacts_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "vw_whatsapp_incomplete_setups"
            referencedColumns: ["instance_id"]
          },
        ]
      }
      mod_comercial_atendimento_whatsapp_contacts_history: {
        Row: {
          change_type: string
          changed_at: string | null
          changed_by: string | null
          changed_fields: string[] | null
          contact_id: string
          id: string
          new_data: Json | null
          old_data: Json | null
        }
        Insert: {
          change_type: string
          changed_at?: string | null
          changed_by?: string | null
          changed_fields?: string[] | null
          contact_id: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
        }
        Update: {
          change_type?: string
          changed_at?: string | null
          changed_by?: string | null
          changed_fields?: string[] | null
          contact_id?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_contacts_his_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_whatsapp_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_contacts_his_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "vw_whatsapp_contacts_with_scope"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_atendimento_whatsapp_import_logs: {
        Row: {
          completed_at: string | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id: string
          import_type: string
          instance_id: string | null
          is_global: boolean | null
          metadata: Json | null
          scope_set_id: string | null
          status: string | null
          total_imported: number | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id?: string
          import_type: string
          instance_id?: string | null
          is_global?: boolean | null
          metadata?: Json | null
          scope_set_id?: string | null
          status?: string | null
          total_imported?: number | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string
          id?: string
          import_type?: string
          instance_id?: string | null
          is_global?: boolean | null
          metadata?: Json | null
          scope_set_id?: string | null
          status?: string | null
          total_imported?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_import_log_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_import_logs_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_import_logs_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "vw_whatsapp_incomplete_setups"
            referencedColumns: ["instance_id"]
          },
        ]
      }
      mod_comercial_atendimento_whatsapp_import_settings: {
        Row: {
          auto_import: boolean | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          filters: Json | null
          hub_company_id: string
          id: string
          import_interval: number | null
          instance_id: string
          is_global: boolean | null
          scope_set_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          auto_import?: boolean | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          filters?: Json | null
          hub_company_id: string
          id?: string
          import_interval?: number | null
          instance_id: string
          is_global?: boolean | null
          scope_set_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          auto_import?: boolean | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          filters?: Json | null
          hub_company_id?: string
          id?: string
          import_interval?: number | null
          instance_id?: string
          is_global?: boolean | null
          scope_set_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_import_set_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_import_sett_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_import_sett_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "vw_whatsapp_incomplete_setups"
            referencedColumns: ["instance_id"]
          },
        ]
      }
      mod_comercial_atendimento_whatsapp_instances: {
        Row: {
          created_at: string | null
          created_by: string
          effective_scope: Database["public"]["Enums"]["hub_tenant_scope"]
          hub_company_id: string | null
          id: string
          import_source: string | null
          instance_id: string | null
          instance_key: string
          instance_name: string
          is_active: boolean | null
          is_global: boolean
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
          created_by: string
          effective_scope?: Database["public"]["Enums"]["hub_tenant_scope"]
          hub_company_id?: string | null
          id?: string
          import_source?: string | null
          instance_id?: string | null
          instance_key: string
          instance_name: string
          is_active?: boolean | null
          is_global?: boolean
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
          created_by?: string
          effective_scope?: Database["public"]["Enums"]["hub_tenant_scope"]
          hub_company_id?: string | null
          id?: string
          import_source?: string | null
          instance_id?: string | null
          instance_key?: string
          instance_name?: string
          is_active?: boolean | null
          is_global?: boolean
          phone_number?: string | null
          qr_code?: string | null
          scope_set_id?: string | null
          setup_completed?: boolean | null
          status?: string | null
          updated_at?: string | null
          webhook_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_instance_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_instances_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_atendimento_whatsapp_integrations: {
        Row: {
          api_url: string
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id: string
          instance_key: string
          integration_name: string
          is_active: boolean | null
          is_global: boolean | null
          scope_set_id: string | null
          updated_at: string | null
          user_id: string
          webhook_url: string | null
        }
        Insert: {
          api_url: string
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id?: string
          instance_key: string
          integration_name: string
          is_active?: boolean | null
          is_global?: boolean | null
          scope_set_id?: string | null
          updated_at?: string | null
          user_id: string
          webhook_url?: string | null
        }
        Update: {
          api_url?: string
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string
          id?: string
          instance_key?: string
          integration_name?: string
          is_active?: boolean | null
          is_global?: boolean | null
          scope_set_id?: string | null
          updated_at?: string | null
          user_id?: string
          webhook_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_integratio_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_atendimento_whatsapp_metrics: {
        Row: {
          avg_response_time_seconds: number | null
          conversations_closed: number | null
          conversations_opened: number | null
          created_at: string | null
          date: string
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id: string
          instance_id: string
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
          date?: string
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id?: string
          instance_id: string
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
          date?: string
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string
          id?: string
          instance_id?: string
          is_global?: boolean | null
          messages_received?: number | null
          messages_sent?: number | null
          scope_set_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_metrics_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_metrics_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "vw_whatsapp_incomplete_setups"
            referencedColumns: ["instance_id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_metrics_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_atendimento_whatsapp_n8n_logs: {
        Row: {
          action_type: string
          created_at: string | null
          duration_ms: number | null
          error_message: string | null
          hub_company_id: string
          id: string
          instance_id: string | null
          request_payload: Json
          response_payload: Json | null
          setup_id: string | null
          status_code: number | null
          success: boolean | null
        }
        Insert: {
          action_type: string
          created_at?: string | null
          duration_ms?: number | null
          error_message?: string | null
          hub_company_id: string
          id?: string
          instance_id?: string | null
          request_payload?: Json
          response_payload?: Json | null
          setup_id?: string | null
          status_code?: number | null
          success?: boolean | null
        }
        Update: {
          action_type?: string
          created_at?: string | null
          duration_ms?: number | null
          error_message?: string | null
          hub_company_id?: string
          id?: string
          instance_id?: string | null
          request_payload?: Json
          response_payload?: Json | null
          setup_id?: string | null
          status_code?: number | null
          success?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_n8n_logs_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_n8n_logs_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "vw_whatsapp_incomplete_setups"
            referencedColumns: ["instance_id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_n8n_logs_setup_id_fkey"
            columns: ["setup_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_whatsapp_n8n_setup"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_n8n_logs_setup_id_fkey"
            columns: ["setup_id"]
            isOneToOne: false
            referencedRelation: "vw_whatsapp_incomplete_setups"
            referencedColumns: ["setup_id"]
          },
        ]
      }
      mod_comercial_atendimento_whatsapp_n8n_setup: {
        Row: {
          company_id: string
          completed_at: string | null
          created_at: string | null
          created_by: string
          hub_company_id: string
          id: string
          import_progress: number | null
          import_progress_current: number | null
          import_progress_total: number | null
          instance_id: string | null
          n8n_webhook_url: string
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
          company_id: string
          completed_at?: string | null
          created_at?: string | null
          created_by: string
          hub_company_id: string
          id?: string
          import_progress?: number | null
          import_progress_current?: number | null
          import_progress_total?: number | null
          instance_id?: string | null
          n8n_webhook_url: string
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
          company_id?: string
          completed_at?: string | null
          created_at?: string | null
          created_by?: string
          hub_company_id?: string
          id?: string
          import_progress?: number | null
          import_progress_current?: number | null
          import_progress_total?: number | null
          instance_id?: string | null
          n8n_webhook_url?: string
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
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_n8n_setu_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_n8n_setup_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: true
            referencedRelation: "mod_comercial_atendimento_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_n8n_setup_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: true
            referencedRelation: "vw_whatsapp_incomplete_setups"
            referencedColumns: ["instance_id"]
          },
        ]
      }
      mod_comercial_atendimento_whatsapp_seller_assignments: {
        Row: {
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id: string
          instance_id: string
          is_active: boolean | null
          is_global: boolean | null
          scope_set_id: string | null
          seller_id: string
        }
        Insert: {
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id?: string
          instance_id: string
          is_active?: boolean | null
          is_global?: boolean | null
          scope_set_id?: string | null
          seller_id: string
        }
        Update: {
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string
          id?: string
          instance_id?: string
          is_active?: boolean | null
          is_global?: boolean | null
          scope_set_id?: string | null
          seller_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_seller_ass_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_seller_assi_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_seller_assi_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "vw_whatsapp_incomplete_setups"
            referencedColumns: ["instance_id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_seller_assign_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "core_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      mod_comercial_clientes: {
        Row: {
          address: string | null
          block: string | null
          city: string | null
          company_id: string | null
          condominium: string | null
          created_at: string | null
          customer_type: string | null
          document: string | null
          email: string | null
          hub_company_id: string
          hub_unit_id: string | null
          id: string
          is_active: boolean | null
          km: string | null
          lot: string | null
          name: string
          neighborhood: string | null
          number: string | null
          phone: string | null
          street_name: string | null
          street_type: string | null
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          block?: string | null
          city?: string | null
          company_id?: string | null
          condominium?: string | null
          created_at?: string | null
          customer_type?: string | null
          document?: string | null
          email?: string | null
          hub_company_id: string
          hub_unit_id?: string | null
          id?: string
          is_active?: boolean | null
          km?: string | null
          lot?: string | null
          name: string
          neighborhood?: string | null
          number?: string | null
          phone?: string | null
          street_name?: string | null
          street_type?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          block?: string | null
          city?: string | null
          company_id?: string | null
          condominium?: string | null
          created_at?: string | null
          customer_type?: string | null
          document?: string | null
          email?: string | null
          hub_company_id?: string
          hub_unit_id?: string | null
          id?: string
          is_active?: boolean | null
          km?: string | null
          lot?: string | null
          name?: string
          neighborhood?: string | null
          number?: string | null
          phone?: string | null
          street_name?: string | null
          street_type?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_clientes_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_clientes_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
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
          hub_company_id: string
          hub_unit_id: string | null
          id: string
          interest: string | null
          is_active: boolean | null
          is_global: boolean | null
          km: string | null
          landing_page_id: string | null
          last_contact_at: string | null
          lot: string | null
          metadata: Json | null
          name: string
          neighborhood: string | null
          notes: string | null
          number: string | null
          owner_id: string | null
          phone: string | null
          priority: string | null
          scope_set_id: string | null
          source: string | null
          state: string | null
          status: string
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
          hub_company_id: string
          hub_unit_id?: string | null
          id?: string
          interest?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          km?: string | null
          landing_page_id?: string | null
          last_contact_at?: string | null
          lot?: string | null
          metadata?: Json | null
          name: string
          neighborhood?: string | null
          notes?: string | null
          number?: string | null
          owner_id?: string | null
          phone?: string | null
          priority?: string | null
          scope_set_id?: string | null
          source?: string | null
          state?: string | null
          status?: string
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
          hub_company_id?: string
          hub_unit_id?: string | null
          id?: string
          interest?: string | null
          is_active?: boolean | null
          is_global?: boolean | null
          km?: string | null
          landing_page_id?: string | null
          last_contact_at?: string | null
          lot?: string | null
          metadata?: Json | null
          name?: string
          neighborhood?: string | null
          notes?: string | null
          number?: string | null
          owner_id?: string | null
          phone?: string | null
          priority?: string | null
          scope_set_id?: string | null
          source?: string | null
          state?: string | null
          status?: string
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
        Relationships: [
          {
            foreignKeyName: "mod_comercial_contacts_ev_instance_id_fkey"
            columns: ["ev_instance_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_contacts_ev_instance_id_fkey"
            columns: ["ev_instance_id"]
            isOneToOne: false
            referencedRelation: "vw_whatsapp_incomplete_setups"
            referencedColumns: ["instance_id"]
          },
          {
            foreignKeyName: "mod_comercial_contacts_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_contacts_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_contacts_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_contacts_whatsapp_contact_id_fkey"
            columns: ["whatsapp_contact_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_whatsapp_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_contacts_whatsapp_contact_id_fkey"
            columns: ["whatsapp_contact_id"]
            isOneToOne: false
            referencedRelation: "vw_whatsapp_contacts_with_scope"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_crm_activity_log: {
        Row: {
          activity_type: string
          created_at: string | null
          created_by: string
          deal_id: string | null
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id: string
          is_global: boolean | null
          metadata: Json | null
          scope_set_id: string | null
          title: string
        }
        Insert: {
          activity_type: string
          created_at?: string | null
          created_by: string
          deal_id?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id?: string
          is_global?: boolean | null
          metadata?: Json | null
          scope_set_id?: string | null
          title: string
        }
        Update: {
          activity_type?: string
          created_at?: string | null
          created_by?: string
          deal_id?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string
          id?: string
          is_global?: boolean | null
          metadata?: Json | null
          scope_set_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_crm_activity_log_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_crm_negocios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_activity_log_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_crm_activity_sequences: {
        Row: {
          created_at: string | null
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id: string
          is_active: boolean | null
          is_global: boolean | null
          name: string
          scope_set_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id?: string
          is_active?: boolean | null
          is_global?: boolean | null
          name: string
          scope_set_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string
          id?: string
          is_active?: boolean | null
          is_global?: boolean | null
          name?: string
          scope_set_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_crm_activity_sequences_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_crm_companies: {
        Row: {
          created_at: string | null
          document: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          email: string | null
          hub_company_id: string
          id: string
          is_global: boolean | null
          name: string
          phone: string | null
          scope_set_id: string | null
          status: string | null
          tags: string[] | null
          type: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          document?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          email?: string | null
          hub_company_id: string
          id?: string
          is_global?: boolean | null
          name: string
          phone?: string | null
          scope_set_id?: string | null
          status?: string | null
          tags?: string[] | null
          type?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          document?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          email?: string | null
          hub_company_id?: string
          id?: string
          is_global?: boolean | null
          name?: string
          phone?: string | null
          scope_set_id?: string | null
          status?: string | null
          tags?: string[] | null
          type?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_crm_companies_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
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
          hub_company_id: string
          id: string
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
          tipo_pessoa: string
          ultima_saida_consultor: string | null
          updated_at: string | null
          user_id: string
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
          hub_company_id: string
          id: string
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
          tipo_pessoa: string
          ultima_saida_consultor?: string | null
          updated_at?: string | null
          user_id: string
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
          hub_company_id?: string
          id?: string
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
          tipo_pessoa?: string
          ultima_saida_consultor?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_crm_dados_proposta_cliente_funnel_id_fkey"
            columns: ["funnel_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_crm_funnels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_dados_proposta_cliente_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "mod_comercial_crm_negocios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_dados_proposta_cliente_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_crm_deals: {
        Row: {
          actual_close_date: string | null
          assigned_to: string
          client_data: Json | null
          company_id: string | null
          created_at: string | null
          created_by: string
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estimated_close_date: string | null
          funnel_id: string
          hub_company_id: string
          id: string
          is_global: boolean | null
          legacy_id: string | null
          legacy_source: string | null
          origin_deal_id: string | null
          priority: string | null
          proposal_data: Json | null
          scope_set_id: string | null
          stage: string
          tags: string[] | null
          title: string
          type: string | null
          updated_at: string | null
          value: number | null
        }
        Insert: {
          actual_close_date?: string | null
          assigned_to: string
          client_data?: Json | null
          company_id?: string | null
          created_at?: string | null
          created_by: string
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estimated_close_date?: string | null
          funnel_id: string
          hub_company_id: string
          id?: string
          is_global?: boolean | null
          legacy_id?: string | null
          legacy_source?: string | null
          origin_deal_id?: string | null
          priority?: string | null
          proposal_data?: Json | null
          scope_set_id?: string | null
          stage: string
          tags?: string[] | null
          title: string
          type?: string | null
          updated_at?: string | null
          value?: number | null
        }
        Update: {
          actual_close_date?: string | null
          assigned_to?: string
          client_data?: Json | null
          company_id?: string | null
          created_at?: string | null
          created_by?: string
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estimated_close_date?: string | null
          funnel_id?: string
          hub_company_id?: string
          id?: string
          is_global?: boolean | null
          legacy_id?: string | null
          legacy_source?: string | null
          origin_deal_id?: string | null
          priority?: string | null
          proposal_data?: Json | null
          scope_set_id?: string | null
          stage?: string
          tags?: string[] | null
          title?: string
          type?: string | null
          updated_at?: string | null
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_crm_deals_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "core_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_deals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_crm_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_deals_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "core_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_deals_funnel_id_fkey"
            columns: ["funnel_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_crm_funnels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_deals_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_deals_origin_deal_id_fkey"
            columns: ["origin_deal_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_crm_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_deals_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_crm_funnel_stages: {
        Row: {
          color: string | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          funnel_id: string
          hub_company_id: string
          id: string
          is_active: boolean | null
          is_global: boolean | null
          name: string
          position: number
          scope_set_id: string | null
          updated_at: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          funnel_id: string
          hub_company_id: string
          id?: string
          is_active?: boolean | null
          is_global?: boolean | null
          name: string
          position?: number
          scope_set_id?: string | null
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          funnel_id?: string
          hub_company_id?: string
          id?: string
          is_active?: boolean | null
          is_global?: boolean | null
          name?: string
          position?: number
          scope_set_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_crm_funnel_stages_funnel_id_fkey"
            columns: ["funnel_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_crm_funnels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_funnel_stages_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_crm_funnels: {
        Row: {
          color: string | null
          created_at: string | null
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id: string
          is_active: boolean | null
          is_global: boolean | null
          name: string
          scope_set_id: string | null
          type: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id: string
          id?: string
          is_active?: boolean | null
          is_global?: boolean | null
          name: string
          scope_set_id?: string | null
          type?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          color?: string | null
          created_at?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          hub_company_id?: string
          id?: string
          is_active?: boolean | null
          is_global?: boolean | null
          name?: string
          scope_set_id?: string | null
          type?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_crm_funnels_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_crm_import_stage_mapping: {
        Row: {
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          excel_stage_name: string
          funnel_id: string
          hub_company_id: string
          id: string
          is_global: boolean | null
          mapped_stage_name: string
          scope_set_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          excel_stage_name: string
          funnel_id: string
          hub_company_id: string
          id?: string
          is_global?: boolean | null
          mapped_stage_name: string
          scope_set_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          excel_stage_name?: string
          funnel_id?: string
          hub_company_id?: string
          id?: string
          is_global?: boolean | null
          mapped_stage_name?: string
          scope_set_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_crm_import_stage_mapping_funnel_id_fkey"
            columns: ["funnel_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_crm_funnels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_import_stage_mapping_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_crm_negocios: {
        Row: {
          actual_close_date: string | null
          assigned_to: string
          company_id: string | null
          conversation_id: string | null
          created_at: string | null
          created_by: string
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estimated_close_date: string | null
          funnel_id: string
          hub_company_id: string
          id: string
          is_global: boolean | null
          priority: string | null
          scope_set_id: string | null
          sequence_id: string | null
          stage: string | null
          title: string
          updated_at: string | null
          value: number | null
        }
        Insert: {
          actual_close_date?: string | null
          assigned_to: string
          company_id?: string | null
          conversation_id?: string | null
          created_at?: string | null
          created_by: string
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estimated_close_date?: string | null
          funnel_id: string
          hub_company_id: string
          id?: string
          is_global?: boolean | null
          priority?: string | null
          scope_set_id?: string | null
          sequence_id?: string | null
          stage?: string | null
          title: string
          updated_at?: string | null
          value?: number | null
        }
        Update: {
          actual_close_date?: string | null
          assigned_to?: string
          company_id?: string | null
          conversation_id?: string | null
          created_at?: string | null
          created_by?: string
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          estimated_close_date?: string | null
          funnel_id?: string
          hub_company_id?: string
          id?: string
          is_global?: boolean | null
          priority?: string | null
          scope_set_id?: string | null
          sequence_id?: string | null
          stage?: string | null
          title?: string
          updated_at?: string | null
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_crm_negocios_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "core_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_negocios_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_crm_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_negocios_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "core_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_negocios_funnel_id_fkey"
            columns: ["funnel_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_crm_funnels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_negocios_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_negocios_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_negocios_sequence_id_fkey"
            columns: ["sequence_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_crm_activity_sequences"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_crm_scheduled_contacts: {
        Row: {
          assigned_to: string | null
          contact_type: string | null
          created_at: string | null
          created_by: string
          deal_id: string | null
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id: string
          is_global: boolean | null
          scheduled_date: string
          scope_set_id: string | null
          status: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          assigned_to?: string | null
          contact_type?: string | null
          created_at?: string | null
          created_by: string
          deal_id?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string
          is_global?: boolean | null
          scheduled_date: string
          scope_set_id?: string | null
          status?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          contact_type?: string | null
          created_at?: string | null
          created_by?: string
          deal_id?: string | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string
          is_global?: boolean | null
          scheduled_date?: string
          scope_set_id?: string | null
          status?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_crm_scheduled_contacts_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "core_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_scheduled_contacts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "core_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_scheduled_contacts_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_crm_negocios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_scheduled_contacts_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_crm_sequence_steps: {
        Row: {
          activity_type: string
          created_at: string | null
          days_after_start: number | null
          description: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id: string
          is_active: boolean | null
          is_global: boolean | null
          scope_set_id: string | null
          sequence_id: string
          step_order: number
          title: string
          updated_at: string | null
        }
        Insert: {
          activity_type: string
          created_at?: string | null
          days_after_start?: number | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string
          is_active?: boolean | null
          is_global?: boolean | null
          scope_set_id?: string | null
          sequence_id: string
          step_order: number
          title: string
          updated_at?: string | null
        }
        Update: {
          activity_type?: string
          created_at?: string | null
          days_after_start?: number | null
          description?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string
          is_active?: boolean | null
          is_global?: boolean | null
          scope_set_id?: string | null
          sequence_id?: string
          step_order?: number
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_crm_sequence_steps_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_sequence_steps_sequence_id_fkey"
            columns: ["sequence_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_crm_activity_sequences"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_crm_tasks: {
        Row: {
          assigned_to: string | null
          created_at: string | null
          created_by: string
          deal_id: string | null
          description: string | null
          due_date: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id: string
          is_global: boolean | null
          priority: string | null
          scope_set_id: string | null
          status: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          assigned_to?: string | null
          created_at?: string | null
          created_by: string
          deal_id?: string | null
          description?: string | null
          due_date?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string
          is_global?: boolean | null
          priority?: string | null
          scope_set_id?: string | null
          status?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          created_at?: string | null
          created_by?: string
          deal_id?: string | null
          description?: string | null
          due_date?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string
          is_global?: boolean | null
          priority?: string | null
          scope_set_id?: string | null
          status?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_crm_tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "core_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "core_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_tasks_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_crm_negocios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_crm_tasks_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_disparo_campaign_dispatches_history: {
        Row: {
          campaign_id: string
          created_at: string | null
          dispatched_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          error_message: string | null
          id: string
          is_global: boolean | null
          leads_count: number
          payload: Json | null
          scope_set_id: string | null
          status: string | null
          user_id: string
          webhook_url: string | null
        }
        Insert: {
          campaign_id: string
          created_at?: string | null
          dispatched_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          error_message?: string | null
          id?: string
          is_global?: boolean | null
          leads_count: number
          payload?: Json | null
          scope_set_id?: string | null
          status?: string | null
          user_id: string
          webhook_url?: string | null
        }
        Update: {
          campaign_id?: string
          created_at?: string | null
          dispatched_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          error_message?: string | null
          id?: string
          is_global?: boolean | null
          leads_count?: number
          payload?: Json | null
          scope_set_id?: string | null
          status?: string | null
          user_id?: string
          webhook_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_disparo_campaign_dispatches_his_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_disparo_mass_campaigns: {
        Row: {
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          failed_count: number | null
          id: string
          is_global: boolean | null
          leads_count: number | null
          message_template: string
          name: string
          scheduled_for: string | null
          scope_set_id: string | null
          sent_count: number | null
          status: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          failed_count?: number | null
          id?: string
          is_global?: boolean | null
          leads_count?: number | null
          message_template: string
          name: string
          scheduled_for?: string | null
          scope_set_id?: string | null
          sent_count?: number | null
          status?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          failed_count?: number | null
          id?: string
          is_global?: boolean | null
          leads_count?: number | null
          message_template?: string
          name?: string
          scheduled_for?: string | null
          scope_set_id?: string | null
          sent_count?: number | null
          status?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_disparo_mass_campaigns_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_orcamentos_condicoes_pagamento: {
        Row: {
          company_id: string | null
          created_at: string | null
          description: string | null
          hub_company_id: string
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          description?: string | null
          hub_company_id: string
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          description?: string | null
          hub_company_id?: string
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_orcamentos_condicoes_pagament_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_orcamentos_itens: {
        Row: {
          calc_snapshot: Json | null
          created_at: string | null
          description: string | null
          dof_color_tag: string | null
          dof_lote_id: string | null
          dof_number: string | null
          id: string
          observations: string | null
          product_code: string | null
          product_name: string | null
          quantity: number
          quote_id: string
          total_price: number
          unit: string | null
          unit_price: number
          updated_at: string | null
        }
        Insert: {
          calc_snapshot?: Json | null
          created_at?: string | null
          description?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          id?: string
          observations?: string | null
          product_code?: string | null
          product_name?: string | null
          quantity?: number
          quote_id: string
          total_price?: number
          unit?: string | null
          unit_price?: number
          updated_at?: string | null
        }
        Update: {
          calc_snapshot?: Json | null
          created_at?: string | null
          description?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          id?: string
          observations?: string | null
          product_code?: string | null
          product_name?: string | null
          quantity?: number
          quote_id?: string
          total_price?: number
          unit?: string | null
          unit_price?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_mod_comercial_orcamentos_itens_quote_id"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_orcamentos_propostas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_mod_comercial_orcamentos_itens_quote_id"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_orcamentos_itens_quote"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_orcamentos_propostas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_orcamentos_itens_quote"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_itens_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "mod_erp_stock_dof_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_itens_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_dof_summary"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_itens_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_product_dof_history"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_itens_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_rastreabilidade_completa"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_itens_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_orcamentos_propostas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_itens_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_orcamentos_propostas: {
        Row: {
          amount_to_receive: number | null
          card_fee_amount: number | null
          company_id: string | null
          created_at: string | null
          customer_email: string | null
          customer_id: string
          customer_name: string | null
          customer_phone: string | null
          discount_amount: number | null
          document_number: string | null
          due_date: string | null
          financial_entry_id: string | null
          gross_amount: number | null
          hub_company_id: string
          hub_unit_id: string | null
          id: string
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
          total: number
          updated_at: string | null
          valid_until: string | null
        }
        Insert: {
          amount_to_receive?: number | null
          card_fee_amount?: number | null
          company_id?: string | null
          created_at?: string | null
          customer_email?: string | null
          customer_id: string
          customer_name?: string | null
          customer_phone?: string | null
          discount_amount?: number | null
          document_number?: string | null
          due_date?: string | null
          financial_entry_id?: string | null
          gross_amount?: number | null
          hub_company_id: string
          hub_unit_id?: string | null
          id?: string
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
          total?: number
          updated_at?: string | null
          valid_until?: string | null
        }
        Update: {
          amount_to_receive?: number | null
          card_fee_amount?: number | null
          company_id?: string | null
          created_at?: string | null
          customer_email?: string | null
          customer_id?: string
          customer_name?: string | null
          customer_phone?: string | null
          discount_amount?: number | null
          document_number?: string | null
          due_date?: string | null
          financial_entry_id?: string | null
          gross_amount?: number | null
          hub_company_id?: string
          hub_unit_id?: string | null
          id?: string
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
          total?: number
          updated_at?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_orcamentos_propostas_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_propostas_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_propostas_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_propostas_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_propostas_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_propostas_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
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
          id: string
          is_global: boolean | null
          motivo: string | null
          nome: string
          obs: string | null
          produto: string | null
          responsavel: string | null
          scope_set_id: string | null
          status: string | null
          telefone: string
          user_id: string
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
          id?: string
          is_global?: boolean | null
          motivo?: string | null
          nome: string
          obs?: string | null
          produto?: string | null
          responsavel?: string | null
          scope_set_id?: string | null
          status?: string | null
          telefone: string
          user_id: string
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
          id?: string
          is_global?: boolean | null
          motivo?: string | null
          nome?: string
          obs?: string | null
          produto?: string | null
          responsavel?: string | null
          scope_set_id?: string | null
          status?: string | null
          telefone?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_vendas_imported_leads_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "core_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mod_comercial_vendas_imported_leads_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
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
          id: string
          is_global: boolean | null
          scope_set_id: string | null
          status: string | null
          target_month: number | null
          target_value: number
          target_year: number | null
          title: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          current_value?: number | null
          deadline?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          goal_type?: string | null
          id?: string
          is_global?: boolean | null
          scope_set_id?: string | null
          status?: string | null
          target_month?: number | null
          target_value: number
          target_year?: number | null
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          current_value?: number | null
          deadline?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          goal_type?: string | null
          id?: string
          is_global?: boolean | null
          scope_set_id?: string | null
          status?: string | null
          target_month?: number | null
          target_value?: number
          target_year?: number | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_vendas_sales_goals_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_comercial_vendas_tags: {
        Row: {
          category: string | null
          color: string | null
          created_at: string | null
          effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id: string
          is_global: boolean | null
          name: string
          scope_set_id: string | null
          user_id: string
        }
        Insert: {
          category?: string | null
          color?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string
          is_global?: boolean | null
          name: string
          scope_set_id?: string | null
          user_id: string
        }
        Update: {
          category?: string | null
          color?: string | null
          created_at?: string | null
          effective_scope?:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          id?: string
          is_global?: boolean | null
          name?: string
          scope_set_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_vendas_tags_scope_set_id_fkey"
            columns: ["scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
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
            foreignKeyName: "mod_erp_stock_dof_cargas_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_dof_summary"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_cargas_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_product_dof_history"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_cargas_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_rastreabilidade_completa"
            referencedColumns: ["dof_lote_id"]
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
          {
            foreignKeyName: "mod_erp_stock_dof_cargas_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_product_dof_history"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_cargas_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_rastreabilidade_completa"
            referencedColumns: ["product_id"]
          },
        ]
      }
      mod_erp_stock_dof_files: {
        Row: {
          dof_lote_id: string
          file_name: string | null
          file_type: string
          file_url: string
          id: string
          uploaded_at: string | null
          uploaded_by: string | null
        }
        Insert: {
          dof_lote_id: string
          file_name?: string | null
          file_type: string
          file_url: string
          id?: string
          uploaded_at?: string | null
          uploaded_by?: string | null
        }
        Update: {
          dof_lote_id?: string
          file_name?: string | null
          file_type?: string
          file_url?: string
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
          {
            foreignKeyName: "mod_erp_stock_dof_files_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_dof_summary"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_files_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_product_dof_history"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_files_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_rastreabilidade_completa"
            referencedColumns: ["dof_lote_id"]
          },
        ]
      }
      mod_erp_stock_dof_lotes: {
        Row: {
          associated_product_type: string | null
          color_tag: string
          created_at: string | null
          created_by: string | null
          current_quantity: number
          dof_file_url: string | null
          dof_number: string
          entry_date: string
          hub_company_id: string
          id: string
          initial_quantity: number
          notes: string | null
          scientific_name: string | null
          species_id: string | null
          status: string
          supplier_id: string | null
          total_price: number | null
          unit: string
          unit_price: number | null
          updated_at: string | null
          wood_species: string | null
        }
        Insert: {
          associated_product_type?: string | null
          color_tag: string
          created_at?: string | null
          created_by?: string | null
          current_quantity: number
          dof_file_url?: string | null
          dof_number: string
          entry_date: string
          hub_company_id: string
          id?: string
          initial_quantity: number
          notes?: string | null
          scientific_name?: string | null
          species_id?: string | null
          status?: string
          supplier_id?: string | null
          total_price?: number | null
          unit?: string
          unit_price?: number | null
          updated_at?: string | null
          wood_species?: string | null
        }
        Update: {
          associated_product_type?: string | null
          color_tag?: string
          created_at?: string | null
          created_by?: string | null
          current_quantity?: number
          dof_file_url?: string | null
          dof_number?: string
          entry_date?: string
          hub_company_id?: string
          id?: string
          initial_quantity?: number
          notes?: string | null
          scientific_name?: string | null
          species_id?: string | null
          status?: string
          supplier_id?: string | null
          total_price?: number | null
          unit?: string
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
          {
            foreignKeyName: "mod_erp_stock_dof_lotes_species_id_fkey"
            columns: ["species_id"]
            isOneToOne: false
            referencedRelation: "mod_estoque_especies_catalogo"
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
            foreignKeyName: "mod_erp_stock_dof_saidas_dof_carga_id_fkey"
            columns: ["dof_carga_id"]
            isOneToOne: false
            referencedRelation: "v_rastreabilidade_completa"
            referencedColumns: ["carga_id"]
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
          {
            foreignKeyName: "mod_erp_stock_dof_saidas_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_product_dof_history"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_saidas_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_rastreabilidade_completa"
            referencedColumns: ["product_id"]
          },
        ]
      }
      mod_estoque_especies_catalogo: {
        Row: {
          created_at: string | null
          hub_company_id: string
          id: string
          is_global: boolean | null
          popular_name: string
          scientific_name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          hub_company_id: string
          id?: string
          is_global?: boolean | null
          popular_name: string
          scientific_name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string
          id?: string
          is_global?: boolean | null
          popular_name?: string
          scientific_name?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_estoque_especies_catalogo_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_estoque_produto: {
        Row: {
          accessories: string | null
          category: string | null
          category_id: string | null
          company_id: string
          contribution_margin: number | null
          cost: number | null
          created_at: string
          description: string | null
          dimensions: string | null
          dof_color_tag: string | null
          dof_lote_id: string | null
          dof_number: string | null
          doors: number | null
          finish: string | null
          furniture_type: string | null
          hub_company_id: string
          hub_unit_id: string | null
          id: string
          image_url: string | null
          is_active: boolean
          madeira_id: string | null
          min_stock_quantity: number
          name: string
          price: number | null
          processing_type:
            | Database["public"]["Enums"]["product_processing_type"]
            | null
          profit_margin: number | null
          qr_code: string | null
          qr_code_generated_at: string | null
          sku: string | null
          stock_quantity: number
          unit_of_measure: string
          updated_at: string
          wood_caliber: string | null
          wood_essence: string | null
          wood_length: number | null
          wood_type: string | null
        }
        Insert: {
          accessories?: string | null
          category?: string | null
          category_id?: string | null
          company_id: string
          contribution_margin?: number | null
          cost?: number | null
          created_at?: string
          description?: string | null
          dimensions?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          doors?: number | null
          finish?: string | null
          furniture_type?: string | null
          hub_company_id: string
          hub_unit_id?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          madeira_id?: string | null
          min_stock_quantity?: number
          name: string
          price?: number | null
          processing_type?:
            | Database["public"]["Enums"]["product_processing_type"]
            | null
          profit_margin?: number | null
          qr_code?: string | null
          qr_code_generated_at?: string | null
          sku?: string | null
          stock_quantity?: number
          unit_of_measure?: string
          updated_at?: string
          wood_caliber?: string | null
          wood_essence?: string | null
          wood_length?: number | null
          wood_type?: string | null
        }
        Update: {
          accessories?: string | null
          category?: string | null
          category_id?: string | null
          company_id?: string
          contribution_margin?: number | null
          cost?: number | null
          created_at?: string
          description?: string | null
          dimensions?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          doors?: number | null
          finish?: string | null
          furniture_type?: string | null
          hub_company_id?: string
          hub_unit_id?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          madeira_id?: string | null
          min_stock_quantity?: number
          name?: string
          price?: number | null
          processing_type?:
            | Database["public"]["Enums"]["product_processing_type"]
            | null
          profit_margin?: number | null
          qr_code?: string | null
          qr_code_generated_at?: string | null
          sku?: string | null
          stock_quantity?: number
          unit_of_measure?: string
          updated_at?: string
          wood_caliber?: string | null
          wood_essence?: string | null
          wood_length?: number | null
          wood_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_estoque_produto_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "mod_estoque_produto_categoria"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_estoque_produto_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_estoque_produto_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "mod_erp_stock_dof_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_estoque_produto_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_dof_summary"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "mod_estoque_produto_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_product_dof_history"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "mod_estoque_produto_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_rastreabilidade_completa"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "mod_estoque_produto_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_estoque_produto_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_estoque_produto_madeira_id_fkey"
            columns: ["madeira_id"]
            isOneToOne: false
            referencedRelation: "mod_estoque_produto_madeira"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_estoque_produto_categoria: {
        Row: {
          company_id: string
          created_at: string
          description: string | null
          hub_company_id: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          description?: string | null
          hub_company_id: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          description?: string | null
          hub_company_id?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_estoque_produto_categoria_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_estoque_produto_comprimento: {
        Row: {
          created_at: string | null
          hub_company_id: string
          id: string
          length: number
          product_id: string
          quantity: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          hub_company_id: string
          id?: string
          length: number
          product_id: string
          quantity?: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          hub_company_id?: string
          id?: string
          length?: number
          product_id?: string
          quantity?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_estoque_produto_comprimento_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_estoque_produto_comprimento_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "mod_estoque_produto"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_estoque_produto_comprimento_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_product_dof_history"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "mod_estoque_produto_comprimento_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_rastreabilidade_completa"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "wood_stock_by_length_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_estoque_produto_madeira: {
        Row: {
          created_at: string
          hub_company_id: string
          id: string
          is_nacional: boolean
          mostrar_no_dof: boolean
          nome_cientifico: string
          nome_popular: string
          tipo_origem: string
          trabalhamos_com: boolean
          updated_at: string
        }
        Insert: {
          created_at?: string
          hub_company_id: string
          id?: string
          is_nacional?: boolean
          mostrar_no_dof?: boolean
          nome_cientifico: string
          nome_popular: string
          tipo_origem?: string
          trabalhamos_com?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          hub_company_id?: string
          id?: string
          is_nacional?: boolean
          mostrar_no_dof?: boolean
          nome_cientifico?: string
          nome_popular?: string
          tipo_origem?: string
          trabalhamos_com?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_estoque_produto_madeira_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_estoque_produto_movimentacoes: {
        Row: {
          cost_center: string | null
          created_at: string
          dof_carga_id: string | null
          hub_company_id: string
          id: string
          location: string | null
          movement_type: string
          order_reference: string | null
          predicted_quantity: number | null
          product_id: string
          quantity: number
          realized_quantity: number | null
          reason: string | null
          reference_id: string | null
          scanned_at: string | null
          total_amount: number | null
          unit_price: number | null
          user_id: string
          variance: number | null
        }
        Insert: {
          cost_center?: string | null
          created_at?: string
          dof_carga_id?: string | null
          hub_company_id: string
          id?: string
          location?: string | null
          movement_type: string
          order_reference?: string | null
          predicted_quantity?: number | null
          product_id: string
          quantity: number
          realized_quantity?: number | null
          reason?: string | null
          reference_id?: string | null
          scanned_at?: string | null
          total_amount?: number | null
          unit_price?: number | null
          user_id: string
          variance?: number | null
        }
        Update: {
          cost_center?: string | null
          created_at?: string
          dof_carga_id?: string | null
          hub_company_id?: string
          id?: string
          location?: string | null
          movement_type?: string
          order_reference?: string | null
          predicted_quantity?: number | null
          product_id?: string
          quantity?: number
          realized_quantity?: number | null
          reason?: string | null
          reference_id?: string | null
          scanned_at?: string | null
          total_amount?: number | null
          unit_price?: number | null
          user_id?: string
          variance?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_estoque_produto_movimentacoes_dof_carga_id_fkey"
            columns: ["dof_carga_id"]
            isOneToOne: false
            referencedRelation: "mod_erp_stock_dof_cargas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_estoque_produto_movimentacoes_dof_carga_id_fkey"
            columns: ["dof_carga_id"]
            isOneToOne: false
            referencedRelation: "v_rastreabilidade_completa"
            referencedColumns: ["carga_id"]
          },
          {
            foreignKeyName: "mod_estoque_produto_movimentacoes_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "mod_estoque_produto"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_estoque_produto_movimentacoes_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_product_dof_history"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "mod_estoque_produto_movimentacoes_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_rastreabilidade_completa"
            referencedColumns: ["product_id"]
          },
        ]
      }
      mod_financeiro_lancamentos_caixa: {
        Row: {
          account: string | null
          amount: number
          bank_account_id: string | null
          chart_account_id: string | null
          company_id: string | null
          cost_center_id: string | null
          created_at: string | null
          customer_supplier_id: string | null
          date: string
          description: string | null
          document_number: string | null
          hub_company_id: string
          hub_unit_id: string | null
          id: string
          payment_date: string | null
          payment_method_id: string | null
          recurrence_end_date: string | null
          recurrence_type: string | null
          source_ref: string | null
          status: string | null
          type: string
          updated_at: string | null
        }
        Insert: {
          account?: string | null
          amount: number
          bank_account_id?: string | null
          chart_account_id?: string | null
          company_id?: string | null
          cost_center_id?: string | null
          created_at?: string | null
          customer_supplier_id?: string | null
          date: string
          description?: string | null
          document_number?: string | null
          hub_company_id: string
          hub_unit_id?: string | null
          id?: string
          payment_date?: string | null
          payment_method_id?: string | null
          recurrence_end_date?: string | null
          recurrence_type?: string | null
          source_ref?: string | null
          status?: string | null
          type: string
          updated_at?: string | null
        }
        Update: {
          account?: string | null
          amount?: number
          bank_account_id?: string | null
          chart_account_id?: string | null
          company_id?: string | null
          cost_center_id?: string | null
          created_at?: string | null
          customer_supplier_id?: string | null
          date?: string
          description?: string | null
          document_number?: string | null
          hub_company_id?: string
          hub_unit_id?: string | null
          id?: string
          payment_date?: string | null
          payment_method_id?: string | null
          recurrence_end_date?: string | null
          recurrence_type?: string | null
          source_ref?: string | null
          status?: string | null
          type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_mod_fin_lanc_bank_account"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_mod_fin_lanc_chart_account"
            columns: ["chart_account_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_mod_fin_lanc_cost_center"
            columns: ["cost_center_id"]
            isOneToOne: false
            referencedRelation: "cost_centers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_mod_fin_lanc_payment_method"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_financeiro_lancamentos_caixa_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_financeiro_lancamentos_caixa_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_financeiro_vendas: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          customer_name: string | null
          hub_company_id: string
          hub_unit_id: string | null
          id: string
          product_description: string | null
          sale_date: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          company_id: string
          created_at?: string
          customer_name?: string | null
          hub_company_id: string
          hub_unit_id?: string | null
          id?: string
          product_description?: string | null
          sale_date?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          customer_name?: string | null
          hub_company_id?: string
          hub_unit_id?: string | null
          id?: string
          product_description?: string | null
          sale_date?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_gestao_atas_reuniao: {
        Row: {
          company_id: string
          conteudo: string
          created_at: string
          created_by: string
          decisoes: string[] | null
          hub_company_id: string
          hub_unit_id: string | null
          id: string
          proximos_passos: string[] | null
          reuniao_id: string
          updated_at: string
        }
        Insert: {
          company_id: string
          conteudo: string
          created_at?: string
          created_by: string
          decisoes?: string[] | null
          hub_company_id: string
          hub_unit_id?: string | null
          id?: string
          proximos_passos?: string[] | null
          reuniao_id: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          conteudo?: string
          created_at?: string
          created_by?: string
          decisoes?: string[] | null
          hub_company_id?: string
          hub_unit_id?: string | null
          id?: string
          proximos_passos?: string[] | null
          reuniao_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "atas_reuniao_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "atas_reuniao_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "atas_reuniao_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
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
          company_id: string
          created_at: string
          created_by: string
          how_como: string
          how_much_quanto: number | null
          hub_company_id: string
          hub_unit_id: string | null
          id: string
          responsavel_id: string | null
          reuniao_id: string | null
          setor: string | null
          status: string
          titulo: string
          updated_at: string
          what_o_que: string
          when_quando: string
          where_onde: string
          who_quem: string
          why_por_que: string
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by: string
          how_como: string
          how_much_quanto?: number | null
          hub_company_id: string
          hub_unit_id?: string | null
          id?: string
          responsavel_id?: string | null
          reuniao_id?: string | null
          setor?: string | null
          status?: string
          titulo: string
          updated_at?: string
          what_o_que: string
          when_quando: string
          where_onde: string
          who_quem: string
          why_por_que: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string
          how_como?: string
          how_much_quanto?: number | null
          hub_company_id?: string
          hub_unit_id?: string | null
          id?: string
          responsavel_id?: string | null
          reuniao_id?: string | null
          setor?: string | null
          status?: string
          titulo?: string
          updated_at?: string
          what_o_que?: string
          when_quando?: string
          where_onde?: string
          who_quem?: string
          why_por_que?: string
        }
        Relationships: [
          {
            foreignKeyName: "mod_gestao_planos_acao_reuniao_id_fkey"
            columns: ["reuniao_id"]
            isOneToOne: false
            referencedRelation: "mod_gestao_reunioes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planos_acao_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planos_acao_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planos_acao_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_gestao_reunioes: {
        Row: {
          company_id: string
          created_at: string
          data_hora: string
          duracao_minutos: number
          hub_company_id: string
          hub_unit_id: string | null
          id: string
          local: string
          participantes: string[]
          pauta: string | null
          setor: string | null
          status: string
          tipo: string
          titulo: string
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          data_hora: string
          duracao_minutos?: number
          hub_company_id: string
          hub_unit_id?: string | null
          id?: string
          local: string
          participantes?: string[]
          pauta?: string | null
          setor?: string | null
          status?: string
          tipo: string
          titulo: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          data_hora?: string
          duracao_minutos?: number
          hub_company_id?: string
          hub_unit_id?: string | null
          id?: string
          local?: string
          participantes?: string[]
          pauta?: string | null
          setor?: string | null
          status?: string
          tipo?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reunioes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reunioes_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reunioes_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_logistica_entregas: {
        Row: {
          company_id: string
          created_at: string
          customer_id: string | null
          customer_phone: string | null
          delivery_address: string
          delivery_date: string | null
          delivery_photos: Json | null
          distance_km: number | null
          dof_color_tag: string | null
          dof_lote_id: string | null
          dof_number: string | null
          driver_name: string | null
          hub_company_id: string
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
          status: string
          tracking_code: string | null
          tracking_sent_at: string | null
          updated_at: string
          vehicle_info: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          customer_id?: string | null
          customer_phone?: string | null
          delivery_address: string
          delivery_date?: string | null
          delivery_photos?: Json | null
          distance_km?: number | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          driver_name?: string | null
          hub_company_id: string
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
          status?: string
          tracking_code?: string | null
          tracking_sent_at?: string | null
          updated_at?: string
          vehicle_info?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          customer_id?: string | null
          customer_phone?: string | null
          delivery_address?: string
          delivery_date?: string | null
          delivery_photos?: Json | null
          distance_km?: number | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          driver_name?: string | null
          hub_company_id?: string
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
          status?: string
          tracking_code?: string | null
          tracking_sent_at?: string | null
          updated_at?: string
          vehicle_info?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deliveries_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliveries_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers_deprecated"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliveries_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "mod_erp_stock_dof_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliveries_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_dof_summary"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "deliveries_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_product_dof_history"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "deliveries_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_rastreabilidade_completa"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "deliveries_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliveries_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliveries_mod_customer_id_fkey"
            columns: ["mod_customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliveries_mod_customer_id_fkey"
            columns: ["mod_customer_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliveries_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_marketing_campanhas: {
        Row: {
          budget: number | null
          clicks: number
          company_id: string
          conversions: number
          created_at: string
          end_date: string | null
          hub_company_id: string
          hub_unit_id: string | null
          id: string
          impressions: number
          name: string
          platform: string
          spent: number
          start_date: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          budget?: number | null
          clicks?: number
          company_id: string
          conversions?: number
          created_at?: string
          end_date?: string | null
          hub_company_id: string
          hub_unit_id?: string | null
          id?: string
          impressions?: number
          name: string
          platform: string
          spent?: number
          start_date?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          budget?: number | null
          clicks?: number
          company_id?: string
          conversions?: number
          created_at?: string
          end_date?: string | null
          hub_company_id?: string
          hub_unit_id?: string | null
          id?: string
          impressions?: number
          name?: string
          platform?: string
          spent?: number
          start_date?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_campaigns_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_campaigns_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_campaigns_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_marketing_landing_pages: {
        Row: {
          campaign_id: string | null
          company_id: string
          conversion_goal: string
          conversion_rate: number | null
          created_at: string
          google_ads_conversion_id: string | null
          hub_company_id: string
          id: string
          meta_ads_pixel_id: string | null
          name: string
          status: string | null
          total_conversions: number | null
          total_visits: number | null
          tracking_code: string | null
          updated_at: string
          url: string
        }
        Insert: {
          campaign_id?: string | null
          company_id: string
          conversion_goal: string
          conversion_rate?: number | null
          created_at?: string
          google_ads_conversion_id?: string | null
          hub_company_id: string
          id?: string
          meta_ads_pixel_id?: string | null
          name: string
          status?: string | null
          total_conversions?: number | null
          total_visits?: number | null
          tracking_code?: string | null
          updated_at?: string
          url: string
        }
        Update: {
          campaign_id?: string | null
          company_id?: string
          conversion_goal?: string
          conversion_rate?: number | null
          created_at?: string
          google_ads_conversion_id?: string | null
          hub_company_id?: string
          id?: string
          meta_ads_pixel_id?: string | null
          name?: string
          status?: string | null
          total_conversions?: number | null
          total_visits?: number | null
          tracking_code?: string | null
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_landing_pages_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "mod_marketing_campanhas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_marketing_landing_pages_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_marketing_leads: {
        Row: {
          assigned_to: string | null
          budget_range: string | null
          campaign_id: string | null
          company_id: string
          created_at: string
          email: string | null
          hub_company_id: string
          hub_unit_id: string | null
          id: string
          interest: string | null
          name: string
          notes: string | null
          phone: string | null
          source: string | null
          status: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          budget_range?: string | null
          campaign_id?: string | null
          company_id: string
          created_at?: string
          email?: string | null
          hub_company_id: string
          hub_unit_id?: string | null
          id?: string
          interest?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          budget_range?: string | null
          campaign_id?: string | null
          company_id?: string
          created_at?: string
          email?: string | null
          hub_company_id?: string
          hub_unit_id?: string | null
          id?: string
          interest?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "mod_marketing_campanhas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_marketing_leads_deprecated: {
        Row: {
          campaign_id: string | null
          company_id: string
          conversion_value: number | null
          created_at: string
          email: string
          id: string
          landing_page_id: string | null
          name: string
          notes: string | null
          phone: string | null
          source: string
          status: string | null
          updated_at: string
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        Insert: {
          campaign_id?: string | null
          company_id: string
          conversion_value?: number | null
          created_at?: string
          email: string
          id?: string
          landing_page_id?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          source: string
          status?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          campaign_id?: string | null
          company_id?: string
          conversion_value?: number | null
          created_at?: string
          email?: string
          id?: string
          landing_page_id?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          source?: string
          status?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketing_leads_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "mod_marketing_campanhas"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_producao_ordens: {
        Row: {
          assigned_operator: string | null
          company_id: string
          created_at: string
          customer_id: string | null
          dof_color_tag: string | null
          dof_lote_id: string | null
          dof_number: string | null
          execution_process: string | null
          expected_finish_date: string | null
          finish_date: string | null
          hub_company_id: string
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
          status: string
          total_pause_time_minutes: number | null
          updated_at: string
        }
        Insert: {
          assigned_operator?: string | null
          company_id: string
          created_at?: string
          customer_id?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          execution_process?: string | null
          expected_finish_date?: string | null
          finish_date?: string | null
          hub_company_id: string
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
          status?: string
          total_pause_time_minutes?: number | null
          updated_at?: string
        }
        Update: {
          assigned_operator?: string | null
          company_id?: string
          created_at?: string
          customer_id?: string | null
          dof_color_tag?: string | null
          dof_lote_id?: string | null
          dof_number?: string | null
          execution_process?: string | null
          expected_finish_date?: string | null
          finish_date?: string | null
          hub_company_id?: string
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
          status?: string
          total_pause_time_minutes?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "production_orders_assigned_operator_fkey"
            columns: ["assigned_operator"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "production_orders_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers_deprecated"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_orders_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "mod_erp_stock_dof_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_orders_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_dof_summary"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "production_orders_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_product_dof_history"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "production_orders_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_rastreabilidade_completa"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "production_orders_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_orders_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_orders_mod_customer_id_fkey"
            columns: ["mod_customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_orders_mod_customer_id_fkey"
            columns: ["mod_customer_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_orders_mod_quote_id_fkey"
            columns: ["mod_quote_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_orcamentos_propostas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_orders_mod_quote_id_fkey"
            columns: ["mod_quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_orders_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_orders_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes_deprecated"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_rh_funcionarios: {
        Row: {
          address: string | null
          birth_date: string | null
          company_id: string
          cpf: string | null
          created_at: string
          department: string | null
          email: string | null
          hire_date: string | null
          hub_company_id: string
          id: string
          is_archived: boolean | null
          name: string
          phone: string | null
          position: string | null
          role: string | null
          salary: number | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          address?: string | null
          birth_date?: string | null
          company_id: string
          cpf?: string | null
          created_at?: string
          department?: string | null
          email?: string | null
          hire_date?: string | null
          hub_company_id: string
          id?: string
          is_archived?: boolean | null
          name: string
          phone?: string | null
          position?: string | null
          role?: string | null
          salary?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          address?: string | null
          birth_date?: string | null
          company_id?: string
          cpf?: string | null
          created_at?: string
          department?: string | null
          email?: string | null
          hire_date?: string | null
          hub_company_id?: string
          id?: string
          is_archived?: boolean | null
          name?: string
          phone?: string | null
          position?: string | null
          role?: string | null
          salary?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hr_employees_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_rh_funcionarios_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_supply_fornecedores: {
        Row: {
          address: string | null
          cnpj: string | null
          company_id: string
          contact_person: string | null
          created_at: string
          email: string | null
          hub_company_id: string
          hub_unit_id: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          status: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          cnpj?: string | null
          company_id: string
          contact_person?: string | null
          created_at?: string
          email?: string | null
          hub_company_id: string
          hub_unit_id?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          cnpj?: string | null
          company_id?: string
          contact_person?: string | null
          created_at?: string
          email?: string | null
          hub_company_id?: string
          hub_unit_id?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suppliers_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suppliers_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_supply_pedidos_compra: {
        Row: {
          company_id: string
          created_at: string
          delivery_date: string | null
          expected_delivery_date: string | null
          financial_entry_id: string | null
          hub_company_id: string
          hub_unit_id: string | null
          id: string
          notes: string | null
          order_number: string | null
          status: string
          supplier_id: string
          total_amount: number
          updated_at: string
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          delivery_date?: string | null
          expected_delivery_date?: string | null
          financial_entry_id?: string | null
          hub_company_id: string
          hub_unit_id?: string | null
          id?: string
          notes?: string | null
          order_number?: string | null
          status?: string
          supplier_id: string
          total_amount: number
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          delivery_date?: string | null
          expected_delivery_date?: string | null
          financial_entry_id?: string | null
          hub_company_id?: string
          hub_unit_id?: string | null
          id?: string
          notes?: string | null
          order_number?: string | null
          status?: string
          supplier_id?: string
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "mod_supply_fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      mod_supply_pedidos_compra_itens: {
        Row: {
          created_at: string
          id: string
          product_description: string | null
          product_name: string
          purchase_order_id: string
          quantity: number
          total_price: number
          unit_price: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          product_description?: string | null
          product_name: string
          purchase_order_id: string
          quantity?: number
          total_price: number
          unit_price: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          product_description?: string | null
          product_name?: string
          purchase_order_id?: string
          quantity?: number
          total_price?: number
          unit_price?: number
          updated_at?: string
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
      module_permissions: {
        Row: {
          can_create: boolean
          can_delete: boolean
          can_update: boolean
          can_view: boolean
          created_at: string
          id: string
          module_id: string
          user_role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          can_create?: boolean
          can_delete?: boolean
          can_update?: boolean
          can_view?: boolean
          created_at?: string
          id?: string
          module_id: string
          user_role: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          can_create?: boolean
          can_delete?: boolean
          can_update?: boolean
          can_view?: boolean
          created_at?: string
          id?: string
          module_id?: string
          user_role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: [
          {
            foreignKeyName: "module_permissions_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      modules: {
        Row: {
          code: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
        }
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      monthly_targets: {
        Row: {
          company_id: string
          created_at: string
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          leads_target: number | null
          month: number
          revenue_target: number | null
          sales_target: number | null
          updated_at: string
          year: number
        }
        Insert: {
          company_id: string
          created_at?: string
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          leads_target?: number | null
          month: number
          revenue_target?: number | null
          sales_target?: number | null
          updated_at?: string
          year: number
        }
        Update: {
          company_id?: string
          created_at?: string
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          leads_target?: number | null
          month?: number
          revenue_target?: number | null
          sales_target?: number | null
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "monthly_targets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monthly_targets_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monthly_targets_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          company_id: string
          created_at: string
          id: string
          is_read: boolean
          message: string
          related_id: string | null
          related_table: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          related_id?: string | null
          related_table?: string | null
          title: string
          type?: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          related_id?: string | null
          related_table?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      operations: {
        Row: {
          base_unit: string
          company_id: string
          created_at: string | null
          id: string
          labor_center_id: string | null
          machine_center_id: string | null
          name: string
          overhead_mode: string | null
          overhead_value: number | null
          setup_min: number | null
          std_time_min_per_base: number
          updated_at: string | null
        }
        Insert: {
          base_unit: string
          company_id: string
          created_at?: string | null
          id?: string
          labor_center_id?: string | null
          machine_center_id?: string | null
          name: string
          overhead_mode?: string | null
          overhead_value?: number | null
          setup_min?: number | null
          std_time_min_per_base: number
          updated_at?: string | null
        }
        Update: {
          base_unit?: string
          company_id?: string
          created_at?: string | null
          id?: string
          labor_center_id?: string | null
          machine_center_id?: string | null
          name?: string
          overhead_mode?: string | null
          overhead_value?: number | null
          setup_min?: number | null
          std_time_min_per_base?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "operations_base_unit_fkey"
            columns: ["base_unit"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "operations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operations_labor_center_id_fkey"
            columns: ["labor_center_id"]
            isOneToOne: false
            referencedRelation: "work_centers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operations_machine_center_id_fkey"
            columns: ["machine_center_id"]
            isOneToOne: false
            referencedRelation: "work_centers"
            referencedColumns: ["id"]
          },
        ]
      }
      order_installments: {
        Row: {
          amount: number
          bank_account: string | null
          company_id: string
          created_at: string
          due_date: string
          fee_amount: number | null
          id: string
          installment_number: number
          mod_quote_id: string | null
          net_received_amount: number | null
          notes: string | null
          payment_method: string | null
          payment_method_id: string | null
          quote_id: string | null
          received_amount: number | null
          received_date: string | null
          status: string
          updated_at: string
        }
        Insert: {
          amount: number
          bank_account?: string | null
          company_id: string
          created_at?: string
          due_date: string
          fee_amount?: number | null
          id?: string
          installment_number: number
          mod_quote_id?: string | null
          net_received_amount?: number | null
          notes?: string | null
          payment_method?: string | null
          payment_method_id?: string | null
          quote_id?: string | null
          received_amount?: number | null
          received_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          bank_account?: string | null
          company_id?: string
          created_at?: string
          due_date?: string
          fee_amount?: number | null
          id?: string
          installment_number?: number
          mod_quote_id?: string | null
          net_received_amount?: number | null
          notes?: string | null
          payment_method?: string | null
          payment_method_id?: string | null
          quote_id?: string | null
          received_amount?: number | null
          received_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_installments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_installments_mod_quote_id_fkey"
            columns: ["mod_quote_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_orcamentos_propostas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_installments_mod_quote_id_fkey"
            columns: ["mod_quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_installments_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_installments_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes_deprecated"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string
          product_description: string | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
        }
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          product_description?: string | null
          product_name: string
          quantity?: number
          total_price: number
          unit_price: number
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          product_description?: string | null
          product_name?: string
          quantity?: number
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          company_id: string
          created_at: string
          customer_address: string | null
          customer_email: string | null
          customer_name: string
          customer_phone: string | null
          delivery_date: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          notes: string | null
          status: string
          total_amount: number
          updated_at: string
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          customer_address?: string | null
          customer_email?: string | null
          customer_name: string
          customer_phone?: string | null
          delivery_date?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          notes?: string | null
          status?: string
          total_amount: number
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          customer_address?: string | null
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string | null
          delivery_date?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          notes?: string | null
          status?: string
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_methods: {
        Row: {
          code: string
          company_id: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          requires_bank_account: boolean
        }
        Insert: {
          code: string
          company_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          requires_bank_account?: boolean
        }
        Update: {
          code?: string
          company_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          requires_bank_account?: boolean
        }
        Relationships: []
      }
      payment_terms_deprecated: {
        Row: {
          company_id: string
          created_at: string
          description: string | null
          hub_company_id: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          description?: string | null
          hub_company_id?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          description?: string | null
          hub_company_id?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_terms_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      price_list_items: {
        Row: {
          calc_snapshot: Json | null
          created_at: string | null
          id: string
          price_list_id: string | null
          product_id: string | null
          sell_unit: string
          suggested_price: number | null
          target_margin_percent: number | null
          updated_at: string | null
        }
        Insert: {
          calc_snapshot?: Json | null
          created_at?: string | null
          id?: string
          price_list_id?: string | null
          product_id?: string | null
          sell_unit: string
          suggested_price?: number | null
          target_margin_percent?: number | null
          updated_at?: string | null
        }
        Update: {
          calc_snapshot?: Json | null
          created_at?: string | null
          id?: string
          price_list_id?: string | null
          product_id?: string | null
          sell_unit?: string
          suggested_price?: number | null
          target_margin_percent?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "price_list_items_price_list_id_fkey"
            columns: ["price_list_id"]
            isOneToOne: false
            referencedRelation: "price_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_list_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "pricing_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_list_items_sell_unit_fkey"
            columns: ["sell_unit"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["code"]
          },
        ]
      }
      price_lists: {
        Row: {
          channel: string | null
          company_id: string
          created_at: string | null
          id: string
          min_mc_percent: number | null
          name: string
          rounding_rule: string | null
          updated_at: string | null
        }
        Insert: {
          channel?: string | null
          company_id: string
          created_at?: string | null
          id?: string
          min_mc_percent?: number | null
          name: string
          rounding_rule?: string | null
          updated_at?: string | null
        }
        Update: {
          channel?: string | null
          company_id?: string
          created_at?: string | null
          id?: string
          min_mc_percent?: number | null
          name?: string
          rounding_rule?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "price_lists_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_products: {
        Row: {
          active: boolean | null
          base_unit: string | null
          code: string | null
          company_id: string
          coverage_width_mm: number | null
          created_at: string | null
          grade_id: string | null
          id: string
          length_m: number | null
          name: string
          species_id: string | null
          thickness_mm: number | null
          updated_at: string | null
          use_coverage_width: boolean | null
          width_mm: number | null
        }
        Insert: {
          active?: boolean | null
          base_unit?: string | null
          code?: string | null
          company_id: string
          coverage_width_mm?: number | null
          created_at?: string | null
          grade_id?: string | null
          id?: string
          length_m?: number | null
          name: string
          species_id?: string | null
          thickness_mm?: number | null
          updated_at?: string | null
          use_coverage_width?: boolean | null
          width_mm?: number | null
        }
        Update: {
          active?: boolean | null
          base_unit?: string | null
          code?: string | null
          company_id?: string
          coverage_width_mm?: number | null
          created_at?: string | null
          grade_id?: string | null
          id?: string
          length_m?: number | null
          name?: string
          species_id?: string | null
          thickness_mm?: number | null
          updated_at?: string | null
          use_coverage_width?: boolean | null
          width_mm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pricing_products_base_unit_fkey"
            columns: ["base_unit"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "pricing_products_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_products_grade_id_fkey"
            columns: ["grade_id"]
            isOneToOne: false
            referencedRelation: "grades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_products_species_id_fkey"
            columns: ["species_id"]
            isOneToOne: false
            referencedRelation: "species"
            referencedColumns: ["id"]
          },
        ]
      }
      process_policies: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          mode: string | null
          percent_fallback: number | null
          product_id: string | null
          updated_at: string | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          mode?: string | null
          percent_fallback?: number | null
          product_id?: string | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          mode?: string | null
          percent_fallback?: number | null
          product_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "process_policies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "process_policies_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "pricing_products"
            referencedColumns: ["id"]
          },
        ]
      }
      production_history: {
        Row: {
          changed_by: string | null
          company_id: string
          created_at: string | null
          id: string
          new_status: string
          notes: string | null
          previous_status: string | null
          production_order_id: string
        }
        Insert: {
          changed_by?: string | null
          company_id: string
          created_at?: string | null
          id?: string
          new_status: string
          notes?: string | null
          previous_status?: string | null
          production_order_id: string
        }
        Update: {
          changed_by?: string | null
          company_id?: string
          created_at?: string | null
          id?: string
          new_status?: string
          notes?: string | null
          previous_status?: string | null
          production_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "production_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "production_history_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_history_production_order_id_fkey"
            columns: ["production_order_id"]
            isOneToOne: false
            referencedRelation: "mod_producao_ordens"
            referencedColumns: ["id"]
          },
        ]
      }
      production_order_history: {
        Row: {
          action_description: string
          action_details: Json | null
          action_type: string
          company_id: string
          created_at: string | null
          id: string
          performed_by: string | null
          performed_by_name: string | null
          production_order_id: string
        }
        Insert: {
          action_description: string
          action_details?: Json | null
          action_type: string
          company_id: string
          created_at?: string | null
          id?: string
          performed_by?: string | null
          performed_by_name?: string | null
          production_order_id: string
        }
        Update: {
          action_description?: string
          action_details?: Json | null
          action_type?: string
          company_id?: string
          created_at?: string | null
          id?: string
          performed_by?: string | null
          performed_by_name?: string | null
          production_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "production_order_history_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_order_history_production_order_id_fkey"
            columns: ["production_order_id"]
            isOneToOne: false
            referencedRelation: "mod_producao_ordens"
            referencedColumns: ["id"]
          },
        ]
      }
      production_order_steps: {
        Row: {
          company_id: string
          completed_at: string | null
          completed_by: string | null
          created_at: string | null
          executor_observation: string | null
          id: string
          is_completed: boolean | null
          production_order_id: string
          step_description: string | null
          step_name: string
          step_order: number
          updated_at: string | null
          vendor_observation: string | null
        }
        Insert: {
          company_id: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string | null
          executor_observation?: string | null
          id?: string
          is_completed?: boolean | null
          production_order_id: string
          step_description?: string | null
          step_name: string
          step_order?: number
          updated_at?: string | null
          vendor_observation?: string | null
        }
        Update: {
          company_id?: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string | null
          executor_observation?: string | null
          id?: string
          is_completed?: boolean | null
          production_order_id?: string
          step_description?: string | null
          step_name?: string
          step_order?: number
          updated_at?: string | null
          vendor_observation?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "production_order_steps_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_order_steps_production_order_id_fkey"
            columns: ["production_order_id"]
            isOneToOne: false
            referencedRelation: "mod_producao_ordens"
            referencedColumns: ["id"]
          },
        ]
      }
      production_pause_reasons: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          is_default: boolean | null
          reason_text: string
          usage_count: number | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          reason_text: string
          usage_count?: number | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          reason_text?: string
          usage_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "production_pause_reasons_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      production_pauses: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          pause_duration_minutes: number | null
          pause_reason: string
          paused_at: string
          paused_by: string | null
          production_order_id: string
          resumed_at: string | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          pause_duration_minutes?: number | null
          pause_reason: string
          paused_at?: string
          paused_by?: string | null
          production_order_id: string
          resumed_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          pause_duration_minutes?: number | null
          pause_reason?: string
          paused_at?: string
          paused_by?: string | null
          production_order_id?: string
          resumed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "production_pauses_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_pauses_production_order_id_fkey"
            columns: ["production_order_id"]
            isOneToOne: false
            referencedRelation: "mod_producao_ordens"
            referencedColumns: ["id"]
          },
        ]
      }
      production_step_templates: {
        Row: {
          company_id: string
          created_at: string | null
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
          id?: string
          is_default?: boolean | null
          step_description?: string | null
          step_name?: string
          updated_at?: string | null
          usage_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "production_step_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          approved_at: string | null
          approved_by: string | null
          avatar_url: string | null
          birth_date: string | null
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
          cpf: string | null
          created_at: string
          department: string | null
          email: string
          first_name: string | null
          hire_date: string | null
          id: string
          is_active: boolean | null
          is_archived: boolean | null
          last_name: string | null
          name: string
          phone: string | null
          position: string | null
          rejection_reason: string | null
          role: Database["public"]["Enums"]["user_role"]
          salary: number | null
          status: Database["public"]["Enums"]["user_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          address?: string | null
          approved_at?: string | null
          approved_by?: string | null
          avatar_url?: string | null
          birth_date?: string | null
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
          company_id?: string | null
          cpf?: string | null
          created_at?: string
          department?: string | null
          email: string
          first_name?: string | null
          hire_date?: string | null
          id?: string
          is_active?: boolean | null
          is_archived?: boolean | null
          last_name?: string | null
          name: string
          phone?: string | null
          position?: string | null
          rejection_reason?: string | null
          role: Database["public"]["Enums"]["user_role"]
          salary?: number | null
          status?: Database["public"]["Enums"]["user_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          approved_at?: string | null
          approved_by?: string | null
          avatar_url?: string | null
          birth_date?: string | null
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
          company_id?: string | null
          cpf?: string | null
          created_at?: string
          department?: string | null
          email?: string
          first_name?: string | null
          hire_date?: string | null
          id?: string
          is_active?: boolean | null
          is_archived?: boolean | null
          last_name?: string | null
          name?: string
          phone?: string | null
          position?: string | null
          rejection_reason?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          salary?: number | null
          status?: Database["public"]["Enums"]["user_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      quality_control: {
        Row: {
          company_id: string
          created_at: string | null
          customer_id: string | null
          id: string
          inspected_at: string | null
          inspection_notes: string | null
          inspector_id: string | null
          issues_found: string | null
          production_order_id: string
          resolution_notes: string | null
          status: string
          updated_at: string | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          customer_id?: string | null
          id?: string
          inspected_at?: string | null
          inspection_notes?: string | null
          inspector_id?: string | null
          issues_found?: string | null
          production_order_id: string
          resolution_notes?: string | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          customer_id?: string | null
          id?: string
          inspected_at?: string | null
          inspection_notes?: string | null
          inspector_id?: string | null
          issues_found?: string | null
          production_order_id?: string
          resolution_notes?: string | null
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quality_control_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quality_control_inspector_id_fkey"
            columns: ["inspector_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "quality_control_production_order_id_fkey"
            columns: ["production_order_id"]
            isOneToOne: false
            referencedRelation: "mod_producao_ordens"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_items_deprecated: {
        Row: {
          calc_snapshot: Json | null
          created_at: string
          description: string | null
          id: string
          product_code: string | null
          product_name: string
          quantity: number
          quote_id: string
          total_price: number
          unit_price: number
          updated_at: string
        }
        Insert: {
          calc_snapshot?: Json | null
          created_at?: string
          description?: string | null
          id?: string
          product_code?: string | null
          product_name: string
          quantity?: number
          quote_id: string
          total_price?: number
          unit_price?: number
          updated_at?: string
        }
        Update: {
          calc_snapshot?: Json | null
          created_at?: string
          description?: string | null
          id?: string
          product_code?: string | null
          product_name?: string
          quantity?: number
          quote_id?: string
          total_price?: number
          unit_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_items_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes_deprecated"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes_deprecated: {
        Row: {
          amount_to_receive: number | null
          card_fee_amount: number | null
          company_id: string
          created_at: string
          customer_email: string | null
          customer_id: string
          customer_name: string | null
          customer_phone: string | null
          discount_amount: number | null
          document_number: string | null
          due_date: string | null
          financial_entry_id: string | null
          gross_amount: number | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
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
          status: string
          total: number
          total_value: number | null
          updated_at: string
          valid_until: string | null
        }
        Insert: {
          amount_to_receive?: number | null
          card_fee_amount?: number | null
          company_id: string
          created_at?: string
          customer_email?: string | null
          customer_id: string
          customer_name?: string | null
          customer_phone?: string | null
          discount_amount?: number | null
          document_number?: string | null
          due_date?: string | null
          financial_entry_id?: string | null
          gross_amount?: number | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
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
          status?: string
          total?: number
          total_value?: number | null
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          amount_to_receive?: number | null
          card_fee_amount?: number | null
          company_id?: string
          created_at?: string
          customer_email?: string | null
          customer_id?: string
          customer_name?: string | null
          customer_phone?: string | null
          discount_amount?: number | null
          document_number?: string | null
          due_date?: string | null
          financial_entry_id?: string | null
          gross_amount?: number | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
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
          status?: string
          total?: number
          total_value?: number | null
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quotes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers_deprecated"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      reference_library: {
        Row: {
          category: string | null
          company_id: string
          created_at: string | null
          description: string | null
          hub_company_id: string
          id: string
          name: string
          type: string
          updated_at: string | null
          url: string
          user_id: string
        }
        Insert: {
          category?: string | null
          company_id: string
          created_at?: string | null
          description?: string | null
          hub_company_id: string
          id?: string
          name: string
          type: string
          updated_at?: string | null
          url: string
          user_id: string
        }
        Update: {
          category?: string | null
          company_id?: string
          created_at?: string | null
          description?: string | null
          hub_company_id?: string
          id?: string
          name?: string
          type?: string
          updated_at?: string | null
          url?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reference_library_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reference_library_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_commissions: {
        Row: {
          commission_amount: number
          created_at: string | null
          hub_company_id: string
          id: string
          notes: string | null
          payment_date: string | null
          payment_method: string | null
          payment_status: string
          referral_id: string
          updated_at: string | null
        }
        Insert: {
          commission_amount: number
          created_at?: string | null
          hub_company_id: string
          id?: string
          notes?: string | null
          payment_date?: string | null
          payment_method?: string | null
          payment_status?: string
          referral_id: string
          updated_at?: string | null
        }
        Update: {
          commission_amount?: number
          created_at?: string | null
          hub_company_id?: string
          id?: string
          notes?: string | null
          payment_date?: string | null
          payment_method?: string | null
          payment_status?: string
          referral_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referral_commissions_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_commissions_referral_id_fkey"
            columns: ["referral_id"]
            isOneToOne: false
            referencedRelation: "referrals"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          commission_percentage: number | null
          conversion_date: string | null
          created_at: string | null
          deal_id: string | null
          estimated_value: number | null
          hub_company_id: string
          id: string
          notes: string | null
          referral_source: string
          referred_email: string | null
          referred_name: string
          referred_phone: string | null
          referrer_email: string | null
          referrer_name: string
          referrer_phone: string | null
          status: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          commission_percentage?: number | null
          conversion_date?: string | null
          created_at?: string | null
          deal_id?: string | null
          estimated_value?: number | null
          hub_company_id: string
          id?: string
          notes?: string | null
          referral_source?: string
          referred_email?: string | null
          referred_name: string
          referred_phone?: string | null
          referrer_email?: string | null
          referrer_name: string
          referrer_phone?: string | null
          status?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          commission_percentage?: number | null
          conversion_date?: string | null
          created_at?: string | null
          deal_id?: string | null
          estimated_value?: number | null
          hub_company_id?: string
          id?: string
          notes?: string | null
          referral_source?: string
          referred_email?: string | null
          referred_name?: string
          referred_phone?: string | null
          referrer_email?: string | null
          referrer_name?: string
          referrer_phone?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      routings: {
        Row: {
          base_override: string | null
          company_id: string
          created_at: string | null
          id: string
          notes: string | null
          operation_id: string | null
          product_id: string | null
          sequence: number
          setup_min_override: number | null
          time_min_per_base_override: number | null
          updated_at: string | null
        }
        Insert: {
          base_override?: string | null
          company_id: string
          created_at?: string | null
          id?: string
          notes?: string | null
          operation_id?: string | null
          product_id?: string | null
          sequence: number
          setup_min_override?: number | null
          time_min_per_base_override?: number | null
          updated_at?: string | null
        }
        Update: {
          base_override?: string | null
          company_id?: string
          created_at?: string | null
          id?: string
          notes?: string | null
          operation_id?: string | null
          product_id?: string | null
          sequence?: number
          setup_min_override?: number | null
          time_min_per_base_override?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "routings_base_override_fkey"
            columns: ["base_override"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "routings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "routings_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: false
            referencedRelation: "operations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "routings_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "pricing_products"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_posts: {
        Row: {
          campaign_id: string | null
          company_id: string
          content: string
          created_at: string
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
        Insert: {
          campaign_id?: string | null
          company_id: string
          content: string
          created_at?: string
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
          company_id?: string
          content?: string
          created_at?: string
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
        Relationships: [
          {
            foreignKeyName: "scheduled_posts_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "mod_marketing_campanhas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_posts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      settings: {
        Row: {
          category: string
          created_at: string | null
          hub_company_id: string | null
          id: string
          key: string
          updated_at: string | null
          value: string
        }
        Insert: {
          category?: string
          created_at?: string | null
          hub_company_id?: string | null
          id?: string
          key: string
          updated_at?: string | null
          value: string
        }
        Update: {
          category?: string
          created_at?: string | null
          hub_company_id?: string | null
          id?: string
          key?: string
          updated_at?: string | null
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "settings_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      species: {
        Row: {
          active: boolean | null
          company_id: string
          created_at: string | null
          id: string
          name: string
          notes: string | null
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          company_id: string
          created_at?: string | null
          id?: string
          name: string
          notes?: string | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          company_id?: string
          created_at?: string | null
          id?: string
          name?: string
          notes?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "species_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      strategic_goals: {
        Row: {
          category: string
          created_at: string | null
          current_value: number | null
          description: string | null
          hub_company_id: string
          id: string
          priority: string
          start_date: string
          status: string
          target_date: string
          target_value: number | null
          title: string
          unit: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string | null
          current_value?: number | null
          description?: string | null
          hub_company_id: string
          id?: string
          priority?: string
          start_date: string
          status?: string
          target_date: string
          target_value?: number | null
          title: string
          unit?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string | null
          current_value?: number | null
          description?: string | null
          hub_company_id?: string
          id?: string
          priority?: string
          start_date?: string
          status?: string
          target_date?: string
          target_value?: number | null
          title?: string
          unit?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "strategic_goals_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_products: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          lead_time_days: number | null
          minimum_order_quantity: number | null
          name: string
          sku: string | null
          specifications: Json | null
          supplier_id: string
          unit_of_measure: string | null
          unit_price: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          lead_time_days?: number | null
          minimum_order_quantity?: number | null
          name: string
          sku?: string | null
          specifications?: Json | null
          supplier_id: string
          unit_of_measure?: string | null
          unit_price?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          lead_time_days?: number | null
          minimum_order_quantity?: number | null
          name?: string
          sku?: string | null
          specifications?: Json | null
          supplier_id?: string
          unit_of_measure?: string | null
          unit_price?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      unit_conversions: {
        Row: {
          company_id: string
          created_at: string | null
          formula: string
          from_unit: string
          id: string
          notes: string | null
          product_id: string | null
          to_unit: string
          updated_at: string | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          formula: string
          from_unit: string
          id?: string
          notes?: string | null
          product_id?: string | null
          to_unit: string
          updated_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          formula?: string
          from_unit?: string
          id?: string
          notes?: string | null
          product_id?: string | null
          to_unit?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "unit_conversions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_conversions_from_unit_fkey"
            columns: ["from_unit"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "unit_conversions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "pricing_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_conversions_to_unit_fkey"
            columns: ["to_unit"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["code"]
          },
        ]
      }
      units: {
        Row: {
          code: string
          created_at: string | null
          label: string
          updated_at: string | null
        }
        Insert: {
          code: string
          created_at?: string | null
          label: string
          updated_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          label?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          access_level: number | null
          color: string | null
          created_at: string
          default_permissions: Json | null
          description: string | null
          display_name: string | null
          icon: string | null
          id: string
          is_system_role: boolean | null
          role: Database["public"]["Enums"]["user_role"]
          role_name: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          access_level?: number | null
          color?: string | null
          created_at?: string
          default_permissions?: Json | null
          description?: string | null
          display_name?: string | null
          icon?: string | null
          id?: string
          is_system_role?: boolean | null
          role: Database["public"]["Enums"]["user_role"]
          role_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_level?: number | null
          color?: string | null
          created_at?: string
          default_permissions?: Json | null
          description?: string | null
          display_name?: string | null
          icon?: string | null
          id?: string
          is_system_role?: boolean | null
          role?: Database["public"]["Enums"]["user_role"]
          role_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vehicles: {
        Row: {
          company_id: string
          created_at: string
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string
          km: number | null
          plate: string
          status: string
          type: string
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          km?: number | null
          plate: string
          status?: string
          type: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string
          km?: number | null
          plate?: string
          status?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicles_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicles_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
      }
      work_centers: {
        Row: {
          active: boolean | null
          company_id: string
          cost_center: string | null
          created_at: string | null
          hourly_rate: number
          id: string
          name: string
          oee_efficiency: number | null
          type: string | null
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          company_id: string
          cost_center?: string | null
          created_at?: string | null
          hourly_rate: number
          id?: string
          name: string
          oee_efficiency?: number | null
          type?: string | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          company_id?: string
          cost_center?: string | null
          created_at?: string | null
          hourly_rate?: number
          id?: string
          name?: string
          oee_efficiency?: number | null
          type?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "work_centers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      cash_entries: {
        Row: {
          account: string | null
          amount: number | null
          bank_account_id: string | null
          chart_account_id: string | null
          company_id: string | null
          cost_center_id: string | null
          created_at: string | null
          customer_supplier_id: string | null
          date: string | null
          description: string | null
          document_number: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          payment_date: string | null
          payment_method_id: string | null
          recurrence_end_date: string | null
          recurrence_type: string | null
          source_ref: string | null
          status: string | null
          type: string | null
          updated_at: string | null
        }
        Insert: {
          account?: string | null
          amount?: number | null
          bank_account_id?: string | null
          chart_account_id?: string | null
          company_id?: string | null
          cost_center_id?: string | null
          created_at?: string | null
          customer_supplier_id?: string | null
          date?: string | null
          description?: string | null
          document_number?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          payment_date?: string | null
          payment_method_id?: string | null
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
          chart_account_id?: string | null
          company_id?: string | null
          cost_center_id?: string | null
          created_at?: string | null
          customer_supplier_id?: string | null
          date?: string | null
          description?: string | null
          document_number?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          payment_date?: string | null
          payment_method_id?: string | null
          recurrence_end_date?: string | null
          recurrence_type?: string | null
          source_ref?: string | null
          status?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_mod_fin_lanc_bank_account"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_mod_fin_lanc_chart_account"
            columns: ["chart_account_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_mod_fin_lanc_cost_center"
            columns: ["cost_center_id"]
            isOneToOne: false
            referencedRelation: "cost_centers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_mod_fin_lanc_payment_method"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_financeiro_lancamentos_caixa_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_financeiro_lancamentos_caixa_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
      }
      company_access_audit: {
        Row: {
          access_denied: boolean | null
          action: string | null
          company_id: string | null
          created_at: string | null
          denial_reason: string | null
          id: string | null
          ip_address: unknown
          table_name: string | null
          target_company: string | null
          target_company_id: string | null
          user_company: string | null
          user_email: string | null
          user_id: string | null
          user_name: string | null
          user_role: Database["public"]["Enums"]["user_role"] | null
        }
        Relationships: []
      }
      customers: {
        Row: {
          address: string | null
          block: string | null
          city: string | null
          company_id: string | null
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
          street_name: string | null
          street_type: string | null
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          block?: string | null
          city?: string | null
          company_id?: string | null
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
          street_name?: string | null
          street_type?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          block?: string | null
          city?: string | null
          company_id?: string | null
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
          street_name?: string | null
          street_type?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_clientes_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_clientes_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_terms: {
        Row: {
          company_id: string | null
          created_at: string | null
          description: string | null
          hub_company_id: string | null
          id: string | null
          is_active: boolean | null
          name: string | null
          updated_at: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          description?: string | null
          hub_company_id?: string | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_orcamentos_condicoes_pagament_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_items: {
        Row: {
          calc_snapshot: Json | null
          created_at: string | null
          description: string | null
          dof_color_tag: string | null
          dof_lote_id: string | null
          dof_number: string | null
          id: string | null
          product_code: string | null
          product_name: string | null
          quantity: number | null
          quote_id: string | null
          total_price: number | null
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
          product_code?: string | null
          product_name?: string | null
          quantity?: number | null
          quote_id?: string | null
          total_price?: number | null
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
          product_code?: string | null
          product_name?: string | null
          quantity?: number | null
          quote_id?: string | null
          total_price?: number | null
          unit_price?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_mod_comercial_orcamentos_itens_quote_id"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_orcamentos_propostas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_mod_comercial_orcamentos_itens_quote_id"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_orcamentos_itens_quote"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_orcamentos_propostas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_orcamentos_itens_quote"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_itens_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "mod_erp_stock_dof_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_itens_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_dof_summary"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_itens_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_product_dof_history"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_itens_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_rastreabilidade_completa"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_itens_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_orcamentos_propostas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_itens_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes: {
        Row: {
          amount_to_receive: number | null
          card_fee_amount: number | null
          company_id: string | null
          created_at: string | null
          customer_email: string | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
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
        Relationships: [
          {
            foreignKeyName: "mod_comercial_orcamentos_propostas_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_propostas_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_propostas_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_propostas_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_propostas_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_orcamentos_propostas_salesperson_id_fkey"
            columns: ["salesperson_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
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
        Relationships: []
      }
      v_dre_consolidada: {
        Row: {
          ano: number | null
          category: string | null
          company_id: string | null
          conta_nome: string | null
          date: string | null
          dre_classification: string | null
          dre_order: number | null
          mes: number | null
          status: string | null
          subcategory: string | null
          type: string | null
          valor_total: number | null
        }
        Relationships: []
      }
      v_performance_index_usage: {
        Row: {
          index_scans: number | null
          index_size: string | null
          indexname: unknown
          schemaname: unknown
          tablename: unknown
          tuples_fetched: number | null
          tuples_read: number | null
        }
        Relationships: []
      }
      v_performance_rls_policies: {
        Row: {
          policies: unknown[] | null
          policy_count: number | null
          schemaname: unknown
          tablename: unknown
        }
        Relationships: []
      }
      v_performance_table_cache_hit: {
        Row: {
          cache_hit_ratio: number | null
          cache_hits: number | null
          disk_reads: number | null
          schemaname: unknown
          table_size: string | null
          tablename: unknown
        }
        Relationships: []
      }
      v_performance_table_growth: {
        Row: {
          dead_tuple_ratio: number | null
          dead_tuples: number | null
          deletes: number | null
          inserts: number | null
          last_autovacuum: string | null
          last_vacuum: string | null
          live_tuples: number | null
          schemaname: unknown
          tablename: unknown
          total_size: string | null
          updates: number | null
        }
        Relationships: []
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
        Relationships: [
          {
            foreignKeyName: "mod_erp_stock_dof_cargas_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      v_products_by_species: {
        Row: {
          hub_company_id: string | null
          scientific_name: string | null
          species_name: string | null
          tipo_origem: string | null
          total_products: number | null
          total_stock: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_estoque_produto_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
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
        Relationships: [
          {
            foreignKeyName: "mod_erp_stock_dof_cargas_hub_company_id_fkey"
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
        ]
      }
      v_security_audit: {
        Row: {
          item: string | null
          status: string | null
          total: string | null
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
        Relationships: [
          {
            foreignKeyName: "mod_erp_stock_dof_cargas_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "mod_erp_stock_dof_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_cargas_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_dof_summary"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_cargas_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_product_dof_history"
            referencedColumns: ["dof_lote_id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_cargas_dof_lote_id_fkey"
            columns: ["dof_lote_id"]
            isOneToOne: false
            referencedRelation: "v_rastreabilidade_completa"
            referencedColumns: ["dof_lote_id"]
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
          {
            foreignKeyName: "mod_erp_stock_dof_cargas_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_product_dof_history"
            referencedColumns: ["product_id"]
          },
          {
            foreignKeyName: "mod_erp_stock_dof_cargas_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "v_rastreabilidade_completa"
            referencedColumns: ["product_id"]
          },
        ]
      }
      vw_clientes: {
        Row: {
          address: string | null
          block: string | null
          city: string | null
          company_id: string | null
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
          street_name: string | null
          street_type: string | null
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          block?: string | null
          city?: string | null
          company_id?: string | null
          condominium?: string | null
          created_at?: string | null
          customer_type?: never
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
          street_name?: string | null
          street_type?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          block?: string | null
          city?: string | null
          company_id?: string | null
          condominium?: string | null
          created_at?: string | null
          customer_type?: never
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
          street_name?: string | null
          street_type?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_contacts_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_contacts_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_marketing_leads: {
        Row: {
          assigned_to: string | null
          budget_range: string | null
          campaign_id: string | null
          company_id: string | null
          created_at: string | null
          email: string | null
          hub_company_id: string | null
          hub_unit_id: string | null
          id: string | null
          interest: string | null
          landing_page_id: string | null
          name: string | null
          notes: string | null
          phone: string | null
          source: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          assigned_to?: string | null
          budget_range?: string | null
          campaign_id?: string | null
          company_id?: string | null
          created_at?: string | null
          email?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          interest?: string | null
          landing_page_id?: string | null
          name?: string | null
          notes?: string | null
          phone?: string | null
          source?: string | null
          status?: never
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          budget_range?: string | null
          campaign_id?: string | null
          company_id?: string | null
          created_at?: string | null
          email?: string | null
          hub_company_id?: string | null
          hub_unit_id?: string | null
          id?: string | null
          interest?: string | null
          landing_page_id?: string | null
          name?: string | null
          notes?: string | null
          phone?: string | null
          source?: string | null
          status?: never
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_contacts_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_contacts_hub_unit_id_fkey"
            columns: ["hub_unit_id"]
            isOneToOne: false
            referencedRelation: "core_hub_business_units"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_whatsapp_contacts_with_scope: {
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
          id: string | null
          import_source: string | null
          instance_effective_scope:
            | Database["public"]["Enums"]["hub_tenant_scope"]
            | null
          instance_id: string | null
          instance_is_global: boolean | null
          instance_name: string | null
          instance_scope_set_id: string | null
          is_active: boolean | null
          last_seen_at: string | null
          metadata: Json | null
          notes: string | null
          tags: string[] | null
          updated_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_contact_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_chat_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_contacts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_contacts_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "mod_comercial_atendimento_whatsapp_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_contacts_instance_id_fkey"
            columns: ["instance_id"]
            isOneToOne: false
            referencedRelation: "vw_whatsapp_incomplete_setups"
            referencedColumns: ["instance_id"]
          },
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_instances_scope_set_id_fkey"
            columns: ["instance_scope_set_id"]
            isOneToOne: false
            referencedRelation: "core_hub_scope_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_whatsapp_incomplete_setups: {
        Row: {
          hub_company_id: string | null
          import_source: string | null
          instance_id: string | null
          instance_name: string | null
          overall_status: string | null
          setup_completed: boolean | null
          setup_created_at: string | null
          setup_id: string | null
          setup_updated_at: string | null
          step_connect_status: string | null
          step_contacts_status: string | null
          step_create_status: string | null
          step_messages_status: string | null
          step_settings_status: string | null
          step_webhooks_status: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mod_comercial_atendimento_whatsapp_instance_hub_company_id_fkey"
            columns: ["hub_company_id"]
            isOneToOne: false
            referencedRelation: "core_hub_companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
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
      get_resource_scope_info: {
        Args: {
          p_effective_scope: Database["public"]["Enums"]["hub_tenant_scope"]
          p_is_global: boolean
          p_scope_set_id: string
        }
        Returns: Json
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
