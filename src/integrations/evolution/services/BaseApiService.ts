/**
 * Serviço base para API
 * Fornece funcionalidades comuns para todos os serviços
 */

import { supabase } from '@/integrations/supabase/client';
import type { ApiResponse, BaseFilters, PaginatedResponse } from "@/core/types/shared";

export abstract class BaseApiService {
  protected tableName: string;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  /**
   * Cria query builder básico - para ser usado pelas subclasses
   */
  protected createQuery() {
    return (supabase as unknown).from(this.tableName);

  }

  /**
   * Executa busca simples por ID
   */
  protected async findById<T>(id: string): Promise<ApiResponse<T>> {
    try {
      const { data, error } = await this.createQuery()
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        console.error(`Error fetching ${this.tableName} by ID:`, error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error(`Unexpected error in ${this.tableName} findById:`, error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Erro desconhecido' 
      };
    }
  }

  /**
   * Cria um novo registro
   */
  protected async create<T>(data: unknown): Promise<ApiResponse<T>> {
    try {
      const { data: result, error } = await this.createQuery()
        .insert(data)
        .select()
        .single();

      if (error) {
        console.error(`Error creating ${this.tableName}:`, error);
        return { success: false, error: error.message };
      }

      return { success: true, data: result };
    } catch (error) {
      console.error(`Unexpected error in ${this.tableName} create:`, error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Erro desconhecido' 
      };
    }
  }

  /**
   * Atualiza um registro
   */
  protected async update<T>(id: string, data: unknown): Promise<ApiResponse<T>> {
    try {
      const { data: result, error } = await this.createQuery()
        .update(data)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error(`Error updating ${this.tableName}:`, error);
        return { success: false, error: error.message };
      }

      return { success: true, data: result };
    } catch (error) {
      console.error(`Unexpected error in ${this.tableName} update:`, error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Erro desconhecido' 
      };
    }
  }

  /**
   * Remove um registro
   */
  protected async delete(id: string): Promise<ApiResponse<void>> {
    try {
      const { error } = await this.createQuery()
        .delete()
        .eq('id', id);

      if (error) {
        console.error(`Error deleting ${this.tableName}:`, error);
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (error) {
      console.error(`Unexpected error in ${this.tableName} delete:`, error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Erro desconhecido' 
      };
    }
  }
}