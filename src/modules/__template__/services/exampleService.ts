/**
 * Example Service - Service de exemplo do template
 * 
 * Demonstra padrões recomendados para services
 */

import { supabase } from '@/integrations/supabase/client';
import { ExampleData } from '../hooks/useExample';

/**
 * Service para operações complexas de negócio
 * 
 * Use services para:
 * - Lógica complexa que não cabe em hooks
 * - Operações que não precisam de React
 * - Funções utilitárias do módulo
 * - Transformações de dados
 */
export class ExampleService {
  /**
   * Buscar todos os items
   */
  static async getAll(): Promise<ExampleData[]> {
    const { data, error } = await supabase
      .from('example_table')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('[ExampleService] Erro ao buscar:', error);
      throw error;
    }
    
    return data || [];
  }

  /**
   * Buscar item por ID
   */
  static async getById(id: string): Promise<ExampleData | null> {
    const { data, error } = await supabase
      .from('example_table')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) {
      console.error('[ExampleService] Erro ao buscar item:', error);
      throw error;
    }
    
    return data;
  }

  /**
   * Criar novo item
   */
  static async create(item: Partial<ExampleData>): Promise<ExampleData> {
    const { data, error } = await supabase
      .from('example_table')
      .insert(item)
      .select()
      .single();
    
    if (error) {
      console.error('[ExampleService] Erro ao criar:', error);
      throw error;
    }
    
    return data;
  }

  /**
   * Atualizar item
   */
  static async update(id: string, updates: Partial<ExampleData>): Promise<ExampleData> {
    const { data, error } = await supabase
      .from('example_table')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) {
      console.error('[ExampleService] Erro ao atualizar:', error);
      throw error;
    }
    
    return data;
  }

  /**
   * Deletar item
   */
  static async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('example_table')
      .delete()
      .eq('id', id);
    
    if (error) {
      console.error('[ExampleService] Erro ao deletar:', error);
      throw error;
    }
  }

  /**
   * Operação customizada de negócio
   */
  static async performBusinessLogic(data: unknown): Promise<unknown> {
    // Sua lógica complexa aqui
    
    // Pode combinar múltiplas operações
    // Pode fazer transformações
    // Pode validar regras de negócio
    
    return data;
  }
}

/**
 * PADRÕES RECOMENDADOS:
 * 
 * 1. Use classes estáticas para services
 * 2. Prefixe logs com [NomeService]
 * 3. Faça error handling adequado
 * 4. Retorne tipos tipados
 * 5. Documente com JSDoc
 * 6. Separe lógica de negócio de UI
 */



