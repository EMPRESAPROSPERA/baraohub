/**
 * Utilities para lidar com identificadores LID/JID de forma unificada
 * Resolve problemas de compatibilidade entre diferentes formatos
 */

/**
 * Normaliza um identificador (LID ou JID) para comparação
 * Remove sufixos como @c.us, @g.us e extrai parte principal
 */
export function normalizeIdentifier(identifier?: string | null): string {
  if (!identifier || typeof identifier !== 'string') {
    return '';
  }
  
  // Extrair parte principal antes do @ (para JIDs) ou _ (para LIDs)
  const beforeAt = identifier.split('@')[0];
  const beforeUnderscore = beforeAt.split('_')[0];
  
  return beforeUnderscore.trim();
}

/**
 * Compara dois identificadores de forma robusta
 * Funciona com JID, LID ou mistura de ambos
 */
export function compareIdentifiers(id1?: string | null, id2?: string | null): boolean {
  const norm1 = normalizeIdentifier(id1);
  const norm2 = normalizeIdentifier(id2);
  
  // Ambos devem ter conteúdo válido para serem considerados iguais
  return norm1.length > 0 && norm2.length > 0 && norm1 === norm2;
}

/**
 * Gera um LID consistente a partir de um JID e instância
 * Formato: {numero}_{hash_instance}
 */
export function generateLID(jid: string, instance: string): string {
  if (!jid || !instance) {
    return '';
  }
  
  const baseNumber = normalizeIdentifier(jid);
  if (!baseNumber) {
    return '';
  }
  
  // Criar hash simples da instância para garantir unicidade
  const instanceHash = btoa(`${instance}:${baseNumber}`)
    .replace(/[+/=]/g, '')
    .slice(0, 8);
  
  return `${baseNumber}_${instanceHash}`;
}

/**
 * Extrai o número base de um identificador (JID ou LID)
 * Útil para exibição ou comparações básicas
 */
export function extractBaseNumber(identifier?: string | null): string {
  return normalizeIdentifier(identifier);
}

/**
 * Verifica se um identificador é um LID (contém underscore)
 */
export function isLID(identifier?: string | null): boolean {
  return !!(identifier && identifier.includes('_') && !identifier.includes('@'));
}

/**
 * Verifica se um identificador é um JID (contém @)
 */
export function isJID(identifier?: string | null): boolean {
  return !!(identifier && identifier.includes('@'));
}

/**
 * Escolhe o melhor identificador disponível (prioriza LID)
 */
export function getBestIdentifier(lid?: string | null, jid?: string | null): string {
  if (lid && lid.trim()) {
    return lid.trim();
  }
  if (jid && jid.trim()) {
    return jid.trim();
  }
  return '';
}

/**
 * Debug: mostra informações sobre identificadores
 */
export function debugIdentifiers(id1?: string | null, id2?: string | null): {
  id1: { original: string; normalized: string; type: string };
  id2: { original: string; normalized: string; type: string };
  match: boolean;
} {
  const getType = (id: string) => {
    if (isLID(id)) return 'LID';
    if (isJID(id)) return 'JID';
    return 'UNKNOWN';
  };
  
  const original1 = id1 || '';
  const original2 = id2 || '';
  
  return {
    id1: {
      original: original1,
      normalized: normalizeIdentifier(original1),
      type: getType(original1)
    },
    id2: {
      original: original2,
      normalized: normalizeIdentifier(original2),
      type: getType(original2)
    },
    match: compareIdentifiers(id1, id2)
  };
}
