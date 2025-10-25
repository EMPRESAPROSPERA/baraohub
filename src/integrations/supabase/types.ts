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
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          activity_type: string
          created_at: string | null
          created_by: string
          deal_id: string | null
          description: string | null
          id: string
          metadata: Json | null
          title: string
        }
        Insert: {
          activity_type: string
          created_at?: string | null
          created_by: string
          deal_id?: string | null
          description?: string | null
          id?: string
          metadata?: Json | null
          title: string
        }
        Update: {
          activity_type?: string
          created_at?: string | null
          created_by?: string
          deal_id?: string | null
          description?: string | null
          id?: string
          metadata?: Json | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_log_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "negocios"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_conversations: {
        Row: {
          ai_active: boolean | null
          assigned_to: string | null
          avatar_url: string | null
          channel: string | null
          client_email: string | null
          client_id: string | null
          client_name: string
          client_phone: string
          company_id: string | null
          conversation_category: string | null
          conversation_summary: string | null
          conversation_type: string | null
          created_at: string
          first_message_at: string | null
          funnel_name: string | null
          group_description: string | null
          group_name: string | null
          history_import_status: string | null
          history_imported_at: string | null
          id: string
          is_archived_whatsapp: boolean | null
          is_muted: boolean | null
          is_waiting: boolean | null
          last_contact: string | null
          last_in_at: string | null
          last_message: string | null
          last_message_at: string | null
          last_out_at: string | null
          last_unread_message_at: string | null
          lead_category: string | null
          lead_origin: string | null
          moved_to_crm: boolean | null
          moved_to_crm_at: string | null
          msg_in: number
          msg_out: number
          msg_total: number
          negocio_id: string | null
          negotiation_value: number | null
          origin_number: string | null
          priority: number | null
          queue_position: number | null
          seller_tag: string | null
          stage_name: string | null
          status: string | null
          status_detail: string | null
          tags: string[] | null
          unread_count: number | null
          updated_at: string
          user_id: string
          wa_chat_id: string | null
          wa_display_name: string | null
          wa_instance_jid_key: string | null
          wa_instance_name: string | null
          wa_is_group: boolean | null
          wa_last_activity_at: string | null
          wa_last_message_direction: string | null
          wa_last_message_id: string | null
          wa_last_message_media_url: string | null
          wa_last_message_remote_jid: string | null
          wa_last_message_source: string | null
          wa_last_message_status: string | null
          wa_last_message_type: string | null
          wa_participant_count: number | null
          wa_phone_e164: string | null
          wa_profile_pic_url: string | null
          wa_push_name: string | null
          wa_remote_jid: string | null
          wa_remote_lid: string | null
          wa_remote_updated_at: string | null
          wa_unread_count: number | null
          wa_window_active: boolean | null
          wa_window_expires: string | null
          wa_window_start: string | null
        }
        Insert: {
          ai_active?: boolean | null
          assigned_to?: string | null
          avatar_url?: string | null
          channel?: string | null
          client_email?: string | null
          client_id?: string | null
          client_name: string
          client_phone: string
          company_id?: string | null
          conversation_category?: string | null
          conversation_summary?: string | null
          conversation_type?: string | null
          created_at?: string
          first_message_at?: string | null
          funnel_name?: string | null
          group_description?: string | null
          group_name?: string | null
          history_import_status?: string | null
          history_imported_at?: string | null
          id?: string
          is_archived_whatsapp?: boolean | null
          is_muted?: boolean | null
          is_waiting?: boolean | null
          last_contact?: string | null
          last_in_at?: string | null
          last_message?: string | null
          last_message_at?: string | null
          last_out_at?: string | null
          last_unread_message_at?: string | null
          lead_category?: string | null
          lead_origin?: string | null
          moved_to_crm?: boolean | null
          moved_to_crm_at?: string | null
          msg_in?: number
          msg_out?: number
          msg_total?: number
          negocio_id?: string | null
          negotiation_value?: number | null
          origin_number?: string | null
          priority?: number | null
          queue_position?: number | null
          seller_tag?: string | null
          stage_name?: string | null
          status?: string | null
          status_detail?: string | null
          tags?: string[] | null
          unread_count?: number | null
          updated_at?: string
          user_id: string
          wa_chat_id?: string | null
          wa_display_name?: string | null
          wa_instance_jid_key?: string | null
          wa_instance_name?: string | null
          wa_is_group?: boolean | null
          wa_last_activity_at?: string | null
          wa_last_message_direction?: string | null
          wa_last_message_id?: string | null
          wa_last_message_media_url?: string | null
          wa_last_message_remote_jid?: string | null
          wa_last_message_source?: string | null
          wa_last_message_status?: string | null
          wa_last_message_type?: string | null
          wa_participant_count?: number | null
          wa_phone_e164?: string | null
          wa_profile_pic_url?: string | null
          wa_push_name?: string | null
          wa_remote_jid?: string | null
          wa_remote_lid?: string | null
          wa_remote_updated_at?: string | null
          wa_unread_count?: number | null
          wa_window_active?: boolean | null
          wa_window_expires?: string | null
          wa_window_start?: string | null
        }
        Update: {
          ai_active?: boolean | null
          assigned_to?: string | null
          avatar_url?: string | null
          channel?: string | null
          client_email?: string | null
          client_id?: string | null
          client_name?: string
          client_phone?: string
          company_id?: string | null
          conversation_category?: string | null
          conversation_summary?: string | null
          conversation_type?: string | null
          created_at?: string
          first_message_at?: string | null
          funnel_name?: string | null
          group_description?: string | null
          group_name?: string | null
          history_import_status?: string | null
          history_imported_at?: string | null
          id?: string
          is_archived_whatsapp?: boolean | null
          is_muted?: boolean | null
          is_waiting?: boolean | null
          last_contact?: string | null
          last_in_at?: string | null
          last_message?: string | null
          last_message_at?: string | null
          last_out_at?: string | null
          last_unread_message_at?: string | null
          lead_category?: string | null
          lead_origin?: string | null
          moved_to_crm?: boolean | null
          moved_to_crm_at?: string | null
          msg_in?: number
          msg_out?: number
          msg_total?: number
          negocio_id?: string | null
          negotiation_value?: number | null
          origin_number?: string | null
          priority?: number | null
          queue_position?: number | null
          seller_tag?: string | null
          stage_name?: string | null
          status?: string | null
          status_detail?: string | null
          tags?: string[] | null
          unread_count?: number | null
          updated_at?: string
          user_id?: string
          wa_chat_id?: string | null
          wa_display_name?: string | null
          wa_instance_jid_key?: string | null
          wa_instance_name?: string | null
          wa_is_group?: boolean | null
          wa_last_activity_at?: string | null
          wa_last_message_direction?: string | null
          wa_last_message_id?: string | null
          wa_last_message_media_url?: string | null
          wa_last_message_remote_jid?: string | null
          wa_last_message_source?: string | null
          wa_last_message_status?: string | null
          wa_last_message_type?: string | null
          wa_participant_count?: number | null
          wa_phone_e164?: string | null
          wa_profile_pic_url?: string | null
          wa_push_name?: string | null
          wa_remote_jid?: string | null
          wa_remote_lid?: string | null
          wa_remote_updated_at?: string | null
          wa_unread_count?: number | null
          wa_window_active?: boolean | null
          wa_window_expires?: string | null
          wa_window_start?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_conversations_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_negocio_id_fkey"
            columns: ["negocio_id"]
            isOneToOne: false
            referencedRelation: "negocios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_conversations_messages: {
        Row: {
          attachments: Json | null
          contact_info: Json | null
          conversation_id: string
          created_at: string
          crypto_metadata: Json | null
          decrypted_url: string | null
          duration: number | null
          forward_count: number | null
          from_agent: boolean | null
          has_media: boolean | null
          height: number | null
          id: string
          is_decrypted: boolean | null
          is_delivered: boolean | null
          is_forwarded: boolean | null
          is_read: boolean | null
          location: Json | null
          media_filename: string | null
          media_key: string | null
          media_size: number | null
          media_type: string | null
          media_url: string | null
          mentions: Json | null
          message: string
          message_status: string | null
          message_type: string | null
          mimetype: string | null
          reactions: Json | null
          read_at: string | null
          reply_context: Json | null
          reply_to_message_id: string | null
          sender_name: string | null
          sender_type: string
          sent_via: string | null
          thumbnail_data: string | null
          timestamp: string
          wa_message_id: string | null
          wa_timestamp: number | null
          width: number | null
        }
        Insert: {
          attachments?: Json | null
          contact_info?: Json | null
          conversation_id: string
          created_at?: string
          crypto_metadata?: Json | null
          decrypted_url?: string | null
          duration?: number | null
          forward_count?: number | null
          from_agent?: boolean | null
          has_media?: boolean | null
          height?: number | null
          id?: string
          is_decrypted?: boolean | null
          is_delivered?: boolean | null
          is_forwarded?: boolean | null
          is_read?: boolean | null
          location?: Json | null
          media_filename?: string | null
          media_key?: string | null
          media_size?: number | null
          media_type?: string | null
          media_url?: string | null
          mentions?: Json | null
          message: string
          message_status?: string | null
          message_type?: string | null
          mimetype?: string | null
          reactions?: Json | null
          read_at?: string | null
          reply_context?: Json | null
          reply_to_message_id?: string | null
          sender_name?: string | null
          sender_type: string
          sent_via?: string | null
          thumbnail_data?: string | null
          timestamp?: string
          wa_message_id?: string | null
          wa_timestamp?: number | null
          width?: number | null
        }
        Update: {
          attachments?: Json | null
          contact_info?: Json | null
          conversation_id?: string
          created_at?: string
          crypto_metadata?: Json | null
          decrypted_url?: string | null
          duration?: number | null
          forward_count?: number | null
          from_agent?: boolean | null
          has_media?: boolean | null
          height?: number | null
          id?: string
          is_decrypted?: boolean | null
          is_delivered?: boolean | null
          is_forwarded?: boolean | null
          is_read?: boolean | null
          location?: Json | null
          media_filename?: string | null
          media_key?: string | null
          media_size?: number | null
          media_type?: string | null
          media_url?: string | null
          mentions?: Json | null
          message?: string
          message_status?: string | null
          message_type?: string | null
          mimetype?: string | null
          reactions?: Json | null
          read_at?: string | null
          reply_context?: Json | null
          reply_to_message_id?: string | null
          sender_name?: string | null
          sender_type?: string
          sent_via?: string | null
          thumbnail_data?: string | null
          timestamp?: string
          wa_message_id?: string | null
          wa_timestamp?: number | null
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_conversations_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "v_canonical_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "v_canonical_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      // ... outras tabelas permanecem iguais
    }
    Views: {
      v_canonical_conversations: {
        Row: {
          ai_active: boolean | null
          assigned_to: string | null
          avatar_url: string | null
          channel: string | null
          client_email: string | null
          client_id: string | null
          client_name: string | null
          client_phone: string | null
          company_id: string | null
          conversation_category: string | null
          conversation_summary: string | null
          conversation_type: string | null
          created_at: string | null
          first_message_at: string | null
          funnel_name: string | null
          group_description: string | null
          group_name: string | null
          history_import_status: string | null
          history_imported_at: string | null
          id: string | null
          is_archived_whatsapp: boolean | null
          is_muted: boolean | null
          is_waiting: boolean | null
          last_activity_at: string | null
          last_contact: string | null
          last_in_at: string | null
          last_message: string | null
          last_message_at: string | null
          last_out_at: string | null
          last_unread_message_at: string | null
          lead_category: string | null
          lead_origin: string | null
          moved_to_crm: boolean | null
          moved_to_crm_at: string | null
          msg_in: number | null
          msg_out: number | null
          msg_total: number | null
          negocio_id: string | null
          negotiation_value: number | null
          origin_number: string | null
          phone_e164: string | null
          priority: number | null
          queue_position: number | null
          seller_tag: string | null
          stage_name: string | null
          status: string | null
          status_detail: string | null
          tags: string[] | null
          unread_count: number | null
          updated_at: string | null
          user_id: string | null
          wa_chat_id: string | null
          wa_display_name: string | null
          wa_instance_jid_key: string | null
          wa_instance_name: string | null
          wa_is_group: boolean | null
          wa_last_message_direction: string | null
          wa_last_message_id: string | null
          wa_last_message_media_url: string | null
          wa_last_message_remote_jid: string | null
          wa_last_message_source: string | null
          wa_last_message_status: string | null
          wa_last_message_type: string | null
          wa_participant_count: number | null
          wa_profile_pic_url: string | null
          wa_push_name: string | null
          wa_remote_jid: string | null
          wa_remote_lid: string | null
          wa_remote_updated_at: string | null
          wa_unread_count: number | null
          wa_window_active: boolean | null
          wa_window_expires: string | null
          wa_window_start: string | null
        }
        Insert: {
          ai_active?: boolean | null
          assigned_to?: string | null
          avatar_url?: string | null
          channel?: string | null
          client_email?: string | null
          client_id?: string | null
          client_name?: string | null
          client_phone?: string | null
          company_id?: string | null
          conversation_category?: string | null
          conversation_summary?: string | null
          conversation_type?: string | null
          created_at?: string | null
          first_message_at?: string | null
          funnel_name?: string | null
          group_description?: string | null
          group_name?: string | null
          history_import_status?: string | null
          history_imported_at?: string | null
          id?: string | null
          is_archived_whatsapp?: boolean | null
          is_muted?: boolean | null
          is_waiting?: boolean | null
          last_activity_at?: string | null
          last_contact?: string | null
          last_in_at?: string | null
          last_message?: string | null
          last_message_at?: string | null
          last_out_at?: string | null
          last_unread_message_at?: string | null
          lead_category?: string | null
          lead_origin?: string | null
          moved_to_crm?: boolean | null
          moved_to_crm_at?: string | null
          msg_in?: number | null
          msg_out?: number | null
          msg_total?: number | null
          negocio_id?: string | null
          negotiation_value?: number | null
          origin_number?: string | null
          phone_e164?: string | null
          priority?: number | null
          queue_position?: number | null
          seller_tag?: string | null
          stage_name?: string | null
          status?: string | null
          status_detail?: string | null
          tags?: string[] | null
          unread_count?: number | null
          updated_at?: string | null
          user_id?: string | null
          wa_chat_id?: string | null
          wa_display_name?: string | null
          wa_instance_jid_key?: string | null
          wa_instance_name?: string | null
          wa_is_group?: boolean | null
          wa_last_message_direction?: string | null
          wa_last_message_id?: string | null
          wa_last_message_media_url?: string | null
          wa_last_message_remote_jid?: string | null
          wa_last_message_source?: string | null
          wa_last_message_status?: string | null
          wa_last_message_type?: string | null
          wa_participant_count?: number | null
          wa_profile_pic_url?: string | null
          wa_push_name?: string | null
          wa_remote_jid?: string | null
          wa_remote_lid?: string | null
          wa_remote_updated_at?: string | null
          wa_unread_count?: number | null
          wa_window_active?: boolean | null
          wa_window_expires?: string | null
          wa_window_start?: string | null
        }
        Update: {
          ai_active?: boolean | null
          assigned_to?: string | null
          avatar_url?: string | null
          channel?: string | null
          client_email?: string | null
          client_id?: string | null
          client_name?: string | null
          client_phone?: string | null
          company_id?: string | null
          conversation_category?: string | null
          conversation_summary?: string | null
          conversation_type?: string | null
          created_at?: string | null
          first_message_at?: string | null
          funnel_name?: string | null
          group_description?: string | null
          group_name?: string | null
          history_import_status?: string | null
          history_imported_at?: string | null
          id?: string | null
          is_archived_whatsapp?: boolean | null
          is_muted?: boolean | null
          is_waiting?: boolean | null
          last_activity_at?: string | null
          last_contact?: string | null
          last_in_at?: string | null
          last_message?: string | null
          last_message_at?: string | null
          last_out_at?: string | null
          last_unread_message_at?: string | null
          lead_category?: string | null
          lead_origin?: string | null
          moved_to_crm?: boolean | null
          moved_to_crm_at?: string | null
          msg_in?: number | null
          msg_out?: number | null
          msg_total?: number | null
          negocio_id?: string | null
          negotiation_value?: number | null
          origin_number?: string | null
          phone_e164?: string | null
          priority?: number | null
          queue_position?: number | null
          seller_tag?: string | null
          stage_name?: string | null
          status?: string | null
          status_detail?: string | null
          tags?: string[] | null
          unread_count?: number | null
          updated_at?: string | null
          user_id?: string | null
          wa_chat_id?: string | null
          wa_display_name?: string | null
          wa_instance_jid_key?: string | null
          wa_instance_name?: string | null
          wa_is_group?: boolean | null
          wa_last_message_direction?: string | null
          wa_last_message_id?: string | null
          wa_last_message_media_url?: string | null
          wa_last_message_remote_jid?: string | null
          wa_last_message_source?: string | null
          wa_last_message_status?: string | null
          wa_last_message_type?: string | null
          wa_participant_count?: number | null
          wa_profile_pic_url?: string | null
          wa_push_name?: string | null
          wa_remote_jid?: string | null
          wa_remote_lid?: string | null
          wa_remote_updated_at?: string | null
          wa_unread_count?: number | null
          wa_window_active?: boolean | null
          wa_window_expires?: string | null
          wa_window_start?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_conversations_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_negocio_id_fkey"
            columns: ["negocio_id"]
            isOneToOne: false
            referencedRelation: "negocios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      v_canonical_messages: {
        Row: {
          attachments: Json | null
          contact_info: Json | null
          conversation_id: string | null
          created_at: string | null
          crypto_metadata: Json | null
          decrypted_url: string | null
          duration: number | null
          forward_count: number | null
          from_agent: boolean | null
          has_media: boolean | null
          height: number | null
          id: string | null
          is_decrypted: boolean | null
          is_delivered: boolean | null
          is_forwarded: boolean | null
          is_read: boolean | null
          location: Json | null
          media_filename: string | null
          media_key: string | null
          media_size: number | null
          media_type: string | null
          media_url: string | null
          mentions: Json | null
          message: string | null
          message_status: string | null
          message_type: string | null
          mimetype: string | null
          reactions: Json | null
          read_at: string | null
          reply_context: Json | null
          reply_to_message_id: string | null
          sender_name: string | null
          sender_type: string | null
          sent_via: string | null
          thumbnail_data: string | null
          timestamp: string | null
          wa_message_id: string | null
          wa_timestamp: number | null
          width: number | null
        }
        Insert: {
          attachments?: Json | null
          contact_info?: Json | null
          conversation_id?: string | null
          created_at?: string | null
          crypto_metadata?: Json | null
          decrypted_url?: string | null
          duration?: number | null
          forward_count?: number | null
          from_agent?: boolean | null
          has_media?: boolean | null
          height?: number | null
          id?: string | null
          is_decrypted?: boolean | null
          is_delivered?: boolean | null
          is_forwarded?: boolean | null
          is_read?: boolean | null
          location?: Json | null
          media_filename?: string | null
          media_key?: string | null
          media_size?: number | null
          media_type?: string | null
          media_url?: string | null
          mentions?: Json | null
          message?: string | null
          message_status?: string | null
          message_type?: string | null
          mimetype?: string | null
          reactions?: Json | null
          read_at?: string | null
          reply_context?: Json | null
          reply_to_message_id?: string | null
          sender_name?: string | null
          sender_type?: string | null
          sent_via?: string | null
          thumbnail_data?: string | null
          timestamp?: string | null
          wa_message_id?: string | null
          wa_timestamp?: number | null
          width?: number | null
        }
        Update: {
          attachments?: Json | null
          contact_info?: Json | null
          conversation_id?: string | null
          created_at?: string | null
          crypto_metadata?: Json | null
          decrypted_url?: string | null
          duration?: number | null
          forward_count?: number | null
          from_agent?: boolean | null
          has_media?: boolean | null
          height?: number | null
          id?: string | null
          is_decrypted?: boolean | null
          is_delivered?: boolean | null
          is_forwarded?: boolean | null
          is_read?: boolean | null
          location?: Json | null
          media_filename?: string | null
          media_key?: string | null
          media_size?: number | null
          media_type?: string | null
          media_url?: string | null
          mentions?: Json | null
          message?: string | null
          message_status?: string | null
          message_type?: string | null
          mimetype?: string | null
          reactions?: Json | null
          read_at?: string | null
          reply_context?: Json | null
          reply_to_message_id?: string | null
          sender_name?: string | null
          sender_type?: string | null
          sent_via?: string | null
          thumbnail_data?: string | null
          timestamp?: string | null
          wa_message_id?: string | null
          wa_timestamp?: number | null
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_conversations_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "v_canonical_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "v_canonical_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      // ... outras views permanecem iguais
    }
    Functions: {
      // ... funções permanecem iguais
    }
    Enums: {
      user_role:
        | "admin"
        | "supervisor"
        | "vendedor"
        | "marketing"
        | "parceiro"
        | "indicador"
        | "superadmin"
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
      user_role: [
        "admin",
        "supervisor",
        "vendedor",
        "marketing",
        "parceiro",
        "indicador",
        "superadmin",
      ],
    },
  },
} as const