/**
 * Validador de dados para mensagens WhatsApp
 */
export class MessageValidator {
  /**
   * Validar uma mensagem individual
   */
  static validateMessage(message: unknown): boolean {
    if (!message) return false;
    
    // Campos obrigatórios
    const requiredFields = ['id', 'conversation_id', 'timestamp'];
    for (const field of requiredFields) {
      if (!message[field]) {
        console.warn(`⚠️ Mensagem inválida: campo ${field} ausente`, message);
        return false;
      }
    }
    
    // Validar tipos
    if (typeof message.id !== 'string') return false;
    if (typeof message.conversation_id !== 'string') return false;
    if (typeof message.timestamp !== 'string') return false;
    
    // Validar timestamp
    const timestamp = new Date(message.timestamp);
    if (isNaN(timestamp.getTime())) {
      console.warn(`⚠️ Mensagem inválida: timestamp inválido`, message);
      return false;
    }
    
    // Validar sender_type
    if (message.sender_type && !['client', 'agent'].includes(message.sender_type)) {
      console.warn(`⚠️ Mensagem inválida: sender_type inválido`, message);
      return false;
    }
    
    return true;
  }

  /**
   * Validar array de mensagens
   */
  static validateMessages(messages: unknown[]): unknown[] {
    if (!Array.isArray(messages)) {
      console.warn('⚠️ Dados não são um array de mensagens');
      return [];
    }
    
    return messages.filter(msg => this.validateMessage(msg));
  }

  /**
   * Detectar mensagens duplicadas
   */
  static detectDuplicates(messages: unknown[]): { duplicates: unknown[], unique: unknown[] } {
    const seen = new Set();
    const duplicates: unknown[] = [];
    const unique: unknown[] = [];
    
    for (const message of messages) {
      if (seen.has(message.id)) {
        duplicates.push(message);
      } else {
        seen.add(message.id);
        unique.push(message);
      }
    }
    
    if (duplicates.length > 0) {
      console.warn(`⚠️ ${duplicates.length} mensagens duplicadas detectadas`);
    }
    
    return { duplicates, unique };
  }

  /**
   * Detectar conflitos de dados entre fontes
   */
  static detectConflicts(
    localMessages: unknown[],
    evolutionMessages: unknown[],
    supabaseMessages: unknown[]
  ): Array<{ id: string; sources: unknown[]; conflict: string }> {
    const conflicts: Array<{ id: string; sources: unknown[]; conflict: string }> = [];
    const allMessages = [...localMessages, ...evolutionMessages, ...supabaseMessages];
    const messageMap = new Map();
    
    // Agrupar mensagens por ID
    for (const message of allMessages) {
      if (!messageMap.has(message.id)) {
        messageMap.set(message.id, []);
      }
      messageMap.get(message.id).push(message);
    }
    
    // Detectar conflitos
    for (const [id, messages] of messageMap) {
      if (messages.length > 1) {
        const conflict = this.analyzeConflict(messages);
        if (conflict) {
          conflicts.push({
            id,
            sources: messages,
            conflict
          });
        }
      }
    }
    
    return conflicts;
  }

  /**
   * Analisar tipo de conflito
   */
  private static analyzeConflict(messages: unknown[]): string | null {
    const first = messages[0];
    
    for (let i = 1; i < messages.length; i++) {
      const current = messages[i];
      
      // Conflito de timestamp
      if (first.timestamp !== current.timestamp) {
        return 'timestamp_mismatch';
      }
      
      // Conflito de conteúdo
      if (first.message !== current.message) {
        return 'content_mismatch';
      }
      
      // Conflito de sender_type
      if (first.sender_type !== current.sender_type) {
        return 'sender_type_mismatch';
      }
      
      // Conflito de mídia
      if (first.media_url !== current.media_url) {
        return 'media_url_mismatch';
      }
    }
    
    return null;
  }

  /**
   * Resolver conflitos usando estratégia de prioridade
   */
  static resolveConflicts(conflicts: Array<{ id: string; sources: unknown[]; conflict: string }>): unknown[] {
    const resolved: unknown[] = [];
    
    for (const conflict of conflicts) {
      const { id, sources, conflict: conflictType } = conflict;
      
      // Estratégia de resolução por prioridade de fonte
      const priorities = {
        'evolution': 3,
        'supabase': 2,
        'indexeddb': 1
      };
      
      // Encontrar mensagem com maior prioridade
      let bestMessage = sources[0];
      let bestPriority = priorities[bestMessage._source as keyof typeof priorities] || 0;
      
      for (const message of sources) {
        const priority = priorities[message._source as keyof typeof priorities] || 0;
        if (priority > bestPriority) {
          bestMessage = message;
          bestPriority = priority;
        }
      }
      
      // Se mesma prioridade, usar timestamp mais recente
      if (bestPriority === 0) {
        bestMessage = sources.reduce((latest, current) => {
          const latestTime = new Date(latest.timestamp).getTime();
          const currentTime = new Date(current.timestamp).getTime();
          return currentTime > latestTime ? current : latest;
        });
      }
      
      resolved.push({
        ...bestMessage,
        _source: `resolved-${conflictType}`,
        _conflict_resolved: true,
        _original_sources: sources.map(s => s._source)
      });
      
      console.log(`✅ Conflito resolvido para mensagem ${id}: ${conflictType}`);
    }
    
    return resolved;
  }

  /**
   * Limpar dados antes de salvar
   */
  static sanitizeMessage(message: unknown): unknown {
    const sanitized = { ...message };
    
    // Remover campos desnecessários
    delete sanitized._conflict_resolved;
    delete sanitized._original_sources;
    
    // Garantir tipos corretos
    if (sanitized.whatsapp_timestamp && typeof sanitized.whatsapp_timestamp === 'string') {
      sanitized.whatsapp_timestamp = parseInt(sanitized.whatsapp_timestamp);
    }
    
    if (sanitized.media_size && typeof sanitized.media_size === 'string') {
      sanitized.media_size = parseInt(sanitized.media_size);
    }
    
    if (sanitized.width && typeof sanitized.width === 'string') {
      sanitized.width = parseInt(sanitized.width);
    }
    
    if (sanitized.height && typeof sanitized.height === 'string') {
      sanitized.height = parseInt(sanitized.height);
    }
    
    if (sanitized.duration && typeof sanitized.duration === 'string') {
      sanitized.duration = parseInt(sanitized.duration);
    }
    
    return sanitized;
  }
}
