
// Re-export dos hooks para manter compatibilidade
export { useNegociosList as useNegocios } from './useNegociosList';
export { 
  useCreateNegocio, 
  useUpdateNegocio, 
  useDeleteNegocio, 
  useBulkDeleteNegocios 
} from './useNegocioMutations';

// Re-export do tipo para compatibilidade
export type { Negocio } from '../types';
