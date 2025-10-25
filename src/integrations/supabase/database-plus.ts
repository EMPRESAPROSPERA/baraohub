import { Database } from '@/integrations/supabase/types';

// Extended database types to include missing tables
export interface DatabasePlus extends Database {
  public: Database['public'] & {
    Tables: Database['public']['Tables'] & {
      chat_conversations_companies: {
        Row: {
          id: string;
          conversation_id: string;
          company_id: string;
          created_at: string;
          created_by?: string;
          role?: string;
        };
        Insert: {
          conversation_id: string;
          company_id: string;
          created_by?: string;
          role?: string;
        };
        Update: {
          conversation_id?: string;
          company_id?: string;
          created_by?: string;
          role?: string;
        };
      };
      whatsapp_instances: {
        Row: {
          id: string;
          instance_name: string;
          api_base: string;
          api_key: string;
          active: boolean;
          created_at: string;
          updated_at?: string;
        };
        Insert: {
          instance_name: string;
          api_base: string;
          api_key: string;
          active?: boolean;
        };
        Update: {
          instance_name?: string;
          api_base?: string;
          api_key?: string;
          active?: boolean;
        };
      };
    };
  };
}

// DTOs for complex queries to avoid deep type instantiation
export interface DealDTO {
  id: string;
  title: string;
  stage: string;
  company?: {
    id: string;
    name: string;
  };
  assigned_user?: {
    id: string;
    first_name: string;
    last_name?: string;
  };
  funnel?: {
    id: string;
    name: string;
  };
}

export interface ConversationCompanyLink {
  id?: string;
  conversation_id: string;
  company_id: string;
  company?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    document?: string;
    type?: string;
    status?: string;
    tags?: string[];
    created_at?: string;
  };
}

export interface MessageDTO {
  id: string;
  message: string;
  created_at: string;
  client_name?: string;
  channel?: string;
}

export interface ConversationDTO {
  id: string;
  client_name: string;
  channel?: string;
  status: string;
  last_message_at?: string;
  assigned_to?: string;
  assigned_to_name?: string;
}