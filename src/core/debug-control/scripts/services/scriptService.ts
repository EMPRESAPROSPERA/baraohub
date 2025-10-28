/**
 * Script Service
 * 
 * Serviço para gerenciar scripts do sistema
 */

import { supabase } from '@/integrations/supabase/client';
import { Script } from '../types';

export const ScriptService = {
  /**
   * Lista todos os scripts
   */
  async listScripts(): Promise<Script[]> {
    const { data, error } = await supabase
      .from('scripts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao listar scripts:', error);
      return [];
    }

    return data || [];
  },

  /**
   * Carrega todos os scripts (alias para listScripts)
   */
  async loadAllScripts(): Promise<Script[]> {
    return this.listScripts();
  },

  /**
   * Busca um script por ID
   */
  async getScript(id: string): Promise<Script | null> {
    const { data, error } = await supabase
      .from('scripts')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Erro ao buscar script:', error);
      return null;
    }

    return data;
  },

  /**
   * Cria um novo script
   */
  async createScript(script: Omit<Script, 'id' | 'created_at' | 'updated_at'>): Promise<Script | null> {
    const { data, error } = await supabase
      .from('scripts')
      .insert(script)
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar script:', error);
      return null;
    }

    return data;
  },

  /**
   * Atualiza um script existente
   */
  async updateScript(id: string, updates: Partial<Omit<Script, 'id' | 'created_at' | 'updated_at'>>): Promise<Script | null> {
    const { data, error } = await supabase
      .from('scripts')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Erro ao atualizar script:', error);
      return null;
    }

    return data;
  },

  /**
   * Deleta um script
   */
  async deleteScript(id: string): Promise<boolean> {
    const { error } = await supabase
      .from('scripts')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Erro ao deletar script:', error);
      return false;
    }

    return true;
  },

  /**
   * Executa um script
   */
  async executeScript(scriptId: string): Promise<{ success: boolean; output?: string; error?: string }> {
    console.warn('executeScript não implementado ainda');
    return { success: false, error: 'Método não implementado' };
  },

  /**
   * Agrupa scripts por subcategoria
   */
  groupBySubcategory(scripts: Script[]): Record<string, Script[]> {
    return scripts.reduce((acc, script) => {
      const sub = script.subcategory || 'Outros';
      if (!acc[sub]) acc[sub] = [];
      acc[sub].push(script);
      return acc;
    }, {} as Record<string, Script[]>);
  }
};
