
import { useFunnelStages } from '@/modules/comercial/crm/hooks/useFunnelStages';

export const useStageMapping = (funnelId?: string) => {
  const { data: stages } = useFunnelStages(funnelId);

  // Função de normalização para mapeamento Kommo
  const normalize = (str: string): string =>
    str?.trim()?.toUpperCase()?.normalize("NFD")?.replace(/[\u0300-\u036f]/g, "").replace(/[^A-Z0-9/]/g, "");

  // Dicionário específico do Kommo
  const kommoStageMap: Record<string, string> = {
    "CLIENTEFECHADOSEGURO": "GANHO",
    "CLIENTEFECHADOSAUDE": "GANHO", 
    "NEGOCIACAOSEGURO": "NEGOCIAÇÃO/FOLOWUP",
    "NEGOCIACAOSAUDE": "NEGOCIAÇÃO/FOLOWUP",
    "NEGOCIACAO/FOLLOWUP": "NEGOCIAÇÃO/FOLOWUP",
    "FOLLOWUP": "NEGOCIAÇÃO/FOLOWUP",
    "NEGOCIACAO": "NEGOCIAÇÃO/FOLOWUP",
    "APROVACAO": "APROVAÇAO",
    "APROVADA": "APROVADA",
    "REANALISE": "REANALISE",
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

  // Mapeamento genérico (mantido para compatibilidade)
  const genericStageMapping: Record<string, string> = {
    // Stages em inglês para português
    'lead': 'LEAD',
    'qualified': 'ATENDIMENTO', 
    'proposal': 'PROPOSTA',
    'negotiation': 'NEGOCIAÇÃO',
    'won': 'FECHADO',
    'lost': 'PERDIDO',
    
    // Stages já em português (manter)
    'LEAD': 'LEAD',
    'ATENDIMENTO': 'ATENDIMENTO',
    'PROPOSTA': 'PROPOSTA', 
    'NEGOCIAÇÃO': 'NEGOCIAÇÃO',
    'FECHADO': 'FECHADO',
    'PERDIDO': 'PERDIDO',
    
    // Variações comuns
    'novo lead': 'LEAD',
    'leadnovo': 'LEAD',
    'qualificado': 'ATENDIMENTO',
    'negociacao': 'NEGOCIAÇÃO',
    'ganho': 'FECHADO',
    'fechamento': 'FECHADO',
    'perdida': 'PERDIDO'
  };

  const mapStageToFunnel = (inputStage: string): string => {
    if (!stages || stages.length === 0) {
      console.warn('⚠️ Nenhuma stage encontrada no funil, usando fallback');
      return 'LEAD';
    }

    if (!inputStage || inputStage.trim() === '') {
      console.warn('⚠️ Stage de entrada vazia, usando primeira stage do funil');
      return stages[0]?.name || 'LEAD';
    }

    const normalizedInput = normalize(inputStage);
    console.log(`🔄 Mapeando stage: "${inputStage}" -> "${normalizedInput}"`);
    
    // 1ª tentativa: Busca exata (case insensitive) - melhorada
    const exactMatch = stages.find(stage => {
      const stageNormalized = normalize(stage.name);
      const isExactMatch = stageNormalized === normalizedInput;
      if (isExactMatch) {
        console.log(`✅ Match exato encontrado: "${inputStage}" -> "${stage.name}"`);
      }
      return isExactMatch;
    });
    
    if (exactMatch) {
      return exactMatch.name;
    }

    // 2ª tentativa: Mapeamento específico do Kommo (normalizado)
    let mappedStage = kommoStageMap[normalizedInput];
    
    if (mappedStage) {
      console.log(`✅ Mapeamento Kommo encontrado: "${inputStage}" -> "${mappedStage}"`);
      
      // Verifica se a stage mapeada existe no funil
      const existsInFunnel = stages.find(stage => 
        normalize(stage.name) === normalize(mappedStage)
      );
      
      if (existsInFunnel) {
        return existsInFunnel.name;
      } else {
        console.warn(`⚠️ Stage mapeada "${mappedStage}" não existe no funil`);
      }
    }

    // 3ª tentativa: Mapeamento genérico (compatibilidade)
    const lowerInput = inputStage.toLowerCase().trim();
    mappedStage = genericStageMapping[lowerInput] || genericStageMapping[inputStage];
    
    if (mappedStage) {
      console.log(`✅ Mapeamento genérico encontrado: "${inputStage}" -> "${mappedStage}"`);
      
      const existsInFunnel = stages.find(stage => 
        normalize(stage.name) === normalize(mappedStage)
      );
      
      if (existsInFunnel) {
        return existsInFunnel.name;
      }
    }

    // 4ª tentativa: Busca por similaridade/contém
    const similarStage = stages.find(stage => {
      const stageNormalized = normalize(stage.name);
      const inputNormalized = normalizedInput;
      
      return stageNormalized.includes(inputNormalized) || 
             inputNormalized.includes(stageNormalized) ||
             stage.name.toLowerCase().includes(lowerInput) ||
             lowerInput.includes(stage.name.toLowerCase());
    });

    if (similarStage) {
      console.log(`✅ Stage similar encontrada: "${inputStage}" -> "${similarStage.name}"`);
      return similarStage.name;
    }

    // Fallback para primeira stage do funil
    console.warn(`⚠️ Stage "${inputStage}" não encontrada, usando primeira stage do funil: "${stages[0]?.name}"`);
    return stages[0]?.name || 'LEAD';
  };

  const getValidStages = (): string[] => {
    return stages?.map(stage => stage.name) || [];
  };

  return {
    mapStageToFunnel,
    getValidStages,
    availableStages: stages || [],
    normalize // Expor função para uso externo
  };
};
