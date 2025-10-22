/**
 * Database Service - Módulo de Atendimento
 * 
 * Exporta cliente e queries centralizadas
 */

export { supabase } from './supabaseClient';
export { 
  conversationQueries,
  messageQueries,
  instanceQueries,
  assignmentQueries,
  subscriptions
} from './queries';


