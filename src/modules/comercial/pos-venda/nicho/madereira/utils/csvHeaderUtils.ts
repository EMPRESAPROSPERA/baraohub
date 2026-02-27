import { debug } from '@/core/modules/debug-control';

// Utilitário para normalização robusta de headers CSV
export interface HeaderNormalizationResult {
  cleaned: string[];
  mapping: Record<string, string>;
  detectedFields: Record<string, string>;
}

// Função para limpar caracteres problemáticos dos headers
export const cleanColumnHeaders = (headers: string[]): HeaderNormalizationResult => {
  const mapping: Record<string, string> = {};
  const detectedFields: Record<string, string> = {};
  
  const cleaned = headers.map(header => {
    const original = header;
    
    // Normalização robusta incluindo caracteres Unicode ocultos
    const clean = header.toString()
      .replace(/[\r\n\t\u200B\u2060\uFEFF]/g, ' ') // Remove quebras de linha, tabs e caracteres invisíveis
      .replace(/[^\w\sÀ-ÿ]/g, ' ') // Remove caracteres especiais, mantém acentos
      .replace(/\s+/g, ' ') // Substitui múltiplos espaços por um só
      .trim(); // Remove espaços das extremidades
    
    // Normalizar para comparação
    const normalized = clean.toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, ''); // Remove acentos para comparação
    
    mapping[clean] = original;
    
    debug.info('🔧 Header processado', { 
      original, 
      clean, 
      normalized 
    });
    return clean;
  });
  
  return { cleaned, mapping, detectedFields };
};

// Mapeamento inteligente de campos com validação específica para os 11 campos obrigatórios
export const mapFieldsWithIntelligentDetection = (
  cleanedHeaders: string[], 
  originalMapping: Record<string, string>
): { mappedData: unknown[], fieldMapping: Record<string, string> } => {
  debug.info('🔍 Iniciando mapeamento inteligente dos 11 campos obrigatórios');
  debug.info('Headers limpos disponíveis', cleanedHeaders);
  
  const fieldMapping: Record<string, string> = {};
  
  // Mapeamento específico para os 11 campos obrigatórios
  const fieldVariations = {
    'Contratos': ['contratos', 'contrato', 'num contrato', 'numero contrato', 'contract'],
    'Grupo': ['grupo', 'grp', 'group'],
    'Cota': ['cota', 'quota'],
    'Contato principal': ['pessoa', 'nome', 'cliente', 'contato', 'titular', 'name', 'contato principal'],
    'Data Venda': ['data venda', 'venda', 'data_venda', 'datavenda', 'dt venda', 'data', 'sale date'],
    'Crédito': ['credito', 'crédito', 'valor', 'credito contemplado', 'contemplado', 'credit'],
    'Produto': ['produto', 'prod', 'tipo produto', 'product'],
    'Situação Atual': ['situação atual', 'situacao atual', 'situacao_atual', 'status atual', 'situacao', 'situação', 'current status'],
    'Parcelas Pagas': ['parcelas pagas', 'parcelas_pagas', 'parcelaspagas', 'pagas', 'parcela paga', 'paid installments'],
    'Parcelas Atraso': ['parcelas atraso', 'parcelas_atraso', 'parcelasatraso', 'atraso', 'em atraso', 'atrasadas', 'late installments'],
    'Situação Cobrança': ['situação cobrança', 'situacao cobranca', 'cobranca', 'cobrança', 'situacao cob', 'billing status']
  };
  
  // Para cada um dos 11 campos obrigatórios, procurar correspondência
  Object.entries(fieldVariations).forEach(([standardField, variations]) => {
    const found = cleanedHeaders.find(header => {
      const headerLower = header.toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, ''); // Remove acentos
      
      const standardLower = standardField.toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      
      // 1. Correspondência exata
      if (headerLower === standardLower) {
        debug.info('✅ Correspondência EXATA encontrada', { 
          standardField, 
          header 
        });
        return true;
      }
      
      // 2. Correspondência com variações específicas
      const foundVariation = variations.find(variation => {
        // Verificação exata
        if (headerLower === variation) return true;
        
        // Verificação por inclusão (mais restritiva para evitar conflitos)
        if (headerLower.includes(variation) && variation.length > 3) return true;
        if (variation.includes(headerLower) && headerLower.length > 3) return true;
        
        return false;
      });
      
      if (foundVariation) {
        debug.info('✅ Correspondência por VARIAÇÃO encontrada', { 
          standardField, 
          header, 
          variation: foundVariation 
        });
        return true;
      }
      
      // 3. Busca por palavras-chave principais (específica para evitar conflitos)
      if (standardField === 'Parcelas Pagas' && (headerLower.includes('pagas') || headerLower.includes('paid'))) {
        debug.info('✅ Correspondência ESPECÍFICA para Parcelas Pagas', { 
          header 
        });
        return true;
      }
      
      if (standardField === 'Parcelas Atraso' && (headerLower.includes('atraso') || headerLower.includes('late') || headerLower.includes('atrasadas'))) {
        debug.info('✅ Correspondência ESPECÍFICA para Parcelas Atraso', { 
          header 
        });
        return true;
      }
      
      return false;
    });
    
    if (found) {
      fieldMapping[standardField] = found;
      debug.info('🎯 Campo mapeado com sucesso', { 
        standardField, 
        found, 
        original: originalMapping[found] 
      });
    } else {
      debug.warn('⚠️ Campo NÃO encontrado', { 
        standardField,
        headersDisponiveis: cleanedHeaders.filter(h => 
          h.toLowerCase().includes(standardField.split(' ')[0].toLowerCase())
        )
      });
      // Log dos headers disponíveis para debug
      console.log(`Headers disponíveis para análise:`, cleanedHeaders.filter(h => 
        h.toLowerCase().includes(standardField.split(' ')[0].toLowerCase())
      ));
    }
  });
  
  // Validação específica para garantir que Parcelas Pagas e Parcelas Atraso não conflitem
  if (fieldMapping['Parcelas Pagas'] && fieldMapping['Parcelas Atraso']) {
    if (fieldMapping['Parcelas Pagas'] === fieldMapping['Parcelas Atraso']) {
      console.error('🚨 CONFLITO DETECTADO: Parcelas Pagas e Parcelas Atraso mapeados para o mesmo campo!');
      // Tentar resolver o conflito
      delete fieldMapping['Parcelas Atraso'];
      debug.info('🔧 Conflito resolvido: removido mapeamento duplicado para Parcelas Atraso');
    }
  }
  
  debug.info('🎯 Mapeamento dos 11 campos concluído', { 
    camposEncontrados: Object.keys(fieldMapping).length,
    total: 11,
    mapeamentos: Object.keys(fieldMapping)
  });
  
  return { mappedData: [], fieldMapping };
};

