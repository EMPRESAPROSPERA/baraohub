/**
 * Cliente Supabase para o Módulo de Atendimento
 * 
 * Este arquivo centraliza o acesso ao banco de dados para o módulo de atendimento,
 * fornecendo uma camada clara de abstração e documentação sobre como o módulo
 * se conecta ao Supabase.
 * 
 * TABELAS UTILIZADAS:
 * - chat_conversations: Conversas do WhatsApp/chat
 * - chat_conversations_messages: Mensagens das conversas
 * - whatsapp_instances: Instâncias do WhatsApp conectadas
 * - whatsapp_integrations: Configurações de integração
 * - seller_assignments: Atribuições de vendedores a instâncias
 * 
 * PADRÃO DE USO:
 * 1. Importar o cliente: import { supabase } from './supabaseClient'
 * 2. Usar React Query para queries: useQuery(['key'], async () => await supabase.from('table')...)
 * 3. Usar React Query para mutations: useMutation(async (data) => await supabase.from('table')...)
 * 4. Para realtime: supabase.channel('name').on('postgres_changes', {...})
 */

import { supabase as baseSupabase } from '@/integrations/supabase/client';

/**
 * Re-exporta o cliente Supabase
 * 
 * Este é o cliente principal que deve ser usado em todo o módulo de atendimento.
 * Ele já está configurado com autenticação e realtime.
 */
export const supabase = baseSupabase;

/**
 * Tipo helper para conversas
 */
export type { Database } from "@/integrations/supabase/types/database";

/**
 * Exemplos de uso:
 * 
 * @example
 * // Buscar conversas
 * const { data, error } = await supabase
 *   .from('mod_comercial_atendimento_chat_conversations')
 *   .select('*')
 *   .eq('status', 'open');
 * 
 * @example
 * // Inserir mensagem
 * const { data, error } = await supabase
 *   .from('mod_comercial_atendimento_chat_conversations_messages')
 *   .insert([{ conversation_id: '123', message: 'Olá' }]);
 * 
 * @example
 * // Subscription realtime
 * const channel = supabase
 *   .channel('conversations')
 *   .on('postgres_changes', {
 *     event: '*',
 *     schema: 'public',
 *     table: 'chat_conversations'
 *   }, (payload) => {
 *     console.log('Mudança detectada:', payload);
 *   })
 *   .subscribe();
 */



