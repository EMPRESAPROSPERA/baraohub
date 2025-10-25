// Tipos gerados automaticamente do schema do Supabase
// Gerado em: 2025-08-05T22:01:33.836Z

export interface Database {
  public: {
    Tables: {
      activity_log: {
        Row: {
        };
        Insert: {
        };
        Update: {
        };
      };
      negocios: {
        Row: {
          id: string | null;
          title: string | null;
          description: string | null;
          value: number | null;
          stage: string | null;
          priority: string | null;
          estimated_close_date: string | null;
          actual_close_date: string | null;
          company_id: string | null;
          funnel_id: string | null;
          assigned_to: string | null;
          created_by: string | null;
          created_at: string | null;
          updated_at: string | null;
          sequence_id: string | null;
        };
        Insert: {
          id?: string | null;
          title?: string | null;
          description?: string | null;
          value?: number | null;
          stage?: string | null;
          priority?: string | null;
          estimated_close_date?: string | null;
          actual_close_date?: string | null;
          company_id?: string | null;
          funnel_id?: string | null;
          assigned_to?: string | null;
          created_by?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
          sequence_id?: string | null;
        };
        Update: {
          id?: string | null;
          title?: string | null;
          description?: string | null;
          value?: number | null;
          stage?: string | null;
          priority?: string | null;
          estimated_close_date?: string | null;
          actual_close_date?: string | null;
          company_id?: string | null;
          funnel_id?: string | null;
          assigned_to?: string | null;
          created_by?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
          sequence_id?: string | null;
        };
      };
      chat_conversations: {
        Row: {
          id: string | null;
          client_name: string | null;
          client_phone: string | null;
          client_email: string | null;
          status: string | null;
          assigned_to: string | null;
          channel: string | null;
          tags: string | null;
          last_message: string | null;
          last_contact: string | null;
          user_id: string | null;
          created_at: string | null;
          updated_at: string | null;
          status_detail: string | null;
          origin_number: string | null;
          client_id: string | null;
          last_message_at: string | null;
          is_waiting: boolean | null;
          priority: number | null;
          queue_position: string | null;
          negocio_id: string | null;
          funnel_name: string | null;
          stage_name: string | null;
          whatsapp_instance_name: string | null;
          wa_remote_jid: string | null;
          seller_tag: string | null;
          moved_to_crm: boolean | null;
          moved_to_crm_at: string | null;
          conversation_type: string | null;
          wa_is_group: boolean | null;
          group_name: string | null;
          group_description: string | null;
          avatar_url: string | null;
          wa_participant_count: number | null;
          is_archived_whatsapp: boolean | null;
          is_muted: boolean | null;
          last_unread_message_at: string | null;
          unread_count: number | null;
          history_imported_at: string | null;
          history_import_status: string | null;
          ai_active: boolean | null;
          conversation_category: string | null;
          conversation_summary: string | null;
        };
        Insert: {
          id?: string | null;
          client_name?: string | null;
          client_phone?: string | null;
          client_email?: string | null;
          status?: string | null;
          assigned_to?: string | null;
          channel?: string | null;
          tags?: string | null;
          last_message?: string | null;
          last_contact?: string | null;
          user_id?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
          status_detail?: string | null;
          origin_number?: string | null;
          client_id?: string | null;
          last_message_at?: string | null;
          is_waiting?: boolean | null;
          priority?: number | null;
          queue_position?: string | null;
          negocio_id?: string | null;
          funnel_name?: string | null;
          stage_name?: string | null;
          whatsapp_instance_name?: string | null;
          wa_remote_jid?: string | null;
          seller_tag?: string | null;
          moved_to_crm?: boolean | null;
          moved_to_crm_at?: string | null;
          conversation_type?: string | null;
          wa_is_group?: boolean | null;
          group_name?: string | null;
          group_description?: string | null;
          avatar_url?: string | null;
          wa_participant_count?: number | null;
          is_archived_whatsapp?: boolean | null;
          is_muted?: boolean | null;
          last_unread_message_at?: string | null;
          unread_count?: number | null;
          history_imported_at?: string | null;
          history_import_status?: string | null;
          ai_active?: boolean | null;
          conversation_category?: string | null;
          conversation_summary?: string | null;
        };
        Update: {
          id?: string | null;
          client_name?: string | null;
          client_phone?: string | null;
          client_email?: string | null;
          status?: string | null;
          assigned_to?: string | null;
          channel?: string | null;
          tags?: string | null;
          last_message?: string | null;
          last_contact?: string | null;
          user_id?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
          status_detail?: string | null;
          origin_number?: string | null;
          client_id?: string | null;
          last_message_at?: string | null;
          is_waiting?: boolean | null;
          priority?: number | null;
          queue_position?: string | null;
          negocio_id?: string | null;
          funnel_name?: string | null;
          stage_name?: string | null;
          whatsapp_instance_name?: string | null;
          wa_remote_jid?: string | null;
          seller_tag?: string | null;
          moved_to_crm?: boolean | null;
          moved_to_crm_at?: string | null;
          conversation_type?: string | null;
          wa_is_group?: boolean | null;
          group_name?: string | null;
          group_description?: string | null;
          avatar_url?: string | null;
          wa_participant_count?: number | null;
          is_archived_whatsapp?: boolean | null;
          is_muted?: boolean | null;
          last_unread_message_at?: string | null;
          unread_count?: number | null;
          history_imported_at?: string | null;
          history_import_status?: string | null;
          ai_active?: boolean | null;
          conversation_category?: string | null;
          conversation_summary?: string | null;
        };
      };
      whatsapp_integrations: {
        Row: {
          id: string | null;
          user_id: string | null;
          instance_name: string | null;
          api_key: string | null;
          api_url: string | null;
          webhook_url: string | null;
          is_connected: boolean | null;
          auto_reply: boolean | null;
          auto_reply_message: string | null;
          business_hours_enabled: boolean | null;
          business_hours_start: string | null;
          business_hours_end: string | null;
          connection_status: string | null;
          last_connection_check: string | null;
          created_at: string | null;
          updated_at: string | null;
          is_active: boolean | null;
          evolution_settings: any | null;
          webhook_config: any | null;
          evolution_api_info: any | null;
          last_config_sync: string | null;
          is_shared: boolean | null;
        };
        Insert: {
          id?: string | null;
          user_id?: string | null;
          instance_name?: string | null;
          api_key?: string | null;
          api_url?: string | null;
          webhook_url?: string | null;
          is_connected?: boolean | null;
          auto_reply?: boolean | null;
          auto_reply_message?: string | null;
          business_hours_enabled?: boolean | null;
          business_hours_start?: string | null;
          business_hours_end?: string | null;
          connection_status?: string | null;
          last_connection_check?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
          is_active?: boolean | null;
          evolution_settings?: any | null;
          webhook_config?: any | null;
          evolution_api_info?: any | null;
          last_config_sync?: string | null;
          is_shared?: boolean | null;
        };
        Update: {
          id?: string | null;
          user_id?: string | null;
          instance_name?: string | null;
          api_key?: string | null;
          api_url?: string | null;
          webhook_url?: string | null;
          is_connected?: boolean | null;
          auto_reply?: boolean | null;
          auto_reply_message?: string | null;
          business_hours_enabled?: boolean | null;
          business_hours_start?: string | null;
          business_hours_end?: string | null;
          connection_status?: string | null;
          last_connection_check?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
          is_active?: boolean | null;
          evolution_settings?: any | null;
          webhook_config?: any | null;
          evolution_api_info?: any | null;
          last_config_sync?: string | null;
          is_shared?: boolean | null;
        };
      };
      funnels: {
        Row: {
          id: string | null;
          name: string | null;
          description: string | null;
          type: string | null;
          color: string | null;
          user_id: string | null;
          is_active: boolean | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string | null;
          name?: string | null;
          description?: string | null;
          type?: string | null;
          color?: string | null;
          user_id?: string | null;
          is_active?: boolean | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string | null;
          name?: string | null;
          description?: string | null;
          type?: string | null;
          color?: string | null;
          user_id?: string | null;
          is_active?: boolean | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
      };
      funnel_stages: {
        Row: {
          id: string | null;
          funnel_id: string | null;
          name: string | null;
          color: string | null;
          position: number | null;
          is_active: boolean | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string | null;
          funnel_id?: string | null;
          name?: string | null;
          color?: string | null;
          position?: number | null;
          is_active?: boolean | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string | null;
          funnel_id?: string | null;
          name?: string | null;
          color?: string | null;
          position?: number | null;
          is_active?: boolean | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
      };
      tasks: {
        Row: {
        };
        Insert: {
        };
        Update: {
        };
      };
      proposals: {
        Row: {
        };
        Insert: {
        };
        Update: {
        };
      };
      api_credentials: {
        Row: {
        };
        Insert: {
        };
        Update: {
        };
      };
    };
    Views: {
      // Views serão adicionadas aqui
    };
    Functions: {
      // Functions serão adicionadas aqui
    };
  };
}

// Tipos de conveniência
export type ActivityLog = Database['public']['Tables']['activity_log']['Row'];
export type ActivityLogInsert = Database['public']['Tables']['activity_log']['Insert'];
export type ActivityLogUpdate = Database['public']['Tables']['activity_log']['Update'];

export type Negocios = Database['public']['Tables']['negocios']['Row'];
export type NegociosInsert = Database['public']['Tables']['negocios']['Insert'];
export type NegociosUpdate = Database['public']['Tables']['negocios']['Update'];

export type ChatConversations = Database['public']['Tables']['chat_conversations']['Row'];
export type ChatConversationsInsert = Database['public']['Tables']['chat_conversations']['Insert'];
export type ChatConversationsUpdate = Database['public']['Tables']['chat_conversations']['Update'];

export type WhatsappIntegrations = Database['public']['Tables']['whatsapp_integrations']['Row'];
export type WhatsappIntegrationsInsert = Database['public']['Tables']['whatsapp_integrations']['Insert'];
export type WhatsappIntegrationsUpdate = Database['public']['Tables']['whatsapp_integrations']['Update'];

export type Funnels = Database['public']['Tables']['funnels']['Row'];
export type FunnelsInsert = Database['public']['Tables']['funnels']['Insert'];
export type FunnelsUpdate = Database['public']['Tables']['funnels']['Update'];

export type FunnelStages = Database['public']['Tables']['funnel_stages']['Row'];
export type FunnelStagesInsert = Database['public']['Tables']['funnel_stages']['Insert'];
export type FunnelStagesUpdate = Database['public']['Tables']['funnel_stages']['Update'];

export type Tasks = Database['public']['Tables']['tasks']['Row'];
export type TasksInsert = Database['public']['Tables']['tasks']['Insert'];
export type TasksUpdate = Database['public']['Tables']['tasks']['Update'];

export type Proposals = Database['public']['Tables']['proposals']['Row'];
export type ProposalsInsert = Database['public']['Tables']['proposals']['Insert'];
export type ProposalsUpdate = Database['public']['Tables']['proposals']['Update'];

export type ApiCredentials = Database['public']['Tables']['api_credentials']['Row'];
export type ApiCredentialsInsert = Database['public']['Tables']['api_credentials']['Insert'];
export type ApiCredentialsUpdate = Database['public']['Tables']['api_credentials']['Update'];


