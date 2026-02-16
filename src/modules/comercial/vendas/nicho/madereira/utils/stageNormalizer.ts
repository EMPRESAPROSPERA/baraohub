
/**
 * Utilitário centralizado para normalização e mapeamento de stages
 * Usado tanto no preview quanto no insert de leads/negócios
 */

export interface StageMapping {
  original: string;
  mapped: string;
  confidence: 'exact' | 'kommo' | 'similarity' | 'fallback';
}

export interface ValidationResult {
  isValid: boolean;
  mapping: StageMapping;
  error?: string;
}

/**
 * Normaliza string removendo acentos, espaços e caracteres especiais
 */
export const normalize = (str: string): string =>
  str?.trim()?.toUpperCase()?.normalize("NFD")?.replace(/[\u0300-\u036f]/g, "").replace(/[^A-Z0-9/]/g, "");

/**
 * Dicionário específico do Kommo para mapeamento de stages
 */
export const KOMMO_STAGE_MAP: Record<string, string> = {
  "CLIENTEFECHADOSEGURO": "GANHO",
  "CLIENTEFECHADOSAUDE": "GANHO", 
  "NEGOCIACAOSEGURO": "NEGOCIAÇÃO/FOLOWUP",
  "NEGOCIACAOSAUDE": "NEGOCIAÇÃO/FOLOWUP",
  "NEGOCIACAO/FOLLOWUP": "NEGOCIAÇÃO/FOLOWUP",
  "FOLLOWUP": "NEGOCIAÇÃO/FOLOWUP",
  "NEGOCIACAO": "NEGOCIAÇÃO/FOLOWUP",
  "APROVACAO": "APROVAÇÃO",
  "APROVADA": "APROVADA",
  "REANALISE": "REANÁLISE",
  "PROPOSTA": "PROPOSTA",
  "ATENDIMENTO": "ATENDIMENTO",
  "LEAD": "LEAD",
  "PERDIDO": "PERDIDO",
  "GANHO": "GANHO",
  "1ODIA": "1ºDIA",
  "3ODIA": "3ºDIA", 
  "5ODIA": "5ºDIA",
  "7ODIA": "7ºDIA"
};

/**
 * Mapeia uma stage de entrada para uma stage válida do funil
 */
export const mapStageToFunnel = (
  inputStage: string, 
  validStages: string[], 
  fallbackStage?: string
): StageMapping => {
  if (!inputStage?.trim()) {
    const fallback = fallbackStage || validStages[0] || 'LEAD';
    return {
      original: inputStage || '',
      mapped: fallback,
      confidence: 'fallback'
    };
  }

  const normalizedInput = normalize(inputStage);
  
  // 1ª tentativa: Correspondência exata
  const exactMatch = validStages.find(stage => 
    normalize(stage) === normalizedInput
  );
  
  if (exactMatch) {
    return {
      original: inputStage,
      mapped: exactMatch,
      confidence: 'exact'
    };
  }

  // 2ª tentativa: Mapeamento específico do Kommo
  const kommoMapped = KOMMO_STAGE_MAP[normalizedInput];
  if (kommoMapped && validStages.includes(kommoMapped)) {
    return {
      original: inputStage,
      mapped: kommoMapped,
      confidence: 'kommo'
    };
  }

  // 3ª tentativa: Busca por similaridade
  const similarStage = validStages.find(stage => {
    const stageName = stage.toLowerCase();
    const input = inputStage.toLowerCase().trim();
    return stageName.includes(input) || input.includes(stageName);
  });

  if (similarStage) {
    return {
      original: inputStage,
      mapped: similarStage,
      confidence: 'similarity'
    };
  }

  // Fallback
  const fallback = fallbackStage || validStages[0] || 'LEAD';
  return {
    original: inputStage,
    mapped: fallback,
    confidence: 'fallback'
  };
};

/**
 * Valida se uma stage pode ser mapeada adequadamente
 */
export const validateStageMapping = (
  inputStage: string,
  validStages: string[],
  fallbackStage?: string
): ValidationResult => {
  const mapping = mapStageToFunnel(inputStage, validStages, fallbackStage);
  
  if (mapping.confidence === 'fallback') {
    return {
      isValid: false,
      mapping,
      error: `Stage "${inputStage}" não encontrada. Usando fallback: "${mapping.mapped}"`
    };
  }

  return {
    isValid: true,
    mapping
  };
};

/**
 * Processa um lote de stages e retorna mapeamentos e problemas
 */
export const processStageBatch = (
  inputStages: string[],
  validStages: string[],
  fallbackStage?: string
) => {
  const mappings: StageMapping[] = [];
  const problems: { index: number; stage: string; error: string }[] = [];

  inputStages.forEach((stage, index) => {
    const validation = validateStageMapping(stage, validStages, fallbackStage);
    mappings.push(validation.mapping);
    
    if (!validation.isValid && validation.error) {
      problems.push({
        index,
        stage,
        error: validation.error
      });
    }
  });

  return { mappings, problems };
};
