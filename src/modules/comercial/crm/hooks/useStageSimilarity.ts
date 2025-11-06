import { useMemo } from 'react';

interface StageSuggestion {
  stage: string;
  similarity: number;
  exact: boolean;
}

export const useStageSimilarity = () => {
  // Algoritmo de distância de Levenshtein
  const calculateLevenshteinDistance = (str1: string, str2: string): number => {
    const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));

    for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;

    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1,     // deletion
          matrix[j - 1][i] + 1,     // insertion
          matrix[j - 1][i - 1] + indicator // substitution
        );
      }
    }

    return matrix[str2.length][str1.length];
  };

  // Calcular score de similaridade (0-100%)
  const calculateSimilarity = (str1: string, str2: string): number => {
    const normalize = (s: string) => s.toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    
    const normalizedStr1 = normalize(str1);
    const normalizedStr2 = normalize(str2);
    
    if (normalizedStr1 === normalizedStr2) return 100;
    
    const maxLength = Math.max(normalizedStr1.length, normalizedStr2.length);
    if (maxLength === 0) return 100;
    
    const distance = calculateLevenshteinDistance(normalizedStr1, normalizedStr2);
    return Math.round(((maxLength - distance) / maxLength) * 100);
  };

  // Encontrar as melhores sugestões para uma etapa
  const findStageSuggestions = (inputStage: string, validStages: string[], maxSuggestions = 3): StageSuggestion[] => {
    if (!inputStage || !validStages.length) return [];

    const suggestions: StageSuggestion[] = validStages.map(stage => {
      const similarity = calculateSimilarity(inputStage, stage);
      const exact = inputStage.toLowerCase().trim() === stage.toLowerCase().trim();
      
      return {
        stage,
        similarity,
        exact
      };
    });

    // Ordenar por similaridade (maior primeiro) e retornar apenas as melhores
    return suggestions
      .sort((a, b) => b.similarity - a.similarity)
      .filter(s => s.similarity >= 30) // Filtrar apenas sugestões com 30%+ similaridade
      .slice(0, maxSuggestions);
  };

  // Encontrar a melhor sugestão automática
  const getBestSuggestion = (inputStage: string, validStages: string[]): StageSuggestion | null => {
    const suggestions = findStageSuggestions(inputStage, validStages, 1);
    const best = suggestions[0];
    
    // Só retornar se a similaridade for alta o suficiente (60%+)
    return best && best.similarity >= 60 ? best : null;
  };

  return {
    calculateSimilarity,
    findStageSuggestions,
    getBestSuggestion
  };
};