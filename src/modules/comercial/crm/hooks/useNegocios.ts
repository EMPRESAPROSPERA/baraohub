
// Re-export dos novos hooks para manter compatibilidade
export { useNegociosList as useNegocios } from '@/features/crm/hooks/useNegociosList';
export { 
  useCreateNegocio, 
  useUpdateNegocio, 
  useDeleteNegocio, 
  useBulkDeleteNegocios 
} from '@/features/crm/hooks/useNegocioMutations';

// Re-export do tipo para compatibilidade
export type { Negocio } from '@/types';
