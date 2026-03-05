
import { supabase } from '@/integrations/supabase/client';
import { format, isToday, isYesterday } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// Helpers
const findLastMessage = (messages: unknown[]) => {
  if (!messages || messages.length === 0) return null;
  // Ordenar por timestamp decrescente
  return messages.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];
};

export interface ContactWithLastMessage {
  id: string;
  jid: string;
  lid: string;
  name?: string;
  phone?: string;
  lastMessage?: {
    timestamp: number;
    date: string;
    messageType: string;
    content?: string;
  };
  hasMessages: boolean;
  error?: string;
}

export interface LastMessageCheckResult {
  success: boolean;
  contacts: ContactWithLastMessage[];
  stats: {
    totalContacts: number;
    checkedContacts: number;
    contactsWithMessages: number;
    contactsWithoutMessages: number;
    errors: number;
    duration?: number; // Tempo de execução em segundos
  };
}

export class LastMessageService {
  // Configurações de performance
  private static readonly BATCH_SIZE = 5; // Processar 5 contatos por vez
  private static readonly DELAY_BETWEEN_BATCHES = 200; // 200ms entre lotes
  private static readonly DELAY_BETWEEN_REQUESTS = 50; // 50ms entre requisições

  /**
   * Mapear tipos de mensagem da Evolution API para valores válidos no banco
   */
  private static mapMessageType(messageType: string): string {
    const typeMap: { [key: string]: string } = {
      'conversation': 'text',
      'imageMessage': 'image',
      'videoMessage': 'video',
      'audioMessage': 'audio',
      'documentMessage': 'document',
      'stickerMessage': 'sticker',
      'locationMessage': 'location',
      'contactMessage': 'contact',
      'textMessage': 'text',
      'extendedTextMessage': 'text',
      'buttonsResponseMessage': 'text',
      'listResponseMessage': 'text',
      'templateButtonReplyMessage': 'text',
      'pollCreationMessage': 'poll',
      'pollUpdateMessage': 'poll'
    };

    return typeMap[messageType] || 'text'; // Default para 'text' se não encontrar
  }
  
