/**
 * Tipos do módulo Disparo
 */

export * from './PropostaClienteData';
export type { Negocio, Stage } from '../../shared/types';

/**
 * Tipos específicos do módulo Disparo
 */
export interface CampaignData {
  name: string;
  message: string;
  image_url?: string;
  video_url?: string;
  funnel_id?: string;
  stage?: string;
  json_config?: Record<string, any>;
  [key: string]: any;
}

export interface ProcessedLead {
  id: string;
  name?: string;
  phone?: string;
  [key: string]: any;
}
