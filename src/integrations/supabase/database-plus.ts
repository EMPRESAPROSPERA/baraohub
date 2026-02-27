import { Database } from '@/integrations/supabase/types';

// Extended database types to include missing tables
export interface DatabasePlus {
  public: {
    Tables: {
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
      product_categories: {
        Row: {
          id: string;
          name: string;
          description?: string;
          company_id: string;
          hub_company_id?: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string;
          company_id: string;
          hub_company_id?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string;
          company_id?: string;
          hub_company_id?: string;
          is_active?: boolean;
          updated_at?: string;
        };
      };
      products: {
        Row: {
          id: string;
          name: string;
          sku?: string;
          description?: string;
          category_id?: string;
          cost?: number;
          price?: number;
          stock_quantity?: number;
          min_stock_quantity?: number;
          image_url?: string;
          qr_code?: string;
          company_id: string;
          hub_company_id?: string;
          created_at: string;
          updated_at: string;
          wood_essence?: string;
          wood_caliber?: string;
          furniture_type?: string;
          dimensions?: unknown;
          finish?: string;
          doors?: number;
          accessories?: unknown;
          unit_of_measure?: string;
          contribution_margin?: number;
          profit_margin?: number;
          qr_code_generated_at?: string;
        };
        Insert: {
          id?: string;
          name: string;
          sku?: string;
          description?: string;
          category_id?: string;
          cost?: number;
          price?: number;
          stock_quantity?: number;
          min_stock_quantity?: number;
          image_url?: string;
          qr_code?: string;
          company_id: string;
          hub_company_id?: string;
          created_at?: string;
          updated_at?: string;
          wood_essence?: string;
          wood_caliber?: string;
          furniture_type?: string;
          dimensions?: unknown;
          finish?: string;
          doors?: number;
          accessories?: unknown;
          unit_of_measure?: string;
          contribution_margin?: number;
          profit_margin?: number;
          qr_code_generated_at?: string;
        };
        Update: {
          name?: string;
          sku?: string;
          description?: string;
          category_id?: string;
          cost?: number;
          price?: number;
          stock_quantity?: number;
          min_stock_quantity?: number;
          image_url?: string;
          qr_code?: string;
          company_id?: string;
          hub_company_id?: string;
          updated_at?: string;
          wood_essence?: string;
          wood_caliber?: string;
          furniture_type?: string;
          dimensions?: unknown;
          finish?: string;
          doors?: number;
          accessories?: unknown;
          unit_of_measure?: string;
          contribution_margin?: number;
          profit_margin?: number;
          qr_code_generated_at?: string;
        };
      };
      customers: {
        Row: {
          id: string;
          name: string;
          email?: string;
          phone?: string;
          document?: string;
          company_id: string;
          hub_company_id?: string;
          created_at: string;
          updated_at: string;
          customer_type?: string;
          address?: string;
          street_type?: string;
          street_name?: string;
          number?: string;
          block?: string;
          lot?: string;
          neighborhood?: string;
          condominium?: string;
          km?: string;
          city?: string;
        };
        Insert: {
          id?: string;
          name: string;
          email?: string;
          phone?: string;
          document?: string;
          company_id: string;
          hub_company_id?: string;
          created_at?: string;
          updated_at?: string;
          customer_type?: string;
          address?: string;
          street_type?: string;
          street_name?: string;
          number?: string;
          block?: string;
          lot?: string;
          neighborhood?: string;
          condominium?: string;
          km?: string;
          city?: string;
        };
        Update: {
          name?: string;
          email?: string;
          phone?: string;
          document?: string;
          company_id?: string;
          hub_company_id?: string;
          updated_at?: string;
          customer_type?: string;
          address?: string;
          street_type?: string;
          street_name?: string;
          number?: string;
          block?: string;
          lot?: string;
          neighborhood?: string;
          condominium?: string;
          km?: string;
          city?: string;
        };
      };
      deals: {
        Row: {
          id: string;
          title: string;
          value?: number;
          stage: string;
          company_id: string;
          hub_company_id?: string;
          created_at: string;
          updated_at: string;
          funnel_id?: string;
          assigned_user?: string;
        };
        Insert: {
          id?: string;
          title: string;
          value?: number;
          stage: string;
          company_id: string;
          hub_company_id?: string;
          created_at?: string;
          updated_at?: string;
          funnel_id?: string;
          assigned_user?: string;
        };
        Update: {
          title?: string;
          value?: number;
          stage?: string;
          company_id?: string;
          hub_company_id?: string;
          updated_at?: string;
          funnel_id?: string;
          assigned_user?: string;
        };
      };
      funnels: {
        Row: {
          id: string;
          name: string;
          company_id: string;
          hub_company_id?: string;
          stages: unknown;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          company_id: string;
          hub_company_id?: string;
          stages: unknown;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          company_id?: string;
          hub_company_id?: string;
          stages?: unknown;
          updated_at?: string;
        };
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          content: string;
          direction: string;
          author_role?: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          content: string;
          direction: string;
          author_role?: string;
          created_at?: string;
        };
        Update: {
          content?: string;
          direction?: string;
          author_role?: string;
        };
      };
      profiles: {
        Row: {
          id: string;
          user_id: string;
          first_name?: string;
          last_name?: string;
          email: string;
          role?: string;
          company_id?: string;
          status?: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          first_name?: string;
          last_name?: string;
          email: string;
          role?: string;
          company_id?: string;
          status?: string;
        };
        Update: {
          first_name?: string;
          last_name?: string;
          email?: string;
          role?: string;
          company_id?: string;
          status?: string;
        };
      };
      negocios: {
        Row: {
          id: string;
          title: string;
          description?: string;
          stage: string;
          funnel_id?: string;
          company_id?: string;
          value?: number;
          status?: string;
          source?: string;
          priority?: string;
          assigned_to?: string;
          created_by?: string;
          user_id?: string;
          tags?: string[];
          partner_name?: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          title: string;
          description?: string;
          stage: string;
          funnel_id?: string;
          company_id?: string;
          value?: number;
          status?: string;
          source?: string;
          priority?: string;
          assigned_to?: string;
          created_by?: string;
          user_id?: string;
          tags?: string[];
          partner_name?: string;
        };
        Update: {
          title?: string;
          description?: string;
          stage?: string;
          funnel_id?: string;
          value?: number;
          status?: string;
          source?: string;
          priority?: string;
          assigned_to?: string;
          tags?: string[];
        };
      };
      payment_terms: {
        Row: {
          id: string;
          name: string;
          description?: string;
          company_id: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          name: string;
          description?: string;
          company_id: string;
        };
        Update: {
          name?: string;
          description?: string;
        };
      };
      quotations: {
        Row: {
          id: string;
          company_id: string;
          customer_id?: string;
          items: unknown[];
          total: number;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          company_id: string;
          customer_id?: string;
          items: unknown[];
          total: number;
          status?: string;
        };
        Update: {
          customer_id?: string;
          items?: unknown[];
          total?: number;
          status?: string;
        };
      };
      orders: {
        Row: {
          id: string;
          company_id: string;
          customer_id?: string;
          total: number;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          company_id: string;
          customer_id?: string;
          total: number;
          status?: string;
        };
        Update: {
          customer_id?: string;
          total?: number;
          status?: string;
        };
      };
      sales_funnels: {
        Row: {
          id: string;
          name: string;
          description?: string;
          user_id: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          name: string;
          description?: string;
          user_id: string;
          is_active?: boolean;
        };
        Update: {
          name?: string;
          description?: string;
          is_active?: boolean;
        };
      };
      funnel_stages: {
        Row: {
          id: string;
          funnel_id: string;
          name: string;
          position: number;
          color?: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          funnel_id: string;
          name: string;
          position: number;
          color?: string;
          is_active?: boolean;
        };
        Update: {
          name?: string;
          position?: number;
          color?: string;
          is_active?: boolean;
        };
      };
      activity_log: {
        Row: {
          id: string;
          deal_id?: string;
          activity_type: string;
          title: string;
          description?: string;
          created_by: string;
          metadata?: unknown;
          created_at: string;
        };
        Insert: {
          deal_id?: string;
          activity_type: string;
          title: string;
          description?: string;
          created_by: string;
          metadata?: unknown;
        };
        Update: {
          title?: string;
          description?: string;
          metadata?: unknown;
        };
      };
    };
    Functions: {
      get_security_audit_stats: {
        Args: { days_back: number };
        Returns: unknown;
      };
      [key: string]: unknown;
    };
    Views: {
      [key: string]: unknown;
    };
    Enums: {
      [key: string]: string;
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