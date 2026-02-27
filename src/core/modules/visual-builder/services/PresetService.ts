import { supabase } from '@/integrations/supabase/client';

export interface BuilderPreset {
  id: string;
  name: string;
  module_type: string;
  settings: unknown;
  created_at?: string;
  user_id?: string;
  hub_company_id?: string;
}

export const PresetService = {
  
  async getPresets(moduleType?: string): Promise<BuilderPreset[]> {
     try {
         // Supabase Attempt
         let query = supabase
            .from('builder_presets')
            .select('*')
            .order('created_at', { ascending: false });

         if (moduleType) {
             query = query.eq('module_type', moduleType);
         }

         const { data, error } = await query;
            
         if (error) {
            // Logic to fallback if table is missing or connection fails
            if (error.code === '42P01' || error.message.includes('Could not find the table')) {
                 console.warn('[PresetService] DB Table missing, using LocalStorage');
                 return this.getLocalPresets(moduleType || undefined);
            }
            throw error;
         }
         
         return data || [];
     } catch (err: unknown) {
         console.warn('[PresetService] Supabase error, falling back to local:', err);
         return this.getLocalPresets(moduleType);
     }
  },

  async savePreset(name: string, moduleType: string, settings: unknown, hub_company_id?: string): Promise<BuilderPreset> {
      try {
          // Get current user
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) throw new Error('User not authenticated');

          const payload: unknown = {
              name,
              module_type: moduleType,
              settings,
              user_id: user.id
          };

          if (hub_company_id) {
              payload.hub_company_id = hub_company_id;
          }

          const { data, error } = await supabase
            .from('builder_presets')
            .insert(payload)
            .select()
            .single();

          if (error) {
            if (error.code === '42P01' || error.message.includes('Could not find the table')) {
                 return this.saveLocalPreset(name, moduleType, settings);
            }
            throw error;
          }
          
          return data;
      } catch (err: unknown) {
          console.warn('[PresetService] Error saving to DB, utilizing fallback:', err);
          return this.saveLocalPreset(name, moduleType, settings);
      }
  },

  async updatePreset(id: string, settings: unknown): Promise<void> {
      try {
          const { error } = await supabase
              .from('builder_presets')
              .update({ settings })
              .eq('id', id);

          if (error) throw error;
      } catch (err: unknown) {
          console.warn('[PresetService] Error updating preset, updating locally:', err);
          const all = this.getLocalPresets();
          const index = all.findIndex(p => p.id === id);
          if (index !== -1) {
              all[index].settings = settings;
              localStorage.setItem('vb_presets', JSON.stringify(all));
          }
      }
  },

  async getBatchPresets(ids: string[]): Promise<BuilderPreset[]> {
      if (!ids.length) return [];
      try {
          const { data, error } = await supabase
              .from('builder_presets')
              .select('*')
              .in('id', ids);

          if (error) throw error;
          return data || [];
      } catch (err: unknown) {
          console.warn('[PresetService] Error fetching batch presets, using local:', err);
          return this.getLocalPresets().filter(p => ids.includes(p.id));
      }
  },

  async getThemeAssignments(): Promise<unknown> {
      try {
          const { data, error } = await supabase
              .from('builder_presets')
              .select('settings')
              .eq('module_type', 'theme_map')
              .single();

          if (error) {
              if (error.code === 'PGRST116') return {}; // Not found, return empty
              // Fallback to local
              return JSON.parse(localStorage.getItem('vb_theme_map') || '{}');
          }

          return data.settings || {};
      } catch (err) {
          console.warn('[PresetService] Error getting theme map:', err);
          return JSON.parse(localStorage.getItem('vb_theme_map') || '{}');
      }
  },

  async saveThemeAssignments(assignments: unknown): Promise<void> {
      try {
          // Check if exists
          const { data: existing } = await supabase
              .from('builder_presets')
              .select('id')
              .eq('module_type', 'theme_map')
              .single();

          const { data: { user } } = await supabase.auth.getUser();

          if (existing) {
              await supabase
                  .from('builder_presets')
                  .update({ settings: assignments })
                  .eq('id', existing.id);
          } else {
              await supabase
                  .from('builder_presets')
                  .insert({
                      name: 'Theme Assignments',
                      module_type: 'theme_map',
                      settings: assignments,
                      user_id: user?.id
                  });
          }
          
          // Sync local
          localStorage.setItem('vb_theme_map', JSON.stringify(assignments));

      } catch (err) {
          console.warn('[PresetService] Error saving theme map:', err);
          localStorage.setItem('vb_theme_map', JSON.stringify(assignments));
      }
  },

  // Local Storage Fallback Helpers
  getLocalPresets(moduleType?: string): BuilderPreset[] {
      const all = JSON.parse(localStorage.getItem('vb_presets') || '[]');
      if (!moduleType) return all;
      return all.filter((p: BuilderPreset) => p.module_type === moduleType);
  },

  saveLocalPreset(name: string, moduleType: string, settings: unknown): BuilderPreset {
      const all = JSON.parse(localStorage.getItem('vb_presets') || '[]');
      const newPreset = {
          id: `local-${Date.now()}`,
          name,
          module_type: moduleType,
          settings,
          created_at: new Date().toISOString()
      };
      all.push(newPreset);
      localStorage.setItem('vb_presets', JSON.stringify(all));
      return newPreset;
  }
};
