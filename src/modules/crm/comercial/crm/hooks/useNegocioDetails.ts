
import { useQuery } from '@tanstack/react-query';
import { NegociosService } from '../services/negociosService';

export const useNegocioDetails = (negocioId: string | null) => {
  return useQuery({
    queryKey: ['negocio', negocioId],
    queryFn: () => NegociosService.findById(negocioId!),
    enabled: !!negocioId,
  });
};


