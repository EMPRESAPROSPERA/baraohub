/**
 * Stub for migrated hook
 * Real implementation: @/modules/crm/comercial/crm/hooks/useNegocios
 */

export interface Negocio {
  id: string;
  title: string;
  stage: string;
  [key: string]: any;
}

export const useNegocios = () => ({
  negocios: [],
  isLoading: false,
  error: null
});

export default useNegocios;