  /**
   * Buscar todos os contatos da tabela e verificar última mensagem (OTIMIZADO)
   */
  static async checkLastMessagesForAllContacts(
    instance: string, 
    limit?: number, 
    options?: {
      includeIndividuals?: boolean;
      includeGroups?: boolean;
      includeUndefined?: boolean;
      testLimit?: number;
    },
    onProgress?: (progress: {
      current: number;
      total: number;
      stage: string;
      currentContact?: string;
    }) => void
  ): Promise<LastMessageCheckResult> {
    const startTime = Date.now();
    console.log(`🚀 [LastMessageService] Iniciando verificação OTIMIZADA de última mensagem`);
    
    try {
      // 1. Buscar todos os contatos da tabela com filtros aplicados
      let query = supabase
        .schema('mod_attendance')
        .from('conversations')
        .select('id, wa_remote_jid, wa_remote_lid, wa_display_name, client_phone, conversation_type, wa_is_group')
        .eq('wa_instance_name', instance);

      // Aplicar filtros baseados nas opções
      if (options) {
        const filters: string[] = [];
        
        if (options.includeIndividuals) {
          filters.push('direct');
        }
        if (options.includeGroups) {
          filters.push('group');
        }
        if (options.includeUndefined) {
          // Incluir registros sem conversation_type definido ou com valores não reconhecidos
          filters.push('undefined');
        }
        
        if (filters.length > 0) {
          if (options.includeUndefined) {
            // Incluir valores definidos + NULL
            query = query.or(`conversation_type.in.(${filters.join(',')}),conversation_type.is.null`);
          } else {
            // Apenas valores definidos
            query = query.in('conversation_type', filters);
          }
        }
      } else {
        // Padrão: apenas individuais (comportamento anterior)
        query = query.eq('conversation_type', 'direct')
                    .not('wa_remote_jid', 'like', '%@g.us%');
      }

      // Buscar todos os contatos usando paginação para evitar limite de 1000
      let allContacts: unknown[] = [];
      let page = 0;
      const pageSize = 1000;
      let hasMore = true;

      while (hasMore) {
        const paginatedQuery = query
          .order('created_at', { ascending: false })
          .range(page * pageSize, (page + 1) * pageSize - 1);
          
        const { data: contacts, error: fetchError } = await paginatedQuery;

        if (fetchError) {
          throw new Error(`Erro ao buscar contatos: ${fetchError.message}`);
        }

        if (!contacts || contacts.length === 0) {
          hasMore = false;
        } else {
          allContacts = [...allContacts, ...contacts];
          hasMore = contacts.length === pageSize; // Se retornou menos que pageSize, não há mais páginas
          page++;
          console.log(`📊 [LastMessageService] Página ${page}: ${contacts.length} contatos (Total: ${allContacts.length})`);
        }
      }

      let contacts = allContacts;

      // Aplicar limite de teste se especificado
      if (options?.testLimit && options.testLimit > 0) {
        contacts = contacts.slice(0, options.testLimit);
        console.log(`🧪 [LastMessageService] Aplicado limite de teste: ${contacts.length} contatos (limitado de ${allContacts.length})`);
      }

      if (!contacts || contacts.length === 0) {
        return {
          success: true,
          contacts: [],
          stats: {
            totalContacts: 0,
            checkedContacts: 0,
            contactsWithMessages: 0,
            contactsWithoutMessages: 0,
            errors: 0
          }
        };
      }

      const filterInfo = options ? 
        `Filtros: ${options.includeIndividuals ? 'Individuais ' : ''}${options.includeGroups ? 'Grupos ' : ''}${options.includeUndefined ? 'Indefinidos ' : ''}${options.testLimit ? `[TESTE: ${options.testLimit}] ` : ''}`.trim() :
        'Padrão: Apenas individuais';
      
      console.log(`📊 [LastMessageService] Encontrados ${contacts.length} contatos para verificar (${filterInfo})`);
      
      // Atualizar progresso inicial
      if (onProgress) {
        onProgress({
          current: 0,
          total: contacts.length,
          stage: "Buscando contatos da tabela..."
        });
      }

      const results: ContactWithLastMessage[] = [];
      let checkedContacts = 0;
      let contactsWithMessages = 0;
      let contactsWithoutMessages = 0;
      let errors = 0;

      // 2. Processar em lotes para melhor performance
      const totalBatches = Math.ceil(contacts.length / this.BATCH_SIZE);
      console.log(`🔄 [LastMessageService] Processando em ${totalBatches} lotes de ${this.BATCH_SIZE} contatos`);

      if (onProgress) {
        onProgress({
          current: 0,
          total: contacts.length,
          stage: `Processando em ${totalBatches} lotes...`
        });
      }

      for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
        const startIndex = batchIndex * this.BATCH_SIZE;
        const endIndex = Math.min(startIndex + this.BATCH_SIZE, contacts.length);
        const batch = contacts.slice(startIndex, endIndex);
        
        console.log(`📦 [LastMessageService] Processando lote ${batchIndex + 1}/${totalBatches} (${batch.length} contatos)`);

        if (onProgress) {
          onProgress({
            current: startIndex,
            total: contacts.length,
            stage: `Processando lote ${batchIndex + 1}/${totalBatches}...`
          });
        }

        // Processar lote em paralelo
        const batchPromises = batch.map(async (contact, index) => {
          try {
            const contactJid = contact.wa_remote_jid || contact.wa_remote_lid;
            
            // Atualizar progresso para o contato atual
            if (onProgress) {
              onProgress({
                current: startIndex + index,
                total: contacts.length,
                stage: `Verificando contato ${startIndex + index + 1}/${contacts.length}...`,
                currentContact: contact.wa_display_name || contactJid
              });
            }
            
            // Pequeno delay para evitar sobrecarga
            if (index > 0) {
              await new Promise(resolve => setTimeout(resolve, this.DELAY_BETWEEN_REQUESTS));
            }
            
            const result = await findLastMessage(instance, contactJid, limit);

            if (result.success && result.data) {
              const lastMessageData = result.data;
              const timestamp = lastMessageData.timestamp;
              const date = new Date(timestamp * 1000).toLocaleString('pt-BR');
              
              return {
                id: contact.id,
                jid: contact.wa_remote_jid,
                lid: contact.wa_remote_lid,
                name: contact.wa_display_name,
                phone: contact.client_phone,
                lastMessage: {
                  timestamp: timestamp,
                  date: date,
                  messageType: lastMessageData.messageType || 'unknown',
                  content: lastMessageData.lastMessage?.message?.conversation || 
                          lastMessageData.lastMessage?.message?.extendedTextMessage?.text ||
                          `[${lastMessageData.messageType}]`
                },
                hasMessages: true,
                success: true
              };
            } else {
              return {
                id: contact.id,
                jid: contact.wa_remote_jid,
                lid: contact.wa_remote_lid,
                name: contact.wa_display_name,
                phone: contact.client_phone,
                hasMessages: false,
                error: result.error || 'Nenhuma mensagem encontrada',
                success: false
              };
            }

          } catch (error) {
            const contactJid = contact.wa_remote_jid || contact.wa_remote_lid;
            console.error(`❌ [LastMessageService] Erro ao verificar contato ${contactJid}:`, error);
            
            return {
              id: contact.id,
              jid: contact.wa_remote_jid,
              lid: contact.wa_remote_lid,
              name: contact.wa_display_name,
              phone: contact.client_phone,
              hasMessages: false,
              error: error.message,
              success: false
            };
          }
        });

        // Aguardar conclusão do lote
        const batchResults = await Promise.all(batchPromises);
        
        // Processar resultados do lote
        for (const result of batchResults) {
          results.push({
            id: result.id,
            jid: result.jid,
            lid: result.lid,
            name: result.name,
            phone: result.phone,
            lastMessage: result.lastMessage,
            hasMessages: result.hasMessages,
            error: result.error
          });

          checkedContacts++;
          if (result.success && result.hasMessages) {
            contactsWithMessages++;
          } else if (result.success && !result.hasMessages) {
            contactsWithoutMessages++;
          } else {
            errors++;
          }
        }

        // Delay entre lotes
        if (batchIndex < totalBatches - 1) {
          await new Promise(resolve => setTimeout(resolve, this.DELAY_BETWEEN_BATCHES));
        }
      }

      const endTime = Date.now();
      const duration = endTime - startTime;
      const stats = {
        totalContacts: contacts.length,
        checkedContacts,
        contactsWithMessages,
        contactsWithoutMessages,
        errors,
        duration: Math.round(duration / 1000) // em segundos
      };

      console.log(`✅ [LastMessageService] Verificação concluída em ${stats.duration}s:`, stats);

      return {
        success: true,
        contacts: results,
        stats
      };

    } catch (error) {
      console.error(`❌ [LastMessageService] Erro geral:`, error);
      throw new Error(`LastMessageService: ${error.message}`);
    }
  }

  /**
   * Atualizar tabela com informações de última mensagem
   */
  static async updateContactsWithLastMessage(contacts: ContactWithLastMessage[]): Promise<{
    success: boolean;
    updated: number;
    errors: number;
    errorDetails?: string[];
  }> {
    console.log(`💾 [LastMessageService] Iniciando atualização da tabela com ${contacts.length} contatos`);
    
    try {
      const updates = contacts
        .filter(contact => contact.hasMessages && contact.lastMessage)
        .map(contact => {
          // Validar dados antes de criar o objeto de update
          const timestamp = contact.lastMessage!.timestamp;
          const content = contact.lastMessage!.content;
          const messageType = contact.lastMessage!.messageType;
          
          if (!timestamp || !messageType) {
            console.warn(`⚠️ [LastMessageService] Dados inválidos para contato ${contact.id}:`, {
              timestamp,
              messageType,
              content: content?.substring(0, 50)
            });
            return null;
          }

          // Mapear tipos de mensagem para valores válidos
          const validMessageType = this.mapMessageType(messageType);
          
          console.log(`🔍 [LastMessageService] Mapeando tipo de mensagem: ${messageType} -> ${validMessageType}`);

          return {
            id: contact.id,
            last_message_at: new Date(timestamp * 1000).toISOString(),
            last_message: content ? content.substring(0, 500) : null,
            wa_last_message_type: validMessageType,
            wa_last_message_direction: 'received', // Mensagem recebida (enviada pelo contato)
            wa_remote_updated_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          };
        })
        .filter(update => update !== null); // Remover updates inválidos

      if (updates.length === 0) {
        console.log(`⚠️ [LastMessageService] Nenhum contato com mensagens para atualizar`);
        return { success: true, updated: 0, errors: 0 };
      }

      console.log(`🔄 [LastMessageService] Atualizando ${updates.length} contatos na tabela`);

      // Atualizar em lotes para evitar timeout
      const BATCH_SIZE = 10;
      let totalUpdated = 0;
      let totalErrors = 0;
      const errorDetails: string[] = [];

      for (let i = 0; i < updates.length; i += BATCH_SIZE) {
        const batch = updates.slice(i, i + BATCH_SIZE);
        
        try {
          // Fazer update individual para cada registro do lote
          let batchErrors = 0;
          for (const update of batch) {
            // Validar dados antes do update
            if (!update.id) {
              console.error(`❌ [LastMessageService] ID inválido para update:`, update);
              batchErrors++;
              errorDetails.push(`ID inválido: ${JSON.stringify(update)}`);
              continue;
            }

            // Preparar dados para update (remover campos undefined/null)
            const updateData: unknown = {};
            
            // Campos obrigatórios
            if (update.last_message_at) updateData.last_message_at = update.last_message_at;
            if (update.wa_last_message_type) updateData.wa_last_message_type = update.wa_last_message_type;
            if (update.wa_last_message_direction) updateData.wa_last_message_direction = update.wa_last_message_direction;
            if (update.wa_remote_updated_at) updateData.wa_remote_updated_at = update.wa_remote_updated_at;
            if (update.updated_at) updateData.updated_at = update.updated_at;
            
            // Campos opcionais
            if (update.last_message && update.last_message.trim()) {
              updateData.last_message = update.last_message;
            }

            // Verificar se temos pelo menos os campos essenciais
            if (Object.keys(updateData).length === 0) {
              console.warn(`⚠️ [LastMessageService] Nenhum dado válido para update do contato ${update.id}`);
              continue;
            }

            console.log(`🔄 [LastMessageService] Atualizando contato ${update.id} com dados:`, updateData);

            // Tentar update apenas com campos essenciais primeiro
            const essentialData = {
              last_message_at: updateData.last_message_at,
              wa_last_message_type: updateData.wa_last_message_type,
              updated_at: updateData.updated_at
            };

            console.log(`🔍 [LastMessageService] Tentando update essencial para ${update.id}:`, essentialData);

            const { error } = await supabase
              .schema('mod_attendance')
              .from('conversations')
              .update(essentialData)
              .eq('id', update.id);
              
            if (error) {
              batchErrors++;
              console.error(`❌ [LastMessageService] Erro ao atualizar contato ${update.id}:`, {
                error: {
                  message: error.message,
                  details: error.details,
                  hint: error.hint,
                  code: error.code
                },
                updateData: {
                  id: update.id,
                  last_message_at: update.last_message_at,
                  last_message: update.last_message?.substring(0, 50) + '...',
                  wa_last_message_type: update.wa_last_message_type,
                  wa_last_message_direction: update.wa_last_message_direction,
                  wa_remote_updated_at: update.wa_remote_updated_at,
                  updated_at: update.updated_at
                }
              });
              errorDetails.push(`Contato ${update.id}: ${error.message || error.details || 'Erro desconhecido'} (Código: ${error.code || 'N/A'})`);
            }
          }
          
          const error = batchErrors > 0 ? { message: `${batchErrors} erros no lote` } : null;

          if (error) {
            console.error(`❌ [LastMessageService] Erro no lote ${Math.floor(i/BATCH_SIZE) + 1}:`, error);
            totalErrors += batch.length;
            errorDetails.push(`Lote ${Math.floor(i/BATCH_SIZE) + 1}: ${error.message}`);
          } else {
            totalUpdated += batch.length;
            console.log(`✅ [LastMessageService] Lote ${Math.floor(i/BATCH_SIZE) + 1} atualizado: ${batch.length} contatos`);
          }

          // Pequena pausa entre lotes
          if (i + BATCH_SIZE < updates.length) {
            await new Promise(resolve => setTimeout(resolve, 100));
          }

        } catch (error) {
          console.error(`❌ [LastMessageService] Erro no lote ${Math.floor(i/BATCH_SIZE) + 1}:`, error);
          totalErrors += batch.length;
          errorDetails.push(`Lote ${Math.floor(i/BATCH_SIZE) + 1}: ${error.message}`);
        }
      }

      console.log(`📊 [LastMessageService] Atualização concluída: ${totalUpdated} atualizados, ${totalErrors} erros`);

      return {
        success: totalErrors === 0,
        updated: totalUpdated,
        errors: totalErrors,
        errorDetails: errorDetails.length > 0 ? errorDetails : undefined
      };

    } catch (error) {
      console.error(`❌ [LastMessageService] Erro na atualização:`, error);
      return {
        success: false,
        updated: 0,
        errors: contacts.length,
        errorDetails: [error.message]
      };
    }
  }

  /**
   * Buscar estatísticas dos contatos por instância (SEM EXECUTAR VERIFICAÇÃO)
   */
  static async getContactStats(instance: string): Promise<{
    success: boolean;
    stats: {
      total: number;
      individuals: number;
      groups: number;
      undefined: number;
    };
    contacts: Array<{
      id: string;
      wa_remote_jid: string;
      wa_display_name: string;
      conversation_type: string;
      wa_is_group: boolean;
    }>;
  }> {
    console.log(`📊 [LastMessageService] Buscando estatísticas para instância: ${instance}`);
    
    try {
      // Buscar todos os contatos usando paginação para evitar limite de 1000
      let allContacts: unknown[] = [];
      let page = 0;
      const pageSize = 1000;
      let hasMore = true;

      while (hasMore) {
        const { data: contacts, error: fetchError } = await supabase
          .schema('mod_attendance')
          .from('conversations')
          .select('id, wa_remote_jid, wa_display_name, conversation_type, wa_is_group')
          .eq('wa_instance_name', instance)
          .range(page * pageSize, (page + 1) * pageSize - 1)
          .order('created_at', { ascending: false });

        if (fetchError) {
          throw new Error(`Erro ao buscar contatos: ${fetchError.message}`);
        }

        if (!contacts || contacts.length === 0) {
          hasMore = false;
        } else {
          allContacts = [...allContacts, ...contacts];
          hasMore = contacts.length === pageSize; // Se retornou menos que pageSize, não há mais páginas
          page++;
          console.log(`📊 [LastMessageService] Página ${page}: ${contacts.length} contatos (Total: ${allContacts.length})`);
        }
      }

      const contacts = allContacts;

      if (!contacts || contacts.length === 0) {
        return {
          success: true,
          stats: { total: 0, individuals: 0, groups: 0, undefined: 0 },
          contacts: []
        };
      }

      // Categorizar contatos
      let individuals = 0;
      let groups = 0;
      let undefined = 0;

      const categorizedContacts = contacts.map(contact => {
        const isGroup = contact.wa_is_group === true || 
                       (contact.wa_remote_jid && contact.wa_remote_jid.includes('@g.us')) ||
                       contact.conversation_type === 'group';
        
        if (isGroup) {
          groups++;
        } else if (contact.conversation_type === 'direct') {
          individuals++;
        } else {
          undefined++;
        }

        return {
          id: contact.id,
          wa_remote_jid: contact.wa_remote_jid || '',
          wa_display_name: contact.wa_display_name || '',
          conversation_type: contact.conversation_type || 'undefined',
          wa_is_group: isGroup
        };
      });

      const stats = {
        total: contacts.length,
        individuals,
        groups,
        undefined
      };

      console.log(`📊 [LastMessageService] Estatísticas encontradas:`, stats);

      return {
        success: true,
        stats,
        contacts: categorizedContacts
      };

    } catch (error) {
      console.error(`❌ [LastMessageService] Erro ao buscar estatísticas:`, error);
      return {
        success: false,
        stats: { total: 0, individuals: 0, groups: 0, undefined: 0 },
        contacts: []
      };
    }
  }

  /**
   * Verificar e atualizar última mensagem para todos os contatos (FUNCIONALIDADE COMPLETA)
   */
  static async checkAndUpdateLastMessagesForAllContacts(
    instance: string, 
    limit?: number, 
    options?: {
      includeIndividuals?: boolean;
      includeGroups?: boolean;
      includeUndefined?: boolean;
      testLimit?: number;
    },
    onProgress?: (progress: {
      current: number;
      total: number;
      stage: string;
      currentContact?: string;
    }) => void
  ): Promise<LastMessageCheckResult & {
    updateStats?: {
      updated: number;
      errors: number;
      errorDetails?: string[];
    };
  }> {
    console.log(`🚀 [LastMessageService] Iniciando verificação E atualização completa`);
    
    try {
      // 1. Verificar últimas mensagens com filtros
      const checkResult = await this.checkLastMessagesForAllContacts(instance, limit, options, onProgress);
      
      if (!checkResult.success) {
        return checkResult;
      }

      // 2. Atualizar tabela com as informações
      if (onProgress) {
        onProgress({
          current: checkResult.stats.checkedContacts,
          total: checkResult.stats.checkedContacts,
          stage: "Atualizando tabela com resultados..."
        });
      }
      
      const updateResult = await this.updateContactsWithLastMessage(checkResult.contacts);

      console.log(`✅ [LastMessageService] Processo completo finalizado:`, {
        checked: checkResult.stats.checkedContacts,
        withMessages: checkResult.stats.contactsWithMessages,
        updated: updateResult.updated,
        updateErrors: updateResult.errors
      });

      return {
        ...checkResult,
        updateStats: {
          updated: updateResult.updated,
          errors: updateResult.errors,
          errorDetails: updateResult.errorDetails
        }
      };

    } catch (error) {
      console.error(`❌ [LastMessageService] Erro no processo completo:`, error);
      throw new Error(`LastMessageService: ${error.message}`);
    }
  }

  /**
   * Verificar última mensagem para um contato específico
   */
  static async checkLastMessageForContact(instance: string, jid: string, limit?: number): Promise<ContactWithLastMessage | null> {
    try {
      console.log(`🔍 [LastMessageService] Verificando última mensagem para: ${jid}`);
      
      const result = await findLastMessage(instance, jid, limit);
      
      if (result.success && result.data) {
        const lastMessageData = result.data;
        const timestamp = lastMessageData.timestamp;
        const date = new Date(timestamp * 1000).toLocaleString('pt-BR');
        
        return {
          id: '', // Não temos ID aqui
          jid: jid,
          lid: jid, // Usar JID como LID temporariamente
          lastMessage: {
            timestamp: timestamp,
            date: date,
            messageType: lastMessageData.messageType || 'unknown',
            content: lastMessageData.lastMessage?.message?.conversation || 
                    lastMessageData.lastMessage?.message?.extendedTextMessage?.text ||
                    `[${lastMessageData.messageType}]`
          },
          hasMessages: true
        };
      } else {
        return {
          id: '',
          jid: jid,
          lid: jid,
          hasMessages: false,
          error: result.error || 'Nenhuma mensagem encontrada'
        };
      }
    } catch (error) {
      console.error(`❌ [LastMessageService] Erro ao verificar contato ${jid}:`, error);
      return {
        id: '',
        jid: jid,
        lid: jid,
        hasMessages: false,
        error: error.message
      };
    }
  }
}
