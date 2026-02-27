import { Json, Database as OriginDatabase } from './database.generated';

export type ModAttendanceSchema = {
  Tables: {
    providers: {
      Row: {
        id: string;
        code: string;
        name: string;
        base_url: string | null;
        type: 'crm' | 'gateway';
        created_at: string;
      };
      Insert: {
        id?: string;
        code: string;
        name: string;
        base_url?: string | null;
        type: 'crm' | 'gateway';
        created_at?: string;
      };
      Update: {
        id?: string;
        code?: string;
        name?: string;
        base_url?: string | null;
        type?: 'crm' | 'gateway';
        created_at?: string;
      };
    };
    tenant_configs: {
      Row: {
        id: string;
        hub_company_id: string;
        provider_code: string;
        config: Json; // { api_access_token: string, account_id: number, base_url?: string }
        is_active: boolean | null;
        created_at: string;
      };
      Insert: {
        id?: string;
        hub_company_id: string;
        provider_code: string;
        config?: Json;
        is_active?: boolean | null;
        created_at?: string;
      };
      Update: {
        id?: string;
        hub_company_id?: string;
        provider_code?: string;
        config?: Json;
        is_active?: boolean | null;
        created_at?: string;
      };
    };
  };
};

export type Database = OriginDatabase & {
  mod_attendance: ModAttendanceSchema;
};
