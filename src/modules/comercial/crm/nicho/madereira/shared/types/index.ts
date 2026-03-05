/**
 * Tipos Compartilhados do Módulo Comercial
 * 
 * Tipos que são compartilhados entre múltiplos submódulos do supermódulo Comercial.
 * Estes tipos re-exportam dos tipos Supabase para manter consistência.
 */

import type { Database } from '@/integrations/supabase/types';

/**
 * Tipo Negocio - re-exporta do Supabase types
 */
export type Negocio = Database['public']['Tables']['mod_comercial_crm_negocios']['Row'];

/**
 * Tipo Stage - representa um estágio de funil
 * Stage é uma string que identifica o estágio atual do negócio
 */
export type Stage = string;

/**
 * Tipos relacionados a Negocios
 */
export type NegocioInsert = Database['public']['Tables']['mod_comercial_crm_negocios']['Insert'];
export type NegocioUpdate = Database['public']['Tables']['mod_comercial_crm_negocios']['Update'];

/**
 * Tipo FunnelStage - estágio de funil completo
 */
export type FunnelStage = Database['public']['Tables']['mod_comercial_crm_funnel_stages']['Row'];

