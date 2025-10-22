/**
 * Settings System - Sistema Genérico de Configurações
 * 
 * Sistema completamente genérico para criar páginas de configuração
 * sem escrever código de UI. Apenas defina os campos e o sistema
 * renderiza tudo automaticamente.
 * 
 * @example
 * ```tsx
 * const config = {
 *   id: 'my-config',
 *   fields: [
 *     { name: 'apiKey', type: 'password', label: 'API Key' }
 *   ]
 * };
 * 
 * <GenericSettingsPage config={config} />
 * ```
 */

export * from './types';
export * from './SettingsProvider';
export * from './hooks';
export * from './components';



