import { useMemo } from 'react';
import { useContacts } from './useContacts';
import type { EntityType } from '../types/Contact';

const COMPANY_KEYWORDS = [
  'LTDA', 'ME', 'S.A', 'SA', 'EIRELI', 'CNPJ', 'GROUP', 'GRUPO', 
  'WOOD', 'MADEIREIRA', 'INDUSTRIA', 'COMERCIO', 'LOGISTICA', 
  'CONSTRUTORA', 'MOVEIS', 'DESIGN', 'SOLUCOES', 'LIMITED',
  'TRANS', 'SISTEMAS', 'TECNOLOGIA', 'SERVICOS', 'VENDAS',
  'DISTRIBUIDORA', 'FABRICA', 'PRODUCAO', 'ENGENHARIA'
];

export const useWhatsAppIntelligence = (name?: string | null, phone?: string | null) => {
  // 1. Detecção Automática de Tipo (PF/PJ)
  const autoDetectEntityType = useMemo((): EntityType => {
    if (!name) return 'CONTACT';

    const upperName = name.toUpperCase();
    
    // Check for explicit keywords
    const hasCompanyKeyword = COMPANY_KEYWORDS.some(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      return regex.test(upperName);
    });

    if (hasCompanyKeyword) return 'PJ';

    // Se tiver caracteres especiais comuns em nomes de empresas mas não em pessoas
    if (upperName.includes('&') || upperName.includes('|')) return 'PJ';

    // Fallback: Contato genérico (será refinado pela busca)
    return 'PF';
  }, [name]);

  // 2. Busca de Entidades Similares (Filtro Inteligente)
  // Se detectamos que pode ser PF, buscamos PJs similares para sugerir vínculo
  // Se detectamos que pode ser PJ, buscamos PJs similares para evitar duplicidade
  const { data: similarPjs, isLoading } = useContacts({
    entity_type: 'PJ',
    search: name?.length && name.length > 3 ? name.split(' ')[0] : undefined, // Busca o primeiro nome pra maior alcance
  });

  // 3. Sugestões de Vínculo
  const suggestions = useMemo(() => {
    if (!similarPjs) return [];
    
    // Ordenar por relevância (ex: se o telefone bater é prioridade máxima)
    return similarPjs.map(pj => ({
      ...pj,
      match_reason: pj.phone === phone ? 'Telefone Idêntico' : 'Nome Similar',
      confidence: pj.phone === phone ? 100 : 70,
    })).sort((a, b) => b.confidence - a.confidence);
  }, [similarPjs, phone]);

  return {
    detectedType: autoDetectEntityType,
    suggestions,
    isLoadingSuggestions: isLoading,
  };
};