// Função para validação específica dos 11 campos obrigatórios
export const validateDataFlexibly = (data: unknown[]): { validData: unknown[], validationSummary: unknown } => {
  debug.info('🔍 Iniciando validação específica dos 11 campos obrigatórios');
  
  const requiredFields = [
    'Contratos', 'Grupo', 'Cota', 'Contato principal', 'Data Venda', 
    'Crédito', 'Produto', 'Situação Atual', 'Parcelas Pagas', 
    'Parcelas Atraso', 'Situação Cobrança'
  ];
  
  const validationSummary = {
    totalRecords: data.length,
    validRecords: 0,
    recordsWithIssues: 0,
    fieldCoverage: {} as Record<string, number>,
    fieldsFound: [] as string[],
    missingFields: [] as string[]
  };
  
  // Verificar quais campos estão presentes nos dados
  if (data.length > 0) {
    const sampleRecord = data[0];
    const availableFields = Object.keys(sampleRecord);
    
    requiredFields.forEach(field => {
      if (availableFields.includes(field)) {
        validationSummary.fieldsFound.push(field);
      } else {
        validationSummary.missingFields.push(field);
      }
    });
    
    debug.info('📊 Campos encontrados', { 
      campos: validationSummary.fieldsFound.length,
      total: 11,
      lista: validationSummary.fieldsFound 
    });
    
    debug.info('⚠️ Campos ausentes', { 
      campos: validationSummary.missingFields.length,
      total: 11,
      lista: validationSummary.missingFields 
    });
  }
  
  const validData = data.filter(record => {
    // Pelo menos um identificador principal deve existir
    const hasIdentifier = record['Contato principal'] || record['Grupo'] || record['Cota'] || record['Contratos'];
    
    if (hasIdentifier) {
      validationSummary.validRecords++;
      
      // Contar cobertura de cada um dos 11 campos
      requiredFields.forEach(field => {
        if (record[field] && record[field].toString().trim()) {
          validationSummary.fieldCoverage[field] = (validationSummary.fieldCoverage[field] || 0) + 1;
        }
      });
      
      return true;
    } else {
      validationSummary.recordsWithIssues++;
      return false;
    }
  });
  
  debug.info('📊 Validação dos 11 campos concluída', {
    totalRecords: validationSummary.totalRecords,
    validRecords: validationSummary.validRecords,
    recordsWithIssues: validationSummary.recordsWithIssues,
    fieldsFound: validationSummary.fieldsFound.length,
    missingFields: validationSummary.missingFields.length,
    fieldCoverage: validationSummary.fieldCoverage
  });
  
  return { validData, validationSummary };
};
