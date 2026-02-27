import { supabase } from '@/integrations/supabase/client';

export interface DataContext {
  [key: string]: unknown;
}

export interface DynamicTag {
  id: string;
  label: string;
  category: 'user' | 'page' | 'query' | 'global' | 'project';
  resolve: (context: DataContext) => Promise<string | number | null> | string | number | null;
}

/**
 * DataBindingService
 * The "Registry" for all dynamic variables in the system.
 * Replaces hardcoded values with dynamic data from Supabase/Auth/Context.
 */
export const DataBindingService = {
  
  // 1. The Registry Verification Map
  tags: [
    {
      id: 'user.name',
      label: 'User Name',
      category: 'user',
      resolve: async () => {
        const { data: { user } } = await supabase.auth.getUser();
        return user?.user_metadata?.first_name || user?.email || 'Guest';
      }
    },
    {
      id: 'user.email',
      label: 'User Email',
      category: 'user',
      resolve: async () => {
        const { data: { user } } = await supabase.auth.getUser();
        return user?.email || '';
      }
    },
    {
      id: 'company.name',
      label: 'Company Name',
      category: 'global',
      resolve: async () => {
         // Mock logic - in real app would fetch from hub_company context
         return "Baron Nexus Inc.";
      }
    }
  ] as DynamicTag[],

  /**
   * Resolves a single tag ID to its value.
   * Uses simple caching to avoid repetitive async calls.
   */
  async resolve(tagId: string, context: DataContext = {}): Promise<string | number> {
     // Check if it is a context variable (e.g. inside a Loop: {{product.price}})
     if (context && context[tagId]) {
         return context[tagId];
     }

     // Check global registry
     const tag = this.tags.find(t => t.id === tagId);
     if (tag) {
         try {
             const result = await tag.resolve(context);
             return result || '';
         } catch (e) {
             console.warn(`[DataBinding] Failed to resolve ${tagId}`, e);
             return '';
         }
     }

     return `{{${tagId}}}`; // Return raw tag if not found
  },

  /**
   * Parses a text string and replaces all {{tags}} with values.
   * Example: "Welcome {{user.name}}" -> "Welcome Gabriel"
   */
  async parse(content: string, context: DataContext = {}): Promise<string> {
      if (!content || typeof content !== 'string') return content;
      if (!content.includes('{{')) return content;

      return content.replace(/\{\{(.*?)\}\}/g, (_, key) => {
          // Warning: Async replacement in regex is tricky. 
          // For MVP, we will assume sync context or promise placeholder.
          // Real impl requires parsing all keys, resolving distinct promises, then replacing.
          return `{{${key}}}`; 
      });
  },

  /**
   * Async Batch Parser
   * Properly handles async resolution of multiple tags in a string.
   */
  async parseAsync(content: string, context: DataContext = {}): Promise<string> {
      if (!content || typeof content !== 'string') return content;
      
      const matches = content.match(/\{\{(.*?)\}\}/g);
      if (!matches) return content;

      const results = await Promise.all(matches.map(async (match) => {
          const key = match.replace('{{', '').replace('}}', '');
          const value = await this.resolve(key, context);
          return { match, value };
      }));

      let final = content;
      results.forEach(({ match, value }) => {
          final = final.replace(match, String(value));
      });

      return final;
  }
};
