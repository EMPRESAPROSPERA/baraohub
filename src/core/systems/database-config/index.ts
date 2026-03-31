// @ts-nocheck
/**
 * Database Config - Sistema Genérico de Configuração de Banco de Dados
 * 
 * Sistema completamente genérico para configurar conexões de banco
 * de dados sem escrever código de UI.
 * 
 * @example
 * ```tsx
 * const supabaseConfig = {
 *   type: 'supabase',
 *   credentials: {
 *     url: 'https://...',
 *     apiKey: '...'
 *   }
 * };
 * 
 * <DatabaseConfigUI initialConfig={supabaseConfig} />
 * ```
 */

export * from './types';
export * from './DatabaseProvider';
export * from './hooks';
export * from './components';



