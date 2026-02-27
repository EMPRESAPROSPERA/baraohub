
import { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

/**
 * Base Repository Class
 * 
 * Provides generic methods for interacting with Supabase tables.
 * Extend this class to create specific repositories for each module.
 */
export abstract class BaseRepository<T = unknown> {
  protected table: string;
  protected client: SupabaseClient;

  constructor(tableName: string) {
    this.table = tableName;
    this.client = supabase;
  }

  /**
   * Find by ID
   */
  async findById(id: string): Promise<T | null> {
    const { data, error } = await this.client
      .from(this.table)
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error(`[BaseRepository] Error finding ${this.table} by ID:`, error);
      return null;
    }

    return data;
  }

  /**
   * Create a new record
   */
  async create(payload: Partial<T>): Promise<T | null> {
    const { data, error } = await this.client
      .from(this.table)
      .insert([payload])
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Update a record by ID
   */
  async update(id: string, payload: Partial<T>): Promise<T | null> {
    const { data, error } = await this.client
      .from(this.table)
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Delete a record by ID
   */
  async delete(id: string): Promise<boolean> {
    const { error } = await this.client
      .from(this.table)
      .delete()
      .eq('id', id);

    if (error) throw error;
    return true;
  }
}
